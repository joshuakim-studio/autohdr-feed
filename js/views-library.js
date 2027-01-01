/* My Library: every photo, listing and saved tool in one place, plus the listing page where a batch finishes. */
(function () {
  const AH = window.AH, esc = AH.esc, icon = AH.icon;
  const V = (AH.views = AH.views || {});
  const count = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  const isPhoto = (f) => f.kind === "photo", edited = (f) => f.versions.length > 0;
  // A photo opens in the tool that made it, a new one in the everyday HDR tool.
  const openHref = (f) => "#/t/" + encodeURIComponent(f.toolId || "model-iris") + AH.param({ file: f.id });
  // A picture this browser failed to keep gets a plain icon instead of a broken image.
  AH.thumbHTML = (f) => { const src = AH.lib.thumb(f); return src ? '<img src="' + esc(src) + '" alt="" loading="lazy">' : icon("image"); };
  const pictureOf = (f) => AH.thumbHTML(f) + (isPhoto(f) ? "" : icon("play"));
  const waiting = (f) => isPhoto(f) && !edited(f) && !AH.jobs.has(f.id);
  let leave = null;

  AH.listingCardHTML = function (l) {
    const files = AH.lib.filesIn(l.id), todo = files.filter(waiting).length, pics = files.slice(0, 3);
    return '<a class="lcard" href="#/library?listing=' + encodeURIComponent(l.id) + '"><span class="lc-pics n' + pics.length + '">' + pics.map(AH.thumbHTML).join("") + "</span>" +
      "<b>" + esc(l.name) + "</b><span>" + count(files.length, "file") + (todo ? ", " + todo + " to edit" : "") + (l.sample ? ", sample" : "") + "</span></a>";
  };
  function fileCardHTML(f) {
    const l = f.listingId && AH.lib.listing(f.listingId);
    return '<article class="lfcard" data-file="' + esc(f.id) + '"><a href="' + openHref(f) + '" aria-label="Open ' + esc(f.name) + '">' + pictureOf(f) + "</a>" +
      '<div class="lf-row"><div><b>' + esc(f.name) + "</b><span>" + esc((f.look || "Original") + (l ? ", " + l.name : "")) + "</span></div>" +
      '<button class="iconbtn" type="button" data-menu aria-haspopup="dialog" aria-label="Actions for ' + esc(f.name) + '">' + icon("chevronDown", "sm") + "</button></div></article>";
  }

  function undoToast(msg, onUndo) {
    const host = document.getElementById("toasts"), el = document.createElement("div");
    el.className = "toast toast-undo";
    el.innerHTML = icon("trash", "sm") + "<span>" + esc(msg) + '</span><button class="toast-act" type="button">Undo</button>';
    host.appendChild(el);
    const close = () => { el.classList.add("out"); setTimeout(() => el.remove(), 320); };
    const timer = setTimeout(close, 6000);
    el.querySelector("button").addEventListener("click", () => { clearTimeout(timer); close(); onUndo(); });
  }
  async function shareFile(f) {
    const tool = AH.tool(f.toolId), l = f.listingId && AH.lib.listing(f.listingId);
    const media = isPhoto(f)
      ? { src: await AH.lib.latest(f), inputs: [{ src: await AH.lib.url(f, 0) }] }
      : { src: f.src, poster: f.poster || "", dur: (tool.sample || {}).duration || 0, tl: (tool.sample || {}).timeline || null, inputs: (tool.sample || {}).inputs || [] };
    AH.draft = { toolId: f.toolId, kind: f.kind, media, name: f.name, title: l ? l.name : "" };
    location.hash = "#/publish?tool=" + encodeURIComponent(f.toolId) + "&from=result";
  }
  function moveFile(f) {
    AH.openSheet({
      title: "Move " + f.name,
      options: AH.lib.listings().map((l) => ({ label: l.name, sub: l.sample ? "Sample" : "", value: l.id, active: l.id === f.listingId })),
      onPick: (o) => { if (o.value !== f.listingId && AH.lib.moveFile(f.id, o.value)) AH.toast("Moved to " + o.label, "folder"); },
    });
  }
  function fileMenu(f) {
    const acts = [];
    if (isPhoto(f) && edited(f)) acts.push(["Download", async () => {
      const st = AH.settings.get();
      const out = await AH.settings.exportImage(await AH.lib.latest(f), st.format);
      if (out && out.url) AH.saveAs(out.url, f.name.replace(/\.\w+$/, "") + "." + out.ext);
    }]);
    if (isPhoto(f) ? edited(f) : f.src) acts.push(["Share to feed", () => shareFile(f)]);
    acts.push(["Move to another listing", () => moveFile(f)], ["Delete", () => { AH.lib.deleteFile(f.id); undoToast(f.name + " moved to Trash", () => AH.lib.restoreFile(f.id)); }]);
    AH.openSheet({ title: f.name, options: acts.map(([label, run]) => ({ label, run })), onPick: (o) => o.run() });
  }

  V.library = function (root) {
    if (leave) leave();
    const q = AH.query(), lib = AH.lib, listing = q.listing ? lib.listing(q.listing) : null;
    const old = { photos: "photo", videos: "video" }[q.tab]; // links from the previous version
    const tab = q.listing ? "listings" : ["listings", "saved", "trash"].includes(q.tab) ? q.tab : "all";
    let kind = old || "", needle = "", drawMain;

    root.innerHTML = '<div class="lib"><nav class="lib-side" aria-label="My Library"><h1>My Library</h1><div class="lib-tabs"></div><p class="lib-warn" role="status"></p></nav><div class="lib-main" id="libMain"></div></div>';
    const main = root.querySelector("#libMain");
    const savedPosts = () => Object.keys(AH.state.saves).map(AH.feedItem).filter(Boolean);
    function drawSide() {
      const n = { all: lib.files().length, listings: lib.listings().length, saved: lib.savedTools().length + savedPosts().length, trash: lib.trash().length };
      root.querySelector(".lib-tabs").innerHTML = [["all", "All"], ["listings", "Listings"], ["saved", "Saved"], ["trash", "Trash"]].map(([id, label]) =>
        '<a href="#/library?tab=' + id + '"' + (id === tab ? ' aria-current="page"' : "") + ">" + label + " <em>" + n[id] + "</em></a>").join("");
      root.querySelector(".lib-warn").textContent = lib.volatile;
    }
    const head = (title, right) => '<div class="lib-head"><h2>' + title + "</h2>" + (right || "") + "</div>";
    const NEW = '<button class="btn white" type="button" data-new>New listing</button>';

    // ---------- All, Listings, Saved, Trash ----------
    function drawAll() {
      main.innerHTML = head("All files", NEW) +
        '<div class="lib-bar"><div class="seg" role="group" aria-label="File type">' + [["", "All"], ["photo", "Photos"], ["video", "Videos"]].map(([k, l]) => '<button type="button" data-kind="' + k + '" aria-pressed="' + (k === kind) + '">' + l + "</button>").join("") + "</div>" +
        '<label class="search">' + icon("search", "sm") + '<input type="search" aria-label="Search your files" placeholder="Search your files" value="' + esc(needle) + '"></label></div><div data-files></div>';
      drawFiles();
    }
    function drawFiles() {
      const files = lib.files().filter((f) => (!kind || f.kind === kind) && (!needle || [f.name, f.look, (lib.listing(f.listingId) || {}).name].join(" ").toLowerCase().includes(needle.toLowerCase())));
      const host = main.querySelector("[data-files]"), at = document.activeElement, card = host.contains(at) && at.closest("[data-file]");
      const html = files.length ? '<div class="lfgrid">' + files.map(fileCardHTML).join("") + "</div>"
        : '<div class="empty"><h3>' + (needle || kind ? "No files match" : "No files yet") + "</h3><p>" + (needle || kind ? "Try another word or type." : "Photos and videos you make are kept here.") + "</p></div>";
      if (host._html === html) return;
      host.innerHTML = host._html = html;
      if (card) (host.querySelector('[data-file="' + card.dataset.file + '"] ' + (at.matches("[data-menu]") ? "[data-menu]" : "a")) || main.querySelector("[data-new]")).focus({ preventScroll: true });
    }
    function drawListings() {
      const all = lib.listings();
      main.innerHTML = head("Listings", NEW) + (all.length ? '<div class="lrow">' + all.map(AH.listingCardHTML).join("") + "</div>" : '<div class="empty"><h3>No listings yet</h3><p>A listing keeps one property\'s photos together.</p></div>');
    }
    function drawSaved() {
      const tools = lib.savedTools().map(AH.tool), posts = savedPosts(), held = main.contains(document.activeElement);
      main.innerHTML = head("Saved") +
        (tools.length ? '<h3 class="lib-h3">Tools</h3><div class="grid-tools">' + tools.map(AH.toolCardHTML).join("") + "</div>" : "") +
        (posts.length ? '<h3 class="lib-h3">Posts</h3><div class="fgrid">' + posts.map((p) => AH.fcardHTML(p)).join("") + "</div>" : "") +
        (tools.length || posts.length ? "" : '<div class="empty"><h3>Nothing saved yet</h3><p>Tools and posts you save are kept here.</p><a class="btn" href="#/?mode=all">See all tools</a></div>');
      AH.bindToolHover(main); AH.hydrateLazy(main);
      const grid = main.querySelector(".fgrid");
      if (grid) AH.bindFeed(grid);
      if (held) main.querySelector("a, button").focus({ preventScroll: true });
    }
    function drawTrash() {
      const files = lib.trash();
      main.innerHTML = head("Trash", files.length ? '<button class="btn" type="button" data-empty>Empty Trash</button>' : "") +
        (files.length ? '<div class="lfgrid">' + files.map((f) => '<article class="lfcard" data-file="' + esc(f.id) + '"><div class="lf-pic">' + pictureOf(f) + '</div><div class="lf-row"><div><b>' + esc(f.name) + "</b><span>" + esc(f.look || "Original") + '</span></div><button class="btn sm" type="button" data-restore aria-label="Restore ' + esc(f.name) + '">Restore</button></div></article>').join("") + "</div>"
          : '<div class="empty"><h3>Trash is empty</h3><p>Deleted files stay here until you empty it.</p></div>');
    }

    // ---------- one listing ----------
    const tiles = new Map(); // fileId -> { el, sig, fx }
    let look = "";
    function mainLook(files) {
      const n = {};
      files.forEach((f) => { if (AH.LISTING_LOOKS.includes(f.toolId)) n[f.toolId] = (n[f.toolId] || 0) + 1; });
      return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || "model-iris";
    }
    function drawTile(f) {
      const job = AH.jobs.get(f.id), state = job ? job.state : !isPhoto(f) ? "video" : edited(f) ? "ready" : "original";
      const sig = state + "|" + f.versions.length + "|" + AH.lib.thumb(f) + "|" + f.name, now = tiles.get(f.id);
      if (now && now.sig === sig) return now.el;
      const el = document.createElement("article"), busy = state === "waiting" || state === "editing";
      el.className = "ltile"; el.dataset.state = state; el.dataset.file = f.id;
      const words = { waiting: "Waiting", editing: "Editing", original: "Original", failed: job && job.reason }[state] || f.look;
      el.innerHTML = (busy || state === "failed" ? '<div class="lf-pic">' + pictureOf(f) + "</div>" : '<a class="lf-pic" href="' + openHref(f) + '" aria-label="Open ' + esc(f.name) + '">' + pictureOf(f) + "</a>") +
        '<div class="lf-row"><div><b>' + esc(f.name) + "</b><span>" + esc(words) + "</span></div>" +
        (busy ? "" : state === "failed" ? '<button class="btn sm" type="button" data-retry>Retry</button><button class="btn sm ghost" type="button" data-remove>Remove</button>'
          : '<button class="iconbtn" type="button" data-menu aria-haspopup="dialog" aria-label="Actions for ' + esc(f.name) + '">' + icon("chevronDown", "sm") + "</button>") + "</div>";
      const tile = { el, sig, fx: null };
      if (now) {
        const held = now.el.contains(document.activeElement);
        now.el.replaceWith(el);
        if (held) { const b = el.querySelector("a, button"); if (b) b.focus(); }
      }
      tiles.set(f.id, tile);
      if (el.isConnected) {
        if (state === "editing") tile.fx = AH.bits(el.querySelector(".lf-pic"), { from: AH.lib.thumb(f) });
        else if (now && now.fx) { if (state === "ready") { now.fx.attach(el.querySelector(".lf-pic")); now.fx.settle(AH.lib.thumb(f)); } else now.fx.stop(); }
      }
      return el;
    }
    function drawListing() {
      const l = lib.listing(listing.id);
      if (!l) { location.hash = "#/library?tab=listings"; return; }
      const files = lib.filesIn(l.id), photos = files.filter(isPhoto), done = photos.filter(edited), todo = photos.filter(waiting);
      const busy = photos.some((f) => { const j = AH.jobs.get(f.id); return j && j.state !== "failed"; });
      look = look || mainLook(files);
      if (!main.querySelector(".ltiles")) {
        main.innerHTML = '<div class="lib-head"><div><a class="linkish" href="#/library?tab=listings">Listings</a><h2>' + esc(l.name) + '</h2><p class="lib-sub" role="status"></p></div><div class="lib-acts"></div></div><div class="ltiles lfgrid"></div><p class="lib-foot">Demo downloads are 1600 px JPEGs.</p>';
      }
      main.querySelector(".lib-sub").textContent = busy ? done.length + " of " + photos.length + " done" : (l.sample ? "Sample project, " : "") + count(files.length, "file");
      const plan = AH.batchPlan(todo.length, AH.tool(look)), acts = main.querySelector(".lib-acts"), edit = !busy && todo.length;
      const html = (edit ? '<button class="btn" type="button" data-look-pick aria-haspopup="dialog">Look: ' + esc(AH.tool(look).title) + '</button><button class="btn white" type="button" data-edit>' + esc(plan.label) + "</button>" : "") +
        (done.length ? '<button class="btn' + (edit ? "" : " white") + '" type="button" data-zip' + (busy ? " disabled" : "") + ">Download all</button>" : "") +
        (photos.length ? '<a class="btn" href="#/t/pure-allure?listing=' + encodeURIComponent(l.id) + '">Make a video</a>' : "") +
        (done.length ? '<button class="btn" type="button" data-share-all' + (busy ? " disabled" : "") + ">Share listing</button>" : "") +
        '<button class="btn' + (files.length ? "" : " white") + '" type="button" data-add>Add photos</button>' +
        (edit && plan.note ? '<p class="lib-note">' + esc(plan.note) + "</p>" : "");
      if (acts._html !== html) {
        const held = acts.contains(document.activeElement);
        acts.innerHTML = acts._html = html;
        if (held) (acts.querySelector("button:not(:disabled)") || acts).focus();
      }
      const grid = main.querySelector(".ltiles"), ids = new Set(files.map((f) => f.id));
      tiles.forEach((t, id) => { if (!ids.has(id)) { if (t.fx) t.fx.stop(); t.el.remove(); tiles.delete(id); } });
      files.forEach((f, i) => { const el = drawTile(f); if (grid.children[i] !== el) grid.insertBefore(el, grid.children[i] || null); });
    }
    async function shareListing() {
      const files = lib.filesIn(listing.id).filter((f) => isPhoto(f) && edited(f)), assets = [];
      for (const f of files) assets.push({ url: await lib.latest(f), toolId: f.toolId, name: f.name });
      const top = mainLook(files);
      AH.draft = { toolId: assets.some((a) => a.toolId === top) ? top : assets[0].toolId, kind: "shoot", assets, name: count(assets.length, "photo") + " from " + listing.name, title: listing.name };
      location.hash = "#/publish?tool=" + encodeURIComponent(AH.draft.toolId) + "&from=result";
    }

    if (q.listing && !listing) { main.innerHTML = '<div class="empty"><h2>Listing not found</h2><p>It may be saved in another browser.</p><a class="btn" href="#/library?tab=listings">See your listings</a></div>'; drawMain = () => {}; }
    else drawMain = listing ? drawListing : { all: drawAll, listings: drawListings, saved: drawSaved, trash: drawTrash }[tab];

    main.addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const card = b.closest("[data-file]"), id = card && card.dataset.file, d = b.dataset;
      if (d.kind != null) { kind = d.kind; main.querySelectorAll("[data-kind]").forEach((x) => x.setAttribute("aria-pressed", x === b)); drawFiles(); }
      else if (d.new != null) AH.openUploadModal({});
      else if (d.menu != null) fileMenu(lib.file(id));
      else if (d.restore != null) { lib.restoreFile(id); AH.toast("Restored", "check"); }
      else if (d.empty != null) {
        const ask = AH.dialog("Empty Trash?", "<p>" + count(lib.trash().length, "file") + ' will be deleted from this browser for good.</p><div class="dlg-act"><button class="btn" type="button" data-close>Keep files</button><button class="btn white" type="button" data-yes>Empty Trash</button></div>');
        ask.querySelector("[data-yes]").addEventListener("click", () => { ask.close(); lib.emptyTrash(); });
      }
      else if (d.add != null) AH.openUploadModal({ listingId: listing.id });
      else if (d.edit != null) {
        const todo = lib.filesIn(listing.id).filter(waiting), plan = AH.batchPlan(todo.length, AH.tool(look));
        if (plan.n) AH.runListing(listing.id, look, todo.slice(0, plan.n).map((f) => f.id)); else AH.credits.reset();
      }
      else if (d.lookPick != null) {
        const p = AH.dialog("Look for this listing", '<div class="tilegrid">' + AH.tilesHTML(AH.LISTING_LOOKS.map((x) => AH.toolTile(AH.tool(x), x === look)), "look") + "</div>", "tiles-dlg");
        p.addEventListener("click", (ev) => { const t = ev.target.closest("[data-look]"); if (t) { look = t.dataset.look; p.close(); drawListing(); } });
      }
      else if (d.zip != null) {
        b.disabled = true; b.textContent = "Packing";
        try { await AH.downloadListing(listing.id); } catch (err) { AH.toast("The download could not be made", "info"); }
        b.disabled = false; b.textContent = "Download all";
      }
      else if (d.shareAll != null) shareListing();
      else if (d.retry != null) AH.runListing(listing.id, AH.jobs.get(id).toolId, [id]);
      else if (d.remove != null) { AH.jobs.delete(id); lib.deleteFile(id); undoToast("Moved to Trash", () => lib.restoreFile(id)); }
    });
    main.addEventListener("input", (e) => { if (e.target.type === "search") { needle = e.target.value.trim(); drawFiles(); } });

    const onLib = () => { if (!main.isConnected) return leave && leave(); drawSide(); if (tab === "all" && main.querySelector("[data-files]")) drawFiles(); else drawMain(); };
    let shown = Object.keys(AH.state.saves).join();
    const onState = () => {
      if (!main.isConnected) return;
      if (listing) return drawMain();
      const now = Object.keys(AH.state.saves).join();
      if (now === shown) return;
      shown = now;
      drawSide();
      if (tab === "saved") drawMain();
    };
    window.addEventListener("ah:lib", onLib); window.addEventListener("ah:state", onState);
    leave = () => { window.removeEventListener("ah:lib", onLib); window.removeEventListener("ah:state", onState); tiles.forEach((t) => t.fx && t.fx.stop()); leave = null; };
    drawSide();
    drawMain();
  };
})();
