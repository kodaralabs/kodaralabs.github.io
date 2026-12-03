/* Generado por herramientas/construir.sh a partir de js/main.js, js/pro.js y js/chatbot.js. No editar aquí. */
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
let ticking = false;
// Medidas en caché: se toman dentro de ResizeObserver (el diseño ya está calculado),
// así el scroll nunca obliga al navegador a recalcular el diseño.
let docH = 0, vh = innerHeight, tlTop = 0, tlH = 0;
function onScroll() {
  const y = scrollY, max = docH - vh;
  progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  nav.classList.toggle("is-scrolled", y > 20);
  if (timeline && tlH) {
    const top = tlTop - y;
    const p = Math.min(1, Math.max(0, (vh * 0.8 - top) / (tlH + vh * 0.3)));
    timelineFill.style.transform = `scaleX(${p})`;
  }
  ticking = false;
}
new ResizeObserver(() => {
  docH = document.documentElement.scrollHeight; vh = innerHeight;
  if (timeline) { const r = timeline.getBoundingClientRect(); tlTop = r.top + scrollY; tlH = r.height; }
  onScroll();
}).observe(document.body);
addEventListener("scroll", () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });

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
    phone.classList.remove("swap"); void phone.offsetWidth; phone.classList.add("swap");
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
  const fit = (screen) => {
    const frame = $("iframe", screen), w = +screen.dataset.w, h = +screen.dataset.h;
    const s = screen.clientWidth / w;
    frame.style.width = w + "px"; frame.style.height = h + "px";
    frame.style.transform = `scale(${s})`;
  };
  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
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
  if (glider) new ResizeObserver(() => {
    tabBox = new Map(tabs.map((t) => [t, { x: t.offsetLeft, w: t.offsetWidth }]));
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
    if (animate) { info.classList.remove("is-swapping"); void info.offsetWidth; info.classList.add("is-swapping"); }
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
  if (pill) new ResizeObserver(() => {
    viewBox = new Map(views.map((b) => [b, { x: b.offsetLeft, w: b.offsetWidth }]));
    movePill();
  }).observe($(".pf__views"));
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
  let scrollV = 0, lastY = scrollY;
  addEventListener("scroll", () => {
    const d = scrollY - lastY; lastY = scrollY;
    scrollV = Math.max(-80, Math.min(80, scrollV + d * 0.5));
  }, { passive: true });

  const items = rows.map((row) => {
    const track = row.firstElementChild;
    const originals = [...track.children];
    const m = { row, track, pos: 0, period: 0, fling: 0, skew: 0, cur: 0, hover: false, drag: null, visible: true,
      dir: +row.dataset.dir || -1, speed: (+row.dataset.speed || 40) * slow, boost: row.hasAttribute("data-scroll-boost") };
    // Medidas dentro de ResizeObserver: el diseño ya está calculado y no se fuerza otro.
    // El carril contiene k copias iguales; periodo de una copia = (ancho + separación) / k.
    let gap = -1;
    const ro = new ResizeObserver(() => {
      if (gap < 0) gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const k = track.children.length / originals.length;
      const period = (track.scrollWidth + gap) / k;
      if (!period) return;
      m.period = period;
      const need = Math.min(12, Math.ceil((row.clientWidth * 2 + 200) / period));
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
  const fit = (screen) => {
    const frame = $("iframe", screen), w = +screen.dataset.w, h = +screen.dataset.h;
    if (!w) return; // las pantallas de video llenan su marco sin escalar
    frame.style.width = w + "px"; frame.style.height = h + "px";
    frame.style.transform = `scale(${screen.clientWidth / w})`;
  };
  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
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

;/* ---- js/chatbot.js ---- */
/* =========================================================
   KODARA Labs · "Kodi", asistente guiado
   - Sin servidor ni API: funciona directo en GitHub Pages.
   - Entiende palabras clave, hace preguntas y arma la
     solicitud del cliente para enviarla por WhatsApp.
   Usa CONFIG y waLink definidos en main.js
   ========================================================= */
(function kodi() {
  const NUM = CONFIG.whatsapp;
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
                  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } } };

  /* ---------- Estructura ---------- */
  const root = document.createElement("div");
  root.className = "kodi";
  root.innerHTML = `
    <button class="kodi__launcher" type="button" aria-label="Abrir chat con el asistente" aria-expanded="false" aria-controls="kodiPanel">
      <img src="assets/logo-mark.svg" alt="" width="34" height="34" class="kodi__launcher-logo" />
      <svg class="kodi__launcher-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      <span class="kodi__dot" aria-hidden="true">1</span>
    </button>
    <div class="kodi__nudge" role="status">
      <button type="button" class="kodi__nudge-x" aria-label="Cerrar aviso">×</button>
      <b>¿Te ayudo a cotizar? 👋</b><span>Respondo al instante</span>
    </div>
    <section class="kodi__panel" id="kodiPanel" role="dialog" aria-label="Asistente de KODARA Labs" aria-modal="false">
      <header class="kodi__head">
        <div class="kodi__avatar"><img src="assets/logo-mark.svg" alt="" width="40" height="40" /><i></i></div>
        <div class="kodi__who"><b>Kodi · Asistente</b><small>KODARA Labs · en línea</small></div>
        <button type="button" class="kodi__restart" aria-label="Reiniciar conversación" title="Empezar de nuevo">
          <svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
        <button type="button" class="kodi__close" aria-label="Cerrar chat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      </header>
      <div class="kodi__log" aria-live="polite"></div>
      <div class="kodi__chips"></div>
      <form class="kodi__form" autocomplete="off">
        <input class="kodi__input" type="text" placeholder="Escribe tu mensaje…" aria-label="Escribe tu mensaje" maxlength="400" />
        <button class="kodi__send" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7-7-1Z"/></svg></button>
      </form>
      <p class="kodi__foot">Asistente automático · Te atiende una persona por WhatsApp</p>
    </section>`;
  document.body.appendChild(root);

  const $k = (s) => root.querySelector(s);
  const launcher = $k(".kodi__launcher"), panel = $k(".kodi__panel"), log = $k(".kodi__log"),
        chipsBox = $k(".kodi__chips"), form = $k(".kodi__form"), input = $k(".kodi__input"), nudge = $k(".kodi__nudge");

  /* ---------- Estado de la conversación ---------- */
  let lead = {};          // datos que vamos juntando: servicio, detalles, nombre
  let awaiting = null;    // qué respuesta escrita esperamos (ej. "nombre")
  let started = false, busy = false;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const scrollDown = () => { log.scrollTop = log.scrollHeight; };

  function addMsg(html, who = "bot") {
    const m = document.createElement("div");
    m.className = `kodi__msg kodi__msg--${who}`;
    m.innerHTML = html;
    log.appendChild(m);
    scrollDown();
    return m;
  }

  function typing() {
    const t = document.createElement("div");
    t.className = "kodi__msg kodi__msg--bot kodi__typing";
    t.innerHTML = "<i></i><i></i><i></i>";
    log.appendChild(t); scrollDown();
    return t;
  }

  // Muestra varios mensajes del bot con pausas naturales y luego las opciones
  async function say(lines, options = [], placeholder) {
    busy = true; setChips([]);
    for (const line of lines) {
      const t = typing();
      await new Promise((r) => setTimeout(r, reduceMotion ? 150 : Math.min(1300, 450 + line.length * 9)));
      t.remove();
      addMsg(line);
    }
    busy = false;
    setChips(options);
    input.placeholder = placeholder || "Escribe tu mensaje…";
  }

  function setChips(options) {
    chipsBox.innerHTML = "";
    options.forEach((o) => {
      const el = document.createElement(o.href ? "a" : "button");
      el.className = "kodi__chip" + (o.primary ? " kodi__chip--primary" : "") + (o.wa ? " kodi__chip--wa" : "");
      el.innerHTML = o.label;
      if (o.href) { el.href = o.href; if (o.external) { el.target = "_blank"; el.rel = "noopener"; } el.addEventListener("click", () => { if (o.close) close(); }); }
      else { el.type = "button"; el.addEventListener("click", () => { addMsg(esc(o.text || o.label.replace(/<[^>]+>/g, "")), "user"); o.go(); }); }
      chipsBox.appendChild(el);
    });
  }

  /* ---------- Flujos ---------- */
  const MENU = () => [
    { label: "💻 Página web", go: () => flow.web() },
    { label: "📊 Sistema", go: () => flow.sistema() },
    { label: "💌 Invitación", go: () => flow.invitacion() },
    { label: "🎬 Video animado", go: () => flow.video() },
    { label: "⚙️ Software a la medida", go: () => flow.software() },
    { label: "💰 Precios", go: () => flow.precios() },
    { label: "👀 Ver ejemplos", go: () => flow.ejemplos() },
    { label: "💬 Hablar con alguien", go: () => flow.asesor() },
  ];

  const pick = (key, value, next) => ({ label: value, go: () => { lead[key] = value.replace(/^\S+\s/, (m) => (/\p{Extended_Pictographic}/u.test(m) ? "" : m)); next(); } });

  const flow = {
    inicio() {
      lead = {};
      say(["¡Hola! 👋 Soy <b>Kodi</b>, el asistente de <b>KODARA Labs</b>.",
           "Te ayudo a cotizar tu proyecto en menos de un minuto. ¿Qué necesitas?"], MENU());
    },
    web() {
      lead.servicio = "Página web";
      say(["¡Excelente elección! 💻 Creamos sitios rápidos, modernos y pensados para vender.",
           "¿Para qué tipo de negocio sería?"],
        ["🍽️ Restaurante", "🛍️ Tienda / productos", "🩺 Servicios profesionales", "🏢 Empresa", "✨ Otro"].map((v) =>
          pick("negocio", v, () => say(["¿Qué te gustaría que tuviera?"], [
            pick("tipo", "🎯 Una página de presentación", flow.tiempo),
            pick("tipo", "🛒 Tienda en línea", flow.tiempo),
            pick("tipo", "📅 Reservas o citas", flow.tiempo),
            pick("tipo", "🤔 Aún no sé", flow.tiempo),
          ]))));
    },
    sistema() {
      lead.servicio = "Sistema web";
      say(["Un sistema a la medida te ahorra horas y errores 📊.", "¿Qué te gustaría controlar?"], [
        pick("detalle", "🧾 Ventas / punto de venta", flow.usuarios),
        pick("detalle", "📦 Inventario", flow.usuarios),
        pick("detalle", "👥 Clientes (CRM)", flow.usuarios),
        pick("detalle", "📅 Citas y agenda", flow.usuarios),
        pick("detalle", "✨ Otra cosa", flow.usuarios),
      ]);
    },
    usuarios() {
      say(["¿Cuántas personas lo usarían?"], ["👤 1 a 3", "👥 4 a 10", "🏢 Más de 10"].map((v) => pick("usuarios", v, flow.tiempo)));
    },
    invitacion() {
      lead.servicio = "Invitación digital";
      say(["¡Qué emoción! 💌 Nuestras invitaciones tienen música, cuenta regresiva, mapa y confirmación por WhatsApp.",
           "¿Para qué evento es?"],
        ["💍 Boda", "👑 XV años", "🕊️ Bautizo", "🎂 Cumpleaños", "🏢 Corporativo", "✨ Otro"].map((v) =>
          pick("evento", v, () => say(["¿Para cuándo es tu evento?"],
            ["📅 Este mes", "🗓️ En 1 a 3 meses", "⏳ En más de 3 meses"].map((w) => pick("fecha", w, () =>
              say(["Mira un ejemplo real de cómo se ve 👇"], [
                { label: "👀 Ver invitación de ejemplo", href: "trabajos/boda.html", external: true },
                { label: "➡️ Continuar", primary: true, go: flow.nombre },
              ])))))));
    },
    video() {
      lead.servicio = "Video publicitario animado";
      say(["🎬 Hacemos videos animados que detienen el scroll, listos para Reels, TikTok y estados.",
           "¿Dónde lo quieres usar?"], [
        pick("uso", "📱 Reels / TikTok", flow.logo),
        pick("uso", "📣 Anuncios pagados", flow.logo),
        pick("uso", "💬 Estados de WhatsApp", flow.logo),
        pick("uso", "🖥️ Presentación / web", flow.logo),
      ]);
    },
    logo() {
      say(["¿Ya tienes logo y colores de tu marca?"], [
        pick("logo", "✅ Sí, ya tengo", flow.nombre),
        pick("logo", "🎨 No, necesito ayuda", flow.nombre),
      ]);
    },
    software() {
      lead.servicio = "Software a la medida";
      awaiting = "detalleLibre";
      say(["⚙️ Automatizamos procesos, conectamos tus herramientas, desarrollamos en <b>NetSuite</b> y llevamos tus sistemas a la nube de <b>AWS</b> de forma segura.",
           "Cuéntame en una frase qué te gustaría resolver."], [], "Ej. Quiero automatizar mis facturas…");
    },
    tiempo() {
      say(["¿Para cuándo lo necesitas?"], ["⚡ Lo antes posible", "📅 Este mes", "🗓️ Sin prisa"].map((v) => pick("cuando", v, flow.nombre)));
    },
    nombre() {
      awaiting = "nombre";
      say(["¡Perfecto! Ya casi está 🙌", "¿Cómo te llamas?"], [], "Escribe tu nombre…");
    },
    resumen() {
      const filas = [
        ["Servicio", lead.servicio], ["Negocio", lead.negocio], ["Quiere", lead.tipo], ["Controlar", lead.detalle],
        ["Usuarios", lead.usuarios], ["Evento", lead.evento], ["Fecha", lead.fecha], ["Uso", lead.uso],
        ["Logo", lead.logo], ["Idea", lead.detalleLibre], ["Para cuándo", lead.cuando],
      ].filter(([, v]) => v);
      const html = `<div class="kodi__card"><b>Tu solicitud</b>${filas.map(([k, v]) => `<div><span>${k}</span><em>${esc(v)}</em></div>`).join("")}</div>`;
      const text = `¡Hola KODARA Labs! 👋 Soy ${lead.nombre}.\n\n` + filas.map(([k, v]) => `*${k}:* ${v}`).join("\n") + "\n\n(Enviado desde el asistente de su sitio web)";
      say([`Gracias, <b>${esc(lead.nombre)}</b>. Este es el resumen:`, html,
           "Envíalo por WhatsApp y te respondemos con una <b>propuesta gratuita</b> en menos de 24 h. 🚀"], [
        { label: `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="${WA_PATH}"/></svg> Enviar por WhatsApp`, href: waLink(text), external: true, wa: true },
        { label: "↺ Empezar de nuevo", go: flow.inicio },
      ]);
    },
    precios() {
      say(["Cada proyecto se cotiza a la medida, así pagas solo por lo que necesitas 💡.",
           "La cotización es <b>gratis y sin compromiso</b>. ¿Qué te gustaría cotizar?"], MENU().slice(0, 5));
    },
    tiempos() {
      say(["⏱️ Una invitación o landing page puede estar lista en pocos días.",
           "Sitios completos y sistemas dependen del alcance; siempre te damos un calendario claro desde el inicio.",
           "¿Qué proyecto tienes en mente?"], MENU().slice(0, 5));
    },
    ejemplos() {
      say(["¡Claro! Aquí puedes ver nuestro trabajo 👇"], [
        { label: "🖥️ Demos en vivo", href: "#portafolio", close: true },
        { label: "⭐ Trabajos reales", href: "#trabajos", close: true },
        { label: "🎬 Videos animados", href: "#videos", close: true },
        { label: "↩️ Volver al menú", go: () => say(["¿Qué necesitas?"], MENU()) },
      ]);
    },
    asesor() {
      lead.servicio = lead.servicio || "Hablar con un asesor";
      awaiting = "nombre";
      say(["Con gusto te comunico con una persona del equipo 🤝.", "¿Cómo te llamas?"], [], "Escribe tu nombre…");
    },
    gracias() { say(["¡Con gusto! 😊 ¿Te ayudo con algo más?"], MENU()); },
    noEntendi(texto) {
      lead.detalleLibre = lead.detalleLibre || texto;
      say(["Mmm, no estoy seguro de haberte entendido 🤔.", "Puedo ayudarte con alguna de estas opciones, o comunicarte con una persona:"], [
        ...MENU().slice(0, 5),
        { label: "💬 Hablar con alguien", primary: true, go: flow.asesor },
      ]);
    },
  };

  /* ---------- Texto libre: entiende palabras clave ---------- */
  // El orden importa: primero lo más específico, al final saludos y agradecimientos
  const INTENTS = [
    [/(invitaci|boda|\bxv\b|quince|bautiz|cumple|evento|fiesta)/, () => flow.invitacion()],
    [/(video|reel|tiktok|anuncio|animaci|\bclip)/, () => flow.video()],
    [/(sistema|inventario|punto de venta|\bpos\b|\bcrm\b|agenda|citas|administra)/, () => flow.sistema()],
    [/(software|\bapps?\b|aplicaci|automatiz|\bapi\b|integra|\baws\b|amazon|\bnube\b|cloud|\bs3\b|netsuite|suitescript|\berp\b|servidor|hosting)/, () => flow.software()],
    [/(pagina|\bweb\b|sitio|landing|tienda|ecommerce|e-commerce|google)/, () => flow.web()],
    [/(precio|costo|cuanto|cotiza|presupuesto|cobran|tarifa)/, () => flow.precios()],
    [/(tiempo|tarda|cuando|\bdias\b|semanas|urgente)/, () => flow.tiempos()],
    [/(ejemplo|portafolio|\bdemos?\b|trabajos|muestra|\bver\b)/, () => flow.ejemplos()],
    [/(asesor|humano|\bpersona\b|alguien|llamar|whats|contacto|telefono|numero)/, () => flow.asesor()],
    [/\b(gracias|thank)/, () => flow.gracias()],
    [/\b(hola|buen[oa]s|que tal|hey)\b/, () => say(["¡Hola! 😊 ¿En qué te puedo ayudar?"], MENU())],
  ];

  function handleText(raw) {
    const text = raw.trim();
    if (!text || busy) return;
    addMsg(esc(text), "user");
    input.value = "";
    if (awaiting === "nombre") {
      awaiting = null;
      lead.nombre = text.split(/\s+/).slice(0, 4).join(" ").replace(/^(me llamo|soy|mi nombre es)\s+/i, "");
      return flow.resumen();
    }
    if (awaiting === "detalleLibre") { awaiting = null; lead.detalleLibre = text; return flow.tiempo(); }
    const n = norm(text);
    const hit = INTENTS.find(([re]) => re.test(n));
    hit ? hit[1]() : flow.noEntendi(text);
  }

  /* ---------- Abrir / cerrar ---------- */
  function open() {
    root.classList.add("is-open"); launcher.setAttribute("aria-expanded", "true");
    nudge.classList.remove("is-show"); store.set("kodi-seen", "1");
    if (!started) { started = true; flow.inicio(); }
    setTimeout(() => input.focus({ preventScroll: true }), 300);
  }
  function close() { root.classList.remove("is-open"); launcher.setAttribute("aria-expanded", "false"); }

  launcher.addEventListener("click", () => (root.classList.contains("is-open") ? close() : open()));
  $k(".kodi__close").addEventListener("click", close);
  $k(".kodi__restart").addEventListener("click", () => { log.innerHTML = ""; awaiting = null; flow.inicio(); });
  form.addEventListener("submit", (e) => { e.preventDefault(); handleText(input.value); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("is-open")) close(); });
  nudge.addEventListener("click", (e) => { if (e.target.closest(".kodi__nudge-x")) { nudge.classList.remove("is-show"); store.set("kodi-seen", "1"); } else open(); });

  // Aviso amable una sola vez por visita
  if (!store.get("kodi-seen")) setTimeout(() => { if (!root.classList.contains("is-open")) nudge.classList.add("is-show"); }, 9000);

  // Abrir el chat desde cualquier enlace con data-kodi
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-kodi]"); if (a) { e.preventDefault(); open(); } });

  const WA_PATH = "M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7a10.7 10.7 0 0 1-5.5-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-1-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.7 14.7 0 0 0 5.7 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.2-.3-.3-.6-.4Z";
  window.Kodi = { open, close };
})();

