// playerlobby.js
import { TOKEN_LIBRARY } from './playertokens.js';

export function renderLobby(container, state, localSlot, onClaim, onStartGame) {
  container.innerHTML = '';

  const title = document.createElement('h2');
  title.textContent = 'Claim a Slot (4 Players)';
  container.appendChild(title);

  const takenTokens = state.slots.filter(s => s.claimed).map(s => s.tokenId);

  state.slots.forEach((slot, index) => {
    const card = document.createElement('div');
    card.className = 'slot-card';

    if (slot.claimed) {
      const img = document.createElement('img');
      const tokenObj = TOKEN_LIBRARY.find(t => t.id === slot.tokenId);
      img.src = tokenObj ? tokenObj.src : '';
      const info = document.createElement('span');
      info.textContent = `Slot ${index + 1}: ${slot.name}` + (localSlot === index ? ' (You)' : '');
      card.append(img, info);
    } else if (localSlot === null) {
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.placeholder = `Player ${index + 1} name`;

      const tokenSelect = document.createElement('select');
      TOKEN_LIBRARY.forEach(t => {
        if (!takenTokens.includes(t.id)) {
          const opt = document.createElement('option');
          opt.value = t.id;
          opt.textContent = t.label;
          tokenSelect.appendChild(opt);
        }
      });

      const claimBtn = document.createElement('button');
      claimBtn.textContent = 'Claim Slot';
      claimBtn.onclick = () => {
        const name = nameInput.value.trim() || `Player ${index + 1}`;
        onClaim(index, name, tokenSelect.value);
      };

      card.append(nameInput, tokenSelect, claimBtn);
    } else {
      card.textContent = `Slot ${index + 1}: Open`;
    }

    container.appendChild(card);
  });

  const claimedCount = state.slots.filter(s => s.claimed).length;
  const startBtn = document.createElement('button');
  startBtn.textContent = `Start Game (${claimedCount}/4 ready)`;
  startBtn.disabled = claimedCount < 1; // Set to < 4 if you want to require all 4
  startBtn.style.marginTop = '12px';
  startBtn.onclick = onStartGame;
  container.appendChild(startBtn);
}
