/* Core state, helpers and derived data for the AutoHDR prototype. */
(function () {
  const AH = (window.AH = window.AH || {});
  const TOOLS = AH.tools || [];
  const FEED = (AH.feed || []).slice();
  const META = AH.meta || {};
  AH.meta = META;

  const DEMO_NOW = new Date(META.demoNow || "2026-12-19T20:00:00Z").getTime();
  AH.DEMO_NOW = DEMO_NOW;

  // ---------- storage ----------
  const KEY = "ah_proto_v2";
  const DEFAULTS = {
    likes: {}, saves: {}, ratings: {}, follows: {}, generates: {},
    myPosts: [], xp: 0, streak: 0, lastDay: "", challengeDay: "",
  };
  let state;
  try { state = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || "{}")); }
  catch (e) { state = Object.assign({}, DEFAULTS); }
  for (const k of Object.keys(DEFAULTS)) if (state[k] == null) state[k] = DEFAULTS[k];

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    window.dispatchEvent(new CustomEvent("ah:state"));
  }
  AH.state = state;
  AH.save = save;
  AH.toggleLike = function (id) {
    if (state.likes[id]) delete state.likes[id]; else state.likes[id] = 1;
    save();
    return !!state.likes[id];
  };
  AH.toggleSave = function (id) {
    if (state.saves[id]) delete state.saves[id]; else state.saves[id] = 1;
    save();
    return !!state.saves[id];
  };
  AH.setRating = function (id, n) {
    if (state.ratings[id] === n) delete state.ratings[id]; else state.ratings[id] = n;
    save();
    return state.ratings[id] || 0;
  };
  AH.toggleFollow = function (name) {
    if (state.follows[name]) delete state.follows[name]; else state.follows[name] = 1;
    save();
    return !!state.follows[name];
  };
  AH.addXp = function (n) {
    state.xp += n;
    save();
    return state.xp;
  };
  AH.markGenerated = function (toolId) {
    touchDay();
    const first = !state.generates[toolId];
    if (first) { state.generates[toolId] = 1; state.xp += 10; }
    save();
    return first;
  };

  // ---------- streak: consecutive real days with a render or a post ----------
  function dayKey(offset) {
    const d = new Date();
    d.setDate(d.getDate() + (offset || 0));
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function touchDay() {
    if (state.lastDay === dayKey()) return;
    state.streak = state.lastDay === dayKey(-1) ? state.streak + 1 : 1;
    state.lastDay = dayKey();
  }
  AH.streak = function () {
    return state.lastDay === dayKey() || state.lastDay === dayKey(-1) ? state.streak : 0;
  };

  // ---------- uploaded files: kept in IndexedDB so posts survive a reload ----------
  // Saved posts hold "idb:<key>" references. `mine` is the same list with live object URLs.
  const fileUrls = {};
  let mine = [];
  function idb(mode, run) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open("ah_proto_files", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("files");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction("files", mode), rq = run(tx.objectStore("files"));
        tx.oncomplete = () => { db.close(); resolve(rq.result); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
  }
  AH.idb = idb;
  // Safari refuses blobs in private windows, so files are stored as bytes plus a type. Older saves are plain blobs.
  AH.pack = async (blob) => ({ data: await blob.arrayBuffer(), type: blob.type });
  AH.unpack = (v) => (!v || v instanceof Blob ? v || null : new Blob([v.data], { type: v.type }));
  function refreshMine() {
    mine = state.myPosts.map((p) => {
      let missing = false;
      const live = JSON.parse(JSON.stringify(p), (k, v) => {
        if (typeof v !== "string" || v.indexOf("idb:") !== 0) return v;
        if (!fileUrls[v.slice(4)]) missing = true;
        return fileUrls[v.slice(4)] || "";
      });
      return missing ? null : live;
    }).filter(Boolean);
  }
  AH.ready = (function () {
    const keys = Array.from(new Set(JSON.stringify(state.myPosts).match(/idb:[\w-]+/g) || [])).map((k) => k.slice(4));
    if (!keys.length) { refreshMine(); return Promise.resolve(); }
    const load = Promise.all(keys.map((k) => idb("readonly", (s) => s.get(k))
      .then((v) => { const b = AH.unpack(v); if (b) fileUrls[k] = URL.createObjectURL(b); }).catch(() => {})));
    return Promise.race([load, new Promise((r) => setTimeout(r, 2500))]).then(refreshMine);
  })();
  async function storeFiles(post) {
    const urls = new Set();
    JSON.stringify(post, (k, v) => { if (typeof v === "string" && v.indexOf("blob:") === 0) urls.add(v); return v; });
    const ref = {};
    let kept = true, n = 0;
    for (const url of urls) {
      const key = post.id + "-" + n++;
      ref[url] = "idb:" + key;
      fileUrls[key] = url;
      try { const v = await AH.pack(await (await fetch(url)).blob()); await idb("readwrite", (s) => s.put(v, key)); }
      catch (e) { kept = false; }
    }
    return { kept, saved: JSON.parse(JSON.stringify(post), (k, v) => (typeof v === "string" && ref[v]) || v) };
  }

  // ---------- tonight's challenge ----------
  const DUSK = /twilight|golden|sunset|blue hour/i;
  AH.challenge = {
    title: "Golden hour exteriors", xp: 30,
    has: (toolId) => { const t = AH.tool(toolId); return !!t && (t.kind === "photo" || t.kind === "models") && DUSK.test([t.title].concat(t.categories || []).join(" ")); },
    done: () => state.challengeDay === dayKey(),
  };
  AH.addMyPost = async function (post) {
    Object.assign(post, {
      mine: true, author: "You", id: "my-" + Date.now().toString(36),
      publishedAt: new Date(DEMO_NOW).toISOString(), likes: 0, rating: 0, ratingCount: 0,
    });
    const files = await storeFiles(post);
    const entered = AH.challenge.has(post.toolId) && !AH.challenge.done();
    const xp = 25 + (entered ? AH.challenge.xp : 0);
    if (entered) state.challengeDay = dayKey();
    touchDay();
    state.myPosts.unshift(files.saved);
    state.xp += xp;
    refreshMine();
    save();
    return { xp, entered, kept: files.kept };
  };

  // ---------- utils ----------
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  AH.esc = esc;
  AH.fmtNum = function (n) {
    n = Number(n) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 10000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return n.toLocaleString("en-US");
  };
  AH.fmtDur = function (sec) {
    sec = Number(sec) || 0;
    const s = Math.floor(sec % 60), m = Math.floor(sec / 60);
    return m + ":" + String(s).padStart(2, "0");
  };
  // Cut times. Whole seconds repeat on short clips, so anything under 90 seconds shows tenths.
  AH.fmtCue = function (sec, total) {
    return total && total >= 90 ? AH.fmtDur(sec) : (Math.round((Number(sec) || 0) * 10) / 10).toFixed(1) + "s";
  };
  AH.fmtSec = function (sec) {
    sec = Number(sec) || 0;
    if (sec >= 60) { const m = Math.floor(sec / 60), s = Math.round(sec % 60); return m + "m " + s + "s"; }
    return (Math.round(sec * 10) / 10) + "s";
  };
  AH.timeAgo = function (iso) {
    const t = new Date(iso).getTime();
    const d = DEMO_NOW - t;
    if (d < 0) return "Just now";
    const m = Math.floor(d / 60000);
    if (m < 1) return "Just now";
    if (m < 60) return m + "m ago";
    const h = Math.floor(m / 60);
    if (h < 24) return h + "h ago";
    if (h < 48) return "Yesterday";
    const days = Math.floor(h / 24);
    if (days < 7) return days + "d ago";
    const dt = new Date(t);
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  };
  AH.hueFor = function (name) {
    let h = 0;
    for (const c of String(name || "?")) h = (h * 31 + c.charCodeAt(0)) % 360;
    return 150 + (h % 120); // teal to blue range, on brand
  };
  AH.initials = function (name) {
    if (name === "You") return "You";
    const parts = String(name || "?").trim().split(/\s+/).slice(0, 2);
    return parts.map((p) => p[0] || "").join("").toUpperCase() || "?";
  };
  AH.avatarHTML = function (name, cls) {
    const hue = AH.hueFor(name);
    return `<span class="avatar ${cls || ""}" style="--a:${hue}" aria-hidden="true">${esc(AH.initials(name))}</span>`;
  };
  AH.query = function () {
    const h = location.hash || "";
    const qi = h.indexOf("?");
    const out = {};
    if (qi >= 0) {
      const sp = new URLSearchParams(h.slice(qi + 1));
      sp.forEach((v, k) => { out[k] = v; });
    }
    return out;
  };
  AH.param = function (obj) {
    const sp = new URLSearchParams();
    Object.keys(obj).forEach((k) => { if (obj[k] != null && obj[k] !== "" && obj[k] !== "all" && obj[k] !== "any") sp.set(k, obj[k]); });
    const s = sp.toString();
    return s ? "?" + s : "";
  };

  // ---------- data indexes ----------
  const toolMap = {};
  TOOLS.forEach((t) => { toolMap[t.id] = t; });
  AH.toolMap = toolMap;
  AH.toolsList = TOOLS;

  AH.feedAll = function () {
    return mine.concat(FEED);
  };
  const baseFeedMap = {};
  FEED.forEach((f) => { baseFeedMap[f.id] = f; });
  AH.feedItem = function (id) {
    return mine.find((p) => p.id === id) || baseFeedMap[id] || null;
  };
  AH.tool = function (id) { return toolMap[id] || null; };
  AH.toolHref = function (id, q) { return "#/t/" + encodeURIComponent(id) + (q || ""); };

  AH.likesOf = function (item) { return (item.likes || 0) + (state.likes[item.id] ? 1 : 0); };
  AH.ratingOf = function (item) {
    const stars = state.ratings[item.id];
    const c = baseCount(item);
    const base = c ? item.rating || 4.5 : 0;
    if (!stars) return base;
    return Math.round(((base * c + stars) / (c + 1)) * 100) / 100;
  };
  // A visitor's own post starts with no ratings. Kit posts without a count get a sample one.
  function baseCount(item) { return item.mine ? item.ratingCount || 0 : item.ratingCount || 10; }
  AH.ratingCountOf = function (item) { return baseCount(item) + (state.ratings[item.id] ? 1 : 0); };
  AH.ratingText = function (item) { return AH.ratingCountOf(item) ? AH.ratingOf(item).toFixed(1) : "No ratings yet"; };
  AH.scoreOf = function (item) { return AH.likesOf(item) + AH.ratingOf(item) * 10; };
  // Recreates: how often others tried your look. The starter kit has no recreate events, so
  // this prototype derives a stable estimate from the sample feed metrics (likes / 5 +
  // rating count) for demo display only. In production this would count Recreate taps per post.
  AH.recreatesOf = function (item) {
    if (!item) return 0;
    return Math.round((Number(item.likes) || 0) / 5 + (Number(item.ratingCount) || 0));
  };

  // windows relative to the demo clock
  AH.windows = (function () {
    const dayStart = Math.floor(DEMO_NOW / 86400000) * 86400000;
    return {
      today: [dayStart, DEMO_NOW + 1],
      week: [DEMO_NOW - 7 * 86400000, DEMO_NOW + 1],
      month: [DEMO_NOW - 30 * 86400000, DEMO_NOW + 1],
      all: [-Infinity, Infinity],
    };
  })();
  AH.WINDOW_LABEL = { today: "Today", week: "This week", month: "This month", all: "All time" };

  AH.inWindow = function (item, w) {
    const r = AH.windows[w] || AH.windows.all;
    const t = new Date(item.publishedAt).getTime();
    return t >= r[0] && t < r[1];
  };

  AH.filterFeed = function (opts) {
    opts = opts || {};
    const q = opts.q ? opts.q.toLowerCase() : "";
    let items = AH.feedAll().filter((it) => {
      if (opts.kind && opts.kind !== "all" && it.kind !== opts.kind) return false;
      if (opts.tool && it.toolId !== opts.tool && !(it.assets && it.assets.some((a) => a.toolId === opts.tool))) return false;
      if (opts.author && it.author !== opts.author) return false;
      if (opts.time && opts.time !== "all" && !AH.inWindow(it, opts.time)) return false;
      if (opts.rating && opts.rating !== "any" && AH.ratingOf(it) < Number(opts.rating)) return false;
      if (opts.fresh && !(DEMO_NOW - new Date(it.publishedAt).getTime() <= 86400000)) return false;
      if (opts.challenge && !AH.challenge.has(it.toolId)) return false;
      if (q) {
        const t = toolMap[it.toolId];
        const hay = [it.title, it.author, t ? t.title : "", t ? t.creator : ""].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    const sort = opts.sort || "top";
    if (sort === "top") items.sort((a, b) => AH.scoreOf(b) - AH.scoreOf(a) || AH.likesOf(b) - AH.likesOf(a));
    else if (sort === "loved") items.sort((a, b) => AH.likesOf(b) - AH.likesOf(a));
    else if (sort === "new") items.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    else if (sort === "rising") items.sort((a, b) => (AH.ratingOf(b) * 100 + AH.likesOf(b) / 50) - (AH.ratingOf(a) * 100 + AH.likesOf(a) / 50));
    return items;
  };

  // ---------- leaderboards ----------
  function creatorTable(items) {
    const m = new Map();
    for (const it of items) {
      if (!it.author) continue;
      let c = m.get(it.author);
      if (!c) { c = { name: it.author, posts: 0, likes: 0, ratingSum: 0, rated: 0, points: 0, recreates: 0, top: null }; m.set(it.author, c); }
      c.posts += 1;
      c.likes += AH.likesOf(it);
      c.ratingSum += AH.ratingOf(it);
      if (AH.ratingCountOf(it)) c.rated += 1;
      c.points += AH.scoreOf(it);
      c.recreates += AH.recreatesOf(it);
      if (!c.top || AH.scoreOf(it) > AH.scoreOf(c.top)) c.top = it;
    }
    const arr = Array.from(m.values());
    arr.forEach((c) => { c.avg = c.rated ? c.ratingSum / c.rated : 0; c.points = Math.round(c.points); });
    // Ranked by Recreates first, so reuse beats vanity points.
    arr.sort((a, b) => b.recreates - a.recreates || b.points - a.points);
    arr.forEach((c, i) => { c.rank = i + 1; });
    return arr;
  }
  AH.creatorTable = creatorTable;

  // ---------- newcomers: photographers with 3 posts or fewer ----------
  let counts = null, countedMine = -1;
  AH.isNewcomer = function (name) {
    if (countedMine !== mine.length) {
      counts = {};
      AH.feedAll().forEach((it) => { counts[it.author] = (counts[it.author] || 0) + 1; });
      countedMine = mine.length;
    }
    return counts[name] > 0 && counts[name] <= 3;
  };
  AH.newcomerPosts = function () {
    return AH.filterFeed({ sort: "new" }).filter((it) => AH.isNewcomer(it.author));
  };

  AH.leaderboard = function (range) {
    const items = AH.feedAll().filter((it) => AH.inWindow(it, range));
    const table = creatorTable(items);
    // previous equal window for movement
    const span = range === "week" ? 7 * 86400000 : range === "month" ? 30 * 86400000 : range === "today" ? 86400000 : 0;
    let prevMap = {};
    if (span) {
      const r = AH.windows[range];
      const prev = AH.feedAll().filter((it) => {
        const t = new Date(it.publishedAt).getTime();
        return t >= r[0] - span && t < r[0];
      });
      creatorTable(prev).forEach((c) => { prevMap[c.name] = c.rank; });
    }
    table.forEach((c) => {
      const prev = prevMap[c.name];
      c.delta = !prev ? 0 : prev === c.rank ? 0 : prev - c.rank; // positive means moved up
      c.isNew = !prev && span > 0;
    });
    return table;
  };

  AH.toolCreators = function (range) {
    const items = AH.feedAll().filter((it) => AH.inWindow(it, range));
    const m = new Map();
    for (const it of items) {
      const t = toolMap[it.toolId];
      if (!t) continue;
      let c = m.get(t.creator);
      if (!c) { c = { name: t.creator, posts: 0, likes: 0, ratingSum: 0, points: 0, recreates: 0, tools: new Set(), byTool: new Map(), top: null }; m.set(t.creator, c); }
      c.posts += 1;
      c.likes += AH.likesOf(it);
      c.ratingSum += AH.ratingOf(it);
      c.points += AH.scoreOf(it);
      c.recreates += AH.recreatesOf(it);
      c.tools.add(t.id);
      c.byTool.set(t.id, (c.byTool.get(t.id) || 0) + AH.recreatesOf(it));
      if (!c.top || AH.scoreOf(it) > AH.scoreOf(c.top)) c.top = it;
    }
    const arr = Array.from(m.values());
    arr.forEach((c) => {
      c.points = Math.round(c.points);
      c.toolCount = c.tools.size;
      c.avg = c.posts ? c.ratingSum / c.posts : 0;
      let bt = null, bv = -1;
      c.byTool.forEach((v, k) => { if (v > bv) { bv = v; bt = k; } });
      c.topToolId = bt;
      c.topTool = bt ? toolMap[bt] : null;
      delete c.byTool;
    });
    arr.sort((a, b) => b.recreates - a.recreates || b.points - a.points);
    arr.forEach((c, i) => { c.rank = i + 1; });
    return arr;
  };

  AH.toolBoard = function (range) {
    const items = AH.feedAll().filter((it) => AH.inWindow(it, range));
    const m = new Map();
    for (const it of items) {
      if (!it.toolId) continue;
      let c = m.get(it.toolId);
      if (!c) { c = { toolId: it.toolId, posts: 0, likes: 0, ratingSum: 0, points: 0, top: null }; m.set(it.toolId, c); }
      c.posts += 1;
      c.likes += AH.likesOf(it);
      c.ratingSum += AH.ratingOf(it);
      c.points += AH.scoreOf(it);
      if (!c.top || AH.scoreOf(it) > AH.scoreOf(c.top)) c.top = it;
    }
    const arr = Array.from(m.values()).map((c) => {
      const t = toolMap[c.toolId];
      return Object.assign(c, { tool: t, avg: c.ratingSum / c.posts, points: Math.round(c.points) });
    }).filter((c) => c.tool);
    arr.sort((a, b) => b.points - a.points);
    arr.forEach((c, i) => { c.rank = i + 1; });
    return arr;
  };

  AH.records = function () {
    const items = AH.feedAll().filter((it) => it.kind !== "shoot");
    const byLikes = items.slice().sort((a, b) => AH.likesOf(b) - AH.likesOf(a))[0];
    const byRating = items.slice().sort((a, b) => AH.ratingOf(b) - AH.ratingOf(a) || AH.likesOf(b) - AH.likesOf(a))[0];
    const shoots = AH.feedAll().filter((it) => it.kind === "shoot");
    const byShoot = shoots.slice().sort((a, b) => AH.likesOf(b) - AH.likesOf(a))[0];
    const tools = AH.toolBoard("all");
    return { byLikes, byRating, byShoot, topTool: tools[0] };
  };

  AH.levelOfPoints = function (points) {
    return Math.max(1, Math.min(99, 1 + Math.floor(Math.pow((points || 0) / 260, 0.62))));
  };
  AH.levelFor = function (name) {
    const items = AH.feedAll().filter((it) => it.author === name);
    return AH.levelOfPoints(creatorTable(items).reduce((s, c) => s + c.points, 0) || (items.length ? 0 : 0));
  };
  AH.creatorSummary = function (name) {
    const items = AH.feedAll().filter((it) => it.author === name);
    const table = creatorTable(items)[0] || { points: 0, likes: 0, posts: 0, avg: 0 };
    const allTable = creatorTable(AH.feedAll());
    const rank = (allTable.find((c) => c.name === name) || {}).rank || null;
    return { items, points: table.points, likes: table.likes, posts: table.posts, avg: table.avg, rank, level: AH.levelOfPoints(table.points) };
  };

  // Countdowns use the visitor's real clock. "week" ends Sunday 11:59 PM Pacific, "day" at local midnight.
  AH.countdown = function (kind) {
    const now = Date.now(), d = new Date(now);
    let end;
    if (kind === "day") end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    else {
      end = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + ((8 - d.getUTCDay()) % 7), 8);
      // 08:00 UTC is midnight Pacific in winter and 1 AM in summer
      end -= Number(new Date(end).toLocaleString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23" })) * 3600000;
      if (end <= now) end += 7 * 86400000;
    }
    const s = Math.max(0, Math.floor((end - now) / 1000)), days = Math.floor(s / 86400);
    return (days ? days + "d " : "") + Math.floor((s % 86400) / 3600) + "h " + Math.floor((s % 3600) / 60) + "m " + (s % 60) + "s";
  };
  AH.cdHTML = function (kind) { return '<span class="cd" data-cd="' + kind + '">' + AH.countdown(kind) + "</span>"; };

  // ---------- media helpers ----------
  AH.mediaOf = function (item) {
    if (!item || !item.media) return null;
    const m = item.media;
    if (item.kind === "shoot") return null;
    if (item.kind === "video") {
      return {
        kind: "video", src: m.src, poster: m.poster || "", duration: m.dur || 0,
        timeline: m.tl || null, inputs: m.inputs || [], outs: m.outs || null,
        own: m.own || null, audio: m.audio || null,
      };
    }
    return {
      kind: "photo", after: m.src, before: (m.inputs && m.inputs[0] && m.inputs[0].src) || null,
      inputs: m.inputs || [],
    };
  };
  AH.assetItem = function (assetId) {
    return baseFeedMap[assetId] || null;
  };
  AH.toolFeed = function (toolId) {
    return AH.filterFeed({ tool: toolId, sort: "top" });
  };

  // ---------- post-record details for creator page ----------
  AH.authors = function () {
    const set = new Set();
    AH.feedAll().forEach((f) => set.add(f.author));
    set.add("You");
    return Array.from(set);
  };

  AH.safeVideos = function (root) {
    // pause all videos that scroll out of view
    if (!root || !("IntersectionObserver" in window)) return;
    const vids = root.querySelectorAll("video[data-lazyplay]");
    if (!vids.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const v = e.target;
        if (e.isIntersecting) {
          if (v.dataset.want === "1") v.play().catch(() => {});
        } else {
          if (!v.paused) { v.dataset.want = "1"; v.pause(); }
        }
      });
    }, { threshold: 0.35 });
    vids.forEach((v) => io.observe(v));
  };
})();
