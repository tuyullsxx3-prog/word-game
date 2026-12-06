// rack.js — the on-screen letter rack under the tower.
// Always shows the required first letter first (highlighted blue),
// then a shuffle of vowels and common consonants the player can tap
// to spell a word without typing. Tapping a tile appends its letter.
const FILLER = "AEIOUAEIOURSTLNCDMPGHBFY".split("");

export function renderRack(rackEl, requiredLetter, onTap) {
  rackEl.innerHTML = "";
  const tiles = [requiredLetter];
  const pool = [...FILLER];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  tiles.push(...pool.slice(0, 11));
  for (const ch of tiles) {
    const t = document.createElement("button");
    t.type = "button";
    t.className = "tile" + (ch === requiredLetter ? " required" : "");
    t.textContent = ch;
    t.title = ch === requiredLetter ? "Your word must start with " + ch : "Tap to add " + ch;
    t.addEventListener("click", () => onTap(ch));
    rackEl.appendChild(t);
  }
  // A backspace tile so mouse-only players can fix a typo.
  const back = document.createElement("button");
  back.type = "button";
  back.className = "tile wide";
  back.textContent = "⌫";
  back.title = "Delete last letter";
  back.addEventListener("click", () => onTap("⌫"));
  rackEl.appendChild(back);
}
