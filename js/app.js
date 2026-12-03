/* Generado por herramientas/construir.sh a partir de js/main.js y js/pro.js (chatbot.js se carga aparte, después). No editar aquí. */
;/* ---- js/main.js ---- */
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

;/* ---- js/pro.js ---- */
/* =========================================================
   KODARA Labs · v2 · Interacciones profesionales
   Usa CONFIG, $, $$ y reduceMotion definidos en main.js
   ========================================================= */

/* Oculta la barra de scroll dentro de las pantallas de demo (mismo dominio) */
function hideScrollbars(frame) {
  try {
    const d = frame.contentDocument;
    if (!d || !d.head) return;
    const st = d.createElement("style");
    st.textContent = "html{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}";
    d.head.appendChild(st);
  } catch (e) { /* otro dominio: no se puede, no pasa nada */ }
}

/* ---------- Número de WhatsApp visible ---------- */
(function showNumber() {
  const n = CONFIG.whatsapp; // 525653491725
  const pretty = `+${n.slice(0, 2)} ${n.slice(2, 4)} ${n.slice(4, 8)} ${n.slice(8)}`;
  $$(".js-wa-num").forEach((el) => (el.textContent = pretty));
})();

/* ---------- Chatbot: se carga cuando la página ya terminó (no retrasa la carga) ---------- */
(function lazyKodi() {
  let done = false;
  const load = () => {
    if (done) return; done = true;
    const s = document.createElement("script");
    s.src = "js/chatbot.js";
    document.body.appendChild(s);
  };
  addEventListener("load", () => ("requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 3000 }) : setTimeout(load, 2000)), { once: true });
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => addEventListener(ev, load, { once: true, passive: true }));
})();

/* ---------- Visor de imágenes (lightbox) ---------- */
(function lightbox() {
  const triggers = $$("[data-lightbox]");
  if (!triggers.length) return;
  const box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Vista ampliada");
  box.innerHTML = `<button type="button" class="lightbox__close" aria-label="Cerrar">×</button>
    <figure class="lightbox__fig"><img alt="" /><figcaption></figcaption></figure>`;
  document.body.appendChild(box);
  const img = $("img", box), cap = $("figcaption", box), closeBtn = $(".lightbox__close", box);
  let last = null;
  const open = (t) => {
    last = t;
    img.src = t.dataset.lightbox;
    img.alt = $("img", t)?.alt || "";
    cap.textContent = t.dataset.caption || "";
    box.classList.add("is-open");
    document.documentElement.style.overflow = "hidden";
    closeBtn.focus();
  };
  const close = () => {
    box.classList.remove("is-open");
    document.documentElement.style.overflow = "";
    if (last) last.focus();
  };
  triggers.forEach((t) => t.addEventListener("click", () => open(t)));
  box.addEventListener("click", (e) => { if (e.target === box || e.target === closeBtn) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("is-open")) close(); });
})();

/* ---------- Tarjeta de correo (se oculta si no hay correo configurado) ---------- */
$$(".js-mail-card").forEach((card) => {
  if (!CONFIG.email) { card.remove(); return; }
  card.href = `mailto:${CONFIG.email}`;
  $(".js-mail-text", card).textContent = CONFIG.email;
});

/* ---------- Botón flotante de WhatsApp ---------- */
(function waFloat() {
  const btn = $(".wa-float");
  if (!btn) return;
  // Se presenta una vez con su etiqueta y luego queda compacto
  setTimeout(() => { btn.classList.add("is-peek"); setTimeout(() => btn.classList.remove("is-peek"), 3200); }, 4000);
  // Se oculta en la sección de contacto para no encimarse con el formulario
  const contact = $("#contacto");
  if (contact) new IntersectionObserver(([e]) => btn.classList.toggle("is-hidden", e.isIntersecting), { threshold: 0.25 }).observe(contact);
})();

/* ---------- Pantalla de carga ---------- */
(function preloader() {
  const el = $("#preloader");
  if (!el) return;
  const t0 = performance.now();
  const done = () => {
    const wait = Math.max(0, 700 - (performance.now() - t0));
    setTimeout(() => { el.classList.add("is-done"); document.body.classList.add("is-ready"); }, wait);
  };
  if (document.readyState === "complete") done();
  else addEventListener("load", done, { once: true });
  setTimeout(done, 3500); // por si alguna fuente tarda demasiado
})();

/* ---------- Cursor personalizado ---------- */
(function cursor() {
  const c = $(".cursor");
  if (!c || reduceMotion || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const ring = $(".cursor__ring", c), dot = $(".cursor__dot", c), label = $(".cursor__label", c);
  let x = -100, y = -100, rx = -100, ry = -100;
  addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; c.classList.add("is-on"); }, { passive: true });
  document.addEventListener("pointerleave", () => c.classList.remove("is-on"));
  const interactive = "a, button, input, select, textarea, summary, label, .card";
  document.addEventListener("pointerover", (e) => {
    const view = e.target.closest("[data-cursor]");
    c.classList.toggle("is-view", !!view);
    if (view) label.textContent = view.dataset.cursor;
    c.classList.toggle("is-hover", !view && !!e.target.closest(interactive));
    // Dentro de las pantallas de demo el cursor del sistema toma el control
    if (e.target.closest(".screen")) c.classList.remove("is-on");
  });
  (function loop() {
    rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
    label.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
    dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  })();
})();

/* ---------- Títulos palabra por palabra ---------- */
(function splitHeadings() {
  if (reduceMotion) return;
  $$(".section__head h2, .invite__copy h2, .contact__copy h2").forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            const s = document.createElement("span"); s.textContent = part; s.style.setProperty("--i", i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    walk(el);
    el.classList.add("split");
  });
})();

/* ---------- Portafolio con demos en vivo ---------- */
(function portfolio() {
  const stage = $("#pfStage");
  if (!stage) return;
  const DEMOS = {
    restaurante: {
      url: "demos/restaurante.html", tag: "Landing publicitaria · Restaurante", title: "Brasa & Leña", service: "Página web",
      desc: "Una página que abre el apetito y llena mesas: menú interactivo, galería y reservaciones directas por WhatsApp.",
      feats: ["Menú con filtros animados", "Reservaciones directo a WhatsApp", "Horarios y ubicación siempre a la mano", "Diseño de alto impacto para campañas"],
    },
    pos: {
      url: "demos/punto-de-venta.html", frame: "demos/punto-de-venta.html?demo=1", tag: "Sistema web · Punto de venta", title: "KODARA POS · Café Aurora", service: "Sistema web",
      desc: "Un sistema completo para vender y controlar tu negocio: cobra en segundos y revisa tus números en tiempo real.",
      feats: ["Cobro con cálculo de cambio y ticket", "Inventario con alertas de stock", "Reportes y gráficas de ventas", "Funciona en computadora, tablet y celular"],
    },
    invitacion: {
      url: "demos/invitacion.html", frame: "demos/invitacion.html?abierta=1", tag: "Invitación digital · Boda", title: "Sofía & Alejandro", service: "Invitación digital",
      desc: "Una invitación con verdadero señorío: sobre animado, música, cuenta regresiva y todo lo que tus invitados necesitan.",
      feats: ["Sobre con sello que se abre", "Música y cuenta regresiva en vivo", "Itinerario con mapas y mesa de regalos", "Confirmación de asistencia por WhatsApp"],
    },
    tienda: {
      url: "demos/tienda.html", tag: "Tienda en línea · E-commerce", title: "NOVA Concept Store", service: "Página web",
      desc: "Una tienda elegante que vende sola: búsqueda, carrito, envío gratis progresivo y pedidos por WhatsApp.",
      feats: ["Catálogo con búsqueda y filtros", "Carrito con vista rápida de productos", "Checkout sencillo en pocos pasos", "Pedido directo a tu WhatsApp"],
    },
  };

  const screens = $$(".screen", stage);
  const tabs = $$(".pf-tab");
  const glider = $(".pf-tabs__glider");
  const info = $(".pf__info");
  let current = "restaurante", started = false;

  // Escala cada iframe para que la página se vea a tamaño real dentro del dispositivo
  const fit = (screen, width) => {
    const frame = $("iframe", screen), w = +screen.dataset.w, h = +screen.dataset.h;
    frame.style.width = w + "px"; frame.style.height = h + "px";
    frame.style.transform = `scale(${width / w})`;
  };
  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target, e.contentRect.width)));
  screens.forEach((s) => {
    ro.observe(s);
    const frame = $("iframe", s);
    frame.addEventListener("load", () => { s.classList.add("is-loaded"); hideScrollbars(frame); });
  });

  const load = () => {
    const d = DEMOS[current], src = d.frame || d.url;
    screens.forEach((s) => {
      const frame = $("iframe", s);
      if (frame.getAttribute("src") === src) return;
      s.classList.remove("is-loaded");
      frame.src = src;
    });
  };

  // Posiciones de las pestañas medidas en ResizeObserver (sin recalcular el diseño a la fuerza)
  let tabBox = new Map();
  const moveGlider = () => {
    const active = $(".pf-tab.is-active"), b = active && tabBox.get(active);
    if (!b || !glider) return;
    glider.style.width = b.w + "px";
    glider.style.transform = `translateX(${b.x}px)`;
  };
  // Las pestañas son columnas iguales (padding y separación de 6 px): se calculan sin leer el diseño
  if (glider) new ResizeObserver(([e]) => {
    const GAP = 6, PAD = 6, n = tabs.length, tw = (e.contentRect.width - GAP * (n - 1)) / n;
    tabBox = new Map(tabs.map((t, i) => [t, { x: PAD + i * (tw + GAP), w: tw }]));
    moveGlider();
  }).observe($(".pf-tabs"));

  const render = (key, animate = true) => {
    current = key;
    const d = DEMOS[key];
    $("#pfTag").textContent = d.tag;
    $("#pfTitle").textContent = d.title;
    $("#pfDesc").textContent = d.desc;
    $("#pfFeats").innerHTML = d.feats.map((f, i) => `<li style="--i:${i}">${f}</li>`).join("");
    $("#pfOpen").href = d.url;
    $("#pfWant").href = waLink(`¡Hola KODARA Labs! 👋 Vi la demo de ${d.title} y quiero algo así para mi negocio.`);
    if (animate) { info.classList.remove("is-swapping"); requestAnimationFrame(() => requestAnimationFrame(() => info.classList.add("is-swapping"))); }
    if (started) load();
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => {
    tabs.forEach((t) => { t.classList.remove("is-active"); t.setAttribute("aria-selected", "false"); });
    tab.classList.add("is-active"); tab.setAttribute("aria-selected", "true");
    moveGlider();
    render(tab.dataset.demo);
  }));

  // Vista: ambos / escritorio / celular
  const views = $$(".pf__view");
  const pill = $(".pf__views-pill");
  let viewBox = new Map();
  const movePill = () => {
    const a = $(".pf__view.is-active"), b = a && viewBox.get(a);
    if (!b || !pill) return;
    pill.style.width = b.w + "px";
    pill.style.transform = `translateX(${b.x}px)`;
  };
  const setView = (v) => {
    stage.dataset.view = v;
    views.forEach((b) => { const on = b.dataset.view === v; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
    movePill(); // las pantallas se reajustan solas con su ResizeObserver
  };
  // Ancho de cada botón desde ResizeObserver; posición = padding + anchos previos + separación (4 px)
  if (pill) {
    const widths = new Map();
    const roViews = new ResizeObserver((entries) => {
      entries.forEach((e) => widths.set(e.target, e.borderBoxSize && e.borderBoxSize[0] ? e.borderBoxSize[0].inlineSize : e.contentRect.width));
      let x = 4;
      viewBox = new Map();
      views.forEach((b) => { const w = widths.get(b) || 0; viewBox.set(b, { x, w }); x += w + 4; });
      movePill();
    });
    views.forEach((b) => roViews.observe(b, { box: "border-box" }));
  }
  views.forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  if (innerWidth < 600) setView("mobile");

  // Cargar las demos solo cuando la sección esté cerca (ahorra datos)
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    started = true; load(); obs.disconnect();
  }, { rootMargin: "400px" }).observe(stage);

  render("restaurante", false);
  $("#pfOpen").dataset.cursor = "Abrir";
})();

/* ---------- Anillos de calidad ---------- */
(function rings() {
  const C = 326.7;
  const obs = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const ring = e.target, v = +ring.dataset.value, num = $(".ring__num", ring);
    $(".ring__fg", ring).style.strokeDashoffset = C * (1 - v / 100);
    const t0 = performance.now(), dur = 1800;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      num.textContent = Math.round(v * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    reduceMotion ? (num.textContent = v) : requestAnimationFrame(step);
    obs.unobserve(ring);
  }), { threshold: 0.5 });
  $$(".ring").forEach((r) => obs.observe(r));
})();

/* ---------- Carruseles infinitos (tecnologías y banda de texto) ----------
   Se mueven solos, se pausan al pasar el mouse, se pueden arrastrar
   y aceleran con el scroll (data-scroll-boost). */
(function marquees() {
  const rows = $$("[data-marquee]");
  if (!rows.length) return;
  const slow = reduceMotion ? 0.35 : 1;
  let scrollV = 0, lastY = null;
  addEventListener("scroll", () => {
    const y = scrollY;
    if (lastY === null) lastY = y;
    const d = y - lastY; lastY = y;
    scrollV = Math.max(-80, Math.min(80, scrollV + d * 0.5));
  }, { passive: true });

  const items = rows.map((row) => {
    const track = row.firstElementChild;
    const originals = [...track.children];
    const m = { row, track, pos: 0, period: 0, fling: 0, skew: 0, cur: 0, hover: false, drag: null, visible: true,
      dir: +row.dataset.dir || -1, speed: (+row.dataset.speed || 40) * slow, boost: row.hasAttribute("data-scroll-boost") };
    // Medidas tomadas de los datos de ResizeObserver (sin leer el diseño).
    // El carril contiene k copias iguales; periodo de una copia = (ancho del contenido + separación) / k.
    const gap = +row.dataset.gap || 0;
    let trackW = 0, rowW = 0;
    const ro = new ResizeObserver((entries) => {
      entries.forEach((e) => { if (e.target === track) trackW = e.contentRect.width; else rowW = e.contentRect.width; });
      const k = track.children.length / originals.length;
      const period = (trackW + gap) / k;
      if (!period || !rowW) return;
      m.period = period;
      const need = Math.min(12, Math.ceil((rowW * 2 + 200) / period));
      for (let i = k; i < need; i++) {
        originals.forEach((n) => { const c = n.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c); });
      }
    });
    ro.observe(track); ro.observe(row);

    row.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") m.hover = true; });
    row.addEventListener("pointerleave", () => { m.hover = false; });
    row.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      m.drag = { x: e.clientX, pos: m.pos, lx: e.clientX, v: 0 };
      row.setPointerCapture(e.pointerId);
      row.classList.add("is-dragging");
    });
    row.addEventListener("pointermove", (e) => {
      if (!m.drag) return;
      m.pos = m.drag.pos + (e.clientX - m.drag.x);
      m.drag.v = e.clientX - m.drag.lx; m.drag.lx = e.clientX;
    });
    const end = () => { if (!m.drag) return; m.fling = m.drag.v; m.drag = null; row.classList.remove("is-dragging"); };
    row.addEventListener("pointerup", end);
    row.addEventListener("pointercancel", end);
    return m;
  });

  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    const m = items.find((it) => it.row === e.target);
    if (m) m.visible = e.isIntersecting;
  }), { rootMargin: "100px" });
  items.forEach((m) => io.observe(m.row));

  let last = performance.now();
  (function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    scrollV *= 0.9;
    items.forEach((m) => {
      if (!m.visible || !m.period) return;
      m.cur += ((m.hover ? 0 : m.speed) - m.cur) * 0.06;
      if (!m.drag) {
        let v = m.cur * m.dir;
        if (m.boost) v += m.dir * Math.abs(scrollV) * 7 * slow;
        m.pos += v * dt + m.fling;
        m.fling *= 0.92;
      }
      const W = m.period;
      m.pos = ((m.pos % W) - W) % W;
      let t = `translate3d(${m.pos.toFixed(2)}px,0,0)`;
      if (m.boost && !reduceMotion) {
        m.skew += (Math.max(-7, Math.min(7, -scrollV * 0.12)) - m.skew) * 0.12;
        t += ` skewX(${m.skew.toFixed(2)}deg)`;
      }
      m.track.style.transform = t;
    });
    requestAnimationFrame(tick);
  })(last);
})();

/* ---------- Tarjetas con inclinación 3D ---------- */
(function tiltCards() {
  if (reduceMotion || !matchMedia("(hover: hover)").matches) return;
  $$(".service, .plan, .bento__item, .ring").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${-y * 6}deg) rotateY(${x * 6}deg) translateY(-4px)`;
    });
    card.addEventListener("pointerleave", () => { card.style.transform = ""; });
  });
})();

/* ---------- Botones magnéticos extra ---------- */
$$(".pf__actions .btn, .contact .btn--primary").forEach((btn) => {
  if (reduceMotion) return;
  btn.addEventListener("pointermove", (e) => {
    const r = btn.getBoundingClientRect();
    btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.15}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
  });
  btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
});

/* ---------- Orbes del hero siguen al mouse ---------- */
(function heroParallax() {
  const hero = $(".hero");
  if (!hero || reduceMotion || !matchMedia("(hover: hover)").matches) return;
  const orbs = $$(".orb", hero);
  hero.addEventListener("pointermove", (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    orbs.forEach((o, i) => { o.style.translate = `${x * (i ? -60 : 60)}px ${y * (i ? -40 : 40)}px`; });
  });
})();

/* ---------- Pantallas con carga diferida (trabajos reales y videos) ---------- */
(function lazyScreens() {
  const fit = (screen, width) => {
    const frame = $("iframe", screen), w = +screen.dataset.w, h = +screen.dataset.h;
    if (!w) return; // las pantallas de video llenan su marco sin escalar
    frame.style.width = w + "px"; frame.style.height = h + "px";
    frame.style.transform = `scale(${width / w})`;
  };
  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target, e.contentRect.width)));
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const frame = $("iframe", e.target);
    if (frame.dataset.src && !frame.getAttribute("src")) frame.src = frame.dataset.src;
    io.unobserve(e.target);
  }), { rootMargin: "300px" });
  $$(".screen--auto, .screen--video").forEach((s) => {
    const frame = $("iframe", s);
    frame.addEventListener("load", () => { s.classList.add("is-loaded"); hideScrollbars(frame); });
    if (s.classList.contains("screen--auto")) ro.observe(s);
    io.observe(s);
  });
})();

/* ---------- Selector de videos de ejemplo ---------- */
(function spots() {
  const frame = $("#spotFrame");
  if (!frame) return;
  const screen = frame.closest(".screen");
  $$(".spot-tab").forEach((tab) => tab.addEventListener("click", () => {
    $$(".spot-tab").forEach((t) => { t.classList.remove("is-active"); t.setAttribute("aria-selected", "false"); });
    tab.classList.add("is-active"); tab.setAttribute("aria-selected", "true");
    const url = `videos/index.html?embed=1&spot=${tab.dataset.spot}&format=vertical&autoplay=1`;
    frame.dataset.src = url;
    screen.classList.remove("is-loaded");
    frame.src = url;
  }));
})();

