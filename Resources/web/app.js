/* Vision Board — arayüz mantığı. Tamamen yerel; hiçbir ağ isteği yapmaz. */
(() => {
  "use strict";

  // ---------- Sabitler ----------
  const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

  const CATEGORIES = [
    { key: "para",      emoji: "💰", label: "Para",       hint: "Örn: 100.000 ₺ birikim" },
    { key: "saglik",    emoji: "💪", label: "Sağlık",     hint: "Örn: Haftada 3 gün spor" },
    { key: "mutluluk",  emoji: "😊", label: "Mutluluk",   hint: "Örn: Her gün 10 dk kendime" },
    { key: "egitim",    emoji: "📚", label: "Eğitim",     hint: "Örn: 12 kitap bitirmek" },
    { key: "diploma",   emoji: "🎓", label: "Diploma",    hint: "Örn: Yüksek lisansı bitirmek" },
    { key: "sertifika", emoji: "📜", label: "Sertifika",  hint: "Örn: AWS sertifikası" },
    { key: "gezi",      emoji: "✈️", label: "Gezi",       hint: "Örn: Lizbon'a gitmek" },
    { key: "ev",        emoji: "🏡", label: "Ev",         hint: "Örn: Bahçeli bir eve taşınmak" },
    { key: "araba",     emoji: "🚗", label: "Araba",      hint: "Örn: Elektrikli araba" },
    { key: "aktivite",  emoji: "🎯", label: "Aktivite",   hint: "Örn: Dalış kursu" },
    { key: "kariyer",   emoji: "💼", label: "Kariyer",    hint: "Örn: Terfi almak" },
    { key: "ask",       emoji: "❤️", label: "Aşk & Aile", hint: "Örn: Ailemle daha çok vakit" },
    { key: "spor",      emoji: "🏃", label: "Spor",       hint: "Örn: 10K koşmak" },
    { key: "huzur",     emoji: "🧘", label: "Huzur",      hint: "Örn: Her sabah meditasyon" },
    { key: "hobi",      emoji: "🎨", label: "Hobi",       hint: "Örn: Seramik atölyesi" },
    { key: "dil",       emoji: "🗣️", label: "Yabancı Dil", hint: "Örn: İspanyolca B1" },
  ];

  const EMOJIS = ("✨ 🌟 💫 🌙 ☀️ 🌈 🍀 🦋 💰 💸 💎 🏦 💪 🍏 🥗 💧 😊 🥰 🙏 🧘 📚 🎓 📜 🧠 " +
    "✈️ 🌍 🏝️ 🗺️ 🏔️ 🏡 🛋️ 🔑 🚗 🏍️ 🚲 🎯 🏃 🏊 🎾 🧗 🎨 🎸 📷 🎬 ✍️ 💼 💻 🚀 📈 " +
    "❤️ 👨‍👩‍👧 🐶 🐱 🌱 🌸 🍷 ☕ 🎉 🏆 👑 🕊️ 🗣️ 🎁").split(" ");

  const DEFAULT_WORDS = "manifest, 777, manifest ✨";

  // Renk temaları: c1 ana ışık, c2/c3 yardımcı tonlar, al/ad açık/koyu modda vurgu rengi (R, G, B)
  const THEMES = {
    altin:   { name: "Altın",   c1: [201, 162, 74],  c2: [169, 155, 214], c3: [242, 198, 194], al: [111, 95, 179], ad: [179, 165, 239],
               surfaces: { bgl: [250, 247, 242], pnl: [255, 255, 255], cdl: [252, 250, 246], bgd: [29, 28, 34], pnd: [38, 37, 44], cdd: [36, 34, 42] } },
    lila:    { name: "Lila",    c1: [150, 128, 214], c2: [236, 180, 210], c3: [212, 176, 98],  al: [98, 78, 176],  ad: [192, 178, 242] },
    gul:     { name: "Gül",     c1: [214, 128, 148], c2: [244, 188, 158], c3: [201, 162, 74],  al: [168, 70, 98],  ad: [240, 166, 184] },
    okyanus: { name: "Okyanus", c1: [64, 156, 196],  c2: [118, 198, 186], c3: [168, 186, 238], al: [44, 108, 150], ad: [140, 200, 234] },
    zumrut:  { name: "Zümrüt",  c1: [70, 164, 118],  c2: [196, 206, 112], c3: [118, 186, 198], al: [40, 120, 84],  ad: [144, 214, 176] },
    gece:    { name: "Gece",    c1: [112, 120, 220], c2: [176, 140, 228], c3: [118, 178, 238], al: [72, 80, 178],  ad: [168, 172, 246] },
  };
  let sparkColors = ["#e3c47a", "#f1dca6", "#c9a24a", "#cdbff0", "#f4cfc9", "#ffffff"];

  // ---------- Durum ----------
  const now = new Date();
  const defaultState = () => ({
    version: 1,
    year: now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0), // Ekim'den sonra gelecek yılı aç (2027)
    settings: {
      widgetMonth: "next", idleSeconds: 60, effects: true,
      appearance: "system", theme: "altin", customColor: "#c9a24a", words: DEFAULT_WORDS,
    },
    goals: [],
  });

  let state = loadState();

  function loadState() {
    let raw = window.__VB_INITIAL__;
    if (!raw) {
      try { raw = JSON.parse(localStorage.getItem("visionboard") || "null"); } catch (e) { raw = null; }
    }
    const s = Object.assign(defaultState(), raw || {});
    s.settings = Object.assign(defaultState().settings, (raw && raw.settings) || {});
    s.goals = Array.isArray(s.goals) ? s.goals : [];
    return s;
  }

  const native = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.vb;
  const post = (msg) => { if (native) native.postMessage(msg); };

  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const json = JSON.stringify(state);
      if (native) post({ type: "save", data: json });
      else { try { localStorage.setItem("visionboard", json); } catch (e) { /* kota */ } }
    }, 250);
  }

  // ---------- Yardımcılar ----------
  const $ = (sel, el = document) => el.querySelector(sel);
  const h = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const goalsOf = (y, m) => state.goals.filter((g) => g.y === y && g.m === m).sort((a, b) => a.created - b.created);

  function widgetTarget() {
    const d = new Date();
    d.setDate(1);
    if (state.settings.widgetMonth === "next") d.setMonth(d.getMonth() + 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  }

  // ---------- Tema ve görünüm ----------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mixWhite = (c, t) => c.map((v) => v + (255 - v) * t);
  const mixRgb = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgbList = (c) => c.map((v) => Math.round(clamp(v, 0, 255))).join(", ");

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return [201, 162, 74];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [hue * 60, s, l];
  }
  function hslToRgb(hue, s, l) {
    hue = ((hue % 360) + 360) % 360;
    const k = (n) => (n + hue / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  /** Seçilen tek renkten uyumlu bir tema türet. */
  function customTheme(hex) {
    const c1 = hexToRgb(hex);
    const [hue, s, l] = rgbToHsl(c1);
    return {
      name: "Kendi rengin", c1,
      c2: hslToRgb(hue + 40, s * 0.75, clamp(l + 0.12, 0.45, 0.8)),
      c3: hslToRgb(hue - 40, s * 0.7, clamp(l + 0.18, 0.55, 0.85)),
      al: hslToRgb(hue, Math.min(s, 0.6), 0.38),
      ad: hslToRgb(hue, Math.min(s, 0.75), 0.76),
    };
  }
  function currentTheme() {
    const st = state.settings;
    return st.theme === "custom" ? customTheme(st.customColor) : (THEMES[st.theme] || THEMES.altin);
  }
  /** Arka plan, panel ve widget kartı renkleri: açık ve koyu mod için temanın renginden hafif tonlar. */
  function surfaces(t) {
    if (t.surfaces) return t.surfaces;
    const c = t.c1, white = [255, 255, 255];
    return {
      bgl: mixRgb(white, c, 0.12), pnl: mixRgb(white, c, 0.035), cdl: mixRgb(white, c, 0.06),
      bgd: mixRgb([26, 25, 31], c, 0.13), pnd: mixRgb([36, 35, 42], c, 0.15), cdd: mixRgb([34, 33, 40], c, 0.14),
    };
  }
  function applyTheme() {
    const t = currentTheme();
    const root = document.documentElement.style;
    const sf = surfaces(t);
    Object.keys(sf).forEach((k) => root.setProperty("--" + k, rgbList(sf[k])));
    root.setProperty("--c1", rgbList(t.c1));
    root.setProperty("--c2", rgbList(t.c2));
    root.setProperty("--c3", rgbList(t.c3));
    root.setProperty("--c1w", rgbList(mixWhite(t.c1, 0.78)));
    root.setProperty("--al", rgbList(t.al));
    root.setProperty("--ad", rgbList(t.ad));
    sparkColors = [mixWhite(t.c1, 0.35), mixWhite(t.c1, 0.6), t.c1, mixWhite(t.c2, 0.3), mixWhite(t.c3, 0.2), [255, 255, 255]]
      .map((c) => `rgb(${rgbList(c)})`);
  }
  /** Açık/Koyu/Sistem: pencerenin görünümünü uygulama ayarlar (WebKit buna uyar). */
  function applyAppearance() {
    if (native) post({ type: "appearance", value: state.settings.appearance });
  }

  /** Fare kartın üzerindeyken uçuşan yazılar (Ayarlar'dan virgülle ayrılarak yazılır). */
  function hoverWords() {
    const list = String(state.settings.words || "").split(",").map((w) => w.trim().slice(0, 30)).filter(Boolean);
    return list.length ? list : ["manifest"];
  }

  /** Fotoğrafı küçült (en fazla 720px, JPEG) → veri dosyası hafif kalsın. */
  function imageFileToDataURL(file, max = 720) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // =====================================================================
  //  WIDGET
  // =====================================================================
  const widget = $("#widget");
  const card = $("#widgetCard");
  const fx = $("#fx");
  let renderedWidgetKey = "";

  function renderWidget() {
    const { y, m } = widgetTarget();
    renderedWidgetKey = `${y}-${m}`;
    $("#wMonth").textContent = MONTHS[m];
    $("#wYear").textContent = y;

    const list = $("#wList");
    list.replaceChildren();
    const goals = goalsOf(y, m);
    if (!goals.length) {
      const li = h("li", "empty");
      li.append(h("span", "big", "🌙"), h("span", null, `${MONTHS[m]} için bir hayal ekle`));
      list.append(li);
    } else {
      const MAX = 5;
      goals.slice(0, MAX).forEach((g) => {
        const li = h("li", g.done ? "done" : "");
        if (g.image) { const im = h("img", "thumb"); im.src = g.image; li.append(im); }
        else li.append(h("span", "em", g.emoji || "✨"));
        li.append(h("span", "t", g.title));
        list.append(li);
      });
      if (goals.length > MAX) list.append(h("li", "more", `+${goals.length - MAX} hedef daha`));
    }

    const dots = $("#wDots");
    dots.replaceChildren();
    goals.slice(0, 10).forEach((g) => dots.append(h("i", g.done ? "on" : "")));
  }

  card.addEventListener("click", () => {
    if (native) post({ type: "expand" });
    else VBNative.mode("board");
  });

  // ---------- Efektler ----------
  let hovering = false;
  let hoverTimer = null;
  let wordTimer = null;
  let idleTimer = null;
  let idleSparkTimer = null;
  let isIdle = false;
  let paused = false;
  let wordSide = 1;
  let pointer = null;

  function cardRect() {
    const r = card.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }
  const fxFull = () => fx.childElementCount > 22;

  function spawnSpark(x, y, spread = 46) {
    if (fxFull()) return;
    const s = h("span", "spark");
    const angle = rand(0, Math.PI * 2);
    const dist = rand(spread * 0.4, spread);
    const size = rand(0.5, 1.15);
    s.style.left = x + "px";
    s.style.top = y + "px";
    s.style.setProperty("--x", Math.cos(angle) * dist + "px");
    s.style.setProperty("--y", Math.sin(angle) * dist - 8 + "px");
    s.style.setProperty("--s", size);
    s.style.setProperty("--c", pick(sparkColors));
    s.style.setProperty("--d", rand(0.9, 1.5) + "s");
    s.addEventListener("animationend", () => s.remove());
    fx.append(s);
  }

  /** Kartın kenarında rastgele bir nokta */
  function edgePoint() {
    const r = cardRect();
    const side = Math.floor(Math.random() * 4);
    if (side === 0) return [r.x + rand(0, r.w), r.y];
    if (side === 1) return [r.x + r.w, r.y + rand(0, r.h)];
    if (side === 2) return [r.x + rand(0, r.w), r.y + r.h];
    return [r.x, r.y + rand(0, r.h)];
  }

  function spawnWord() {
    if (fxFull()) return;
    const r = cardRect();
    wordSide *= -1;
    const el = h("span", "word", pick(hoverWords()));
    const startX = wordSide > 0 ? r.x + r.w - 26 : r.x + 26;
    const startY = r.y + rand(r.h * 0.2, r.h * 0.8);
    el.style.left = startX + "px";
    el.style.top = startY + "px";
    el.style.setProperty("--x", wordSide * rand(30, 48) + "px");
    el.style.setProperty("--y", rand(-55, -15) + "px");
    el.style.setProperty("--r", wordSide * rand(4, 12) + "deg");
    el.addEventListener("animationend", () => el.remove());
    fx.append(el);
  }

  function startHoverFx() {
    stopHoverFx();
    if (!state.settings.effects || paused) return;
    // İlk anda küçük bir ışıltı patlaması
    for (let i = 0; i < 6; i++) { const [x, y] = edgePoint(); spawnSpark(x, y, 34); }
    spawnWord();
    hoverTimer = setInterval(() => {
      if (pointer && Math.random() < 0.5) spawnSpark(pointer[0], pointer[1], 30);
      else { const [x, y] = edgePoint(); spawnSpark(x, y); }
    }, 170);
    wordTimer = setInterval(spawnWord, 1050);
  }
  function stopHoverFx() {
    clearInterval(hoverTimer); clearInterval(wordTimer);
    hoverTimer = wordTimer = null;
  }

  function setHover(on) {
    if (on === hovering) return;
    hovering = on;
    widget.classList.toggle("hover", on);
    if (on) { setIdle(false); startHoverFx(); } else { stopHoverFx(); pointer = null; }
  }

  // Boşta: hedef emojileri kartın kenarından her yöne süzülür, etrafa ışıltılar saçılır
  function spawnRise() {
    if (fxFull()) return;
    const { y, m } = widgetTarget();
    const goals = goalsOf(y, m);
    const r = cardRect();
    const [x, yy] = edgePoint();
    const dx = x - (r.x + r.w / 2), dy = yy - (r.y + r.h / 2), len = Math.hypot(dx, dy) || 1;
    const dist = rand(32, 44);
    const el = h("span", "rise", goals.length ? (pick(goals).emoji || "✨") : "✨");
    el.style.left = x + "px";
    el.style.top = yy + "px";
    el.style.setProperty("--x", (dx / len) * dist + "px");
    el.style.setProperty("--y", (dy / len) * dist - 6 + "px");
    el.addEventListener("animationend", () => el.remove());
    fx.append(el);
    for (let i = 0; i < 3; i++) spawnSpark(x, yy, 30);
    if (Math.random() < 0.6) spawnWord();
  }

  function setIdle(on) {
    if (on && (hovering || paused || state.settings.idleSeconds === 0)) on = false;
    if (on === isIdle) return;
    isIdle = on;
    widget.classList.toggle("idle", on);
    clearInterval(idleTimer); clearInterval(idleSparkTimer);
    idleTimer = idleSparkTimer = null;
    if (on) {
      spawnRise();
      idleTimer = setInterval(spawnRise, 2200);
      // Fare üzerindeyken olduğu gibi kartın her yanından ışıltı (biraz daha seyrek: işlemciyi yormasın)
      idleSparkTimer = setInterval(() => { const [x, y] = edgePoint(); spawnSpark(x, y); }, 300);
    }
  }

  // Tarayıcıda (test için) yerel fare olayları; uygulamada Swift de bildirir.
  card.addEventListener("mouseenter", () => setHover(true));
  card.addEventListener("mouseleave", () => setHover(false));
  widget.addEventListener("mousemove", (e) => { pointer = [e.clientX, e.clientY]; });

  // =====================================================================
  //  PANO
  // =====================================================================
  const monthsEl = $("#months");

  function fillMonthSelect(sel, selected) {
    sel.replaceChildren();
    MONTHS.forEach((name, i) => {
      const o = h("option", null, `${name} ${state.year}`);
      o.value = i;
      if (i === selected) o.selected = true;
      sel.append(o);
    });
  }

  function defaultMonth() {
    const t = widgetTarget();
    return t.y === state.year ? t.m : 0;
  }

  function renderPalette() {
    const pal = $("#palette");
    pal.replaceChildren();
    CATEGORIES.forEach((c) => {
      const b = h("button", "tile");
      b.type = "button";
      b.draggable = true;
      b.append(h("span", "em", c.emoji), h("span", null, c.label));
      b.addEventListener("click", () => openGoalModal({ category: c, month: defaultMonth() }));
      b.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", "cat:" + c.key);
        e.dataTransfer.effectAllowed = "copy";
      });
      pal.append(b);
    });
  }

  function renderBoard() {
    $("#yearLabel").textContent = state.year;
    const yearGoals = state.goals.filter((g) => g.y === state.year);
    const done = yearGoals.filter((g) => g.done).length;
    $("#summary").innerHTML = yearGoals.length
      ? `<b>${yearGoals.length}</b> hayal · <b>${done}</b> gerçekleşti`
      : "Bu yılın hayallerini aylara yerleştirerek başla ✨";

    const wt = widgetTarget();
    const today = new Date();
    monthsEl.replaceChildren();

    MONTHS.forEach((name, m) => {
      const box = h("div", "month");
      box.dataset.m = m;
      const isFeatured = wt.y === state.year && wt.m === m;
      const isPast = state.year < today.getFullYear() || (state.year === today.getFullYear() && m < today.getMonth());
      if (isFeatured) box.classList.add("featured");
      if (isPast) box.classList.add("past");

      const head = h("div", "m-head");
      head.append(h("span", "m-name", name));
      if (isFeatured) head.append(h("span", "m-badge", "widget'ta"));
      const goals = goalsOf(state.year, m);
      if (goals.length) head.append(h("span", "m-count", `${goals.filter((g) => g.done).length}/${goals.length}`));
      box.append(head);

      const list = h("div", "m-goals");
      goals.forEach((g) => list.append(goalEl(g)));
      if (!goals.length) list.append(h("div", "m-empty", "Buraya bırak…"));
      box.append(list);

      const add = h("button", "m-add", "+");
      add.type = "button";
      add.title = `${name} için hedef ekle`;
      add.addEventListener("click", () => openGoalModal({ month: m }));
      box.append(add);

      // Sürükle-bırak
      box.addEventListener("dragover", (e) => { e.preventDefault(); box.classList.add("drop"); });
      box.addEventListener("dragleave", (e) => { if (!box.contains(e.relatedTarget)) box.classList.remove("drop"); });
      box.addEventListener("drop", (e) => onDrop(e, m, box));

      monthsEl.append(box);
    });
  }

  function goalEl(g) {
    const el = h("div", "goal" + (g.done ? " done" : ""));
    el.draggable = true;
    if (g.image) { const im = h("img", "thumb"); im.src = g.image; el.append(im); }
    el.append(h("span", "em", g.emoji || "✨"));
    const t = h("span", "t", g.title);
    if (g.note) el.title = g.note;
    el.append(t);
    const tick = h("button", "tick", "✓");
    tick.type = "button";
    tick.title = g.done ? "Gerçekleşmedi olarak işaretle" : "Gerçekleşti!";
    tick.addEventListener("click", (e) => {
      e.stopPropagation();
      g.done = !g.done;
      if (g.done) burstAt(tick);
      commit();
    });
    el.append(tick);
    el.addEventListener("click", () => openGoalModal({ goal: g }));
    el.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", "goal:" + g.id);
      e.dataTransfer.effectAllowed = "move";
      el.classList.add("dragging");
    });
    el.addEventListener("dragend", () => el.classList.remove("dragging"));
    return el;
  }

  async function onDrop(e, m, box) {
    e.preventDefault();
    box.classList.remove("drop");
    const files = [...(e.dataTransfer.files || [])].filter((f) => f.type.startsWith("image/"));
    if (files.length) {
      try {
        const image = await imageFileToDataURL(files[0]);
        openGoalModal({ month: m, image });
      } catch (err) { /* okunamayan dosya */ }
      return;
    }
    const data = e.dataTransfer.getData("text/plain") || "";
    if (data.startsWith("cat:")) {
      const c = CATEGORIES.find((x) => x.key === data.slice(4));
      if (c) openGoalModal({ category: c, month: m });
    } else if (data.startsWith("goal:")) {
      const g = state.goals.find((x) => x.id === data.slice(5));
      if (g && (g.m !== m || g.y !== state.year)) { g.m = m; g.y = state.year; commit(); }
    }
  }

  /** Küçük, zarif bir kutlama ışıltısı */
  const boardFx = h("div");
  boardFx.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:40";
  document.body.append(boardFx);
  function burstAt(el) {
    if (!state.settings.effects) return;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 9; i++) {
      const s = h("span", "spark");
      const a = (i / 9) * Math.PI * 2 + rand(-0.2, 0.2);
      const d = rand(16, 30);
      s.style.left = r.left + r.width / 2 + "px";
      s.style.top = r.top + r.height / 2 + "px";
      s.style.setProperty("--x", Math.cos(a) * d + "px");
      s.style.setProperty("--y", Math.sin(a) * d + "px");
      s.style.setProperty("--c", pick(sparkColors.slice(0, 4)));
      s.style.setProperty("--d", "0.8s");
      s.addEventListener("animationend", () => s.remove());
      boardFx.append(s);
    }
  }

  function commit() {
    save();
    renderBoard();
    renderWidget();
  }

  // ---------- Hızlı ekleme ----------
  const quickEmoji = $("#quickEmoji");
  quickEmoji.addEventListener("click", () => openEmojiPicker(quickEmoji, (em) => { quickEmoji.textContent = em; }));
  $("#quickForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = $("#quickTitle").value.trim();
    if (!title) { $("#quickTitle").focus(); return; }
    state.goals.push({
      id: uid(), y: state.year, m: Number($("#quickMonth").value),
      emoji: quickEmoji.textContent, title, note: "", image: null,
      done: false, category: "ozel", created: Date.now(),
    });
    $("#quickTitle").value = "";
    commit();
    const box = monthsEl.querySelector(`.month[data-m="${$("#quickMonth").value}"]`);
    if (box) burstAt(box.querySelector(".m-head"));
  });

  // ---------- Hedef penceresi ----------
  const modal = $("#goalModal");
  const gEmoji = $("#gEmoji");
  const gPhotoBox = $("#gPhotoBox");
  let editing = null;
  let draftImage = null;

  function setDraftImage(img) {
    draftImage = img;
    $("#gPhotoImg").src = img || "";
    gPhotoBox.classList.toggle("has", !!img);
  }

  function openGoalModal({ goal = null, category = null, month = 0, image = null }) {
    closePopovers();
    editing = goal;
    $("#goalModalTitle").textContent = goal ? "Hedefi düzenle" : (category ? `${category.emoji} ${category.label}` : "Yeni hedef");
    gEmoji.textContent = goal ? goal.emoji || "✨" : (category ? category.emoji : "✨");
    $("#gTitle").value = goal ? goal.title : "";
    $("#gTitle").placeholder = category ? category.hint : "Hedefin";
    $("#gNote").value = goal ? goal.note || "" : "";
    fillMonthSelect($("#gMonth"), goal ? goal.m : month);
    $("#gDone").checked = goal ? !!goal.done : false;
    $("#gDone").parentElement.hidden = !goal;
    $("#gDelete").hidden = !goal;
    setDraftImage(goal ? goal.image : image);
    modal.dataset.category = category ? category.key : (goal ? goal.category || "" : "ozel");
    modal.hidden = false;
    setTimeout(() => $("#gTitle").focus(), 30);
  }
  function closeModal() { modal.hidden = true; editing = null; draftImage = null; }

  gEmoji.addEventListener("click", () => openEmojiPicker(gEmoji, (em) => { gEmoji.textContent = em; }));
  $("#gPhotoInput").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) { try { setDraftImage(await imageFileToDataURL(f)); } catch (err) { /* yoksay */ } }
    e.target.value = "";
  });
  $("#gPhotoRemove").addEventListener("click", () => setDraftImage(null));
  $("#gCancel").addEventListener("click", closeModal);
  modal.addEventListener("mousedown", (e) => { if (e.target === modal) closeModal(); });
  $("#gDelete").addEventListener("click", () => {
    if (!editing) return;
    const btn = $("#gDelete");
    if (btn.dataset.confirm !== "1") {   // iki adımlı silme (yanlışlıkla silinmesin)
      btn.dataset.confirm = "1";
      btn.textContent = "Emin misin? Sil";
      setTimeout(() => { btn.dataset.confirm = ""; btn.textContent = "Sil"; }, 2500);
      return;
    }
    btn.dataset.confirm = ""; btn.textContent = "Sil";
    state.goals = state.goals.filter((g) => g !== editing);
    closeModal();
    commit();
  });
  $("#goalForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = $("#gTitle").value.trim();
    if (!title) return;
    const data = {
      emoji: gEmoji.textContent,
      title,
      note: $("#gNote").value.trim(),
      image: draftImage || null,
      m: Number($("#gMonth").value),
      y: state.year,
    };
    if (editing) {
      const wasDone = editing.done;
      Object.assign(editing, data, { done: $("#gDone").checked });
      if (!wasDone && editing.done) { closeModal(); commit(); return; }
    } else {
      state.goals.push(Object.assign(data, {
        id: uid(), done: false, category: modal.dataset.category || "ozel", created: Date.now(),
      }));
    }
    closeModal();
    commit();
  });

  // ---------- Emoji seçici ----------
  const emojiPop = $("#emojiPop");
  let emojiCallback = null;
  EMOJIS.forEach((em) => {
    const b = h("button", null, em);
    b.type = "button";
    b.addEventListener("click", () => { if (emojiCallback) emojiCallback(em); emojiPop.hidden = true; });
    emojiPop.append(b);
  });
  function openEmojiPicker(anchor, cb) {
    emojiCallback = cb;
    const r = anchor.getBoundingClientRect();
    emojiPop.hidden = false;
    const pw = emojiPop.offsetWidth, ph = emojiPop.offsetHeight;
    let x = Math.min(r.left, innerWidth - pw - 10);
    let y = r.bottom + 6;
    if (y + ph > innerHeight - 10) y = Math.max(10, r.top - ph - 6);
    emojiPop.style.left = x + "px";
    emojiPop.style.top = y + "px";
  }

  // ---------- Ayarlar ----------
  const settingsPop = $("#settingsPop");
  $("#settingsBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    if (!settingsPop.hidden) { settingsPop.hidden = true; return; }
    document.querySelectorAll('input[name="wm"]').forEach((r) => { r.checked = r.value === state.settings.widgetMonth; });
    $("#idleSelect").value = String(state.settings.idleSeconds);
    $("#fxToggle").checked = !!state.settings.effects;
    document.querySelectorAll('input[name="ap"]').forEach((r) => { r.checked = r.value === state.settings.appearance; });
    $("#wordsInput").value = state.settings.words;
    $("#customColor").value = state.settings.customColor;
    markSwatches();
    const r = e.currentTarget.getBoundingClientRect();
    settingsPop.hidden = false;
    settingsPop.style.maxHeight = Math.max(200, innerHeight - r.bottom - 16) + "px";
    settingsPop.style.left = r.right - settingsPop.offsetWidth + "px";
    settingsPop.style.top = r.bottom + 6 + "px";
  });
  document.querySelectorAll('input[name="wm"]').forEach((r) => r.addEventListener("change", () => {
    state.settings.widgetMonth = r.value; commit();
  }));
  $("#idleSelect").addEventListener("change", (e) => { state.settings.idleSeconds = Number(e.target.value); save(); });
  $("#fxToggle").addEventListener("change", (e) => { state.settings.effects = e.target.checked; save(); });
  $("#wordsInput").addEventListener("input", (e) => { state.settings.words = e.target.value; save(); });
  document.querySelectorAll('input[name="ap"]').forEach((r) => r.addEventListener("change", () => {
    state.settings.appearance = r.value; applyAppearance(); save();
  }));

  // Renk teması: hazır paletler + kendi rengin
  const themeSwatches = $("#themeSwatches");
  Object.entries(THEMES).forEach(([key, t]) => {
    const b = h("button", "swatch");
    b.type = "button";
    b.dataset.key = key;
    b.title = t.name;
    b.setAttribute("aria-label", t.name);
    b.style.background = `linear-gradient(135deg, rgb(${rgbList(t.c1)}) 0 50%, rgb(${rgbList(t.c2)}) 50% 100%)`;
    b.addEventListener("click", () => setTheme(key));
    themeSwatches.append(b);
  });
  $("#customColor").addEventListener("input", (e) => {
    state.settings.customColor = e.target.value;
    setTheme("custom");
  });
  function setTheme(key) {
    state.settings.theme = key;
    applyTheme();
    markSwatches();
    save();
  }
  function markSwatches() {
    const key = state.settings.theme;
    themeSwatches.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("on", b.dataset.key === key));
    $("#customColor").classList.toggle("on", key === "custom");
    $("#themeName").textContent = currentTheme().name;
  }

  function closePopovers() { emojiPop.hidden = true; settingsPop.hidden = true; }
  document.addEventListener("mousedown", (e) => {
    if (!emojiPop.hidden && !emojiPop.contains(e.target) && !e.target.closest(".emoji-btn")) emojiPop.hidden = true;
    if (!settingsPop.hidden && !settingsPop.contains(e.target) && e.target.id !== "settingsBtn") settingsPop.hidden = true;
  });

  // ---------- Üst çubuk ----------
  $("#prevYear").addEventListener("click", () => { state.year--; afterYearChange(); });
  $("#nextYear").addEventListener("click", () => { state.year++; afterYearChange(); });
  function afterYearChange() {
    fillMonthSelect($("#quickMonth"), defaultMonth());
    save(); renderBoard();
  }

  function collapse() {
    closePopovers();
    closeModal();
    if (native) post({ type: "collapse" });
    else VBNative.mode("widget");
  }
  $("#closeBtn").addEventListener("click", collapse);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!emojiPop.hidden || !settingsPop.hidden) closePopovers();
    else if (!modal.hidden) closeModal();
    else if (document.body.classList.contains("mode-board")) collapse();
  });

  // Pencereyi üst çubuktan sürükleyerek taşı
  const dragBar = $("#dragBar");
  dragBar.addEventListener("mousedown", (e) => {
    if (!native || e.button !== 0 || e.target.closest("button, input, select")) return;
    let lx = e.screenX, ly = e.screenY;
    const move = (ev) => {
      const dx = ev.screenX - lx, dy = ev.screenY - ly;
      if (dx || dy) { post({ type: "moveBy", dx, dy }); lx = ev.screenX; ly = ev.screenY; }
    };
    const up = () => { document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up); };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  });

  // =====================================================================
  //  Swift ↔ JS köprüsü
  // =====================================================================
  window.VBNative = {
    mode(m) {
      document.body.classList.toggle("mode-board", m === "board");
      document.body.classList.toggle("mode-widget", m !== "board");
      if (m === "board") {
        setHover(false); setIdle(false);
        fx.replaceChildren();
        fillMonthSelect($("#quickMonth"), defaultMonth());
        renderBoard();
      } else {
        renderWidget();
      }
    },
    hover(on) { if (document.body.classList.contains("mode-widget")) setHover(!!on); },
    pointer(x, y) { pointer = [x, y]; },
    idleSeconds(sec) {
      const t = widgetTarget();
      if (`${t.y}-${t.m}` !== renderedWidgetKey) renderWidget(); // ay değiştiyse güncelle
      const limit = state.settings.idleSeconds;
      setIdle(document.body.classList.contains("mode-widget") && limit > 0 && sec >= limit);
    },
    visible(v) {
      paused = !v;
      document.body.classList.toggle("paused", paused);
      if (paused) { setIdle(false); stopHoverFx(); fx.replaceChildren(); }
    },
  };

  // ---------- Başlat ----------
  applyTheme();
  renderPalette();
  renderWidget();
  fillMonthSelect($("#quickMonth"), defaultMonth());
  if (location.hash === "#board") VBNative.mode("board");
})();
