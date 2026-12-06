// tower.js — draws the word tower into #tower from game state.
// One DOM row per floor: floor number, the word, points earned.
// The newest floor gets .top, the seed floor gets .seed, and a finished
// climb gets a glowing cap and flag on top.
export function renderTower(towerEl, state, lastPoints = null) {
  towerEl.innerHTML = "";
  if (state.won) {
    const cap = document.createElement("div");
    cap.id = "spire-cap";
    cap.textContent = "★";
    towerEl.appendChild(cap);
    const flag = document.createElement("div");
    flag.id = "spire-flag";
    flag.textContent = "SPIRE COMPLETE";
    towerEl.appendChild(flag);
  }
  state.tower.forEach((word, i) => {
    const row = document.createElement("div");
    row.className = "floor" + (i === 0 ? " seed" : "") + (i === state.tower.length - 1 ? " top" : "");
    const no = document.createElement("span");
    no.className = "floor-no";
    no.textContent = "F" + (i + 1);
    const w = document.createElement("span");
    w.className = "word";
    w.textContent = word;
    const pts = document.createElement("span");
    pts.className = "floor-pts";
    // Only the just-stacked top floor shows its points; older floors stay clean.
    pts.textContent = i === 0 ? "SEED" : (lastPoints && i === state.tower.length - 1 ? "+" + lastPoints : "");
    row.append(no, w, pts);
    towerEl.appendChild(row);
  });
}
