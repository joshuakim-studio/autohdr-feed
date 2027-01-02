/* My Library: credits, listings, and files with every version of each edit.
   Facts live in localStorage (ah_library_v1). Pictures live in IndexedDB, one blob per version. */
(function () {
  const AH = window.AH;
  const KEY = "ah_library_v1", CREDIT_KEY = "ah_credits_v1";
  const LIMITS = { batch: 50, photos: 150 };
  const FULL = "This browser holds 150 photos. Empty Trash or delete some to add more.";
  const VOLATILE = "This browser is not saving files. Download before you close the tab.";
  const say = (name) => window.dispatchEvent(new CustomEvent(name));

  // ---------- demo credits ----------
  const START = 42;
  const readLeft = () => { const n = Number(AH.pref(CREDIT_KEY) || START); return Number.isInteger(n) && n >= 0 && n <= 9999 ? n : START; };
  let left = readLeft(), held = 0;
  const setLeft = (n) => { left = n; AH.pref(CREDIT_KEY, String(n)); say("ah:state"); };
  // A render holds its price up front and settles at the end, so two jobs cannot promise the same credits
  // and a failed or interrupted one costs nothing.
  AH.credits = {
    start: START, total: 100,
    get balance() { return Math.max(0, left - held); },
    // Demo plans and packs hand out extra credits; nothing is charged for them.
    add(n) { const k = Math.max(0, Math.floor(Number(n) || 0)); if (k) setLeft(Math.min(9999, left + k)); },
    hold(n) { if (n > AH.credits.balance) return false; held += n; say("ah:state"); return true; },
    settle(n, paid) { held -= n; setLeft(paid ? Math.max(0, left - n) : left); },
    reset() { setLeft(START); },
  };

  // Unedited photos from the starter kit, for visitors without a camera card at hand.
  AH.SAMPLE_SHOTS = [
    "assets/images/models/raw-to-edit-cards/kasl-card-before.jpg",
    "assets/images/models/hover/example-0589.webp",
    "assets/images/models/raw-to-edit-cards/example-0615.jpg",
  ];

  // Pre-seeded demo listings. Every one is tagged "Sample project" in the UI so nothing reads as real client work.
  const SEED_LISTINGS = [
    { id: "seed-oakridge", name: "1240 Oakridge Dr", sample: true, created: "2026-12-28T18:10:00Z" },
    { id: "seed-coast", name: "418 Coast Hwy", sample: true, created: "2026-12-29T17:35:00Z" },
    { id: "seed-maple", name: "892 Maple Ct", sample: true, created: "2026-12-30T16:20:00Z" },
  ];
  const SEED_FILES = [
    { id: "seed-f01", listingId: "seed-oakridge", name: "front-exterior.jpg", kind: "photo", toolId: "model-twilight-purple", look: "Twilight Purple", created: "2026-12-28T18:12:00Z", before: "assets/images/models/hover/example-0583.webp", after: "assets/images/models/hover/example-0582.webp", sample: true },
    { id: "seed-f02", listingId: "seed-oakridge", name: "rear-patio.jpg", kind: "photo", toolId: "model-kasl", look: "Kasl Airy", created: "2026-12-28T18:13:00Z", before: "assets/images/models/raw-to-edit-cards/kasl-card-before.jpg", after: "assets/images/models/raw-to-edit-cards/kasl-card-airy-after.jpg", sample: true },
    { id: "seed-f03", listingId: "seed-oakridge", name: "side-yard.jpg", kind: "photo", toolId: "model-grass", look: "Grass", created: "2026-12-28T18:14:00Z", before: "assets/images/marketing/home/post-processing/grass-before.jpg", after: "assets/images/marketing/home/post-processing/grass-after.jpg", sample: true },
    { id: "seed-f04", listingId: "seed-oakridge", name: "kitchen-island.jpg", kind: "photo", toolId: "model-autoremove", look: "AutoRemove", created: "2026-12-28T18:15:00Z", before: "assets/images/listing/models/autoremove-before.jpg", after: "assets/images/listing/models/autoremove-after.jpg", sample: true },
    { id: "seed-f05", listingId: "seed-coast", name: "living-room.jpg", kind: "photo", toolId: "model-re-paint", look: "Re-paint", created: "2026-12-29T17:36:00Z", before: "assets/images/listing/models/repaint-before.jpg", after: "assets/images/listing/models/repaint-after.jpg", sample: true },
    { id: "seed-f06", listingId: "seed-coast", name: "dining-nook.jpg", kind: "photo", toolId: "model-de-clutter", look: "De-clutter", created: "2026-12-29T17:37:00Z", before: "assets/images/marketing/capabilities/auto-decluttering-before.jpg", after: "assets/images/marketing/capabilities/auto-decluttering-after.jpg", sample: true },
    { id: "seed-f07", listingId: "seed-coast", name: "primary-suite.jpg", kind: "photo", toolId: "model-iris", look: "Iris With Clouds", created: "2026-12-29T17:38:00Z", before: "assets/images/models/raw-to-edit-cards/example-0615.jpg", after: "assets/images/models/raw-to-edit-cards/example-0616.jpg", sample: true },
    { id: "seed-f08", listingId: "seed-maple", name: "walkthrough.mp4", kind: "video", toolId: "clip-five-shot-sunlit-architecture-montage", look: "Five Shot", created: "2026-12-30T16:21:00Z", poster: "assets/presets/clip-five-shot-sunlit-architecture-montage.jpg", src: "media/c03.mp4", dur: 4.04, sample: true },
    { id: "seed-f09", listingId: "seed-maple", name: "pool-dusk.jpg", kind: "photo", toolId: "model-twilight-golden", look: "Twilight Golden", created: "2026-12-30T16:22:00Z", before: "assets/images/models/hover/twilight_golden_hover_pair_before.webp", after: "assets/images/models/hover/twilight_golden_hover_pair_after.webp", sample: true },
  ];

  function seedActivity() {
    return [
      { text: "Draft video in 892 Maple Ct", at: "2026-12-30T16:22:00Z" },
      { text: "Edited 3 photos in 418 Coast Hwy", at: "2026-12-29T17:38:00Z" },
      { text: "Edited 4 photos in 1240 Oakridge Dr", at: "2026-12-28T18:15:00Z" },
    ];
  }

  // ---------- facts ----------
  // A photo keeps its original and a list of versions: { toolId, look, from, src? }. `from` is the version it was made
  // from, 0 for the original. Records saved by earlier builds, and the samples, carry plain picture addresses.
  const upgrade = (f) => {
    if (Array.isArray(f.versions)) return f;
    const { after, toolId, look, status, ...rest } = f;
    if (after && !rest.before) rest.before = after; // some early saves kept only the result
    return Object.assign(rest, f.kind === "video" ? { toolId, look, versions: [] } : { versions: after ? [{ toolId, look, from: 0, src: after }] : [] });
  };
  const SEEDS = SEED_FILES.map(upgrade);
  const seedOf = (id) => SEEDS.find((f) => f.id === id);
  const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []), map = (v) => (v && typeof v === "object" ? v : {});
  let db, unsaved = false; // unsaved: the last write failed, so this tab holds the only copy
  function load() {
    let raw = {};
    try { raw = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    db = {
      uploads: list(raw.uploads), files: list(raw.files).map(upgrade), removed: map(raw.removed), moves: map(raw.moves),
      savedTools: list(raw.savedTools), activity: Array.isArray(raw.activity) ? list(raw.activity) : seedActivity(),
    };
  }
  load();
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); unsaved = false; } catch (e) { unsaved = true; AH.lib.volatile = VOLATILE; }
    say("ah:lib");
  }
  const newId = (prefix) => prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- pictures ----------
  const mem = new Map(), urls = {}, key = (id, part) => "lib-" + id + "-" + part;
  async function put(k, blob) {
    if (urls[k]) delete urls[k]; // pictures already on screen keep the old address
    try { const v = await AH.pack(blob); await AH.idb("readwrite", (s) => s.put(v, k)); mem.delete(k); return true; }
    catch (e) { mem.set(k, blob); AH.lib.volatile = VOLATILE; return false; }
  }
  async function urlFor(k) {
    if (urls[k]) return urls[k];
    const blob = mem.get(k) || AH.unpack(await AH.idb("readonly", (s) => s.get(k)).catch(() => null));
    return blob ? urls[k] || (urls[k] = URL.createObjectURL(blob)) : "";
  }
  const blobOf = async (url) => (await fetch(url)).blob();
  async function shrink(url, side) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("No picture"))), "image/jpeg", 0.8));
  }
  async function setThumb(id, url) {
    const k = key(id, "t");
    try { await put(k, await shrink(url, 360)); await urlFor(k); } catch (e) {}
  }

  // Small pictures this tab has not opened yet.
  function loadThumbs() {
    const wanted = db.files.map((f) => key(f.id, "t")).filter((k) => !urls[k] && !mem.has(k));
    if (!wanted.length) return Promise.resolve();
    return AH.idb("readonly", (s) => { let rq; wanted.forEach((k) => { rq = s.get(k); const r = rq; r.addEventListener("success", () => { const b = AH.unpack(r.result); if (b) urls[k] = URL.createObjectURL(b); }); }); return rq; })
      .catch(() => { AH.lib.volatile = VOLATILE; });
  }

  // ---------- views over the facts ----------
  function view(f) {
    const last = f.versions[f.versions.length - 1], seed = !!seedOf(f.id);
    return Object.assign({}, f, {
      sample: seed, versions: f.versions.slice(), listingId: (seed && db.moves[f.id]) || f.listingId || null,
      toolId: last ? last.toolId : f.toolId || "", look: last ? last.look : f.look || "",
    });
  }
  const inTrash = (f) => (seedOf(f.id) ? db.removed["file:" + f.id] && db.removed["file:" + f.id] !== "gone" : f.trashed);
  const live = (f) => !inTrash(f) && db.removed["file:" + f.id] !== "gone";
  const own = (id) => db.files.find((f) => f.id === id);
  const note = (text) => { db.activity = [{ text, at: new Date().toISOString() }].concat(db.activity).slice(0, 8); };
  const placeName = (id) => { const l = id && AH.lib.listing(id); return l ? " in " + l.name : ""; };

  AH.lib = {
    limits: LIMITS, full: FULL, volatile: "",

    listings() {
      return db.uploads.map((l) => ({ id: l.id, name: l.name, created: l.created, sample: false }))
        .concat(SEED_LISTINGS.filter((l) => !db.removed["listing:" + l.id]));
    },
    listing: (id) => AH.lib.listings().find((l) => l.id === id) || null,
    addListing(name) {
      const l = { id: newId("l"), name: String(name || "").trim().slice(0, 60) || "Untitled listing", created: new Date().toISOString() };
      db.uploads.unshift(l);
      persist();
      return l;
    },
    files: () => db.files.concat(SEEDS).filter(live).map(view),
    file: (id) => { const f = own(id) || seedOf(id); return f && live(f) ? view(f) : null; },
    // in the order they were added, so a listing reads like the shoot
    filesIn: (id) => { const all = AH.lib.files().filter((f) => f.listingId === id); return all.filter((f) => !f.sample).reverse().concat(all.filter((f) => f.sample)); },
    trash: () => db.files.concat(SEEDS).filter(inTrash).map(view),
    room: () => LIMITS.photos - db.files.length,

    // ---------- pictures ----------
    url(f, n) { // 0 is the original
      const v = n && f.versions[n - 1];
      if (n ? v && v.src : f.before != null) return Promise.resolve(n ? v.src : f.before);
      return urlFor(key(f.id, n ? "v" + n : "o"));
    },
    latest: (f) => AH.lib.url(f, f.versions.length),
    thumb(f) {
      const v = f.versions[f.versions.length - 1];
      return urls[key(f.id, "t")] || (v && v.src) || f.before || f.poster || "";
    },
    async addPhoto({ name, url, listingId }) {
      if (AH.lib.room() < 1) throw Object.assign(new Error(FULL), { full: true });
      const f = { id: newId("f"), listingId: listingId || null, name: name || "photo.jpg", kind: "photo", created: new Date().toISOString(), versions: [] };
      await put(key(f.id, "o"), await blobOf(url));
      await setThumb(f.id, url);
      db.files.unshift(f);
      persist();
      return view(f);
    },
    async addVersion(id, { toolId, look, from, url }) {
      const n = own(id).versions.length + 1;
      await put(key(id, "v" + n), await blobOf(url));
      await setThumb(id, url);
      const f = own(id); // read again: another tab may have saved meanwhile
      f.versions.push({ toolId, look, from: from || 0 });
      persist();
      return view(f);
    },
    async setVersion(id, n, { look, url }) {
      await put(key(id, "v" + n), await blobOf(url));
      if (n === own(id).versions.length) await setThumb(id, url);
      const f = own(id), v = f.versions[n - 1];
      v.look = look; delete v.src;
      persist();
      return view(f);
    },
    // The samples never change. Editing one starts a copy in the same listing.
    adopt(id) {
      const f = AH.lib.file(id);
      if (!f || !f.sample) return f;
      if (AH.lib.room() < 1) throw Object.assign(new Error(FULL), { full: true });
      const copy = { id: newId("f"), listingId: f.listingId, name: f.name.replace(/(\.\w+)$/, "-2$1"), kind: "photo", created: new Date().toISOString(), before: f.before, versions: f.versions.map((v) => Object.assign({}, v)) };
      db.files.unshift(copy);
      persist();
      return view(copy);
    },
    // A video keeps the files it was made from, and is rebuilt from them.
    async addVideo({ id, toolId, look, name, inputs }) {
      const vid = id && own(id) ? id : newId("f"), kept = [];
      if (vid !== id && AH.lib.room() < 1) throw Object.assign(new Error(FULL), { full: true });
      for (let i = 0; i < inputs.length; i++) {
        const x = inputs[i];
        if (!x) { kept.push(null); continue; }
        const rec = { kind: x.kind, name: x.name, dur: x.dur || 0 };
        if (/^(blob|data):/.test(x.url)) await put(key(vid, "i" + i), await blobOf(x.url)); else rec.src = x.url;
        if (x.poster) await put(key(vid, "p" + i), await blobOf(x.poster));
        kept.push(rec);
      }
      const face = inputs.find((x) => x && (x.kind === "photo" || x.poster));
      if (face) await setThumb(vid, face.poster || face.url);
      let f = own(vid);
      if (!f) { f = { id: vid, listingId: null, name, kind: "video", created: new Date().toISOString(), versions: [] }; db.files.unshift(f); }
      Object.assign(f, { toolId, look, inputs: kept });
      persist();
      return view(f);
    },
    videoInputs: (f) => Promise.all((f.inputs || []).map(async (x, i) => x && Object.assign({}, x, { url: x.src || await urlFor(key(f.id, "i" + i)), poster: x.kind === "video" ? await urlFor(key(f.id, "p" + i)) : "" }))),

    // ---------- filing ----------
    moveFile(id, listingId) {
      if (!AH.lib.listing(listingId)) return false;
      if (seedOf(id)) db.moves[id] = listingId; else if (own(id)) own(id).listingId = listingId; else return false;
      persist();
      return true;
    },
    deleteFile(id) { // to Trash
      if (seedOf(id)) db.removed["file:" + id] = new Date().toISOString();
      else if (own(id)) own(id).trashed = new Date().toISOString();
      persist();
    },
    restoreFile(id) {
      if (seedOf(id)) delete db.removed["file:" + id]; else if (own(id)) delete own(id).trashed;
      persist();
    },
    async emptyTrash() {
      const gone = db.files.filter((f) => f.trashed);
      db.files = db.files.filter((f) => !f.trashed);
      SEEDS.filter(inTrash).forEach((f) => { db.removed["file:" + f.id] = "gone"; });
      persist();
      const keys = gone.flatMap((f) => ["o", "t"].concat(f.versions.map((_, i) => "v" + (i + 1)), (f.inputs || []).flatMap((_, i) => ["i" + i, "p" + i])).map((part) => key(f.id, part)));
      keys.forEach((k) => { mem.delete(k); if (urls[k]) URL.revokeObjectURL(urls[k]); delete urls[k]; });
      if (keys.length) await AH.idb("readwrite", (s) => { let rq; keys.forEach((k) => { rq = s.delete(k); }); return rq; }).catch(() => {});
    },

    savedTools: () => db.savedTools.filter(AH.tool),
    isSavedTool: (id) => db.savedTools.includes(id),
    toggleSavedTool(id) {
      const on = !db.savedTools.includes(id);
      db.savedTools = on ? [id].concat(db.savedTools) : db.savedTools.filter((x) => x !== id);
      if (on) note("Saved " + AH.tool(id).title);
      persist();
      return on;
    },
    activity: () => db.activity.slice(),
    addActivity(text, listingId) { note(text + placeName(listingId)); persist(); },
    ago(iso) {
      const t = new Date(iso).getTime(), m = Math.floor((Date.now() - t) / 60000);
      if (!t) return "";
      if (m < 1) return "Just now";
      if (m < 60) return m + "m ago";
      if (m < 1440) return Math.floor(m / 60) + "h ago";
      if (m < 10080) return Math.floor(m / 1440) + "d ago";
      return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    },
  };

  // Another tab saved: take its facts, and let go of pictures it has replaced.
  window.addEventListener("storage", (e) => {
    if (e.key === CREDIT_KEY) { left = readLeft(); say("ah:state"); }
    if (e.key !== KEY || unsaved) return;
    const was = new Map(db.files.map((f) => [f.id, JSON.stringify(f.versions)]));
    load();
    db.files.filter((f) => was.has(f.id) && was.get(f.id) !== JSON.stringify(f.versions))
      .forEach((f) => Object.keys(urls).filter((k) => k.startsWith(key(f.id, ""))).forEach((k) => { delete urls[k]; }));
    loadThumbs().then(() => say("ah:lib"));
  });

  // Earlier builds kept whole pictures in localStorage, which fills it. Move them in with the others.
  async function moveInline() {
    const inline = (u) => /^data:/.test(u || "");
    for (const { id, before, versions } of db.files.slice()) {
      const parts = [["o", before]].concat(versions.map((v, i) => ["v" + (i + 1), v.src])).filter(([, u]) => inline(u));
      if (!parts.length) continue;
      try {
        for (const [part, u] of parts) if (!(await put(key(id, part), await blobOf(u)))) return;
        await setThumb(id, parts[parts.length - 1][1]);
      } catch (e) { continue; }
      const f = own(id);
      if (!f) continue;
      if (inline(f.before)) delete f.before;
      f.versions.forEach((v) => { if (inline(v.src)) delete v.src; });
      persist();
    }
  }

  // Small pictures are ready before the first screen draws, unless the browser is slow to open its storage.
  AH.ready = Promise.all([AH.ready, Promise.race([loadThumbs(), new Promise((r) => setTimeout(r, 2500))])]);
  AH.ready.then(moveInline);
})();
