// Funzioni condivise: date, gattina, neve, foto, comparsa allo scroll.
const params = new URLSearchParams(location.search);
const PREVIEW = params.get("anteprima") === "1";
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const pad = (n) => String(n).padStart(2, "0");
const dayDate = (g) => new Date(CONFIG.anno, 11, g);
const longDate = (g) =>
  new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long" }).format(dayDate(g));
const weekday = (g) =>
  new Intl.DateTimeFormat("it-IT", { weekday: "long" }).format(dayDate(g));
const isLocked = (g) => CONFIG.bloccaGiorniFuturi && !PREVIEW && new Date() < dayDate(g);
// La chiave arriva dal QR (dopo il #) e resta memorizzata sul telefono.
function readKey() {
  const fromUrl = location.hash.match(/k=([A-Za-z0-9_-]{22})/);
  try {
    if (fromUrl) localStorage.setItem("chiave", fromUrl[1]);
    return fromUrl ? fromUrl[1] : localStorage.getItem("chiave");
  } catch {
    return fromUrl ? fromUrl[1] : null;
  }
}
const KEY = readKey();
const keyHash = KEY ? `#k=${KEY}` : "";
const dayUrl = (g) => `giorno.html?g=${g}${PREVIEW ? "&anteprima=1" : ""}${keyHash}`;
const homeUrl = () => `index.html${PREVIEW ? "?anteprima=1" : ""}${keyHash}`;

// Elenco dei file cifrati, creato da prepara.command.
const manifest = fetch("media/manifest.json", { cache: "no-cache" })
  .then((response) => (response.ok ? response.json() : Promise.reject(new Error("manifest"))));
manifest.catch(() => {});

const fromBase64 = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

// Scarica un file cifrato, lo apre con la chiave e restituisce un indirizzo locale.
async function decryptFile(entry) {
  const response = await fetch(`media/${entry.file}`);
  if (!response.ok) throw new Error("download");
  const data = new Uint8Array(await response.arrayBuffer());
  const key = await crypto.subtle.importKey("raw", fromBase64(KEY), "AES-GCM", false, ["decrypt"]);
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.subarray(0, 12) }, key, data.subarray(12));
  return URL.createObjectURL(new Blob([clear], { type: entry.type }));
}

const KITTY_IMG = `<img class="kitty" src="img/kitty.png" width="622" height="795" alt="Hello Kitty con il cappottino di Natale">`;

const ICONS = {
  camera: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l1.5 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.500zm3 5a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zm0 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.5 2 12.2 2 8.500A5.500 5.500 0 0 1 12 5.300 5.500 5.500 0 0 1 22 8.500C22 12.200 19 15.500 12 21z"/></svg>`
};

function mountKitty() {
  document.querySelectorAll("[data-kitty]").forEach((el) => (el.innerHTML = KITTY_IMG));
}

// Mostra la foto se c'è e se la chiave è giusta; altrimenti resta lo slot vuoto.
function photoSlot(name, index) {
  const figure = document.createElement("figure");
  figure.className = "polaroid reveal";
  figure.tabIndex = 0;
  figure.innerHTML = `<div class="photo-empty">${ICONS.camera}<span>Qui arriva una nostra foto</span>${
    PREVIEW ? `<code>foto/${name}.jpg</code>` : ""
  }</div>`;
  if (KEY) {
    manifest.then(async (list) => {
      const entry = list.foto[name];
      if (!entry) return;
      const img = new Image();
      img.alt = `Noi due, foto ${index}`;
      img.src = await decryptFile(entry);
      figure.replaceChildren(img);
    }).catch(() => {});
  }
  return figure;
}

function revealOnScroll() {
  const items = document.querySelectorAll(".reveal:not(.visible)");
  if (REDUCED || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.1 });
  items.forEach((el) => observer.observe(el));
}

function startSnow() {
  const canvas = document.getElementById("snow");
  if (!canvas || REDUCED) return;
  const ctx = canvas.getContext("2d");
  const color = getComputedStyle(document.documentElement).getPropertyValue("--white").trim();
  let flakes = [];
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = Math.min(90, Math.round(window.innerWidth / 8));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.5 + Math.random() * 3,
      v: 0.3 + Math.random() * 0.8,
      p: Math.random() * Math.PI * 2
    }));
  };
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    flakes.forEach((f) => {
      f.y += f.v;
      f.p += 0.01;
      f.x += Math.sin(f.p) * 0.4;
      if (f.y > canvas.height + 5) { f.y = -5; f.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(draw);
  };
  resize();
  window.addEventListener("resize", resize);
  draw();
}

mountKitty();
startSnow();
