/* =========================================================
   KODARA Labs · Interacciones
   ========================================================= */

/* ⚙️ CONFIGURA AQUÍ TUS DATOS DE CONTACTO */
const CONFIG = {
  // Número con código de país, solo dígitos. Ej. México: 52 + 10 dígitos → "5215512345678"
  whatsapp: "525653491725",
  email: "", // ej. "contacto@tudominio.com" (vacío = se ocultan los enlaces de correo)
  mensajeWhatsApp: "¡Hola KODARA Labs! Me interesa cotizar un proyecto.",
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Enlaces de contacto ---------- */
const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
$$(".js-wa").forEach((a) => { a.href = waLink(CONFIG.mensajeWhatsApp); a.target = "_blank"; a.rel = "noopener"; });
$$(".js-mail").forEach((a) => {
  if (!CONFIG.email) { (a.closest("li") || a).remove(); return; }
  a.href = `mailto:${CONFIG.email}`; a.textContent = CONFIG.email;
});
$("#year").textContent = new Date().getFullYear();

/* ---------- Navegación ---------- */
const nav = $("#nav");
const navToggle = $("#navToggle");
const navLinks = $("#navLinks");
const closeMenu = () => { navLinks.classList.remove("is-open"); nav.classList.remove("menu-open"); navToggle.setAttribute("aria-expanded", "false"); };
navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("is-open");
  nav.classList.toggle("menu-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
});
$$("a", navLinks).forEach((a) => a.addEventListener("click", closeMenu));

// Botones "Cotizar X" preseleccionan el servicio en el formulario
$$("[data-service]").forEach((a) => a.addEventListener("click", () => {
  const sel = $("#fService");
  const opt = [...sel.options].find((o) => o.value === a.dataset.service);
  if (opt) sel.value = opt.value;
}));

/* ---------- Scroll: progreso, nav, timeline ---------- */
const progress = $(".scroll-progress");
const timeline = $("#timeline");
const timelineFill = $("#timelineFill");
let ticking = false, docH = 0;
// Altura de la página desde los datos de ResizeObserver: no obliga a recalcular el diseño
new ResizeObserver(([e]) => { docH = e.contentRect.height; }).observe(document.documentElement);
function onScroll() {
  const y = scrollY, max = docH - innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  nav.classList.toggle("is-scrolled", y > 20);
  ticking = false;
}
addEventListener("scroll", () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
// La línea del proceso se llena sola al aparecer en pantalla
if (timeline) {
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { timeline.classList.add("is-filled"); o.disconnect(); } }, { threshold: 0.3 }).observe(timeline);
}

// Enlace activo según la sección visible
const sections = $$("main section[id]");
const linkFor = (id) => $(`.nav__links a[href="#${id}"]:not(.btn)`);
const activeObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    $$(".nav__links a").forEach((a) => a.classList.remove("is-active"));
    const link = linkFor(e.target.id);
    if (link) link.classList.add("is-active");
  });
}, { rootMargin: "-45% 0px -50% 0px" });
sections.forEach((s) => activeObserver.observe(s));

/* ---------- Aparición al hacer scroll ---------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const siblings = $$(".reveal", e.target.parentElement);
    const delay = Math.max(0, siblings.indexOf(e.target)) * 90;
    setTimeout(() => e.target.classList.add("is-visible"), Math.min(delay, 450));
    revealObserver.unobserve(e.target);
  });
}, { threshold: 0.12 });
$$(".reveal").forEach((el) => revealObserver.observe(el));

/* ---------- Contadores ---------- */
const countObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target, to = +el.dataset.to, dur = 1600, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    reduceMotion ? (el.textContent = to) : requestAnimationFrame(step);
    countObserver.unobserve(el);
  });
}, { threshold: 0.6 });
$$(".count").forEach((el) => countObserver.observe(el));

/* ---------- Texto rotativo del hero ---------- */
(function typed() {
  const el = $("#typed");
  const words = ["páginas web", "sistemas web", "invitaciones digitales", "software a la medida"];
  if (reduceMotion) return;
  let w = 0, i = words[0].length, deleting = true;
  const tick = () => {
    const word = words[w];
    el.textContent = word.slice(0, i);
    if (deleting) {
      i--;
      if (i < 0) { deleting = false; w = (w + 1) % words.length; i = 0; }
      setTimeout(tick, 45);
    } else {
      i++;
      if (i > words[w].length) { deleting = true; i = words[w].length; setTimeout(tick, 2200); return; }
      setTimeout(tick, 85);
    }
  };
  setTimeout(tick, 2600);
})();

/* ---------- Código que se escribe solo ---------- */
(function codeTyping() {
  const el = $("#codeType");
  const src = [
    ["c", "// Tu proyecto, a la medida ✨"],
    ["k", "const "], ["p", "proyecto"], ["", " = "], ["k", "await "], ["f", "kodara"], ["", ".crear({\n"],
    ["", "  tipo: "], ["s", "'sistema web'"], ["", ",\n"],
    ["", "  diseño: "], ["s", "'moderno'"], ["", ",\n"],
    ["", "  responsivo: "], ["n", "true"], ["", ",\n"],
    ["", "  experiencia: "], ["n", "9"], ["", " + "], ["s", "' años'"], ["", ",\n"],
    ["", "  soporte: "], ["s", "'cercano'"], ["", "\n});\n\n"],
    ["p", "proyecto"], ["", "."], ["f", "lanzar"], ["", "();\n"],
    ["c", "// 🚀 ¡Listo para crecer!"],
  ];
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const render = (n) => {
    let left = n, html = "";
    for (const [cls, txt] of src) {
      if (left <= 0) break;
      const part = txt.slice(0, left); left -= txt.length;
      const body = esc(cls === "c" && part === txt ? txt + "\n" : part);
      html += cls ? `<span class="${cls}">${body}</span>` : body;
    }
    return html;
  };
  const total = src.reduce((a, [, t]) => a + t.length, 0);
  if (reduceMotion) { el.innerHTML = render(total); return; }
  let n = 0;
  const loop = () => {
    n++;
    el.innerHTML = render(n) + '<span class="cursor"></span>';
    if (n < total) setTimeout(loop, 28 + Math.random() * 40);
    else setTimeout(() => { n = 0; loop(); }, 4500);
  };
  setTimeout(loop, 800);
})();

/* ---------- Partículas conectadas (hero) ---------- */
(function particles() {
  const canvas = $("#particles");
  if (!canvas || reduceMotion) return;
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, pts = [], dpr = 1;
  const mouse = { x: -9999, y: -9999 };
  const small = matchMedia("(max-width: 700px)").matches;
  const LINK = small ? 110 : 130, LINK2 = LINK * LINK;
  // Tamaño desde ResizeObserver: no obliga a recalcular el diseño
  new ResizeObserver(([e]) => {
    w = e.contentRect.width; h = e.contentRect.height;
    dpr = Math.min(small ? 1.5 : 2, devicePixelRatio || 1);
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(small ? 30 : 70, Math.floor((w * h) / 16000));
    pts = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 0.6,
    }));
  }).observe(canvas);
  const hero = canvas.parentElement;
  if (matchMedia("(hover: hover)").matches) {
    hero.addEventListener("pointermove", (e) => { mouse.x = e.offsetX; mouse.y = e.offsetY; });
    hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  }
  let visible = true, running = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !running) { running = true; requestAnimationFrame(draw); } }).observe(hero);
  const buckets = [[], [], [], []]; // líneas agrupadas por opacidad: 4 trazos por cuadro
  function draw() {
    if (!visible || document.hidden) { running = false; return; }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(180, 190, 255, .7)";
    ctx.beginPath();
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 120) { p.x += dx / d; p.y += dy / d; }
      ctx.moveTo(p.x + p.r, p.y); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    }
    ctx.fill();
    buckets.forEach((b) => (b.length = 0));
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < LINK2) buckets[Math.min(3, Math.floor((d2 / LINK2) * 4))].push(a.x, a.y, b.x, b.y);
      }
    }
    ctx.lineWidth = 1;
    buckets.forEach((b, k) => {
      if (!b.length) return;
      ctx.strokeStyle = `rgba(124, 92, 255, ${(0.26 * (1 - k / 4)).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < b.length; i += 4) { ctx.moveTo(b[i], b[i + 1]); ctx.lineTo(b[i + 2], b[i + 3]); }
      ctx.stroke();
    });
    requestAnimationFrame(draw);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !running) { running = true; requestAnimationFrame(draw); } });
})();

/* ---------- Brillo del cursor + spotlight en tarjetas ---------- */
const glow = $(".cursor-glow");
addEventListener("pointermove", (e) => {
  if (glow) { glow.style.left = e.clientX + "px"; glow.style.top = e.clientY + "px"; }
}, { passive: true });
$$(".card").forEach((card) => card.addEventListener("pointermove", (e) => {
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${e.clientX - r.left}px`);
  card.style.setProperty("--my", `${e.clientY - r.top}px`);
}));

/* ---------- Inclinación 3D de la ventana de código ---------- */
const tilt = $(".tilt");
if (tilt && !reduceMotion && matchMedia("(hover: hover)").matches) {
  const area = tilt.parentElement;
  area.addEventListener("pointermove", (e) => {
    const r = area.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    tilt.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
  });
  area.addEventListener("pointerleave", () => { tilt.style.transform = ""; });
}

/* ---------- Botones magnéticos ---------- */
$$(".magnetic").forEach((btn) => {
  btn.addEventListener("pointermove", (e) => {
    const r = btn.getBoundingClientRect();
    btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
  });
  btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
});

/* ---------- Demo de invitación ---------- */
(function invitation() {
  const phone = $("#phone");
  // La fuente cursiva se descarga solo cuando la invitación está por verse
  if ("FontFace" in window) {
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      new FontFace("Great Vibes", 'url("assets/fonts/great-vibes-latin.woff2") format("woff2")', { display: "swap" })
        .load().then((f) => document.fonts.add(f)).catch(() => { /* se queda la cursiva del sistema */ });
    }, { rootMargin: "600px" }).observe(phone);
  }
  const nextDate = (month, day) => {
    const now = new Date();
    let d = new Date(now.getFullYear(), month, day, 18, 0, 0);
    if (d < now) d = new Date(now.getFullYear() + 1, month, day, 18, 0, 0);
    return d;
  };
  const fmt = (d) => d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase());
  const themes = {
    boda: { kicker: "Nos casamos", names: "Ana & Luis", date: nextDate(1, 14), place: "Hacienda Los Olivos", time: "6:00 p.m.", dress: "Formal · Etiqueta" },
    xv: { kicker: "Mis XV años", names: "Valentina", date: nextDate(4, 20), place: "Salón Cristal", time: "8:00 p.m.", dress: "Gala · Rosa palo prohibido" },
    bautizo: { kicker: "Mi bautizo", names: "Mateo", date: nextDate(2, 8), place: "Parroquia San José", time: "12:00 p.m.", dress: "Casual elegante" },
    corp: { kicker: "Evento corporativo", names: "Summit 2027", date: nextDate(8, 25), place: "Centro de Convenciones", time: "9:00 a.m.", dress: "Business casual" },
  };
  let target = themes.boda.date;
  const apply = (key) => {
    const t = themes[key];
    phone.dataset.theme = key;
    $("#invKicker").textContent = t.kicker;
    $("#invNames").textContent = t.names;
    $("#invDate").textContent = fmt(t.date);
    $("#invPlace").textContent = t.place;
    $("#invTime").textContent = t.time;
    $("#invDress").textContent = t.dress;
    target = t.date;
    $("#invToast").classList.remove("show");
    // Reinicia la animación sin forzar al navegador a recalcular el diseño
    phone.classList.remove("swap");
    requestAnimationFrame(() => requestAnimationFrame(() => phone.classList.add("swap")));
  };
  $$(".tab").forEach((tab) => tab.addEventListener("click", () => {
    $$(".tab").forEach((t) => { t.classList.remove("is-active"); t.setAttribute("aria-selected", "false"); });
    tab.classList.add("is-active"); tab.setAttribute("aria-selected", "true");
    apply(tab.dataset.theme);
  }));
  const cd = Object.fromEntries($$("[data-cd]").map((b) => [b.dataset.cd, b]));
  const pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    let s = Math.max(0, Math.floor((target - new Date()) / 1000));
    cd.d.textContent = pad(Math.floor(s / 86400)); s %= 86400;
    cd.h.textContent = pad(Math.floor(s / 3600)); s %= 3600;
    cd.m.textContent = pad(Math.floor(s / 60));
    cd.s.textContent = pad(s % 60);
  };
  setInterval(tick, 1000);
  apply("boda"); tick();
  $("#invBtn").addEventListener("click", () => $("#invToast").classList.add("show"));

  // Pétalos cayendo
  if (!reduceMotion) {
    const petals = $(".inv__petals");
    for (let i = 0; i < 14; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDuration = 6 + Math.random() * 8 + "s";
      p.style.animationDelay = -Math.random() * 12 + "s";
      p.style.transform = `scale(${0.5 + Math.random()})`;
      petals.appendChild(p);
    }
  }
})();

/* ---------- Formulario → WhatsApp ---------- */
$("#contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  let ok = true;
  ["nombre", "mensaje"].forEach((name) => {
    const field = form.elements[name];
    const bad = !field.value.trim();
    field.closest(".field").classList.toggle("has-error", bad);
    if (bad) ok = false;
  });
  const note = $("#formNote");
  if (!ok) { note.textContent = "Por favor completa tu nombre y tu idea 🙏"; return; }
  const text = `¡Hola KODARA Labs! 👋\n\n*Nombre:* ${form.elements.nombre.value.trim()}\n*Servicio:* ${form.elements.servicio.value}\n*Idea:* ${form.elements.mensaje.value.trim()}`;
  window.open(waLink(text), "_blank", "noopener");
  note.textContent = "¡Listo! Abrimos WhatsApp con tu mensaje ✨";
  form.reset();
});
