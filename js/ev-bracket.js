/* 3-exposure EV bracket: Dark -2 EV, Middle 0 EV, Bright +2 EV.
   The sample frames and the merge are made on canvas in this browser. Nothing is uploaded. */
(function () {
  const AH = window.AH;
  const SAMPLE_SRC = "media/m07-000.jpg"; // a bundled exterior that already loads with the Home hero
  const FRAME_SIDE = 1100; // sample frame working size
  const MERGE_SIDE = 1200; // merge working size, fast enough to finish well under a second
  const ORDER = ["dark", "mid", "bright"];

  function loadImg(src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(new Error("That photo could not be opened."));
      img.src = src;
    });
  }
  const fitSize = (w, h, side) => { const k = Math.min(1, side / Math.max(w, h)); return { w: Math.round(w * k), h: Math.round(h * k) }; };
  const toUrl = (c, q) => new Promise((res, rej) => c.toBlob((b) => (b ? res(URL.createObjectURL(b)) : rej(new Error("no picture"))), "image/jpeg", q || 0.9));

  // Tone curves that read like an underexposed frame (highlights held) and an overexposed
  // frame (shadows lifted) of the same view.
  const CURVES = {
    dark: (v) => 255 * Math.pow(v / 255, 1.85) * 0.86,
    bright: (v) => Math.min(255, 255 * Math.pow(v / 255, 0.5) * 1.24),
  };

  function frameFrom(img, w, h, map) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    if (map) {
      const px = g.getImageData(0, 0, w, h), d = px.data, lut = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) lut[v] = map(v);
      for (let i = 0; i < d.length; i += 4) { d[i] = lut[d[i]]; d[i + 1] = lut[d[i + 1]]; d[i + 2] = lut[d[i + 2]]; }
      g.putImageData(px, 0, 0);
    }
    return toUrl(c, 0.9);
  }

  AH.EV = { SAMPLE_SRC, ORDER, MERGE_SIDE };

  // One bundled photo becomes three exposure-toned frames: Dark -2 EV, Middle 0 EV, Bright +2 EV.
  AH.EV.sampleFrames = async function () {
    const img = await loadImg(SAMPLE_SRC);
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight, FRAME_SIDE);
    const [dark, mid, bright] = await Promise.all([frameFrom(img, w, h, CURVES.dark), frameFrom(img, w, h, null), frameFrom(img, w, h, CURVES.bright)]);
    return {
      dark: { url: dark, name: "Sample dark frame, demo sample" },
      mid: { url: mid, name: "Sample middle frame, demo sample" },
      bright: { url: bright, name: "Sample bright frame, demo sample" },
    };
  };

  // Exposure fusion: weight each frame by how well exposed that pixel is (a Gaussian around mid gray),
  // so deep shadows lean on the Bright frame and blown highlights lean on the Dark frame.
  AH.EV.merge = async function (darkUrl, midUrl, brightUrl, side) {
    const t0 = performance.now();
    const imgs = await Promise.all([loadImg(darkUrl), loadImg(midUrl), loadImg(brightUrl)]);
    const { w, h } = fitSize(imgs[1].naturalWidth, imgs[1].naturalHeight, side || MERGE_SIDE);
    const pixels = (img) => {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0, w, h);
      return g.getImageData(0, 0, w, h).data;
    };
    const dd = pixels(imgs[0]), md = pixels(imgs[1]), bd = pixels(imgs[2]);
    const out = new Uint8ClampedArray(w * h * 4);
    const wt = new Float32Array(256), SIGMA = 0.21;
    for (let v = 0; v < 256; v++) { const L = v / 255; wt[v] = Math.exp(-((L - 0.5) * (L - 0.5)) / (2 * SIGMA * SIGMA)); }
    const GAIN_MID = 1.12;
    for (let i = 0; i < dd.length; i += 4) {
      const ld = (dd[i] * 54 + dd[i + 1] * 183 + dd[i + 2] * 19) >> 8;
      const lm = (md[i] * 54 + md[i + 1] * 183 + md[i + 2] * 19) >> 8;
      const lb = (bd[i] * 54 + bd[i + 1] * 183 + bd[i + 2] * 19) >> 8;
      let wd = wt[ld], wm = wt[lm] * GAIN_MID, wb = wt[lb];
      const sum = wd + wm + wb || 1;
      wd /= sum; wm /= sum; wb /= sum;
      out[i] = dd[i] * wd + md[i] * wm + bd[i] * wb;
      out[i + 1] = dd[i + 1] * wd + md[i + 1] * wm + bd[i + 1] * wb;
      out[i + 2] = dd[i + 2] * wd + md[i + 2] * wm + bd[i + 2] * wb;
      out[i + 3] = 255;
    }
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").putImageData(new ImageData(out, w, h), 0, 0);
    const url = await toUrl(c, 0.9);
    return { url, w, h, ms: Math.round(performance.now() - t0) };
  };
})();
