/* Daily pick: "Which one would you book?" Five pairs of listing photos from the sample kit.
   Votes and splits are simulated demo data; picks stay in this browser, keyed by today's date. */
(function () {
  const AH = window.AH, esc = AH.esc, icon = AH.icon;
  const V = (AH.views = AH.views || {});
  const KEY = "ah_daily_pick_v1";
  const TOTAL = 5;

  // Each pair sets two styles against each other. splitA is the simulated share who picked A.
  const PAIRS = [
    { splitA: 64, a: { src: "media/m06-125.jpg", author: "Ada Stone", style: "HDR", title: "Bay Window House" }, b: { src: "media/p11-001.jpg", author: "Ava Brooks", style: "Twilight", title: "Blue Door House" } },
    { splitA: 43, a: { src: "media/m04-142.jpg", author: "Zoe Lane", style: "Bright & airy", title: "The Pool Pavilion" }, b: { src: "media/p01-007.jpg", author: "Ari Wells", style: "Golden hour", title: "The Dune House" } },
    { splitA: 58, a: { src: "media/p14-027.jpg", author: "Rio Woods", style: "Golden hour", title: "Cottage on the Green" }, b: { src: "media/p07-000.jpg", author: "Emery Reed", style: "Twilight", title: "The Lookout" } },
    { splitA: 37, a: { src: "media/m02-015.jpg", author: "Mia Chen", style: "HDR", title: "Summer Lawn" }, b: { src: "media/m19-038.jpg", author: "Tess Hill", style: "Bright & airy", title: "The Orchard" } },
    { splitA: 67, a: { src: "media/m13-043.jpg", author: "Elena James", style: "HDR", title: "The Reading Room" }, b: { src: "media/p05-107.jpg", author: "Sam Park", style: "Golden hour", title: "Garden House" } },
  ];

  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const fresh = () => ({ date: today(), idx: 0, answers: [null, null, null, null, null] });
  function load() {
    let o = null;
    try { o = JSON.parse(AH.pref(KEY) || "null"); } catch (e) {}
    if (!o || o.date !== today() || !Array.isArray(o.answers) || o.answers.length !== TOTAL) o = fresh();
    if (typeof o.idx !== "number" || o.idx < 0 || o.idx > TOTAL) o.idx = 0;
    return o;
  }
  const save = (o) => AH.pref(KEY, JSON.stringify(o));
  const complete = (o) => o.answers.every((x) => x === 0 || x === 1);
  AH.pickDone = () => complete(load());
  const picked = (o) => o.answers.map((side, i) => (side === 0 || side === 1 ? PAIRS[i][side === 0 ? "a" : "b"] : null)).filter(Boolean);

  function ctaHTML() {
    const done = AH.pickDone();
    return '<a class="dp-cta" href="#/pick">' +
      '<span class="dp-thumbs" aria-hidden="true"><img src="' + PAIRS[0].a.src + '" alt=""><img src="' + PAIRS[0].b.src + '" alt=""></span>' +
      '<span class="dp-txt"><b>Daily pick: Which one would you book?</b><small>' + (done ? "You finished today's 5 pairs. See your result." : "5 pairs of listing photos. Pick the one you would hire.") + ' <span class="lb-tag">Demo data</span></small></span>' +
      '<span class="dp-go">' + (done ? "Result" : "Play") + icon("arrowRight", "sm") + "</span></a>";
  }
  AH.pickCtaHTML = ctaHTML;

  function pickedLine(item) {
    const h = AH.hireOf(item.author);
    return '<span class="pk-person">' + AH.avatarHTML(item.author) + "<span><b>" + esc(item.author) + "</b><small>" + esc(item.style) + " · " + esc(item.title) + (h && h.cityLabel ? " · " + esc(h.cityLabel) : "") + "</small></span></span>";
  }

  V.pick = function (root) {
    let st = load();
    let keyBound = false;

    root.innerHTML = '<div class="pkv">' +
      '<div class="comm-head">' + AH.switchHTML("feed", "Which one would you book?") + '<span class="lb-tag">Demo data</span></div>' +
      '<header class="pk-head"><h1>Which one would you book?</h1>' +
      '<p>Five pairs of listing photos. Tap the one a client would book, or press the left and right arrow keys.</p></header>' +
      '<div id="pk"></div>' +
      '<p class="pk-fine">Demo data: photos come from the sample kit, and the community split shown after each pick is simulated. Picks stay in this browser for today.</p>' +
      '<p class="pk-reset-row"><button class="linkish" type="button" data-pk-reset>Reset demo</button></p></div>';
    const box = root.querySelector("#pk");

    function progressHTML() {
      return '<ol class="pk-progress" aria-label="Progress">' + PAIRS.map((_, i) => {
        const a = st.answers[i];
        const cls = a === 0 || a === 1 ? "done" : i === Math.min(st.idx, TOTAL - 1) && st.idx < TOTAL ? "now" : "";
        return '<li class="' + cls + '"><span>' + (i + 1) + "</span></li>";
      }).join("") + "</ol>";
    }

    function draw() {
      if (complete(st) && st.idx >= TOTAL) return drawSummary();
      const i = Math.min(st.idx, TOTAL - 1), pair = PAIRS[i], ans = st.answers[i];
      const revealed = ans === 0 || ans === 1;
      const side = revealed ? (ans === 0 ? "a" : "b") : null;
      const card = (k, item, letter) => '<button class="pk-card' + (revealed ? (ans === k ? " chosen" : " other") : "") + '" type="button" data-pk="' + k + '"' + (revealed ? " disabled" : "") +
        ' aria-label="Pick ' + letter + (revealed ? ", " + esc(item.title) + " by " + esc(item.author) : "") + '"><img src="' + esc(item.src) + '" alt="' + (revealed ? esc(item.title + " by " + item.author) : "Photo " + letter) + '" loading="eager" decoding="async">' +
        '<span class="pk-letter">' + letter + "</span>" +
        (revealed && ans === k ? '<span class="pk-check">' + icon("check", "sm") + "Your pick</span>" : "") +
        (revealed && ans !== k ? '<span class="pk-other-tag">' + esc(item.author) + " · " + esc(item.style) + "</span>" : "") + "</button>";

      let revealHTML = "";
      if (revealed) {
        const pct = ans === 0 ? pair.splitA : 100 - pair.splitA, other = 100 - pct, mine = pair[side], theirs = ans === 0 ? pair.b : pair.a;
        const last = i === TOTAL - 1;
        revealHTML = '<div class="pk-reveal" role="status" aria-live="polite">' +
          '<p class="pk-pct"><b>' + pct + '%</b><span>picked this photo</span></p>' +
          '<div class="pk-split" aria-hidden="true"><i style="width:' + pair.splitA + '%"></i></div>' +
          '<div class="pk-split-lbls" aria-hidden="true"><span>A ' + pair.splitA + '%</span><span>' + (100 - pair.splitA) + "% B</span></div>" +
          pickedLine(mine) +
          '<p class="pk-them">The other one: ' + esc(theirs.author) + ", " + esc(theirs.style) + "</p>" +
          '<div class="pk-act"><button class="btn white big" type="button" data-pk-next>' + (last ? "See my result" : "Next pair") + icon("arrowRight", "sm") + "</button></div></div>";
      }

      box.innerHTML = progressHTML() +
        '<section class="pk-pair" aria-label="Pair ' + (i + 1) + " of " + TOTAL + '">' +
        '<div class="pk-top"><span class="pk-count">' + (i + 1) + " of " + TOTAL + '</span><span class="pk-hint">' + (revealed ? "Simulated community split" : "Which one would you book?") + "</span></div>" +
        '<div class="pk-grid">' + card(0, pair.a, "A") + '<span class="pk-vs" aria-hidden="true">or</span>' + card(1, pair.b, "B") + "</div>" +
        revealHTML + "</section>";

      box.querySelectorAll("[data-pk]").forEach((b) => b.addEventListener("click", () => choose(Number(b.dataset.pk))));
      const next = box.querySelector("[data-pk-next]");
      if (next) { next.addEventListener("click", advance); next.focus({ preventScroll: true }); }
      bindKeys();
    }

    function choose(side) {
      if (st.idx >= TOTAL) return;
      const i = Math.min(st.idx, TOTAL - 1);
      if (st.answers[i] === 0 || st.answers[i] === 1) return;
      st.answers[i] = side === 0 ? 0 : 1;
      save(st);
      draw();
    }
    function advance() {
      const at = Math.min(st.idx, TOTAL - 1), ans = st.answers[at];
      if (!(ans === 0 || ans === 1)) return;
      st.idx = Math.min(at + 1, TOTAL);
      save(st);
      draw();
      const top = box.querySelector("h2, .pk-card");
      if (top) top.focus && top.focus({ preventScroll: true });
    }
    function drawSummary() {
      const items = picked(st), n = items.length;
      const tally = (key) => { const m = new Map(); items.forEach((x) => m.set(x[key], (m.get(x[key]) || 0) + 1)); return Array.from(m.entries()).sort((a, b) => b[1] - a[1]); };
      const styles = tally("style"), authors = tally("author");
      const topStyle = styles[0], topAuthor = authors[0];
      const styleLine = styles.length === 1 ? "Every one of your " + n + " picks was " + topStyle[0] + "."
        : topStyle[1] === styles[1][1] ? "Your picks split evenly between " + topStyle[0] + " and " + styles[1][0] + "."
        : "You would book " + topStyle[0] + " most: " + topStyle[1] + " of " + n + " picks.";
      const star = items.find((x) => x.author === topAuthor[0]);
      const authorLine = topAuthor[1] > 1 ? "Your top photographer: <b>" + esc(topAuthor[0]) + "</b> (" + esc(star.style) + "), picked " + topAuthor[1] + " of " + n + " times."
        : "No single photographer stood out: your picks spanned " + styles.length + " styles.";
      box.innerHTML = progressHTML() +
        '<section class="pk-summary" aria-label="Your daily pick result">' +
        '<p class="pk-kicker">' + icon("check", "sm") + "You finished today's 5 pairs</p>" +
        '<h2 class="pk-sum-title" tabindex="-1">' + esc(styleLine) + "</h2>" +
        '<p class="pk-sum-sub">' + authorLine + "</p>" +
        '<div class="pk-sum-styles">' + styles.map(([name, c]) => '<span class="chip">' + esc(name) + " " + c + "/" + n + "</span>").join("") + "</div>" +
        '<ol class="pk-picks">' + PAIRS.map((p, i) => { const it = st.answers[i] === 0 ? p.a : p.b; return '<li><img src="' + esc(it.src) + '" alt="' + esc(it.title + " by " + it.author) + '"><span><b>' + esc(it.author) + "</b><small>" + esc(it.style) + "</small></span></li>"; }).join("") + "</ol>" +
        '<p class="pk-fine-in">Demo data: votes are simulated, and this is not a booking.</p>' +
        '<div class="pk-act">' + AH.hireBtn(topAuthor[0], "white big", "", "Request a shoot (demo)") +
        '<a class="btn big" href="#/leaders">See the leaderboard</a>' +
        '<button class="btn big" type="button" data-pk-again>Play again</button></div>' +
        "</section>";
      const again = box.querySelector("[data-pk-again]");
      if (again) again.addEventListener("click", () => { st = fresh(); save(st); draw(); });
      const title = box.querySelector(".pk-sum-title");
      if (title) title.focus({ preventScroll: true });
      bindKeys();
    }

    function onKey(e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (document.querySelector("dialog[open]")) return;
      const t = e.target;
      if (t && t.closest && t.closest("input, textarea, select")) return;
      if (st.idx >= TOTAL) return;
      const i = Math.min(st.idx, TOTAL - 1), ans = st.answers[i], revealed = ans === 0 || ans === 1;
      if (e.key === "ArrowLeft") { e.preventDefault(); if (!revealed) choose(0); }
      else if (e.key === "ArrowRight") { e.preventDefault(); if (!revealed) choose(1); else advance(); }
    }
    function bindKeys() {
      if (keyBound) return;
      keyBound = true;
      document.addEventListener("keydown", onKey);
      window.addEventListener("hashchange", unbind, { once: true });
    }
    function unbind() { document.removeEventListener("keydown", onKey); keyBound = false; }

    root.querySelector("[data-pk-reset]").addEventListener("click", () => {
      AH.pref(KEY, null);
      st = fresh();
      save(st);
      draw();
      AH.toast("Demo pick reset for today", "check");
    });
    window.addEventListener("hashchange", unbind, { once: true });
    draw();
  };
})();
