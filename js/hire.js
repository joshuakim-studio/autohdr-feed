/* Getting hired: who works where, which boards they lead, and the request form.
   Rank comes from the sample feed. City, status, reply and delivery times are invented for this demo. */
(function () {
  const AH = window.AH, esc = AH.esc, icon = AH.icon;

  AH.CITIES = [
    { id: "austin", label: "Austin" }, { id: "la", label: "Los Angeles" },
    { id: "miami", label: "Miami" }, { id: "nyc", label: "New York" },
  ];
  AH.WORK = [
    { id: "hdr", label: "HDR", pack: "HDR photo set" }, { id: "twilight", label: "Twilight", pack: "Twilight photo set" },
    { id: "video", label: "Video", pack: "Listing video" }, { id: "five-shot", label: "Five Shot", pack: "Five Shot video" },
  ];
  const labelIn = (list, id) => (list.find((x) => x.id === id) || {}).label || "";
  AH.SLOT_FLOOR = 25; // recreates needed before number 1 counts, so one friendly tap cannot win a city
  const FIVE = "clip-five-shot-sunlit-architecture-montage";

  // ---------- what someone shoots ----------
  // A whole shoot counts as the tool it used most.
  function toolIdOf(it) {
    if (it.toolId && it.kind !== "shoot") return it.toolId;
    const n = {};
    (it.assets || []).forEach((a) => { n[a.toolId] = (n[a.toolId] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || it.toolId;
  }
  function isWork(it, work) {
    const id = toolIdOf(it), g = AH.groupOf(id);
    if (!work) return true;
    if (work === "five-shot") return id === FIVE;
    if (!g) return false;
    return work === "video" ? g.mode === "video" : work === "hdr" ? g.id === "hdr" || g.id === "brighten" : g.id === work;
  }
  AH.skillsOf = function (name) {
    const n = new Map();
    AH.feedAll().forEach((it) => {
      const g = it.author === name && AH.groupOf(toolIdOf(it));
      if (!g) return;
      const label = g.mode === "video" ? "Video" : g.id === "brighten" ? "HDR" : g.label;
      n.set(label, (n.get(label) || 0) + 1 + AH.recreatesOf(it));
    });
    return Array.from(n).sort((a, b) => b[1] - a[1]).slice(0, 2).map((e) => e[0]);
  };
  const toolCount = (items, name) => new Set(items.filter((it) => it.author === name).flatMap((it) => (it.assets ? it.assets.map((a) => a.toolId) : [it.toolId])).filter(Boolean)).size;

  // ---------- where they work ----------
  // Only the sample photographers get these. Tool makers in the kit are real names, so nothing is invented for them.
  const names = Array.from(new Set(AH.feedAll().filter((it) => !it.mine).map((it) => it.author))).sort();
  const CITY_KEY = "ah_city";
  AH.setCity = (id) => AH.pref(CITY_KEY, id);
  AH.hireOf = function (name) {
    if (name === "You") {
      const saved = AH.pref(CITY_KEY), id = labelIn(AH.CITIES, saved) ? saved : "austin";
      return { city: id, cityLabel: labelIn(AH.CITIES, id), miles: 40, open: true, reply: 2, turn: "next day" };
    }
    const i = names.indexOf(name);
    if (i < 0) return null;
    const city = AH.CITIES[i % AH.CITIES.length];
    return { city: city.id, cityLabel: city.label, miles: [40, 25, 60, 40, 25][i % 5], open: i % 7 !== 4, reply: [1, 2, 2, 4, 3][i % 5], turn: ["next day", "same day", "in 2 days"][(i * 2) % 3] };
  };

  // ---------- boards ----------
  // A board is a city, a specialty, both or neither, over a time range.
  AH.board = function (o) {
    const items = AH.feedAll().filter((it) => AH.inWindow(it, o.range || "week") && isWork(it, o.work) && (!o.city || (AH.hireOf(it.author) || {}).city === o.city));
    return AH.creatorTable(items).map((c) => Object.assign(c, { tools: toolCount(items, c.name) }));
  };
  AH.boardName = (o) => [labelIn(AH.CITIES, o.city), labelIn(AH.WORK, o.work)].filter(Boolean).join(" ");
  // AH.param leaves out "all", because most filters start there. This one starts at the week, so "all" has to be written.
  AH.boardHref = function (o) {
    const rest = AH.param({ range: o.range === "week" ? "" : o.range, city: o.city, work: o.work });
    return "#/leaders" + (o.range === "all" ? "?range=all" + rest.replace("?", "&") : rest);
  };
  const lead = (table) => (table[0] && table[0].recreates >= AH.SLOT_FLOOR ? table[0] : null);
  AH.holder = (o) => lead(AH.board(o));

  // Every weekly board someone leads: cities and specialties first, then the two combined.
  AH.allSlots = function () {
    const by = {}, cities = AH.CITIES.map((c) => c.id), work = AH.WORK.map((w) => w.id);
    [].concat(cities.map((city) => ({ city })), work.map((w) => ({ work: w })), cities.flatMap((city) => work.map((w) => ({ city, work: w })))).forEach((o) => {
      const h = AH.holder(o);
      if (h) (by[h.name] = by[h.name] || []).push(Object.assign({ label: AH.boardName(o) }, o));
    });
    return by;
  };
  AH.slotsOf = (name) => AH.allSlots()[name] || [];

  // The closest thing the visitor can win this week in their own city.
  AH.nextUnlock = function () {
    const city = AH.hireOf("You").city, home = AH.board({ city }), me = home.find((c) => c.name === "You");
    const base = { city, rank: me ? me.rank : null, size: home.length };
    const posted = AH.feedAll().some((it) => it.author === "You");
    if (!posted || AH.isNewcomer("You")) {
      const top = home.find((c) => c.name === "You" || AH.isNewcomer(c.name));
      if (!top || top.name !== "You") return Object.assign(base, { kind: "newcomer", label: AH.boardName({ city }), need: top ? top.recreates + 1 - (me ? me.recreates : 0) : 0, beats: top ? top.name : "" });
    }
    const goals = [""].concat(AH.WORK.map((w) => w.id)).map((work) => {
      const t = AH.board({ city, work }), h = lead(t), mine = (t.find((c) => c.name === "You") || {}).recreates || 0;
      return { label: AH.boardName({ city, work }), work, won: !!h && h.name === "You", need: (h ? h.recreates + 1 : AH.SLOT_FLOOR) - mine, beats: h ? h.name : "" };
    }).filter((g) => !g.won).sort((a, b) => a.need - b.need);
    return Object.assign(base, goals[0] ? { kind: "first" } : { kind: "all" }, goals[0]);
  };

  // Number 1 of each finished week, newest first
  AH.weeklyWinners = function (count) {
    const out = [], week = 7 * 86400000;
    for (let w = 1; w <= count; w++) {
      const end = AH.DEMO_NOW - w * week;
      const top = AH.creatorTable(AH.feedAll().filter((it) => { const t = new Date(it.publishedAt).getTime(); return t >= end - week && t < end; }))[0];
      if (top) out.push(Object.assign({ ended: new Date(end).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) }, top));
    }
    return out;
  };

  // Tool makers by recreates. AutoHDR's own tools and the kit's unnamed maker stay out of the race.
  AH.makers = (range, work) => AH.toolCreators(range, (it) => isWork(it, work)).filter((c) => !/^(AutoHDR( Lab)?|\?+)$/.test(c.name));
  AH.makerCredits = (c) => Math.round(c.recreates / 10);

  // ---------- pieces shared by the board, Create, Feed and profiles ----------
  AH.statusHTML = (h) => '<span class="avail' + (h.open ? " open" : "") + '">' + icon(h.open ? "check" : "clock", "sm") + (h.open ? "Open for bookings" : "Booked this week") + "</span>";
  AH.speedText = (h) => "Replies in " + h.reply + " h, files " + h.turn;
  AH.areaText = (h) => h.cityLabel + " + " + h.miles + " mi";
  AH.hireBtn = (name, cls, work, text) => '<button class="btn ' + (cls || "") + '" type="button" data-hire="' + esc(name) + '"' + (work ? ' data-work="' + work + '"' : "") + ' aria-label="Request a shoot from ' + esc(name) + '">' + (text || "Request a shoot") + "</button>";
  // Someone's pictures, most recreated first, the given kind of work ahead of the rest
  AH.worksOf = function (name, o) {
    const seen = new Set(), of = (it) => it.author === name || (o.maker && (AH.tool(it.toolId) || {}).creator === name);
    // a visitor's video can arrive without a cover frame, so it borrows the tool's picture
    const pic = (it) => { const t = AH.tool(it.toolId) || {}; return it.kind === "video" && !(it.media || {}).poster ? t.poster || t.after : (AH.mediaThumb(it) || {}).src; };
    const rank = (it) => (isWork(it, o.work) ? 2 : 0) + (AH.inWindow(it, o.range || "week") ? 1 : 0);
    return AH.feedAll().filter(of).sort((a, b) => rank(b) - rank(a) || AH.recreatesOf(b) - AH.recreatesOf(a))
      .map((it) => ({ id: it.id, src: pic(it), title: it.title || (AH.tool(it.toolId) || {}).title || "Work" }))
      .filter((w) => w.src && !seen.has(w.src) && seen.add(w.src));
  };
  const cityWinners = () => AH.CITIES.map((c) => ({ city: c, top: AH.holder({ city: c.id }) })).filter((x) => x.top);

  // Create: the slot clients see first
  AH.featuredHTML = function () {
    const shown = new Set(), make = AH.makers("week")[0];
    return '<section class="home-sec hire-sec"><div class="sec-head"><h2>Featured for hire</h2><span class="lb-tag">Demo</span><a href="#/leaders">See the leaderboard</a></div><div class="hire-grid">' +
      cityWinners().map(({ city, top }) => {
        const works = AH.worksOf(top.name, {}), w = works.find((x) => !shown.has(x.src)) || works[0], h = AH.hireOf(top.name);
        shown.add(w.src);
        return '<article class="hire-card"><a class="hire-pic" href="#/post/' + encodeURIComponent(w.id) + '" aria-label="Open ' + esc(w.title) + " by " + esc(top.name) + '">' + AH.lazyImg(w.src, "") + "</a>" +
          '<h3><a href="#/u/' + encodeURIComponent(top.name) + '">' + AH.avatarHTML(top.name) + esc(top.name) + "</a></h3><p>Number 1 in " + city.label + "</p><p>" + AH.speedText(h) + "</p>" + AH.hireBtn(top.name, "sm") + "</article>";
      }).join("") + "</div>" +
      (make ? '<p class="hire-tool">' + icon("wand", "sm") + "<span>Top tool this week: <b>" + esc(make.topTool.title) + "</b> by " + esc(make.name) + '</span><a class="btn sm" href="' + AH.toolHref(make.topToolId) + '">Open ' + esc(make.topTool.title) + "</a></p>" : "") + "</section>";
  };
  // Feed: the same four people beside the posts
  AH.hireRailHTML = () => '<div class="railcard"><h3>Featured for hire <span class="lb-tag">Demo</span></h3><div class="sub">This week\'s number 1 in each city</div>' +
    cityWinners().map(({ city, top }) => '<div class="rrow"><a class="rwho" href="#/u/' + encodeURIComponent(top.name) + '">' + AH.avatarHTML(top.name) + '<span class="rname">' + esc(top.name) + "<small>" + city.label + "</small></span></a>" + AH.hireBtn(top.name, "sm", "", "Request") + "</div>").join("") + "</div>";

  // ---------- request form ----------
  const day = (ahead) => { const d = new Date(); d.setDate(d.getDate() + ahead); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const nice = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  AH.openHire = function (name, work) {
    const h = AH.hireOf(name);
    if (!h) return;
    const first = h.open ? 1 : 7, skills = AH.skillsOf(name);
    const pick = AH.WORK.find((w) => w.id === work) || AH.WORK.find((w) => skills.includes(w.label)) || AH.WORK[0];
    const field = (id, label, control) => '<div class="field"><label class="flabel" for="hq-' + id + '">' + label + "</label>" + control + '<p class="ferr" id="hq-' + id + '-e" hidden></p></div>';
    const input = (id, attrs) => '<input class="inp" id="hq-' + id + '" name="' + id + '" aria-describedby="hq-' + id + '-e" ' + attrs + ">";
    const d = AH.dialog("Request a shoot", '<div class="hq-who">' + AH.avatarHTML(name) + "<div><b>" + esc(name) + "</b><span>" + AH.areaText(h) + "</span></div>" + AH.statusHTML(h) + "</div>" +
      '<form novalidate class="hq-form">' +
      field("address", "Listing address", input("address", 'autocomplete="street-address" maxlength="120"')) +
      field("pack", "Package", '<select class="select" id="hq-pack" name="pack">' + AH.WORK.map((w) => '<option value="' + w.id + '"' + (w === pick ? " selected" : "") + ">" + w.pack + "</option>").join("") + "</select>") +
      '<div class="hq-two">' + field("from", "Earliest date", input("from", 'type="date" min="' + day(first) + '" max="' + day(365) + '" value="' + day(first + 2) + '"')) +
      field("to", "Latest date", input("to", 'type="date" min="' + day(first) + '" max="' + day(365) + '" value="' + day(first + 6) + '"')) + "</div>" +
      field("email", "Contact email", input("email", 'type="email" autocomplete="email" maxlength="120"')) +
      '<button class="btn white big" type="submit">Send demo request</button><p class="hq-note">This is a demo. Nothing is sent or saved.</p></form>', "hire-dlg");
    const form = d.querySelector("form"), val = (k) => form.elements[k].value.trim();
    const far = (k) => (form.elements[k].validity.rangeOverflow ? "Pick a day within a year." : "");
    const RULES = {
      address: () => (val("address") ? "" : "Add the listing address."),
      from: () => (!val("from") ? "Pick the first day that works." : val("from") < day(first) ? "The earliest open day is " + nice(day(first)) + "." : far("from")),
      to: () => (!val("to") ? "Pick the last day that works." : val("to") < val("from") ? "Pick a day on or after the earliest date." : far("to")),
      email: () => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val("email")) ? "" : "Enter an email like name@brokerage.com."),
    };
    function check(k) {
      const msg = RULES[k](), p = d.querySelector("#hq-" + k + "-e");
      p.textContent = msg; p.hidden = !msg;
      if (msg) form.elements[k].setAttribute("aria-invalid", "true"); else form.elements[k].removeAttribute("aria-invalid");
      return !msg;
    }
    // once a field has shown an error, it clears as soon as it is right
    form.addEventListener("input", () => Object.keys(RULES).forEach((k) => { if (form.elements[k].hasAttribute("aria-invalid")) check(k); }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = Object.keys(RULES).filter((k) => !check(k));
      if (bad.length) { form.elements[bad[0]].focus(); return; }
      const row = (k, v) => "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>";
      form.outerHTML = '<div class="hq-done"><h3 tabindex="-1">What ' + esc(name) + ' would receive</h3><dl class="hq-brief">' +
        row("Listing", val("address")) + row("Package", AH.WORK.find((w) => w.id === val("pack")).pack) + row("Dates", nice(val("from")) + " to " + nice(val("to"))) + row("Reply to", val("email")) + row("Reply due", "Within " + h.reply + (h.reply === 1 ? " hour" : " hours")) +
        '</dl><p class="hq-note">This is a demo, so nothing was sent or saved.</p><button class="btn white big" type="button" data-close>Done</button></div>';
      d.querySelector(".hq-done h3").focus();
    });
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-hire]"); if (b) AH.openHire(b.dataset.hire, b.dataset.work); });
})();
