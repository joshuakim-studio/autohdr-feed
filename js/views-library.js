/* Views: My Library, the batch upload modal, and the saved tools shelf. */
(function () {
  const AH = window.AH;
  const esc = AH.esc;
  const icon = AH.icon;
  const V = (AH.views = AH.views || {});

  AH.libUI = { tab: "all", q: "", listing: "" };
  const TABS = [["all", "All"], ["listings", "Listings"], ["photos", "Photos"], ["videos", "Videos"], ["saved", "Saved tools"]];

  function tabCounts() {
    const files = AH.lib.files();
    return {
      all: files.length,
      listings: AH.lib.listings().length,
      photos: files.filter((f) => f.kind !== "video").length,
      videos: files.filter((f) => f.kind === "video").length,
      saved: AH.lib.savedTools().filter((id) => AH.tool(id)).length,
    };
  }

  function statusPill(status) {
    const ready = status === "Ready";
    return '<span class="ls-status ' + (ready ? "ready" : "draft") + '">' + esc(status || "Draft") + "</span>";
  }

  function listingCard(l, files) {
    const own = files.filter((f) => f.listingId === l.id);
    const photos = own.filter((f) => f.kind !== "video").length;
    const videos = own.length - photos;
    const parts = [];
    if (photos) parts.push(photos + (photos === 1 ? " photo" : " photos"));
    if (videos) parts.push(videos + (videos === 1 ? " video" : " videos"));
    const thumbs = own.slice(0, 4).map((f) => '<span class="lsc-th"><img src="' + esc(f.kind === "video" ? (f.poster || "") : (f.after || f.before || "")) + '" alt="" loading="lazy"></span>').join("");
    return '<article class="lscard" data-listing="' + esc(l.id) + '">' +
      '<button class="lscard-open" type="button" data-lib-listing="' + esc(l.id) + '" aria-label="Open ' + esc(l.name) + '">' +
        (own.length ? '<span class="lsc-collage">' + thumbs + "</span>" : '<span class="lsc-collage empty">' + icon("folder") + "</span>") +
      "</button>" +
      '<div class="lscard-body">' +
        '<div class="lscard-top"><h3>' + esc(l.name) + "</h3>" + statusPill(l.status) + "</div>" +
        '<p class="lscard-sub">' + (parts.length ? parts.join(" · ") : "Empty listing") + (l.sample ? '<span class="ls-tag">Sample project</span>' : "") + "</p>" +
        '<div class="lscard-foot"><button class="btn xs" type="button" data-lib-listing="' + esc(l.id) + '">View files' + icon("arrowRight", "sm") + "</button></div>" +
      "</div></article>";
  }

  function fileCard(f, listings) {
    const l = listings.find((x) => x.id === f.listingId);
    const t = AH.tool(f.toolId);
    const isVideo = f.kind === "video";
    const src = isVideo ? (f.poster || "") : (f.after || f.before || "");
    const opts = listings.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === f.listingId ? " selected" : "") + ">" + esc(x.name) + "</option>").join("");
    return '<article class="lfcard" data-file="' + esc(f.id) + '">' +
      '<button class="lf-thumb" type="button" data-act="compare" aria-label="' + (isVideo ? "Preview " : "Before and after preview: ") + esc(f.name) + '">' +
        '<img src="' + esc(src) + '" alt="" loading="lazy">' +
        (isVideo ? '<span class="lf-play">' + icon("play", "sm") + "</span>" : "") +
        '<span class="lf-look">' + esc(f.look || "Original") + "</span>" +
        '<span class="lf-ba">' + icon(isVideo ? "video" : "compare", "sm") + (isVideo ? "Preview" : "Before / After") + "</span>" +
      "</button>" +
      '<div class="lf-body">' +
        '<div class="lf-name" title="' + esc(f.name) + '">' + esc(f.name) + "</div>" +
        '<div class="lf-sub"><span class="lf-listing">' + esc(l ? l.name : "No listing") + '</span><span class="lf-status ' + (f.status === "Ready" ? "ready" : "draft") + '">' + esc(f.status || "Draft") + "</span>" + (f.sample ? '<span class="ls-tag">Sample</span>' : "") + "</div>" +
        '<div class="lf-acts">' +
          '<button class="lf-act" type="button" data-act="compare">' + icon("compare", "sm") + "<span>Before / After</span></button>" +
          '<a class="lf-act" href="#/t/' + encodeURIComponent(f.toolId) + '" title="Re-edit with ' + esc(t ? t.title : "this tool") + '">' + icon("wand", "sm") + "<span>Re-edit</span></a>" +
          '<button class="lf-act" type="button" data-act="download">' + icon("down", "sm") + "<span>Download</span></button>" +
          '<button class="lf-act" type="button" data-act="share">' + icon("share", "sm") + "<span>Share to Feed</span></button>" +
          '<button class="lf-act danger" type="button" data-act="delete">' + icon("trash", "sm") + "<span>Delete</span></button>" +
        "</div>" +
        '<label class="lf-move"><span>Move to</span><select data-act="move" aria-label="Move ' + esc(f.name) + ' to another listing">' + opts + "</select></label>" +
      "</div></article>";
  }

  function emptySearch() {
    return '<div class="empty"><h3>Nothing matches that search</h3><p>Try a different word, or clear the search.</p><button class="btn" type="button" data-lib-clear>Clear search</button></div>';
  }

  // ------------------------------------------------------------ file actions
  function downloadFile(f) {
    const isVideo = f.kind === "video";
    const url = isVideo ? (f.src || "") : (f.after || f.before || "");
    if (!url) { AH.toast("Nothing to download for this file", "info"); return; }
    const a = document.createElement("a");
    const base = (f.name || "listing-photo").replace(/\.[^.]+$/, "");
    const m = /\.([a-z0-9]+)(?:$|\?)/i.exec(url.split("?")[0]);
    const ext = url.indexOf("data:") === 0 ? "jpg" : m ? m[1].toLowerCase() : "jpg";
    const look = (f.look || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    a.href = url;
    a.download = isVideo ? (f.name || base + "." + ext) : base + (look ? "-" + look : "") + "." + ext;
    document.body.appendChild(a);
    a.click();
    a.remove();
    AH.toast("Downloading " + a.download, "check");
  }

  function shareFile(f) {
    const t = AH.tool(f.toolId);
    if (!t) { AH.toast("This file's tool is not available", "info"); return; }
    const l = AH.lib.listing(f.listingId);
    if (f.kind === "video") {
      AH.draft = { toolId: t.id, kind: "video", name: f.name, title: l ? l.name : "", media: { src: f.src, poster: f.poster || "", dur: f.dur || 0, tl: null, inputs: [] } };
    } else {
      AH.draft = { toolId: t.id, kind: "photo", name: f.name, title: l ? l.name : "", media: { src: f.after, inputs: f.before ? [{ src: f.before }] : [] } };
    }
    location.hash = "#/publish?tool=" + encodeURIComponent(t.id) + "&from=result";
  }

  function undoToast(msg, onUndo) {
    const host = document.getElementById("toasts");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "toast toast-undo";
    el.innerHTML = icon("trash", "sm") + "<span>" + esc(msg) + '</span><button class="toast-act" type="button">Undo</button>';
    host.appendChild(el);
    let closed = false;
    const close = () => { if (closed) return; closed = true; el.classList.add("out"); setTimeout(() => el.remove(), 320); };
    const timer = setTimeout(close, 6000);
    el.querySelector(".toast-act").addEventListener("click", () => { clearTimeout(timer); close(); onUndo(); });
    while (host.children.length > 3) host.firstChild.remove();
  }

  function openPreview(f) {
    const l = AH.lib.listing(f.listingId);
    const t = AH.tool(f.toolId);
    const isVideo = f.kind === "video";
    const dlg = document.createElement("dialog");
    dlg.className = "lib-dlg";
    dlg.setAttribute("aria-label", "Preview " + f.name);
    dlg.innerHTML = '<div class="lib-dlg-in">' +
      '<button class="iconbtn lib-dlg-x" type="button" data-close aria-label="Close preview">' + icon("close") + "</button>" +
      '<div class="lib-dlg-media" id="libDlgMedia"></div>' +
      '<div class="lib-dlg-bar">' +
        "<div><h3>" + esc(f.name) + "</h3><p>" + esc(l ? l.name : "") + (f.look ? " · " + esc(f.look) : "") + (f.sample ? " · Sample project" : "") + "</p></div>" +
        '<div class="lib-dlg-acts">' +
          (t ? '<a class="btn sm" href="#/t/' + encodeURIComponent(t.id) + '">' + icon("wand", "sm") + "Re-edit</a>" : "") +
          '<button class="btn sm" type="button" data-dlg="download">' + icon("down", "sm") + "Download</button>" +
          '<button class="btn sm" type="button" data-dlg="share">' + icon("share", "sm") + "Share to Feed</button>" +
        "</div>" +
      "</div></div>";
    document.body.appendChild(dlg);
    const media = dlg.querySelector("#libDlgMedia");
    if (isVideo) {
      media.innerHTML = AH.playerHTML({ src: f.src || "", poster: f.poster || "", duration: f.dur || 0, timeline: null, inputs: [] });
      AH.initPlayer(media, { duration: f.dur || 0 });
    } else {
      media.innerHTML = AH.compareHTML({ before: f.before || null, after: f.after || f.before || "", alt: f.name + " after " + (f.look || "edit"), beforeAlt: f.name + " before", eager: true, pos: 50 });
      AH.initCompare(media, {});
    }
    const onHash = () => dlg.close();
    window.addEventListener("hashchange", onHash);
    dlg.querySelector("[data-close]").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => { window.removeEventListener("hashchange", onHash); dlg.remove(); });
    dlg.querySelector('[data-dlg="download"]').addEventListener("click", () => downloadFile(f));
    dlg.querySelector('[data-dlg="share"]').addEventListener("click", () => { dlg.close(); shareFile(f); });
    dlg.showModal();
  }

  // ------------------------------------------------------------ library view
  V.library = function (root) {
    const ui = AH.libUI;
    const q = AH.query();
    if (q.tab && TABS.some((x) => x[0] === q.tab)) ui.tab = q.tab;
    if (q.listing) ui.listing = q.listing;
    if (q.q != null) ui.q = q.q;

    root.innerHTML =
      '<div class="lib view">' +
        '<div class="lib-head">' +
          '<div><p class="lib-eyebrow">Your workspace</p><h1>My Library</h1>' +
          '<p class="lede">Every photo you uploaded, grouped by listing, ready to compare, re-edit, or share.</p></div>' +
          '<div class="lib-actions">' +
            '<button class="btn" id="libNewListing" type="button">' + icon("plus", "sm") + "New listing</button>" +
            '<button class="btn white" id="libUpload" type="button">' + icon("upload", "sm") + "Upload files</button>" +
          "</div>" +
        "</div>" +
        '<div class="lib-bar">' +
          '<div class="seg" id="libTabs" role="tablist" aria-label="Library views"></div>' +
          '<form class="search" id="libSearch" role="search">' + icon("search") +
            '<input type="search" id="libQ" placeholder="Search files, listings, or tools" aria-label="Search My Library" value="' + esc(ui.q) + '">' +
          "</form>" +
        "</div>" +
        '<div id="libBody"></div>' +
      "</div>";

    const tabsEl = root.querySelector("#libTabs");
    const bodyEl = root.querySelector("#libBody");
    const qInput = root.querySelector("#libQ");

    function drawTabs() {
      const c = tabCounts();
      tabsEl.innerHTML = TABS.map(([k, label]) =>
        '<button type="button" role="tab" data-tab="' + k + '" class="' + (ui.tab === k ? "active" : "") + '" aria-selected="' + (ui.tab === k) + '">' +
        label + " <em>" + (c[k] || 0) + "</em></button>").join("");
    }

    function drawBody() {
      const files = AH.lib.files();
      const listings = AH.lib.listings();
      const s = (ui.q || "").trim().toLowerCase();
      const hayFile = (f) => {
        const l = listings.find((x) => x.id === f.listingId);
        const t = AH.tool(f.toolId);
        return [f.name, l ? l.name : "", f.look || "", f.status || "", t ? t.title : ""].join(" ").toLowerCase();
      };
      const showFiles = (arr) => '<div class="lib-files">' + arr.map((f) => fileCard(f, listings)).join("") + "</div>";
      let html = "";

      if (ui.tab === "saved") {
        const saved = AH.lib.savedTools().map((id) => AH.tool(id)).filter((t) => t && (!s || [t.title, t.creator, (t.categories || []).join(" "), t.summary || ""].join(" ").toLowerCase().indexOf(s) >= 0));
        html = saved.length
          ? '<div class="lib-sec-head"><h2>Saved tools</h2><span>' + saved.length + (saved.length === 1 ? " tool" : " tools") + "</span></div>" +
            '<div class="grid-tools lib-saved">' + saved.map(AH.toolCardHTML).join("") + "</div>"
          : '<div class="empty"><h3>' + (s ? "No saved tools match that search" : "No saved tools yet") + "</h3>" +
            "<p>" + (s ? "Try a different word." : "Tap the bookmark on any tool in Create, or on a tool page, and it shows up here.") + "</p>" +
            (s ? "" : '<a class="btn" href="#/">Browse tools</a>') + "</div>";
        bodyEl.innerHTML = html;
        AH.bindToolHover(bodyEl);
        AH.hydrateLazy(bodyEl);
        AH.hydrateIcons(bodyEl);
        return;
      }

      if (ui.tab === "listings") {
        const ls = listings.filter((l) => !s || (l.name + " sample project").toLowerCase().indexOf(s) >= 0);
        html = ls.length ? '<div class="lib-listings">' + ls.map((l) => listingCard(l, files)).join("") + "</div>" : emptySearch();
        bodyEl.innerHTML = html;
        AH.hydrateLazy(bodyEl);
        AH.hydrateIcons(bodyEl);
        return;
      }

      if (ui.tab === "photos" || ui.tab === "videos") {
        const want = ui.tab === "photos" ? "photo" : "video";
        let arr = files.filter((f) => (f.kind === "video" ? "video" : "photo") === want && (!s || hayFile(f).indexOf(s) >= 0));
        if (ui.listing) arr = arr.filter((f) => f.listingId === ui.listing);
        if (arr.length) html = showFiles(arr);
        else if (s) html = emptySearch();
        else html = '<div class="empty"><h3>No ' + ui.tab + " yet</h3><p>Upload listing photos and apply a look to fill this tab.</p>" +
          '<button class="btn white" type="button" data-lib-upload>' + icon("upload", "sm") + "Upload files</button></div>";
        bodyEl.innerHTML = html;
        AH.hydrateLazy(bodyEl);
        AH.hydrateIcons(bodyEl);
        return;
      }

      if (ui.listing) {
        const l = listings.find((x) => x.id === ui.listing);
        if (!l) { ui.listing = ""; return drawBody(); }
        const own = files.filter((f) => f.listingId === l.id && (!s || hayFile(f).indexOf(s) >= 0));
        html = '<button class="lib-back" type="button" data-lib-back>' + icon("arrowLeft", "sm") + "All listings</button>" +
          '<div class="lib-sec-head"><h2>' + esc(l.name) + " " + statusPill(l.status) + "</h2><span>" + (l.sample ? "Sample project · " : "") + own.length + (own.length === 1 ? " file" : " files") + "</span></div>" +
          (own.length ? showFiles(own)
            : '<div class="empty"><h3>No files in this listing yet</h3><p>Upload listing photos and apply a look to this listing.</p>' +
              '<button class="btn white" type="button" data-lib-upload="' + esc(l.name) + '">' + icon("upload", "sm") + "Upload files</button></div>");
        bodyEl.innerHTML = html;
        AH.hydrateLazy(bodyEl);
        AH.hydrateIcons(bodyEl);
        return;
      }

      const lsFiltered = listings.filter((l) => !s || (l.name + " sample project").toLowerCase().indexOf(s) >= 0);
      const filesFiltered = files.filter((f) => !s || hayFile(f).indexOf(s) >= 0);
      let out = "";
      if (lsFiltered.length) out += '<div class="lib-sec-head"><h2>Listings</h2><span>' + lsFiltered.length + (lsFiltered.length === 1 ? " listing" : " listings") + '</span></div><div class="lib-listings">' + lsFiltered.map((l) => listingCard(l, files)).join("") + "</div>";
      if (filesFiltered.length) out += '<div class="lib-sec-head"><h2>Files</h2><span>' + filesFiltered.length + (filesFiltered.length === 1 ? " file" : " files") + "</span></div>" + showFiles(filesFiltered);
      if (!out) out = emptySearch();
      bodyEl.innerHTML = out;
      AH.hydrateLazy(bodyEl);
      AH.hydrateIcons(bodyEl);
    }

    root.querySelector("#libNewListing").addEventListener("click", () => AH.openUploadModal({ mode: "new" }));
    root.querySelector("#libUpload").addEventListener("click", () => AH.openUploadModal({ mode: "upload", name: ui.listing && AH.lib.listing(ui.listing) ? AH.lib.listing(ui.listing).name : "" }));

    tabsEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tab]");
      if (!b) return;
      ui.tab = b.dataset.tab;
      ui.listing = "";
      drawTabs();
      drawBody();
    });

    root.querySelector("#libSearch").addEventListener("submit", (e) => e.preventDefault());
    qInput.addEventListener("input", () => { ui.q = qInput.value; drawBody(); });

    bodyEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-save-tool]")) {
        if (ui.tab === "saved") setTimeout(() => { drawTabs(); drawBody(); }, 30);
        return;
      }
      if (e.target.closest("[data-lib-clear]")) { ui.q = ""; qInput.value = ""; drawBody(); return; }
      if (e.target.closest("[data-lib-back]")) { ui.listing = ""; drawTabs(); drawBody(); return; }
      const upBtn = e.target.closest("[data-lib-upload]");
      if (upBtn) { AH.openUploadModal({ mode: "upload", name: upBtn.getAttribute("data-lib-upload") || "" }); return; }
      const listBtn = e.target.closest("[data-lib-listing]");
      if (listBtn) {
        ui.listing = listBtn.getAttribute("data-lib-listing");
        ui.tab = "all";
        ui.q = "";
        qInput.value = "";
        ui.savedScroll = window.scrollY;
        drawTabs();
        drawBody();
        window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      const actBtn = e.target.closest("[data-act]");
      if (!actBtn || actBtn.tagName === "SELECT") return;
      const card = actBtn.closest("[data-file]");
      if (!card) return;
      const f = AH.lib.file(card.dataset.file);
      if (!f) return;
      const act = actBtn.dataset.act;
      if (act === "compare") { openPreview(f); return; }
      if (act === "download") { downloadFile(f); return; }
      if (act === "share") { shareFile(f); return; }
      if (act === "delete") {
        const tok = AH.lib.deleteFile(f.id);
        if (!tok) return;
        drawTabs();
        drawBody();
        undoToast("Deleted " + f.name, () => {
          AH.lib.restoreFile(tok);
          drawTabs();
          drawBody();
          AH.toast("Restored " + f.name, "check");
        });
      }
    });

    bodyEl.addEventListener("change", (e) => {
      const sel = e.target.closest('select[data-act="move"]');
      if (!sel) return;
      const card = sel.closest("[data-file]");
      if (!card) return;
      const ok = AH.lib.moveFile(card.dataset.file, sel.value);
      const l = AH.lib.listing(sel.value);
      if (ok) AH.toast("Moved to " + (l ? l.name : "another listing"), "check");
      drawTabs();
      drawBody();
    });

    drawTabs();
    drawBody();
  };

  // ------------------------------------------------------------ batch upload modal
  let openUp = null;

  AH.openUploadModal = function (opts) {
    opts = opts || {};
    if (openUp) { try { openUp.close(); } catch (e) {} }
    const dlg = document.createElement("dialog");
    dlg.className = "up-dlg";
    dlg.setAttribute("aria-label", "New listing batch upload");
    dlg.innerHTML =
      '<div class="up-in">' +
        '<div class="up-head"><div><h2>New listing</h2><p>Upload property photos and apply one look to the whole batch.</p></div>' +
        '<button class="iconbtn" type="button" data-up-close aria-label="Close upload">' + icon("close") + "</button></div>" +
        '<div class="up-field"><label class="flabel" for="upAddress">Property address or project name</label>' +
        '<input class="inp" id="upAddress" maxlength="60" placeholder="742 Sunset Blvd" autocomplete="off" value="' + esc(opts.name || "") + '"></div>' +
        '<button class="drop up-drop" type="button" id="upDrop">' + icon("upload") +
          "<b>Drop listing photos here, or click to choose</b><span>RAW preview, JPG, PNG, or WebP. Multiple files welcome.</span></button>" +
        '<input type="file" id="upFile" accept="image/*" multiple hidden>' +
        '<div class="up-row"><button class="btn sm" type="button" id="upSample">' + icon("sparkle", "sm") + 'Use 3 sample photos</button><span class="up-count" id="upCount">No files yet</span></div>' +
        '<div class="up-picked" id="upPicked"></div>' +
        '<div class="up-field"><span class="flabel" id="upLookLabel">Preset look</span>' +
        '<div class="looks up-looks" id="upLooks" role="group" aria-labelledby="upLookLabel"></div>' +
        '<p class="up-look-note" id="upLookNote"></p></div>' +
        '<div class="up-prog" id="upProg" hidden><b id="upProgTxt"></b><div class="up-prog-bar"><i id="upProgBar"></i></div></div>' +
        '<div class="up-foot"><button class="btn" type="button" data-up-close>Cancel</button>' +
        '<button class="btn primary" type="button" id="upGo">Process batch</button></div>' +
      "</div>";
    document.body.appendChild(dlg);
    openUp = dlg;

    const addr = dlg.querySelector("#upAddress");
    const dropEl = dlg.querySelector("#upDrop");
    const fileEl = dlg.querySelector("#upFile");
    const sampleBtn = dlg.querySelector("#upSample");
    const countEl = dlg.querySelector("#upCount");
    const pickedEl = dlg.querySelector("#upPicked");
    const looksEl = dlg.querySelector("#upLooks");
    const lookNote = dlg.querySelector("#upLookNote");
    const progEl = dlg.querySelector("#upProg");
    const progTxt = dlg.querySelector("#upProgTxt");
    const progBar = dlg.querySelector("#upProgBar");
    const goBtn = dlg.querySelector("#upGo");

    let picked = [];
    let lookIdx = 0;
    let busy = false;

    function drawLooks() {
      looksEl.innerHTML = AH.LOOKS.map((l, i) =>
        '<button class="look' + (i === lookIdx ? " active" : "") + '" type="button" data-look="' + i + '" aria-pressed="' + (i === lookIdx) + '">' + esc(l.name) + "</button>").join("");
      const l = AH.LOOKS[lookIdx];
      lookNote.textContent = l.name + " · " + l.blurb;
    }

    function drawPicked() {
      const n = picked.length;
      countEl.textContent = n ? n + " " + (n === 1 ? "photo" : "photos") + " ready" : "No files yet";
      pickedEl.innerHTML = picked.map((p, i) =>
        '<span class="up-pick"><img src="' + esc(p.thumb) + '" alt=""><em>' + esc(p.name) + "</em>" +
        '<button type="button" data-up-remove="' + i + '" aria-label="Remove ' + esc(p.name) + '">' + icon("close", "sm") + "</button></span>").join("");
      const allSample = n > 0 && picked.every((p) => p.sample);
      sampleBtn.innerHTML = icon("sparkle", "sm") + "Use 3 sample photos";
      sampleBtn.classList.toggle("on", allSample);
      sampleBtn.setAttribute("aria-pressed", allSample ? "true" : "false");
    }

    function addFiles(list) {
      let added = 0, skipped = 0;
      Array.from(list || []).forEach((f) => {
        if (!/^image\//.test(f.type || "")) { skipped++; return; }
        if (picked.length >= 12) { skipped++; return; }
        picked.push({ sample: false, file: f, name: f.name || "photo-" + (picked.length + 1) + ".jpg", thumb: URL.createObjectURL(f) });
        added++;
      });
      if (skipped && !added) AH.toast("Photos only in this demo: JPG, PNG, or WebP", "info");
      else if (skipped) AH.toast("Added " + added + ". Up to 12 photos per batch.", "info");
      drawPicked();
    }

    function close() { if (dlg.open) dlg.close(); }

    dlg.addEventListener("close", () => {
      picked.forEach((p) => { if (!p.sample && p.thumb) URL.revokeObjectURL(p.thumb); });
      picked = [];
      dlg.remove();
      if (openUp === dlg) openUp = null;
    });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
    dlg.querySelectorAll("[data-up-close]").forEach((b) => b.addEventListener("click", close));

    dropEl.addEventListener("click", () => fileEl.click());
    dropEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileEl.click(); } });
    fileEl.addEventListener("change", () => { const f = Array.from(fileEl.files || []); fileEl.value = ""; if (f.length) addFiles(f); });
    AH.dropZone(dropEl, (files) => addFiles(files));

    pickedEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-up-remove]");
      if (!b) return;
      const i = Number(b.getAttribute("data-up-remove"));
      const p = picked[i];
      if (p && !p.sample && p.thumb) URL.revokeObjectURL(p.thumb);
      picked.splice(i, 1);
      drawPicked();
    });

    sampleBtn.addEventListener("click", () => {
      picked.forEach((p) => { if (!p.sample && p.thumb) URL.revokeObjectURL(p.thumb); });
      picked = AH.SAMPLE_RAW.map((src, i) => ({ sample: true, name: "sample-photo-" + (i + 1) + ".jpg", thumb: src }));
      if (!addr.value.trim()) addr.value = "742 Sunset Blvd";
      drawPicked();
    });

    looksEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-look]");
      if (!b || busy) return;
      lookIdx = Number(b.getAttribute("data-look"));
      drawLooks();
    });

    async function process() {
      if (busy) return;
      if (!picked.length) { AH.toast("Add at least one photo, or use 3 sample photos", "info"); return; }
      busy = true;
      const look = AH.LOOKS[lookIdx];
      const rawName = addr.value.trim();
      const name = rawName || (picked.every((p) => p.sample) ? "742 Sunset Blvd" : "Untitled listing");
      const n = picked.length;
      progEl.hidden = false;
      progTxt.textContent = "Enhancing " + n + " " + (n === 1 ? "photo" : "photos") + " with " + look.name + "...";
      progBar.style.width = "0%";
      requestAnimationFrame(() => { progBar.style.width = "100%"; });
      goBtn.disabled = true;
      goBtn.textContent = "Processing...";
      dlg.querySelectorAll("[data-up-close]").forEach((b) => { b.disabled = true; });

      const batch = picked.slice();
      const work = (async () => {
        const recs = [];
        for (const p of batch) {
          try {
            const read = p.sample ? p.thumb : (await AH.readPhoto(p.file)).url;
            let graded = read;
            try { graded = await AH.previewLook(read, look.before, look.after); } catch (e) { graded = read; }
            const after = await AH.lib.toDataUrl(graded, 720, 0.74);
            const before = await AH.lib.toDataUrl(read, 420, 0.6).catch(() => "");
            recs.push({ name: p.name, kind: "photo", toolId: look.toolId, look: look.name, status: "Ready", before: before, after: after });
          } catch (e) { /* unreadable file: skip */ }
        }
        return recs;
      })();
      const done = await Promise.all([work, new Promise((ok) => setTimeout(ok, 1500))]);
      const recs = done[0];
      if (!recs.length) {
        busy = false;
        progEl.hidden = true;
        goBtn.disabled = false;
        goBtn.textContent = "Process batch";
        dlg.querySelectorAll("[data-up-close]").forEach((b) => { b.disabled = false; });
        AH.toast("Could not read those files. Try JPG or PNG photos.", "info");
        return;
      }
      let listing = AH.lib.listings().find((l) => l.name.toLowerCase() === name.toLowerCase());
      if (!listing) listing = AH.lib.addListing(name);
      AH.lib.addFiles(listing.id, recs);
      AH.lib.addActivity("Processed " + recs.length + " " + (recs.length === 1 ? "photo" : "photos") + " · " + listing.name);
      AH.lib.persist();
      close();
      AH.libUI.tab = "all";
      AH.libUI.q = "";
      AH.libUI.listing = "";
      AH.toast(listing.name + " · " + recs.length + " " + (recs.length === 1 ? "photo" : "photos") + " added to My Library", "check");
      if ((location.hash || "#/") === "#/library") {
        const root = document.getElementById("main");
        if (AH.views.library) AH.views.library(root);
        window.scrollTo({ top: 0, behavior: "instant" });
      } else {
        location.hash = "#/library";
      }
    }
    goBtn.addEventListener("click", process);

    drawLooks();
    drawPicked();
    dlg.showModal();
    if (opts.files && opts.files.length) addFiles(opts.files);
    setTimeout(() => { if (dlg.open) addr.focus(); }, 40);
  };
})();
