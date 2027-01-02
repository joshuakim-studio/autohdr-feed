/* Router, shell chrome and boot. */
(function () {
  const AH = window.AH;
  const V = AH.views;
  const root = document.getElementById("main");
  const modalRoot = document.getElementById("modal-root");

  let currentViewHash = null;
  let bgHash = null;
  let bgScroll = 0;
  let heldHash = null; // an address the page behind a post asked for, used once the post closes
  let isInitial = true;
  AH.directPost = false;

  const FOOTER =
    '<footer class="foot"><span class="foot-credit"><span>AutoHDR UI/UX bounty prototype. Demo data from the official starter kit. Files stay in your browser.</span>' +
    '<span class="fcredit"><a class="fcredit-name" href="#/notes">Chanwoo (Joshua) Kim</a>' +
    '<span class="fcredit-links"><a href="https://joshuakim.studio" target="_blank" rel="noopener noreferrer" aria-label="joshuakim.studio (opens in a new tab)">joshuakim.studio</a>' +
    '<span class="fcredit-sep" aria-hidden="true">·</span>' +
    '<a href="https://www.linkedin.com/in/joshuakim-uiux" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)">LinkedIn</a></span></span></span>' +
    '<span class="flinks"><a href="#/">Create</a><a href="#/feed">Feed</a><a href="#/library">My Library</a><a href="#/leaders">Leaderboard</a><a href="#/notes">Design Notes</a><button type="button" data-open-pricing>Pricing</button><button type="button" data-open-settings>Settings</button></span></footer>';

  const plain = (s) => { try { return decodeURIComponent(s || ""); } catch (e) { return ""; } };

  function setActiveNav(name) {
    document.querySelectorAll("[data-nav]").forEach((a) => {
      a.classList.toggle("active", a.dataset.nav === name);
      if (a.dataset.nav === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function updateHeader() {
    const b = document.getElementById("hdrBack");
    const inSub = document.body.classList.contains("is-tool") || currentViewHash && /^#\/(post|publish|u|t)\b/.test(currentViewHash);
    if (b) { b.hidden = !inSub; b.classList.toggle("visible", !!inSub); }
    if (AH.lib && AH.credits) drawAcct();
  }

  function renderMain(hash) {
    const raw = hash.slice(1);
    const qi = raw.indexOf("?");
    const pathPart = qi >= 0 ? raw.slice(0, qi) : raw;
    const seg = pathPart.split("/").filter(Boolean);
    const path = seg[0] || "";
    // The root URL (#/) is the real AutoHDR product: the Create home workspace. #/create is an alias.
    document.body.classList.toggle("is-tool", path === "t");
    document.body.classList.toggle("is-home", !["t", "feed", "leaders", "notes", "publish", "u", "library", "pick"].includes(path));
    document.body.classList.remove("is-post");
    AH.postOrder = null;
    let title = "AutoHDR · Create";
    if (path === "t" && seg[1]) {
      const t = AH.tool(plain(seg[1]));
      title = (t ? t.title : "Tool") + " · AutoHDR";
      V.tool(root, { id: plain(seg[1]) });
      setActiveNav("create");
    } else if (path === "library") {
      title = "My Library · AutoHDR";
      V.library(root);
      setActiveNav("library");
    } else if (path === "feed") {
      title = "Live Feed · AutoHDR";
      V.feed(root);
      setActiveNav("feed");
    } else if (path === "leaders") {
      title = "Leaderboard · AutoHDR";
      V.leaders(root);
      setActiveNav("feed");
    } else if (path === "notes") {
      title = "Design Notes · AutoHDR";
      V.notes(root);
      setActiveNav("notes");
    } else if (path === "pick") {
      title = "Which one would you book? · AutoHDR";
      V.pick(root);
      setActiveNav("feed");
    } else if (path === "publish") {
      title = "Publish · AutoHDR";
      V.publish(root);
      setActiveNav("feed");
    } else if (path === "u" && seg[1]) {
      title = (plain(seg[1]) || "Creator") + " · AutoHDR";
      V.creator(root, { name: plain(seg[1]) });
      setActiveNav("feed");
    } else {
      // #/, #/create, a filtered root link (#/?kind=...) and unknown routes all render Create.
      V.home(root);
      setActiveNav("create");
    }
    if (!root.querySelector(".foot")) root.insertAdjacentHTML("beforeend", FOOTER);
    AH.hydrateIcons(root);
    AH.hydrateLazy(root);
    currentViewHash = hash;
    document.title = title;
    updateHeader();
  }

  // The page behind a post is not re-rendered on close, so carry likes, saves and stars over to its cards.
  function syncCards() {
    root.querySelectorAll("[data-like]").forEach((b) => { b.classList.toggle("on", !!AH.state.likes[b.dataset.like]); b.querySelector(".n").textContent = AH.fmtNum(AH.likesOf(AH.feedItem(b.dataset.like))); });
    root.querySelectorAll("[data-save]").forEach((b) => b.classList.toggle("on", !!AH.state.saves[b.dataset.save]));
    root.querySelectorAll("[data-rated]").forEach((el) => { const it = AH.feedItem(el.dataset.rated), n = AH.ratingCountOf(it); if (n) el.innerHTML = AH.ratingOf(it).toFixed(1) + " <em>(" + n + ")</em>"; });
  }

  // Depth is stored on each history entry, so Back never leaves the site for someone who landed from an ad.
  let depth = 0;
  function trackDepth() {
    const s = history.state;
    if (s && s.depth != null) depth = s.depth;
    else history.replaceState({ depth: ++depth }, "");
  }
  function onRoute() {
    const h = location.hash || "#/";
    const seg = h.slice(1).split("?")[0].split("/").filter(Boolean);
    const isPost = seg[0] === "post";
    if (isPost) {
      if (isInitial) AH.directPost = true;
      if (!bgHash) {
        if (currentViewHash && !currentViewHash.startsWith("#/post")) {
          bgHash = currentViewHash;
          bgScroll = window.scrollY;
        } else {
          renderMain("#/feed");
          bgHash = "#/feed";
          bgScroll = 0;
        }
      }
      document.body.classList.add("is-post");
      V.postOverlay(plain(seg[1]));
      document.title = "Post · AutoHDR";
      isInitial = false;
      return;
    }
    AH.directPost = false;
    if (bgHash) {
      const returnedToBg = h === bgHash;
      const prevScroll = bgScroll, next = heldHash;
      bgHash = heldHash = null;
      modalRoot.innerHTML = "";
      document.body.classList.remove("noscroll", "is-post");
      if (returnedToBg) {
        currentViewHash = h;
        if (next) AH.setHash(next);
        syncCards();
        updateHeader();
        window.scrollTo({ top: prevScroll, behavior: "instant" });
        isInitial = false;
        return;
      }
    }
    renderMain(h);
    window.scrollTo({ top: 0, behavior: "instant" });
    isInitial = false;
  }

  // Change page without a new history entry: switching tools should not pile up behind Back.
  AH.setHash = function (hash) {
    if (bgHash) { heldHash = hash; return; }
    history.replaceState(history.state, "", hash);
    currentViewHash = hash;
  };
  AH.go = function (hash) {
    AH.setHash(hash);
    renderMain(hash);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // A plain jump to #main would read as a route, so move the focus by hand.
  document.querySelector(".skip").addEventListener("click", (e) => { e.preventDefault(); root.focus(); });

  // header back button
  const backBtn = document.getElementById("hdrBack");
  if (backBtn) {
    backBtn.innerHTML = AH.icon("arrowLeft");
    backBtn.addEventListener("click", () => {
      if (depth > 0) history.back();
      else location.hash = "#/";
    });
  }

  // A tapped picture grows into the page it opens. Browsers without view transitions just change page.
  let tapped = null;
  document.addEventListener("click", (e) => {
    const card = e.target.closest(".tcard-media, [data-open]");
    tapped = card && card.querySelector(".fimg, .spot-bg, img");
    setTimeout(() => { tapped = null; }, 300);
  }, true);
  function go() {
    const from = tapped;
    tapped = null;
    if (!from || !from.isConnected || !document.startViewTransition || document.hidden || AH.still()) return onRoute();
    const html = document.documentElement;
    let to = null;
    from.style.viewTransitionName = "shot";
    const vt = document.startViewTransition(async () => {
      from.style.viewTransitionName = "";
      html.classList.add("morphing");
      onRoute();
      to = document.querySelector("#modal-root .cmp, #modal-root .cmp-solo, #modal-root .player, #stage .cmp, #stage .cmp-solo, #stage .player");
      if (!to) return;
      to.style.viewTransitionName = "shot";
      const img = to.querySelector(".cmp-after, .cmp-img");
      if (img) await Promise.race([img.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 250))]);
    });
    vt.ready.catch(() => {});
    vt.updateCallbackDone.catch(() => {});
    vt.finished.catch(() => {}).then(() => { html.classList.remove("morphing"); if (to) to.style.viewTransitionName = ""; });
  }
  window.addEventListener("hashchange", () => { trackDepth(); go(); });
  // Tapping the tab that is already open stays on that page and glides back to the top.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-nav]");
    if (!a || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const here = !location.hash || location.hash === "#" ? "#/" : location.hash;
    if (a.getAttribute("href") !== here) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: AH.still() ? "auto" : "smooth" });
  });
  window.addEventListener("ah:state", updateHeader);
  document.addEventListener("keydown", (e) => {
    if (!modalRoot.innerHTML || document.querySelector("dialog[open]") || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape" && AH.closePost) AH.closePost();
    if (e.key === "ArrowRight" && AH.stepPost) AH.stepPost(1);
    if (e.key === "ArrowLeft" && AH.stepPost) AH.stepPost(-1);
  });

  // ---- header account popover, credits pill and upload button ----
  const acctPop = document.getElementById("acctPop");
  const acctBtn = document.getElementById("acctBtn");
  const creditsBtn = document.getElementById("creditsBtn");
  const hdrUpload = document.getElementById("hdrUpload");
  function drawAcct() {
    if (!AH.lib || !AH.credits) return;
    const cr = AH.credits;
    const n1 = document.getElementById("creditsN"), n2 = document.getElementById("acctCredits"), bar = document.getElementById("acctBar");
    const reset = document.getElementById("acctReset");
    if (reset) reset.hidden = cr.balance === cr.start;
    if (n1) n1.textContent = cr.balance;
    if (n2) n2.textContent = cr.balance;
    if (bar) bar.style.width = Math.min(100, Math.round((cr.balance / cr.total) * 100)) + "%";
    const cap = document.getElementById("acctCap");
    if (cap) cap.hidden = cr.balance > cr.total;
    const plan = document.getElementById("acctPlan");
    if (plan && AH.settings) plan.textContent = AH.settings.get().plan;
    const list = document.getElementById("acctActivity");
    if (list) {
      const items = AH.lib.activity().slice(0, 4);
      list.innerHTML = items.map((it) => "<li><b>" + AH.esc(it.text) + "</b><time>" + AH.esc(AH.lib.ago(it.at)) + "</time></li>").join("") || "<li><b>No recent activity yet</b></li>";
    }
  }
  function setAcct(open) {
    if (!acctPop) return;
    acctPop.hidden = !open;
    if (acctBtn) acctBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) drawAcct();
  }
  function toggleAcct(e) {
    if (e) e.stopPropagation();
    setAcct(!!(acctPop && acctPop.hidden));
  }
  if (acctBtn) acctBtn.addEventListener("click", toggleAcct);
  // The credits pill opens Credits & Plans; the You avatar opens the account menu.
  if (creditsBtn) creditsBtn.addEventListener("click", (e) => { e.stopPropagation(); setAcct(false); if (AH.openPricing) AH.openPricing(); });
  if (hdrUpload) hdrUpload.addEventListener("click", () => AH.openUploadModal({}));
  const acctReset = document.getElementById("acctReset");
  if (acctReset) acctReset.addEventListener("click", () => { AH.credits.reset(); creditsBtn.focus(); });
  if (acctPop) acctPop.addEventListener("click", (e) => { if (e.target.closest("a, [data-open-pricing], [data-open-settings]")) setAcct(false); });
  document.addEventListener("click", (e) => {
    if (acctPop && !acctPop.hidden && !e.target.closest("#acctPop") && !e.target.closest("#acctBtn") && !e.target.closest("#creditsBtn")) setAcct(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && acctPop && !acctPop.hidden) setAcct(false); });
  window.addEventListener("hashchange", () => setAcct(false));
  drawAcct();

  // fill static [data-ic] placeholders in the shell
  document.querySelectorAll("[data-ic]").forEach((el) => {
    el.classList.add("ic");
    if (!el.innerHTML.trim()) el.innerHTML = AH.icon(el.dataset.ic).replace(/^<span[^>]*>/, "").replace(/<\/span>$/, "");
  });
  updateHeader();
  setInterval(() => document.querySelectorAll("[data-cd]").forEach((el) => { el.textContent = AH.countdown(el.dataset.cd); }), 1000);
  if (history.state && history.state.depth != null) depth = history.state.depth;
  else history.replaceState({ depth: 0 }, "", location.hash || "#/");
  AH.ready.then(onRoute);
})();
