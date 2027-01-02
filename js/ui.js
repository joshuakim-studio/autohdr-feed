/* UI primitives: icons, toasts, bottom sheets, comparison slider, video player with timeline sync. */
(function () {
  const AH = window.AH;
  const esc = AH.esc;

  // ---------- icons ----------
  const S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    feed: '<rect x="3" y="4" width="18" height="16" rx="4.5"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a2 2 0 0 0 0 4h3M16 6h3a2 2 0 0 1 0 4h-3M12 13v4M8.5 20h7M10 17h4"/>',
    notes: '<path d="M5.5 4h10l3 3v13h-13z"/><path d="M8.5 11h7M8.5 15h5"/>',
    flame: '<path d="M12 3.2c1.4 3 4.8 4.4 4.8 8.1a4.8 4.8 0 0 1-9.6 0c0-1.7.7-3 1.9-4.1.3 1.3.9 2 1.8 2.5-.1-2.4.3-4.4 1.1-6.5z"/>',
    gem: '<path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M9.5 4 12 20 14.5 4"/>',
    star: '<path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6 6.9 19.3l1-5.7-4.1-4 5.7-.8z" fill="currentColor" stroke="none"/>',
    starO: '<path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6 6.9 19.3l1-5.7-4.1-4 5.7-.8z"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.3A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7 2.7C19 15.6 12 20 12 20z"/>',
    bookmark: '<path d="M7 4h10v16l-5-4-5 4z"/>',
    folder: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6.5 7l1 12.5h9l1-12.5M10 11v5.5M14 11v5.5"/>',
    share: '<path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="2.4"/>',
    arrowLeft: '<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>',
    arrowRight: '<path d="M5 12h14m0 0-6-6m6 6-6 6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    upload: '<path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    crown: '<path d="M4 17 3 8l5 4 4-6 4 6 5-4-1 9z"/><path d="M4 20h16"/>',
    bolt: '<path d="M13 3 5 13.5h6L10 21l8-11h-6z"/>',
    wand: '<path d="m4 20 11-11M14 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM19 12l.6 1.7 1.7.6-1.7.6L19 16.6l-.6-1.7-1.7-.6 1.7-.6z"/>',
    volume: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 17 4.5-4 3.5 3 2.5-2 4.5 4"/>',
    video: '<rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 11 6-3.5v9L15 13z"/>',
    sparkle: '<path d="M12 3.5 13.6 9 19 10.6 13.6 12.2 12 17.7 10.4 12.2 5 10.6 10.4 9zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    external: '<path d="M14 5h5v5M19 5l-8 8M18 14v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3"/>',
    refresh: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8M20 4v4h-4M20 12a8 8 0 0 1-13.7 5.6L4 16M4 20v-4h4"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.4"/>',
    up: '<path d="M12 19V5m0 0-6 6m6-6 6 6"/>',
    down: '<path d="M12 5v14m0 0 6-6m-6 6-6-6"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.2a3.2 3.2 0 0 1 0 5.6M17.5 14.5a5.5 5.5 0 0 1 3 4.5"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    layers: '<path d="m12 4 8 4.5-8 4.5-8-4.5z"/><path d="m4 13 8 4.5 8-4.5"/>',
    compare: '<path d="M12 4v16M7 8 4 12l3 4M17 8l3 4-3 4"/>',
    sort: '<path d="M7 5v14m0 0-3-3m3 3 3-3M17 19V5m0 0-3 3m3-3 3 3"/>',
    wave: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/>',
    moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  };
  AH.icon = function (name, cls) {
    return '<span class="ic ' + (cls || "") + '">' + S + (ICONS[name] || ICONS.sparkle) + "</svg></span>";
  };
  AH.hydrateIcons = function (root) {
    (root || document).querySelectorAll("[data-ic]").forEach((el) => {
      el.classList.add("ic");
      if (!el.innerHTML.trim()) el.innerHTML = S + (ICONS[el.dataset.ic] || ICONS.sparkle) + "</svg>";
    });
  };

  // ---------- toast ----------
  AH.toast = function (msg, icon) {
    const host = document.querySelector("dialog[open] .toasts") || document.getElementById("toasts");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = AH.icon(icon || "sparkle", "sm") + "<span>" + esc(msg) + "</span>";
    host.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 2400);
    while (host.children.length > 3) host.firstChild.remove();
  };

  // ---------- visitor files ----------
  const UNREADABLE = "This browser cannot open that file. Add a JPG, PNG or MP4.";
  const RAW_MSG = "This browser cannot open RAW files. Add a JPG, PNG or WebP.", isRaw = (f) => /\.(cr2|cr3|crw|nef|nrw|arw|dng|raf|rw2|orf|pef|srw|3fr|iiq|raw)$/i.test(f.name || "");
  // Some systems give a file no type, so its name decides then.
  const EXT = { image: /\.(jpe?g|png|webp|gif|avif|hei[cf]|tiff?|bmp)$/i, video: /\.(mp4|m4v|mov|webm|mkv|avi)$/i, audio: /\.(mp3|m4a|wav|aac)$/i };
  AH.fileKind = (f) => (f.type ? f.type.split("/")[0] : isRaw(f) ? "image" : Object.keys(EXT).find((k) => EXT[k].test(f.name)) || "");
  const loadImg = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(UNREADABLE));
    img.src = src;
  });
  const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const toUrl = (c) => new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(URL.createObjectURL(b)) : reject(new Error(UNREADABLE))), "image/jpeg", 0.88));

  // Photo: scaled to 1600px so 50 camera files stay light in memory and storage.
  AH.readPhoto = async function (file) {
    const raw = URL.createObjectURL(file);
    try {
      const img = await loadImg(raw);
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = canvasOf(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return { kind: "photo", url: await toUrl(c), name: file.name };
    } catch (e) { throw isRaw(file) ? new Error(RAW_MSG) : e; } finally { URL.revokeObjectURL(raw); }
  };
  // Video: kept as is, plus its real length and a frame to use as the poster.
  AH.readVideo = function (file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), v = document.createElement("video");
      const out = { kind: "video", url, name: file.name, dur: 0, poster: "" };
      let timer = null;
      const done = () => { clearTimeout(timer); v.removeAttribute("src"); v.load(); resolve(out); };
      timer = setTimeout(done, 5000);
      v.muted = true; v.playsInline = true; v.preload = "auto";
      v.onerror = () => { clearTimeout(timer); if (v.hasAttribute("src")) { URL.revokeObjectURL(url); reject(new Error(UNREADABLE)); } };
      v.onloadeddata = () => { out.dur = isFinite(v.duration) ? v.duration : 0; v.currentTime = Math.min(0.5, out.dur / 2); };
      v.onseeked = async () => {
        v.onseeked = null;
        const c = canvasOf(v.videoWidth, v.videoHeight);
        try { c.getContext("2d").drawImage(v, 0, 0); out.poster = await toUrl(c); } catch (e) {}
        done();
      };
      v.src = url;
    });
  };
  AH.readFile = function (file) {
    if (AH.fileKind(file) === "video") return AH.readVideo(file);
    if (AH.fileKind(file) === "audio") return Promise.resolve({ kind: "audio", url: URL.createObjectURL(file), name: file.name });
    return AH.readPhoto(file);
  };
  AH.dropZone = function (el, onFiles) {
    let depth = 0;
    const over = (on) => el.classList.toggle("over", on);
    el.addEventListener("dragenter", (e) => { e.preventDefault(); depth++; over(true); });
    el.addEventListener("dragover", (e) => e.preventDefault());
    el.addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; over(false); } });
    el.addEventListener("drop", (e) => { e.preventDefault(); depth = 0; over(false); if (e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files), e); });
  };

  // ---------- look preview ----------
  // Estimates a tool's color on the visitor's photo by matching the tone curves between the tool's
  // own before and after. It carries color and light only, so the UI always labels it a preview.
  const curves = (img) => {
    const c = canvasOf(160, 120), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, 160, 120);
    const d = g.getImageData(0, 0, 160, 120).data, out = [];
    for (let ch = 0; ch < 3; ch++) {
      const h = new Float64Array(256);
      for (let i = ch; i < d.length; i += 4) h[d[i]]++;
      for (let i = 1; i < 256; i++) h[i] += h[i - 1];
      out.push(h);
    }
    return out;
  };
  const matchLut = (from, to, mix) => {
    const raw = new Float64Array(256);
    for (let v = 0, w = 0; v < 256; v++) { while (w < 255 && to[w] < from[v]) w++; raw[v] = w; }
    const lut = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) {
      let sum = 0, n = 0;
      for (let k = Math.max(0, v - 14); k <= Math.min(255, v + 14); k++) { sum += raw[k]; n++; }
      lut[v] = v + (sum / n - v) * mix;
    }
    return lut;
  };
  // The example's curve assumes the example's exposure, so a darker photo would come out darker still.
  // Brightness is pulled back between the photo and the example, and at least halfway up to a brighter one.
  const light = (h, luts) => {
    let sum = 0;
    [0.2126, 0.7152, 0.0722].forEach((k, ch) => { for (let v = 0; v < 256; v++) sum += k * (h[ch][v] - (v ? h[ch][v - 1] : 0)) * (luts ? luts[ch][v] : v); });
    return sum / h[0][255];
  };
  const settle = (luts, photo, example) => {
    const own = light(photo), goal = light(example), now = light(photo, luts);
    const low = goal > own ? (own + goal) / 2 : goal, high = Math.max(own, goal);
    if (now >= low && now <= high) return luts;
    // Ease back toward the photo itself, or open up a dark photo before the curve so its colors stay true.
    const fix = now < low && own < low
      ? (p) => luts.map((l) => l.map((v, x) => l[Math.round(255 * Math.pow(x / 255, 1 - 0.85 * p))]))
      : (p) => luts.map((l) => l.map((v, x) => (now < low ? x * p + v * (1 - p) : v * p + x * (1 - p))));
    const want = now < low ? low : high;
    let a = 0, b = 1;
    for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (light(photo, fix(m)) < want) a = m; else b = m; }
    return fix(a);
  };
  // Deep shadows stay close to neutral, so an example without dark tones cannot tint them.
  const neutral = (luts) => luts.map((l) => l.map((v, x) => {
    const mid = (luts[0][x] + luts[1][x] + luts[2][x]) / 3;
    return mid + (v - mid) * Math.min(1, 0.25 + x / 85);
  }));
  AH.previewLook = async function (photoUrl, before, after) {
    const img = await loadImg(photoUrl);
    const c = canvasOf(img.naturalWidth, img.naturalHeight), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    let luts;
    try {
      const pair = before && before !== after;
      const to = curves(await loadImg(after)), own = curves(img), from = pair ? curves(await loadImg(before)) : own;
      luts = neutral(settle([0, 1, 2].map((ch) => matchLut(from[ch], to[ch], pair ? 0.9 : 0.5)), own, to));
    } catch (e) { // opened from disk: the example's pixels cannot be read, so use a gentle contrast curve
      const s = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) s[v] = v + 14 * Math.sin((v / 255 - 0.25) * Math.PI);
      luts = [s, s, s];
    }
    const px = g.getImageData(0, 0, c.width, c.height), d = px.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = luts[0][d[i]]; d[i + 1] = luts[1][d[i + 1]]; d[i + 2] = luts[2][d[i + 2]]; }
    g.putImageData(px, 0, 0);
    return toUrl(c);
  };

  // ---------- share ----------
  AH.share = function (hash, title, copied) {
    const url = location.href.split("#")[0] + hash;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { navigator.share({ title, url }).catch(() => {}); return; }
    AH.copyText(url).then(() => AH.toast(copied || "Link copied", "check"));
  };

  // ---------- dialogs ----------
  // Native dialogs: Esc closes, Tab stays inside, and focus goes back to the button that opened them.
  AH.dialog = function (title, html, cls) {
    const d = document.createElement("dialog");
    d.className = "dlg " + (cls || "");
    d.setAttribute("aria-label", title);
    d.innerHTML = '<div class="sheet-panel"><div class="sheet-head"><h2>' + esc(title) + "</h2>" +
      '<button class="iconbtn" type="button" data-close aria-label="Close">' + AH.icon("close") + '</button></div><div class="sheet-body">' + html + '</div></div><div class="toasts" role="status"></div>';
    document.body.appendChild(d);
    const leave = () => d.close();
    // Close on a click outside only when the press began there too, so selecting text past the edge keeps the form.
    let pressed = null;
    d.addEventListener("pointerdown", (e) => { pressed = e.target; });
    d.addEventListener("click", (e) => { if ((e.target === d && pressed === d) || e.target.closest("[data-close]")) d.close(); });
    d.addEventListener("close", () => { window.removeEventListener("hashchange", leave); d.remove(); });
    window.addEventListener("hashchange", leave);
    AH.hydrateIcons(d);
    d.showModal();
    return d;
  };
  AH.openSheet = function (opts) {
    const d = AH.dialog(opts.title, (opts.searchable ? '<label class="search">' + AH.icon("search", "sm") + '<input type="search" aria-label="' + esc(opts.searchable) + '" placeholder="' + esc(opts.searchable) + '" data-search></label>' : "") + "<div data-opts></div>", "sheet-dlg");
    const list = d.querySelector("[data-opts]"), s = d.querySelector("[data-search]");
    const draw = (needle) => {
      const n = (needle || "").toLowerCase();
      list.innerHTML = opts.options.map((o, i) => (n && !(o.label + " " + (o.sub || "")).toLowerCase().includes(n) ? "" :
        '<button class="opt' + (o.active ? " active" : "") + '" type="button" data-i="' + i + '"><span>' + esc(o.label) + (o.sub ? " <small>" + esc(o.sub) + "</small>" : "") + "</span>" +
        (o.active ? AH.icon("check", "sm") : "") + "</button>")).join("") || '<div class="empty">No matches</div>';
    };
    draw("");
    if (s) { s.addEventListener("input", () => draw(s.value)); s.focus(); }
    list.addEventListener("click", (e) => {
      const b = e.target.closest(".opt");
      if (b) { d.close(); if (opts.onPick) opts.onPick(opts.options[Number(b.dataset.i)]); }
    });
    return d;
  };
  // Picture tiles for a task, a look or a tool. `attr` names the data attribute each tile carries.
  AH.tilesHTML = (items, attr) => items.map((t) =>
    '<button class="ptile" type="button" data-' + attr + '="' + esc(t.id) + '" aria-pressed="' + !!t.active + '"><img src="' + esc(t.img) + '" alt="" loading="lazy"><span><b>' + esc(t.label) + "</b>" + (t.sub ? "<small>" + esc(t.sub) + "</small>" : "") + "</span></button>").join("");
  AH.toolTile = (tool, active) => ({ id: tool.id, label: tool.title, sub: AH.priceText(tool), img: AH.toolThumb(tool), active });

  // The upload strip on Create: one button that takes a drop or a press, and says how much its tab takes.
  // Views handle [data-dropopen], so a press opens one picker only.
  const DROP_COPY = {
    photo: () => ({ what: "photos", tap: "Upload photos", hint: ["1 photo or a whole listing", ""] }),
    listing: () => ({ what: "listing photos", tap: "Upload photos", hint: ["Up to " + AH.lib.limits.batch + " photos", "Up to " + AH.lib.limits.batch] }),
    more: () => ({ tap: "Add more photos" }),
    video: () => ({ what: "photos", tap: "Upload photos" }),
    clip: () => ({ what: "a video clip", tap: "Upload video" }),
    all: (tool) => ({ what: "a photo", tap: "Upload photos", hint: ["1 photo, opens in " + tool, "Opens in " + tool] }),
  };
  // A wide screen can be dropped on; a narrow one gets the short words.
  const both = (wide, narrow) => (wide === narrow ? wide : '<span class="cb-drop-wide">' + wide + '</span><span class="cb-drop-narrow">' + narrow + "</span>");
  function dropInner(kind, tool) {
    const c = DROP_COPY[kind](esc(tool || "")), tap = "<u>" + c.tap + "</u>", h = c.hint;
    return '<span class="cb-drop-ic" aria-hidden="true">' + AH.icon("upload") + "</span>" +
      '<span class="cb-drop-text">' + both(c.what ? "<b>Drag &amp; drop " + c.what + ",</b> or <u>click to upload</u>" : tap, tap) + "</span>" +
      (h ? '<span class="cb-drop-hint">' + both(h[0], h[1]) + "</span>" : "");
  }
  AH.dropzoneHTML = (kind, tool) => '<button type="button" class="cb-drop" data-dropopen data-kind="' + kind + '">' + dropInner(kind, tool) + "</button>";
  // Changes the words in place, so the strip keeps focus.
  AH.setDropzone = function (el, kind, tool) {
    if (!tool && el.dataset.kind === kind) return;
    el.dataset.kind = kind;
    el.innerHTML = dropInner(kind, tool);
  };

  // Opens the file picker. Call it straight from a press, or the browser refuses.
  AH.pickFiles = function (accept, multiple, onFiles) {
    const i = document.createElement("input");
    i.type = "file"; i.accept = accept; i.multiple = multiple; i.hidden = true;
    i.addEventListener("change", () => { i.remove(); if (i.files.length) onFiles(Array.from(i.files)); });
    i.addEventListener("cancel", () => i.remove());
    document.body.appendChild(i);
    i.click();
  };
  AH.saveAs = function (url, name) {
    if (!url) return AH.toast("This browser did not keep that picture", "info");
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // ---------- comparison slider ----------
  AH.compareHTML = function (o) {
    const hasBefore = o.before && o.after && o.before !== o.after;
    if (!hasBefore) {
      const src = o.after || o.before || "";
      return '<div class="cmp-solo" data-solo><img class="cmp-img" src="' + esc(src) + '" alt="' + esc(o.alt || "Result") + '" loading="' + (o.eager ? "eager" : "lazy") + '">' +
        (o.tags === false ? "" : '<span class="cmp-tag right">Result</span>') + "</div>";
    }
    const pos = o.pos == null ? 50 : o.pos, pr = o.eager ? ' fetchpriority="high"' : "";
    return '<div class="cmp" data-cmp style="--pos:' + pos + '%" role="slider" tabindex="0" aria-label="Before and after comparison" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pos + '">' +
      '<img class="cmp-img cmp-after" src="' + esc(o.after) + '" alt="' + esc(o.alt || "After") + '" loading="' + (o.eager ? "eager" : "lazy") + '"' + pr + '>' +
      '<img class="cmp-img cmp-before" src="' + esc(o.before) + '" alt="' + esc(o.beforeAlt || "Original") + '" loading="' + (o.eager ? "eager" : "lazy") + '"' + pr + '>' +
      (o.tags === false ? "" : '<span class="cmp-tag left">Before</span><span class="cmp-tag right">After</span>') +
      '<div class="cmp-handle"><span class="cmp-knob">' + AH.icon("compare", "sm") + "</span></div></div>";
  };

  AH.initCompare = function (root, opts) {
    opts = opts || {};
    const cmp = root.querySelector("[data-cmp]");
    if (!cmp) return null;
    const set = (p) => {
      p = Math.max(0, Math.min(100, p));
      cmp.style.setProperty("--pos", p + "%");
      cmp.setAttribute("aria-valuenow", Math.round(p));
    };
    let dragging = false, moved = false;
    const fromEvent = (e) => {
      const r = cmp.getBoundingClientRect();
      const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      return (x / r.width) * 100;
    };
    const down = (e) => { cancelAnimationFrame(animId); dragging = true; moved = false; if (e.pointerType !== "touch") set(fromEvent(e)); if (cmp.setPointerCapture && e.pointerId != null) { try { cmp.setPointerCapture(e.pointerId); } catch (err) {} } };
    const move = (e) => { if (dragging) { moved = true; set(fromEvent(e)); } };
    const up = (e) => { if (dragging && !moved && e.type === "pointerup") set(fromEvent(e)); dragging = false; };
    cmp.addEventListener("pointerdown", down);
    cmp.addEventListener("pointermove", move);
    cmp.addEventListener("pointerup", up);
    cmp.addEventListener("pointercancel", up);
    cmp.addEventListener("keydown", (e) => {
      const cur = parseFloat(cmp.style.getPropertyValue("--pos")) || 50;
      if (e.key === "ArrowLeft") { set(cur - 4); e.preventDefault(); }
      if (e.key === "ArrowRight") { set(cur + 4); e.preventDefault(); }
      if (e.key === "Home") { set(0); e.preventDefault(); }
      if (e.key === "End") { set(100); e.preventDefault(); }
    });
    let animId = null;
    const animateTo = (from, to, dur) => {
      cancelAnimationFrame(animId);
      if (AH.still()) return set(to);
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / (dur || 900));
        const e = 1 - Math.pow(1 - k, 3);
        set(from + (to - from) * e);
        if (k < 1) animId = requestAnimationFrame(step);
      };
      animId = requestAnimationFrame(step);
    };
    // opens on the finished picture, the one on the card that was tapped, then the original slides in
    if (opts.animate) { const to = opts.startPos == null ? 50 : opts.startPos; set(AH.still() ? to : 0); setTimeout(() => { if (!dragging && !moved) animateTo(0, to, 1000); }, 260); }
    if (opts.startPos != null && !opts.animate) set(opts.startPos);
    return { set, animateTo, el: cmp };
  };

  // ---------- video player with timeline sync ----------
  AH.playerHTML = function (o) {
    const tl = o.timeline && o.timeline.length ? o.timeline : null;
    const inputs = o.inputs || [];
    const dur = o.duration || (tl ? tl[tl.length - 1][2] : 0);
    let strip = "";
    if (tl) {
      const total = dur || tl[tl.length - 1][2] || 1;
      strip = '<div class="filmstrip" data-strip>' + tl.map((seg, i) => {
        const [idx, s, e] = seg;
        const inp = inputs[idx] || {};
        const pct = Math.max(6, ((e - s) / total) * 100);
        const thumb = inp.poster || inp.src || "";
        return '<button class="fseg" data-seg="' + i + '" data-input="' + idx + '" style="flex:1 1 ' + pct + '%;min-width:46px;background-image:url(\'' + esc(thumb) + '\')" aria-label="Shot ' + (idx + 1) + ' ' + AH.fmtCue(s, total) + ' into the video">' +
          '<span class="n">' + (idx + 1) + "</span> <span class=\"t\">" + AH.fmtCue(s, total) + "</span></button>";
      }).join("") + "</div>";
    }
    return '<div class="player" data-player>' +
      '<div class="pbg" aria-hidden="true" style="background-image:url(\'' + esc(o.poster || "") + '\')"></div>' +
      '<video src="' + esc(o.src) + '" poster="' + esc(o.poster || "") + '" playsinline loop muted preload="metadata"></video>' +
      (o.own ? '<span class="pown" hidden><img alt=""></span>' : "") +
      '<button class="bigplay" type="button" aria-label="Play"><span>' + AH.icon("play") + "</span></button>" +
      '<div class="pbar">' +
      '<button class="pbtn pp" type="button" aria-label="Play or pause">' + AH.icon("play", "sm") + "</button>" +
      '<span class="ptime">0:00 / ' + AH.fmtDur(dur) + "</span>" +
      '<div class="pprog" data-prog><i></i></div>' +
      '<button class="pbtn psnd" type="button" aria-label="Turn sound on">' + AH.icon("mute", "sm") + "<span>Sound</span></button>" +
      "</div></div>" + strip;
  };

  AH.initPlayer = function (root, opts) {
    opts = opts || {};
    const player = root.querySelector("[data-player]");
    if (!player) return null;
    const video = player.querySelector("video");
    const big = player.querySelector(".bigplay");
    const pp = player.querySelector(".pp");
    const snd = player.querySelector(".psnd");
    const prog = player.querySelector(".pprog");
    const progFill = prog.querySelector("i");
    const timeEl = player.querySelector(".ptime");
    const strip = root.querySelector("[data-strip]");
    const segs = strip ? Array.from(strip.querySelectorAll(".fseg")) : [];
    const tl = opts.timeline || null;
    const dur = opts.duration || (tl ? tl[tl.length - 1][2] : 0);
    let activeInput = -1;

    // Visitor photos play over the example, one per cut. Tools without published cut times get even cuts.
    const own = opts.own && opts.own.some(Boolean) ? opts.own : null;
    const ownEl = player.querySelector(".pown");
    const audio = opts.audio ? new Audio(opts.audio) : null;
    if (audio) audio.loop = true;
    let cut = null;
    const paintOwn = (t) => {
      if (!own || !ownEl) return;
      const total = video.duration || dur || 1;
      let k, url;
      if (tl) {
        k = tl.findIndex((s) => s[1] <= t && t < s[2]);
        if (k < 0) k = t < tl[0][1] ? 0 : tl.length - 1;
        url = own[tl[k][0]];
      } else {
        const n = Math.max(own.length, Math.round(total / 2.2));
        k = Math.min(n - 1, Math.floor((t / total) * n));
        url = own[k % own.length];
      }
      if (k === cut) return;
      cut = k;
      ownEl.hidden = !url;
      if (!url) return;
      const img = ownEl.firstChild;
      img.src = url;
      img.className = "";
      void img.offsetWidth; // restart the move for the new cut
      img.className = "mv" + (k % 3);
    };

    const markActive = (inputIdx) => {
      if (inputIdx === activeInput) return;
      activeInput = inputIdx;
      segs.forEach((sg) => sg.classList.toggle("active", sg.dataset.input === String(inputIdx)));
      if (opts.onActive) opts.onActive(inputIdx);
    };
    const frame = () => {
      const t = video.currentTime;
      if (progFill) progFill.style.width = Math.min(100, (t / (video.duration || dur || 1)) * 100) + "%";
      if (timeEl) timeEl.textContent = AH.fmtDur(t) + " / " + AH.fmtDur(video.duration || dur || 0);
      if (tl) {
        let idx = tl[tl.length - 1][0];
        if (!video.ended && t < (dur || video.duration || 0)) {
          const seg = tl.find((s) => s[1] <= t && t < s[2]);
          if (seg) idx = seg[0];
        }
        markActive(idx);
      }
      paintOwn(t);
      if (!video.paused && !video.ended) raf = requestAnimationFrame(frame);
    };
    let raf = null;
    const startLoop = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };

    const setPlaying = (on) => {
      player.classList.toggle("playing", on);
      pp.innerHTML = '<span class="ic sm">' + S + (on ? ICONS.pause : ICONS.play) + "</svg></span>";
    };
    const setSound = (on) => {
      video.muted = !on || !!audio;
      if (audio) audio.muted = !on;
      snd.classList.toggle("off", !on);
      snd.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on");
      snd.innerHTML = AH.icon(on ? "volume" : "mute", "sm") + (on ? "" : "<span>Sound</span>");
    };
    const start = () => video.play().then(() => { setPlaying(true); startLoop(); });
    // A tap on play turns sound on. Browsers that refuse get a muted start instead.
    const play = () => { setSound(true); start().catch(() => { setSound(false); start().catch(() => {}); }); };
    const autoplay = () => { setSound(false); start().catch(() => {}); };
    const resume = () => { start().catch(() => {}); };
    const toggle = () => { if (video.paused) (played ? resume() : play()); else { video.pause(); setPlaying(false); } };
    let played = false;
    big.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); play(); });
    pp.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
    snd.addEventListener("click", (e) => {
      e.stopPropagation();
      setSound(snd.classList.contains("off"));
    });
    video.addEventListener("play", () => { played = true; setPlaying(true); startLoop(); if (audio) { audio.currentTime = video.currentTime % (audio.duration || Infinity) || 0; audio.play().catch(() => {}); } });
    video.addEventListener("pause", () => { setPlaying(false); if (audio) audio.pause(); });
    video.addEventListener("loadedmetadata", () => {
      if (video.videoHeight > video.videoWidth && video.videoWidth > 0) player.classList.add("vertical");
      if (opts.onMeta) opts.onMeta(video);
    });
    video.addEventListener("timeupdate", () => { if (video.paused) frame(); });
    video.addEventListener("seeked", frame);
    if ("requestVideoFrameCallback" in HTMLVideoElement.prototype) {
      video.addEventListener("loadeddata", () => { if (!video.paused) startLoop(); });
    }
    segs.forEach((sg) => {
      sg.addEventListener("click", (e) => {
        e.stopPropagation();
        const i = Number(sg.dataset.seg);
        const start = tl[i][1];
        video.currentTime = Math.min(start + 0.01, (video.duration || dur || 1) - 0.02);
        markActive(Number(sg.dataset.input));
        frame();
        if (opts.playOnSegment && video.paused) play();
      });
    });
    prog.addEventListener("click", (e) => {
      const r = prog.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      video.currentTime = p * (video.duration || dur || 1);
      frame();
    });
    player.addEventListener("click", (e) => {
      if (e.target.closest(".pbar")) return;
      toggle();
    });
    setSound(false);
    frame();
    // Pause once scrolled away, pick up again on return.
    if ("IntersectionObserver" in window) {
      let away = false;
      new IntersectionObserver((entries, io) => {
        if (!video.isConnected) { io.disconnect(); return; }
        const seen = entries[entries.length - 1].isIntersecting;
        if (!seen && !video.paused) { away = true; video.pause(); }
        else if (seen && away) { away = false; resume(); }
      }, { threshold: 0.15 }).observe(player);
    }

    const api = {
      video, play, autoplay,
      pause: () => video.pause(),
      seekToInput: (inputIdx) => {
        if (!tl) { video.currentTime = 0; frame(); return; }
        const seg = tl.find((s) => s[0] === inputIdx);
        if (seg) { video.currentTime = Math.min(seg[1] + 0.01, (video.duration || dur || 1) - 0.02); markActive(inputIdx); frame(); }
      },
      getActive: () => activeInput,
      highlight: (inputIdx) => {
        if (!strip) return;
        if (inputIdx == null) { strip.classList.remove("hovering"); segs.forEach((s) => s.classList.remove("hot")); return; }
        strip.classList.add("hovering");
        segs.forEach((s) => s.classList.toggle("hot", s.dataset.input === String(inputIdx)));
      },
      reset: () => { video.pause(); video.currentTime = 0; setPlaying(false); activeInput = -1; markActive(tl && tl.length ? tl[0][0] : -1); frame(); },
    };
    if (opts.autoplay && !matchMedia("(prefers-reduced-motion: reduce)").matches) autoplay();
    return api;
  };

  // ---------- small shared HTML ----------
  AH.lazyImg = function (src, alt, cls) {
    return '<img src="' + esc(src) + '" alt="' + esc(alt || "") + '" loading="lazy" decoding="async" class="lazyin ' + (cls || "") + '" onload="this.classList.add(\'loaded\')">';
  };
  AH.hydrateLazy = function (root) {
    (root || document).querySelectorAll("img.lazyin").forEach((img) => {
      if (img.complete && img.naturalWidth > 0) img.classList.add("loaded");
      img.addEventListener("error", () => img.classList.add("loaded"));
    });
  };
  AH.mediaThumb = function (item) {
    // small thumb + review for any feed item (photo, video, or shoot)
    if (!item) return { src: "", sub: "" };
    if (item.kind === "shoot") {
      const a = (item.assets || [])[0];
      return { src: a ? (a.poster || a.src) : "", sub: item.count + " photos" };
    }
    if (item.kind === "video") return { src: (item.media && (item.media.poster || item.media.src)) || "", sub: AH.fmtDur(item.media && item.media.dur) };
    return { src: (item.media && item.media.src) || "", sub: "Photo" };
  };

  // Feed cards fade in as they come into view.
  AH.reveal = function (root) {
    const els = (root || document).querySelectorAll(".fcard:not(.in)");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "200px 0px" });
    els.forEach((e) => io.observe(e));
  };
})();
