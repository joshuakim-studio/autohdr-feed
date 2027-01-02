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
    const tool = AH.tool(toolId), pair = AH.pairOf(tool), price = AH.priceOf(tool), have = AH.credits.balance;
    if (price) ids = ids.slice(0, Math.floor(have / price));
    if (!ids.length) return AH.toast("You need " + AH.credText(price) + " and have " + have + ".", "info");
    AH.credits.hold(price * ids.length);
    ids.forEach((id) => AH.jobs.set(id, { state: "waiting", toolId }));
    say();
    let done = 0;
    for (const id of ids) {
      const f = AH.lib.file(id);
      let made = false;
      if (f && !f.versions.length) {
        AH.jobs.set(id, { state: "editing", toolId });
        say();
        try {
          const url = await AH.previewLook(await AH.lib.url(f, 0), pair.before, pair.after);
          await AH.lib.addVersion(id, { toolId, look: tool.title, from: 0, url });
          URL.revokeObjectURL(url);
          made = true;
          done++;
        } catch (e) {}
      }
      if (made || !f || f.versions.length) AH.jobs.delete(id);
      else AH.jobs.set(id, { state: "failed", reason: "This photo did not render.", toolId });
      AH.credits.settle(price, made);
      say();
      await new Promise((r) => setTimeout(r, 0)); // let the page paint between photos
    }
    if (done) { AH.markGenerated(toolId); AH.lib.addActivity("Edited " + photos(done), listingId); if (price && AH.usage) AH.usage.add("Edited " + photos(done) + " with " + tool.title, price * done); }
  };

  // ---------- the form ----------
  // One draft for both places, so photos added on Home are still there in the dialog. Every form on screen
  // redraws when it changes, or one of them would show an old button over new photos.
  const draft = { name: "", photos: [], toolId: IRIS, note: "", busy: "" };
  const forms = new Set();
  const redraw = () => forms.forEach((f) => { if (f.here()) f.draw(); else forms.delete(f); });

  AH.batchForm = function (host, o) {
    o = o || {};
    const into = o.listingId && AH.lib.listing(o.listingId);
    const el = document.createElement("div"); // new each time, so an earlier form's handlers leave with it
    el.className = "bform";
    host.replaceChildren(el);
    el.innerHTML = '<div class="tilerow" role="group" aria-label="Look"></div>' +
      '<div class="bf-row">' + (into ? "" : '<label class="bf-name"><span class="flabel">Listing name</span><input class="inp" type="text" maxlength="60" autocomplete="off" placeholder="1240 Oakridge Dr"></label>') +
      '<div class="bf-picked"></div>' +
      '<div class="bf-go"><button class="btn white" type="button" data-primary></button><button class="btn" type="button" data-second></button></div></div>' +
      (o.drop ? AH.dropzoneHTML("listing") : "") +
      '<p class="bf-note" role="status"></p>';
    const $ = (s) => el.querySelector(s);
    const tiles = $(".tilerow"), name = $("input"), picked = $(".bf-picked"), go = $("[data-primary]"), second = $("[data-second]"), noteEl = $(".bf-note"), strip = $(".cb-drop");
    const here = () => el.isConnected;
    let tilesFor = "";

    function drawTiles() {
      tilesFor = draft.toolId;
      const six = AH.LISTING_LOOKS.slice(0, 6);
      if (!six.includes(draft.toolId)) six[5] = draft.toolId;
      tiles.innerHTML = AH.tilesHTML(six.map((id) => AH.toolTile(AH.tool(id), id === draft.toolId)), "look") +
        '<button class="ptile more" type="button" data-more aria-haspopup="dialog">' + icon("grid") + "<span><b>More looks</b></span></button>";
    }
    function draw() {
      if (tilesFor !== draft.toolId) drawTiles();
      if (name && name.value !== draft.name) name.value = draft.name;
      const tool = AH.tool(draft.toolId), n = draft.photos.length, plan = AH.batchPlan(n, tool), shown = n > 6 ? 5 : 6;
      picked.innerHTML = draft.photos.slice(0, shown).map((p, i) => '<span class="pick"><img src="' + esc(p.url) + '" alt="' + esc(p.name) + '"><button type="button" data-drop="' + i + '" aria-label="Remove ' + esc(p.name) + '">' + icon("close", "sm") + "</button></span>").join("") +
        (n > shown ? '<span class="pick rest">+' + (n - shown) + "</span>" : "");
      go.textContent = draft.busy || (n ? plan.label : "Add photos");
      go.disabled = !!draft.busy;
      // On the Create home the dropzone strip is the upload button, so the form keeps only its own action.
      go.hidden = !!(o.drop && !n && !draft.busy);
      second.hidden = !!draft.busy || !!(o.drop && n);
      second.textContent = n ? "Add more" : "Use 3 sample photos";
      if (strip) AH.setDropzone(strip, n ? "more" : "listing");
      noteEl.innerHTML = esc([draft.note, n ? plan.note : "", AH.lib.volatile].filter(Boolean).join(" ") || (n ? DEMO : "")) + (n && plan.alt ? ' <button class="linkish" type="button" data-alt>' + esc(plan.alt.label) + "</button>" : "");
      el.classList.toggle("filled", n > 0);
      if (o.onChange) o.onChange(draft);
    }
    function setLook(id) { draft.toolId = id; redraw(); }
    const busy = (text) => { draft.busy = text; redraw(); };

    async function add(files) {
      if (draft.busy) return;
      const left = AH.lib.limits.batch - draft.photos.length, room = AH.lib.room() - draft.photos.length, notes = [];
      const still = files.filter((f) => !/^(video|audio)$/.test(AH.fileKind(f))), video = files.length - still.length;
      files = still;
      if (video) notes.push("Full Listing takes photos only.");
      if (files.length > left) notes.push("50 photos per batch.");
      if (files.length > room) notes.push(AH.lib.full);
      const take = files.slice(0, Math.max(0, Math.min(left, room)));
      let bad = "", failed = 0;
      for (let i = 0; i < take.length; i++) {
        busy("Adding " + (i + 1) + " of " + take.length);
        try { draft.photos.push(await AH.readPhoto(take[i])); } catch (e) { bad = e.message; failed++; }
      }
      if (bad) notes.push((failed > 1 ? failed + " files were left out. " : take.length > 1 ? "1 file was left out. " : "") + bad);
      draft.note = notes.join(" ");
      busy("");
    }
    const choose = () => { if (!draft.busy) AH.pickFiles("image/*", true, add); };
    async function samples() {
      const files = await Promise.all(AH.SAMPLE_SHOTS.map(async (src, i) => new File([await (await fetch(src)).blob()], "sample-" + (i + 1) + ".jpg", { type: "image/jpeg" })));
      add(files);
    }
    async function start() {
      const tool = AH.tool(draft.toolId), plan = AH.batchPlan(draft.photos.length, tool);
      if (!plan.n) { AH.credits.reset(); return redraw(); }
      const batch = draft.photos.slice(0, AH.lib.room()), ids = [], saved = new Set();
      if (!batch.length) { draft.note = AH.lib.full; return redraw(); }
      const listing = into || AH.lib.addListing(draft.name);
      let full = batch.length < draft.photos.length;
      for (const p of batch) {
        busy("Saving " + (ids.length + 1) + " of " + batch.length);
        try { ids.push((await AH.lib.addPhoto({ name: p.name, url: p.url, listingId: listing.id })).id); saved.add(p); } catch (e) { full = full || e.full; }
      }
      // whatever was not saved stays in the form
      const rest = draft.photos.filter((p) => !saved.has(p));
      const note = rest.length ? photos(rest.length) + (full ? " did not fit. " + AH.lib.full : " could not be saved.") : "";
      const mine = here();
      saved.forEach((p) => URL.revokeObjectURL(p.url));
      Object.assign(draft, { photos: rest, name: "", note });
      busy("");
      AH.runListing(listing.id, tool.id, ids.slice(0, plan.n));
      // Someone who closed the form or left the page stays where they are.
      if (mine) {
        if (o.onDone) o.onDone();
        location.hash = "#/library?listing=" + encodeURIComponent(listing.id);
      }
      if (note) AH.toast(note, "info"); else if (!mine) AH.toast("Editing " + photos(ids.length) + " in " + listing.name, "folder");
    }

    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || draft.busy) return;
      if (b.dataset.look) { setLook(b.dataset.look); tiles.querySelector('[data-look="' + b.dataset.look + '"]').focus(); }
      else if (b.dataset.drop) { URL.revokeObjectURL(draft.photos.splice(Number(b.dataset.drop), 1)[0].url); draft.note = ""; redraw(); (go.hidden ? strip : go).focus(); }
      else if (b.matches("[data-alt]")) { setLook(IRIS); go.focus(); }
      else if (b.matches("[data-more]")) {
        const d = AH.dialog("Looks for a whole listing", '<div class="tilegrid">' + AH.tilesHTML(AH.LISTING_LOOKS.map((id) => AH.toolTile(AH.tool(id), id === draft.toolId)), "look") + "</div>", "tiles-dlg");
        d.addEventListener("click", (ev) => { const t = ev.target.closest("[data-look]"); if (t) { d.close(); setLook(t.dataset.look); } });
      }
      else if (b === go) draft.photos.length ? start() : choose();
      else if (b === second) draft.photos.length ? choose() : samples();
    });
    if (name) name.addEventListener("input", () => { draft.name = name.value; redraw(); });
    AH.dropZone(el, add);
    if (o.look && AH.LISTING_LOOKS.includes(o.look)) draft.toolId = o.look;
    if (!draft.photos.length) draft.note = "";
    forms.add({ here, draw });
    redraw();
    return { add, setLook, choose };
  };

  // Header Upload, New listing, and Add photos on a listing page.
  AH.openUploadModal = function (o) {
    o = o || {};
    const into = o.listingId && AH.lib.listing(o.listingId);
    const d = AH.dialog(into ? "Add photos to " + into.name : "New listing", '<div data-form></div>', "up-dlg");
    const form = AH.batchForm(d.querySelector("[data-form]"), { listingId: o.listingId, onDone: () => d.close() });
    if (o.files) form.add(o.files);
    // The header + may have stepped aside meanwhile; the upload strip is then the place to return to.
    d.addEventListener("close", () => { const strip = document.querySelector(".cb-drop"); if (strip && document.activeElement === document.body) strip.focus({ preventScroll: true }); });
  };

  // Every finished photo of a listing in one ZIP, unedited ones left out.
  AH.downloadListing = async function (listingId) {
    const l = AH.lib.listing(listingId), files = AH.lib.filesIn(listingId).filter((f) => f.kind === "photo" && f.versions.length);
    const out = [];
    for (const f of files) {
      const url = await AH.lib.latest(f);
      if (url) out.push({ name: f.name.replace(/\.\w+$/, "") + ".jpg", blob: await (await fetch(url)).blob() });
    }
    if (out.length < files.length) AH.toast("This browser did not keep " + photos(files.length - out.length), "info");
    if (!out.length) return;
    const url = URL.createObjectURL(await AH.zip(out));
    AH.saveAs(url, AH.slug(l.name) + ".zip");
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  AH.slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "listing";
})();
