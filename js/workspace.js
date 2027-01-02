/* Workspace: one tool, one canvas, one listing. Rail on the left, picture in the middle, listing on the right. */
(function () {
  const AH = window.AH;
  const V = (AH.views = AH.views || {});
  const esc = AH.esc, icon = AH.icon;
  const PANEL_KEY = "ah_panel_hidden";
  const $id = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");

  // ---------- slots ----------
  function slotFromPort(p, i, samples, timeline) {
    const si = samples[i] || {};
    const tr = timeline ? timeline.filter((s) => s[0] === i).map((s) => [s[1], s[2]]) : si.tr;
    return {
      label: p.label || "Photo", kind: p.kind || "photo", hint: p.hint || p.instruction || "", instruction: p.instruction || "",
      example: si.src || p.example || "", tr: tr && tr.length ? tr : null, user: null,
    };
  }
  // What a tool takes, in order. A shared post brings its own inputs as the examples.
  AH.slotsFor = function (tool, post) {
    const m = post && post.media ? post.media : null, req = (tool.requirements || [])[0];
    const shared = m && m.inputs && m.inputs[0] && m.inputs[0].src;
    const one = (instruction, example) => [{ label: "Your photo", kind: "photo", hint: instruction, instruction, example, tr: null, user: null }];
    if (!AH.isVideo(tool)) return one(req || ((tool.ports || [])[0] || {}).instruction || "A sharp, well lit photo of the space.", shared || AH.pairOf(tool).before || tool.after || tool.poster);
    if (!(tool.ports || []).length) return one(req || "A property photo like the example.", shared || tool.poster || "");
    const inputs = m && m.inputs && m.inputs.length ? m.inputs : (tool.sample && tool.sample.inputs) || [];
    const timeline = m ? m.tl || null : (tool.sample && tool.sample.timeline) || null;
    const ports = tool.ports.concat(m ? inputs.slice(tool.ports.length).map((x, i) => ({ label: "Photo " + (tool.ports.length + i + 1) })) : []);
    return ports.map((p, i) => slotFromPort(p, i, inputs, timeline));
  };
  // The example the canvas plays before anyone adds a file: the shared post's video, or the creator's.
  function exampleVideo(tool, post) {
    if (post) return AH.mediaOf(post);
    const s = tool.sample || {}, tl = s.timeline || null;
    return { src: tool.video, poster: tool.poster, timeline: tl, inputs: s.inputs || [], duration: s.duration || (tl && tl.length ? tl[tl.length - 1][2] : 0) };
  }

  const ACCEPT = { photo: "image/*", video: "video/*", audio: "audio/*" };
  const sessions = {}; // files added but not rendered yet, so a visit to the feed does not lose them
  let chosenListing = ""; // the listing open in the panel, for this visit
  const editing = new Set(); // library photos with a render running, which carries on if the visitor leaves
  const STILL = "This photo is still rendering.";
  let leave = null, page = null; // page: the workspace on screen

  V.tool = function (root, params) {
    if (leave) leave();
    const tool = AH.tool(params.id);
    if (!tool) {
      root.innerHTML = '<div class="empty"><h1>Tool not found</h1><p>This link may have moved.</p><a class="btn" href="#/?mode=all">See all tools</a></div>';
      $id("hdrTask").hidden = $id("hdrListing").hidden = true;
      return;
    }
    const q = AH.query(), lib = AH.lib;
    const found = q.recreate ? AH.feedItem(q.recreate) || AH.assetItem(q.recreate) : null;
    const post = found && found.kind !== "shoot" && found.toolId === tool.id ? found : null;
    const isVideo = AH.isVideo(tool), isTemplate = tool.inputMode === "shoot", price = AH.priceOf(tool), group = AH.groupOf(tool.id);
    const looks = !isVideo && (tool.variants || []).length > 1 ? tool.variants : [];
    // the kit repeats some look names within one model, so number the repeats
    const lookName = (i) => { const name = (x) => x.label || x.title, n = looks.slice(0, i).filter((x) => name(x) === name(looks[i])).length; return name(looks[i]) + (n ? " " + (n + 1) : ""); };
    const base = isVideo ? exampleVideo(tool, post) : null;

    const key = tool.id + "|" + (post ? post.id : ""), kept = sessions[key];
    const carry = AH.carry, handoff = AH.handoff && AH.handoff.toolId === tool.id ? AH.handoff : null;
    AH.carry = AH.handoff = null;
    // file and ver name the library record on the canvas. done is "mine" or "example" once there is a result.
    // pending means the rail has changed since that result.
    const s = kept && !q.file && !q.listing && !carry && !handoff && !kept.done ? kept
      : { slots: isTemplate ? [] : AH.slotsFor(tool, post), files: [], look: post || !looks.length ? -1 : 0, file: "", ver: 0, pic: null, done: null, pending: false };
    Object.assign(s, { rendering: false, error: "", short: false, msg: "" });
    sessions[key] = s;
    // Photo tools also take a 3-exposure EV bracket: Dark -2 EV, Middle 0 EV, Bright +2 EV.
    const evTool = !isVideo && !isTemplate;
    if (evTool) {
      if (!s.ev) s.ev = { on: false, frames: { dark: null, mid: null, bright: null }, result: null, busy: false, err: "", sample: false };
      if (q.bracket === "1") s.ev.on = true;
      else if (q.bracket === "0") s.ev.on = false;
    }
    const ev = evTool ? s.ev : null;

    const slots = s.slots, need = isTemplate ? tool.inputCount || base.inputs.length || 12 : slots.length;
    const kinds = Array.from(new Set(slots.map((x) => x.kind)));
    const noun = isTemplate || kinds[0] === "photo" && kinds.length === 1 ? "photo" : kinds.length === 1 ? { video: "clip", audio: "track" }[kinds[0]] : "file";
    const users = () => (isTemplate ? s.files : slots.map((x) => x.user).filter(Boolean));
    const file = () => (s.file ? lib.file(s.file) : null);
    const version = () => { const f = file(); return f && s.ver ? f.versions[s.ver - 1] : null; };
    const phase = () => s.rendering ? "rendering" : s.error ? "error" : s.short ? "short"
      : users().length && (s.done !== "mine" || s.pending) ? "ready" : s.done === "mine" ? "result" : s.done === "example" ? "example" : "empty";
    const here = () => ws.isConnected;
    const address = (extra) => "#/t/" + encodeURIComponent(tool.id) + AH.param(extra || {});
    const setAddress = (extra) => AH.setHash(address(extra));

    // ---------- markup ----------
    const related = AH.toolFeed(tool.id);
    AH.postOrder = related.map((x) => x.id);
    const saved = lib.isSavedTool(tool.id);
    const guide = isVideo && !isTemplate && (tool.ports || []).length
      ? slots.filter((x) => x.instruction).map((x) => "<li><b>" + esc(x.label) + ".</b> " + esc(x.instruction) + "</li>")
      : (tool.requirements || []).map((r) => "<li>" + esc(r) + "</li>");
    const chips = AH.groupsIn(group.mode).map((g) => '<button class="chip chip-btn' + (g === group ? " active" : "") + '" type="button" data-task="' + g.id + '"' + (g === group ? ' aria-current="true"' : "") + ">" + esc(g.label) + "</button>").join("");

    root.innerHTML =
      '<div class="ws' + (isVideo ? " is-video" : "") + (slots.length > 1 ? " many" : "") + '" id="ws">' +
      '<aside class="ws-rail" id="rail" aria-label="Tool">' +
      '<div class="taskbar" role="group" aria-label="What to fix">' + chips + "</div>" +
      '<div class="toolcard"><img class="tc-thumb" src="' + esc(AH.toolThumb(tool)) + '" alt=""><div class="tc-info"><h1>' + esc(tool.title) + "</h1>" +
      '<p>by <button class="linkish" type="button" data-follow-name="' + esc(tool.creator) + '" title="Follow ' + esc(tool.creator) + '">' + esc(tool.creator) + "</button>" +
      (tool.rating ? '<span class="stars">' + icon("star", "sm") + (Math.round(tool.rating * 10) / 10).toFixed(1) + (tool.ratingCount ? "<span> (" + tool.ratingCount + ")</span>" : "") + "</span>" : "") + "</p>" +
      '<p class="tc-price">' + AH.priceText(tool) + "</p></div>" +
      '<div class="tc-links"><a href="#/feed?tool=' + encodeURIComponent(tool.id) + '&time=all">View examples (' + related.length + ")</a>" +
      '<button type="button" data-save-tool="' + esc(tool.id) + '" data-save-off="Save ' + esc(tool.title) + ' to My Library" aria-pressed="' + saved + '"><span data-save-label>' + (saved ? "Saved" : "Save") + "</span></button>" +
      (group.tools.length > 1 ? '<button type="button" id="changeTool" aria-haspopup="dialog">Change</button>' : "") + "</div></div>" +
      '<div class="rail-mid"><h2 class="slots-title" id="slotsTitle">' + (isTemplate ? need + " photos from one listing" : need > 1 ? plural(need, noun) + ", in this order" : "Your " + noun) + "</h2>" +
      (evTool ? '<div class="evtabs" role="group" aria-label="How many exposures"><button type="button" data-evmode="single">1 photo</button><button type="button" data-evmode="bracket">3-exposure bracket</button></div>' : "") +
      '<div class="slots" id="slots"></div>' +
      (evTool ? '<div class="evb" id="evb" hidden></div>' : "") +
      (looks.length ? '<div class="looks" role="group" aria-label="Look">' + looks.map((v, i) => '<button class="chip chip-btn" type="button" data-look="' + i + '">' + esc(lookName(i)) + "</button>").join("") + "</div>" : "") +
      '<details class="guide"' + (need === 1 && matchMedia("(min-width: 761px)").matches ? " open" : "") + '><summary>Photo guide</summary><p>' + esc(tool.summary || "") + "</p>" + (guide.length ? "<ul>" + guide.join("") + "</ul>" : "") + "</details></div>" +
      '<div class="rail-foot"><div class="wbar" id="makeBar"><button class="btn white big" type="button" data-primary></button><button class="btn big" type="button" data-second></button></div><p class="note" id="note" role="status"></p></div>' +
      "</aside>" +
      '<section class="canvas" id="canvas" aria-label="Result">' +
      '<div class="cv-head"><p id="badge"></p><button class="btn sm" id="panelBtn" type="button"></button></div>' +
      '<div class="stage" id="stage"><div class="stage-hold" id="stageHold"></div></div>' +
      '<div class="versions" id="versions" role="group" aria-label="Versions"></div>' +
      '<div class="wbar toolbar" id="toolbar" role="group" aria-label="Your result"></div>' +
      "</section>" +
      '<aside class="panel" id="panel" aria-label="Listing"></aside>' +
      "</div>" +
      (related.length ? '<section class="madewith"><div class="sec-head"><h2>Made with this tool</h2><a href="#/feed?tool=' + encodeURIComponent(tool.id) + '&time=all">See all ' + related.length + "</a></div>" +
      '<div class="mw-strip">' + related.slice(0, 10).map(AH.miniCardHTML).join("") + "</div></section>" : "");

    const ws = $id("ws"), rail = $id("rail"), stage = $id("stage"), hold = $id("stageHold"), slotsEl = $id("slots"), toolbar = $id("toolbar"), panel = $id("panel");
    const evbEl = $id("evb"), titleEl = $id("slotsTitle"), singleTitle = titleEl ? titleEl.textContent : "";
    const go = rail.querySelector("[data-primary]"), alt = rail.querySelector("[data-second]"), noteEl = $id("note");
    let compare = null, player = null, drawer = null;

    // ---------- canvas ----------
    function pair() {
      const v = looks[s.look];
      if (v) return { before: v.before || tool.before, after: v.after || tool.after, alt: tool.title + ", " + lookName(s.look) };
      if (post) { const m = AH.mediaOf(post); return { before: m.before, after: m.after, alt: post.title }; }
      return AH.pairOf(tool);
    }
    function badge() {
      const f = file(), p = phase();
      if (p === "ready" && version()) return "Previous result";
      if (!isVideo && users().length && !version()) return "Original";
      if (s.done === "mine") return f && !s.fresh ? f.name : "Your result, demo preview";
      if (s.done === "example") return "Example result";
      if (post) return "Original post by " + post.author;
      const by = !isVideo && pair().by;
      return by ? "Example. Photo by " + by : "Example";
    }
    // The visitor's stills over the example's timing, or their own clip as shot.
    function ownVideo() {
      const clip = slots.find((x) => x.user && x.kind === "video"), track = slots.find((x) => x.user && x.kind === "audio");
      if (clip) return { src: clip.user.url, poster: clip.user.poster, duration: clip.user.dur, timeline: null, inputs: [] };
      const own = isTemplate ? Array.from({ length: base.timeline ? need : s.files.length }, (_, i) => s.files[i % s.files.length].url) : slots.map((x) => (x.user && x.kind === "photo" ? x.user.url : null));
      return Object.assign({}, base, { own, audio: track ? track.user.url : null, inputs: base.inputs.map((x, i) => (own[i] ? { src: own[i], alt: x.alt } : x)), poster: own.find(Boolean) || base.poster });
    }
    const videoNow = () => (s.done === "mine" && !s.pending ? ownVideo() : s.shown || base);
    const pictureNow = () => s.pic || pair();
    const frame = () => hold.querySelector(".cmp, .cmp-solo, .player");
    const setRatio = (w, h) => { if (w && h) stage.style.setProperty("--ar", w / h); };
    function drawStage(opts) {
      if (player) player.pause();
      compare = player = null;
      if (ev && ev.on) return drawBracketStage();
      if (isVideo) {
        const m = videoNow();
        if (s.done === "mine" && !s.pending) s.shown = m;
        hold.innerHTML = AH.playerHTML(m);
        stage.classList.toggle("strip", !!(m.timeline && m.timeline.length));
        const a = (tool.aspect || "16:9").split(":").map(Number);
        setRatio(a[0], a[1]);
        player = AH.initPlayer(hold, { timeline: m.timeline, duration: m.duration, own: m.own, audio: m.audio, autoplay: !(opts && opts.quiet), onMeta: (v) => setRatio(v.videoWidth, v.videoHeight), onActive: (i) => { if (slots.length > 1) markHot(i); } });
        return;
      }
      const p = pictureNow(), two = p.before && p.before !== p.after;
      hold.innerHTML = AH.compareHTML({ before: two ? p.before : null, after: p.after, alt: p.alt || tool.title, eager: true, tags: !!two, pos: two ? 50 : null });
      const img = hold.querySelector(".cmp-after, .cmp-solo img");
      const fit = () => setRatio(img.naturalWidth, img.naturalHeight);
      if (img.complete) fit(); else img.addEventListener("load", fit);
      compare = AH.initCompare(hold, { animate: !!(opts && opts.sweep) });
    }

    // ---------- 3-exposure EV bracket ----------
    const EV_SLOTS = [["dark", "Dark", "-2 EV", "highlights held", "moon"], ["mid", "Middle", "0 EV", "true midtones", "image"], ["bright", "Bright", "+2 EV", "shadows lifted", "sparkle"]];
    function evHTML() {
      const f = ev.frames;
      return '<div class="evgrid">' + EV_SLOTS.map(([k, name, e, note, ic]) => {
        const fr = f[k], lab = name + " " + e;
        return '<div class="evslot' + (fr ? " user" : "") + '" data-evslot="' + k + '">' +
          '<button class="evslot-main" type="button" data-ev="add" data-evkey="' + k + '" aria-label="' + (fr ? "Replace " : "Add ") + lab + ' exposure">' +
          '<span class="evthumb">' + (fr ? '<img src="' + esc(fr.url) + '" alt="">' : '<span class="evph">' + icon(ic, "sm") + "</span>") + "</span>" +
          '<span class="evinfo"><b>' + name + " " + e + "</b><span>" + note + "</span><span>" + esc(fr ? fr.name : "Drop or click to upload") + "</span></span></button>" +
          (fr ? '<button class="slot-ic" type="button" data-ev="clear" data-evkey="' + k + '" aria-label="Remove ' + lab + ' exposure">' + icon("close", "sm") + "</button>" : "") + "</div>";
      }).join("") + "</div>" +
        '<div class="evrow"><button class="btn sm" type="button" data-ev="sample">Try sample bracket</button><span class="lb-tag">Demo sample</span></div>' +
        (ev.sample ? '<p class="evnote">Demo sample: one bundled photo, toned to -2 EV and +2 EV in your browser.</p>' : '<p class="evnote">JPG, PNG or WebP. Three shots of the same view: Dark -2 EV, Middle 0 EV, Bright +2 EV.</p>');
    }
    function drawBracketStage() {
      const mid = ev.frames.mid, res = ev.result;
      if (res && mid) {
        hold.innerHTML = AH.compareHTML({ before: mid.url, after: res.url, alt: "Merged 3-exposure HDR photo", beforeAlt: "Middle 0 EV exposure", eager: true, tags: true, pos: 50 });
        const img = hold.querySelector(".cmp-after");
        const fit = () => setRatio(img.naturalWidth, img.naturalHeight);
        if (img.complete) fit(); else img.addEventListener("load", fit);
        compare = AH.initCompare(hold, {});
        return;
      }
      const any = mid || ev.frames.dark || ev.frames.bright;
      if (any) {
        hold.innerHTML = AH.compareHTML({ before: "", after: any.url, alt: "Exposure preview", eager: true, tags: false });
        const img = hold.querySelector(".cmp-solo img, .cmp-after");
        const fit = () => setRatio(img.naturalWidth, img.naturalHeight);
        if (img.complete) fit(); else img.addEventListener("load", fit);
        return;
      }
      const p = pair(), two = p.before && p.before !== p.after;
      hold.innerHTML = AH.compareHTML({ before: two ? p.before : null, after: p.after, alt: p.alt || tool.title, eager: true, tags: !!two, pos: two ? 50 : null });
      const img = hold.querySelector(".cmp-after, .cmp-solo img");
      const fit = () => setRatio(img.naturalWidth, img.naturalHeight);
      if (img.complete) fit(); else img.addEventListener("load", fit);
      compare = AH.initCompare(hold, {});
    }

    // ---------- buttons and words ----------
    const active = () => lib.listing(chosenListing) || lib.listings().find((l) => !l.sample) || lib.listing("seed-oakridge") || lib.listings()[0] || null;
    const listingPhotos = () => { const l = active(); return l ? lib.filesIn(l.id).filter((f) => f.kind === "photo") : []; };
    function choices() {
      const p = phase(), left = need - users().length;
      const add = { label: isTemplate ? "Add photos" : need > 1 ? "Add " + plural(need, noun) : "Add your " + noun, run: choose };
      const again = { label: isVideo ? "Start a new video" : "Edit another photo", run: startOver };
      if (p === "rendering") return [{ label: "Rendering" }];
      if (p === "error") return [{ label: "Try again", run: generate }, isVideo ? again : { label: "Use another photo", run: choose }];
      if (p === "short") return [{ label: "Reset demo credits", run: () => { AH.credits.reset(); s.short = false; draw(); } }, { label: "Change tool", run: () => switcher() }];
      if (p === "result") return [null, again];
      if (p === "example") return [add, { label: "Share to feed", run: share }];
      if (p === "ready") return [{ label: "Generate, " + AH.priceText(tool), run: generate }, left > 0 ? { label: "Add " + left + " more", run: choose } : null];
      if (post) return [add, { label: noun === "photo" ? "Use their photo" + (need > 1 ? "s" : "") : "Use theirs", run: generate }];
      const l = active(), ready = isTemplate ? listingPhotos().length : 0;
      return [add, ready ? { label: "Use " + Math.min(ready, need) + " listing photo" + (ready === 1 ? "" : "s"), run: () => fillFrom(l.id) } : { label: "Try the example", run: generate }];
    }
    function words() {
      const p = phase(), out = [];
      if (p === "error") return s.error;
      if (p === "short") return "You need " + AH.credText(price) + " and have " + AH.credits.balance + ".";
      if (s.msg) out.push(s.msg);
      if (isVideo && p === "result") out.push(slots.some((x) => x.user && x.kind === "video") ? "Your clip plays as shot. The live product adds the effect." : "Your photos on the example's timing. The live product renders the video file.");
      else if (!isVideo && (p === "ready" || p === "result") && ["remove", "restyle", "people"].includes(group.id)) out.push("Color preview only. Objects are added or removed in the live product.");
      if (lib.volatile) out.push(lib.volatile);
      else if (!out.length) out.push(p === "empty" || p === "example" ? "The example is free. Files stay in this browser." : "Files stay in this browser.");
      return out.join(" ");
    }
    function set(btn, c) {
      btn.hidden = !c;
      btn.textContent = c ? c.label : "";
      btn.disabled = !!c && !c.run;
      btn.onclick = c && c.run ? () => c.run() : null;
    }
    function drawBars() {
      if (ev && ev.on) return drawBracketBars();
      const [a, b] = choices(), p = phase(), result = p === "result";
      const held = document.activeElement === go || document.activeElement === alt;
      set(go, a); set(alt, b);
      noteEl.textContent = words();
      noteEl.classList.toggle("bad", p === "error" || p === "short");
      $id("badge").textContent = badge();
      ws.classList.toggle("has-result", result);
      const f = file(), at = f && f.listingId && lib.listing(f.listingId), v = version();
      toolbar.hidden = !result;
      if (result) {
        const again = v ? AH.priceText(AH.tool(v.toolId) || tool) : AH.priceText(tool);
        const act = (id, long, short, ic, cls) => '<button class="btn ' + (cls || "") + '" type="button" data-tool-act="' + id + '" aria-label="' + esc(long) + '" title="' + esc(long) + '">' + icon(ic) + '<span class="long">' + esc(long) + '</span><span class="short">' + esc(short) + "</span></button>";
        const had = document.activeElement && document.activeElement.dataset.toolAct;
        toolbar.innerHTML = (isVideo ? "" : act("fix", "Apply another fix", "Fix", "wand")) + act("rerun", "Re-run, " + again, "Re-run", "refresh") +
          (isVideo ? act("share", "Share to feed", "Share", "share") + act("save", at ? "Saved to " + at.name : "Save to listing", at ? "Saved" : "Save", "folder", "white")
            : act("save", at ? "Saved to " + at.name : "Save to listing", at ? "Saved" : "Save", "folder") + act("share", "Share to feed", "Share", "share") + act("download", "Download", "Download", "down", "white"));
        if (had) { const el = toolbar.querySelector('[data-tool-act="' + had + '"]'); if (el) el.focus(); }
        else if (held && !go.offsetWidth) toolbar.querySelector("button").focus({ preventScroll: true });
      }
      const list = $id("versions");
      list.hidden = !(f && f.versions.length);
      if (!list.hidden) {
        const seen = {};
        list.innerHTML = ["Original"].concat(f.versions.map((x) => { const t = AH.tool(x.toolId), n = t ? t.title : x.look; seen[n] = (seen[n] || 0) + 1; return n + (seen[n] > 1 ? " " + seen[n] : ""); }))
          .map((name, i) => '<button class="chip chip-btn' + (i === s.ver ? " active" : "") + '" type="button" data-version="' + i + '" aria-pressed="' + (i === s.ver) + '">' + esc(name) + "</button>").join("");
      }
      rail.querySelectorAll("[data-look]").forEach((b) => { const on = Number(b.dataset.look) === s.look; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
    }
    function drawBracketBars() {
      const f = ev.frames, have = !!(f.dark && f.mid && f.bright), result = !!ev.result;
      const held = document.activeElement === go || document.activeElement === alt;
      let a, b = null;
      if (ev.busy) a = { label: "Merging" };
      else if (result) { a = null; b = { label: "Start over", run: () => resetBracket() }; }
      else if (have) a = { label: "Merge 3 exposures", run: () => mergeBracket() };
      else { a = { label: "Merge 3 exposures" }; b = { label: "Try sample bracket", run: () => sampleBracket() }; }
      set(go, a); set(alt, b);
      noteEl.textContent = ev.err || (result ? "Blended on this device in " + ev.result.ms + " ms. Nothing was uploaded." : have ? "All three exposures are in. Merge blends highlights, midtones and shadows." : "Add a dark, middle and bright shot of the same view, or try the sample bracket. Files stay in this browser.");
      noteEl.classList.toggle("bad", !!ev.err);
      $id("badge").textContent = result ? "3-exposure HDR merge, demo preview" : have ? "3 exposures ready" : "3-exposure EV bracket";
      ws.classList.toggle("has-result", result);
      toolbar.hidden = !result;
      if (result) {
        const had = document.activeElement && document.activeElement.dataset.toolAct;
        toolbar.innerHTML = '<button class="btn white" type="button" data-tool-act="download" aria-label="Download JPEG" title="Download JPEG">' + icon("down") + '<span class="long">Download JPEG</span><span class="short">Download</span></button>';
        if (had) { const el = toolbar.querySelector('[data-tool-act="' + had + '"]'); if (el) el.focus({ preventScroll: true }); }
        else if (held && !go.offsetWidth) toolbar.querySelector("button").focus({ preventScroll: true });
      }
      rail.querySelectorAll("[data-evmode]").forEach((x) => { const on = (x.dataset.evmode === "bracket") === !!ev.on; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    }
    function draw() { drawSlots(); drawBars(); drawPanel(); }

    // ---------- bracket actions ----------
    function evRevoke(url) { if (url && url.indexOf("blob:") === 0) URL.revokeObjectURL(url); }
    function evClearResult() { if (ev.result) { evRevoke(ev.result.url); ev.result = null; } }
    function setEvMode(on) {
      if (!ev || ev.on === on) return;
      ev.on = on;
      ev.err = "";
      setAddress(on ? { bracket: "1" } : {});
      drawStage(); draw();
    }
    async function evPlace(files, key) {
      if (!ev || ev.busy || !files.length) return;
      const order = ["dark", "mid", "bright"];
      const targets = key ? [key] : files.length === 3 ? order : [order.find((k) => !ev.frames[k]) || "mid"];
      let added = 0;
      for (let i = 0; i < files.length && i < targets.length; i++) {
        const k = targets[i];
        try {
          const read = await AH.readPhoto(files[i]);
          if (!here()) { evRevoke(read.url); return; }
          if (ev.frames[k]) evRevoke(ev.frames[k].url);
          ev.frames[k] = { url: read.url, name: read.name };
          ev.sample = false; ev.err = ""; evClearResult();
          added++;
        } catch (e) { AH.toast(e.message, "info"); ev.err = ""; }
      }
      if (added) { drawStage(); draw(); }
      else drawBars();
    }
    async function sampleBracket() {
      if (!ev || ev.busy) return;
      ev.busy = true; ev.err = ""; drawBars();
      try {
        const frames = await AH.EV.sampleFrames();
        if (!here()) { Object.values(frames).forEach((x) => evRevoke(x.url)); ev.busy = false; return; }
        ["dark", "mid", "bright"].forEach((k) => { if (ev.frames[k]) evRevoke(ev.frames[k].url); ev.frames[k] = frames[k]; });
        evClearResult(); ev.sample = true; ev.busy = false;
        drawStage(); draw();
        AH.toast("Demo sample loaded: Dark -2 EV, Middle 0 EV, Bright +2 EV", "check");
      } catch (e) { ev.busy = false; ev.err = "The sample bracket could not load. Try again."; drawBars(); }
    }
    async function mergeBracket() {
      if (!ev || ev.busy) return;
      const f = ev.frames;
      if (!f.dark || !f.mid || !f.bright) return;
      ev.busy = true; ev.err = ""; drawBars();
      const cover = document.createElement("div");
      cover.className = "stage-render"; cover.setAttribute("role", "status");
      cover.innerHTML = "<b>Merging 3 exposures</b>";
      hold.appendChild(cover);
      let out = null;
      try { out = await AH.EV.merge(f.dark.url, f.mid.url, f.bright.url, AH.EV.MERGE_SIDE); }
      catch (e) { ev.err = "The merge could not finish. Try again."; }
      cover.remove();
      ev.busy = false;
      if (!here()) { if (out) evRevoke(out.url); return; }
      if (out) { evClearResult(); ev.result = out; }
      drawStage(); draw();
      if (out) {
        const tb = toolbar.querySelector("button");
        if (tb && (document.activeElement === document.body || ws.contains(document.activeElement))) tb.focus({ preventScroll: true });
        AH.toast("3 exposures merged. Compare against the middle exposure.", "check");
      }
    }
    function resetBracket() {
      if (!ev) return;
      ["dark", "mid", "bright"].forEach((k) => { if (ev.frames[k]) evRevoke(ev.frames[k].url); ev.frames[k] = null; });
      evClearResult(); ev.sample = false; ev.err = ""; ev.busy = false;
      drawStage(); draw();
      go.focus();
    }
    function downloadBracket() {
      if (!ev || !ev.result) return;
      AH.saveAs(ev.result.url, "autohdr-3-exposure-merge.jpg");
      AH.toast("Saved autohdr-3-exposure-merge.jpg", "check");
    }

    // ---------- slots ----------
    function markHot(i) { slotsEl.querySelectorAll(".slot").forEach((el) => el.classList.toggle("hot", Number(el.dataset.i) === i)); }
    function slotHTML(x, i) {
      const src = x.user ? x.user.url : x.example;
      const thumb = x.kind === "photo" ? '<img src="' + esc(src) + '" alt="">' : x.kind === "video" ? '<video src="' + esc(src) + '" muted playsinline preload="metadata"></video>' : '<span class="audio-ic">' + icon("wave") + "</span>";
      const cue = x.tr ? '<button class="cue" type="button" data-act="seek" >' + AH.fmtCue(x.tr[0][0], base.duration) + '<span class="sr">, show ' + esc(x.label) + " in the video</span></button>" : "";
      const up = x.user && i > 0 && slots[i - 1].kind === x.kind ? '<button class="slot-ic" type="button" data-act="up" aria-label="Move up to ' + i + '">' + icon("up", "sm") + "</button>" : "";
      return '<div class="slot' + (x.user ? " user" : "") + '" data-i="' + i + '">' +
        '<button class="slot-main" type="button" data-act="add"><span class="sr">' + (x.user ? "Replace " : "Add ") + '</span><span class="slot-thumb">' + thumb + "</span>" +
        '<span class="slot-info"><b>' + (slots.length > 1 ? (i + 1) + ". " : "") + esc(x.label) + "</b><span>" + esc(x.user ? x.user.name : x.hint) + "</span></span></button>" +
        cue + up + (x.user ? '<button class="slot-ic" type="button" data-act="clear" aria-label="Remove ' + esc(x.user.name) + '">' + icon("close", "sm") + "</button>" : "") + "</div>";
    }
    function shootHTML() {
      const n = s.files.length, ex = base.inputs, max = 11, more = (n || ex.length) - max;
      const tiles = n ? s.files.slice(0, max).map((f, i) => '<span class="tile slot user"><img src="' + esc(f.url) + '" alt="' + esc(f.name) + '"><button type="button" data-act="drop" data-i="' + i + '" aria-label="Remove ' + esc(f.name) + '">' + icon("close", "sm") + "</button></span>")
        : ex.slice(0, max).map((x) => '<span class="tile"><img src="' + esc(x.src) + '" alt="" loading="lazy"></span>');
      const hint = !n ? "Mix rooms and exteriors. The tour picks the cuts." : n < need ? need - n + " more fills the tour. Until then yours repeat." : "You have enough for the full tour.";
      return '<div class="shoot"><p><b>' + n + " of " + need + "</b> " + hint + (n ? ' <button class="linkish" type="button" data-act="reset">Clear</button>' : "") + "</p>" +
        '<div class="tiles">' + tiles.join("") + (more > 0 ? '<span class="tile rest">+' + more + "</span>" : "") + "</div></div>";
    }
    function drawSlots() {
      if (ev) rail.querySelectorAll("[data-evmode]").forEach((x) => { const on = (x.dataset.evmode === "bracket") === !!ev.on; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      if (ev && ev.on) {
        if (titleEl) titleEl.textContent = "3 exposures, one merge";
        slotsEl.hidden = true; slotsEl.innerHTML = "";
        evbEl.hidden = false; evbEl.innerHTML = evHTML();
        return;
      }
      if (ev) { slotsEl.hidden = false; evbEl.hidden = true; evbEl.innerHTML = ""; if (titleEl) titleEl.textContent = singleTitle; }
      slotsEl.innerHTML = isTemplate ? shootHTML() : slots.map(slotHTML).join("");
      if (slots.length > 1 && player) markHot(player.getActive());
    }
    function changed(msg) {
      if (s.done === "mine" && isVideo) s.pending = true;
      if (s.done === "example") s.done = null;
      Object.assign(s, { error: "", short: false, msg: msg || "" });
      sessions[key] = s;
      draw();
    }

    // ---------- bringing files in ----------
    function choose() { AH.pickFiles(isTemplate ? "image/*" : kinds.map((k) => ACCEPT[k]).join(","), need > 1, (f) => place(f)); }
    function startOver() {
      s.files = []; slots.forEach((x) => { x.user = null; });
      Object.assign(s, { file: "", ver: 0, pic: null, shown: null, done: null, pending: false, error: "", short: false, msg: "", fresh: false });
      setAddress();
      drawStage();
      draw();
      if (!isVideo) choose();
    }
    // A fresh photo: nothing is stored until it has been edited.
    function usePhoto(user) {
      slots[0].user = user;
      Object.assign(s, { file: "", ver: 0, pic: { before: "", after: user.url, alt: user.name }, done: null, pending: false });
      setAddress(post ? { recreate: post.id } : {});
      drawStage();
    }
    async function place(files, at) {
      let added = 0, failed = "", spare = 0;
      if (s.rendering) return added;
      if (!isVideo && files.length > 1) { spare = files.length - 1; files = files.slice(0, 1); }
      for (const f of files) {
        const type = AH.fileKind(f), kind = type === "video" || type === "audio" ? type : "photo";
        const slot = isTemplate ? null : at != null ? slots[at] : slots.find((x) => !x.user && x.kind === kind) || (need === 1 ? slots[0] : null);
        if (isTemplate ? s.files.length >= need || kind !== "photo" : !slot || slot.kind !== kind) { spare++; continue; }
        if (files.length > 4) noteEl.textContent = "Adding " + (added + 1) + " of " + files.length;
        try {
          const read = await AH.readFile(f);
          if (s.rendering) break; // the picture being rendered must not change under it
          if (isTemplate) s.files.push(read); else if (isVideo) slot.user = read; else usePhoto(read);
          added++;
        } catch (e) { failed = e.message; }
      }
      if (!here()) return added;
      const msg = failed || (spare ? (!added ? "That file type does not fit here." : isVideo ? "Added " + added + ". This tool takes " + need + "." : "One photo at a time here. Full Listing edits many.") : "");
      if (added) changed(msg); else { s.msg = msg; drawBars(); }
      return added;
    }
    // A library file on the canvas, at its newest version unless one is asked for.
    async function openFile(id, n) {
      if (ev && ev.on) ev.on = false;
      const f = lib.file(id);
      if (!f) { s.msg = "That file is no longer in your library."; return draw(); }
      if (f.kind === "video") return openVideo(f);
      if (isVideo) return addFromLibrary(f);
      const ver = n == null ? f.versions.length : Math.min(n, f.versions.length);
      const [orig, now] = await Promise.all([lib.url(f, 0), lib.url(f, ver)]);
      if (!here()) return;
      if (!orig && !now) { s.msg = "This browser did not keep that picture."; return draw(); }
      const v = f.versions[ver - 1];
      slots[0].user = { kind: "photo", url: now || orig, name: f.name };
      Object.assign(s, { file: f.id, ver, pic: { before: v ? orig : "", after: now || orig, alt: f.name }, done: v ? "mine" : null, pending: !!v && v.toolId !== tool.id, error: "", short: false, msg: editing.has(f.id) ? STILL : "", fresh: false });
      if (v && !s.pending && looks.length) { const i = looks.findIndex((_, k) => lookName(k) === v.look); s.look = i; }
      setAddress({ file: f.id, v: ver === f.versions.length ? "" : ver });
      drawStage();
      draw();
    }
    async function openVideo(f) {
      if (f.toolId !== tool.id) return;
      const got = (await lib.videoInputs(f)).map((x) => (x && x.url ? x : null));
      if (!here()) return;
      if (isTemplate) s.files = got.filter(Boolean); else slots.forEach((x, i) => { x.user = got[i] || null; });
      if (f.sample || !users().length) { draw(); return; } // a sample video plays as the example
      Object.assign(s, { file: f.id, done: "mine", pending: false });
      drawStage();
      draw();
    }
    async function addFromLibrary(f) {
      const user = { kind: "photo", url: await lib.latest(f), name: f.name, ref: f.id };
      if (!here()) return;
      if (isTemplate) { if (s.files.length >= need) return changed("You have enough for the full tour."); s.files.push(user); return changed(); }
      const slot = slots.find((x) => !x.user && x.kind === "photo");
      if (!slot) return changed(slots.some((x) => x.kind === "photo") ? "All " + plural(slots.filter((x) => x.kind === "photo").length, "photo") + " are in. Select one to replace it." : "This tool takes your own footage.");
      slot.user = user;
      changed();
    }
    async function fillFrom(listingId) {
      const list = lib.filesIn(listingId).filter((f) => f.kind === "photo").slice(0, need);
      s.files = await Promise.all(list.map(async (f) => ({ kind: "photo", url: await lib.latest(f), name: f.name, ref: f.id })));
      if (here()) changed();
    }

    // ---------- making ----------
    async function work(from, label, job) {
      const input = users().length;
      delete sessions[key]; // coming back mid render starts clean, so the same photo is not charged twice
      Object.assign(s, { rendering: true, error: "", short: false, msg: "" });
      drawBars();
      if (player) player.pause();
      const r = stage.getBoundingClientRect();
      if (r.top < 0 || r.top > innerHeight * 0.6) stage.scrollIntoView({ block: "center" });
      const fx = AH.bits(frame(), { from }), cover = document.createElement("div");
      cover.className = "stage-render"; cover.setAttribute("role", "status");
      cover.innerHTML = "<b>" + label + "</b>";
      hold.appendChild(cover);
      try { const out = await job(); s.rendering = false; return { fx, out, input }; }
      catch (e) {
        s.rendering = false;
        s.error = e.full ? e.message : "That render failed. No credits used.";
        fx.stop(); cover.remove();
        const now = sessions[key];
        if (!now || !now.files.length && !now.slots.some((x) => x.user)) sessions[key] = s;
        if (here()) drawBars(); else AH.toast(s.error, "info");
        return null;
      }
    }
    async function reveal(fx, to) {
      const el = frame();
      fx.attach(el);
      if (compare) compare.set(0);
      if (player) player.pause();
      await fx.settle(to);
      if (!hold.contains(el)) return;
      if (compare) compare.animateTo(0, 50, 900);
      if (player && !AH.still()) player.autoplay();
    }
    function generate() { return isVideo ? makeVideo() : users().length ? makePhoto(s.ver) : showExample(); }
    async function showExample() {
      const p = pair(), done = await work(p.before || p.after, "Rendering the example", () => wait(1150));
      if (!done || !here()) return done && done.fx.stop();
      s.done = "example";
      drawStage(); draw();
      reveal(done.fx, p.after);
    }
    // from: which version to start with. 0 is the original.
    async function makePhoto(from) {
      const was = file();
      if (was && editing.has(was.id)) { s.msg = STILL; return drawBars(); }
      if (!AH.credits.hold(price)) { s.short = true; return drawBars(); }
      if (was) editing.add(was.id);
      const p = pair(), user = slots[0].user, look = looks[s.look] ? lookName(s.look) : tool.title;
      const done = await work(pictureNow().after, "Rendering your photo", async () => {
        const src = was ? await lib.url(was, from) : user.url;
        const [url] = await Promise.all([AH.previewLook(src, p.before, p.after), wait(1150)]);
        const f = was ? lib.adopt(was.id) : await lib.addPhoto({ name: user.name, url: user.url });
        const out = await lib.addVersion(f.id, { toolId: tool.id, look, from, url });
        URL.revokeObjectURL(url);
        return out;
      });
      if (was) editing.delete(was.id);
      AH.credits.settle(price, !!done);
      if (!done) return;
      AH.markGenerated(tool.id);
      if (price) AH.usage.add(tool.title + " on " + done.out.name, price);
      AH.lib.addActivity(tool.title + " on " + done.out.name, done.out.listingId);
      if (!here()) { done.fx.stop(); if (page && page.shows(done.out.id)) page.openFile(done.out.id); return AH.toast(done.out.name + " is ready in My Library", "check"); }
      const typing = document.activeElement === document.body || ws.contains(document.activeElement);
      await openFile(done.out.id);
      if (!here()) return done.fx.stop();
      s.fresh = true;
      s.msg = price ? AH.credText(price) + " used, " + AH.credits.balance + " left." : "";
      drawBars();
      if (typing && !toolbar.contains(document.activeElement)) toolbar.querySelector("button").focus({ preventScroll: true });
      reveal(done.fx, s.pic.after);
    }
    async function makeVideo() {
      const mine = users().length > 0, first = users().find((x) => x.kind === "photo" || x.poster);
      const start = first ? first.poster || first.url : (base.inputs[0] && base.inputs[0].src) || base.poster;
      const done = await work(start, isTemplate ? "Building your tour" : "Rendering your video", () => wait(1700));
      if (!done) return;
      AH.markGenerated(tool.id);
      Object.assign(s, { done: mine ? "mine" : "example", pending: false, fresh: true });
      if (mine) {
        try {
          const f = await lib.addVideo({ id: s.file, toolId: tool.id, look: tool.title, name: tool.title, inputs: isTemplate ? s.files : slots.map((x) => x.user) });
          s.file = f.id;
          if (here()) setAddress({ file: f.id });
          AH.lib.addActivity("Made " + tool.title, f.listingId);
        } catch (e) { s.msg = e.full ? e.message : lib.volatile || "This video could not be saved."; }
      }
      if (!here()) return done.fx.stop();
      drawStage({ quiet: true });
      draw();
      if (mine && !toolbar.contains(document.activeElement) && (document.activeElement === document.body || ws.contains(document.activeElement))) toolbar.querySelector("button").focus({ preventScroll: true });
      reveal(done.fx, videoNow().poster);
    }
    async function pickLook(i) {
      if (s.rendering) return;
      const f = file(), v = version();
      s.look = i;
      if (!users().length) { s.done = null; drawStage(); return draw(); }
      if (v && !s.pending && f && !f.sample && s.ver === f.versions.length) { // a finished photo changes look in place, free
        const p = pair(), url = await AH.previewLook(await lib.url(f, v.from), p.before, p.after).catch(() => null);
        if (!url || s.look !== i || !here()) return;
        await lib.setVersion(f.id, s.ver, { look: lookName(i), url });
        const fresh = s.fresh, msg = s.msg;
        await openFile(f.id);
        s.fresh = fresh; s.msg = msg;
        return drawBars();
      }
      if (v) s.pending = true;
      draw();
    }

    // ---------- what to do with a result ----------
    async function download() {
      if (ev && ev.on) return downloadBracket();
      const f = file(), v = version();
      const st = AH.settings.get();
      const l = f.listingId ? lib.listing(f.listingId) : null;
      const name = AH.settings.fileName(f, (AH.tool(v.toolId) || tool).title, l ? l.name : "", st.format);
      const out = await AH.settings.exportImage(await lib.url(f, s.ver), st.format);
      if (!out || !out.url) return AH.toast("This browser did not keep that picture", "info");
      AH.saveAs(out.url, name.replace(/\.\w+$/, "") + "." + out.ext);
      if (out.fallback && st.format !== "jpg") AH.toast("Saved as JPG. This browser could not convert the photo.", "info");
    }
    function share() {
      const mine = s.done === "mine", v = version();
      let media;
      if (isVideo) { const m = videoNow(); media = { src: m.src, poster: m.poster || "", dur: m.duration || 0, tl: m.timeline, inputs: m.inputs, own: m.own || null, audio: m.audio || null }; }
      else { const p = pictureNow(); media = { src: p.after, inputs: p.before && p.before !== p.after ? [{ src: p.before }] : [] }; }
      media.sim = mine;
      const id = v ? v.toolId : tool.id;
      AH.draft = { toolId: id, kind: isVideo ? "video" : "photo", media, name: mine ? "Your " + AH.tool(id).title + " result" : "The example result" };
      location.hash = "#/publish?tool=" + encodeURIComponent(id) + "&from=result";
    }
    function fileTo(listingId) {
      if (file().sample) { const f = lib.adopt(s.file); s.file = f.id; setAddress({ file: f.id }); }
      lib.moveFile(s.file, listingId);
      chosenListing = listingId;
      draw();
    }
    function save() {
      const l = active(), f = file();
      if (!f.listingId && l && !l.sample) return fileTo(l.id);
      AH.openSheet({
        title: "Save to listing",
        options: [{ label: "New listing", value: "" }].concat(lib.listings().filter((x) => !x.sample || x.id === f.listingId).map((x) => ({ label: x.name, sub: x.sample ? "Sample" : "", value: x.id, active: x.id === f.listingId }))),
        onPick: (o) => {
          if (o.value) { if (o.value !== f.listingId) fileTo(o.value); return refocus("save"); }
          const d = AH.dialog("New listing", '<form class="nl-form"><label><span class="flabel">Listing name</span><input class="inp" id="newListing" type="text" maxlength="60" autocomplete="off" required></label><button class="btn white" type="submit">Save</button></form>', "sheet-dlg");
          d.querySelector("#newListing").focus();
          d.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const name = d.querySelector("#newListing").value.trim(); if (!name) return; d.close(); fileTo(lib.addListing(name).id); refocus("save"); });
        },
      });
    }
    const refocus = (act) => { const b = toolbar.querySelector('[data-tool-act="' + act + '"]'); if (b) b.focus(); };

    // ---------- changing tool: the picture on the canvas comes along ----------
    function switchTo(id, n) {
      if (id === tool.id && n == null) return;
      const f = file(), photo = f && f.kind === "photo" ? null : users().find((x) => x.kind === "photo");
      const q = f && f.kind === "photo" ? { file: f.id, v: (n == null ? s.ver : n) === f.versions.length ? "" : n == null ? s.ver : n } : {};
      AH.carry = photo ? { user: photo } : null;
      AH.go("#/t/" + encodeURIComponent(id) + AH.param(q));
      const at = [document.querySelector("#rail .chip[aria-current]"), $id("hdrTask")].find((el) => el && el.offsetWidth);
      if (at) at.focus({ preventScroll: true });
    }
    function switcher(toolsOnly) {
      const tools = (g) => AH.tilesHTML(g.tools.map((id) => AH.toolTile(AH.tool(id), id === tool.id)), "tool");
      const d = AH.dialog(toolsOnly ? group.label : "Apply another fix",
        (toolsOnly ? "" : '<div class="tilegrid three">' + AH.tilesHTML(AH.groupsIn(group.mode).map((g) => ({ id: g.id, label: g.label, img: AH.toolThumb(AH.tool(g.tools[0])), active: g === group })), "task") + "</div>") +
        (group.tools.length > 1 ? (toolsOnly ? "" : "<h3>" + esc(group.label) + " tools</h3>") + '<div class="tilegrid">' + tools(group) + "</div>" : ""), "drawer left tiles-dlg");
      d.addEventListener("click", (e) => {
        const b = e.target.closest("[data-task], [data-tool]");
        if (!b) return;
        d.close();
        switchTo(b.dataset.tool || AH.GROUPS.find((g) => g.id === b.dataset.task).tools[0]);
      });
    }

    // ---------- the listing beside the canvas ----------
    function panelHTML() {
      const l = active(), all = lib.listings(), files = l ? lib.filesIn(l.id) : [], recent = lib.files().filter((f) => !f.sample && !f.listingId).slice(0, 8);
      const used = new Set(isVideo ? users().map((x) => x.ref).concat(s.file) : [s.file]);
      const thumb = (f) => '<button type="button" class="lthumb" data-file="' + esc(f.id) + '"' + (used.has(f.id) ? ' aria-current="true"' : "") + ' aria-label="' + esc(f.name + (f.look ? ", " + f.look : "")) + '">' + AH.thumbHTML(f) + (f.kind === "video" ? icon("play") : "") + "</button>";
      return '<div class="pn-head"><label><span class="flabel">Listing</span><select class="select" data-listing>' + all.map((x) => '<option value="' + esc(x.id) + '"' + (l && x.id === l.id ? " selected" : "") + ">" + esc(x.name + (x.sample ? " (Sample)" : "")) + "</option>").join("") + "</select></label></div>" +
        '<div class="pn-body">' + (files.length ? '<div class="pgrid">' + files.map(thumb).join("") + "</div>" : '<p class="muted">No photos in this listing yet.</p>') +
        (recent.length ? "<h3>Recent</h3>" + '<div class="pgrid">' + recent.map(thumb).join("") + "</div>" : "") + "</div>" +
        '<div class="pn-foot"><button class="btn sm" type="button" data-padd>Add photos</button><button class="btn sm ghost pn-hide" type="button" data-phide>Hide panel</button></div>';
    }
    const hidden = () => AH.pref(PANEL_KEY) === "1";
    function drawPanel() {
      const html = panelHTML();
      [panel, drawer && drawer.querySelector("[data-panel]")].forEach((el) => { if (el && el._html !== html) { const at = el.querySelector(".pn-body"), y = at ? at.scrollTop : 0; el.innerHTML = el._html = html; el.querySelector(".pn-body").scrollTop = y; } });
      ws.classList.toggle("no-panel", hidden());
      const wide = matchMedia("(min-width: 1280px)").matches;
      $id("panelBtn").textContent = wide ? "Show panel" : "Listing";
      const l = active(), n = l ? lib.filesIn(l.id).length : 0;
      $id("hdrListing").setAttribute("aria-label", "Listing " + plural(n, "file") + (l ? ", " + l.name : ""));
      $id("hdrListing").lastElementChild.textContent = "Listing " + n;
    }
    function openDrawer() {
      drawer = AH.dialog("Your photos", '<div class="panel" data-panel></div>', "drawer right");
      drawer.addEventListener("close", () => { drawer = null; });
      onPanel(drawer);
      drawPanel();
    }
    async function addToListing(files) {
      const l = active(), to = l && !l.sample ? l.id : null;
      let bad = "";
      for (const f of files) {
        try { const read = await AH.readPhoto(f); await lib.addPhoto({ name: read.name, url: read.url, listingId: to }); URL.revokeObjectURL(read.url); }
        catch (e) { bad = e.message; if (e.full) break; }
      }
      if (bad && here()) { s.msg = bad; drawBars(); }
    }
    function onPanel(el) {
      el.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b || s.rendering) return;
        if (b.dataset.file) {
          const f = lib.file(b.dataset.file);
          if (drawer && (!isVideo || need === 1 || f.kind === "video")) drawer.close();
          if (f.kind === "video") return f.toolId === tool.id ? openFile(f.id) : AH.go("#/t/" + encodeURIComponent(f.toolId) + AH.param({ file: f.id }));
          if (isVideo) addFromLibrary(f); else openFile(f.id);
        } else if (b.matches("[data-padd]")) AH.pickFiles("image/*", true, addToListing);
        else if (b.matches("[data-phide]")) { AH.pref(PANEL_KEY, "1"); drawPanel(); $id("panelBtn").focus(); }
      });
      el.addEventListener("change", (e) => { if (e.target.matches("[data-listing]")) { chosenListing = e.target.value; drawPanel(); drawBars(); const sel = (drawer || panel).querySelector("[data-listing]"); if (sel) sel.focus(); } });
    }

    // ---------- events ----------
    slotsEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b || s.rendering) return;
      const act = b.dataset.act, row = b.closest("[data-i]"), i = row ? Number(row.dataset.i) : 0;
      if (act === "reset") { s.files = []; return changed(); }
      if (act === "drop") { s.files.splice(i, 1); return changed(); }
      if (act === "add") return AH.pickFiles(ACCEPT[slots[i].kind], false, (f) => place(f, i));
      if (act === "clear") { slots[i].user = null; if (!isVideo) { Object.assign(s, { file: "", ver: 0, pic: null, done: null, pending: false }); setAddress(); drawStage(); } changed(); return go.focus(); }
      if (act === "up") { const t = slots[i - 1].user; slots[i - 1].user = slots[i].user; slots[i].user = t; changed(); const el = slotsEl.querySelector('[data-i="' + (i - 1) + '"] .slot-main'); return el && el.focus(); }
      if (act === "seek" && player) { player.pause(); player.seekToInput(i); stage.scrollIntoView({ block: "nearest" }); }
    });
    if (evbEl) evbEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ev]");
      if (!b || !ev || ev.busy) return;
      const act = b.dataset.ev, k = b.dataset.evkey;
      if (act === "add") return AH.pickFiles("image/*", false, (files) => evPlace(files, k));
      if (act === "clear") {
        if (ev.frames[k]) { evRevoke(ev.frames[k].url); ev.frames[k] = null; }
        evClearResult(); ev.err = ""; ev.sample = false;
        drawStage(); draw();
        return;
      }
      if (act === "sample") return sampleBracket();
    });
    slotsEl.addEventListener("pointerover", (e) => { const row = e.target.closest(".slot[data-i]"); if (player && row && e.pointerType === "mouse") player.highlight(Number(row.dataset.i)); });
    slotsEl.addEventListener("pointerleave", () => { if (player) player.highlight(null); });
    rail.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.evmode) return setEvMode(b.dataset.evmode === "bracket");
      if (b.dataset.task) switchTo(AH.GROUPS.find((g) => g.id === b.dataset.task).tools[0]);
      else if (b.dataset.look) pickLook(Number(b.dataset.look));
      else if (b.id === "changeTool") switcher(true);
      else if (b.dataset.followName) { const on = AH.toggleFollow(tool.creator); AH.toast((on ? "Following " : "Unfollowed ") + tool.creator, "users"); }
    });
    toolbar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tool-act]");
      if (!b || s.rendering) return;
      const v = version();
      ({ fix: () => switcher(), rerun: () => (isVideo ? makeVideo() : makePhoto(v.from)), download, save, share })[b.dataset.toolAct]();
    });
    $id("versions").addEventListener("click", (e) => {
      const b = e.target.closest("[data-version]");
      if (!b || s.rendering) return;
      const n = Number(b.dataset.version), f = file(), v = f.versions[n - 1];
      if (v && v.toolId !== tool.id && !s.pending && s.ver) return switchTo(v.toolId, n);
      openFile(f.id, n).then(() => { const el = $id("versions").querySelector('[data-version="' + n + '"]'); if (el) el.focus(); });
    });
    $id("panelBtn").addEventListener("click", () => {
      if (!matchMedia("(min-width: 1280px)").matches) return openDrawer();
      AH.pref(PANEL_KEY, null); drawPanel(); panel.querySelector("select").focus();
    });
    onPanel(panel);
    AH.dropZone(ws, (files, e) => {
      if (ev && ev.on) { const slotEl = e.target.closest ? e.target.closest("[data-evslot]") : null; return evPlace(files, slotEl ? slotEl.dataset.evslot : null); }
      const row = e.target.closest(".slot[data-i]");
      place(files, row && files.length === 1 && !isTemplate ? Number(row.dataset.i) : null);
    });
    root.querySelectorAll(".madewith [data-open]").forEach((el) => el.addEventListener("click", () => { location.hash = "#/post/" + encodeURIComponent(el.dataset.open); }));

    const hdrTask = $id("hdrTask"), hdrListing = $id("hdrListing");
    hdrTask.hidden = hdrListing.hidden = false;
    hdrTask.firstElementChild.textContent = group.label;
    hdrTask.setAttribute("aria-label", group.label + ", choose another fix");
    hdrTask.onclick = () => switcher();
    hdrListing.onclick = openDrawer;

    const onLib = () => {
      if (!here()) return;
      drawPanel();
      if (s.rendering) return;
      if (!s.file || file()) return drawBars();
      // another tab deleted the file on the canvas
      Object.assign(s, { file: "", ver: 0, pic: null, done: null, pending: false });
      if (!isVideo) slots[0].user = null;
      setAddress();
      drawStage();
      draw();
    };
    const onCredits = () => { if (!here()) return; if (s.short && price <= AH.credits.balance) s.short = false; if (!s.rendering) drawBars(); };
    const onSize = () => { if (here()) drawPanel(); };
    window.addEventListener("ah:lib", onLib); window.addEventListener("ah:state", onCredits); window.addEventListener("resize", onSize);
    leave = () => { window.removeEventListener("ah:lib", onLib); window.removeEventListener("ah:state", onCredits); window.removeEventListener("resize", onSize); if (player) player.pause(); leave = page = null; };
    page = { openFile, shows: (id) => here() && s.file === id && !s.rendering };

    // ---------- opening ----------
    const at = q.file && lib.file(q.file);
    if (at && at.listingId) chosenListing = at.listingId;
    if (carry && carry.user) { const x = isTemplate ? null : slots.find((y) => y.kind === "photo"); if (isTemplate) s.files.push(carry.user); else if (!isVideo) usePhoto(carry.user); else if (x) x.user = carry.user; }
    if (q.listing && lib.listing(q.listing)) chosenListing = q.listing;
    const bar = rail.querySelector(".taskbar"), chip = bar.querySelector("[aria-current]");
    bar.scrollLeft = chip.offsetLeft - bar.offsetLeft - 48;
    drawStage({ sweep: !post && !users().length && !q.file });
    draw();
    if (handoff) place(handoff.files);
    else if (q.file) openFile(q.file, q.v ? Number(q.v) : null);
    else if (q.listing && isTemplate) fillFrom(q.listing);
  };
})();
