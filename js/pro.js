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
  // matchMedia no obliga al navegador a recalcular el diseño (innerWidth sí)
  if (matchMedia("(max-width: 599px)").matches) setView("mobile");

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
    // Dos copias desde el inicio (sin medir nada): cubren casi cualquier pantalla y
    // evitan agregar elementos mientras la página se dibuja
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 2; i++) originals.forEach((n) => { const c = n.cloneNode(true); c.setAttribute("aria-hidden", "true"); frag.appendChild(c); });
    track.appendChild(frag);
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
