/* Create home: the creation bar on a full picture, and the catalog of all 83 tools. */
(function () {
  const AH = window.AH;
  const esc = AH.esc;
  const icon = AH.icon;
  const V = (AH.views = AH.views || {});

  AH.KIND_SINGULAR = { models: "Photo Model", photo: "Photo Preset", templates: "Video Template", video: "Video Preset" };

  // What a tool takes: "5 photos", "1 clip".
  const NOUN = { photo: "photo", video: "clip", audio: "track" };
  AH.needText = function (t) {
    const say = (n, k) => n + " " + NOUN[k] + (n === 1 ? "" : "s");
    if (t.inputMode === "shoot") return say(t.inputCount || t.sample.inputs.length, "photo");
    const n = {};
    (t.ports || []).forEach((p) => { n[p.kind || "photo"] = (n[p.kind || "photo"] || 0) + 1; });
    return Object.keys(n).map((k) => say(n[k], k)).join(", ") || "1 photo";
  };

  // Chevron pair for the Before/After split knob
  const SPLIT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 7-5 5 5 5"/><path d="m15 7 5 5-5 5"/></svg>';

  function cardHTML(t) {
    const isVideo = t.kind === "video" || t.kind === "templates";
    const hasBefore = t.kind !== "video" && t.kind !== "templates" && t.before && t.after && t.before !== t.after;
    const poster = t.poster || t.after || t.before;
    const saved = AH.lib.isSavedTool(t.id);
    return '<article class="tcard ' + (isVideo ? "video" : "photo") + (hasBefore ? " has-ba" : "") + '" data-tool="' + esc(t.id) + '">' +
      '<a class="tcard-media" href="#/t/' + encodeURIComponent(t.id) + '" aria-label="' + esc(t.title) + '">' +
      AH.lazyImg(poster, t.title) +
      (isVideo && t.video ? '<video muted loop playsinline preload="none" data-hover-src="' + esc(t.video) + '"></video>' : "") +
      (hasBefore ? '<img class="tcard-before" src="' + esc(t.before) + '" alt="" loading="lazy">' : "") +
      (hasBefore ? '<span class="tcard-ba-tag tcard-before-tag" aria-hidden="true">Before</span>' +
        '<span class="tcard-ba-tag tcard-after-tag" aria-hidden="true">After</span>' +
        '<span class="tcard-split-line" aria-hidden="true"></span>' +
        '<span class="tcard-split-knob" aria-hidden="true">' + SPLIT_ICON + "</span>" : "") +
      "</a>" +
      '<div class="tcard-body">' +
      '<div class="tcard-row"><h3 class="tcard-title"><a href="#/t/' + encodeURIComponent(t.id) + '">' + esc(t.title) + "</a></h3>" +
      '<button class="tcard-save' + (saved ? " on" : "") + '" type="button" data-save-tool="' + esc(t.id) + '" data-save-off="Save ' + esc(t.title) + ' to My Library" aria-pressed="' + (saved ? "true" : "false") + '" aria-label="' + (saved ? "Remove from Saved tools" : "Save " + esc(t.title) + " to My Library") + '" title="' + (saved ? "Saved to My Library" : "Save to My Library") + '">' + icon("bookmark", "sm") + "</button></div>" +
      '<div class="tcard-by">' + esc(t.creator) + "</div>" +
      "</div></article>";
  }

  AH.toolCardHTML = cardHTML;

  // Save or unsave any tool card and tool page into My Library -> Saved tools.
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-save-tool]");
    if (!b) return;
    e.preventDefault();
    const id = b.getAttribute("data-save-tool");
    const on = AH.lib.toggleSavedTool(id);
    document.querySelectorAll("[data-save-tool]").forEach((x) => {
      if (x.getAttribute("data-save-tool") !== id) return;
      x.classList.toggle("on", on);
      x.setAttribute("aria-pressed", on ? "true" : "false");
      x.setAttribute("aria-label", on ? "Remove from Saved tools" : (x.getAttribute("data-save-off") || "Save to My Library"));
      if (x.classList.contains("tcard-save")) x.title = on ? "Saved to My Library" : "Save to My Library";
      const lab = x.querySelector("[data-save-label]");
      if (lab) lab.textContent = on ? "Saved" : "Save";
    });
    AH.toast(on ? "Saved to My Library" : "Removed from Saved tools", on ? "check" : "info");
  });

  function bindToolHover(root) {
    root.querySelectorAll(".tcard").forEach((card) => {
      const v = card.querySelector("video[data-hover-src]");
      if (!v) return;
      let started = false;
      const start = () => {
        if (!started) { v.src = v.dataset.hoverSrc; started = true; }
        v.muted = true;
        v.addEventListener("playing", () => card.classList.add("playing"), { once: true });
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      };
      const stop = () => { v.pause(); try { v.currentTime = 0; } catch (e) {} card.classList.remove("playing"); };
      card.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") start(); });
      card.addEventListener("pointerleave", stop);
    });
  }

  AH.bindToolHover = bindToolHover;

  // Interactive Before/After split on Create cards that have a real pair.
  // Delegated on document so it survives tab switches and list re-renders.
  const SPLIT_MIN = 8, SPLIT_MAX = 92, SPLIT_HIDE_BEFORE = 22, SPLIT_HIDE_AFTER = 78;
  let splitActive = null;
  function splitMedia(node) {
    return node && node.closest ? node.closest(".tcard.has-ba .tcard-media") : null;
  }
  function splitClear(media) {
    if (!media) return;
    media.style.removeProperty("--split");
    media.classList.remove("split-hide-before", "split-hide-after");
  }
  function splitFollow(media, clientX) {
    const r = media.getBoundingClientRect();
    if (!r.width) return;
    const pct = Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, ((clientX - r.left) / r.width) * 100));
    media.style.setProperty("--split", pct.toFixed(2) + "%");
    media.classList.toggle("split-hide-before", pct < SPLIT_HIDE_BEFORE);
    media.classList.toggle("split-hide-after", pct > SPLIT_HIDE_AFTER);
  }
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const media = splitMedia(e.target);
    if (media !== splitActive) { splitClear(splitActive); splitActive = media; }
    if (media) splitFollow(media, e.clientX);
  }, { passive: true });
  document.addEventListener("pointerout", (e) => {
    if (!splitActive) return;
    if (!splitActive.isConnected) { splitActive = null; return; }
    const to = e.relatedTarget;
    if (to && splitActive.contains(to)) return;
    if (splitMedia(to) === splitActive) return;
    splitClear(splitActive);
    splitActive = null;
  }, { passive: true });
  window.addEventListener("blur", () => { splitClear(splitActive); splitActive = null; });

  // ---------------------------------------------------------------- HOME
  // The picture is the page. The creation bar on it switches between four kinds of work.
  const KINDS = [["", "All"], ["models", "Photo Models"], ["photo", "Photo Presets"], ["templates", "Video Templates"], ["video", "Video Presets"]];
  const SORTS = [["top", "Highest rated"], ["used", "Most used"], ["az", "A to Z"]];
  const picked = { photo: "twilight", video: "clips" }; // the task last chosen in each mode, for this visit
  let leaveHome = null;
  let swept = false; // the arrival sweep plays once per visit, not on every render

  V.home = function (root) {
    if (leaveHome) leaveHome();
    const q = AH.query();
    const inMode = (id) => AH.MODES.some((m) => m.id === id);
    let mode = inMode(q.mode) ? q.mode : q.kind || q.tag || q.q || q.sort ? "all" : "photo";
    const list = { kind: KINDS.some(([k]) => k === q.kind) ? q.kind : "", tag: q.tag || "", q: q.q || "", sort: SORTS.some(([k]) => k === q.sort) ? q.sort : "top" };

    root.innerHTML = '<section class="hero" id="hero"><div class="hero-frame" id="heroFrame"></div>' +
      '<div class="dropveil" id="dropVeil" hidden aria-hidden="true"><div><span class="ic" data-ic="upload"></span><b>Drop photos to start</b></div></div>' +
      '<div class="hero-in"><h1 id="homeTitle"></h1><div class="cbar" id="createBar">' +
      '<div class="cb-head"><div class="cb-modes" role="group" aria-label="What to make">' + AH.MODES.map((m) => '<button type="button" data-mode="' + m.id + '"><span class="long">' + esc(m.label) + '</span><span class="short">' + esc(m.short) + "</span></button>").join("") + "</div>" +
      '<a class="cb-tool" href="#/"><span></span>' + icon("arrowRight", "sm") + "</a></div>" +
      '<div class="cb-body" id="cbBody"></div></div></div></section>' +
      '<div id="catalog"></div><div id="below">' + belowHTML() + "</div>";
    const hero = root.querySelector("#hero"), frame = root.querySelector("#heroFrame"), body = root.querySelector("#cbBody"), bar = root.querySelector("#createBar"), catalog = root.querySelector("#catalog"), below = root.querySelector("#below");
    let cmp = null, shown = "", form = null, sweepHalt = null;
    // The first photo on arrival plays one slow before to after sweep, starting on the original photo.
    let sweepPending = !swept && !AH.still();
    // The + starts hidden and only moves once the watcher below has reported, so it does not blink on arrival.
    document.body.classList.add("strip-in-view");
    document.body.classList.remove("strip-watched");

    // ---------- the picture ----------
    function picture(o) {
      const key = o.video || o.before + "|" + o.after;
      if (key === shown) return;
      shown = key;
      cmp = null;
      if (o.video) {
        const still = AH.still();
        frame.innerHTML = '<video class="hero-video" src="' + esc(o.video) + '" poster="' + esc(o.poster || "") + '" muted loop playsinline' + (still ? ' preload="none"' : " autoplay") + ' aria-label="' + esc(o.alt) + '"></video>' +
          '<button class="iconbtn hero-pause" type="button"></button>';
        const v = frame.querySelector("video"), b = frame.querySelector("button");
        const sync = () => { b.innerHTML = icon(v.paused ? "play" : "pause"); b.setAttribute("aria-label", v.paused ? "Play video" : "Pause video"); };
        v.muted = true;
        v.addEventListener("play", sync); v.addEventListener("pause", sync);
        b.addEventListener("click", () => { if (v.paused) v.play().catch(() => {}); else v.pause(); });
        sync();
        if (!still) v.play().catch(() => {});
        return;
      }
      const two = o.before && o.before !== o.after;
      frame.innerHTML = AH.compareHTML({ before: two ? o.before : null, after: o.after, alt: o.alt, beforeAlt: "The original photo", eager: true, tags: o.tags, pos: o.pos == null ? 50 : o.pos });
      cmp = two ? AH.initCompare(frame) : null;
    }
    const pairPicture = (tool) => { const p = AH.heroPair(tool); return { before: p.before, after: p.after, alt: tool.title + " result" }; };

    // ---------- the bar ----------
    const leadOf = (task) => AH.tool(AH.GROUPS.find((g) => g.id === task).tools[0]);
    const takesClip = (tool) => tool.inputMode !== "shoot" && (tool.ports || []).length > 0 && tool.ports.every((p) => p.kind === "video");
    function drawTask() {
      const task = picked[mode], tool = leadOf(task), link = bar.querySelector(".cb-tool");
      body.querySelectorAll("[data-task]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.task === task));
      link.href = AH.toolHref(tool.id);
      link.firstElementChild.textContent = tool.title + ", " + AH.priceText(tool);
      if (mode === "photo") return picture(Object.assign(pairPicture(tool), { pos: sweepPending ? 100 : 50 }));
      AH.setDropzone(body.querySelector(".cb-drop"), takesClip(tool) ? "clip" : "video");
      picture({ video: tool.video, poster: tool.poster, alt: tool.title + " example" });
    }
    function drawBody() {
      form = null;
      body.className = "cb-body";
      bar.querySelector(".cb-tool").hidden = mode === "listing" || mode === "all";
      if (mode === "listing") {
        form = AH.batchForm(body, { look: q.look, drop: true, onChange: (d) => {
          if (d.photos.length) picture({ before: "", after: d.photos[0].url, alt: d.photos[0].name, tags: false });
          else picture(pairPicture(AH.tool(d.toolId)));
        } });
        return;
      }
      if (mode === "all") { body.innerHTML = AH.dropzoneHTML("all", firstCatalogModel().title); return; }
      const video = mode === "video";
      body.innerHTML = '<div class="tilerow" role="group" aria-label="' + (video ? "Kind of video" : "What to fix") + '">' +
        AH.tilesHTML(AH.groupsIn(mode).map((g) => { const t = AH.tool(g.tools[0]); return { id: g.id, label: g.label, sub: video ? AH.needText(t) : "", img: AH.toolThumb(t) }; }), "task") + "</div>" +
        AH.dropzoneHTML(mode);
      drawTask();
    }
    function setMode(next) {
      mode = next;
      hero.dataset.mode = mode;
      const all = mode === "all";
      root.querySelectorAll("button[data-mode]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
      hero.classList.toggle("compact", all);
      const h1 = root.querySelector("#homeTitle");
      h1.textContent = all ? "All tools" : "Edit your listing in seconds.";
      h1.classList.toggle("sr", all);
      if (all) { const v = frame.querySelector("video"); if (v) v.pause(); frame.innerHTML = shown = ""; }
      drawBody();
      below.hidden = all;
      catalog.innerHTML = "";
      if (all) drawCatalog();
      watchStrip();
    }
    // On a phone the header + opens the same form as Full Listing, so it steps aside while the strip is in view.
    let watcher = null;
    function watchStrip() {
      const px = (s) => document.querySelector(s).offsetHeight;
      if (watcher) watcher.disconnect();
      watcher = new IntersectionObserver((list) => { document.body.classList.toggle("strip-in-view", list[list.length - 1].isIntersecting); document.body.classList.add("strip-watched"); },
        { rootMargin: -px(".hdr") + "px 0px " + -px("#bnav") + "px 0px", threshold: 0.5 });
      watcher.observe(body.querySelector(".cb-drop"));
    }

    // One slow before to after sweep when the page opens. It never runs under reduced motion,
    // and the first pointer, touch, wheel or key press hands the photo straight back to the visitor.
    function sweep() {
      swept = true;
      sweepPending = false;
      const DUR = 2800, from = 100, to = 50;
      let t0 = 0, raf = 0, done = false;
      const halt = () => { done = true; cancelAnimationFrame(raf); };
      sweepHalt = halt;
      ["pointerdown", "pointermove", "touchstart", "wheel", "keydown"].forEach((ev) => hero.addEventListener(ev, halt, { passive: true, once: true }));
      const step = (t) => {
        if (done || !hero.isConnected || !cmp) return;
        if (!t0) t0 = t;
        const k = Math.min(1, (t - t0) / DUR);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        cmp.set(from + (to - from) * e);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }

    // ---------- all 83 tools ----------
    const listHash = () => "#/" + AH.param({ mode: "all", kind: list.kind, tag: list.tag, q: list.q, sort: list.sort === "top" ? "" : list.sort });
    function drawCatalog() {
      const count = (k) => (k ? AH.toolsList.filter((t) => t.kind === k).length : AH.toolsList.length);
      const tags = new Map();
      AH.toolsList.forEach((t) => (t.categories || []).forEach((c) => tags.set(c, (tags.get(c) || 0) + 1)));
      const select = (id, label, opts, now) => '<select class="select" id="' + id + '" aria-label="' + label + '">' + opts.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === now ? " selected" : "") + ">" + esc(l) + "</option>").join("") + "</select>";
      catalog.innerHTML = '<section class="catalog" aria-label="All tools"><div class="cat-bar">' +
        '<label class="search">' + icon("search", "sm") + '<input type="search" id="catSearch" aria-label="Search tools or creators" placeholder="Search tools or creators" value="' + esc(list.q) + '"></label>' +
        '<div class="seg" role="group" aria-label="Type">' + KINDS.map(([k, l]) => '<button type="button" data-kind="' + k + '">' + l + " <em>" + count(k) + "</em></button>").join("") + "</div>" +
        select("catTag", "Look", [["", "All looks"]].concat(Array.from(tags).sort((a, b) => b[1] - a[1]).map(([c, n]) => [c, c + " (" + n + ")"])), list.tag) +
        select("catSort", "Sort", SORTS, list.sort) + '<p class="cat-count" role="status"></p></div><div id="toolGrid"></div></section>';
      drawList();
    }
    function drawList() {
      const needle = list.q.toLowerCase();
      const items = AH.toolsList.filter((t) => (!list.kind || t.kind === list.kind) && (!list.tag || (t.categories || []).includes(list.tag)) &&
        (!needle || [t.title, t.summary, t.creator, AH.groupOf(t.id).label, (t.categories || []).join(" ")].join(" ").toLowerCase().includes(needle)));
      const rank = (t) => (t.rating || 0) * Math.log((t.ratingCount || 5) + 5);
      items.sort(list.sort === "az" ? (a, b) => a.title.localeCompare(b.title) : list.sort === "used" ? (a, b) => (b.feedCount || 0) - (a.feedCount || 0) : (a, b) => rank(b) - rank(a));
      catalog.querySelectorAll("[data-kind]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.kind === list.kind));
      catalog.querySelector(".cat-count").textContent = items.length + (items.length === 1 ? " tool" : " tools");
      const grid = catalog.querySelector("#toolGrid");
      grid.innerHTML = items.length ? '<div class="grid-tools">' + items.map(cardHTML).join("") + "</div>"
        : '<div class="empty"><h2>No tools match</h2><p>Try another word, or clear the filters.</p><button class="btn" type="button" data-clear>Clear filters</button></div>';
      bindToolHover(grid);
      AH.hydrateLazy(grid);
      AH.setDropzone(body.querySelector(".cb-drop"), "all", firstCatalogModel().title);
    }
    const refine = () => { AH.setHash(listHash()); drawList(); };
    catalog.addEventListener("input", (e) => { if (e.target.id === "catSearch") { list.q = e.target.value.trim(); refine(); } });
    catalog.addEventListener("change", (e) => { const k = { catTag: "tag", catSort: "sort" }[e.target.id]; if (k) { list[k] = e.target.value; refine(); } });
    catalog.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.kind != null) { list.kind = b.dataset.kind; refine(); }
      if (b.matches("[data-clear]")) { Object.assign(list, { kind: "", tag: "", q: "", sort: "top" }); AH.setHash(listHash()); drawCatalog(); catalog.querySelector("#catSearch").focus(); }
    });

    // ---------- events ----------
    // The first photo tool in the list as it is filtered now, or Iris when there is none.
    function firstCatalogModel() {
      const cards = Array.from(catalog.querySelectorAll("#toolGrid .tcard"));
      const card = cards.find((c) => { const t = AH.tool(c.dataset.tool); return t && !AH.isVideo(t) && (t.kind === "models" || t.kind === "photo"); });
      return AH.tool(card ? card.dataset.tool : "model-iris");
    }
    // Where files go from this tab. `one` is set when the tool takes a single file.
    function target() {
      if (mode === "all") { const tool = firstCatalogModel(); return { tool, name: tool.title, one: "photo" }; }
      const tool = leadOf(picked[mode]);
      return { tool, name: AH.groupOf(tool.id).label, one: takesClip(tool) ? "clip" : "" };
    }
    function pick() {
      if (mode === "listing") return form.choose();
      const to = target();
      AH.pickFiles(to.one === "clip" ? "video/*" : "image/*", !to.one, bring);
    }
    function bring(files) {
      if (mode === "listing") return form.add(files);
      if (mode === "photo" && files.length > 1) { setMode("listing"); AH.setHash("#/?mode=listing"); body.querySelector(".cb-drop").focus({ preventScroll: true }); return form.add(files); }
      const to = target(), extra = to.one ? files.length - 1 : 0;
      if (extra) AH.toast("This tool takes 1 " + to.one + ". " + extra + (extra === 1 ? " was" : " were") + " left out.", "info");
      AH.handoff = { toolId: to.tool.id, files: to.one ? files.slice(0, 1) : files };
      location.hash = AH.toolHref(to.tool.id);
    }
    root.querySelector("#createBar").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.mode) { q.look = ""; AH.setHash("#/" + AH.param({ mode: b.dataset.mode === "photo" ? "" : b.dataset.mode })); setMode(b.dataset.mode); }
      else if (b.dataset.task) { picked[mode] = b.dataset.task; drawTask(); }
      else if (b.matches("[data-dropopen]")) pick();
    });

    // Drop files anywhere on the Create home. The veil names the tab the drop lands in.
    const veil = root.querySelector("#dropVeil"), veilText = veil.querySelector("b");
    const ac = new AbortController(), sig = { signal: ac.signal };
    let depth = 0;
    const hasFiles = (e) => { const d = e.dataTransfer; return !!d && (Array.from(d.types || []).includes("Files") || (d.files && d.files.length > 0) || Array.from(d.items || []).some((it) => it.kind === "file")); };
    const blocked = (e) => !hero.isConnected || document.querySelector("dialog[open]") || !!(e.target && e.target.closest && e.target.closest(".bform"));
    function showDrop(on) {
      hero.classList.toggle("over", on);
      veil.hidden = !on;
      body.querySelectorAll(".cb-drop").forEach((d) => d.classList.toggle("is-dragover", on));
      if (on) veilText.textContent = mode === "listing" ? "Drop to add to Full Listing" : "Drop " + ({ clip: "a video clip", photo: "a photo" }[target().one] || "photos") + " to start";
    }
    function dropped(list) {
      const files = Array.from(list || []);
      if (!files.length) return;
      const clip = mode !== "listing" && target().one === "clip";
      const fit = files.filter((f) => AH.fileKind(f) === (clip ? "video" : "image"));
      const skipped = files.length - fit.length;
      if (!fit.length) { AH.toast(clip ? target().name + " takes a video clip." : mode === "listing" ? "Full Listing takes photos only." : "Only photos can be dropped here.", "info"); return; }
      if (skipped) AH.toast(skipped + (skipped === 1 ? " file was" : " files were") + " left out. " + (clip ? "Video" : "Photos") + " only.", "info");
      bring(fit);
    }
    matchMedia("(max-width: 760px)").addEventListener("change", watchStrip, sig); // the bottom nav comes and goes here
    document.addEventListener("dragenter", (e) => { if (blocked(e) || !hasFiles(e)) return; e.preventDefault(); depth++; showDrop(true); }, sig);
    document.addEventListener("dragover", (e) => { if (blocked(e) || !hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; if (!depth) { depth = 1; showDrop(true); } }, sig);
    document.addEventListener("dragleave", (e) => { if (blocked(e) || !hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) showDrop(false); }, sig);
    document.addEventListener("drop", (e) => { if (blocked(e) || !hasFiles(e)) return; e.preventDefault(); depth = 0; showDrop(false); dropped(e.dataTransfer.files); }, sig);
    setMode(mode);
    if (sweepPending) { if (cmp) sweep(); else { swept = true; sweepPending = false; } }

    // with a mouse, the line between before and after follows the pointer across the photo
    let goal = 50, at = 50, raf = 0;
    const glide = () => {
      raf = 0;
      if (!cmp || !hero.isConnected) return;
      at += (goal - at) * 0.16;
      cmp.set(at);
      if (Math.abs(goal - at) > 0.1) raf = requestAnimationFrame(glide);
    };
    const follow = (to) => { if (!cmp) return; goal = to; if (!raf) { at = parseFloat(cmp.el.style.getPropertyValue("--pos")) || 50; raf = requestAnimationFrame(glide); } };
    frame.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || e.buttons) return;
      const r = frame.getBoundingClientRect();
      follow(((e.clientX - r.left) / r.width) * 100);
    });
    hero.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") follow(50); });

    AH.hydrateLazy(below);
    AH.bindFeed(below);
    leaveHome = () => { leaveHome = null; ac.abort(); watcher.disconnect(); if (sweepHalt) sweepHalt(); const v = frame.querySelector("video"); if (v) v.pause(); };
  };

  function belowHTML() {
    const mine = AH.lib.listings().filter((l) => !l.sample).slice(0, 4);
    const fresh = AH.feedAll().filter((f) => !f.mine && f.kind !== "shoot").sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1)).slice(0, 6);
    return (mine.length ? '<section class="home-sec"><div class="sec-head"><h2>Your listings</h2><a href="#/library?tab=listings">See all</a></div><div class="lrow">' + mine.map(AH.listingCardHTML).join("") + "</div></section>" : "") +
      AH.featuredHTML() +
      '<section class="home-sec"><div class="sec-head"><h2>Fresh from the community</h2><a href="#/feed">Open the feed</a></div><div class="fgrid">' + fresh.map((f) => AH.fcardHTML(f)).join("") + "</div></section>" +
      AH.sceneHTML();
  }

  AH.miniCardHTML = function (it) {
    return '<button class="mw-card" type="button" data-open="' + esc(it.id) + '">' +
      '<span class="mw-thumb">' + AH.lazyImg(AH.mediaThumb(it).src, it.title) + (it.kind === "video" ? '<span class="play-pip">' + icon("play", "sm") + "</span>" : "") + "</span>" +
      '<span class="mw-meta">' + AH.avatarHTML(it.author) + "<span>" + esc(it.author) + '</span><span class="likes">' + icon("heart", "sm") + AH.fmtNum(AH.likesOf(it)) + "</span></span></button>";
  };

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    ta.remove();
  }
  AH.copyText = copyText;
  AH.bindToolHover = bindToolHover;
  AH.toolCardHTML = cardHTML;
})();
