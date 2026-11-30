const day = Number(params.get("g"));
if (!Number.isInteger(day) || day < 1 || day > 25) {
  location.replace(homeUrl());
} else {
  renderDay(day);
}

function renderDay(g) {
  const data = CONFIG.giorni[g] || {};
  document.title = `${longDate(g)} · Il nostro Avvento`;
  document.getElementById("weekday").textContent = weekday(g);
  document.getElementById("date").textContent = longDate(g);
  document.getElementById("home-link").href = homeUrl();
  setNav("prev", g - 1);
  setNav("next", g + 1);

  if (isLocked(g)) {
    const days = Math.ceil((dayDate(g) - new Date()) / 86400000);
    document.getElementById("locked").hidden = false;
    document.getElementById("locked-title").textContent = `Si apre il ${longDate(g)}`;
    document.getElementById("locked-text").textContent =
      days === 1 ? "Manca solo un giorno." : `Mancano ${days} giorni.`;
    return;
  }

  document.getElementById("content").hidden = false;
  document.getElementById("title").textContent = data.titolo || `Casella numero ${g}`;
  document.getElementById("message").textContent =
    data.messaggio || `Un pensiero per te, ${CONFIG.nomeLei}.`;
  document.getElementById("signature").textContent = CONFIG.firma;

  const player = setupVideo(g, data);

  const photos = document.getElementById("photos");
  [1, 2, 3].forEach((i) => photos.append(photoSlot(`${pad(g)}-${i}`, i)));

  const gift = document.getElementById("gift");
  gift.addEventListener("click", () => {
    gift.hidden = true;
    const frame = document.getElementById("video-frame");
    frame.hidden = false;
    burstHearts(frame);
    // Il tocco sul regalo autorizza il browser ad avviare il video con l'audio.
    player.opened = true;
    if (player.video) player.video.play().catch(() => {});
    else if (player.youtube) frame.querySelector("iframe").src += "&autoplay=1";
    frame.focus();
  });

  revealOnScroll();
}

function setNav(id, g) {
  const link = document.getElementById(id);
  if (g < 1 || g > 25) {
    link.hidden = true;
    return;
  }
  link.href = dayUrl(g);
  link.querySelector("span").textContent = longDate(g);
}

function youtubeId(url) {
  const match = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return match ? match[1] : null;
}

function setupVideo(g, data) {
  const frame = document.getElementById("video-frame");
  const id = data.youtube && youtubeId(data.youtube);

  if (id) {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0`;
    iframe.title = `Video del ${longDate(g)}`;
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    frame.append(iframe);
    return { youtube: true };
  }

  const player = { opened: false };
  const notice = (html) => {
    const box = document.createElement("div");
    box.className = "video-empty";
    box.innerHTML = `${ICONS.heart}<p>${html}</p>${PREVIEW ? `<code>video/${pad(g)}.mp4</code>` : ""}`;
    frame.replaceChildren(box);
  };

  if (!KEY) {
    notice("Inquadra il QR del bigliettino<br>per vedere il video e le foto.");
    return player;
  }
  notice("Sto scartando il tuo video...");

  manifest.then(async (list) => {
    const entry = list.video[pad(g)];
    if (!entry) {
      notice("Il video di oggi sta arrivando.<br>Torna tra poco!");
      return;
    }
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.addEventListener("error", () => notice("Questo telefono non riesce a riprodurre il video."));
    video.src = await decryptFile(entry);
    frame.replaceChildren(video);
    player.video = video;
    if (player.opened) video.play().catch(() => {});
  }).catch(() => notice("Non riesco ad aprire il video.<br>Inquadra di nuovo il QR o ricarica la pagina."));

  return player;
}

function burstHearts(target) {
  if (REDUCED) return;
  const box = target.getBoundingClientRect();
  for (let i = 0; i < 18; i++) {
    const heart = document.createElement("span");
    heart.className = "burst";
    heart.innerHTML = ICONS.heart;
    heart.style.left = `${box.left + box.width / 2}px`;
    heart.style.top = `${box.top + 80}px`;
    heart.style.setProperty("--dx", `${(Math.random() - 0.5) * 300}px`);
    heart.style.setProperty("--dy", `${(Math.random() - 0.7) * 280}px`);
    heart.addEventListener("animationend", () => heart.remove());
    document.body.append(heart);
  }
}
