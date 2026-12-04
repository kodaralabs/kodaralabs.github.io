/* Generado por herramientas/construir.sh a partir de js/main.js y js/pro.js (chatbot.js se carga aparte, después). No editar aquí. */
;
const CONFIG = {
whatsapp: "525653491725",
email: "",
mensajeWhatsApp: "¡Hola KODARA Labs! Me gustaría cotizar un proyecto.",
};
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text || CONFIG.mensajeWhatsApp)}`;
const newTab = (a) => { a.target = "_blank"; a.rel = "noopener"; };
(function contact() {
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
$("#year").textContent = new Date().getFullYear();
})();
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
let ticking = false;
const onScroll = () => { nav.classList.toggle("is-scrolled", scrollY > 16); ticking = false; };
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
const byId = new Map($$('.nav__links a[href^="#"]:not(.btn)').map((a) => [a.getAttribute("href").slice(1), a]));
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
if (!e.isIntersecting) return;
byId.forEach((a) => a.classList.remove("is-active"));
const a = byId.get(e.target.id);
if (a) a.classList.add("is-active");
}), { rootMargin: "-45% 0px -50% 0px" });
$$("main section[id]").forEach((s) => io.observe(s));
})();
(function reveal() {
const els = $$(".reveal");
if (reduceMotion) { els.forEach((el) => el.classList.add("is-visible")); return; }
const io = new IntersectionObserver((entries) => {
let i = 0;
entries.forEach((e) => {
if (!e.isIntersecting) return;
const el = e.target, delay = Math.min(i++ * 60, 240);
if (delay) {
el.style.transitionDelay = delay + "ms";
setTimeout(() => (el.style.transitionDelay = ""), delay + 700);
}
el.classList.add("is-visible");
io.unobserve(el);
});
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
els.forEach((el) => io.observe(el));
const timeline = $("#timeline");
if (timeline) new IntersectionObserver(([e], o) => {
if (e.isIntersecting) { timeline.classList.add("is-filled"); o.disconnect(); }
}, { threshold: 0.4 }).observe(timeline);
})();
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
const text = `¡Hola KODARA Labs! 👋\n\n*Nombre:* ${f.nombre.value.trim()}\n*Servicio:* ${f.servicio.value}\n*Idea:* ${f.mensaje.value.trim()}`;
window.open(waLink(text), "_blank", "noopener");
note.textContent = "¡Listo! Abrimos WhatsApp con tu mensaje.";
form.reset();
});
})();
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
;
function hideScrollbars(frame) {
try {
const d = frame.contentDocument;
if (!d || !d.head) return;
const st = d.createElement("style");
st.textContent = "html{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}";
d.head.appendChild(st);
} catch (e) { /* otro dominio: no se puede, no pasa nada */ }
}
const fitScreens = new ResizeObserver((entries) => entries.forEach((e) => {
const screen = e.target, frame = $("iframe", screen), w = +screen.dataset.w;
frame.style.width = w + "px";
frame.style.height = screen.dataset.h + "px";
frame.style.transform = `scale(${e.contentRect.width / w})`;
}));
$$(".screen[data-w]").forEach((s) => fitScreens.observe(s));
$$(".screen iframe").forEach((frame) => frame.addEventListener("load", () => {
if (!frame.getAttribute("src")) return;
frame.closest(".screen").classList.add("is-loaded");
hideScrollbars(frame);
}));
(function lazyFrames() {
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
if (!e.isIntersecting) return;
const frame = $("iframe", e.target);
if (!frame.getAttribute("src")) frame.src = frame.dataset.src;
io.unobserve(e.target);
}), { rootMargin: "300px 0px" });
$$("iframe[data-src]").forEach((frame) => io.observe(frame.closest(".screen")));
})();
const DEMOS = {
restaurante: {
url: "demos/restaurante.html", tag: "Página web · Restaurante", title: "Brasa & Leña",
desc: "Una página que abre el apetito y llena mesas: menú interactivo, galería y reservaciones directas por WhatsApp.",
feats: ["Menú con filtros por categoría", "Reservaciones directo a WhatsApp", "Horarios y ubicación siempre a la mano"],
msg: "Vi la demo del restaurante y quiero una página así para mi negocio.",
},
tienda: {
url: "demos/tienda.html", tag: "Tienda en línea", title: "NOVA Concept Store",
desc: "Una tienda elegante que vende sola: búsqueda, carrito, envío gratis progresivo y pedidos por WhatsApp.",
feats: ["Catálogo con búsqueda y filtros", "Carrito con vista rápida de productos", "Pedido directo a tu WhatsApp"],
msg: "Vi la demo de la tienda en línea y quiero una así para mi negocio.",
},
pos: {
url: "demos/punto-de-venta.html", frame: "demos/punto-de-venta.html?demo=1", tag: "Sistema web · Punto de venta", title: "KODARA POS · Café Aurora",
desc: "Un sistema completo para vender y controlar tu negocio: cobra en segundos y revisa tus números en tiempo real.",
feats: ["Cobro con cálculo de cambio y ticket", "Inventario con alertas de stock", "Reportes y gráficas de ventas", "Funciona en computadora, tablet y celular"],
msg: "Vi la demo del punto de venta y quiero un sistema así para mi empresa.",
},
};
(function showcases() {
const small = matchMedia("(max-width: 599px)").matches;
$$("[data-showcase]").forEach((root) => {
const stage = $(".stage", root);
const laptop = $(".laptop .screen", stage), phone = $(".mphone .screen", stage);
const tabs = $$("[data-demo]", root), views = $$(".views button", root);
const fields = (name) => $$(`[data-f="${name}"]`, root);
let current = root.dataset.showcase, view = "both", near = false;
const load = () => {
if (!near) return;
const d = DEMOS[current], src = d.frame || d.url;
[[laptop, view !== "mobile"], [phone, view !== "desktop"]].forEach(([screen, visible]) => {
const frame = $("iframe", screen);
if (!visible || frame.getAttribute("src") === src) return;
screen.classList.remove("is-loaded");
frame.src = src;
});
};
const links = (d) => {
fields("open").forEach((a) => (a.href = d.url));
fields("want").forEach((a) => { a.href = waLink(`¡Hola KODARA Labs! ${d.msg}`); newTab(a); });
};
const render = (key) => {
current = key;
const d = DEMOS[key];
fields("tag").forEach((el) => (el.textContent = d.tag));
fields("title").forEach((el) => (el.textContent = d.title));
fields("desc").forEach((el) => (el.textContent = d.desc));
fields("feats").forEach((el) => (el.innerHTML = d.feats.map((f) => `<li>${f}</li>`).join("")));
links(d);
load();
};
const setView = (v) => {
view = v;
stage.dataset.view = v;
views.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
load();
};
tabs.forEach((tab) => tab.addEventListener("click", () => {
if (tab.getAttribute("aria-selected") === "true") return;
tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
render(tab.dataset.demo);
}));
views.forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
if (small) setView("mobile");
links(DEMOS[current]); // los textos de la demo inicial ya vienen en el HTML
new IntersectionObserver(([e], o) => {
if (!e.isIntersecting) return;
near = true; load(); o.disconnect();
}, { rootMargin: "400px 0px" }).observe(stage);
});
})();
(function spots() {
const frame = $("#spotFrame");
if (!frame) return;
const tabs = $$("[data-spot]");
tabs.forEach((tab) => tab.addEventListener("click", () => {
if (tab.getAttribute("aria-selected") === "true") return;
tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
const url = `videos/index.html?embed=1&spot=${tab.dataset.spot}&format=vertical&autoplay=1`;
frame.dataset.src = url;
frame.closest(".screen").classList.remove("is-loaded");
frame.src = url;
}));
})();
(function rings() {
const C = 326.7; // circunferencia del círculo (r = 52)
const list = $$(".ring");
if (!list.length) return;
if (!reduceMotion) list.forEach((r) => ($(".ring__num", r).textContent = "0"));
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
if (!e.isIntersecting) return;
const ring = e.target, v = +ring.dataset.value, num = $(".ring__num", ring);
$(".ring__fg", ring).style.strokeDashoffset = C * (1 - v / 100);
io.unobserve(ring);
if (reduceMotion) { num.textContent = v; return; }
const t0 = performance.now(), dur = 1600;
const step = (t) => {
const k = Math.max(0, Math.min(1, (t - t0) / dur));
num.textContent = Math.round(v * (1 - Math.pow(1 - k, 3)));
if (k < 1) requestAnimationFrame(step);
};
requestAnimationFrame(step);
}), { threshold: 0.5 });
list.forEach((r) => io.observe(r));
})();
(function lightbox() {
const triggers = $$("[data-lightbox]");
if (!triggers.length) return;
let box, img, cap, closeBtn, last;
const close = () => {
box.classList.remove("is-open");
document.documentElement.style.overflow = "";
if (last) last.focus();
};
const build = () => {
box = document.createElement("div");
box.className = "lightbox";
box.setAttribute("role", "dialog");
box.setAttribute("aria-modal", "true");
box.setAttribute("aria-label", "Vista ampliada");
box.innerHTML = '<button type="button" class="lightbox__close" aria-label="Cerrar">×</button><figure class="lightbox__fig"><img alt="" /><figcaption></figcaption></figure>';
document.body.appendChild(box);
img = $("img", box); cap = $("figcaption", box); closeBtn = $(".lightbox__close", box);
box.addEventListener("click", (e) => { if (e.target === box || e.target === closeBtn) close(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("is-open")) close(); });
};
const open = (t) => {
if (!box) build();
last = t;
img.src = t.dataset.lightbox;
img.alt = $("img", t)?.alt || "";
cap.textContent = t.dataset.caption || "";
document.documentElement.style.overflow = "hidden";
box.classList.add("is-open"); // la entrada suave la da @starting-style en el CSS
closeBtn.focus();
};
triggers.forEach((t) => t.addEventListener("click", () => open(t)));
})();
(function fab() {
const fab = $("#fab");
if (!fab) return;
const btn = $(".fab__btn", fab), tip = $(".fab__tip", fab);
let chatOpen = false, inContact = false, kodi = 0, pending = null; // kodi: 0 sin cargar · 1 cargando · 2 listo
const loadKodi = (then) => {
if (then) pending = then;
if (kodi === 2) { if (pending) { pending(); pending = null; } return; }
if (kodi === 1) return;
kodi = 1;
const s = document.createElement("script");
s.src = "js/chatbot.js";
s.onload = () => { kodi = 2; if (pending) { pending(); pending = null; } };
s.onerror = () => { kodi = 0; s.remove(); };
document.body.appendChild(s);
};
const setMenu = (open) => {
fab.classList.toggle("is-open", open);
btn.setAttribute("aria-expanded", String(open));
if (open) { tip.classList.remove("is-show"); loadKodi(); }
};
const sync = () => {
fab.classList.toggle("is-chat", chatOpen);
fab.classList.toggle("is-hidden", inContact && !chatOpen);
btn.setAttribute("aria-label", chatOpen ? "Cerrar asistente" : "Contactar a KODARA Labs");
};
btn.addEventListener("click", () => {
if (chatOpen && window.Kodi) { window.Kodi.close(); return; }
setMenu(!fab.classList.contains("is-open"));
});
$("[data-kodi]", fab).addEventListener("click", () => {
setMenu(false);
loadKodi(() => window.Kodi && window.Kodi.open());
});
$$("a", fab).forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("click", (e) => { if (fab.classList.contains("is-open") && !fab.contains(e.target)) setMenu(false); });
document.addEventListener("keydown", (e) => {
if (e.key === "Escape" && fab.classList.contains("is-open")) { setMenu(false); btn.focus(); }
});
document.addEventListener("kodi", (e) => { chatOpen = !!e.detail; sync(); });
const contact = $("#contacto");
if (contact) new IntersectionObserver(([e]) => {
inContact = e.isIntersecting;
if (inContact) setMenu(false);
sync();
}, { threshold: 0.2 }).observe(contact);
const plans = $("#planes");
if (plans && matchMedia("(hover: hover) and (min-width: 901px)").matches) {
new IntersectionObserver(([e], o) => {
if (!e.isIntersecting) return;
o.disconnect();
if (fab.classList.contains("is-open") || chatOpen) return;
tip.classList.add("is-show");
setTimeout(() => tip.classList.remove("is-show"), 6000);
}, { threshold: 0.3 }).observe(plans);
}
})();
