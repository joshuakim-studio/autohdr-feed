/* Leaderboard: who number 1 is on each board, what that spot brings, and the closest one you can win. */
(function () {
  const AH = window.AH, esc = AH.esc, icon = AH.icon;
  const V = (AH.views = AH.views || {});
  const num = (n) => n.toLocaleString("en-US"), many = (n, w) => num(n) + " " + w + (n === 1 ? "" : "s");
  const userHref = (name) => "#/u/" + encodeURIComponent(name);
  const RANGES = [["week", "This week"], ["month", "This month"], ["all", "All time"]];
  const PAGE = 8;
  let keepFocus = ""; // the filter someone just used, so the keyboard stays there after the page redraws

  V.leaders = function (root) {
    const q = AH.query(), known = (list, id) => (list.some((x) => x.id === id) ? id : "");
    const at = { range: RANGES.some((r) => r[0] === q.range) ? q.range : "week", city: known(AH.CITIES, q.city), work: known(AH.WORK, q.work) };
    const href = (o) => AH.boardHref(Object.assign({}, at, o)), place = AH.boardName(at);
    const SCOPES = {
      range: { title: "Time range", options: RANGES },
      city: { title: "City", options: [["", "All cities"]].concat(AH.CITIES.map((c) => [c.id, c.label])) },
      work: { title: "Specialty", options: [["", "All work"]].concat(AH.WORK.map((w) => [w.id, w.label])) },
    };
    const seg = (key) => '<nav class="seg" data-scope="' + key + '" aria-label="' + SCOPES[key].title + '">' + SCOPES[key].options.map(([id, label]) =>
      '<a href="' + href({ [key]: id }) + '"' + (at[key] === id ? ' class="active" aria-current="true"' : "") + ">" + label + "</a>").join("") + "</nav>";
    const now = (key) => SCOPES[key].options.find((o) => o[0] === at[key])[1];
    const picker = (key) => '<button class="fbtn" type="button" data-pick="' + key + '" aria-label="' + SCOPES[key].title + ": " + now(key) + '"><span>' + now(key) + "</span>" + icon("chevronDown", "sm") + "</button>";

    root.innerHTML = '<div class="comm-head">' + AH.switchHTML("leaders", "Leaderboard") + seg("range") + '<p class="comm-cd">Boards close in <b>' + AH.cdHTML("week") + "</b></p></div>" +
      '<header class="lb-head"><h2>Number 1 gets featured for hire</h2><span class="lb-tag">Concept</span><p>Every city and specialty has its own number 1. Each board opens again on Monday.</p></header>' +
      AH.pickCtaHTML() +
      '<div class="lb-scope">' + seg("city") + seg("work") + "</div>" +
      '<div class="lb-scope-m">' + ["range", "city", "work"].map(picker).join("") + "</div>" +
      '<div id="lb"></div>';
    root.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
      const key = b.dataset.pick;
      AH.openSheet({ title: SCOPES[key].title, options: SCOPES[key].options.map(([value, label]) => ({ value, label, active: value === at[key] })), onPick: (o) => go(key, href({ [key]: o.value })) });
    }));
    const go = (key, to) => { if (to !== location.hash) { keepFocus = key; location.hash = to; } };
    root.querySelectorAll("[data-scope] a").forEach((a) => a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // new tab
      e.preventDefault(); go(a.closest("[data-scope]").dataset.scope, a.getAttribute("href"));
    }));
    if (keepFocus) {
      const use = Array.from(root.querySelectorAll('[data-scope="' + keepFocus + '"] .active, [data-pick="' + keepFocus + '"]')).find((el) => el.offsetWidth);
      keepFocus = "";
      if (use) use.focus({ preventScroll: true });
    }

    const body = root.querySelector("#lb");
    let all = false;
    function draw() {
      const table = AH.board(at), first = AH.holder(at), slots = AH.allSlots();
      const shown = new Set(); // no picture twice in the top area
      const pics = (name, count, o) => {
        const w = AH.worksOf(name, Object.assign({}, at, o)), fresh = w.filter((x) => !shown.has(x.src));
        const out = fresh.concat(w.filter((x) => shown.has(x.src))).slice(0, count);
        out.forEach((x) => shown.add(x.src));
        return out;
      };
      const pic = (w, name, cls) => '<a class="' + (cls || "") + '" href="#/post/' + encodeURIComponent(w.id) + '" aria-label="Open ' + esc(w.title) + " by " + esc(name) + '"><img src="' + esc(w.src) + '" alt="" loading="lazy" decoding="async"></a>';
      const who = (name) => '<a class="lb-who" href="' + userHref(name) + '">' + AH.avatarHTML(name) + "<b>" + esc(name) + "</b></a>";
      const area = (name) => { const s = AH.skillsOf(name).join(", "); return AH.areaText(AH.hireOf(name)) + (s ? " · " + s : ""); };
      const post = (cls) => '<a class="btn ' + cls + '" href="#/publish">Publish your work</a>';

      // ---------- number 1 ----------
      const where = "Number 1" + (place ? " in " + place : " overall");
      const won = first ? slots[first.name] : null;
      // Create and Feed show the four city winners. The others come first once a client picks their specialty.
      const perk = !won ? "" : at.range !== "week" ? "Holds " + won[0].label + " this week."
        : won.some((s) => s.city && !s.work) ? "First in line for clients on Create and Feed this week." : "First in line when clients pick " + (place || won[0].label) + ".";
      function oneHTML() {
        if (!first) return '<article class="lb-one lb-open"><div class="lb-one-in"><div class="lb-place"><b class="lb-n">1</b><div><p>' + where + "</p><h3>" + (at.range === "week" ? "This spot is open" : "No number 1 yet") + "</h3></div></div>" +
          "<p>" + (at.range === "week" ? "First to " + AH.SLOT_FLOOR + " recreates gets featured for hire" + (place ? " in " + place : "") + "." : "Nobody has reached " + AH.SLOT_FLOOR + " recreates here" + (at.range === "month" ? " this month." : ".")) + '</p><div class="lb-act">' + post("white") + "</div></div></article>";
        const w = pics(first.name, 3), h = AH.hireOf(first.name), me = first.name === "You";
        return '<article class="lb-one" data-name="' + esc(first.name) + '">' + pic(w[0], first.name, "lb-bg") +
          '<div class="lb-one-in"><div class="lb-place"><b class="lb-n">1</b><div><p>' + where + "</p><h3>" + who(first.name) + "</h3></div></div>" +
          '<div class="lb-facts">' + (won ? '<span class="lb-badge">' + icon("crown", "sm") + "Featured for hire</span>" : "") + AH.statusHTML(h) + "<span>" + AH.speedText(h) + "</span></div>" +
          "<p>" + area(first.name) + "</p>" + (perk ? "<p>" + perk + "</p>" : "") +
          '<div class="lb-act">' + (me ? "" : AH.hireBtn(first.name, "white", at.work)) + '<a class="btn" href="' + userHref(first.name) + '">View profile</a></div></div>' +
          '<div class="lb-side"><p class="lb-count"><b>' + num(first.recreates) + "</b> recreates</p>" + (w.length > 1 ? '<div class="lb-samples">' + w.slice(1).map((x) => pic(x, first.name)).join("") + "</div>" : "") + "</div></article>";
      }

      // ---------- the two other spots ----------
      const rookie = table.find((c) => AH.isNewcomer(c.name)), make = AH.makers(at.range, at.work)[0], onCreate = AH.makers("week")[0];
      function spotHTML(id, title, perkText, c, inner) {
        const w = c ? pics(c.name, 1, { maker: id === "tool" })[0] : null;
        return '<article class="lb-spot' + (w ? "" : " lb-empty") + '" data-spot="' + id + '"><div class="lb-spot-t"><h3>' + title + "</h3><p>" + perkText + "</p>" + inner + "</div>" + (w ? pic(w, c.name, "lb-spot-pic") : "") + "</article>";
      }
      const rookieHTML = spotHTML("newcomer", "Newcomer slot", "Next to number 1, for anyone with up to 3 posts.", rookie, rookie
        ? '<div class="lb-spot-who">' + who(rookie.name) + "<span>" + many(rookie.recreates, "recreate") + "</span></div>" + (rookie.name === "You" ? '<p>' + area("You") + "</p>" : AH.statusHTML(AH.hireOf(rookie.name)) + AH.hireBtn(rookie.name, "sm", at.work))
        : "<p><b>This spot is open.</b> The first post from someone new takes it.</p>");
      const makerHTML = spotHTML("tool", "Top tool", make && onCreate && make.topToolId === onCreate.topToolId ? "Featured on Create, plus creator credits." : "Earns creator credits.", make, make
        ? '<div class="lb-spot-who"><a class="lb-who" href="' + userHref(make.name) + '">' + AH.avatarHTML(make.name) + "<b>" + esc(make.name) + "</b></a><span>" + many(make.recreates, "recreate") + "</span></div><p>" + AH.makerCredits(make) + ' demo credits earned</p><a class="btn sm" href="' + AH.toolHref(make.topToolId) + '">Open ' + esc(make.topTool.title) + "</a>"
        : "<p><b>This spot is open.</b> No one has posted with a maker's tool here yet.</p>");

      // ---------- you ----------
      const up = AH.nextUnlock(), streak = AH.streak();
      const goal = up.kind === "newcomer" ? ["Newcomer slot in " + up.label, up.need ? many(up.need, "recreate") + " takes it from " + up.beats + "." : "Your first post takes it."]
        : up.kind === "first" ? ["Featured for hire in " + up.label, many(up.need, "recreate") + (up.beats ? " to pass " + up.beats + "." : " to win an open spot.")]
        : ["Every spot in " + up.label, "You hold them all this week."];
      const youHTML = '<section class="lb-you" aria-label="Your rank and next unlock">' + AH.avatarHTML("You") +
        '<div><label>Your rank in <select class="select" id="lbCity">' + AH.CITIES.map((c) => '<option value="' + c.id + '"' + (c.id === up.city ? " selected" : "") + ">" + c.label + "</option>").join("") + "</select></label><b>" + (up.rank ? "Number " + up.rank + " of " + up.size : "Not ranked yet") + "</b></div>" +
        '<div class="lb-goal"><span>Next unlock</span><b>' + esc(goal[0]) + "</b><span>" + esc(goal[1]) + "</span></div>" +
        (streak ? '<span class="lb-tag">' + streak + " day streak</span>" : "") + '<span class="lb-tag">Demo</span>' + (first ? post("") : "") + "</section>";

      // ---------- every board ----------
      const card = (o, name) => {
        const h = AH.holder(o), now = o.city === at.city && o.work === at.work;
        return '<a class="lb-board" href="' + AH.boardHref(o) + '"' + (now ? ' aria-current="true"' : "") + "><b>" + name + "</b>" +
          (h ? '<span class="lb-lead">' + AH.avatarHTML(h.name) + "<span>" + esc(h.name) + "</span></span><small>" + num(h.recreates) + " to beat</small>" : '<span class="lb-lead">Open</span><small>' + AH.SLOT_FLOOR + " takes it</small>") + "</a>";
      };
      const boardsHTML = '<section class="lb-sec"><h2>Pick a board you can win</h2><div class="lb-grid">' +
        AH.CITIES.map((c) => card({ range: at.range, city: c.id, work: at.work }, AH.boardName({ city: c.id, work: at.work }))).join("") +
        // with a city and a specialty chosen, that pair is already in the first row, so the whole city takes its place
        AH.WORK.map((w) => (at.city && w.id === at.work ? "" : w.id)).map((w) => card({ range: at.range, city: at.city, work: w }, AH.boardName({ city: at.city, work: w }))).join("") + "</div></section>";

      // ---------- everyone else ----------
      const rest = first ? table.slice(1) : table;
      const rowHTML = (c) => {
        const h = AH.hireOf(c.name), me = c.name === "You", s = slots[c.name];
        const tag = s ? '<span class="lb-badge">Number 1 in ' + s[0].label + "</span>" : AH.isNewcomer(c.name) ? '<span class="lb-tag">Newcomer</span>' : "";
        return '<li class="lb-row' + (me ? " me" : "") + '" data-name="' + esc(c.name) + '"><span class="lb-rk">' + c.rank + '</span><div class="lb-id"><div>' + who(c.name) + tag + "</div><p>" + area(c.name) + "</p></div>" +
          '<div class="lb-samples">' + AH.worksOf(c.name, at).slice(0, 3).map((w) => pic(w, c.name)).join("") + "</div>" +
          '<p class="lb-rec"><b>' + num(c.recreates) + "</b> recreates</p><p class=\"lb-proof\"><span>" + many(c.posts, "post") + "</span><span>" + many(c.tools, "tool") + "</span></p>" +
          '<div class="lb-when">' + AH.statusHTML(h) + "<span>" + AH.speedText(h) + "</span></div>" +
          (me ? '<a class="btn sm" href="' + userHref("You") + '">View profile</a>' : AH.hireBtn(c.name, "sm", at.work)) + "</li>";
      };
      const title = (at.work ? AH.boardName({ work: at.work }) + " photographers" : "Photographers") + (at.city ? " in " + AH.boardName({ city: at.city }) : "");
      const listHTML = rest.length ? '<section class="lb-sec lb-list"><h2>' + title + '</h2><ol class="lb-rows">' + rest.slice(0, all ? rest.length : PAGE).map(rowHTML).join("") + "</ol>" +
        (!all && rest.length > PAGE ? '<button class="btn" type="button" data-more>Show all ' + table.length + " photographers</button>" : "") + "</section>" : "";

      // ---------- makers and Hall of Fame ----------
      const makers = AH.makers(at.range, at.work).slice(0, 5), past = AH.weeklyWinners(4);
      const moreHTML = '<div class="lb-more"><section class="lb-makers"><h2>Tool makers</h2><p>Concept: 1 creator credit for every 10 recreates made with a tool, in any city.</p>' +
        (makers.length ? "<ol>" + makers.map((c) => '<li><a class="lb-who" href="' + userHref(c.name) + '">' + AH.avatarHTML(c.name) + "<b>" + esc(c.name) + '</b></a><a class="lb-tool" href="' + AH.toolHref(c.topToolId) + '">' + esc(c.topTool.title) + "</a><span>" + many(AH.makerCredits(c), "credit") + "</span></li>").join("") + "</ol>" : "<p>No tool results on this board yet.</p>") + "</section>" +
        '<section class="lb-hof"><h2>Hall of Fame</h2><p>When a week ends, its overall number 1 moves here.</p><ol>' +
        past.map((c) => '<li><a class="lb-who" href="' + userHref(c.name) + '"><img src="' + esc(AH.mediaThumb(c.top).src) + '" alt="" loading="lazy"><b>' + esc(c.name) + "</b></a><span>Week to " + c.ended + "</span><span>" + num(c.recreates) + " recreates</span></li>").join("") + "</ol></section></div>";

      body.innerHTML = '<div class="lb-top">' + oneHTML() + rookieHTML + makerHTML + "</div>" + youHTML + boardsHTML + listHTML + moreHTML +
        '<p class="lb-fine">AutoHDR does not offer these spots, bookings or creator credits today: they are a proposal. Cities, status and reply times are invented, recreates are estimated from sample likes and ratings, and a sample week is the last 7 days of the sample feed.</p>';
      body.querySelector("#lbCity").addEventListener("change", (e) => { AH.setCity(e.target.value); draw(); body.querySelector("#lbCity").focus(); });
      const more = body.querySelector("[data-more]");
      if (more) more.addEventListener("click", () => { all = true; draw(); const next = body.querySelectorAll(".lb-row")[PAGE]; if (next) next.querySelector("a").focus({ preventScroll: true }); });
    }
    draw();
  };
})();
