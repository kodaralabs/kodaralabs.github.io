/* =========================================================
   KODARA Labs · Interacciones principales
   Se une con js/pro.js en js/app.js:  bash herramientas/construir.sh
   Regla de rendimiento: nada lee medidas del diseño al cargar
   (se usan IntersectionObserver, ResizeObserver y matchMedia).
   ========================================================= */

/* ⚙️ CONFIGURA AQUÍ TUS DATOS DE CONTACTO */
const CONFIG = {
  // Número con código de país, solo dígitos. Ej. México: 52 + 10 dígitos
  whatsapp: "525653491725",
  // Ej. "hola@tudominio.com" (vacío = se ocultan los enlaces de correo)
  email: "",
  mensajeWhatsApp: "¡Hola KODARA Labs! Me gustaría cotizar un proyecto.",
  // Redes sociales: pega el enlace de cada perfil; las que estén vacías no se muestran
  redes: {
    facebook: "https://www.facebook.com/profile.php?id=61597236256311",
    instagram: "",
    linkedin: "",
    tiktok: "",
  },
};

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text || CONFIG.mensajeWhatsApp)}`;
const newTab = (a) => { a.target = "_blank"; a.rel = "noopener"; };
// Folio corto para dar seguimiento a cada solicitud: KDR-díames-3 letras (ej. KDR-1412-7QM)
const folio = () => {
  const d = new Date(), p = (n) => String(n).padStart(2, "0"), abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint8Array(3));
  return `KDR-${p(d.getDate())}${p(d.getMonth() + 1)}-${[...r].map((x) => abc[x % abc.length]).join("")}`;
};

/* ---------- Contacto: WhatsApp con mensaje listo, número, correo y año ---------- */
(function contact() {
  // Cada botón lleva su propio mensaje en data-wa (así sabes desde dónde te escriben)
  $$("[data-wa]").forEach((a) => { a.href = waLink(a.dataset.wa); newTab(a); });
  const n = CONFIG.whatsapp;
  const pretty = `+${n.slice(0, 2)} ${n.slice(2, 4)} ${n.slice(4, 8)} ${n.slice(8)}`;
  $$(".js-wa-num").forEach((el) => (el.textContent = pretty));
  $$("[data-email]").forEach((a) => {
    if (!CONFIG.email) { a.remove(); return; }
    a.href = `mailto:${CONFIG.email}`;
    const text = $(".js-mail-text", a);
    if (text) text.textContent = CONFIG.email;
  });
  $$("[data-social]").forEach((a) => {
    const url = CONFIG.redes[a.dataset.social];
    if (!url) { a.parentElement.remove(); return; }
    a.href = url; newTab(a);
  });
  $$(".social").forEach((ul) => { if (!ul.children.length) (ul.closest(".follow") || ul).remove(); });
  $("#year").textContent = new Date().getFullYear();
})();

/* ---------- Navegación ---------- */
(function navigation() {
  const nav = $("#nav"), toggle = $("#navToggle"), links = $("#navLinks");
  const setMenu = (open) => {
    links.classList.toggle("is-open", open);
    nav.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  };
  toggle.addEventListener("click", () => setMenu(!links.classList.contains("is-open")));
  $$("a", links).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && links.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });

  // Fondo de la barra al bajar (un solo cálculo por cuadro)
  let ticking = false;
  const onScroll = () => { nav.classList.toggle("is-scrolled", scrollY > 16); ticking = false; };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  // Enlace activo según la sección visible
  const byId = new Map($$('.nav__links a[href^="#"]:not(.btn)').map((a) => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    byId.forEach((a) => a.classList.remove("is-active"));
    const a = byId.get(e.target.id);
    if (a) a.classList.add("is-active");
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => io.observe(s));
})();

/* ---------- Aparición suave al hacer scroll ---------- */
(function reveal() {
  const els = $$(".reveal");
  if (reduceMotion) { els.forEach((el) => el.classList.add("is-visible")); return; }
  const io = new IntersectionObserver((entries) => {
    let i = 0;
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, delay = Math.min(i++ * 60, 240);
      if (delay) {
        // Escalonado entre tarjetas vecinas; luego se limpia para que el hover responda al instante
        el.style.transitionDelay = delay + "ms";
        setTimeout(() => (el.style.transitionDelay = ""), delay + 700);
      }
      el.classList.add("is-visible");
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  els.forEach((el) => io.observe(el));

  // La línea del proceso se llena al aparecer
  const timeline = $("#timeline");
  if (timeline) new IntersectionObserver(([e], o) => {
    if (e.isIntersecting) { timeline.classList.add("is-filled"); o.disconnect(); }
  }, { threshold: 0.4 }).observe(timeline);
})();

/* ---------- Formulario → WhatsApp (no se guarda nada) ---------- */
(function contactForm() {
  const form = $("#contactForm");
  if (!form) return;
  const note = $("#formNote"), f = form.elements;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let first = null;
    ["nombre", "mensaje"].forEach((name) => {
      const field = f[name], bad = !field.value.trim();
      field.closest(".field").classList.toggle("has-error", bad);
      field.setAttribute("aria-invalid", String(bad));
      if (bad && !first) first = field;
    });
    if (first) { note.textContent = "Escribe tu nombre y cuéntanos tu idea para continuar."; first.focus(); return; }
    const id = folio();
    const text = `¡Hola KODARA Labs! 👋\nFolio: *${id}*\n\n*Nombre:* ${f.nombre.value.trim()}\n*Servicio:* ${f.servicio.value}\n*Idea:* ${f.mensaje.value.trim()}`;
    window.open(waLink(text), "_blank", "noopener");
    note.textContent = `¡Listo! Abrimos WhatsApp con tu mensaje. Tu folio es ${id}.`;
    form.reset();
  });
})();

/* ---------- Demo de invitación ---------- */
(function invitation() {
  const phone = $("#phone");
  if (!phone) return;
  const tabs = $$(".invite__copy [data-theme]");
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
  const cd = Object.fromEntries($$("[data-cd]", phone).map((b) => [b.dataset.cd, b]));
  const pad = (n) => String(n).padStart(2, "0");
  let target = themes.boda.date, timer = 0;
  const tick = () => {
    let s = Math.max(0, Math.floor((target - new Date()) / 1000));
    cd.d.textContent = pad(Math.floor(s / 86400)); s %= 86400;
    cd.h.textContent = pad(Math.floor(s / 3600)); s %= 3600;
    cd.m.textContent = pad(Math.floor(s / 60));
    cd.s.textContent = pad(s % 60);
  };
  const apply = (key) => {
    const t = themes[key];
    phone.dataset.theme = key;
    $("#invKicker").textContent = t.kicker;
    $("#invNames").textContent = t.names;
    $("#invDate").textContent = fmt(t.date);
    $("#invPlace").textContent = t.place;
    $("#invTime").textContent = t.time;
    $("#invDress").textContent = t.dress;
    $("#invToast").classList.remove("show");
    target = t.date; tick();
    // Reinicia la animación sin obligar al navegador a recalcular el diseño
    phone.classList.remove("swap");
    requestAnimationFrame(() => requestAnimationFrame(() => phone.classList.add("swap")));
  };
  tabs.forEach((tab) => tab.addEventListener("click", () => {
    if (tab.getAttribute("aria-selected") === "true") return;
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
    apply(tab.dataset.theme);
  }));
  $("#invBtn").addEventListener("click", () => $("#invToast").classList.add("show"));
  $("#invDate").textContent = fmt(target);
  tick();

  // Al acercarse: fuente cursiva, pétalos y cuenta regresiva (solo mientras se ve)
  let decorated = false;
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) { clearInterval(timer); timer = 0; return; }
    if (!timer) { tick(); timer = setInterval(tick, 1000); }
    if (decorated) return;
    decorated = true;
    if ("FontFace" in window) {
      new FontFace("Great Vibes", 'url("assets/fonts/great-vibes-latin.woff2") format("woff2")', { display: "swap" })
        .load().then((font) => document.fonts.add(font)).catch(() => { /* se queda la cursiva del sistema */ });
    }
    if (reduceMotion) return;
    const petals = $(".inv__petals", phone), frag = document.createDocumentFragment();
    for (let i = 0; i < 12; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDuration = 7 + Math.random() * 8 + "s";
      p.style.animationDelay = -Math.random() * 12 + "s";
      p.style.scale = String(0.5 + Math.random());
      frag.appendChild(p);
    }
    petals.appendChild(frag);
  }, { rootMargin: "400px 0px" }).observe(phone);
})();
