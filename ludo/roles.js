// roles.js — Role claiming & username management for Ludo Master
(function (global) {
  const STORAGE_KEY = "ludo_master_roles_v1";

  const ROLE_META = [
    { id: "red", label: "Red" },
    { id: "green", label: "Green" },
    { id: "yellow", label: "Yellow" },
    { id: "blue", label: "Blue" }
  ];

  function defaultRoster() {
    return {
      red:    { username: "", claimed: false, isBot: false },
      green:  { username: "", claimed: true,  isBot: true },
      yellow: { username: "", claimed: true,  isBot: true },
      blue:   { username: "", claimed: true,  isBot: true }
    };
  }

  function loadRoster() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultRoster();
      const parsed = JSON.parse(raw);
      const base = defaultRoster();
      ROLE_META.forEach(({ id }) => {
        if (parsed[id]) {
          base[id] = {
            username: String(parsed[id].username || "").slice(0, 20),
            claimed: Boolean(parsed[id].claimed),
            isBot: Boolean(parsed[id].isBot)
          };
        }
      });
      return base;
    } catch {
      return defaultRoster();
    }
  }

  function saveRoster(roster) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(roster));
    } catch {
      // Ignore storage quota / privacy-mode errors
    }
  }

  class RoleManager {
    constructor(options = {}) {
      this.containerId = options.containerId || "role-claim-panel";
      this.onChange = typeof options.onChange === "function" ? options.onChange : null;
      this.roster = loadRoster();
      this.container = null;
    }

    mount() {
      this.container = document.getElementById(this.containerId);
      if (!this.container) return;
      this.render();
      this.emitChange();
    }

    getRoster() {
      return structuredClone ? structuredClone(this.roster) : JSON.parse(JSON.stringify(this.roster));
    }

    getDisplayName(colorId) {
      const entry = this.roster[colorId];
      const fallback = colorId.charAt(0).toUpperCase() + colorId.slice(1);
      if (!entry) return fallback;
      return entry.username.trim() || fallback;
    }

    claimRole(colorId, username) {
      if (!this.roster[colorId]) return { ok: false, reason: "Unknown role." };
      const cleaned = String(username || "").trim().slice(0, 20);
      if (!cleaned) {
        return { ok: false, reason: "Enter a username before claiming a color." };
      }

      const duplicate = Object.entries(this.roster).find(
        ([id, entry]) =>
          id !== colorId &&
          entry.claimed &&
          !entry.isBot &&
          entry.username.trim().toLowerCase() === cleaned.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, reason: `"${cleaned}" already claimed ${duplicate[0]}.` };
      }

      this.roster[colorId] = { username: cleaned, claimed: true, isBot: false };
      saveRoster(this.roster);
      this.render();
      this.emitChange();
      return { ok: true };
    }

    releaseRole(colorId, asBot = true) {
      if (!this.roster[colorId]) return;
      this.roster[colorId] = { username: "", claimed: asBot, isBot: asBot };
      saveRoster(this.roster);
      this.render();
      this.emitChange();
    }

    resetAll() {
      this.roster = defaultRoster();
      saveRoster(this.roster);
      this.render();
      this.emitChange();
    }

    emitChange() {
      const snapshot = this.getRoster();
      if (this.onChange) this.onChange(snapshot);
      document.dispatchEvent(new CustomEvent("ludo:roles-updated", { detail: snapshot }));
    }

    render() {
      if (!this.container) return;

      this.container.innerHTML = `
        <div class="role-claim-card">
          <div class="role-claim-header">
            <h2>Claim a Role</h2>
            <button type="button" class="bot-toggle" id="reset-roles-btn">Reset Roles</button>
          </div>
          <p class="role-feedback" id="role-feedback" aria-live="polite"></p>
          <div class="role-grid">
            ${ROLE_META.map(({ id, label }) => {
              const entry = this.roster[id];
              const statusText = entry.isBot
                ? "AI Bot"
                : entry.claimed
                  ? `Claimed by ${escapeHtml(entry.username)}`
                  : "Available";
              return `
                <div class="role-row role-${id}" data-role="${id}">
                  <div class="role-meta">
                    <span class="role-badge ${id}">${label}</span>
                    <span class="role-status">${statusText}</span>
                  </div>
                  <div class="role-controls">
                    <input
                      type="text"
                      class="role-username-input"
                      maxlength="20"
                      placeholder="Username"
                      value="${escapeAttr(entry.username)}"
                      aria-label="${label} player username"
                    />
                    <button type="button" class="role-claim-btn" data-action="claim">
                      ${entry.claimed && !entry.isBot ? "Update" : "Claim"}
                    </button>
                    <button type="button" class="role-release-btn" data-action="release">
                      ${entry.isBot ? "Human Slot" : "Bot"}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;

      this.container.querySelector("#reset-roles-btn")?.addEventListener("click", () => {
        this.resetAll();
      });

      this.container.querySelectorAll(".role-row").forEach((row) => {
        const colorId = row.dataset.role;
        const input = row.querySelector(".role-username-input");
        const feedback = this.container.querySelector("#role-feedback");

        row.querySelector('[data-action="claim"]')?.addEventListener("click", () => {
          const res = this.claimRole(colorId, input.value);
          if (feedback) {
            feedback.textContent = res.ok ? `Claimed ${colorId} for ${input.value.trim()}.` : res.reason;
          }
        });

        row.querySelector('[data-action="release"]')?.addEventListener("click", () => {
          const current = this.roster[colorId];
          const nextIsBot = !current.isBot;
          this.releaseRole(colorId, nextIsBot);
          if (feedback) {
            feedback.textContent = nextIsBot
              ? `${colorId} set to AI Bot.`
              : `${colorId} opened for a human player.`;
          }
        });
      });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replaceAll("'", "&#39;");
  }

  global.LudoRoles = { RoleManager, ROLE_META };
})(window);
