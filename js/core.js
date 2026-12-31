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
  const KEY = "ah_proto_v1";
  const DEFAULTS = {
    likes: {}, saves: {}, ratings: {}, follows: {}, generates: {},
    myPosts: [], xp: 180, streak: 3,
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
    if (!state.generates[toolId]) {
      state.generates[toolId] = 1;
      state.xp += 10;
      save();
      return true;
    }
    return false;
  };
  AH.addMyPost = function (post) {
    post.mine = true;
    post.author = "You";
    post.publishedAt = new Date(DEMO_NOW).toISOString();
    post.id = "my-" + Date.now().toString(36);
    post.likes = 0;
    post.rating = 5;
    post.ratingCount = 1;
    state.myPosts.unshift(post);
    state.xp += 25;
    save();
    return post;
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
    return state.myPosts.concat(FEED);
  };
  const baseFeedMap = {};
  FEED.forEach((f) => { baseFeedMap[f.id] = f; });
  AH.feedItem = function (id) {
    const mine = state.myPosts.find((p) => p.id === id);
    return mine || baseFeedMap[id] || null;
  };
  AH.tool = function (id) { return toolMap[id] || null; };
  AH.toolHref = function (id, q) { return "#/t/" + encodeURIComponent(id) + (q || ""); };

  AH.likesOf = function (item) { return (item.likes || 0) + (state.likes[item.id] ? 1 : 0); };
  AH.ratingOf = function (item) {
    const mine = state.ratings[item.id];
    const c = item.ratingCount || 10;
    const base = item.rating || 4.5;
    if (!mine) return base;
    return Math.round(((base * c + mine) / (c + 1)) * 100) / 100;
  };
  AH.ratingCountOf = function (item) { return (item.ratingCount || 10) + (state.ratings[item.id] ? 1 : 0); };
  AH.scoreOf = function (item) { return AH.likesOf(item) + AH.ratingOf(item) * 10; };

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
      if (!c) { c = { name: it.author, posts: 0, likes: 0, ratingSum: 0, points: 0, top: null }; m.set(it.author, c); }
      c.posts += 1;
      c.likes += AH.likesOf(it);
      c.ratingSum += AH.ratingOf(it);
      c.points += AH.scoreOf(it);
      if (!c.top || AH.scoreOf(it) > AH.scoreOf(c.top)) c.top = it;
    }
    const arr = Array.from(m.values());
    arr.forEach((c) => { c.avg = c.ratingSum / c.posts; c.points = Math.round(c.points); });
    arr.sort((a, b) => b.points - a.points);
    arr.forEach((c, i) => { c.rank = i + 1; });
    return arr;
  }
  AH.creatorTable = creatorTable;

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
      if (!c) { c = { name: t.creator, posts: 0, likes: 0, points: 0, tools: new Set(), top: null }; m.set(t.creator, c); }
      c.posts += 1;
      c.likes += AH.likesOf(it);
      c.points += AH.scoreOf(it);
      c.tools.add(t.id);
      if (!c.top || AH.scoreOf(it) > AH.scoreOf(c.top)) c.top = it;
    }
    const arr = Array.from(m.values());
    arr.forEach((c) => { c.points = Math.round(c.points); c.toolCount = c.tools.size; });
    arr.sort((a, b) => b.points - a.points);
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

  // countdown to the weekly reset: Monday 08:00 UTC (Sunday 11:59 PM PT)
  AH.nextReset = function () {
    const d = new Date(DEMO_NOW);
    const day = d.getUTCDay(); // 0 Sun ... 6 Sat
    const daysToMon = ((8 - day) % 7) || 7;
    const base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8, 0, 0);
    let next = base + daysToMon * 86400000;
    if (next <= DEMO_NOW) next += 7 * 86400000;
    return next;
  };
  AH.countdown = function () {
    let ms = AH.nextReset() - DEMO_NOW;
    if (ms < 0) ms = 0;
    const d = Math.floor(ms / 86400000);
    const h = Math.floor((ms % 86400000) / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return { d, h, m, text: (d ? d + "d " : "") + h + "h " + m + "m" };
  };

  // ---------- media helpers ----------
  AH.mediaOf = function (item) {
    if (!item || !item.media) return null;
    const m = item.media;
    if (item.kind === "shoot") return null;
    if (item.kind === "video") {
      return {
        kind: "video", src: m.src, poster: m.poster || "", duration: m.dur || 0,
        timeline: m.tl || null, inputs: m.inputs || [], outs: m.outs || null,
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
