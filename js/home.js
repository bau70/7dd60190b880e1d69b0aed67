// Scritta verde in fondo: il cuore bianco resta attaccato all'ultima parola.
const words = CONFIG.firma.trim().split(" ");
const ending = document.createElement("span");
ending.className = "nowrap";
ending.innerHTML = ' <svg class="white-heart" viewBox="0 0 24 24" role="img" aria-label="cuore bianco"><path d="M12 21C5 15.500 2 12.200 2 8.500A5.500 5.500 0 0 1 12 5.300 5.500 5.500 0 0 1 22 8.500C22 12.200 19 15.500 12 21z"/></svg>';
ending.prepend(words.pop());
document.getElementById("signature").append(`${words.join(" ")} `, ending);

const grid = document.getElementById("calendar");
const progress = document.getElementById("progress");

function renderDoors(lockedDays) {
  const opened = openedDays();
  grid.replaceChildren();
  for (let g = 1; g <= 25; g++) {
    const locked = lockedDays[g - 1];
    const done = !locked && opened.includes(g);
    const state = locked ? "locked" : done ? "opened" : "ready";
    const label = { locked: "ancora chiusa", opened: "già aperta", ready: "da aprire" }[state];
    const icon = { locked: ICONS.lock, opened: ICONS.check, ready: ICONS.heart }[state];
    const item = document.createElement("li");
    item.className = "reveal";
    item.innerHTML = `
      <a class="door ${state}" href="${dayUrl(g)}" aria-label="${longDate(g)}, ${label}">
        <span class="door-number">${g}</span>
        <span class="door-month">dicembre</span>
        <span class="door-icon">${icon}</span>
        ${done ? '<span class="door-state">Aperta</span>' : ""}
      </a>`;
    grid.append(item);
  }
  const count = opened.length;
  progress.textContent = count === 1 ? "Hai aperto 1 casella su 25" : `Hai aperto ${count} caselle su 25`;
  revealOnScroll();
}

async function refresh() {
  const days = Array.from({ length: 25 }, (_, i) => i + 1);
  try {
    renderDoors(await Promise.all(days.map(isLocked)));
  } catch {
    renderDoors(days.map(() => true));
    progress.textContent = "Serve la connessione per controllare la data. Ricarica la pagina.";
  }
}
refresh();
// Tornando indietro da una casella la pagina può essere quella in memoria: si aggiorna.
window.addEventListener("pageshow", (event) => { if (event.persisted) refresh(); });

const photos = document.getElementById("photos");
[1, 2, 3].forEach((i) => photos.append(photoSlot(`home-${i}`, i, HOME_KEY)));

document.querySelector('a[href="#days"]').addEventListener("click", (event) => {
  event.preventDefault();
  document.getElementById("days").scrollIntoView();
});
