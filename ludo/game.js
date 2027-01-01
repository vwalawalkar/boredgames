// game.js
import { MAIN_TRACK, HOME_COLUMNS, BASE_SPOTS } from './board.js';

export const SLOT_COLORS = ['red', 'green', 'yellow', 'blue'];
export const START_OFFSETS = [0, 13, 26, 39];

export function createInitialState() {
  return {
    phase: 'lobby', // 'lobby' | 'playing' | 'won'
    currentSlot: 0,
    dice: null,
    rolled: false,
    slots: SLOT_COLORS.map(color => ({
      color,
      claimed: false,
      name: '',
      tokenId: color,
      tokens: [-1, -1, -1, -1] // -1 = base, 0..50 = track steps, 51..55 = home stretch, 56 = finished
    }))
  };
}

export function rollDice() {
  return Math.floor(Math.random() * 6) + 1;
}

export function canMoveToken(progress, dice) {
  if (progress === 56) return false; // Already finished
  if (progress === -1) return dice === 6;
  return progress + dice <= 56;
}

export function getTokenCoordinates(slotIndex, color, progress, tokenIndex) {
  if (progress === -1) return BASE_SPOTS[color][tokenIndex];
  if (progress === 56) return [7, 7]; // Center
  if (progress >= 51) return HOME_COLUMNS[color][progress - 51];

  const trackIndex = (START_OFFSETS[slotIndex] + progress) % MAIN_TRACK.length;
  return MAIN_TRACK[trackIndex];
}

export function getNextTurnSlot(state) {
  let next = (state.currentSlot + 1) % 4;
  for (let i = 0; i < 4; i++) {
    if (state.slots[next].claimed) return next;
    next = (next + 1) % 4;
  }
  return state.currentSlot;
}

export function checkAllPlayersWon(state) {
  const active = state.slots.filter(s => s.claimed);
  return active.length > 0 && active.every(s => s.tokens.every(t => t === 56));
}
