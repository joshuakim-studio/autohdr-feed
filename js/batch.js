/* Full Listing: one form, used on Home and in the New listing dialog, and the queue that edits a whole shoot. */
(function () {
  const AH = window.AH, esc = AH.esc, icon = AH.icon;
  const IRIS = "model-iris", DEMO = "Demo downloads are 1600 px JPEGs.";
  const photos = (n) => n + (n === 1 ? " photo" : " photos");

  // What a batch costs, and how much of it the balance covers.
  AH.batchPlan = function (count, tool) {
    const each = AH.priceOf(tool), have = AH.credits.balance, n = each ? Math.min(count, Math.floor(have / each)) : count;
    const iris = AH.tool(IRIS), cheap = Math.min(count, have);
    return {
      n,
      label: n ? "Edit " + photos(n) + ", " + (each ? AH.credText(n * each) : "free") : "Reset demo credits",
      note: n === count ? "" : n ? have + " credits cover " + n + " of " + count + " photos with " + tool.title + "." : "You need " + AH.credText(each) + " and have " + have + ".",
      alt: n < count && each > 1 && cheap > n ? { tool: iris, label: "Use Iris, " + AH.credText(cheap) } : null,
    };
  };

  // ---------- the queue ----------
  // fileId -> { state: "waiting" | "editing" | "failed", reason, toolId }. It lives outside any page, so work carries on.
  AH.jobs = new Map();
  const say = () => window.dispatchEvent(new CustomEvent("ah:lib"));
  AH.runListing = async function (listingId, toolId, ids) {
    const tool = AH.tool(toolId), pair = AH.pairOf(tool), price = AH.priceOf(tool);
    ids.forEach((id) => AH.jobs.set(id, { state: "waiting", toolId }));
    say();
    let done = 0;
    for (const id of ids) {
      const f = AH.lib.file(id);
      if (!f || f.versions.length || price > AH.credits.balance) { AH.jobs.delete(id); continue; }
      AH.jobs.set(id, { state: "editing", toolId });
      say();
      try {
        const url = await AH.previewLook(await AH.lib.url(f, 0), pair.before, pair.after);
        await AH.lib.addVersion(id, { toolId, look: tool.title, from: 0, url });
        URL.revokeObjectURL(url);
        AH.credits.spend(price);
        AH.jobs.delete(id);
        done++;
      } catch (e) { AH.jobs.set(id, { state: "failed", reason: "This photo did not render.", toolId }); }
      say();
      await new Promise((r) => setTimeout(r, 0)); // let the page paint between photos
    }
    if (done) { AH.markGenerated(toolId); AH.lib.addActivity("Edited " + photos(done), listingId); }
  };

  // ---------- the form ----------
  // One draft for both places, so photos added on Home are still there in the dialog.
  const draft = { name: "", photos: [], toolId: IRIS, note: "", busy: "" };
  AH.batchDraft = draft;

  AH.batchForm = function (host, o) {
    o = o || {};
    const into = o.listingId && AH.lib.listing(o.listingId);
    host.classList.add("bform");
    host.innerHTML = '<div class="tilerow" role="group" aria-label="Look"></div>' +
      '<div class="bf-row">' + (into ? "" : '<label class="bf-name"><span class="flabel">Listing name</span><input class="inp" type="text" maxlength="60" autocomplete="off" placeholder="1240 Oakridge Dr"></label>') +
      '<div class="bf-picked"></div>' +
      '<div class="bf-go"><button class="btn white" type="button" data-primary></button><button class="btn" type="button" data-second></button></div></div>' +
      '<p class="bf-note" role="status"></p>';
    const $ = (s) => host.querySelector(s);
    const tiles = $(".tilerow"), name = $("input"), picked = $(".bf-picked"), go = $("[data-primary]"), second = $("[data-second]"), noteEl = $(".bf-note");
    const here = () => host.isConnected;

    function drawTiles() {
      const six = AH.LISTING_LOOKS.slice(0, 6);
      if (!six.includes(draft.toolId)) six[5] = draft.toolId;
      tiles.innerHTML = AH.tilesHTML(six.map((id) => AH.toolTile(AH.tool(id), id === draft.toolId)), "look") +
        '<button class="ptile more" type="button" data-more aria-haspopup="dialog">' + icon("grid") + "<span><b>More looks</b></span></button>";
    }
    function draw() {
      const tool = AH.tool(draft.toolId), n = draft.photos.length, plan = AH.batchPlan(n, tool), shown = n > 6 ? 5 : 6;
      picked.innerHTML = draft.photos.slice(0, shown).map((p, i) => '<span class="pick"><img src="' + esc(p.url) + '" alt="' + esc(p.name) + '"><button type="button" data-drop="' + i + '" aria-label="Remove ' + esc(p.name) + '">' + icon("close", "sm") + "</button></span>").join("") +
        (n > shown ? '<span class="pick rest">+' + (n - shown) + "</span>" : "");
      go.textContent = draft.busy || (n ? plan.label : "Add photos");
      go.disabled = !!draft.busy;
      second.hidden = !!draft.busy;
      second.textContent = n ? "Add more" : "Use 3 sample photos";
      noteEl.innerHTML = esc([draft.note, n ? plan.note : ""].filter(Boolean).join(" ") || (n ? DEMO : "")) + (n && plan.alt ? ' <button class="linkish" type="button" data-alt>' + esc(plan.alt.label) + "</button>" : "");
      host.classList.toggle("filled", n > 0);
      if (o.onChange) o.onChange(draft);
    }
    function setLook(id) { draft.toolId = id; drawTiles(); draw(); }

    async function add(files) {
      const left = AH.lib.limits.batch - draft.photos.length, room = AH.lib.room() - draft.photos.length, notes = [];
      const video = files.filter((f) => /^(video|audio)\//.test(f.type)).length;
      files = files.filter((f) => !/^(video|audio)\//.test(f.type));
      if (video) notes.push("Full Listing takes photos only.");
      if (files.length > left) notes.push("50 photos per batch.");
      if (files.length > room) notes.push("This browser holds 150 photos. Empty Trash or delete some to add more.");
      const take = files.slice(0, Math.max(0, Math.min(left, room)));
      let bad = "", failed = 0;
      for (let i = 0; i < take.length; i++) {
        draft.busy = "Adding " + (i + 1) + " of " + take.length;
        if (here()) { go.textContent = draft.busy; go.disabled = true; second.hidden = true; }
        try { draft.photos.push(await AH.readPhoto(take[i])); } catch (e) { bad = e.message; failed++; }
      }
      if (bad) notes.push((failed > 1 ? failed + " files were left out. " : take.length > 1 ? "1 file was left out. " : "") + bad);
      draft.busy = "";
      draft.note = notes.join(" ");
      if (here()) draw();
    }
    const choose = () => AH.pickFiles("image/*", true, add);
    async function samples() {
      const files = await Promise.all(AH.SAMPLE_RAW.map(async (src, i) => new File([await (await fetch(src)).blob()], "sample-" + (i + 1) + ".jpg", { type: "image/jpeg" })));
      add(files);
    }
    async function start() {
      const tool = AH.tool(draft.toolId), plan = AH.batchPlan(draft.photos.length, tool);
      if (!plan.n) { AH.credits.reset(); return draw(); }
      const listing = into || AH.lib.addListing(name.value), ids = [], batch = draft.photos;
      draft.note = "";
      try {
        for (const p of batch) {
          draft.busy = "Saving " + (ids.length + 1) + " of " + batch.length;
          go.textContent = draft.busy; go.disabled = true; second.hidden = true;
          ids.push((await AH.lib.addPhoto({ name: p.name, url: p.url, listingId: listing.id })).id);
        }
      } catch (e) { draft.note = e.full ? e.message : "Some photos could not be saved."; }
      batch.forEach((p) => URL.revokeObjectURL(p.url));
      Object.assign(draft, { photos: [], name: "", busy: "" });
      AH.runListing(listing.id, tool.id, ids.slice(0, plan.n));
      const to = "#/library?listing=" + encodeURIComponent(listing.id);
      if (location.hash === to) { if (o.onDone) o.onDone(); } else location.hash = to;
    }

    host.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || draft.busy) return;
      if (b.dataset.look) { setLook(b.dataset.look); tiles.querySelector('[data-look="' + b.dataset.look + '"]').focus(); }
      else if (b.dataset.drop) { URL.revokeObjectURL(draft.photos.splice(Number(b.dataset.drop), 1)[0].url); draft.note = ""; draw(); go.focus(); }
      else if (b.matches("[data-alt]")) { setLook(IRIS); go.focus(); }
      else if (b.matches("[data-more]")) {
        const d = AH.dialog("Looks for a whole listing", '<div class="tilegrid">' + AH.tilesHTML(AH.LISTING_LOOKS.map((id) => AH.toolTile(AH.tool(id), id === draft.toolId)), "look") + "</div>", "tiles-dlg");
        d.addEventListener("click", (ev) => { const t = ev.target.closest("[data-look]"); if (t) { d.close(); setLook(t.dataset.look); } });
      }
      else if (b === go) draft.photos.length ? start() : choose();
      else if (b === second) draft.photos.length ? choose() : samples();
    });
    if (name) { name.value = o.name || draft.name; name.addEventListener("input", () => { draft.name = name.value; }); }
    AH.dropZone(host, add);
    if (o.look && AH.LISTING_LOOKS.includes(o.look)) draft.toolId = o.look;
    draft.note = "";
    drawTiles();
    draw();
    return { add, setLook, choose };
  };

  // Header Upload, New listing, and Add photos on a listing page.
  AH.openUploadModal = function (o) {
    o = o || {};
    const into = o.listingId && AH.lib.listing(o.listingId);
    const d = AH.dialog(into ? "Add photos to " + into.name : "New listing", '<div data-form></div>', "up-dlg");
    const form = AH.batchForm(d.querySelector("[data-form]"), { listingId: o.listingId, onDone: () => d.close() });
    if (o.files) form.add(o.files);
  };

  // Every finished photo of a listing in one ZIP, unedited ones left out.
  AH.downloadListing = async function (listingId) {
    const l = AH.lib.listing(listingId), files = AH.lib.filesIn(listingId).filter((f) => f.kind === "photo" && f.versions.length);
    const out = [];
    for (const f of files) out.push({ name: f.name.replace(/\.\w+$/, "") + ".jpg", blob: await (await fetch(await AH.lib.latest(f))).blob() });
    const url = URL.createObjectURL(await AH.zip(out));
    AH.saveAs(url, AH.slug(l.name) + ".zip");
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  AH.slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "listing";
})();
