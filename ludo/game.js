// --- Configuration & Board Coordinates ---
const PLAYERS = [
  { id: "red",    name: "Red",    isBot: false, startIdx: 0,  homeCoords: [[1,1],[1,4],[4,1],[4,4]] },
  { id: "green",  name: "Green",  isBot: true,  startIdx: 13, homeCoords: [[1,10],[1,13],[4,10],[4,13]] },
  { id: "yellow", name: "Yellow", isBot: true,  startIdx: 26, homeCoords: [[10,10],[10,13],[13,10],[13,13]] },
  { id: "blue",   name: "Blue",   isBot: true,  startIdx: 39, homeCoords: [[10,1],[10,4],[13,1],[13,4]] }
];

// 52-step shared outer track (row, col)
const MAIN_PATH = [
  [6,1],[6,2],[6,3],[6,4],[6,5], [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],[0,8], [1,8],[2,8],[3,8],[4,8],[5,8], [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],[8,14], [8,13],[8,12],[8,11],[8,10],[8,9], [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],[14,6], [13,6],[12,6],[11,6],[10,6],[9,6], [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],[6,0]
];

const HOME_STRETCH = {
  red:    [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
  green:  [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
  yellow: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
  blue:   [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
};

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

// --- Game State ---
let currentPlayerIdx = 0;
let diceRoll = null;
let waitingForMove = false;
let gameOver = false;
// progress: -1 = in yard, 0..50 = main track steps, 51..56 = home stretch (56 = finished)
let tokens = {};

// --- DOM Elements ---
const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status-message");
const diceEl = document.getElementById("dice");
const diceValEl = document.getElementById("dice-value");
const rollBtn = document.getElementById("roll-btn");
const resetBtn = document.getElementById("reset-btn");
const playerListEl = document.getElementById("player-list");

// --- Initialization ---
function initGame() {
  currentPlayerIdx = 0;
  diceRoll = null;
  waitingForMove = false;
  gameOver = false;
  tokens = {};

  PLAYERS.forEach(p => {
    tokens[p.id] = [-1, -1, -1, -1];
  });

  buildBoardCells();
  renderPlayerList();
  renderTokens();
  updateStatus(`${PLAYERS[currentPlayerIdx].name}'s turn — Roll the dice!`);
  diceValEl.textContent = "?";
  rollBtn.disabled = PLAYERS[currentPlayerIdx].isBot;

  if (PLAYERS[currentPlayerIdx].isBot) {
    setTimeout(handleRoll, 600);
  }
}

function buildBoardCells() {
  boardEl.innerHTML = "";
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const cell = document.createElement("div");
      cell.classList.add("cell");
      cell.dataset.r = r;
      cell.dataset.c = c;

      // Paint 4 Corner Home Yards
      if (r < 6 && c < 6) cell.classList.add("home-red");
      else if (r < 6 && c > 8) cell.classList.add("home-green");
      else if (r > 8 && c > 8) cell.classList.add("home-yellow");
      else if (r > 8 && c < 6) cell.classList.add("home-blue");

      // Paint Home Stretches
      Object.entries(HOME_STRETCH).forEach(([color, coords]) => {
        if (coords.some(([hr, hc]) => hr === r && hc === c)) {
          cell.classList.add(`home-${color}`);
        }
      });

      // Mark Safe Stars
      MAIN_PATH.forEach(([pr, pc], idx) => {
        if (pr === r && pc === c && SAFE_INDICES.has(idx)) {
          cell.classList.add("safe-star");
        }
      });

      boardEl.appendChild(cell);
    }
  }
}

function getCell(r, c) {
  return boardEl.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
}

function getTokenCoords(player, tokenIdx) {
  const prog = tokens[player.id][tokenIdx];
  if (prog === -1) return player.homeCoords[tokenIdx];
  if (prog <= 50) return MAIN_PATH[(player.startIdx + prog) % 52];
  return HOME_STRETCH[player.id][prog - 51];
}

// --- Rendering ---
function renderTokens(movableIndices = []) {
  document.querySelectorAll(".token").forEach(el => el.remove());

  PLAYERS.forEach((p, pIdx) => {
    tokens[p.id].forEach((prog, tIdx) => {
      if (prog === 56) return; // Finished token
      const [r, c] = getTokenCoords(p, tIdx);
      const cell = getCell(r, c);
      if (!cell) return;

      const tokenEl = document.createElement("div");
      tokenEl.classList.add("token", p.id);

      if (pIdx === currentPlayerIdx && waitingForMove && movableIndices.includes(tIdx)) {
        tokenEl.classList.add("movable");
        if (!p.isBot) {
          tokenEl.addEventListener("click", () => moveToken(tIdx));
        }
      }
      cell.appendChild(tokenEl);
    });
  });
}

function renderPlayerList() {
  playerListEl.innerHTML = "";
  PLAYERS.forEach((p, idx) => {
    const finished = tokens[p.id].filter(val => val === 56).length;
    const card = document.createElement("div");
    card.className = `player-card ${p.id} ${idx === currentPlayerIdx ? "active" : ""}`;
    card.innerHTML = `
      <span>${p.name} (${finished}/4)</span>
      <button class="bot-toggle" data-idx="${idx}">${p.isBot ? "AI Bot" : "Human"}</button>
    `;
    playerListEl.appendChild(card);
  });

  document.querySelectorAll(".bot-toggle").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const idx = Number(e.target.dataset.idx);
      PLAYERS[idx].isBot = !PLAYERS[idx].isBot;
      renderPlayerList();
    });
  });
}

function updateStatus(msg) {
  statusEl.textContent = msg;
}

// --- Gameplay Logic ---
function getMovableTokens(player, roll) {
  const movable = [];
  tokens[player.id].forEach((prog, idx) => {
    if (prog === -1 && roll === 6) movable.push(idx);
    else if (prog >= 0 && prog + roll <= 56) movable.push(idx);
  });
  return movable;
}

function handleRoll() {
  if (gameOver || waitingForMove) return;

  rollBtn.disabled = true;
  diceEl.classList.add("rolling");

  setTimeout(() => {
    diceEl.classList.remove("rolling");
    diceRoll = Math.floor(Math.random() * 6) + 1;
    diceValEl.textContent = diceRoll;

    const player = PLAYERS[currentPlayerIdx];
    const movable = getMovableTokens(player, diceRoll);

    if (movable.length === 0) {
      updateStatus(`${player.name} rolled a ${diceRoll} — No valid moves.`);
      setTimeout(nextTurn, 900);
      return;
    }

    waitingForMove = true;
    renderTokens(movable);

    if (player.isBot) {
      updateStatus(`${player.name} (AI) rolled a ${diceRoll}...`);
      const choice = movable[Math.floor(Math.random() * movable.length)];
      setTimeout(() => moveToken(choice), 700);
    } else {
      updateStatus(`${player.name} rolled a ${diceRoll}. Select a highlighted token.`);
    }
  }, 400);
}

function moveToken(tokenIdx) {
  const player = PLAYERS[currentPlayerIdx];
  const prev = tokens[player.id][tokenIdx];
  const next = prev === -1 ? 0 : prev + diceRoll;
  tokens[player.id][tokenIdx] = next;

  let captured = false;

  // Check for Captures on the Main Track
  if (next >= 0 && next <= 50) {
    const absIdx = (player.startIdx + next) % 52;
    if (!SAFE_INDICES.has(absIdx)) {
      PLAYERS.forEach(other => {
        if (other.id === player.id) return;
        tokens[other.id].forEach((otherProg, oIdx) => {
          if (otherProg >= 0 && otherProg <= 50) {
            const otherAbs = (other.startIdx + otherProg) % 52;
            if (otherAbs === absIdx) {
              tokens[other.id][oIdx] = -1; // Send back to yard
              captured = true;
            }
          }
        });
      });
    }
  }

  waitingForMove = false;
  renderTokens();
  renderPlayerList();

  // Check Win Condition
  if (tokens[player.id].every(val => val === 56)) {
    gameOver = true;
    updateStatus(`🎉 ${player.name} wins the game!`);
    rollBtn.disabled = true;
    return;
  }

  // Bonus turn on rolling 6 or capturing
  if (diceRoll === 6 || captured) {
    updateStatus(`${player.name} ${captured ? "captured a token!" : "rolled a 6!"} Roll again.`);
    rollBtn.disabled = player.isBot;
    if (player.isBot) setTimeout(handleRoll, 800);
  } else {
    nextTurn();
  }
}

function nextTurn() {
  currentPlayerIdx = (currentPlayerIdx + 1) % PLAYERS.length;
  const player = PLAYERS[currentPlayerIdx];
  waitingForMove = false;
  renderPlayerList();
  renderTokens();
  updateStatus(`${player.name}'s turn — Roll the dice!`);
  rollBtn.disabled = player.isBot;

  if (player.isBot) {
    setTimeout(handleRoll, 700);
  }
}

// --- Event Listeners ---
rollBtn.addEventListener("click", handleRoll);
diceEl.addEventListener("click", handleRoll);
resetBtn.addEventListener("click", initGame);

// Start
initGame();

const roleManager = new window.LudoRoles.RoleManager({
  containerId: "role-claim-panel",
  onChange(roster) {
    PLAYERS.forEach((p) => {
      const entry = roster[p.id];
      if (!entry) return;
      p.isBot = entry.isBot;
      p.name = entry.username.trim() || (p.id[0].toUpperCase() + p.id.slice(1));
    });
    if (typeof renderPlayerList === "function") {
      renderPlayerList();
    }
  }
});

document.addEventListener("DOMContentLoaded", () => {
  roleManager.mount();
});
