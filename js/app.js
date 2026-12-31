/* Router, shell chrome and boot. */
(function () {
  const AH = window.AH;
  const V = AH.views;
  const root = document.getElementById("main");
  const modalRoot = document.getElementById("modal-root");

  let currentViewHash = null;
  let bgHash = null;
  let bgScroll = 0;
  let isInitial = true;
  AH.directPost = false;

  const FOOTER =
    '<footer class="foot"><span>AutoHDR UI/UX bounty prototype · Demo data from the official starter kit · No sign-in, files stay in your browser.</span>' +
    '<span class="flinks"><a href="#/">Create</a><a href="#/feed">Feed</a><a href="#/leaders">Leaders</a><a href="#/publish">Publish</a><a href="#/notes">Design Notes</a></span></footer>';

  function setActiveNav(name) {
    document.querySelectorAll("[data-nav]").forEach((a) => {
      a.classList.toggle("active", a.dataset.nav === name);
      if (a.dataset.nav === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function updateHeader() {
    const s = document.getElementById("streakN");
    const c = document.getElementById("creditN");
    if (s) s.textContent = AH.state.streak;
    if (c) c.textContent = (1250 - Object.keys(AH.state.generates).length * 2).toLocaleString("en-US");
    const b = document.getElementById("hdrBack");
    const inSub = document.body.classList.contains("is-tool") || currentViewHash && /^#\/(post|publish|u|t)\b/.test(currentViewHash);
    if (b) { b.hidden = !inSub; b.classList.toggle("visible", !!inSub); }
  }

  function renderMain(hash) {
    const seg = hash.slice(1).split("?")[0].split("/").filter(Boolean);
    const path = seg[0] || "";
    document.body.classList.toggle("is-tool", path === "t");
    document.body.classList.remove("is-post");
    let title = "AutoHDR · Create";
    if (path === "t" && seg[1]) {
      const t = AH.tool(decodeURIComponent(seg[1]));
      title = (t ? t.title : "Tool") + " · AutoHDR";
      V.tool(root, { id: decodeURIComponent(seg[1]) });
      setActiveNav("create");
    } else if (path === "feed") {
      title = "Live Feed · AutoHDR";
      V.feed(root);
      setActiveNav("feed");
    } else if (path === "leaders") {
      title = "Leaders · AutoHDR";
      V.leaders(root);
      setActiveNav("leaders");
    } else if (path === "notes") {
      title = "Design Notes · AutoHDR";
      V.notes(root);
      setActiveNav("notes");
    } else if (path === "publish") {
      title = "Publish · AutoHDR";
      V.publish(root);
      setActiveNav("create");
    } else if (path === "u" && seg[1]) {
      title = decodeURIComponent(seg[1]) + " · AutoHDR";
      V.creator(root, { name: seg[1] });
      setActiveNav("feed");
    } else {
      if (path && path !== "") { /* unknown route: fall through to home */ }
      V.home(root);
      setActiveNav("create");
    }
    if (!root.querySelector(".foot")) root.insertAdjacentHTML("beforeend", FOOTER);
    AH.hydrateIcons(root);
    AH.hydrateLazy(root);
    const v = root.querySelector(".view");
    if (v) v.remove(); // views animate via main > * not wrapped; noop guard
    currentViewHash = hash;
    document.title = title;
    updateHeader();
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
      V.postOverlay(decodeURIComponent(seg[1] || ""));
      document.title = "Post · AutoHDR";
      isInitial = false;
      return;
    }
    AH.directPost = false;
    if (bgHash) {
      const returnedToBg = h === bgHash;
      const prevBg = bgHash, prevScroll = bgScroll;
      bgHash = null;
      modalRoot.innerHTML = "";
      document.body.classList.remove("noscroll", "is-post");
      if (returnedToBg) {
        currentViewHash = h;
        window.scrollTo(0, prevScroll);
        isInitial = false;
        return;
      }
    }
    renderMain(h);
    window.scrollTo(0, 0);
    isInitial = false;
  }

  // header back button
  const backBtn = document.getElementById("hdrBack");
  if (backBtn) {
    backBtn.innerHTML = AH.icon("arrowLeft");
    backBtn.addEventListener("click", () => {
      if (history.length > 1 && !AH.directPost) history.back();
      else location.hash = "#/";
    });
  }

  window.addEventListener("hashchange", onRoute);
  window.addEventListener("ah:state", updateHeader);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalRoot.innerHTML) {
      if (AH.closePost) AH.closePost();
    }
  });

  // fill static [data-ic] placeholders in the shell
  document.querySelectorAll("[data-ic]").forEach((el) => {
    el.classList.add("ic");
    if (!el.innerHTML.trim()) el.innerHTML = AH.icon(el.dataset.ic).replace(/^<span[^>]*>/, "").replace(/<\/span>$/, "");
  });
  updateHeader();
  if (!location.hash) location.hash = "#/";
  onRoute();
})();
