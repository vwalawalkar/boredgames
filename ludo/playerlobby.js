export const AVAILABLE_TOKENS = ["🚀", "🛡️", "🔥", "⚡", "👑", "🍀"];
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
                <p style="font-size:24px">${slot.token}</p>
                <p><strong>${slot.name}</strong></p>
                ${localSlotId === index ? `<p style="color:#2ecc71">(You)</p>` : `<p>Claimed</p>`}
            `;
        } else {
            card.innerHTML = `
                <h3>Slot ${index + 1} (${color.toUpperCase()})</h3>
                <input type="text" id="name-input-${index}" placeholder="Your Name" maxlength="12" /><br><br>
                <select id="token-select-${index}">
                    ${AVAILABLE_TOKENS.map(t => `<option value="${t}">${t}</option>`).join("")}
                </select><br><br>
                <button id="claim-btn-${index}">Claim Slot</button>
            `;
            setTimeout(() => {
                document.getElementById(`claim-btn-${index}`)?.addEventListener("click", () => {
                    const name = document.getElementById(`name-input-${index}`).value.trim() || `Player ${index + 1}`;
                    const token = document.getElementById(`token-select-${index}`).value;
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
