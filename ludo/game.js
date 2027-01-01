export const TOTAL_TRACK_STEPS = 51; // 0 to 51 on the shared track

export function createInitialGameState() {
    return {
        status: "lobby", // "lobby" | "playing" | "finished"
        currentTurn: 0,
        lastRoll: null,
        hasRolled: false,
        winner: null,
        players: [null, null, null, null] // 4 slots
    };
}

export function createPlayerTokens(slotIndex) {
    // Each player starts with 4 tokens in their yard (position: -1)
    return [
        { id: 0, pos: -1 },
        { id: 1, pos: -1 },
        { id: 2, pos: -1 },
        { id: 3, pos: -1 }
    ];
}

export function rollDice() {
    return Math.floor(Math.random() * 6) + 1;
}

export function canMoveToken(token, roll) {
    // Must roll a 6 to leave the yard
    if (token.pos === -1) return roll === 6;
    // Cannot overshoot the final home goal (57)
    if (token.pos + roll > 57) return false;
    return true;
}

export function getNextTurn(currentTurn, players, lastRoll) {
    // Rolling a 6 grants an extra turn
    if (lastRoll === 6) return currentTurn;

    let next = (currentTurn + 1) % 4;
    // Skip unclaimed slots
    while (!players[next] || !players[next].claimed) {
        next = (next + 1) % 4;
    }
    return next;
}

export function checkWinCondition(player) {
    return player.tokens.every(t => t.pos === 57);
}
