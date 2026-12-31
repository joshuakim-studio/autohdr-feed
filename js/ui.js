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
    const host = document.getElementById("toasts");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = AH.icon(icon || "sparkle", "sm") + "<span>" + msg + "</span>";
    host.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 2400);
    while (host.children.length > 3) host.firstChild.remove();
  };

  // ---------- bottom sheet ----------
  AH.openSheet = function (opts) {
    const bg = document.createElement("div");
    bg.className = "sheet-bg";
    bg.innerHTML = '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
      '<div class="sheet-head"><b>' + esc(opts.title) + "</b>" +
      '<button class="iconbtn" data-close aria-label="Close">' + AH.icon("close") + "</button></div>" +
      (opts.searchable ? '<input class="inp" type="search" placeholder="' + esc(opts.searchable) + '" data-search style="margin-bottom:8px">' : "") +
      '<div data-opts></div></div>';
    document.body.appendChild(bg);
    const list = bg.querySelector("[data-opts]");
    const draw = (needle) => {
      const n = (needle || "").toLowerCase();
      list.innerHTML = opts.options
        .filter((o) => !n || String(o.label).toLowerCase().includes(n) || String(o.sub || "").toLowerCase().includes(n))
        .map((o, i) => '<button class="opt ' + (o.active ? "active" : "") + '" data-i="' + (opts.options.indexOf(o)) + '">' +
          '<span>' + esc(o.label) + (o.sub ? " <small>" + esc(o.sub) + "</small>" : "") + "</span>" +
          (o.active ? AH.icon("check", "sm") : "") + "</button>").join("") || '<div class="empty">No matches</div>';
    };
    draw("");
    const close = () => bg.remove();
    bg.addEventListener("click", (e) => {
      if (e.target === bg) return close();
      const opt = e.target.closest(".opt");
      if (opt) { const o = opts.options[Number(opt.dataset.i)]; close(); if (opts.onPick) opts.onPick(o); return; }
      if (e.target.closest("[data-close]")) close();
    });
    const s = bg.querySelector("[data-search]");
    if (s) { s.addEventListener("input", () => draw(s.value)); setTimeout(() => s.focus(), 30); }
    const onKey = (e) => { if (e.key === "Escape") { close(); document.removeEventListener("keydown", onKey); } };
    document.addEventListener("keydown", onKey);
  };

  // ---------- comparison slider ----------
  AH.compareHTML = function (o) {
    const hasBefore = o.before && o.after && o.before !== o.after;
    if (!hasBefore) {
      const src = o.after || o.before || "";
      return '<div class="cmp-solo" data-solo><img class="cmp-img" src="' + esc(src) + '" alt="' + esc(o.alt || "Result") + '" loading="' + (o.eager ? "eager" : "lazy") + '">' +
        (o.tags === false ? "" : '<span class="cmp-tag right">Result</span>') + "</div>";
    }
    const pos = o.pos == null ? 50 : o.pos;
    return '<div class="cmp" data-cmp style="--pos:' + pos + '%" role="slider" tabindex="0" aria-label="Before and after comparison" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pos + '">' +
      '<img class="cmp-img cmp-after" src="' + esc(o.after) + '" alt="' + esc(o.alt || "After") + '" loading="' + (o.eager ? "eager" : "lazy") + '">' +
      '<img class="cmp-img cmp-before" src="' + esc(o.before) + '" alt="' + esc(o.beforeAlt || "Original") + '" loading="' + (o.eager ? "eager" : "lazy") + '">' +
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
    let dragging = false;
    const fromEvent = (e) => {
      const r = cmp.getBoundingClientRect();
      const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      return (x / r.width) * 100;
    };
    const down = (e) => { dragging = true; set(fromEvent(e)); if (cmp.setPointerCapture && e.pointerId != null) { try { cmp.setPointerCapture(e.pointerId); } catch (err) {} } };
    const move = (e) => { if (dragging) set(fromEvent(e)); };
    const up = () => { dragging = false; };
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
      if (animId) cancelAnimationFrame(animId);
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / (dur || 900));
        const e = 1 - Math.pow(1 - k, 3);
        set(from + (to - from) * e);
        if (k < 1) animId = requestAnimationFrame(step);
      };
      animId = requestAnimationFrame(step);
    };
    if (opts.animate) { set(100); setTimeout(() => animateTo(100, opts.startPos == null ? 50 : opts.startPos, 1000), 120); }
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
        return '<button class="fseg" data-seg="' + i + '" data-input="' + idx + '" style="flex:1 1 ' + pct + '%;min-width:46px;background-image:url(\'' + esc(thumb) + '\')" aria-label="Shot ' + (idx + 1) + ' at ' + AH.fmtDur(s) + '">' +
          '<span class="n">' + (idx + 1) + "</span><span class=\"t\">" + AH.fmtDur(s) + "</span></button>";
      }).join("") + "</div>";
    }
    return '<div class="player" data-player>' +
      '<div class="pbg" aria-hidden="true" style="background-image:url(\'' + esc(o.poster || "") + '\')"></div>' +
      '<video src="' + esc(o.src) + '" poster="' + esc(o.poster || "") + '" playsinline loop muted preload="metadata"></video>' +
      '<button class="bigplay" type="button" aria-label="Play"><span>' + AH.icon("play") + "</span></button>" +
      '<div class="pbar">' +
      '<button class="pbtn pp" type="button" aria-label="Play or pause">' + AH.icon("play", "sm") + "</button>" +
      '<span class="ptime">0:00 / ' + AH.fmtDur(dur) + "</span>" +
      '<div class="pprog" data-prog><i></i></div>' +
      '<button class="pbtn psnd" type="button" aria-label="Toggle sound">' + AH.icon("mute", "sm") + "</button>" +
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
      if (!video.paused && !video.ended) raf = requestAnimationFrame(frame);
    };
    let raf = null;
    const startLoop = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };

    const setPlaying = (on) => {
      player.classList.toggle("playing", on);
      pp.innerHTML = '<span class="ic sm">' + S + (on ? ICONS.pause : ICONS.play) + "</svg></span>";
    };
    const play = () => {
      video.muted = false;
      snd.innerHTML = AH.icon("volume", "sm");
      video.play().then(() => { setPlaying(true); startLoop(); }).catch(() => {
        video.muted = true; video.play().then(() => { setPlaying(true); startLoop(); });
      });
    };
    const toggle = () => { if (video.paused) play(); else { video.pause(); setPlaying(false); } };
    big.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); play(); });
    pp.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
    snd.addEventListener("click", (e) => {
      e.stopPropagation();
      video.muted = !video.muted;
      snd.innerHTML = AH.icon(video.muted ? "mute" : "volume", "sm");
    });
    video.addEventListener("play", () => { setPlaying(true); startLoop(); });
    video.addEventListener("pause", () => setPlaying(false));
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
      if (video.paused) play(); else { video.pause(); setPlaying(false); }
    });
    frame();

    const api = {
      video, play,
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
    if (opts.onReady) opts.onReady(api);
    return api;
  };

  // ---------- small shared HTML ----------
  AH.starsText = function (rating) {
    return AH.icon("star", "sm") + "<span>" + (Math.round(rating * 10) / 10).toFixed(1) + "</span>";
  };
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

  // FAQ's little scroll reveal helper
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
