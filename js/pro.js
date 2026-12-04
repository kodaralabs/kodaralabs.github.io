/* =========================================================
   KODARA Labs · Demos, videos, visor y botón flotante
   Usa CONFIG, $, $$, waLink, newTab y reduceMotion de js/main.js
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

/* ---------- Pantallas: escala real y carga diferida ---------- */
// Cada página se dibuja a su tamaño real (data-w × data-h) y se reduce para caber en el
// dispositivo. El ancho llega en los datos de ResizeObserver: no se lee el diseño.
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
// Proyectos reales y video: se cargan solo cuando están por verse
(function lazyFrames() {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const frame = $("iframe", e.target);
    if (!frame.getAttribute("src")) frame.src = frame.dataset.src;
    io.unobserve(e.target);
  }), { rootMargin: "300px 0px" });
  $$("iframe[data-src]").forEach((frame) => io.observe(frame.closest(".screen")));
})();

/* ---------- Demos en computadora y celular ---------- */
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
  // matchMedia no obliga a recalcular el diseño (innerWidth sí)
  const small = matchMedia("(max-width: 599px)").matches;
  $$("[data-showcase]").forEach((root) => {
    const stage = $(".stage", root);
    const laptop = $(".laptop .screen", stage), phone = $(".mphone .screen", stage);
    const tabs = $$("[data-demo]", root), views = $$(".views button", root);
    const fields = (name) => $$(`[data-f="${name}"]`, root);
    let current = root.dataset.showcase, view = "both", near = false;

    // Solo se cargan las pantallas que se ven (en celular, solo la del teléfono)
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

/* ---------- Videos de ejemplo ---------- */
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

/* ---------- Anillos de calidad (PageSpeed) ---------- */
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

/* ---------- Visor de imágenes (se crea al primer uso) ---------- */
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

/* ---------- Botón flotante: WhatsApp + asistente ---------- */
(function fab() {
  const fab = $("#fab");
  if (!fab) return;
  const btn = $(".fab__btn", fab), tip = $(".fab__tip", fab);
  let chatOpen = false, inContact = false, kodi = 0, pending = null; // kodi: 0 sin cargar · 1 cargando · 2 listo

  // El asistente (js/chatbot.js) se descarga solo cuando alguien abre este menú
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

  // En la sección de contacto se oculta: ahí ya están WhatsApp y el formulario
  const contact = $("#contacto");
  if (contact) new IntersectionObserver(([e]) => {
    inContact = e.isIntersecting;
    if (inContact) setMenu(false);
    sync();
  }, { threshold: 0.2 }).observe(contact);

  // Sugerencia discreta, una sola vez y solo en escritorio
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
