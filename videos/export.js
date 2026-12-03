/* =========================================================
   KODARA Labs · Exportación MP4 de alta calidad
   Renderiza cada cuadro exacto (no depende de reproducir en
   tiempo real), lo codifica con WebCodecs (H.264) y arma el
   MP4 con mp4-muxer (vendor/mp4-muxer.js, licencia MIT).
   API: KodaraExport.supported() → Promise<{ok, codec}>
        KodaraExport.renderToBlob({ spot, format, fps, onProgress, signal }) → Promise<Blob>
   ========================================================= */
(function (root) {
  'use strict';

  // Perfiles H.264 que soportan 1080×1920 a 30 fps (nivel 4.0 o superior)
  var AVC = ['avc1.640028', 'avc1.4d0028', 'avc1.640032', 'avc1.4d0032'];

  function bitrateFor(format) { return format === 'square' ? 9000000 : 14000000; }
  function dims(format) { return format === 'square' ? { w: 1080, h: 1080 } : { w: 1080, h: 1920 }; }

  var _support = null;
  function supported() {
    if (_support) return _support;
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || !root.Mp4Muxer) {
      return (_support = Promise.resolve({ ok: false, codec: null }));
    }
    var d = dims('vertical');
    _support = (async function () {
      for (var i = 0; i < AVC.length; i++) {
        try {
          var r = await VideoEncoder.isConfigSupported({ codec: AVC[i], width: d.w, height: d.h, bitrate: bitrateFor('vertical'), framerate: 30, avc: { format: 'avc' } });
          if (r && r.supported) return { ok: true, codec: AVC[i] };
        } catch (e) { /* prueba el siguiente */ }
      }
      return { ok: false, codec: null };
    })();
    return _support;
  }

  function nextTick() { return new Promise(function (r) { setTimeout(r, 0); }); }

  async function renderToBlob(opts) {
    opts = opts || {};
    var KM = root.KodaraMotion;
    if (!KM) throw new Error('Motor de animación no cargado');
    var sup = await supported();
    if (!sup.ok) throw new Error('Este navegador no puede codificar H.264 (usa Chrome o Edge en computadora).');

    var spotId = KM.spots[opts.spot] ? opts.spot : 'marca';
    var format = opts.format === 'square' ? 'square' : 'vertical';
    var fps = opts.fps || 30;
    var d = dims(format);
    var onProgress = opts.onProgress || function () {};

    // Lienzo propio a resolución completa (no toca la vista previa)
    var canvas = document.createElement('canvas');
    canvas.width = d.w; canvas.height = d.h;
    var ctrl = await new Promise(function (resolve) {
      var c = KM.mount(canvas, spotId, { format: format, scale: 1, autoplay: false, loop: false, onReady: function (api) { resolve(api); } });
      void c;
    });

    var duration = ctrl.duration;
    var total = Math.round(duration * fps);
    var frameUs = 1e6 / fps;

    var muxer = new root.Mp4Muxer.Muxer({
      target: new root.Mp4Muxer.ArrayBufferTarget(),
      video: { codec: 'avc', width: d.w, height: d.h, frameRate: fps },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    var encError = null;
    var encoder = new VideoEncoder({
      output: function (chunk, meta) { muxer.addVideoChunk(chunk, meta); },
      error: function (e) { encError = e; },
    });
    encoder.configure({
      codec: sup.codec, width: d.w, height: d.h,
      bitrate: bitrateFor(format), framerate: fps,
      latencyMode: 'quality', avc: { format: 'avc' },
    });

    try {
      for (var i = 0; i < total; i++) {
        if (encError) throw encError;
        if (opts.signal && opts.signal.aborted) throw new Error('Cancelado');
        ctrl.render(Math.min(i / fps, duration - 1e-3));
        var frame = new VideoFrame(canvas, { timestamp: Math.round(i * frameUs), duration: Math.round(frameUs) });
        encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
        frame.close();
        // Contrapresión: no saturar al codificador
        while (encoder.encodeQueueSize > 6) await new Promise(function (r) { setTimeout(r, 4); });
        if (i % 6 === 0) { onProgress(i / total); await nextTick(); }
      }
      await encoder.flush();
      if (encError) throw encError;
      muxer.finalize();
    } finally {
      try { encoder.close(); } catch (e) { /* ya cerrado */ }
      ctrl.destroy();
    }
    onProgress(1);
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  root.KodaraExport = { supported: supported, renderToBlob: renderToBlob };
})(typeof window !== 'undefined' ? window : this);
