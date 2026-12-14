/* =========================================================
   KODARA Labs · "Kodi", asistente guiado
   - Sin servidor ni API: funciona directo en GitHub Pages.
   - Entiende palabras clave, hace preguntas y arma la
     solicitud del cliente para enviarla por WhatsApp.
   - Seguimiento: cada solicitud lleva folio (KDR-…), la forma y
     el horario preferidos para la reunión y desde qué parte del
     sitio llegó. El resumen se guarda SOLO en el navegador del
     visitante, para que pueda retomarlo si regresa.
   Usa waLink, folio y reduceMotion definidos en main.js
   ========================================================= */
(function kodi() {
  /* ---------- Estructura (se abre con los botones [data-kodi]: ver js/pro.js) ---------- */
  const root = document.createElement("div");
  root.className = "kodi";
  root.innerHTML = `
    <section class="kodi__panel" id="kodiPanel" role="dialog" aria-label="Asistente de KODARA Labs" aria-modal="false">
      <header class="kodi__head">
        <div class="kodi__avatar"><svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true"><use href="#kdr-logo"/></svg><i></i></div>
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
  const log = $k(".kodi__log"), chipsBox = $k(".kodi__chips"), form = $k(".kodi__form"), input = $k(".kodi__input");

  /* ---------- Estado de la conversación ---------- */
  let lead = {};          // datos que vamos juntando: servicio, detalles, nombre, reunión…
  let awaiting = null;    // qué respuesta escrita esperamos (ej. "nombre")
  let started = false, busy = false;
  let sent = false;       // ¿ya abrió WhatsApp con esta solicitud?
  let origin = "Sitio web", opener = null; // desde dónde se abrió el asistente

  /* ---------- Resumen guardado en este navegador (60 días) ---------- */
  const STORE = "kodara-kodi", MAX_AGE = 60 * 864e5;
  const loadSaved = () => {
    try {
      const d = JSON.parse(localStorage.getItem(STORE));
      return d && d.lead && d.lead.folio && Date.now() - d.at < MAX_AGE ? d : null;
    } catch (e) { return null; }
  };
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ lead, sent, at: Date.now() })); } catch (e) { /* modo privado */ } };
  const forget = () => { try { localStorage.removeItem(STORE); } catch (e) { /* modo privado */ } };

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
      if (o.href) { el.href = o.href; if (o.external) { el.target = "_blank"; el.rel = "noopener"; } el.addEventListener("click", () => { if (o.onClick) o.onClick(); if (o.close) close(); }); }
      else { el.type = "button"; el.addEventListener("click", () => { addMsg(esc(o.text || o.label.replace(/<[^>]+>/g, "")), "user"); o.go(); }); }
      chipsBox.appendChild(el);
    });
    scrollDown(); // las opciones achican el chat: que el último mensaje siga a la vista
  }

  /* ---------- Flujos ---------- */
  const MENU = () => [
    { label: "💻 Página web", go: () => flow.web() },
    { label: "💌 Invitación", go: () => flow.invitacion() },
    { label: "🏢 Para mi empresa", go: () => flow.empresa() },
    { label: "🎬 Video animado", go: () => flow.video() },
    { label: "💰 Precios", go: () => flow.precios() },
    { label: "👀 Ver ejemplos", go: () => flow.ejemplos() },
    { label: "💬 Hablar con alguien", go: () => flow.asesor() },
  ];

  const pick = (key, value, next) => ({ label: value, go: () => { lead[key] = value.replace(/^\S+\s/, (m) => (/\p{Extended_Pictographic}/u.test(m) ? "" : m)); next(); } });

  // Renglones del resumen (los mismos van en el mensaje de WhatsApp)
  const rows = () => [
    ["Servicio", lead.servicio], ["Negocio", lead.negocio], ["Quiere", lead.tipo], ["Controlar", lead.detalle],
    ["Usuarios", lead.usuarios], ["Evento", lead.evento], ["Fecha", lead.fecha], ["Uso", lead.uso],
    ["Logo", lead.logo], ["Idea", lead.detalleLibre], ["Para cuándo", lead.cuando],
    ["Reunión", lead.reunion], ["Horario", lead.horario],
  ].filter(([, v]) => v);
  const waText = () => `¡Hola KODARA Labs! 👋 Soy ${lead.nombre}.\nFolio: *${lead.folio}*\n\n` +
    rows().map(([k, v]) => `*${k}:* ${v}`).join("\n") + `\n\n(Enviado desde el asistente del sitio web · ${lead.origen})`;
  // Botón verde de WhatsApp; al usarlo se recuerda que la solicitud ya se envió
  const waChip = (label, text, track = true) => ({
    label: `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="${WA_PATH}"/></svg> ${label}`,
    href: waLink(text), external: true, wa: true,
    onClick: () => { if (track) { sent = true; save(); } },
  });
  const nueva = { label: "✨ Nueva solicitud", go: () => { forget(); flow.inicio(); } };

  const flow = {
    inicio() {
      lead = {}; sent = false;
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
            pick("tipo", "📲 Menú digital y pedidos por WhatsApp", flow.tiempo),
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
        pick("detalle", "🧮 Facturación (SAT · CFDI)", flow.usuarios),
        pick("detalle", "✨ Otra cosa", flow.usuarios),
      ]);
    },
    empresa() {
      lead.servicio = "Proyecto para empresa";
      say(["Trabajamos con empresas que necesitan orden y crecer con tecnología 🏢.", "¿Qué necesita tu empresa?"], [
        pick("detalle", "📊 Sistema web o ERP", flow.usuarios),
        pick("detalle", "🧮 Facturación SAT · CFDI", flow.usuarios),
        pick("detalle", "☁️ Nube AWS y seguridad", flow.tiempo),
        pick("detalle", "🔷 Desarrollo en NetSuite", flow.tiempo),
        pick("detalle", "🔗 Integraciones o automatización", flow.tiempo),
        { label: "✨ Otra cosa", go: () => { awaiting = "detalleLibre"; say(["Cuéntame en una frase qué te gustaría resolver."], [], "Ej. Conectar mi tienda con mi ERP…"); } },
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
    // Seguimiento: cómo y cuándo prefiere la reunión sin costo
    reunion() {
      say([`Mucho gusto, <b>${esc(lead.nombre)}</b> 🙌`,
           "Antes de cotizar nos reunimos contigo <b>sin costo</b> para escuchar tu idea. ¿Cómo prefieres?"],
        ["📹 Videollamada", "📞 Llamada", "💬 Por WhatsApp"].map((v) => pick("reunion", v, flow.horario)));
    },
    horario() {
      say(["¿En qué horario te queda mejor?"],
        ["🌅 Por la mañana", "🌇 Por la tarde", "🤝 Me adapto"].map((v) => pick("horario", v, flow.resumen)));
    },
    resumen() {
      lead.folio = lead.folio || folio();
      lead.origen = lead.origen || origin;
      save();
      const f = esc(lead.folio);
      const html = `<div class="kodi__card"><b>Solicitud ${f}</b>${rows().map(([k, v]) => `<div><span>${k}</span><em>${esc(v)}</em></div>`).join("")}<p class="kodi__saved">Se guarda solo en este dispositivo para que puedas retomarla.</p></div>`;
      say([`Gracias, <b>${esc(lead.nombre)}</b>. Este es tu resumen:`, html,
           `Envíalo por WhatsApp: te respondemos en menos de 24 h para agendar tu <b>reunión sin costo</b>. Tu folio es <b>${f}</b>. 🚀`], [
        waChip("Enviar por WhatsApp", waText()),
        { label: "↺ Empezar de nuevo", go: flow.inicio },
      ]);
    },
    // Visitante que regresa con una solicitud guardada en su navegador
    regreso(saved) {
      lead = saved.lead; sent = !!saved.sent;
      const f = esc(lead.folio), que = lead.servicio ? ` (${esc(lead.servicio)})` : "";
      const hola = `¡Hola de nuevo, <b>${esc(lead.nombre)}</b>! 👋`;
      if (sent) {
        say([hola, `Tu solicitud <b>${f}</b>${que} sigue guardada aquí. Si aún no agendamos tu reunión, escríbenos con tu folio y le damos seguimiento.`], [
          waChip("Dar seguimiento", `¡Hola KODARA Labs! 👋 Soy ${lead.nombre}. Doy seguimiento a mi solicitud con folio *${lead.folio}*${lead.servicio ? ` (${lead.servicio})` : ""}.`),
          { label: "📋 Ver mi resumen", go: flow.resumen },
          nueva,
        ]);
      } else {
        say([hola, `Tu solicitud <b>${f}</b>${que} quedó lista, pero aún no la envías. ¿La mandamos por WhatsApp?`], [
          waChip("Enviar por WhatsApp", waText()),
          { label: "📋 Ver mi resumen", go: flow.resumen },
          nueva,
        ]);
      }
    },
    seguimiento() {
      const saved = loadSaved();
      if (saved) return flow.regreso(saved);
      say(["No encuentro una solicitud guardada en este dispositivo 🤔.",
           "Si ya nos escribiste, mándanos tu folio por WhatsApp y te decimos en qué va."], [
        waChip("Escribir por WhatsApp", "¡Hola KODARA Labs! 👋 Quiero dar seguimiento a mi solicitud. Mi folio es: ", false),
        nueva,
      ]);
    },
    precios() {
      say(["Cada proyecto se cotiza a la medida, así pagas solo por lo que necesitas 💡.",
           "Primero nos reunimos contigo <b>sin costo</b> para escuchar tu idea y con base en eso te damos el precio. ¿Qué te gustaría cotizar?"], MENU().slice(0, 5));
    },
    tiempos() {
      say(["⏱️ Una invitación o landing page puede estar lista en pocos días.",
           "Sitios completos y sistemas dependen del alcance; siempre te damos un calendario claro desde el inicio.",
           "¿Qué proyecto tienes en mente?"], MENU().slice(0, 5));
    },
    ejemplos() {
      say(["¡Claro! Aquí puedes ver nuestro trabajo 👇"], [
        { label: "🏪 Páginas y tiendas", href: "#negocios", close: true },
        { label: "💌 Invitaciones", href: "#invitaciones", close: true },
        { label: "🏢 Sistemas para empresas", href: "#empresas", close: true },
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
    [/(seguimiento|folio|mi solicitud|\bkdr-)/, () => flow.seguimiento()],
    [/(invitaci|boda|\bxv\b|quince|bautiz|cumple|evento|fiesta)/, () => flow.invitacion()],
    [/(video|reel|tiktok|anuncio|animaci|\bclip)/, () => flow.video()],
    [/(sistema|inventario|punto de venta|\bpos\b|\bcrm\b|agenda|citas|administra|factur|cfdi|\bsat\b)/, () => flow.sistema()],
    [/(software|\bapps?\b|aplicaci|automatiz|\bapi\b|integra|\baws\b|amazon|\bnube\b|cloud|\bs3\b|netsuite|suitescript|\berp\b|servidor|hosting)/, () => flow.software()],
    [/(pagina|\bweb\b|sitio|landing|tienda|ecommerce|e-commerce|google|stripe|paypal|mercado ?pago|cobrar|pagos? en linea)/, () => flow.web()],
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
      lead.nombre = text.replace(/^(me llamo|soy|mi nombre es)\s+/i, "").split(/\s+/).slice(0, 4).join(" ");
      return flow.reunion();
    }
    if (awaiting === "detalleLibre") { awaiting = null; lead.detalleLibre = text; return flow.tiempo(); }
    const n = norm(text);
    const hit = INTENTS.find(([re]) => re.test(n));
    hit ? hit[1]() : flow.noEntendi(text);
  }

  /* ---------- Abrir / cerrar ---------- */
  // Avisa al botón flotante (js/pro.js) para que muestre el ícono correcto
  const notify = (isOpen) => document.dispatchEvent(new CustomEvent("kodi", { detail: isOpen }));
  // opts.from: sección desde donde se abrió · opts.opener: botón al que regresa el foco
  function open(opts = {}) {
    if (opts.from) origin = opts.from;
    opener = opts.opener || null;
    root.classList.add("is-open");
    if (!started) {
      started = true;
      const saved = loadSaved();
      saved ? flow.regreso(saved) : flow.inicio();
    }
    notify(true);
    setTimeout(() => input.focus({ preventScroll: true }), 300);
  }
  function close() {
    root.classList.remove("is-open");
    notify(false);
    const back = opener && opener.isConnected && opener.getClientRects().length ? opener : document.querySelector(".fab__kodi");
    if (back) back.focus({ preventScroll: true });
  }

  $k(".kodi__close").addEventListener("click", close);
  $k(".kodi__restart").addEventListener("click", () => { if (busy) return; log.innerHTML = ""; awaiting = null; flow.inicio(); });
  form.addEventListener("submit", (e) => { e.preventDefault(); handleText(input.value); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("is-open")) close(); });

  const WA_PATH = "M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7a10.7 10.7 0 0 1-5.5-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-1-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.7 14.7 0 0 0 5.7 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.2-.3-.3-.6-.4Z";
  window.Kodi = { open, close };
})();
