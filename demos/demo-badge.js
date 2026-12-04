/* KODARA Labs · Demo badge (autocontenido) */
(function () {
  'use strict';
  if (document.querySelector('.kdr-badge')) return;

  // <script src="demo-badge.js" data-real> marca un proyecto real (no una demo)
  var real = !!(document.currentScript && document.currentScript.hasAttribute('data-real'));
  var kind = real ? 'Proyecto real' : 'Demo';

  var inFrame = false;
  try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }

  var title = (document.title || 'este sitio').split('|')[0].trim();
  var msg = real
    ? '¡Hola KODARA Labs! Vi su proyecto «' + title + '» y quiero algo así.'
    : '¡Hola KODARA Labs! Vi la demo de ' + title + ' y quiero algo así.';
  var href = 'https://wa.me/525653491725?text=' + encodeURIComponent(msg);

  var css = '' +
    '.kdr-badge{position:fixed;left:16px;bottom:16px;z-index:2147483000;display:flex;align-items:center;gap:10px;' +
    'padding:7px 8px 7px 7px;border-radius:999px;background:rgba(14,14,22,.72);color:#fff;' +
    '-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);' +
    'border:1px solid rgba(255,255,255,.12);box-shadow:0 10px 30px -10px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.08);' +
    'font:500 12.5px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.01em;' +
    'transform:translateY(0);opacity:1;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .45s;max-width:calc(100vw - 32px)}' +
    '.kdr-badge.kdr-hide{transform:translateY(140%);opacity:0;pointer-events:none}' +
    '.kdr-badge.kdr-enter{transform:translateY(140%);opacity:0}' +
    '.kdr-badge *{box-sizing:border-box;margin:0}' +
    '.kdr-badge__logo{width:26px;height:26px;flex:none;display:block;border-radius:8px}' +
    '.kdr-badge__txt{white-space:nowrap;color:rgba(255,255,255,.78)}' +
    '.kdr-badge__txt b{color:#fff;font-weight:650}' +
    '.kdr-badge__cta{white-space:nowrap;color:#0b0b12;background:linear-gradient(135deg,#a993ff,#7ce8f7);text-decoration:none;' +
    'padding:6px 11px;border-radius:999px;font-weight:650;transition:filter .2s,transform .2s}' +
    '.kdr-badge__cta:hover{filter:brightness(1.08);transform:translateX(1px)}' +
    '.kdr-badge__cta:focus-visible,.kdr-badge__x:focus-visible{outline:2px solid #22D3EE;outline-offset:2px}' +
    '.kdr-badge__x{all:unset;cursor:pointer;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;' +
    'color:rgba(255,255,255,.6);font-size:15px;line-height:1;transition:background .2s,color .2s}' +
    '.kdr-badge__x:hover{background:rgba(255,255,255,.12);color:#fff}' +
    '.kdr-badge--sm{left:10px;bottom:10px;gap:7px;padding:5px 6px 5px 5px;font-size:11px}' +
    '.kdr-badge--sm .kdr-badge__logo{width:20px;height:20px;border-radius:6px}' +
    '.kdr-badge--sm .kdr-badge__cta{padding:4px 8px}' +
    '.kdr-badge--sm .kdr-badge__x{width:18px;height:18px;font-size:13px}' +
    '@media (max-width:480px){.kdr-badge{left:10px;bottom:10px;gap:7px;font-size:11px;padding:5px 6px 5px 5px}' +
    '.kdr-badge__logo{width:20px;height:20px;border-radius:6px}.kdr-badge__cta{padding:4px 8px}}' +
    '@media (prefers-reduced-motion:reduce){.kdr-badge,.kdr-badge__cta{transition:none}}';

  var style = document.createElement('style');
  style.setAttribute('data-kdr', 'badge');
  style.textContent = css;
  document.head.appendChild(style);

  var logo = '<svg class="kdr-badge__logo" viewBox="0 0 64 64" aria-hidden="true">' +
    '<defs><linearGradient id="kdrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7C5CFF"/><stop offset="1" stop-color="#22D3EE"/></linearGradient></defs>' +
    '<rect width="64" height="64" rx="16" fill="url(#kdrg)"/>' +
    '<g fill="none" stroke="#fff" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round">' +
    '<line x1="19.5" y1="47" x2="26.5" y2="17"/><polyline points="45,17.5 30.5,32 45,46.5"/></g></svg>';

  var el = document.createElement('div');
  el.className = 'kdr-badge kdr-enter' + (inFrame ? ' kdr-badge--sm' : '');
  el.setAttribute('role', 'complementary');
  el.setAttribute('aria-label', kind + ' por KODARA Labs');
  el.innerHTML = logo +
    '<span class="kdr-badge__txt">' + kind + ' por <b>KODARA Labs</b></span>' +
    '<a class="kdr-badge__cta" href="' + href + '" target="_blank" rel="noopener">Quiero uno así →</a>' +
    '<button class="kdr-badge__x" type="button" aria-label="Ocultar aviso de demo">×</button>';

  function mount() {
    document.body.appendChild(el);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { el.classList.remove('kdr-enter'); });
    });
    el.querySelector('.kdr-badge__x').addEventListener('click', function () {
      el.classList.add('kdr-hide');
      setTimeout(function () { el.style.display = 'none'; }, 500);
    });
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
