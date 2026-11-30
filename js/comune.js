// Funzioni condivise: date, gattina, neve, foto, comparsa allo scroll.
const params = new URLSearchParams(location.search);
// L'anteprima funziona solo sul Mac di chi prepara il calendario, mai sul sito online.
const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const PREVIEW = LOCAL && params.get("anteprima") === "1";
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const pad = (n) => String(n).padStart(2, "0");
const dayDate = (g) => new Date(CONFIG.anno, 11, g);
const longDate = (g) =>
  new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long" }).format(dayDate(g));
const weekday = (g) =>
  new Intl.DateTimeFormat("it-IT", { weekday: "long" }).format(dayDate(g));

// Memoria sul telefono: chiavi dei bigliettini inquadrati e caselle aperte.
function load(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(name)) || fallback;
  } catch {
    return fallback;
  }
}
function save(name, value) {
  try {
    localStorage.setItem(name, JSON.stringify(value));
  } catch {
    // navigazione privata: si va avanti senza ricordare
  }
}
const openedDays = () => load("aperte", []);
const markOpened = (g) => save("aperte", [...new Set([...openedDays(), g])]);

// Ogni bigliettino ha la sua chiave (k), più quella delle foto iniziali (h).
// Arrivano dal QR, dopo il #, e non vengono inviate al server.
const hash = new URLSearchParams(location.hash.slice(1));
const validKey = (key) => (/^[A-Za-z0-9_-]{22}$/.test(key || "") ? key : null);
function homeKey() {
  const scanned = validKey(hash.get("h"));
  if (scanned) save("chiave-home", scanned);
  return scanned || load("chiave-home", null);
}
function dayKey(g) {
  const keys = load("chiavi", {});
  const scanned = Number(params.get("g")) === g ? validKey(hash.get("k")) : null;
  if (scanned) save("chiavi", { ...keys, [g]: scanned });
  return scanned || keys[g] || null;
}
const HOME_KEY = homeKey();

const dayUrl = (g) => `giorno.html?g=${g}${PREVIEW ? "&anteprima=1" : ""}`;
const homeUrl = () => `index.html${PREVIEW ? "?anteprima=1" : ""}`;

// La data di oggi in Italia la dice il server: cambiare l'ora del telefono non serve.
const today = fetch(`media/manifest.json?t=${Date.now()}`, { method: "HEAD", cache: "no-store" })
  .then((response) => {
    const now = new Date(response.headers.get("date") || "");
    if (!response.ok || Number.isNaN(now.getTime())) throw new Error("data");
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(now);
  });
today.catch(() => {});

const isoDay = (g) => `${CONFIG.anno}-12-${pad(g)}`;
// Se la data non si riesce a controllare, la casella resta chiusa.
async function isLocked(g) {
  if (!CONFIG.bloccaGiorniFuturi || PREVIEW) return false;
  const now = await today;
  if (isTestDay(now)) return false;
  return now < isoDay(g);
}
const isTestDay = (now) => Boolean(CONFIG.provaFinoAl) && now <= CONFIG.provaFinoAl;
// Un avviso ricorda che le date sono sbloccate.
today.then((now) => {
  if (!isTestDay(now)) return;
  const banner = document.createElement("p");
  banner.className = "test-banner";
  banner.textContent = "Modalità di prova: tutte le caselle sono sbloccate";
  document.querySelector("main").prepend(banner);
}).catch(() => {});
const daysUntil = async (g) => Math.round((Date.parse(isoDay(g)) - Date.parse(await today)) / 86400000);

// Elenco dei file cifrati, creato da prepara.command.
const manifest = fetch("media/manifest.json", { cache: "no-cache" })
  .then((response) => (response.ok ? response.json() : Promise.reject(new Error("manifest"))));
manifest.catch(() => {});

const fromBase64 = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

// Scarica un file cifrato, lo apre con la chiave e restituisce un indirizzo locale.
async function decryptFile(entry, secret) {
  const response = await fetch(`media/${entry.file}`);
  if (!response.ok) throw new Error("download");
  const data = new Uint8Array(await response.arrayBuffer());
  const key = await crypto.subtle.importKey("raw", fromBase64(secret), "AES-GCM", false, ["decrypt"]);
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.subarray(0, 12) }, key, data.subarray(12));
  return URL.createObjectURL(new Blob([clear], { type: entry.type }));
}

const KITTY_IMG = `<img class="kitty" src="img/kitty.png" width="622" height="795" alt="Hello Kitty con il cappottino di Natale">`;

const ICONS = {
  camera: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l1.5 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.500zm3 5a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zm0 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 17.500 4 12l2.200-2.200 3.300 3.300 8.300-8.300L20 7z"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.5 2 12.2 2 8.500A5.500 5.500 0 0 1 12 5.300 5.500 5.500 0 0 1 22 8.500C22 12.200 19 15.500 12 21z"/></svg>`
};

function mountKitty() {
  document.querySelectorAll("[data-kitty]").forEach((el) => (el.innerHTML = KITTY_IMG));
}

// Mostra la foto se c'è e se la chiave è giusta; altrimenti resta lo slot vuoto.
function photoSlot(name, index, secret) {
  const figure = document.createElement("figure");
  figure.className = "polaroid reveal";
  figure.tabIndex = 0;
  figure.innerHTML = `<div class="photo-empty">${ICONS.camera}<span>Qui arriva una nostra foto</span>${
    PREVIEW ? `<code>foto/${name}.jpg</code>` : ""
  }</div>`;
  if (secret) {
    manifest.then(async (list) => {
      const entry = list.foto[name];
      if (!entry) return;
      const img = new Image();
      img.alt = `Noi due, foto ${index}`;
      img.src = await decryptFile(entry, secret);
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

// Neve che cade, si posa in un manto basso e si sposta col dito.
function startSnow() {
  const canvas = document.getElementById("snow");
  if (!canvas || REDUCED) return;
  const ctx = canvas.getContext("2d");
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();
  const white = color("--white");
  const shade = color("--snow-shade");
  const shadow = `rgba(${color("--ink-rgb")}, .2)`;

  const STEP = 3;          // larghezza di una colonnina del manto
  const FINGER = 30;       // raggio del dito
  const SLOPE = 1.9;       // dislivello massimo tra colonnine vicine (circa 32 gradi)
  const GRAVITY = 0.28;
  const MAX_CLUMPS = 280;
  const CHUNK = 12;        // neve trasportata da ogni zolla lanciata
  let width = 0;
  let height = 0;
  let cap = 0;             // altezza massima: il manto non deve coprire i pulsanti
  let rest = 0;            // altezza media a cui smette di crescere
  let pile = [];
  let flakes = [];
  let clumps = [];

  const newFlake = (y) => ({
    x: Math.random() * width,
    y,
    r: 1.5 + Math.random() * 2.8,
    v: 0.35 + Math.random() * 0.8,
    p: Math.random() * Math.PI * 2
  });

  // Sul telefono la barra del browser cambia l'altezza: il manto va conservato.
  const resize = () => {
    const oldWidth = width;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    cap = Math.min(42, height * 0.06);
    rest = cap * 0.52;
    if (width === oldWidth) return;
    const old = pile;
    const count = Math.ceil(width / STEP) + 1;
    pile = Array.from({ length: count }, (_, i) =>
      old.length ? old[Math.floor((i * (old.length - 1)) / (count - 1))]
                 : rest * 0.75 + 3 * Math.sin(i / 14) + 1.5 * Math.sin(i / 5));
    flakes = Array.from({ length: Math.min(90, Math.round(width / 8)) }, () => newFlake(Math.random() * height));
  };

  const column = (x) => Math.max(0, Math.min(pile.length - 1, Math.round(x / STEP)));
  const surface = (x) => height - pile[column(x)];

  const deposit = (x, amount) => {
    const center = Math.max(2, Math.min(pile.length - 3, column(x)));
    for (let d = -2; d <= 2; d++) pile[center + d] += (amount * (3 - Math.abs(d))) / 9;
  };

  // Il dito scava: la neve tolta vola via a zolle e ricade più in là.
  const dig = (x, y, vx, vy) => {
    let carried = 0;
    for (let i = column(x - FINGER); i <= column(x + FINGER); i++) {
      const dx = i * STEP - x;
      if (Math.abs(dx) > FINGER) continue;
      const allowed = Math.max(0, height - (y + Math.sqrt(FINGER * FINGER - dx * dx)));
      if (pile[i] > allowed) {
        carried += pile[i] - allowed;
        pile[i] = allowed;
      }
    }
    while (carried > 0.01) {
      const side = Math.abs(vx) > 0.5 ? Math.sign(vx) : Math.random() < 0.5 ? -1 : 1;
      const front = x + side * (FINGER + Math.random() * 8);
      if (clumps.length >= MAX_CLUMPS) {
        deposit(front, carried);
        return;
      }
      const amount = Math.min(CHUNK, carried);
      carried -= amount;
      clumps.push({
        x: front,
        y: Math.min(y, height - 8) - Math.random() * 10,
        vx: vx * (0.15 + Math.random() * 0.3) + side * (0.4 + Math.random() * 1.8),
        vy: Math.min(0, vy * 0.25) - 0.8 - Math.random() * (1.2 + Math.min(3, Math.abs(vx) * 0.25)),
        r: 1.4 + Math.random() * 2.8,
        amount
      });
    }
  };

  const onSnow = (x, y) => y > surface(x) - FINGER;
  let last = null;
  const drag = (x, y) => {
    const now = performance.now();
    const from = last || { x, y, time: now - 16 };
    const frames = Math.max(1, (now - from.time) / 16.7);
    const limit = (v) => Math.max(-10, Math.min(10, v));
    const vx = limit((x - from.x) / frames);
    const vy = limit((y - from.y) / frames);
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (FINGER / 3)));
    for (let n = 1; n <= steps; n++) {
      dig(from.x + ((x - from.x) * n) / steps, from.y + ((y - from.y) * n) / steps, vx, vy);
    }
    last = { x, y, time: now };
  };

  // Se il tocco parte sulla neve il dito la sposta; sui pulsanti funziona come sempre.
  let touching = false;
  window.addEventListener("touchstart", (event) => {
    const t = event.touches[0];
    touching = !event.target.closest?.("a, button, video") && onSnow(t.clientX, t.clientY);
    last = { x: t.clientX, y: t.clientY, time: performance.now() };
  }, { passive: true });
  window.addEventListener("touchmove", (event) => {
    if (!touching) return;
    if (event.cancelable) event.preventDefault();
    drag(event.touches[0].clientX, event.touches[0].clientY);
  }, { passive: false });
  const release = () => { touching = false; last = null; };
  window.addEventListener("touchend", release);
  window.addEventListener("touchcancel", release);
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    if (onSnow(event.clientX, event.clientY)) drag(event.clientX, event.clientY);
    else last = null;
  });

  // La neve frana dove è troppo ripida e non supera mai l'altezza massima.
  const settle = () => {
    const end = pile.length - 1;
    for (let pass = 0; pass < 4; pass++) {
      for (let n = 0; n < end; n++) {
        const i = pass % 2 ? end - 1 - n : n;
        const diff = pile[i] - pile[i + 1];
        const extra = Math.abs(diff) - SLOPE;
        if (extra > 0) {
          const slide = Math.sign(diff) * extra * 0.22;
          pile[i] -= slide;
          pile[i + 1] += slide;
        }
      }
      for (let i = 0; i <= end; i++) {
        if (pile[i] <= cap) continue;
        const spill = (pile[i] - cap) * 0.6;
        pile[i] -= spill;
        pile[i === 0 ? 1 : i - 1] += spill / 2;
        pile[i === end ? end - 1 : i + 1] += spill / 2;
      }
    }
    // La neve ancora sopra il limite si compatta poco alla volta.
    for (let i = 0; i <= end; i++) {
      if (pile[i] > cap) pile[i] -= (pile[i] - cap) * 0.12;
    }
  };

  const dot = (x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  let previous = performance.now();
  const draw = (now) => {
    // stessa velocità sugli schermi a 60 e a 120 immagini al secondo
    const dt = Math.max(0, Math.min(3, (now - previous) / 16.7));
    previous = now;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = white;
    ctx.globalAlpha = 0.9;

    const mean = pile.reduce((sum, h) => sum + h, 0) / pile.length;
    flakes.forEach((f, index) => {
      f.y += f.v * dt;
      f.p += 0.012 * dt;
      f.x += Math.sin(f.p) * 0.4 * dt;
      if (f.y >= surface(f.x)) {
        if (mean < rest) deposit(f.x, 16);
        flakes[index] = newFlake(-5);
        return;
      }
      dot(f.x, f.y, f.r);
    });

    ctx.globalAlpha = 1;
    clumps = clumps.filter((c) => {
      c.vy += GRAVITY * dt;
      c.vx *= 0.99;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.x < 0 || c.x > width) {
        c.x = Math.max(0, Math.min(width, c.x));
        c.vx *= -0.3;
      }
      if (c.vy > 0 && c.y >= surface(c.x)) {
        deposit(c.x, c.amount);
        return false;
      }
      return true;
    });

    settle();

    const gradient = ctx.createLinearGradient(0, height - cap, 0, height);
    gradient.addColorStop(0, white);
    gradient.addColorStop(1, shade);
    ctx.save();
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 7;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-10, height + 10);
    const y = (i) => height - pile[i] + (pile[i] < 0.6 ? 10 : 0);
    ctx.lineTo(-10, y(0));
    for (let i = 0; i < pile.length - 1; i++) {
      ctx.quadraticCurveTo(i * STEP, y(i), (i + 0.5) * STEP, (y(i) + y(i + 1)) / 2);
    }
    ctx.lineTo(width + 10, y(pile.length - 1));
    ctx.lineTo(width + 10, height + 10);
    ctx.closePath();
    ctx.fill();
    clumps.forEach((c) => dot(c.x, c.y, c.r));
    ctx.restore();

    requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(draw);
}

mountKitty();
startSnow();
