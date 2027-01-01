// board.js
export const BOARD_SIZE = 15;

// The 52-square outer track in [row, col] coordinates
export const MAIN_TRACK = [
  [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]
];

export const HOME_COLUMNS = {
  red:    [[7,1],[7,2],[7,3],[7,4],[7,5]],
  green:  [[1,7],[2,7],[3,7],[4,7],[5,7]],
  yellow: [[7,13],[7,12],[7,11],[7,10],[7,9]],
  blue:   [[13,7],[12,7],[11,7],[10,7],[9,7]]
};

export const BASE_SPOTS = {
  red:    [[2,2],[2,3],[3,2],[3,3]],
  green:  [[2,11],[2,12],[3,11],[3,12]],
  yellow: [[11,11],[11,12],[12,11],[12,12]],
  blue:   [[11,2],[11,3],[12,2],[12,3]]
};

export function renderBoard(container) {
  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'board-grid';

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.coord = `${r},${c}`;

      // Corner home bases
      if (r < 6 && c < 6) cell.classList.add('home-red');
      else if (r < 6 && c > 8) cell.classList.add('home-green');
      else if (r > 8 && c > 8) cell.classList.add('home-yellow');
      else if (r > 8 && c < 6) cell.classList.add('home-blue');
      else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) cell.classList.add('center');

      // Home stretch paths
      if (r === 7 && c >= 1 && c <= 5) cell.classList.add('path-red');
      if (c === 7 && r >= 1 && r <= 5) cell.classList.add('path-green');
      if (r === 7 && c >= 9 && c <= 13) cell.classList.add('path-yellow');
      if (c === 7 && r >= 9 && r <= 13) cell.classList.add('path-blue');

      grid.appendChild(cell);
    }
  }
  container.appendChild(grid);
}
