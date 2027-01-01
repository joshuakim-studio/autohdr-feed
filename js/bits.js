/* Bits to photo: zeros and ones sweep across a frame and settle into the picture.
   The brief describes the brand as code turning into a house, so this is the one motion idea on the site.
   Used by the home try-out, every Generate, the publish moment and Design Notes.
   It only draws and never reads pixels, so it also works when the page is opened from disk. */
(function () {
  const AH = window.AH;
  const INK = "#0f1113", MINT = "rgba(48, 212, 241, 0.24)";
  const WAVE = 620, FADE = 260, LEAD = 200; // ms: front crossing the frame, one cell resolving, bits of the new picture ahead of it

  AH.still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const load = (src) => new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error("This picture could not be loaded"));
    i.src = src;
  });
  const layer = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function cover(g, img, w, h) {
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    g.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
  }

  /* const fx = AH.bits(frame, { from })   the picture breaks into bits and keeps flickering
     fx.attach(newFrame)                   carry on over a re-rendered frame
     await fx.settle(to)                   the bits resolve into the new picture, then the canvas leaves */
  AH.bits = function (host, o) {
    if (host._bits) host._bits.stop();
    const noop = { attach() {}, stop() {}, ready: Promise.resolve(), settle: () => Promise.resolve() };
    const cw = host.clientWidth, ch = host.clientHeight;
    if (AH.still() || !cw || !ch) return noop;

    const dpr = Math.min(1.5, window.devicePixelRatio || 1), W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    const size = Math.max(9, Math.min(15, cw / 46)) * dpr, cols = Math.ceil(W / size), rows = Math.ceil(H / size), n = cols * rows;
    const cv = layer(W, H), g = cv.getContext("2d");
    cv.className = "bits";
    cv.setAttribute("aria-hidden", "true");
    host.appendChild(cv);

    // each cell's turn: left to right, rising from the ground, slightly ragged
    const turn = new Float32Array(n), flip = new Float32Array(n), side = new Uint8Array(n), done = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      turn[i] = (0.62 * ((i % cols) / cols) + 0.26 * (1 - Math.floor(i / cols) / rows) + 0.12 * Math.random()) * WAVE;
      side[i] = Math.random() < 0.5 ? 0 : 1;
    }
    const masks = [0, 1].map(() => {
      const c = layer(W, H), m = c.getContext("2d");
      m.font = "600 " + Math.round(size * 1.06) + "px Geist, sans-serif";
      m.textAlign = "center"; m.textBaseline = "middle"; m.fillStyle = "#fff";
      for (let i = 0; i < n; i++) m.fillText(Math.random() < 0.5 ? "0" : "1", (i % cols + 0.5) * size, (Math.floor(i / cols) + 0.54) * size);
      return c;
    });
    // the picture seen through the digits, lifted and tinted so it reads on black
    const throughBits = (pic) => masks.map((mask) => {
      const t = layer(W, H), a = t.getContext("2d");
      if (pic) { a.drawImage(pic, 0, 0); a.globalCompositeOperation = "lighter"; a.globalAlpha = 0.4; a.drawImage(pic, 0, 0); a.globalAlpha = 1; }
      a.globalCompositeOperation = "source-over"; a.fillStyle = MINT; a.fillRect(0, 0, W, H);
      a.globalCompositeOperation = "destination-in"; a.drawImage(mask, 0, 0);
      const out = layer(W, H), b = out.getContext("2d");
      b.fillStyle = INK; b.fillRect(0, 0, W, H);
      if (pic) { b.globalAlpha = 0.3; b.drawImage(pic, 0, 0); b.globalAlpha = 1; } // keep the picture readable behind its bits
      b.drawImage(t, 0, 0);
      return out;
    });

    let raf = 0, alive = true, t0 = 0, t1 = 0, bitsA = null, bitsB = null, target = null, finish = null;
    const stop = () => {
      alive = false;
      cancelAnimationFrame(raf);
      cv.remove();
      if (host._bits === api) host._bits = null;
      if (finish) finish();
    };
    function frame(t) {
      if (!alive) return;
      if (!cv.isConnected) return stop();
      let left = 0;
      for (let i = 0; i < n; i++) {
        if (done[i]) continue;
        left++;
        if (t - t0 < turn[i]) continue;
        const out = target ? t - t1 - turn[i] : -1e9;
        const x = Math.floor((i % cols) * size), y = Math.floor(Math.floor(i / cols) * size), s = Math.ceil(size) + 1;
        if (out < 0 && t < flip[i]) continue; // nothing new to show in this cell yet
        if (t >= flip[i]) { side[i] ^= 1; flip[i] = t + 70 + Math.random() * 190; }
        const src = (out > -LEAD ? bitsB : bitsA)[side[i]];
        g.globalAlpha = 1;
        g.drawImage(src, x, y, s, s, x, y, s, s);
        if (out > 0) {
          const k = Math.min(1, out / FADE);
          g.globalAlpha = k * k * (3 - 2 * k);
          g.drawImage(target, x, y, s, s, x, y, s, s);
          if (k === 1) done[i] = 1;
        }
      }
      if (!left) { cv.classList.add("bye"); setTimeout(stop, 240); return; }
      raf = requestAnimationFrame(frame);
    }
    const picture = async (src) => { const c = layer(W, H); cover(c.getContext("2d"), await load(src), W, H); return c; };
    const ready = (async () => {
      const pic = o && o.from ? await picture(o.from).catch(() => null) : null;
      bitsA = bitsB = throughBits(pic);
      if (!alive) return;
      if (pic) g.drawImage(pic, 0, 0); else { g.fillStyle = INK; g.fillRect(0, 0, W, H); }
      t0 = performance.now();
      raf = requestAnimationFrame(frame);
    })();
    const api = {
      stop, ready, // ready: the canvas now covers the frame, so what is under it can change
      attach(next) { if (alive && next) { host._bits = null; host = next; host._bits = api; host.appendChild(cv); } },
      async settle(to) {
        try {
          await ready;
          const pic = await picture(to);
          bitsB = throughBits(pic);
          if (!alive) return;
          t1 = Math.max(performance.now(), t0 + LEAD);
          target = pic;
          await new Promise((ok) => { finish = ok; });
        } catch (e) { stop(); }
      },
    };
    host._bits = api;
    return api;
  };
})();
