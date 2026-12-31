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

  function cardHTML(t) {
    const isVideo = t.kind === "video" || t.kind === "templates";
    const hasBefore = t.kind !== "video" && t.kind !== "templates" && t.before && t.after && t.before !== t.after;
    const poster = t.poster || t.after || t.before;
    const dur = isVideo ? (t.sample && t.sample.duration) : 0;
    const rating = Math.round((t.rating || 0) * 10) / 10;
    return '<article class="tcard ' + (isVideo ? "video" : "photo") + '" data-tool="' + esc(t.id) + '">' +
      '<a class="tcard-media" href="#/t/' + encodeURIComponent(t.id) + '" aria-label="' + esc(t.title) + '">' +
      AH.lazyImg(poster, t.title) +
      (isVideo && t.video ? '<video muted loop playsinline preload="none" data-hover-src="' + esc(t.video) + '"></video>' : "") +
      (hasBefore ? '<img class="tcard-before" src="' + esc(t.before) + '" alt="" loading="lazy"><span class="tcard-before-tag">Before</span>' : "") +
      '<span class="tbadge ' + (isVideo ? "video" : "") + '">' + (isVideo ? icon("video", "sm") : icon("image", "sm")) + AH.KIND_SINGULAR[t.kind] + "</span>" +
      (rating ? '<span class="tbadge right">' + icon("star", "sm") + rating.toFixed(1) + "</span>" : "") +
      (isVideo ? '<span class="tcard-video-tag">' + icon("play", "sm") + (dur ? AH.fmtDur(dur) : "Video") + "</span>" : "") +
      "</a>" +
      '<div class="tcard-body">' +
      '<h3 class="tcard-title"><a href="#/t/' + encodeURIComponent(t.id) + '">' + esc(t.title) + "</a></h3>" +
      '<p class="tcard-sum">' + esc(t.summary || "") + "</p>" +
      '<div class="tcard-meta"><span class="tio">' + icon("sparkle", "sm") + (t.credits ? "<b>" + t.credits + " credit" + (t.credits > 1 ? "s" : "") + "</b>" : "<b>Free</b>") + " · " + esc(AH.ioLine(t)) + "</span>" +
      '<span class="tcard-creator">' + esc(t.creator) + "</span></div>" +
      "</div></article>";
  }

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

  // ---------------------------------------------------------------- HOME
  V.home = function (root) {
    const q = AH.query();
    const kind = ["models", "photo", "templates", "video"].includes(q.kind) ? q.kind : "all";
    const tag = q.tag || "";
    const sort = q.sort || "top";
    const search = q.q || "";
    const counts = kindCounts();
    const baseList = AH.toolsList.filter((t) => kind === "all" || t.kind === kind);
    const tags = tagsFor(baseList).slice(0, 12);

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

    root.innerHTML =
      '<section class="hero">' +
      '<video class="hero-video" autoplay muted loop playsinline preload="metadata" poster="brand/hero.jpg"><source src="brand/hero.mp4" type="video/mp4"></video>' +
      '<div class="hero-in">' +
      '<span class="eyebrow">Tools from the world\'s best photographers</span>' +
      "<h1>Make every listing look <em>unreal.</em></h1>" +
      '<p class="lede">Photo models, presets and video tools built by photographers you already follow. Try any look with one click, or upload your own photo.</p>' +
      '<form class="search" id="homeSearch" role="search">' + icon("search") +
      '<input type="search" name="q" placeholder="Search looks, tools or creators" value="' + esc(search) + '" aria-label="Search tools">' +
      '<button class="btn primary sm" type="submit">Browse</button></form>' +
      '<div class="hero-quick">' +
      '<a class="chip chip-btn" href="#/t/clip-five-shot-sunlit-architecture-montage">' + icon("video", "sm") + " Five Shot Montage</a>" +
      '<a class="chip chip-btn" href="#/t/preset-pink-silk">' + icon("moon", "sm") + " Twilight in one tap</a>" +
      '<a class="chip chip-btn" href="#/t/model-true">' + icon("wand", "sm") + " True HDR model</a>" +
      '<a class="chip chip-btn" href="#/feed">' + icon("feed", "sm") + " Open the Live Feed</a>" +
      "</div></div></section>" +

      '<section class="browse">' +
      '<div class="browse-bar">' +
      '<div class="seg" role="tablist" aria-label="Tool categories">' +
      tabLink("all", "All") + tabLink("models", "Photo Models") + tabLink("photo", "Photo Presets") + tabLink("templates", "Video Templates") + tabLink("video", "Video Presets") +
      "</div>" +
      '<div class="browse-sort"><span class="muted" style="font-size:12.5px">' + list.length + " tools</span>" +
      '<select class="select" id="homeSort" aria-label="Sort tools">' +
      '<option value="top"' + (sort === "top" ? " selected" : "") + ">Highest rated</option>" +
      '<option value="used"' + (sort === "used" ? " selected" : "") + ">Most used</option>" +
      '<option value="az"' + (sort === "az" ? " selected" : "") + ">A to Z</option>" +
      "</select></div></div>" +
      '<div class="tagrow">' +
      '<a class="chip chip-btn ' + (!tag ? "active" : "") + '" href="' + qs({ tag: "" }) + '">All looks</a>' +
      tags.map(([c, n]) => '<a class="chip chip-btn ' + (tag === c ? "active" : "") + '" href="' + qs({ tag: c }) + '">' + esc(c) + " <span style=\"opacity:.6\">" + n + "</span></a>").join("") +
      "</div>" +
      '<div class="grid-tools" id="toolGrid">' + (list.length ? list.map(cardHTML).join("") : "") + "</div>" +
      (list.length ? "" : '<div class="empty"><h3>No tools match that search</h3><p>Try a different word, or clear the filters.</p><a class="btn" href="#/">Clear filters</a></div>') +
      "</section>";

    bindToolHover(root);
    AH.hydrateLazy(root);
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
    let tr = null;
    if (timeline) {
      tr = timeline.filter((s) => s[0] === i).map((s) => [s[1], s[2]]);
    } else if (si.tr) tr = si.tr;
    return {
      label: p.label || "Photo",
      kind: p.kind || "photo",
      instruction: p.instruction || "",
      example: p.example || si.src || "",
      alt: si.alt && si.alt.toLowerCase() !== String(p.label || "").toLowerCase() ? si.alt : "",
      tr: tr && tr.length ? tr : null,
      user: null, userName: null, exampleBackup: p.example || si.src || "",
    };
  }

  function buildSlots(tool, post) {
    const kind = tool.kind;
    const postM = post && post.media && post.kind !== "shoot" ? post.media : null;
    if (kind === "models" || kind === "photo") {
      const req = (tool.requirements && tool.requirements[0]) || (tool.ports && tool.ports[0] && tool.ports[0].instruction) || "A sharp, well lit photo of the space.";
      const label = tool.kind === "models" ? "Your photo" : "Original photo";
      let ex = tool.before || tool.after || tool.poster;
      if (postM && postM.inputs && postM.inputs[0]) ex = postM.inputs[0].src;
      return [{ label, kind: "photo", instruction: req, example: ex, alt: "", tr: null, user: null, userName: null }];
    }
    if (tool.ports && tool.ports.length) {
      const sampleInputs = (postM && postM.inputs && postM.inputs.length ? postM.inputs : (tool.sample && tool.sample.inputs) || []);
      const timeline = (postM && postM.tl) || (tool.sample && tool.sample.timeline) || null;
      let slots = tool.ports.map((p, i) => slotFromPort(p, i, sampleInputs, timeline));
      // if the post has more inputs than ports, add generic slots
      if (postM && postM.inputs && postM.inputs.length > slots.length) {
        for (let i = slots.length; i < postM.inputs.length; i++) {
          slots.push({ label: "Photo " + (i + 1), kind: "photo", instruction: "", example: postM.inputs[i].src, alt: postM.inputs[i].alt || "", tr: timeline ? timeline.filter((s) => s[0] === i).map((s) => [s[1], s[2]]) : null, user: null, userName: null });
        }
      }
      return slots;
    }
    // single input video tool (no ports) or fallback
    const ex = (postM && postM.inputs && postM.inputs[0] && postM.inputs[0].src) || tool.poster || tool.before || tool.after || "";
    return [{ label: "Your photo", kind: "photo", instruction: (tool.requirements && tool.requirements[0]) || "Choose a property photo that matches the example.", example: ex, alt: "", tr: null, user: null, userName: null }];
  }

  function normTxt(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }

  function stageInner(tool, state) {
    const variant = state.variants && state.variants[state.variantIndex] ? state.variants[state.variantIndex] : null;
    const kind = tool.kind;
    if (kind === "models" || kind === "photo") {
      const before = (variant && variant.before) || state.before || tool.before;
      const after = (variant && variant.after) || state.after || tool.after || tool.poster;
      const alt = (variant && variant.title) || tool.title;
      const hasBefore = before && before !== after;
      return AH.compareHTML({ before: hasBefore ? before : null, after, alt, eager: true, pos: hasBefore ? 50 : null });
    }
    const m = state.stageMedia;
    let html = AH.playerHTML({ src: m.src, poster: m.poster, timeline: m.timeline, inputs: m.inputs, duration: m.duration });
    if (m.timeline && m.timeline.length) {
      const label = '<div class="filmstrip-label"><b>Where each photo lands in the video</b><span>' + m.timeline.length + " cuts · " + AH.fmtSec(m.duration || 0) + "</span></div>";
      html = html.replace('<div class="filmstrip"', label + '<div class="filmstrip"');
    }
    return html;
  }

  function stageMediaFor(tool, post, usePost) {
    if (usePost && post && post.kind === "video") {
      const m = AH.mediaOf(post);
      return { src: m.src, poster: m.poster, timeline: m.timeline, inputs: m.inputs, duration: m.duration, outs: m.outs };
    }
    const s = tool.sample || {};
    const inputs = (tool.ports || []).length && s.inputs && s.inputs.length ? s.inputs : (s.inputs || []);
    const tl = s.timeline || null;
    let dur = s.duration || (tl && tl.length ? tl[tl.length - 1][2] : 0);
    return {
      src: tool.video, poster: tool.poster, timeline: tl,
      inputs: inputs.map((i) => ({ src: i.src, alt: i.alt, tr: i.tr })),
      duration: dur, outs: tool.outs || null,
    };
  }

  V.tool = function (root, params) {
    const tool = AH.tool(params.id);
    if (!tool) {
      root.innerHTML = '<div class="empty"><h3>Tool not found</h3><p>This link may have moved.</p><a class="btn" href="#/">Browse all tools</a></div>';
      return;
    }
    const q = AH.query();
    const post = q.recreate ? AH.feedItem(q.recreate) : null;
    const isVideo = tool.kind === "video" || tool.kind === "templates";
    const isTemplate = tool.inputMode === "shoot";
    const slots = isTemplate ? [] : buildSlots(tool, post);
    const sampleInputs = (tool.sample && tool.sample.inputs) || [];
    const state = {
      tool, post, slots,
      usePost: !!(post && (post.kind === "video" || post.kind === "photo") && (post.toolId === tool.id || q.recreate)),
      generated: false,
      variantIndex: 0,
      variants: tool.variants || [],
      before: post && post.kind === "photo" && post.media && post.media.inputs && post.media.inputs[0] ? post.media.inputs[0].src : null,
      after: post && post.kind === "photo" && post.media ? post.media.src : null,
      stageMedia: null,
      template: { need: tool.inputCount || (tool.inputs && tool.inputs.length) || 12, userCount: 0, userNames: [] },
      rendering: false,
    };
    state.stageMedia = isVideo ? stageMediaFor(tool, post, state.usePost && post.kind === "video") : null;

    const originLabel = post && state.usePost ? "Original post" : "Creator example";
    const looks = state.variants.length > 1 && !isVideo
      ? '<div class="looks"><span class="lbl">Looks</span>' + state.variants.map((v, i) => '<button class="look ' + (i === state.variantIndex ? "active" : "") + '" data-look="' + i + '" type="button">' + esc(v.label || v.title) + "</button>").join("") + "</div>"
      : "";
    const twinOf = (i) => {
      const n = normTxt(slots[i].instruction);
      if (n.length < 12) return 0;
      for (let j = 0; j < i; j++) if (normTxt(slots[j].instruction) === n) return j + 1;
      return 0;
    };

    const makeSub = isTemplate
      ? "Add " + state.template.need + " photos from one listing. We preloaded the example so you can try it now."
      : (slots.length > 1
        ? "Upload the " + slots.length + " inputs in this order. We preloaded the example so you can try it now."
        : "Upload one " + (slots[0].kind === "video" ? "short clip" : slots[0].kind === "audio" ? "audio track" : "photo") + ". We preloaded the example so you can try it now.");
    const renderCost = tool.credits ? tool.credits + " credit" + (tool.credits > 1 ? "s" : "") : "Free";
    const estTime = isTemplate ? "about 40 seconds" : isVideo ? "about 15 seconds" : "about 8 seconds";

    const recreateBar = post && (q.recreate)
      ? '<div class="recreate-bar">' + AH.avatarHTML(post.author) +
        '<div><b>Recreating ' + esc(post.author) + "'s " + esc(post.title) + "</b><br>Their inputs are loaded below. Swap in yours or just render.</div></div>"
      : "";

    const relatedAll = AH.toolFeed(tool.id);
    const feedCount = relatedAll.length;
    const related = relatedAll.slice(0, 10);
    const shareTarget = post && post.id ? post.id : (relatedAll[0] ? relatedAll[0].id : null);

    const stageFootChips =
      '<div class="chips">' +
      '<span class="chip">' + icon("sparkle", "sm") + AH.ioLine(tool) + "</span>" +
      (isVideo && state.stageMedia.duration ? '<span class="chip">' + icon("clock", "sm") + AH.fmtSec(state.stageMedia.duration) + "</span>" : "") +
      (tool.credits != null ? '<span class="chip">' + renderCost + "</span>" : '<span class="chip">Free</span>') +
      (state.stageMedia && state.stageMedia.outs && state.stageMedia.outs.length ? '<span class="chip gold">+' + state.stageMedia.outs.length + " extra output" + (state.stageMedia.outs.length > 1 ? "s" : "") + "</span>" : "") +
      (feedCount ? '<a class="chip chip-btn" href="#/feed?tool=' + encodeURIComponent(tool.id) + '">See ' + feedCount + " result" + (feedCount > 1 ? "s" : "") + " →</a>" : "") +
      "</div>" +
      '<div class="stage-tools">' +
      '<button class="iconbtn" data-stage="like" title="Like" aria-label="Like">' + icon("heart") + "</button>" +
      '<button class="iconbtn save" data-stage="save" title="Save" aria-label="Save">' + icon("bookmark") + "</button>" +
      '<button class="iconbtn" data-stage="share" title="Share" aria-label="Share">' + icon("share") + "</button>" +
      "</div>";

    root.innerHTML =
      '<div class="tool-top">' +
      '<a class="crumb" href="#/' + AH.param({ kind: tool.kind === "video" || tool.kind === "templates" ? tool.kind : tool.kind }) + '">' + icon("arrowLeft", "sm") + " All " + AH.KIND_PLURAL[tool.kind] + "</a>" +
      '<div class="tool-head">' +
      '<div class="chips">' +
      '<span class="chip mint">' + AH.KIND_SINGULAR[tool.kind] + "</span>" +
      (tool.rating ? '<span class="chip">' + icon("star", "sm") + Math.round(tool.rating * 10) / 10 + ' <span class="muted">(' + (tool.ratingCount || 0) + ")</span></span>" : "") +
      (tool.dynamic ? '<span class="chip gold">' + icon("layers", "sm") + "Dynamic inputs</span>" : "") +
      '<span class="chip chip-btn" data-follow-chip="' + esc(tool.creator) + '">By ' + esc(tool.creator) + "</span>" +
      "</div>" +
      '<h1 class="display">' + esc(tool.title) + "</h1>" +
      '<p class="lede">' + esc(tool.summary || "") + "</p>" +
      "</div></div>" +

      '<div class="tool-grid">' +
      '<section class="stage-col">' +
      '<div class="card stage" id="stage">' +
      '<div class="stage-hold" id="stageHold"><span class="stage-badge">' + icon("sparkle", "sm") + '<span id="stageBadgeTxt">' + originLabel + '</span></span>' + stageInner(tool, state) + "</div>" +
      looks +
      '<div class="stage-foot">' + stageFootChips + "</div>" +
      "</div>" +
      (tool.requirements && tool.requirements.length && (isTemplate || (tool.ports || []).length === 0) && tool.kind !== "photo" && tool.kind !== "models"
        ? '<details class="tool-notes"><summary>What makes a great result</summary><ul class="reqs">' + tool.requirements.map((r) => "<li>" + icon("check", "sm") + "<span>" + esc(r) + "</span></li>").join("") + "</ul></details>"
        : "") +
      (tool.categories && tool.categories.length ? '<div class="tagchips">' + tool.categories.map((c) => '<a class="chip chip-btn" href="#/feed?tool=' + encodeURIComponent(tool.id) + '">' + esc(c) + "</a>").join("") + "</div>" : "") +
      "</section>" +

      '<aside class="make-col">' +
      '<div class="card make" id="make">' +
      '<div class="make-head"><h2>Make yours</h2><span class="chip mint">' + icon("bolt", "sm") + "Demo</span></div>" +
      '<p class="make-sub">' + esc(makeSub) + "</p>" +
      recreateBar +
      '<div class="slots" id="slots"></div>' +
      '<button class="btn primary big" id="gen" type="button">' + (state.usePost ? "Recreate this look" : (slots.length > 1 || isTemplate ? "Generate with the example" : "Try it with the example")) + "</button>" +
      '<div class="aftergen" id="aftergen" hidden>' +
      '<a class="btn" id="pubBtn" href="#/publish?tool=' + encodeURIComponent(tool.id) + '">' + icon("plus", "sm") + "Publish to Feed</a>" +
      '<button class="btn" id="shareBtn" type="button">' + icon("share", "sm") + "Share</button>" +
      "</div>" +
      '<div class="make-foot"><span>' + renderCost + " · " + estTime + " · no sign in</span>" +
      '<span class="creatorline">' + AH.avatarHTML(tool.creator) + "Made by " + esc(tool.creator) + ' <button class="followbtn" type="button" data-follow="' + esc(tool.creator) + '">Follow</button></span></div>' +
      "</div>" +
      "</aside>" +

      '<section class="madewith">' +
      '<div class="sec-head"><h2>Made with this tool</h2><a href="#/feed?tool=' + encodeURIComponent(tool.id) + '">View all ' + feedCount + " →</a></div>" +
      '<div class="mw-strip">' +
      related.map((it) => {
        const th = AH.mediaThumb(it);
        return '<button class="mw-card" type="button" data-post="' + esc(it.id) + '">' +
          '<div class="mw-thumb">' + AH.lazyImg(th.src, it.title) + (it.kind === "video" ? '<span class="play-pip">' + icon("play", "sm") + "</span>" : "") + "</div>" +
          '<div class="mw-meta">' + AH.avatarHTML(it.author) + "<span>" + esc(it.author) + '</span><span class="likes">' + icon("heart", "sm") + AH.fmtNum(AH.likesOf(it)) + "</span></div>" +
          "</button>";
      }).join("") +
      '<a class="mw-card" href="#/publish?tool=' + encodeURIComponent(tool.id) + '" style="text-decoration:none">' +
      '<div class="mw-thumb" style="display:grid;place-items:center;border-style:dashed;color:var(--soft)">' + icon("plus", "lg") + "</div>" +
      '<div class="mw-meta">' + "<span>Publish yours</span></div></a>" +
      "</div></section>" +
      "</div>" +

      '<div class="mobar" id="mobar"><span class="hint" id="mobarHint">' + renderCost + "<br>" + esc(AH.ioLine(tool)) + '</span><button class="btn primary" id="mobarBtn" type="button">' +
      (state.usePost ? "Recreate this look" : "Try with the example") + "</button></div>";

    // ---------- mount ----------
    const stageHold = root.querySelector("#stageHold");
    const slotsEl = root.querySelector("#slots");
    const genBtn = root.querySelector("#gen");
    const aftergen = root.querySelector("#aftergen");
    const mobarBtn = root.querySelector("#mobarBtn");
    let compareApi = null;
    let playerApi = null;

    function bindStageMedia() {
      compareApi = AH.initCompare(stageHold, { animate: !state.generated && !state.usePost });
      if (isVideo) {
        playerApi = AH.initPlayer(stageHold, {
          timeline: state.stageMedia.timeline, duration: state.stageMedia.duration,
          onActive: (idx) => {
            if (!slotsEl) return;
            slotsEl.querySelectorAll(".slot").forEach((s) => s.classList.toggle("hot", Number(s.dataset.i) === idx));
          },
        });
      }
    }

    function acceptFor(kind) {
      if (kind === "video") return "video/*";
      if (kind === "audio") return "audio/*";
      return "image/*";
    }

    function slotHTML(s, i) {
      const twin = twinOf(i);
      const tr = s.tr && s.tr.length ? s.tr : null;
      const first = tr ? tr[0][0] : 0;
      const timeChip = tr ? '<button class="mini time" type="button" data-act="seek" data-i="' + i + '">' + icon("clock", "sm") + " " + AH.fmtDur(first) + (tr.length > 1 ? " · " + tr.length + " cuts" : "") + "</button>" : "";
      const kindLabel = s.kind === "photo" ? "photo" : s.kind;
      const thumb = s.kind === "photo"
        ? '<img src="' + esc(s.user || s.example) + '" alt="">'
        : s.kind === "video"
          ? '<video src="' + esc(s.user || s.example) + '" muted playsinline preload="metadata"></video>'
          : '<span class="audio-ic">' + icon("wave") + "</span>";
      return '<div class="slot ' + (s.user ? "user " : "") + '" data-i="' + i + '" tabindex="0" role="button" aria-label="Add ' + esc(s.label) + '">' +
        '<div class="slot-thumb">' + thumb + '<span class="slot-num">' + (i + 1) + "</span></div>" +
        '<div class="slot-info">' +
        '<div class="slot-title">' + esc(s.label) + (s.alt ? ' <span class="slot-alt">' + esc(s.alt) + "</span>" : "") + "</div>" +
        (s.instruction ? '<div class="slot-hint">' + esc(s.instruction) + "</div>" : "") +
        '<div class="slot-meta">' + timeChip +
        (twin ? '<span class="mini twin">Looks like #' + twin + " · match the example</span>" : "") +
        (s.user ? '<span class="mini yours">Your ' + kindLabel + "</span>" : '<span class="mini">Example ready</span>') +
        "</div></div>" +
        '<div class="slot-actions"><button class="slot-act" type="button" data-act="add" data-i="' + i + '">' + (s.user ? "Replace" : "Add") + "</button>" +
        (s.user ? '<button class="slot-ex" type="button" data-act="example" data-i="' + i + '">Use example</button>' : "") +
        "</div>" +
        '<input type="file" hidden accept="' + acceptFor(s.kind) + '">' +
        "</div>";
    }

    function templateHTML() {
      const t = state.template;
      const ex = (tool.inputs || []).slice(0, 9).map((i) => '<img src="' + esc(i.src) + '" alt="" loading="lazy">').join("");
      const more = Math.max(0, (tool.inputs || []).length - 9);
      return '<div class="shootslot">' +
        '<div class="top"><b>Listing photos</b><span class="chip"><span class="count">' + t.userCount + "</span> / " + t.need + "</span></div>" +
        '<div class="hint">' + esc((tool.requirements && tool.requirements[0]) || "Any mix of interiors and exteriors from one listing. The template picks cuts from them.") + "</div>" +
        '<div class="exstrip">' + ex + (more ? '<span class="more" style="align-self:center;padding:0 6px">+' + more + " more in the example</span>" : "") + "</div>" +
        '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center">' +
        '<button class="slot-act" type="button" data-act="multi">' + (t.userCount ? "Add more photos" : "Add your photos") + "</button>" +
        (t.userCount ? '<button class="slot-ex" type="button" data-act="reset">Use the example shoot</button>' : '<span class="mini">Example shoot ready · ' + t.need + " photos</span>") +
        "</div>" +
        '<input type="file" hidden accept="image/*" multiple>' +
        "</div>";
    }

    function renderSlots() {
      if (isTemplate) {
        slotsEl.innerHTML = templateHTML();
        const inp = slotsEl.querySelector('input[type="file"]');
        inp.addEventListener("change", () => {
          if (inp.files && inp.files.length) {
            state.template.userCount = Math.min(state.template.need, state.template.userCount + inp.files.length);
            state.template.userNames = state.template.userNames.concat(Array.from(inp.files).map((f) => f.name));
            renderSlots(); refreshGenLabel();
            AH.toast("Added " + inp.files.length + " photos (" + state.template.userCount + " of " + state.template.need + ")", "check");
          }
        });
        return;
      }
      slotsEl.innerHTML = slots.map(slotHTML).join("");
      slotsEl.querySelectorAll(".slot").forEach((row) => {
        const i = Number(row.dataset.i);
        const inp = row.querySelector('input[type="file"]');
        const open = () => inp.click();
        row.addEventListener("click", (e) => {
          if (e.target.closest("[data-act='example']")) {
            state.slots[i].user = null; state.slots[i].userName = null;
            renderSlots(); refreshGenLabel();
            e.stopPropagation(); return;
          }
          if (e.target.closest("[data-act='seek']")) {
            e.stopPropagation();
            if (playerApi) { playerApi.seekToInput(i); playerApi.highlight(i); setTimeout(() => playerApi.highlight(null), 1400); }
            return;
          }
          open();
        });
        row.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
        row.addEventListener("pointerenter", () => {
          if (!playerApi) return;
          slotsEl.querySelectorAll(".slot").forEach((s2) => s2.classList.remove("hot"));
          playerApi.highlight(i);
        });
        row.addEventListener("pointerleave", () => {
          if (!playerApi) return;
          playerApi.highlight(null);
          const a = playerApi.getActive ? playerApi.getActive() : -1;
          const el = slotsEl.querySelector('.slot[data-i="' + a + '"]');
          if (el) el.classList.add("hot");
        });
        inp.addEventListener("change", () => {
          const f = inp.files && inp.files[0];
          if (!f) return;
          const old = state.slots[i].user;
          if (old && old.indexOf("blob:") === 0) URL.revokeObjectURL(old);
          state.slots[i].user = URL.createObjectURL(f);
          state.slots[i].userName = f.name;
          renderSlots(); refreshGenLabel();
          AH.toast("Added " + f.name, "check");
        });
      });
    }

    function genLabel() {
      if (isTemplate) return state.template.userCount ? "Generate with my photos" : "Generate with the example";
      const anyUser = slots.some((s) => s.user);
      if (state.usePost && !state.generated) return "Recreate this look";
      if (anyUser) return slots.length > 1 ? "Generate my version" : "Generate my photo";
      return slots.length > 1 ? "Generate with the example" : "Try it with the example";
    }
    function refreshGenLabel() {
      if (state.rendering) return;
      const label = genLabel();
      genBtn.textContent = label;
      mobarBtn.textContent = label;
    }

    function bindFollow(scope) {
      scope.querySelectorAll("[data-follow]").forEach((b) => {
        const name = b.dataset.follow;
        const upd = () => { const on = !!AH.state.follows[name]; b.classList.toggle("on", on); b.textContent = on ? "Following" : "Follow"; };
        upd();
        b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); AH.toggleFollow(name); upd(); AH.toast((AH.state.follows[name] ? "Following " : "Unfollowed ") + name, "users"); });
      });
    }

    function refreshStage() {
      const badge = stageHold.querySelector("#stageBadgeTxt");
      if (badge) badge.textContent = state.generated ? (post && state.usePost ? "Recreated result" : "Your result") : originLabel;
    }

    function renderStage() {
      state.stageMedia = isVideo ? stageMediaFor(tool, post, state.usePost && post && post.kind === "video") : state.stageMedia;
      stageHold.innerHTML = '<span class="stage-badge">' + icon("sparkle", "sm") + '<span id="stageBadgeTxt">' + (state.generated ? "Your result" : originLabel) + "</span></span>" + stageInner(tool, state);
      bindStageMedia();
      if (isVideo && state.generated) playerApi.play();
    }

    function runGenerate() {
      if (state.rendering) return;
      state.rendering = true;
      const hadUsePost = state.usePost;
      const steps = isVideo ? ["Reading your photos", "Matching the camera move", "Laying in transitions", "Finishing the cut"] : ["Reading your photo", "Balancing light", "Applying the look", "Finishing"];
      const total = isVideo ? 2200 : 1500;
      const t0 = performance.now();
      const overlay = document.createElement("div");
      overlay.className = "stage-render";
      overlay.innerHTML = '<div class="ring"></div><b>' + (isTemplate ? "Building your tour" : isVideo ? "Rendering your video" : "Rendering your photo") + '</b><span data-step>' + steps[0] + '…</span><div class="rbar"><i></i></div>';
      stageHold.appendChild(overlay);
      genBtn.disabled = true; mobarBtn.disabled = true;
      genBtn.textContent = "Rendering…"; mobarBtn.textContent = "Rendering…";
      const bar = overlay.querySelector(".rbar i");
      const stepEl = overlay.querySelector("[data-step]");
      const timer = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / total);
        bar.style.width = (k * 100).toFixed(0) + "%";
        stepEl.textContent = steps[Math.min(steps.length - 1, Math.floor(k * steps.length))] + "…";
        if (k >= 1) {
          clearInterval(timer);
          overlay.remove();
          state.rendering = false;
          state.generated = true;
          genBtn.disabled = false; mobarBtn.disabled = false;
          state.usePost = false;
          if (isVideo) {
            renderStage();
          } else if (hadUsePost) {
            state.before = null; state.after = null;
            renderStage();
            if (compareApi) { compareApi.set(100); compareApi.animateTo(100, 54, 950); }
            refreshStage();
          } else if (compareApi) {
            compareApi.set(100); compareApi.animateTo(100, 54, 950);
            refreshStage();
          } else {
            renderStage(); refreshStage();
          }
          aftergen.hidden = false;
          const label = genLabel();
          genBtn.textContent = isVideo || isTemplate ? "Render again" : "Render again";
          mobarBtn.textContent = "Publish to Feed";
          mobarBtn.onclick = null;
          bindMobar();
          const first = AH.markGenerated(tool.id);
          AH.toast(first ? "Done. +10 XP for your first render with this tool" : "Done. Demo render ready", "check");
        }
      }, 60);
    }

    function bindMobar() {
      mobarBtn.onclick = () => {
        if (state.generated) { location.hash = "#/publish?tool=" + encodeURIComponent(tool.id); return; }
        runGenerate();
      };
    }

    renderSlots();
    bindFollow(root);
    bindStageMedia();
    bindMobar();
    genBtn.addEventListener("click", runGenerate);
    refreshGenLabel();

    // looks switcher
    root.querySelectorAll("[data-look]").forEach((b) => {
      b.addEventListener("click", () => {
        state.variantIndex = Number(b.dataset.look);
        root.querySelectorAll("[data-look]").forEach((x) => x.classList.toggle("active", x === b));
        state.before = null; state.after = null;
        renderStage();
        if (state.generated) { /* variant switch keeps result */ }
        refreshStage();
      });
    });

    // post openers
    root.querySelectorAll("[data-post]").forEach((el) => el.addEventListener("click", () => { location.hash = "#/post/" + encodeURIComponent(el.dataset.post); }));

    // stage tools: like / save / share
    const likeBtn = root.querySelector('[data-stage="like"]');
    const saveBtn = root.querySelector('[data-stage="save"]');
    const shareBtn = root.querySelector('[data-stage="share"]');
    if (likeBtn && shareTarget) likeBtn.classList.toggle("on", !!AH.state.likes[shareTarget]);
    if (saveBtn && shareTarget) saveBtn.classList.toggle("on", !!AH.state.saves[shareTarget]);
    if (likeBtn) likeBtn.addEventListener("click", () => {
      if (!shareTarget) return;
      const on = AH.toggleLike(shareTarget); likeBtn.classList.toggle("on", on);
    });
    if (saveBtn) saveBtn.addEventListener("click", () => {
      if (!shareTarget) { saveBtn.classList.toggle("on"); AH.toast("Saved", "check"); return; }
      const on = AH.toggleSave(shareTarget); saveBtn.classList.toggle("on", on); AH.toast(on ? "Saved to your collection" : "Removed from saved", "check");
    });
    if (shareBtn) shareBtn.addEventListener("click", () => {
      const url = location.href.split("#")[0] + "#/t/" + tool.id + (shareTarget ? "?recreate=" + shareTarget : "");
      copyText(url).then(() => AH.toast("Link copied", "check"));
    });
    const shareBtn2 = root.querySelector("#shareBtn");
    if (shareBtn2) shareBtn2.addEventListener("click", () => {
      const url = location.href.split("#")[0] + "#/t/" + tool.id;
      copyText(url).then(() => AH.toast("Link copied", "check"));
    });
    // follow chips
    root.querySelectorAll("[data-follow-chip]").forEach((b) => b.addEventListener("click", () => {
      const name = b.dataset.followChip; AH.toggleFollow(name);
      b.classList.toggle("mint", !!AH.state.follows[name]);
      AH.toast((AH.state.follows[name] ? "Following " : "Unfollowed ") + name, "users");
      root.querySelectorAll('[data-follow="' + name.replace(/"/g, '\\"') + '"]').forEach((fb) => { const on = !!AH.state.follows[name]; fb.classList.toggle("on", on); fb.textContent = on ? "Following" : "Follow"; });
    }));

    // tweak: for modules with only one output and no looks keep spacing clean
    if (isTemplate) {
      const needEl = root.querySelector(".shootslot .count");
      if (needEl) needEl.textContent = state.template.userCount;
    }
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
})();
