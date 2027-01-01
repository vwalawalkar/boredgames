import { renderLobby } from "./playerlobby.js";
import {
    createInitialGameState,
    createPlayerTokens,
    rollDice,
    canMoveToken,
    getNextTurn,
    checkWinCondition
} from "./4_logic.js";

// --- STATE SYNC (Using localStorage for instant local testing) ---
// Swap this with Firebase Realtime Database (ref/onValue/set) for cross-device online play!
const STORAGE_KEY = "coop_ludo_game_state";
let localSlotId = null;

function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : createInitialGameState();
}

function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event("storage"));
}

// --- BOARD COORDINATE MAP (Simplified 15x15 Track) ---
function buildBoardGrid() {
    const board = document.getElementById("board");
    board.innerHTML = "";
    for (let r = 0; r < 15; r++) {
        for (let c = 0; c < 15; c++) {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.id = `cell-${r}-${c}`;

            if (r < 6 && c < 6) cell.classList.add("yard-red");
            else if (r < 6 && c > 8) cell.classList.add("yard-green");
            else if (r > 8 && c > 8) cell.classList.add("yard-yellow");
            else if (r > 8 && c < 6) cell.classList.add("yard-blue");
            else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) cell.classList.add("center-goal");
            else if (r === 7 && c > 0 && c < 6) cell.classList.add("path-red");
            else if (c === 7 && r > 0 && r < 6) cell.classList.add("path-green");
            else if (r === 7 && c > 8 && c < 14) cell.classList.add("path-yellow");
            else if (c === 7 && r > 8 && r < 14) cell.classList.add("path-blue");

            board.appendChild(cell);
        }
    }
}

// Maps logical position (0..57) roughly onto visual board cells for display
function getCellForToken(slotIndex, token) {
    if (token.pos === -1) {
        const yardCoords = [
            [[1,1],[1,4],[4,1],[4,4]],     // Red
            [[1,10],[1,13],[4,10],[4,13]], // Green
            [[10,10],[10,13],[13,10],[13,13]], // Yellow
            [[10,1],[10,4],[13,1],[13,4]]  // Blue
        ];
        return yardCoords[slotIndex][token.id];
    }
    if (token.pos >= 57) return [7, 7]; // Center Goal
    // Distribute active track around center ring
    const angle = ((token.pos + slotIndex * 13) % 52) / 52 * Math.PI * 2;
    const r = Math.max(0, Math.min(14, Math.round(7 + Math.sin(angle) * 6)));
    const c = Math.max(0, Math.min(14, Math.round(7 + Math.cos(angle) * 6)));
    return [r, c];
}

// --- MAIN RENDER LOOP ---
function render() {
    const state = loadState();
    const lobbyEl = document.getElementById("lobby-container");
    const gameEl = document.getElementById("game-container");

    if (state.status === "lobby") {
        lobbyEl.style.display = "block";
        gameEl.style.display = "none";
        renderLobby(state, localSlotId, {
            onClaimSlot: (index, name, token, color) => {
                localSlotId = index;
                state.players[index] = {
                    claimed: true,
                    name,
                    token,
                    color,
                    tokens: createPlayerTokens(index)
                };
                saveState(state);
            },
            onStartGame: () => {
                const firstActive = state.players.findIndex(p => p && p.claimed);
                state.status = "playing";
                state.currentTurn = firstActive;
                saveState(state);
            },
            onResetGame: () => {
                localSlotId = null;
                saveState(createInitialGameState());
            }
        });
        return;
    }

    // Playing View
    lobbyEl.style.display = "none";
    gameEl.style.display = "block";
    buildBoardGrid();

    const activePlayer = state.players[state.currentTurn];
    document.getElementById("turn-indicator").textContent =
        state.winner !== null
            ? `${state.players[state.winner].name} Wins!`
            : `Turn: ${activePlayer.token} ${activePlayer.name} (${activePlayer.color.toUpperCase()})`;

    document.getElementById("dice-result").textContent = state.lastRoll ?? "-";

    const rollBtn = document.getElementById("roll-dice-btn");
    rollBtn.disabled = state.hasRolled || state.winner !== null;
    rollBtn.onclick = () => {
        const roll = rollDice();
        state.lastRoll = roll;
        state.hasRolled = true;

        // If no token can move, auto-pass turn
        const hasValidMove = activePlayer.tokens.some(t => canMoveToken(t, roll));
        if (!hasValidMove) {
            state.currentTurn = getNextTurn(state.currentTurn, state.players, roll);
            state.hasRolled = false;
        }
        saveState(state);
    };

    // Draw Tokens
    state.players.forEach((player, pIdx) => {
        if (!player || !player.claimed) return;
        player.tokens.forEach(token => {
            const [r, c] = getCellForToken(pIdx, token);
            const cell = document.getElementById(`cell-${r}-${c}`);
            if (!cell) return;

            const el = document.createElement("div");
            el.className = `token token-${player.color}`;
            el.textContent = player.token;

            const isPlayable = state.hasRolled && pIdx === state.currentTurn && canMoveToken(token, state.lastRoll);
            if (isPlayable) {
                el.classList.add("playable");
                el.onclick = () => {
                    token.pos = token.pos === -1 ? 0 : token.pos + state.lastRoll;
                    if (checkWinCondition(player)) {
                        state.winner = pIdx;
                    } else {
                        state.currentTurn = getNextTurn(state.currentTurn, state.players, state.lastRoll);
                        state.hasRolled = false;
                    }
                    saveState(state);
                };
            }
            cell.appendChild(el);
        });
    });
}

window.addEventListener("storage", render);
render();
