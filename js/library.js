/* My Library store: listings, files, saved tools and uploads kept in localStorage. */
(function () {
  const AH = window.AH;
  const KEY = "ah_library_v1";
  const MAX_UPLOADS = 24;

  // Demo credit balance shown in the header pill and the account popover.
  AH.credits = { balance: 42, total: 100 };

  // The four preset looks offered in the batch upload modal. Each maps to a real tool in the kit,
  // so Re-edit and Share to Feed open that tool, and the color preview follows its before and after.
  AH.LOOKS = [
    { key: "twilight-purple", name: "Twilight Purple", toolId: "model-twilight-purple", before: "assets/images/models/hover/example-0583.webp", after: "assets/images/models/hover/example-0582.webp", blurb: "Midnight skies for a dusk exterior" },
    { key: "hdr-bright", name: "HDR Bright", toolId: "model-kasl", before: "assets/images/models/raw-to-edit-cards/kasl-card-before.jpg", after: "assets/images/models/raw-to-edit-cards/kasl-card-airy-after.jpg", blurb: "Bright, airy HDR with clean windows" },
    { key: "sky-replace", name: "Sky Replace", toolId: "model-iris", before: "assets/photos/cover-522.webp", after: "assets/photos/cover-521.webp", blurb: "Blue sky over the roofline" },
    { key: "virtual-stage", name: "Virtual Stage", toolId: "model-staging", before: "", after: "assets/images/listing/staging/modern-living-room.jpg", blurb: "Add modern furniture to an empty room" },
  ];

  // Raw example photos used by the "Use 3 sample photos" button in the upload modal.
  const SAMPLE_RAW = [
    "assets/images/models/raw-to-edit-cards/kasl-card-before.jpg",
    "assets/images/models/hover/example-0589.webp",
    "assets/images/models/raw-to-edit-cards/example-0615.jpg",
  ];
  AH.SAMPLE_RAW = SAMPLE_RAW;

  // Pre-seeded demo listings. Every one is tagged "Sample project" in the UI so nothing reads as real client work.
  const SEED_LISTINGS = [
    { id: "seed-oakridge", name: "1240 Oakridge Dr", status: "Ready", sample: true, created: "2026-12-28T18:10:00Z" },
    { id: "seed-coast", name: "418 Coast Hwy", status: "Ready", sample: true, created: "2026-12-29T17:35:00Z" },
    { id: "seed-maple", name: "892 Maple Ct", status: "Draft", sample: true, created: "2026-12-30T16:20:00Z" },
  ];
  const SEED_FILES = [
    { id: "seed-f01", listingId: "seed-oakridge", name: "front-exterior.jpg", kind: "photo", toolId: "model-twilight-purple", look: "Twilight Purple", status: "Ready", created: "2026-12-28T18:12:00Z", before: "assets/images/models/hover/example-0583.webp", after: "assets/images/models/hover/example-0582.webp", sample: true },
    { id: "seed-f02", listingId: "seed-oakridge", name: "rear-patio.jpg", kind: "photo", toolId: "model-kasl", look: "Kasl Airy", status: "Ready", created: "2026-12-28T18:13:00Z", before: "assets/images/models/raw-to-edit-cards/kasl-card-before.jpg", after: "assets/images/models/raw-to-edit-cards/kasl-card-airy-after.jpg", sample: true },
    { id: "seed-f03", listingId: "seed-oakridge", name: "side-yard.jpg", kind: "photo", toolId: "model-grass", look: "Grass", status: "Ready", created: "2026-12-28T18:14:00Z", before: "assets/images/marketing/home/post-processing/grass-before.jpg", after: "assets/images/marketing/home/post-processing/grass-after.jpg", sample: true },
    { id: "seed-f04", listingId: "seed-oakridge", name: "kitchen-island.jpg", kind: "photo", toolId: "model-autoremove", look: "AutoRemove", status: "Ready", created: "2026-12-28T18:15:00Z", before: "assets/images/listing/models/autoremove-before.jpg", after: "assets/images/listing/models/autoremove-after.jpg", sample: true },
    { id: "seed-f05", listingId: "seed-coast", name: "living-room.jpg", kind: "photo", toolId: "model-re-paint", look: "Re-paint", status: "Ready", created: "2026-12-29T17:36:00Z", before: "assets/images/listing/models/repaint-before.jpg", after: "assets/images/listing/models/repaint-after.jpg", sample: true },
    { id: "seed-f06", listingId: "seed-coast", name: "dining-nook.jpg", kind: "photo", toolId: "model-de-clutter", look: "De-clutter", status: "Ready", created: "2026-12-29T17:37:00Z", before: "assets/images/marketing/capabilities/auto-decluttering-before.jpg", after: "assets/images/marketing/capabilities/auto-decluttering-after.jpg", sample: true },
    { id: "seed-f07", listingId: "seed-coast", name: "primary-suite.jpg", kind: "photo", toolId: "model-iris", look: "Iris With Clouds", status: "Ready", created: "2026-12-29T17:38:00Z", before: "assets/images/models/raw-to-edit-cards/example-0615.jpg", after: "assets/images/models/raw-to-edit-cards/example-0616.jpg", sample: true },
    { id: "seed-f08", listingId: "seed-maple", name: "walkthrough.mp4", kind: "video", toolId: "clip-five-shot-sunlit-architecture-montage", look: "Video template", status: "Draft", created: "2026-12-30T16:21:00Z", poster: "assets/presets/clip-five-shot-sunlit-architecture-montage.jpg", src: "media/c03.mp4", dur: 4.04, sample: true },
    { id: "seed-f09", listingId: "seed-maple", name: "pool-dusk.jpg", kind: "photo", toolId: "model-twilight-golden", look: "Twilight Golden", status: "Draft", created: "2026-12-30T16:22:00Z", before: "assets/images/models/hover/twilight_golden_hover_pair_before.webp", after: "assets/images/models/hover/twilight_golden_hover_pair_after.webp", sample: true },
  ];

  function seedActivity() {
    return [
      { text: "Processed 4 photos · 1240 Oakridge Dr", at: "2026-12-28T18:15:00Z" },
      { text: "Processed 3 photos · 418 Coast Hwy", at: "2026-12-29T17:38:00Z" },
      { text: "Draft saved · 892 Maple Ct", at: "2026-12-30T16:22:00Z" },
    ];
  }

  function load() {
    let raw = {};
    try { raw = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { raw = {}; }
    return {
      uploads: Array.isArray(raw.uploads) ? raw.uploads : [],
      files: Array.isArray(raw.files) ? raw.files : [],
      removed: raw.removed && typeof raw.removed === "object" ? raw.removed : {},
      moves: raw.moves && typeof raw.moves === "object" ? raw.moves : {},
      savedTools: Array.isArray(raw.savedTools) ? raw.savedTools : [],
      activity: Array.isArray(raw.activity) ? raw.activity : seedActivity(),
    };
  }
  let db = load();

  function persist() {
    for (let i = 0; i < 8; i++) {
      try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
      catch (e) {
        // Quota is full: first drop stored before images from the oldest upload, then the upload itself.
        const old = db.files.find((f) => !f.sample && f.before);
        if (old) { old.before = ""; continue; }
        const drop = db.files.find((f) => !f.sample);
        if (drop) {
          db.files = db.files.filter((x) => x !== drop);
          if (!db.files.some((x) => x.listingId === drop.listingId) && !SEED_LISTINGS.some((l) => l.id === drop.listingId)) {
            db.uploads = db.uploads.filter((l) => l.id !== drop.listingId);
          }
          continue;
        }
        break;
      }
    }
    return false;
  }

  function newId(prefix) {
    return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function listingFiles(listingId) {
    return AH.lib.files().filter((f) => f.listingId === listingId);
  }

  AH.lib = {
    LOOKS: AH.LOOKS,
    SAMPLE_RAW: SAMPLE_RAW,

    listings: function () {
      const seed = SEED_LISTINGS.filter((l) => !db.removed["listing:" + l.id]).map((l) => Object.assign({}, l));
      const mine = db.uploads.filter((l) => !db.removed["listing:" + l.id]).map((l) => {
        const has = db.files.some((f) => f.listingId === l.id);
        return { id: l.id, name: l.name, status: has ? "Ready" : "Draft", sample: false, created: l.created };
      });
      return mine.concat(seed);
    },
    listing: function (id) {
      return AH.lib.listings().find((l) => l.id === id) || null;
    },
    files: function () {
      const seed = SEED_FILES.filter((f) => !db.removed["file:" + f.id]).map((f) => Object.assign({}, f, { listingId: db.moves[f.id] || f.listingId }));
      const mine = db.files.filter((f) => !db.removed["file:" + f.id]).map((f) => Object.assign({}, f));
      return mine.concat(seed);
    },
    file: function (id) { return AH.lib.files().find((f) => f.id === id) || null; },
    filesIn: listingFiles,
    addListing: function (name) {
      const l = { id: newId("l"), name: String(name || "Untitled listing").trim().slice(0, 60) || "Untitled listing", sample: false, created: new Date().toISOString() };
      db.uploads.unshift(l);
      persist();
      return AH.lib.listing(l.id) || l;
    },
    addFiles: function (listingId, records) {
      const added = records.map((r, i) => Object.assign({ id: newId("f"), listingId, sample: false, status: "Ready", created: new Date(Date.now() + i).toISOString() }, r));
      db.files = added.concat(db.files);
      // Keep the newest MAX_UPLOADS uploaded files so the store stays small.
      const mine = db.files.filter((f) => !f.sample);
      if (mine.length > MAX_UPLOADS) {
        const keep = mine.slice(0, MAX_UPLOADS);
        const keepIds = new Set(keep.map((f) => f.id));
        db.files = db.files.filter((f) => f.sample || keepIds.has(f.id));
        db.uploads = db.uploads.filter((l) => db.files.some((f) => f.listingId === l.id));
      }
      persist();
      return added;
    },
    persist: persist,
    moveFile: function (fileId, listingId) {
      if (!listingId || !AH.lib.listing(listingId)) return false;
      if (SEED_FILES.some((f) => f.id === fileId)) db.moves[fileId] = listingId;
      else { const f = db.files.find((x) => x.id === fileId); if (f) f.listingId = listingId; }
      persist();
      return true;
    },
    deleteFile: function (fileId) {
      const f = AH.lib.file(fileId);
      if (!f) return null;
      if (SEED_FILES.some((x) => x.id === fileId)) {
        db.removed["file:" + fileId] = 1;
        persist();
        return { id: fileId, seed: true };
      }
      const kept = db.files.find((x) => x.id === fileId) || null;
      db.files = db.files.filter((x) => x.id !== fileId);
      persist();
      return { id: fileId, seed: false, file: kept };
    },
    restoreFile: function (tok) {
      if (!tok) return;
      if (tok.seed) delete db.removed["file:" + tok.id];
      else if (tok.file) { if (!db.files.some((x) => x.id === tok.file.id)) db.files.unshift(tok.file); }
      persist();
    },
    savedTools: function () { return db.savedTools.slice(); },
    isSavedTool: function (id) { return db.savedTools.indexOf(id) >= 0; },
    toggleSavedTool: function (id) {
      const i = db.savedTools.indexOf(id);
      if (i >= 0) { db.savedTools.splice(i, 1); persist(); return false; }
      db.savedTools.unshift(id);
      const t = AH.tool(id);
      AH.lib.addActivity("Saved " + (t ? t.title : "tool") + " to My Library");
      persist();
      return true;
    },
    activity: function () { return db.activity.slice(); },
    addActivity: function (text) {
      db.activity.unshift({ text: String(text), at: new Date().toISOString() });
      db.activity = db.activity.slice(0, 8);
    },
    ago: function (iso) {
      const t = new Date(iso).getTime();
      if (!t) return "";
      const d = Date.now() - t;
      if (d < 60000) return "Just now";
      const m = Math.floor(d / 60000);
      if (m < 60) return m + "m ago";
      const h = Math.floor(m / 60);
      if (h < 24) return h + "h ago";
      const days = Math.floor(h / 24);
      if (days < 7) return days + "d ago";
      return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    },
    // Read any image blob URL or path and return a small JPEG data URL that fits localStorage.
    toDataUrl: function (src, maxSide, quality) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          try {
            const w = img.naturalWidth || 1, h = img.naturalHeight || 1;
            const k = Math.min(1, (maxSide || 640) / Math.max(w, h));
            const c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(w * k));
            c.height = Math.max(1, Math.round(h * k));
            const g = c.getContext("2d");
            g.fillStyle = "#0a1016";
            g.fillRect(0, 0, c.width, c.height);
            g.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL("image/jpeg", quality || 0.72));
          } catch (e) { reject(e); }
        };
        img.onerror = () => reject(new Error("Could not read that image."));
        img.src = src;
      });
    },
  };
})();
