/* Views: Create marketplace (home) and the tool page. */
(function () {
  const AH = window.AH;
  const esc = AH.esc;
  const icon = AH.icon;
  const V = (AH.views = AH.views || {});

  AH.KIND_PLURAL = { models: "Photo Models", photo: "Photo Presets", templates: "Video Templates", video: "Video Presets" };
  AH.KIND_SINGULAR = { models: "Photo Model", photo: "Photo Preset", templates: "Video Template", video: "Video Preset" };

  AH.ioLine = function (t) {
    if (t.kind === "models") return t.inputMode === "raw" ? "RAW or JPEG → 1 still" : "1 photo → 1 still";
    if (t.kind === "photo") return "1 photo → 1 look";
    if (t.kind === "templates") return (t.inputCount || (t.inputs && t.inputs.length) || 0) + " photos → 1 tour";
    const kinds = {};
    (t.ports || []).forEach((p) => { kinds[p.kind] = (kinds[p.kind] || 0) + 1; });
    const keys = Object.keys(kinds);
    if (!keys.length) return "Photos → 1 clip";
    if (keys.length === 1) return kinds[keys[0]] + " " + keys[0] + (kinds[keys[0]] > 1 ? "s" : "") + " → video";
    return keys.map((k) => kinds[k] + " " + k).join(" + ") + " → video";
  };

  function kindCounts() {
    const c = { all: AH.toolsList.length, models: 0, photo: 0, templates: 0, video: 0 };
    AH.toolsList.forEach((t) => { c[t.kind] = (c[t.kind] || 0) + 1; });
    return c;
  }
  function tagsFor(list) {
    const m = new Map();
    list.forEach((t) => (t.categories || []).forEach((c) => m.set(c, (m.get(c) || 0) + 1)));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }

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
  // The five jobs the home try-out shows. Each uses that tool's own before and after from the kit.
  const TRY = [
    ["model-twilight-purple", "Twilight"], ["model-kasl", "Brighten"], ["model-autoremove", "Remove"],
    ["model-re-paint", "Repaint"], ["model-grass", "Lawn"],
  ].map(([id, label]) => ({ t: AH.tool(id), label })).filter((x) => x.t);
  let tryAt = 0, tryPlayed = false;

  function tryHTML() {
    return '<section class="hero" aria-label="Try a look">' +
      '<div class="hero-frame" id="heroFrame"></div>' +
      '<div class="hero-in">' +
      '<div class="hero-copy"><p class="hero-eyebrow">Free demo · No account needed</p>' +
      '<h1>Edit your listing in <em>seconds.</em></h1>' +
      '<p class="lede">Upload property photos, apply a proven look, and deliver ready-to-list edits.</p></div>' +
      '<div class="hero-cta"><button class="btn white" type="button" id="heroUpload">' + icon("plus", "sm") + 'Upload listing photos</button>' +
      '<button class="btn" type="button" id="heroBrowse">Browse tools</button></div>' +
      '<div class="hero-tray"><span class="hero-dock-label" id="tryLooksLabel">Tap a look to preview</span>' +
      '<div class="hero-looks" role="group" aria-labelledby="tryLooksLabel">' +
      TRY.map((x, i) => '<button type="button" data-try="' + i + '" aria-pressed="' + (i === tryAt) + '"><img src="' + esc(x.t.after) + '" alt=""><span>' + x.label + "</span></button>").join("") + "</div>" +
      '<a class="hero-tool" id="tryTool" href="#/"></a></div>' +
      '</div>' +
      '<button class="hero-scroll" type="button" id="heroScroll"><span>Scroll to see how it works</span>' + icon("chevronDown", "sm") + "</button>" +
      "</section>";
  }

  // The 3-step customer flow strip right under the hero. 01 opens the upload modal, 02 jumps to the tools grid.
  function stepsHTML() {
    return '<section class="steps" aria-label="How AutoHDR works">' +
      '<div class="steps-in">' +
      '<button class="step" type="button" data-step-action="upload"><span class="step-n">01</span><span class="step-txt"><b class="step-t">Upload</b><span class="step-d">Drop RAW or JPG listing photos, or try a sample house</span></span>' + icon("arrowRight", "sm") + "</button>" +
      '<button class="step" type="button" data-step-action="look"><span class="step-n">02</span><span class="step-txt"><b class="step-t">Pick a look</b><span class="step-d">Apply Twilight, HDR, Sky Replace, or a video preset</span></span>' + icon("arrowRight", "sm") + "</button>" +
      '<a class="step" href="#/library"><span class="step-n">03</span><span class="step-txt"><b class="step-t">Deliver</b><span class="step-d">Review Before / After, save to My Library, export or share</span></span>' + icon("arrowRight", "sm") + "</a>" +
      "</div></section>";
  }
  function bindSteps(el) {
    if (!el) return;
    el.querySelectorAll("[data-step-action]").forEach((b) => b.addEventListener("click", () => {
      const a = b.getAttribute("data-step-action");
      if (a === "upload") { AH.openUploadModal({}); return; }
      if (a === "look") { const bs = document.querySelector(".browse"); if (bs) bs.scrollIntoView(); }
    }));
  }
  const DRAG_CUE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 7-5 5 5 5"/><path d="m15 7 5 5-5 5"/></svg>';
  function bindTry(hero) {
    const frame = hero.querySelector("#heroFrame"), link = hero.querySelector("#tryTool");
    let cmp = null, busy = 0, goal = 50, at = 50, raf = 0;
    // a small "Drag to compare" pill rides above the handle until the visitor drags or taps the slider
    const addCue = (c) => {
      const handle = c && c.el ? c.el.querySelector(".cmp-handle") : null;
      if (!handle || handle.querySelector(".cmp-dragcue")) return;
      const cue = document.createElement("span");
      cue.className = "cmp-dragcue";
      cue.setAttribute("aria-hidden", "true");
      cue.innerHTML = DRAG_CUE + "Drag to compare";
      handle.appendChild(cue);
      const hide = () => hero.classList.add("dragged");
      c.el.addEventListener("pointerdown", hide, { once: true });
      c.el.addEventListener("keydown", hide, { once: true });
    };
    const show = async (i, play) => {
      const t = TRY[i].t, mine = ++busy;
      tryAt = i;
      hero.querySelectorAll("[data-try]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.try) === i));
      link.href = "#/t/" + encodeURIComponent(t.id);
      link.innerHTML = '<span class="hero-tool-txt"><b>Open this tool</b><span class="hero-tool-by">' + esc(t.title) + " by " + esc(t.creator) + "</span></span>" + icon("arrowRight", "sm");
      frame.innerHTML = AH.compareHTML({ before: t.before, after: t.after, alt: t.title + " result", beforeAlt: "The original photo", eager: true, pos: play && !AH.still() ? 100 : 50 });
      cmp = AH.initCompare(frame);
      addCue(cmp);
      if (play && !AH.still()) {
        const fx = AH.bits(cmp.el, { from: t.before });
        await fx.ready;
        cmp.set(0);
        await fx.settle(t.after);
        if (mine !== busy || !frame.contains(cmp.el)) return;
        cmp.animateTo(0, 50, 900);
        await new Promise((ok) => setTimeout(ok, 950));
      }
      if (mine === busy) busy = 0;
    };
    // with a mouse, the line between before and after follows the pointer across the photo
    const glide = () => {
      raf = 0;
      if (busy || !hero.isConnected) return;
      at += (goal - at) * 0.16;
      cmp.set(at);
      if (Math.abs(goal - at) > 0.1) raf = requestAnimationFrame(glide);
    };
    const follow = (to) => {
      if (busy || !cmp) return;
      goal = to;
      if (!raf) { at = parseFloat(cmp.el.style.getPropertyValue("--pos")); raf = requestAnimationFrame(glide); }
    };
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || e.buttons || e.target.closest(".hero-in > *, .hero-scroll")) return;
      const r = frame.getBoundingClientRect();
      follow(((e.clientX - r.left) / r.width) * 100);
    });
    hero.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") follow(50); });
    const scrollBtn = hero.querySelector("#heroScroll");
    if (scrollBtn) scrollBtn.addEventListener("click", () => {
      const stage = document.querySelector(".scene");
      if (stage) stage.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    hero.querySelectorAll("[data-try]").forEach((b) => b.addEventListener("click", () => show(Number(b.dataset.try), true)));
    const upBtn = hero.querySelector("#heroUpload");
    if (upBtn) upBtn.addEventListener("click", () => AH.openUploadModal({}));
    const browseBtn = hero.querySelector("#heroBrowse");
    if (browseBtn) browseBtn.addEventListener("click", () => { const bs = document.querySelector(".browse"); if (bs) bs.scrollIntoView(); });
    // property photos dropped on the hero open the batch upload modal with those files picked
    AH.dropZone(frame, (files) => { if (files.length) AH.openUploadModal({ files: files }); });
    show(tryAt, !tryPlayed);
    tryPlayed = true;
  }

  let tagsOpen = false;
  // The All tab opens with two compact rows per section (8 cards) behind a Show all toggle.
  // The state resets whenever the list context (tab, tag, search, sort) changes.
  const HOME_CAP = 8;
  const PIN_VIDEO_ID = "clip-five-shot-sunlit-architecture-montage";
  let sectionExpanded = { photo: false, video: false };
  let homeListKey = "";
  V.home = function (root) {
    const q = AH.query();
    const kind = ["models", "photo", "templates", "video"].includes(q.kind) ? q.kind : "all";
    const tag = q.tag || "";
    const sort = q.sort || "top";
    const search = q.q || "";
    const tagsShown = !!tag || tagsOpen;
    const listKey = [kind, tag, search, sort].join("|");
    if (listKey !== homeListKey) { homeListKey = listKey; sectionExpanded = { photo: false, video: false }; }
    const capped = kind === "all" && !tag && !search;
    const counts = kindCounts();
    const baseList = AH.toolsList.filter((t) => kind === "all" || t.kind === kind);
    const tags = tagsFor(baseList).filter(([c], i) => i < 12 || c === tag);

    let list = baseList.filter((t) => {
      if (tag && !(t.categories || []).includes(tag)) return false;
      if (search) {
        const hay = [t.title, t.summary, t.creator, (t.categories || []).join(" ")].join(" ").toLowerCase();
        if (hay.indexOf(search.toLowerCase()) < 0) return false;
      }
      return true;
    });
    if (sort === "top") list = list.slice().sort((a, b) => (b.rating || 0) * Math.log((b.ratingCount || 5) + 5) - (a.rating || 0) * Math.log((a.ratingCount || 5) + 5));
    else if (sort === "used") list = list.slice().sort((a, b) => (b.feedCount || 0) - (a.feedCount || 0) || (b.rating || 0) - (a.rating || 0));
    else if (sort === "az") list = list.slice().sort((a, b) => a.title.localeCompare(b.title));

    const qs = (obj) => "#/" + AH.param(Object.assign({ kind, tag, q: search, sort }, obj));
    const tabLink = (k, label) => '<a href="' + qs({ kind: k === "all" ? "" : k, tag: "" }) + '" class="' + (kind === k ? "active" : "") + '">' + label + " <em>" + counts[k] + "</em></a>";

    // The All tab shows two uniform grids: Photo (models + presets) above Video (templates + presets).
    const isVideoTool = (t) => t.kind === "video" || t.kind === "templates";
    const gridHTML = (items, attrs) => '<div class="grid-tools"' + (attrs || "") + ">" + items.map(cardHTML).join("") + "</div>";
    const sectionLink = (k, label) => '<a href="' + qs({ kind: k }) + '">' + label + icon("arrowRight", "sm") + "</a>";
    const sectionHTML = (key, title, items, links) => {
      const total = items.length, open = !!sectionExpanded[key];
      const shown = capped && !open && total > HOME_CAP ? items.slice(0, HOME_CAP) : items;
      const more = capped && total > HOME_CAP
        ? '<div class="tsection-more"><button class="btn more-btn" type="button" data-more="' + key + '" aria-expanded="' + open + '" aria-controls="grid-' + key + '">' +
          icon(open ? "up" : "chevronDown", "sm") + "<span>" + (open ? "Show less" : "Show all " + total + " " + title + " tools") + "</span></button></div>"
        : "";
      return '<section class="tsection" data-section="' + key + '" data-count="' + total + '" data-shown="' + shown.length + '" aria-label="' + title + ' tools">' +
        '<div class="tsection-head"><h2 class="tsection-title">' + title + ' <span class="tsection-count">' + total + "</span></h2>" +
        '<div class="tsection-links">' + links + "</div></div>" +
        gridHTML(shown, ' id="grid-' + key + '" data-grid="' + key + '"') +
        more +
        "</section>";
    };
    let listHTML = "";
    if (list.length) {
      if (kind === "all") {
        const photoList = list.filter((t) => !isVideoTool(t));
        let videoList = list.filter(isVideoTool);
        // On the default All view the brief's headline video example stays in the first 8 video cards.
        // Every other video item keeps its sorted position.
        if (sort === "top" && !search && !tag) {
          const at = videoList.findIndex((t) => t.id === PIN_VIDEO_ID);
          if (at > 0) videoList = [videoList[at]].concat(videoList.slice(0, at), videoList.slice(at + 1));
        }
        listHTML = '<div class="grid-sections" id="toolGrid">' +
          (photoList.length ? sectionHTML("photo", "Photo", photoList, sectionLink("models", "View Photo Models") + sectionLink("photo", "View Photo Presets")) : "") +
          (videoList.length ? sectionHTML("video", "Video", videoList, sectionLink("templates", "View Video Templates") + sectionLink("video", "View Video Presets")) : "") +
          "</div>";
      } else {
        listHTML = gridHTML(list, ' id="toolGrid"');
      }
    }

    const browseHTML =
      '<section class="browse" aria-label="All tools" tabindex="-1">' +
      '<div class="browse-bar">' +
      '<div class="seg" role="tablist" aria-label="Tool categories">' +
      tabLink("all", "All") + tabLink("models", "Photo Models") + tabLink("photo", "Photo Presets") + tabLink("templates", "Video Templates") + tabLink("video", "Video Presets") +
      "</div>" +
      '<form class="search" id="homeSearch" role="search">' + icon("search") +
      '<input type="search" name="q" placeholder="Search looks or creators" value="' + esc(search) + '" aria-label="Search tools">' +
      '<button class="btn sm" type="submit">Search</button></form>' +
      '<div class="browse-sort">' +
      '<button class="btn sm filters-btn' + (tag ? " on" : "") + '" type="button" id="homeFilters" aria-expanded="' + tagsShown + '" aria-controls="homeTags">' + icon("filter", "sm") + "<span>Filters</span>" +
      (tag ? '<em class="filters-tag">' + esc(tag) + "</em>" : "") + "</button>" +
      '<span class="muted" style="font-size:12.5px">' + list.length + " tools</span>" +
      '<select class="select" id="homeSort" aria-label="Sort tools">' +
      '<option value="top"' + (sort === "top" ? " selected" : "") + ">Highest rated</option>" +
      '<option value="used"' + (sort === "used" ? " selected" : "") + ">Most used</option>" +
      '<option value="az"' + (sort === "az" ? " selected" : "") + ">A to Z</option>" +
      "</select></div></div>" +
      '<div class="tagwrap' + (tagsShown ? " open" : "") + '" id="homeTagsWrap"><div class="tagwrap-in">' +
      '<div class="tagrow" id="homeTags" role="group" aria-label="Filter by look">' +
      '<a class="chip chip-btn ' + (!tag ? "active" : "") + '" href="' + qs({ tag: "" }) + '">All looks</a>' +
      tags.map(([c, n]) => '<a class="chip chip-btn ' + (tag === c ? "active" : "") + '" href="' + qs({ tag: c }) + '">' + esc(c) + " <span style=\"opacity:.6\">" + n + "</span></a>").join("") +
      "</div></div></div>" +
      listHTML +
      (list.length ? "" : '<div class="empty"><h3>No tools match that search</h3><p>Try a different word, or clear the filters.</p><a class="btn" href="#/?sort=top">Clear filters</a></div>') +
      "</section>";
    // changing a filter redraws the list only, so the try-out keeps its place
    const old = root.querySelector(".browse");
    if (old) old.outerHTML = browseHTML;
    else {
      root.innerHTML = tryHTML() + stepsHTML() + AH.sceneHTML() + browseHTML;
      bindTry(root.querySelector(".hero"));
      bindSteps(root.querySelector(".steps"));
      AH.initScene(root.querySelector(".scene"));
      root.querySelectorAll("[data-tools]").forEach((a) => a.addEventListener("click", (e) => {
        e.preventDefault();
        const list = root.querySelector(".browse");
        list.scrollIntoView();
        list.focus({ preventScroll: true });
      }));
    }

    bindToolHover(root);
    AH.hydrateLazy(root);
    root.querySelectorAll("[data-more]").forEach((btn) => btn.addEventListener("click", () => {
      const key = btn.dataset.more;
      sectionExpanded[key] = !sectionExpanded[key];
      const open = sectionExpanded[key];
      V.home(root);
      const next = root.querySelector('[data-more="' + key + '"]');
      if (!next) return;
      next.focus({ preventScroll: true });
      if (!open) next.scrollIntoView({ block: "nearest", behavior: "instant" });
    }));
    const filtersBtn = root.querySelector("#homeFilters"), tagsWrap = root.querySelector("#homeTagsWrap");
    if (filtersBtn && tagsWrap) filtersBtn.addEventListener("click", () => {
      const open = !tagsWrap.classList.contains("open");
      tagsWrap.classList.toggle("open", open);
      tagsOpen = open;
      filtersBtn.setAttribute("aria-expanded", String(open));
    });
    const form = root.querySelector("#homeSearch");
    if (form) form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = form.querySelector("input").value.trim();
      location.hash = "#/" + AH.param({ kind, tag, q: val, sort });
    });
    const sel = root.querySelector("#homeSort");
    if (sel) sel.addEventListener("change", () => { location.hash = "#/" + AH.param({ kind, tag, q: search, sort: sel.value }); });
  };

  // ---------------------------------------------------------------- TOOL
  function slotFromPort(p, i, sampleInputs, timeline) {
    const si = sampleInputs[i] || {};
    const tr = timeline ? timeline.filter((s) => s[0] === i).map((s) => [s[1], s[2]]) : si.tr;
    return {
      label: p.label || "Photo", kind: p.kind || "photo",
      hint: p.hint || p.instruction || "", instruction: p.instruction || "",
      example: si.src || p.example || "", tr: tr && tr.length ? tr : null, user: null,
    };
  }

  function buildSlots(tool, post) {
    const m = post && post.media ? post.media : null;
    const one = (label, instruction, example) => [{ label, kind: "photo", hint: instruction, instruction, example, tr: null, user: null }];
    if (tool.kind === "models" || tool.kind === "photo") {
      const req = (tool.requirements && tool.requirements[0]) || (tool.ports && tool.ports[0] && tool.ports[0].instruction) || "A sharp, well lit photo of the space.";
      return one("Your photo", req, (m && m.inputs && m.inputs[0] && m.inputs[0].src) || tool.before || tool.after || tool.poster);
    }
    if (tool.ports && tool.ports.length) {
      const inputs = m && m.inputs && m.inputs.length ? m.inputs : (tool.sample && tool.sample.inputs) || [];
      const timeline = m ? m.tl || null : (tool.sample && tool.sample.timeline) || null;
      const ports = tool.ports.concat(m ? inputs.slice(tool.ports.length).map((x, i) => ({ label: "Photo " + (tool.ports.length + i + 1) })) : []);
      return ports.map((p, i) => slotFromPort(p, i, inputs, timeline));
    }
    return one("Your photo", (tool.requirements && tool.requirements[0]) || "A property photo like the example.",
      (m && m.inputs && m.inputs[0] && m.inputs[0].src) || tool.poster || tool.before || tool.after || "");
  }

  // The example the stage plays before anyone uploads: the shared post's video, or the creator's.
  function exampleMedia(tool, post) {
    if (post) return AH.mediaOf(post);
    const s = tool.sample || {}, tl = s.timeline || null;
    return { src: tool.video, poster: tool.poster, timeline: tl, inputs: s.inputs || [], duration: s.duration || (tl && tl.length ? tl[tl.length - 1][2] : 0), outs: tool.outs || null };
  }

  const NOUN = { photo: "photo", video: "clip", audio: "track" };
  const ACCEPT = { photo: "image/*", video: "video/*", audio: "audio/*" };
  // Uploads and results per tool for this visit, so Back from Publish does not lose them.
  const sessions = {};

  V.tool = function (root, params) {
    const tool = AH.tool(params.id);
    if (!tool) {
      root.innerHTML = '<div class="empty"><h1>Tool not found</h1><p>This link may have moved.</p><a class="btn" href="#/create">Browse all tools</a></div>';
      return;
    }
    const q = AH.query();
    const found = q.recreate ? AH.feedItem(q.recreate) || AH.assetItem(q.recreate) : null;
    const post = found && found.kind !== "shoot" && found.toolId === tool.id ? found : null;
    const isVideo = tool.kind === "video" || tool.kind === "templates";
    const isTemplate = tool.inputMode === "shoot";
    const looksList = !isVideo && (tool.variants || []).length > 1 ? tool.variants : [];
    // the kit repeats some look names within one model, so number the repeats
    const lookName = (v, i) => { const name = (x) => x.label || x.title, n = looksList.slice(0, i).filter((x) => name(x) === name(v)).length; return name(v) + (n ? " " + (n + 1) : ""); };
    const key = tool.id + "|" + (post ? post.id : "");
    const kept = sessions[key];
    const state = kept && (kept.files.length || kept.slots.some((s) => s.user)) ? kept
      : (sessions[key] = { slots: isTemplate ? [] : buildSlots(tool, post), files: [], look: post ? -1 : 0, result: null, dirty: false, rendering: false });
    state.rendering = false;
    const slots = state.slots;
    const base = isVideo ? exampleMedia(tool, post) : null;
    const need = isTemplate ? tool.inputCount || base.inputs.length || 12 : slots.length;
    const noun = isTemplate || slots.every((s) => s.kind === "photo") ? "photo" : slots.length === 1 ? NOUN[slots[0].kind] : "file";
    const addLabel = need > 1 ? "Choose " + need + " " + noun + "s" : "Choose a " + noun;
    const ownCount = () => (isTemplate ? state.files.length : slots.filter((s) => s.user).length);

    // ---------- what the stage shows ----------
    function pair() {
      const v = looksList[state.look];
      if (v) return { before: v.before || tool.before, after: v.after || tool.after, alt: v.title };
      if (post) { const m = AH.mediaOf(post); return { before: m.before, after: m.after, alt: tool.title }; }
      return { before: tool.before, after: tool.after || tool.poster, alt: tool.title };
    }
    function stageMedia() {
      const r = state.result;
      if (!r || !r.mine) return base;
      if (r.clip) return { src: r.clip.url, poster: r.clip.poster, duration: r.clip.dur, timeline: null, inputs: [] };
      const own = r.own || [];
      const inputs = base.inputs.map((x, i) => (own[i] ? { src: own[i], alt: x.alt } : x));
      return Object.assign({}, base, { own: r.own, audio: r.audio, inputs, poster: own.find(Boolean) || base.poster });
    }
    function snapshot() {
      const r = { mine: ownCount() > 0 };
      if (!r.mine) return r;
      if (isTemplate) r.own = Array.from({ length: base.timeline ? need : state.files.length }, (_, i) => state.files[i % state.files.length].url);
      else if (!isVideo) r.photo = slots[0].user.url;
      else {
        const own = slots.map((s) => (s.user && s.kind === "photo" ? s.user.url : null));
        if (own.some(Boolean)) r.own = own;
        slots.forEach((s) => { if (s.user && s.kind === "audio") r.audio = s.user.url; if (s.user && s.kind === "video") r.clip = s.user; });
      }
      return r;
    }
    function resultNote() {
      const r = state.result;
      if (!r || !r.mine) return "";
      if (r.clip) return "Demo preview: your clip plays as shot. The effect runs in the real tool.";
      if (!isVideo) return /stag|clutter|remove|re-edit/i.test(tool.title + tool.id) ? "Demo preview: color only. Adding or removing objects happens in the real tool." : "Demo preview: color is estimated from this tool's example.";
      if (isTemplate) return "Demo preview: your photos on this tour" + (base.timeline ? "'s real cut times." : ", with even cuts.");
      return "Demo preview: your " + (ownCount() < need ? "files in their cuts, the example in the rest." : "files in every cut, with simulated camera moves.");
    }
    const badgeText = () => (state.result ? (state.result.mine ? "Your preview" : "Example result") : post ? "Original post" : "Example");
    function stageHTML() {
      const badge = '<span class="stage-badge">' + badgeText() + "</span>";
      if (!isVideo) {
        const p = pair(), r = state.result;
        const before = r && r.photo ? r.photo : p.before, after = r && r.photo ? r.graded : p.after;
        const two = before && before !== after;
        return badge + AH.compareHTML({ before: two ? before : null, after, alt: p.alt, eager: true, pos: two ? 50 : null });
      }
      const m = stageMedia();
      return badge + AH.playerHTML(m);
    }

    // ---------- the two buttons, shared by the desktop panel and the phone bar ----------
    function actions() {
      const add = { label: addLabel, run: pickFiles }, own = ownCount(), left = need - own, r = state.result;
      if (r && !state.dirty) return r.mine ? [{ label: "Publish", run: publish }, { label: "Share", run: shareTool }] : [add, { label: "Publish", run: publish }];
      if (own) return [{ label: "Generate", run: generate }, left > 0 ? { label: "Add " + left + " more", run: pickFiles } : null];
      return [add, { label: post ? (noun === "photo" ? "Use their photo" + (need > 1 ? "s" : "") : "Use theirs") : "Try the example", run: generate }];
    }
    function drawActions() {
      const list = actions();
      root.querySelectorAll("[data-actions]").forEach((host) => {
        host.innerHTML = "";
        list.forEach((a, i) => {
          if (!a) return;
          const b = document.createElement("button");
          b.type = "button";
          b.className = "btn " + (i ? "second" : "primary");
          b.textContent = state.rendering && !i ? "Rendering" : a.label;
          b.disabled = state.rendering;
          b.addEventListener("click", a.run);
          host.appendChild(b);
        });
      });
      root.querySelector("#simNote").textContent = resultNote();
    }

    // ---------- markup ----------
    const savedTool = AH.lib.isSavedTool(tool.id);
    const byline = '<p class="byline"><span>by <button class="linkish" type="button" data-follow-name="' + esc(tool.creator) + '" title="Follow ' + esc(tool.creator) + '">' + esc(tool.creator) + "</button></span>" +
      (tool.ratingCount ? '<span class="stars">' + icon("star", "sm") + (Math.round(tool.rating * 10) / 10).toFixed(1) + " (" + tool.ratingCount + ")</span>" : "") +
      '<button class="tool-save' + (savedTool ? " on" : "") + '" type="button" data-save-tool="' + esc(tool.id) + '" data-save-off="Save this tool to My Library" aria-pressed="' + (savedTool ? "true" : "false") + '" aria-label="' + (savedTool ? "Remove from Saved tools" : "Save this tool to My Library") + '">' + icon("bookmark", "sm") + '<span data-save-label>' + (savedTool ? "Saved" : "Save") + "</span></button></p>";
    const guide = isTemplate || !(tool.ports || []).length || !isVideo
      ? (tool.requirements || []).map((r) => "<li>" + esc(r) + "</li>")
      : slots.filter((s) => s.instruction).map((s) => "<li><b>" + esc(s.label) + ".</b> " + esc(s.instruction) + "</li>");
    const cost = tool.credits ? tool.credits + " credit" + (tool.credits > 1 ? "s" : "") : "Free";
    const time = isTemplate ? "about 40 seconds" : isVideo ? "about 15 seconds" : "about 8 seconds";
    const relatedAll = AH.toolFeed(tool.id), feedCount = relatedAll.length;
    AH.postOrder = relatedAll.map((x) => x.id);
    const target = post ? post.id : relatedAll[0] ? relatedAll[0].id : null;

    root.innerHTML =
      '<div class="tool-top">' +
      '<a class="crumb" href="#/' + AH.param({ kind: tool.kind }) + '">' + icon("arrowLeft", "sm") + " All " + AH.KIND_PLURAL[tool.kind] + "</a>" +
      '<h1 class="display">' + esc(tool.title) + "</h1>" + byline +
      '<p class="lede">' + esc(tool.summary || "") + "</p></div>" +

      '<div class="tool-grid">' +
      '<section class="stage-col" aria-label="Result">' +
      '<div class="card stage" id="stage"><div class="stage-hold" id="stageHold">' + stageHTML() + "</div>" +
      (looksList.length ? '<div class="looks" role="group" aria-label="Looks">' + looksList.map((v, i) => '<button class="look ' + (i === state.look ? "active" : "") + '" data-look="' + i + '" type="button">' + esc(lookName(v, i)) + "</button>").join("") + "</div>" : "") +
      '<div class="stage-foot"><p class="simnote" id="simNote" role="status"></p>' +
      '<div class="stage-tools">' +
      '<button class="iconbtn" data-stage="like" type="button" aria-label="Like">' + icon("heart") + "</button>" +
      '<button class="iconbtn save" data-stage="save" type="button" aria-label="Save">' + icon("bookmark") + "</button>" +
      '<button class="iconbtn" data-stage="share" type="button" aria-label="Share">' + icon("share") + "</button></div></div></div>" +
      ((tool.categories || []).length ? '<div class="tagchips">' + tool.categories.slice(0, 4).map((c) => '<a class="chip chip-btn" href="#/' + AH.param({ kind: tool.kind, tag: c }) + '">' + esc(c) + "</a>").join("") + "</div>" : "") +
      "</section>" +

      '<aside class="make-col"><div class="card make" id="make">' +
      (need > 1 ? '<h2 class="make-title">' + need + " " + noun + "s" + (isTemplate ? " from one listing" : ", in this order") + "</h2>" : "") +
      (post ? '<div class="recreate-bar">' + AH.avatarHTML(post.author) + "<span>Recreating <b>" + esc(post.title) + "</b> by " + esc(post.author) + "</span></div>" : "") +
      '<div class="slots" id="slots"></div>' +
      '<div class="actions" data-actions></div>' +
      '<p class="make-foot">' + cost + ", " + time + ". Files stay on this device.</p>" +
      (guide.length ? '<details class="tool-notes"><summary>Photo guide</summary><ul class="reqs">' + guide.join("") + "</ul></details>" : "") +
      '<input type="file" id="multi" hidden' + (need > 1 ? " multiple" : "") + ' accept="' + (isTemplate ? "image/*" : Array.from(new Set(slots.map((s) => ACCEPT[s.kind]))).join(",")) + '">' +
      "</div></aside>" +

      '<section class="madewith"><div class="sec-head"><h2>Made with this tool</h2><a href="#/feed?tool=' + encodeURIComponent(tool.id) + '&time=all">See all ' + feedCount + "</a></div>" +
      '<div class="mw-strip">' + relatedAll.slice(0, 10).map(AH.miniCardHTML).join("") + "</div></section>" +
      "</div>" +
      '<div class="mobar" id="mobar" data-actions></div>';

    const stageEl = root.querySelector("#stage"), stageHold = root.querySelector("#stageHold");
    const slotsEl = root.querySelector("#slots"), multi = root.querySelector("#multi");
    let compareApi = null, playerApi = null;

    function markHot(i) { slotsEl.querySelectorAll(".slot").forEach((s) => s.classList.toggle("hot", Number(s.dataset.i) === i)); }
    function bindStage() {
      if (!isVideo) { compareApi = AH.initCompare(stageHold, { animate: !state.result && !post }); return; }
      const m = stageMedia();
      playerApi = AH.initPlayer(stageHold, { timeline: m.timeline, duration: m.duration, own: m.own, audio: m.audio, autoplay: true, onActive: (i) => { if (slots.length > 1) markHot(i); } });
    }
    function drawStage() {
      const old = playerApi && playerApi.video;
      if (old) old.pause();
      stageHold.innerHTML = stageHTML();
      bindStage();
    }

    // ---------- inputs ----------
    function slotHTML(s, i) {
      const src = s.user ? s.user.url : s.example;
      const thumb = s.kind === "photo" ? '<img src="' + esc(src) + '" alt="">'
        : s.kind === "video" ? '<video src="' + esc(src) + '" muted playsinline preload="metadata"></video>'
        : '<span class="audio-ic">' + icon("wave") + "</span>";
      const cue = s.tr ? '<button class="cue" type="button" data-act="seek" aria-label="Show ' + esc(s.label) + ' in the video">' + AH.fmtCue(s.tr[0][0], base.duration) + "</button>" : "";
      const up = s.user && i > 0 && slots[i - 1].kind === s.kind ? '<button class="slot-ic" type="button" data-act="up" aria-label="Move up to ' + i + '">' + icon("up", "sm") + "</button>" : "";
      return '<div class="slot' + (s.user ? " user" : "") + '" data-i="' + i + '">' +
        '<button class="slot-thumb" type="button" data-act="add" aria-label="' + (s.user ? "Replace " : "Add ") + esc(s.label) + '">' + thumb + (slots.length > 1 ? '<span class="slot-num">' + (i + 1) + "</span>" : "") + "</button>" +
        '<div class="slot-info"><div class="slot-title">' + esc(s.label) + "</div>" +
        '<div class="slot-hint">' + (s.user ? esc(s.user.name) : esc(s.hint)) + "</div></div>" +
        '<div class="slot-actions">' + cue + up +
        (s.user ? '<button class="slot-ic" type="button" data-act="clear" aria-label="Remove your file">' + icon("close", "sm") + "</button>" : '<button class="slot-act" type="button" data-act="add" aria-hidden="true" tabindex="-1">Add</button>') +
        '</div><input type="file" hidden accept="' + ACCEPT[s.kind] + '"></div>';
    }
    function templateHTML() {
      const n = state.files.length, ex = base.inputs, shown = 11;
      const more = (n || ex.length) - shown;
      const tiles = n
        ? state.files.slice(0, shown).map((f, i) => '<span class="tile yours"><img src="' + esc(f.url) + '" alt=""><button type="button" data-act="drop" data-i="' + i + '" aria-label="Remove photo ' + (i + 1) + '">' + icon("close", "sm") + "</button></span>")
        : ex.slice(0, shown).map((x) => '<span class="tile"><img src="' + esc(x.src) + '" alt="" loading="lazy"></span>');
      const hint = !n ? "Mix rooms and exteriors. The tour picks the cuts." : n < need ? need - n + " more fills the tour. Until then we repeat yours." : "You have enough for the full tour.";
      return '<div class="shootslot"><div class="top"><b class="count' + (n >= need ? " full" : "") + '">' + n + " of " + need + "</b><span>" + hint + "</span>" +
        (n ? '<button class="linkish" type="button" data-act="reset">Clear</button>' : "") + "</div>" +
        '<div class="tiles"><button class="tile add" type="button" data-act="multi" aria-label="Add photos">' + icon("plus") + "</button>" + tiles.join("") + (more > 0 ? '<span class="tile more">+' + more + "</span>" : "") + "</div></div>";
    }
    function drawSlots() {
      slotsEl.innerHTML = isTemplate ? templateHTML() : slots.map(slotHTML).join("");
      if (slots.length > 1 && playerApi) markHot(playerApi.getActive());
    }
    function changed() { if (state.result) state.dirty = true; drawSlots(); drawActions(); }
    function pickFiles() { multi.click(); }

    async function place(files, at) {
      let added = 0, failed = "", spare = 0;
      if (files.length > 6) AH.toast("Adding " + files.length + " photos", "upload");
      for (const f of files) {
        const kind = f.type.indexOf("video/") === 0 ? "video" : f.type.indexOf("audio/") === 0 ? "audio" : "photo";
        const slot = isTemplate ? null : at != null ? slots[at] : slots.find((s) => !s.user && s.kind === kind) || (need === 1 ? slots[0] : null);
        if (isTemplate ? state.files.length >= need || kind !== "photo" : !slot || slot.kind !== kind) { spare++; continue; }
        try {
          const read = await AH.readFile(f);
          if (isTemplate) state.files.push(read); else slot.user = read;
          added++;
        } catch (e) { failed = e.message; }
      }
      if (!root.contains(slotsEl)) return;
      if (added) changed();
      if (failed) AH.toast(failed, "info");
      else if (spare) AH.toast(added ? "Added " + added + ". This tool takes " + need + "." : "That file type does not fit here", "info");
      else if (need > 1) AH.toast(added === 1 ? "Photo added" : added + " added in order. Use the arrows to reorder.", "check");
      return added;
    }

    slotsEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]"), row = e.target.closest(".slot");
      const act = b ? b.dataset.act : row ? "add" : "";
      if (e.target.matches("input") || !act) return;
      if (act === "multi") return pickFiles();
      if (act === "reset") { state.files = []; return changed(); }
      if (act === "drop") { state.files.splice(Number(b.dataset.i), 1); return changed(); }
      const i = Number(row.dataset.i);
      if (act === "add") return row.querySelector("input").click();
      if (act === "clear") { slots[i].user = null; return changed(); }
      if (act === "up") { const t = slots[i - 1].user; slots[i - 1].user = slots[i].user; slots[i].user = t; return changed(); }
      if (act === "seek" && playerApi) { playerApi.pause(); playerApi.seekToInput(i); stageEl.scrollIntoView({ block: "nearest" }); }
    });
    slotsEl.addEventListener("change", (e) => { const row = e.target.closest(".slot"); if (row && e.target.files.length) place(Array.from(e.target.files).slice(0, 1), Number(row.dataset.i)); });
    slotsEl.addEventListener("pointerover", (e) => { const row = e.target.closest(".slot"); if (playerApi && row && e.pointerType === "mouse") playerApi.highlight(Number(row.dataset.i)); });
    slotsEl.addEventListener("pointerleave", () => { if (playerApi) playerApi.highlight(null); });
    multi.addEventListener("change", () => { const f = Array.from(multi.files); multi.value = ""; if (f.length) place(f); });
    AH.dropZone(root.querySelector("#make"), (files, e) => {
      const row = e.target.closest(".slot");
      place(files, row && files.length === 1 ? Number(row.dataset.i) : null);
    });

    // ---------- generate, publish, share ----------
    async function generate() {
      if (state.rendering) return;
      state.rendering = true;
      const next = snapshot(), p = isVideo ? null : pair();
      drawActions();
      if (playerApi) playerApi.pause();
      const r = stageEl.getBoundingClientRect();
      const seen = Math.min(r.bottom, innerHeight - 60) - Math.max(r.top, 60);
      if (seen < 0.75 * Math.min(r.height, innerHeight - 120)) stageEl.scrollIntoView({ block: "start" });
      const shot = () => stageHold.querySelector(".cmp, .cmp-solo, .player");
      const start = isVideo ? (next.own || []).find(Boolean) || (base.inputs[0] && base.inputs[0].src) || base.poster : next.photo || p.before || p.after;
      const fx = AH.bits(shot(), { from: start });
      const overlay = document.createElement("div");
      overlay.className = "stage-render";
      overlay.setAttribute("role", "status");
      overlay.innerHTML = "<b>" + (isTemplate ? "Building your tour" : isVideo ? "Rendering your video" : "Rendering your photo") + "</b>";
      stageHold.appendChild(overlay);
      let failed = "";
      const work = next.photo ? AH.previewLook(next.photo, p.before, p.after).then((u) => { next.graded = u; }).catch((e) => { failed = e.message; }) : null;
      await Promise.all([work, new Promise((done) => setTimeout(done, isVideo ? 1700 : 1150))]);
      state.rendering = false;
      if (failed) { fx.stop(); if (root.contains(stageHold)) { overlay.remove(); drawActions(); AH.toast(failed, "info"); } return; }
      state.result = next;
      state.dirty = false;
      const first = AH.markGenerated(tool.id);
      if (!root.contains(stageHold)) return fx.stop(); // left the page while it rendered
      drawStage();
      drawActions();
      if (first) AH.toast("+10 XP, first render with this tool", "check");
      const el = shot();
      fx.attach(el);
      if (compareApi) compareApi.set(0);
      if (playerApi) playerApi.pause();
      await fx.settle(isVideo ? stageMedia().poster : next.graded || p.after);
      if (!stageHold.contains(el)) return;
      if (compareApi) compareApi.animateTo(0, 50, 950);
      if (playerApi && !AH.still()) playerApi.autoplay();
    }
    function publish() {
      const r = state.result, m = isVideo ? stageMedia() : null, p = isVideo ? null : pair();
      const media = isVideo
        ? { src: m.src, poster: m.poster || "", dur: m.duration || 0, tl: m.timeline, inputs: m.inputs, own: m.own || null, audio: m.audio || null }
        : r.photo ? { src: r.graded, inputs: [{ src: r.photo }] } : { src: p.after, inputs: p.before && p.before !== p.after ? [{ src: p.before }] : [] };
      media.sim = r.mine;
      AH.draft = { toolId: tool.id, kind: isVideo ? "video" : "photo", media, name: r.mine ? "Your " + tool.title + " result" : "The example result" };
      location.hash = "#/publish?tool=" + encodeURIComponent(tool.id) + "&from=result";
    }
    function shareTool() {
      const kitPost = target && !AH.feedItem(target).mine ? "?recreate=" + encodeURIComponent(target) : "";
      AH.share("#/t/" + encodeURIComponent(tool.id) + (post ? kitPost : ""), tool.title + " on AutoHDR");
    }

    bindStage();
    drawSlots();
    drawActions();
    const sent = AH.handoff;
    AH.handoff = null;
    if (sent && sent.toolId === tool.id) place([sent.file]).then((added) => { if (added) generate(); });

    root.querySelectorAll("[data-look]").forEach((b) => b.addEventListener("click", async () => {
      if (state.rendering) return;
      state.look = Number(b.dataset.look);
      root.querySelectorAll("[data-look]").forEach((x) => x.classList.toggle("active", x === b));
      const r = state.result, look = state.look, p = pair();
      if (r && r.photo) {
        const url = await AH.previewLook(r.photo, p.before, p.after).catch(() => null);
        if (!url || look !== state.look || !root.contains(stageHold)) return;
        r.graded = url;
      }
      drawStage();
    }));
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => { location.hash = "#/post/" + encodeURIComponent(el.dataset.open); }));
    const likeBtn = root.querySelector('[data-stage="like"]'), saveBtn = root.querySelector('[data-stage="save"]');
    likeBtn.classList.toggle("on", !!AH.state.likes[target || tool.id]);
    saveBtn.classList.toggle("on", !!AH.state.saves[target || tool.id]);
    likeBtn.addEventListener("click", () => likeBtn.classList.toggle("on", AH.toggleLike(target || tool.id)));
    saveBtn.addEventListener("click", () => { const on = AH.toggleSave(target || tool.id); saveBtn.classList.toggle("on", on); AH.toast(on ? "Saved" : "Removed from saved", "check"); });
    root.querySelector('[data-stage="share"]').addEventListener("click", shareTool);
    root.querySelector("[data-follow-name]").addEventListener("click", () => { const on = AH.toggleFollow(tool.creator); AH.toast((on ? "Following " : "Unfollowed ") + tool.creator, "users"); });
  };

  // Small card used by "Made with this tool" and the newcomer row.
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
