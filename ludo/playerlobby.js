// Update these filenames to match the images inside your /images folder
export const AVAILABLE_TOKENS = [
    { label: "Rocket", src: "images/p1.png" },
    { label: "Shield", src: "images/p2.png" },
    { label: "Fire",   src: "images/p3.png" },
    { label: "Bolt",   src: "images/p4.png" }
];

export const SLOT_COLORS = ["red", "green", "yellow", "blue"];

export function renderLobby(gameState, localSlotId, callbacks) {
    const container = document.getElementById("slots-container");
    container.innerHTML = "";

    SLOT_COLORS.forEach((color, index) => {
        const slot = gameState.players[index];
        const card = document.createElement("div");
        card.className = "slot-card";

        if (slot && slot.claimed) {
            card.innerHTML = `
                <h3>Slot ${index + 1} (${color.toUpperCase()})</h3>
                <img src="${slot.token}" alt="${slot.name}'s token" class="lobby-token-preview" />
                <p><strong>${slot.name}</strong></p>
                ${localSlotId === index ? `<p style="color:#2ecc71">(You)</p>` : `<p>Claimed</p>`}
            `;
        } else {
            card.innerHTML = `
                <h3>Slot ${index + 1} (${color.toUpperCase()})</h3>
                <input type="text" id="name-input-${index}" placeholder="Your Name" maxlength="12" /><br><br>
                
                <img id="token-preview-${index}" src="${AVAILABLE_TOKENS[0].src}" class="lobby-token-preview" alt="Token Preview" /><br>
                <select id="token-select-${index}">
                    ${AVAILABLE_TOKENS.map(t => `<option value="${t.src}">${t.label}</option>`).join("")}
                </select><br><br>
                
                <button id="claim-btn-${index}">Claim Slot</button>
            `;

            setTimeout(() => {
                const selectEl = document.getElementById(`token-select-${index}`);
                const previewEl = document.getElementById(`token-preview-${index}`);

                // Update preview when player picks a different token
                selectEl?.addEventListener("change", () => {
                    previewEl.src = selectEl.value;
                });

                document.getElementById(`claim-btn-${index}`)?.addEventListener("click", () => {
                    const name = document.getElementById(`name-input-${index}`).value.trim() || `Player ${index + 1}`;
                    const token = selectEl.value; // Stores the image path, e.g., "images/rocket.png"
                    callbacks.onClaimSlot(index, name, token, color);
                });
            }, 0);
        }
        container.appendChild(card);
    });

    const startBtn = document.getElementById("start-game-btn");
    const claimedCount = gameState.players.filter(p => p && p.claimed).length;
    startBtn.style.display = claimedCount >= 1 && gameState.status === "lobby" ? "inline-block" : "none";
    startBtn.onclick = callbacks.onStartGame;

    document.getElementById("reset-game-btn").onclick = callbacks.onResetGame;
}
