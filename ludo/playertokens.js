// playertokens.js
export const TOKEN_LIBRARY = [
  { id: 'red',    label: 'Red',    src: 'images/p1.png' },
  { id: 'green',  label: 'Green',  src: 'images/p2.png' },
  { id: 'yellow', label: 'Yellow', src: 'images/p3.png' },
  { id: 'blue',   label: 'Blue',   src: 'images/p4.png' }
];

export function getTokenSrc(tokenId) {
  const found = TOKEN_LIBRARY.find(t => t.id === tokenId);
  return found ? found.src : 'images/red.png';
}

export function createTokenElement(tokenId, slotIndex, tokenIndex, isClickable, onClick) {
  const img = document.createElement('img');
  img.src = getTokenSrc(tokenId);
  img.alt = `${tokenId} token ${tokenIndex + 1}`;
  img.className = 'token-img' + (isClickable ? ' clickable' : '');
  img.dataset.slot = slotIndex;
  img.dataset.token = tokenIndex;

  if (isClickable && onClick) {
    img.addEventListener('click', () => onClick(slotIndex, tokenIndex));
  }
  return img;
}
