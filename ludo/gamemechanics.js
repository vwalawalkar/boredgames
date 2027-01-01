// gamemechanics.js
import { renderBoard } from './board.js';
import { createTokenElement } from './playertokens.js';
import { renderLobby } from './playerlobby.js';
import {
  createInitialState,
  rollDice,
  canMoveToken,
  getTokenCoordinates,
  getNextTurnSlot,
  checkAllPlayersWon
} from './game.js';

// Replace with your Firebase project config
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const gameRef = db.ref('active_ludo_game');

let gameState = null;
let localSlot = sessionStorage.getItem('ludo_slot')
  ? Number(sessionStorage.getItem('ludo_slot'))
  : null;

const lobbyEl = document.getElementById('lobby-container');
const gameAreaEl = document.getElementById('game-area');
const boardEl = document.getElementById('board-container');
const turnEl = document.getElementById('turn-indicator');
const diceEl = document.getElementById('dice-result');
const rollBtn = document.getElementById('roll-btn');
const resetBtn = document.getElementById('reset-game-btn');

renderBoard(boardEl);

// Subscribe to live state changes
gameRef.on('value', (snapshot) => {
  if (!snapshot.exists()) {
    gameRef.set(createInitialState());
    return;
  }
  gameState = snapshot.val();
  render();
});

function render() {
  if (gameState.phase === 'lobby') {
    lobbyEl.classList.remove('hidden');
    gameAreaEl.classList.add('hidden');
    renderLobby(lobbyEl, gameState, localSlot, handleClaimSlot, handleStartGame);
    return;
  }

  lobbyEl.classList.add('hidden');
  gameAreaEl.classList.remove('hidden');

  const activePlayer = gameState.slots[gameState.currentSlot];
  const isMyTurn = localSlot === gameState.currentSlot;

  turnEl.textContent = gameState.phase === 'won'
    ? 'Co-op Victory! All tokens made it home!'
    : `Turn: ${activePlayer.name}` + (isMyTurn ? ' (Your Turn)' : '');

  diceEl.textContent = gameState.dice ?? '-';
  rollBtn.disabled = !isMyTurn || gameState.rolled || gameState.phase === 'won';

  // Clear existing tokens and re-draw
  boardEl.querySelectorAll('.token-img').forEach(el => el.remove());

  gameState.slots.forEach((slot, sIdx) => {
    if (!slot.claimed) return;
    slot.tokens.forEach((progress, tIdx) => {
      const [r, c] = getTokenCoordinates(sIdx, slot.color, progress, tIdx);
      const cell = boardEl.querySelector(`[data-coord="${r},${c}"]`);
      if (!cell) return;

      const clickable = isMyTurn && gameState.rolled && sIdx === localSlot && canMoveToken(progress, gameState.dice);
      const tokenEl = createTokenElement(slot.tokenId, sIdx, tIdx, clickable, handleMoveToken);
      cell.appendChild(tokenEl);
    });
  });
}

function handleClaimSlot(slotIndex, name, tokenId) {
  localSlot = slotIndex;
  sessionStorage.setItem('ludo_slot', String(slotIndex));
  gameRef.child(`slots/${slotIndex}`).update({ claimed: true, name, tokenId });
}

function handleStartGame() {
  const firstClaimed = gameState.slots.findIndex(s => s.claimed);
  gameRef.update({ phase: 'playing', currentSlot: firstClaimed >= 0 ? firstClaimed : 0 });
}

rollBtn.addEventListener('click', () => {
  const value = rollDice();
  const myTokens = gameState.slots[localSlot].tokens;
  const hasMove = myTokens.some(t => canMoveToken(t, value));

  if (!hasMove) {
    // Auto-pass turn if no legal move
    gameRef.update({
      dice: value,
      rolled: false,
      currentSlot: value === 6 ? localSlot : getNextTurnSlot(gameState)
    });
  } else {
    gameRef.update({ dice: value, rolled: true });
  }
});

function handleMoveToken(slotIndex, tokenIndex) {
  const currentProgress = gameState.slots[slotIndex].tokens[tokenIndex];
  const nextProgress = currentProgress === -1 ? 0 : currentProgress + gameState.dice;

  const updatedState = structuredClone(gameState);
  updatedState.slots[slotIndex].tokens[tokenIndex] = nextProgress;

  const won = checkAllPlayersWon(updatedState);
  const nextSlot = gameState.dice === 6 ? slotIndex : getNextTurnSlot(updatedState);

  gameRef.update({
    [`slots/${slotIndex}/tokens/${tokenIndex}`]: nextProgress,
    rolled: false,
    phase: won ? 'won' : 'playing',
    currentSlot: nextSlot
  });
}

resetBtn.addEventListener('click', () => {
  sessionStorage.removeItem('ludo_slot');
  localSlot = null;
  gameRef.set(createInitialState());
});
