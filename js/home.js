document.getElementById("signature").textContent = CONFIG.firma;

const grid = document.getElementById("calendar");
for (let g = 1; g <= 25; g++) {
  const locked = isLocked(g);
  const item = document.createElement("li");
  item.className = "reveal";
  item.innerHTML = `
    <a class="door${locked ? " locked" : ""}" href="${dayUrl(g)}"
       aria-label="${longDate(g)}${locked ? ", ancora chiusa" : ""}">
      <span class="door-number">${g}</span>
      <span class="door-month">dicembre</span>
      <span class="door-icon">${locked ? ICONS.lock : ICONS.heart}</span>
    </a>`;
  grid.append(item);
}

const photos = document.getElementById("photos");
[1, 2, 3].forEach((i) => photos.append(photoSlot(`home-${i}`, i)));

document.querySelector('a[href="#days"]').addEventListener("click", (event) => {
  event.preventDefault();
  document.getElementById("days").scrollIntoView();
});

revealOnScroll();
