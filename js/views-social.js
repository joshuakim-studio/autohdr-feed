/* Views: Live Feed, post modal, Leaders, Creator, Publish, Design Notes. */
(function () {
  const AH = window.AH;
  const esc = AH.esc;
  const icon = AH.icon;
  const V = (AH.views = AH.views || {});

  const KIND_BADGE = { photo: "Photo", video: "Video", shoot: "Shoot" };

  // Client-facing specialty tags, derived only from the dataset categories of a creator's
  // real posts and tools. Subject tags (Twilight, Interiors, Video tours) beat style tags
  // (Cinematic) so a client sees what kind of work the creator actually makes.
  const SPEC_RULES = [
    [/^(twilight|day to night)$/i, "Twilight"],
    [/^golden hour$/i, "Golden hour"],
    [/^(exterior|architecture|luxury homes|basic homes|coastal|construction)$/i, "Exteriors"],
    [/^interior$/i, "Interiors"],
    [/^(people|actors|lifestyle)$/i, "Lifestyle"],
    [/^cars$/i, "Cars"],
    [/^trendy reels$/i, "Reels"],
    [/^(dynamic workflow|video input|transitions|speed ramps|tracking|push in|parallax|slider|tilt up|gimbal|arrival|storyboard|loop|timelapse|composite|audio|audio input|six photos|weather|curve)$/i, "Video tours"],
    [/^(cinematic|cinematic grade|creative|black & white|natural light|moody)$/i, "Cinematic"],
  ];
  function specTags(name, range, builder) {
    const counts = new Map();
    const kinds = { video: 0, photo: 0 };
    AH.feedAll().forEach((it) => {
      const t = it.toolId ? AH.tool(it.toolId) : null;
      const mine = it.author === name || (t && t.creator === name);
      if (!mine || !t) return;
      const w = AH.inWindow(it, range) ? 2 : 1;
      if (t.kind === "video" || t.kind === "templates") kinds.video += w; else kinds.photo += w;
      (t.categories || []).forEach((c) => {
        for (const pair of SPEC_RULES) {
          if (pair[0].test(String(c).trim())) { counts.set(pair[1], (counts.get(pair[1]) || 0) + w); break; }
        }
      });
    });
    const ranked = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map((e) => e[0]);
    const subject = ranked.filter((x) => x !== "Cinematic");
    const tags = subject.length ? subject : ranked;
    const kindTag = kinds.video > kinds.photo ? "Video tours" : (kinds.video + kinds.photo ? "HDR photos" : "");
    if (builder) return (["Tool builder"].concat(tags[0] ? [tags[0]] : (kindTag ? [kindTag] : []))).slice(0, 2);
    if (!tags.length) return kindTag ? [kindTag] : [];
    return tags.slice(0, 2);
  }

  // Prototype inquiry dialog. It never sends a message and invents no contact details.
  function openInquiry(name) {
    const dlg = document.createElement("dialog");
    dlg.className = "moment inquire";
    dlg.setAttribute("aria-label", "Request a shoot (demo)");
    dlg.innerHTML = '<div class="inq-ic">' + icon("sparkle") + "</div>" +
      "<h2>Request a shoot <span>(demo)</span></h2>" +
      '<p class="inq-lead">Prototype preview: no message was sent and no contact details are stored.</p>' +
      "<p>In the live product this would open a short brief for <b>" + esc(name) + "</b>: the location, the date, and the rooms or exterior shots you need.</p>" +
      '<div class="mo-act"><button class="btn white" type="button" data-close>Got it</button></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
    dlg.addEventListener("close", () => dlg.remove());
    dlg.showModal();
  }

  // Recreate opens the same tool with the same inputs. A whole shoot opens Full Listing with the look it used most.
  function recreateHref(it) {
    if (it.kind !== "shoot") return "#/t/" + encodeURIComponent(it.toolId) + "?recreate=" + encodeURIComponent(it.id);
    const n = {};
    (it.assets || []).forEach((x) => { if (AH.LISTING_LOOKS.includes(x.toolId)) n[x.toolId] = (n[x.toolId] || 0) + 1; });
    return "#/?mode=listing&look=" + encodeURIComponent(Object.keys(n).sort((x, y) => n[y] - n[x])[0] || "model-iris");
  }
  // Feed and Leaderboard are two views of one community.
  const switchHTML = (now, title) => '<h1 class="sr">' + title + '</h1><nav class="seg comm-switch" aria-label="Community">' +
    [["feed", "Feed"], ["leaders", "Leaderboard"]].map(([id, label]) => '<a href="#/' + id + '"' + (id === now ? ' aria-current="page"' : "") + ">" + label + "</a>").join("") + "</nav>";

  // ---------------------------------------------------------------- feed card
  function fcardHTML(it, opts) {
    opts = opts || {};
    const t = it.toolId ? AH.tool(it.toolId) : null;
    const rcount = AH.ratingCountOf(it);
    const liked = !!AH.state.likes[it.id];
    const saved = !!AH.state.saves[it.id];
    const win = opts.win ? " win" : "";
    const isNew = opts.isNew;
    let mediaHTML = "";
    if (it.kind === "shoot") {
      const assets = (it.assets || []).slice(0, 4);
      const nPhoto = (it.assets || []).filter((a) => a.kind === "photo").length;
      const nVid = (it.assets || []).length - nPhoto;
      mediaHTML = '<div class="fmedia" data-media data-id="' + esc(it.id) + '">' +
        '<button class="fopen" data-open="' + esc(it.id) + '"><span class="sr">Open shoot, </span>' +
        '<div class="fcollage">' + assets.map((a) => '<img src="' + esc(a.poster || a.src) + '" alt="" loading="lazy">').join("") + "</div>" +
        '<span class="more">' + (nVid ? nPhoto + " photo" + (nPhoto === 1 ? "" : "s") + ", " + nVid + " clip" + (nVid > 1 ? "s" : "") : (it.count || assets.length) + " photos") + "</span></button>" +
        '<span class="fbadge">' + icon("layers", "sm") + "Shoot</span>" +
        (it.mine ? '<span class="fbadge new">Your post</span>' : win ? '<span class="fbadge win">' + icon("crown", "sm") + "Weekly #1</span>" : isNew ? '<span class="fbadge new">New today</span>' : "") +
        "</div>";
    } else if (it.kind === "video") {
      const m = it.media || {};
      const dur = (m.dur || 0);
      mediaHTML = '<div class="fmedia" data-media data-id="' + esc(it.id) + '">' +
        '<button class="fopen" data-open="' + esc(it.id) + '" aria-label="Open video">' +
        '' + (m.poster ? '<img class="fimg" src="' + esc(m.poster) + '" alt="' + esc(it.title) + '" loading="lazy">' : '<video class="fimg" src="' + esc(m.src) + '" muted playsinline preload="metadata"></video>') +
        '<span class="fplay">' + icon("play") + "</span></button>" +
        (opts.noHover || m.own || !m.poster ? "" : '<video muted loop playsinline preload="none" data-hover-src="' + esc(m.src) + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;pointer-events:none"></video>') +
        '<span class="fbadge">' + icon("video", "sm") + "Video</span>" +
        (it.mine ? '<span class="fbadge new">Your post</span>' : win ? '<span class="fbadge win">' + icon("crown", "sm") + "Weekly #1</span>" : isNew ? '<span class="fbadge new">New today</span>' : "") +
        (dur >= 1 ? '<span class="fdur">' + AH.fmtDur(dur) + "</span>" : "") +
        "</div>";
    } else {
      const m = it.media || {};
      const before = m.inputs && m.inputs[0] && m.inputs[0].src;
      const hasBefore = before && before !== m.src;
      mediaHTML = '<div class="fmedia" data-media data-id="' + esc(it.id) + '" data-after="' + esc(m.src) + '"' + (hasBefore ? ' data-before="' + esc(before) + '"' : "") + ">" +
        '<button class="fopen" data-open="' + esc(it.id) + '" aria-label="Open photo">' +
        '<img class="fimg" src="' + esc(m.src) + '" alt="' + esc(it.title) + '" loading="lazy"></button>' +
        '<span class="fbadge">' + icon("image", "sm") + "Photo</span>" +
        (it.mine ? '<span class="fbadge new">Your post</span>' : win ? '<span class="fbadge win">' + icon("crown", "sm") + "Weekly #1</span>" : isNew ? '<span class="fbadge new">New today</span>' : "") +
        (hasBefore ? '<button class="fpeek" type="button" data-peek="' + esc(it.id) + '">' + icon("compare", "sm") + "Before</button>" : "") +
        "</div>";
    }

    const toolLine = it.kind === "shoot"
      ? '<a class="ftool" href="#/post/' + encodeURIComponent(it.id) + '">Shoot, ' + (function () { const n = it.assets ? new Set(it.assets.map((a) => a.toolId)).size : 0; return n + " tool" + (n === 1 ? "" : "s") + " used"; })() + "</a>"
      : t ? '<a class="ftool" href="#/t/' + encodeURIComponent(t.id) + '">made with <b>' + esc(t.title) + "</b> by " + esc(t.creator) + "</a>" : "";

    return '<article class="fcard" data-card="' + esc(it.id) + '">' + mediaHTML +
      '<div class="finfo">' +
      '<div class="frow1">' +
      '<a class="fauthor" href="#/u/' + encodeURIComponent(it.author) + '">' + AH.avatarHTML(it.author) + '<span class="nm">' + esc(it.author) + '</span>' +
      (AH.isNewcomer(it.author) ? '<span class="lvl newc">Newcomer</span>' : it.mine ? "" : '<span class="lvl">Lv ' + AH.levelFor(it.author) + "</span>") + "</a>" +
      '<span class="frating">' + icon("star", "sm") + "<span data-rated=\"" + esc(it.id) + "\">" + (rcount ? AH.ratingOf(it).toFixed(1) + " <em>(" + rcount + ")</em>" : "New") + "</span></span>" +
      "</div>" +
      toolLine +
      '<div class="factions">' +
      '<button class="act like ' + (liked ? "on" : "") + '" type="button" data-like="' + esc(it.id) + '"><span class="sr">Like, </span>' + icon("heart", "sm") + '<span class="n">' + AH.fmtNum(AH.likesOf(it)) + "</span></button>" +
      '<button class="act save ' + (saved ? "on" : "") + '" type="button" data-save="' + esc(it.id) + '" aria-label="Save">' + icon("bookmark", "sm") + "</button>" +
      '<button class="act" type="button" data-share="' + esc(it.id) + '" aria-label="Share">' + icon("share", "sm") + "</button>" +
      '<a class="act recreate" href="' + recreateHref(it) + '">' + icon("wand", "sm") + "Recreate</a>" +
      "</div></div></article>";
  }
  AH.fcardHTML = fcardHTML;

  // A visitor's post lives in their browser, so a link to it would be dead for anyone else.
  function sharePost(it) {
    const t = AH.tool(it.toolId);
    if (it.mine) AH.share("#/t/" + encodeURIComponent(it.toolId), t.title + " on AutoHDR", "Your post is only in this browser, so we copied the tool link");
    else AH.share("#/post/" + encodeURIComponent(it.id), (t ? t.title : it.title) + " by " + it.author, "Post link copied");
  }

  function bindFeed(root) {
    root.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", (e) => {
      const inner = e.target.closest("a,button");
      if (inner && inner !== b) return;
      e.preventDefault();
      location.hash = "#/post/" + encodeURIComponent(b.dataset.open);
    }));
    root.querySelectorAll("[data-like]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const id = b.dataset.like;
      const on = AH.toggleLike(id);
      b.classList.toggle("on", on);
      const it = AH.feedItem(id);
      b.querySelector(".n").textContent = AH.fmtNum(AH.likesOf(it));
    }));
    root.querySelectorAll("[data-save]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const on = AH.toggleSave(b.dataset.save);
      b.classList.toggle("on", on);
      AH.toast(on ? "Saved to My Library" : "Removed from saved", "check");
    }));
    root.querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      sharePost(AH.feedItem(b.dataset.share));
    }));
    root.querySelectorAll("[data-peek]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      const fm = b.closest(".fmedia");
      const img = fm.querySelector("img.fimg");
      const after = fm.dataset.after, before = fm.dataset.before;
      const on = !fm.classList.contains("peeked");
      fm.classList.toggle("peeked", on);
      img.src = on ? before : after;
      b.innerHTML = icon("compare", "sm") + (on ? "After" : "Before");
    }));
    // hover preview for video cards (mouse only)
    root.querySelectorAll(".fmedia video[data-hover-src]").forEach((v) => {
      const card = v.closest(".fcard");
      let started = false;
      card.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        if (!started) { v.src = v.dataset.hoverSrc; started = true; }
        v.style.opacity = "1";
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      });
      card.addEventListener("pointerleave", () => { v.pause(); v.style.opacity = "0"; });
    });
    AH.reveal(root);
  }
  AH.bindFeed = bindFeed;

  // ---------------------------------------------------------------- FEED
  V.feed = function (root) {
    const q = AH.query();
    const kind = ["all", "photo", "video", "shoot"].includes(q.kind) ? q.kind : "all";
    const time = ["today", "week", "month", "all"].includes(q.time) ? q.time : "week";
    const rating = q.rating || "any";
    const toolId = q.tool || "";
    const sort = ["top", "loved", "new"].includes(q.sort) ? q.sort : "top";
    const fresh = q.fresh === "1", challenge = q.challenge === "1";
    const tool = toolId ? AH.tool(toolId) : null;
    const phone = matchMedia("(max-width: 760px)").matches;
    // AH.param drops "all", so an all-time link needs the value kept explicitly
    const href = (ov) => {
      const o = Object.assign({ kind, time, rating, tool: toolId, sort, fresh: fresh ? "1" : "", challenge: challenge ? "1" : "", q: q.q || "" }, ov || {});
      const s = AH.param(o);
      return "#/feed" + s + (o.time === "all" ? (s ? "&" : "?") + "time=all" : "");
    };

    const topWeek = AH.filterFeed({ time: "week", sort: "top" })[0];
    const showSpot = !!topWeek && time === "week" && sort === "top" && !toolId && rating === "any" && !fresh && !challenge && kind === "all" && !q.q;
    const items = AH.filterFeed({ kind, time, rating, tool: toolId, sort, fresh, challenge, q: q.q || "" }).filter((it) => !showSpot || it.id !== topWeek.id);
    AH.postOrder = (showSpot ? [topWeek] : []).concat(items).map((it) => it.id);

    const fbtn = (key, value, active, ic) => '<button class="fbtn ' + (active ? "on" : "") + '" type="button" data-filter="' + key + '">' + (ic ? icon(ic, "sm") : "") + "<span>" + esc(value) + "</span>" + icon("chevronDown", "sm") + "</button>";

    let spotHTML = "";
    if (showSpot) {
      const tt = topWeek.toolId ? AH.tool(topWeek.toolId) : null;
      const rising = AH.filterFeed({ time: "today", sort: "rising" }).filter((x) => x.id !== topWeek.id).slice(0, 2);
      spotHTML = '<section class="spotlight" aria-label="Weekly spotlight">' +
        '<div class="spot-main" data-open="' + esc(topWeek.id) + '">' +
        '<img class="spot-bg" src="' + esc(AH.mediaThumb(topWeek).src) + '" alt=""><div class="spot-grad"></div>' +
        '<div class="spot-body"><span class="spot-kicker">' + icon("crown", "sm") + "Weekly #1, locks in " + AH.cdHTML("week") + "</span>" +
        '<h2><a href="#/post/' + encodeURIComponent(topWeek.id) + '">' + esc(tt ? tt.title : topWeek.title) + "</a></h2>" +
        '<div class="spot-meta">' + AH.avatarHTML(topWeek.author) + "<span>" + esc(topWeek.author) + ", " + AH.likesOf(topWeek).toLocaleString("en-US") + " likes</span></div>" +
        '<div class="spot-actions">' + (topWeek.kind === "shoot"
          ? '<a class="btn sm" href="#/post/' + encodeURIComponent(topWeek.id) + '">Open shoot</a>'
          : '<a class="btn sm" href="#/t/' + encodeURIComponent(topWeek.toolId) + "?recreate=" + encodeURIComponent(topWeek.id) + '">' + icon("wand", "sm") + "Recreate</a>") +
        "</div></div></div>" +
        '<div class="spot-side">' + rising.map((r) => {
          const rt = r.toolId ? AH.tool(r.toolId) : null;
          return '<button class="spot-mini" type="button" data-open="' + esc(r.id) + '"><span class="sm-thumb"><img src="' + esc(AH.mediaThumb(r).src) + '" alt=""></span>' +
            '<span><span class="sm-k">New today</span><span class="sm-t">' + esc(rt ? rt.title : r.title) + '</span><span class="sm-s">' + esc(r.author) + ", " + AH.timeAgo(r.publishedAt) + "</span></span></button>";
        }).join("") + "</div></section>";
    }

    const chips = [];
    const chip = (label, ov) => chips.push('<a class="chip mint" href="' + href(ov) + '">' + esc(label) + " " + icon("close", "sm") + "</a>");
    if (tool) chip(tool.title, { tool: "" });
    if (rating !== "any") chip("Rated " + rating + "+", { rating: "any" });
    if (fresh) chip("Last 24 hours", { fresh: "" });
    if (challenge) chip("Tonight's challenge", { challenge: "", time: "week" });
    if (time !== "week" && !challenge) chip(AH.WINDOW_LABEL[time], { time: "week" });

    const daily = '<div class="daily"><span class="k">' + icon("moon", "sm") + "Tonight's challenge</span><h3>" + AH.challenge.title + "</h3>" +
      "<p>" + (AH.challenge.done() ? "You are in. See who else entered." : "Post a twilight or sunset look for +" + AH.challenge.xp + " XP. Ends in " + AH.cdHTML("day")) + "</p>" +
      '<div class="row"><a class="btn sm" href="#/t/preset-pink-silk">Make one</a><a href="' + href({ time: "today", sort: "new", fresh: "", kind: "all", challenge: "1", tool: "", rating: "any" }) + '">See entries</a></div></div>';

    const first = showSpot ? AH.newcomerPosts().slice(0, 8) : [];
    const laneHTML = first.length
      ? '<section class="lane" aria-label="First posts"><div class="lane-head"><h2>First posts</h2><p>New photographers stay here until their fourth post.</p></div><div class="mw-strip">' + daily + first.map(AH.miniCardHTML).join("") + "</div></section>"
      : "";

    const railHTML = '<aside class="rail"><div class="railcard"><h3>This week\'s leaders <a href="#/leaders">See all</a></h3><div class="sub">Ranked by recreates. Awards lock in ' + AH.cdHTML("week") + "</div>" +
      AH.leaderboard("week").slice(0, 5).map((c, i) => '<a class="rrow" href="#/u/' + encodeURIComponent(c.name) + '"><span class="rrank">' + (i + 1) + "</span>" + AH.avatarHTML(c.name) +
        '<span class="rname">' + esc(c.name) + '</span><span class="rpts">' + c.recreates.toLocaleString("en-US") + " rec</span></a>").join("") + "</div>" + daily + "</aside>";

    const PAGE = phone ? 8 : 18, SPLIT = first.length ? (phone ? 3 : 6) : 0;
    const card = (it) => fcardHTML(it, { win: topWeek && it.id === topWeek.id, isNew: AH.inWindow(it, "today") });
    const cols = (list) => (list.length ? '<div class="fcols">' + list.map(card).join("") + "</div>" : "");

    root.innerHTML =
      '<div class="comm-head">' + switchHTML("feed", "Live Feed") + '<a class="btn white" href="#/publish">Publish your work</a></div>' +
      '<div class="feed-controls"><nav class="seg" aria-label="Feed type">' +
      [["all", "All"], ["photo", "Photos"], ["video", "Videos"], ["shoot", "Shoots"]].map(([k, l]) => '<a href="' + href({ kind: k }) + '" class="' + (kind === k ? "active" : "") + '"' + (kind === k ? ' aria-current="true"' : "") + ">" + l + "</a>").join("") + "</nav>" +
      '<div class="filters">' +
      fbtn("sort", sort === "top" ? "Top rated" : sort === "loved" ? "Most loved" : "Newest", sort !== "top", "sort") +
      fbtn("time", AH.WINDOW_LABEL[time], time !== "week", "clock") +
      fbtn("rating", rating === "any" ? "Any rating" : rating + "+ stars", rating !== "any") +
      fbtn("tool", tool ? tool.title.slice(0, 22) + (tool.title.length > 22 ? "..." : "") : "All tools", !!tool) +
      "</div></div>" +
      (chips.length ? '<div class="active-chips">' + chips.join("") + "</div>" : "") + spotHTML +
      '<div class="feed-layout"><div class="feed-grid">' +
      (items.length
        ? cols(items.slice(0, SPLIT)) + laneHTML + cols(items.slice(SPLIT, PAGE)) + '<button class="btn more" type="button" id="more" hidden></button>'
        : '<div class="empty"><h2>Nothing here yet</h2><p>Try a wider time range, or post the first one.</p><a class="btn" href="#/feed">Reset filters</a></div>') +
      "</div>" + railHTML + "</div>";

    bindFeed(root);
    let shown = Math.min(PAGE, items.length);
    const more = root.querySelector("#more");
    const drawMore = () => { if (!more) return; const left = items.length - shown; more.hidden = left <= 0; more.textContent = "Show " + Math.min(PAGE, left) + " more"; };
    if (more) more.addEventListener("click", () => {
      more.insertAdjacentHTML("beforebegin", cols(items.slice(shown, shown + PAGE)));
      bindFeed(more.previousElementSibling);
      shown = Math.min(items.length, shown + PAGE);
      drawMore();
    });
    drawMore();

    root.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => {
      const which = b.dataset.filter, go = (o) => { location.hash = href({ [which]: o.value }); };
      const opts = (list, cur) => list.map(([value, label]) => ({ label, value, active: cur === value }));
      if (which === "time") AH.openSheet({ title: "Time range", options: opts(["today", "week", "month", "all"].map((v) => [v, AH.WINDOW_LABEL[v]]), time), onPick: go });
      if (which === "rating") AH.openSheet({ title: "Minimum rating", options: opts([["any", "Any rating"], ["4.5", "4.5 stars and up"], ["4.0", "4.0 stars and up"], ["3.5", "3.5 stars and up"]], rating), onPick: go });
      if (which === "sort") AH.openSheet({ title: "Sort by", options: opts([["top", "Top rated"], ["loved", "Most loved"], ["new", "Newest"]], sort), onPick: go });
      if (which === "tool") AH.openSheet({
        title: "Made with tool", searchable: "Search tools", onPick: go,
        options: [{ label: "All tools", value: "", active: !toolId }].concat(AH.toolsList.slice().sort((a, c) => (c.feedCount || 0) - (a.feedCount || 0))
          .map((t) => ({ label: t.title, sub: AH.KIND_SINGULAR[t.kind] + ", " + (t.feedCount || 0) + " posts", value: t.id, active: toolId === t.id }))),
      });
    }));
  };

  // ---------------------------------------------------------------- POST OVERLAY
  V.postOverlay = function (postId, dir) {
    const post = AH.feedItem(postId);
    const host = document.getElementById("modal-root");
    if (!post) { host.innerHTML = '<div class="overlay"><div class="empty"><h2>Post not found</h2><p>It may have been removed.</p><a class="btn" href="#/feed">Open the feed</a></div></div>'; return; }
    document.body.classList.add("noscroll");
    let sel = 0;
    const isShoot = post.kind === "shoot";
    const assets = isShoot ? (post.assets || []) : [];
    let compareApi = null, playerApi = null;
    // Next and Previous follow the page the visitor came from, or the whole feed for a shared link.
    const order = (AH.postOrder || []).includes(postId) ? AH.postOrder : AH.filterFeed({ time: "all", sort: "top" }).map((x) => x.id);
    const near = (d) => order[order.indexOf(postId) + d];
    function step(d) {
      const id = near(d);
      if (!id) return;
      history.replaceState(history.state, "", "#/post/" + encodeURIComponent(id));
      V.postOverlay(id, d);
      const b = host.querySelector('[data-step="' + d + '"]');
      (b.disabled ? host.querySelector("[data-close]") : b).focus({ preventScroll: true });
    }
    AH.stepPost = step;
    const stepHTML = (d, label, ic) => '<button class="pstep ' + (d < 0 ? "prev" : "next") + '" type="button" data-step="' + d + '" aria-label="' + label + '"' + (near(d) ? "" : " disabled") + ">" + icon(ic) + "</button>";

    function currentItem() {
      if (!isShoot) return post;
      const a = assets[sel];
      const base = AH.assetItem(a.id);
      if (base) return base;
      return { id: a.id, kind: a.kind, toolId: a.toolId, author: post.author, title: post.title, likes: 0, rating: post.rating, ratingCount: post.ratingCount, publishedAt: post.publishedAt, media: { src: a.src, poster: a.poster, inputs: [] } };
    }

    function mediaHTML(it) {
      const m = AH.mediaOf(it);
      if (!m) return "";
      if (m.kind === "photo") {
        return AH.compareHTML({ before: m.before, after: m.after, alt: it.title, eager: true, pos: m.before ? 50 : null });
      }
      return AH.playerHTML(m);
    }

    function thumbsHTML() {
      if (!isShoot || assets.length < 2) return "";
      return '<div class="pthumbs">' + assets.map((a, i) => '<button class="pthumb ' + (i === sel ? "active" : "") + '" type="button" data-asset="' + i + '"><img src="' + esc(a.poster || a.src) + '" alt="" loading="lazy"></button>').join("") + "</div>";
    }

    function infoHTML(it) {
      const t = it.toolId ? AH.tool(it.toolId) : null;
      const m = AH.mediaOf(it);
      const myRating = AH.state.ratings[it.id] || 0;
      const liked = !!AH.state.likes[it.id];
      const saved = !!AH.state.saves[it.id];
      const inputs = (m && m.inputs) || [];
      const related = AH.filterFeed({ tool: it.toolId, sort: "top" }).filter((x) => x.id !== it.id).slice(0, 3);
      return '<div class="pauthor">' + AH.avatarHTML(post.author, "lg") +
        '<div class="who"><b><a href="#/u/' + encodeURIComponent(post.author) + '" style="text-decoration:none">' + esc(post.author) + '</a></b><span>' + AH.timeAgo(post.publishedAt) + ", " + esc(post.title) + (isShoot ? ", " + post.count + " photos" : "") + "</span></div>" +
        (post.author !== "You" ? '<button class="followbtn ' + (AH.state.follows[post.author] ? "on" : "") + '" type="button" data-follow="' + esc(post.author) + '">' + (AH.state.follows[post.author] ? "Following" : "Follow") + "</button>" : "") +
        "</div>" +
        "<h2>" + esc(t ? t.title : post.title) + "</h2>" +
        '<div class="pstats">' +
        '<span class="chip">' + icon("star", "sm") + "<span data-ptext>" + AH.ratingText(it) + "</span></span>" +
        "</div>" +
        (it.media && it.media.sim ? '<p class="simnote">Demo preview made in this browser with your own files.</p>' : "") +
        (it.mine ? "" : '<div class="ratebox"><span>Rate this result</span><span class="starbtns" data-stars="' + esc(it.id) + '">' +
        [1, 2, 3, 4, 5].map((n) => '<button class="starbtn ' + (n <= myRating ? "on" : "") + '" type="button" data-star="' + n + '" aria-label="' + n + ' stars">' + icon("star") + "</button>").join("") +
        "</span></div>") +
        '<div class="factions" style="margin-top:0">' +
        '<button class="act like ' + (liked ? "on" : "") + '" type="button" data-plike>' + icon("heart", "sm") + "<span>" + AH.fmtNum(AH.likesOf(it)) + " Like</span></button>" +
        '<button class="act save ' + (saved ? "on" : "") + '" type="button" data-psave>' + icon("bookmark", "sm") + (saved ? "Saved" : "Save") + "</button>" +
        '<button class="act" type="button" data-pshare>' + icon("share", "sm") + "Share</button>" +
        "</div>" +
        '<a class="btn white big" href="' + recreateHref(post) + '" data-recreate>' + icon("wand", "sm") + (isShoot ? "Recreate this shoot</a>" : "Recreate this look</a>") +
        (isShoot ? '<a class="btn big" href="' + recreateHref(it) + '" data-recreate>' + (it.kind === "video" ? "Recreate this video</a>" : "Recreate this photo</a>") : "") +
        (t ? '<h3>Made with</h3><a class="toolcard2" href="#/t/' + encodeURIComponent(t.id) + '">' +
          '<span class="tc-thumb"><img src="' + esc(t.poster || t.after || "") + '" alt="" loading="lazy"></span>' +
          '<span><span class="tc-k">' + AH.KIND_SINGULAR[t.kind] + "</span><b>" + esc(t.title) + "</b><span>by " + esc(t.creator) + "</span></span>" + icon("chevronRight", "sm") + "</a>" : "") +
        (inputs.length ? "<h3>What went in</h3>" + '<div class="inputs-row">' + inputs.slice(0, 8).map((i) => '<span class="ithumb"><img src="' + esc(i.poster || i.src) + '" alt="' + esc(i.alt || "Input") + '" loading="lazy"></span>').join("") + (inputs.length > 8 ? '<span class="chip">+' + (inputs.length - 8) + " more</span>" : "") + "</div>" : "") +
        (isShoot && assets.length > 1 ? '<h3>In this shoot</h3>' + '<div class="rel-list">' + assets.map((a, i) => {
          const at = AH.tool(a.toolId);
          return '<button class="relrow" type="button" data-asset="' + i + '"><span class="rth"><img src="' + esc(a.poster || a.src) + '" alt="" loading="lazy"></span>' +
            "<span><b>" + esc(at ? at.title : "Result") + "</b><span>" + (a.kind === "video" ? "Video" : "Photo") + " · " + esc(post.author) + "</span></span></button>";
        }).join("") + "</div>" : "") +
        (related.length ? "<h3>More like this</h3>" + '<div class="rel-list">' + related.map((r) => {
          const rt = AH.tool(r.toolId);
          const th = AH.mediaThumb(r);
          return '<button class="relrow" type="button" data-goto="' + esc(r.id) + '"><span class="rth"><img src="' + esc(th.src) + '" alt="" loading="lazy"></span>' +
            "<span><b>" + esc(rt ? rt.title : r.title) + "</b><span>" + esc(r.author) + " · " + AH.ratingText(r) + (AH.ratingCountOf(r) ? " stars" : "") + "</span></span></button>";
        }).join("") + "</div>" : "");
    }

    function render() {
      const it = currentItem();
      host.innerHTML = '<div class="overlay' + (dir ? " step" : "") + '" data-overlay style="--dir:' + (dir || 0) + '">' +
        '<div class="sheet" tabindex="-1" role="dialog" aria-modal="true" aria-label="' + esc(post.title) + '">' +
        '<div class="pmedia" data-pmedia><div class="stage-hold" data-hold>' + mediaHTML(it) + "</div>" + thumbsHTML() + "</div>" +
        '<div class="pinfo" data-pinfo>' + infoHTML(it) + "</div></div></div>" +
        '<button class="xclose" type="button" data-close aria-label="Close">' + icon("close") + "</button>" +
        '<div class="pdock">' + stepHTML(-1, "Previous post", "arrowLeft") +
        '<a class="btn white" href="' + recreateHref(post) + '" data-recreate>' + icon("wand", "sm") + "Recreate</a>" + stepHTML(1, "Next post", "arrowRight") + "</div>";
      const hold = host.querySelector("[data-hold]");
      compareApi = AH.initCompare(hold, { animate: it.kind === "photo" && !(AH.mediaOf(it).before) ? false : true });
      if (it.kind === "video") {
        const m = AH.mediaOf(it);
        playerApi = AH.initPlayer(hold, { timeline: m.timeline, duration: m.duration, own: m.own, audio: m.audio, autoplay: true });
      }
      bindInfo(host, it);
      const thumbs = host.querySelectorAll(".pthumb");
      thumbs.forEach((t) => t.addEventListener("click", () => { sel = Number(t.dataset.asset); render(); }));
      const overlay = host.querySelector("[data-overlay]");
      overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
      host.querySelector("[data-close]").addEventListener("click", close);
      host.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => step(Number(b.dataset.step))));
      if (!host.contains(document.activeElement)) host.querySelector(".sheet").focus({ preventScroll: true });
      [1, -1].forEach((d) => { const n = near(d); if (n) new Image().src = AH.mediaThumb(AH.feedItem(n)).src; });
      host.querySelectorAll("[data-follow]").forEach((b) => b.addEventListener("click", () => { const on = AH.toggleFollow(b.dataset.follow); b.classList.toggle("on", on); b.textContent = on ? "Following" : "Follow"; AH.toast(on ? "Following " + b.dataset.follow : "Unfollowed", "users"); }));
      AH.hydrateLazy(host);
    }

    function bindInfo(scope, it) {
      scope.querySelectorAll("[data-star]").forEach((b) => b.addEventListener("click", () => {
        const n = Number(b.dataset.star);
        const cur = AH.setRating(it.id, n);
        scope.querySelectorAll("[data-star]").forEach((x) => x.classList.toggle("on", Number(x.dataset.star) <= cur));
        scope.querySelector("[data-ptext]").textContent = AH.ratingText(it);
        if (cur) AH.toast("Rated " + cur + " star" + (cur > 1 ? "s" : ""), "star");
      }));
      const likeBtn = scope.querySelector("[data-plike]");
      if (likeBtn) likeBtn.addEventListener("click", () => {
        const on = AH.toggleLike(it.id); likeBtn.classList.toggle("on", on);
        likeBtn.querySelector("span").textContent = AH.fmtNum(AH.likesOf(it)) + " Like";
      });
      const saveBtn = scope.querySelector("[data-psave]");
      if (saveBtn) saveBtn.addEventListener("click", () => { const on = AH.toggleSave(it.id); saveBtn.classList.toggle("on", on); saveBtn.innerHTML = icon("bookmark", "sm") + (on ? "Saved" : "Save"); AH.toast(on ? "Saved to My Library" : "Removed from saved", "check"); });
      const shareBtn = scope.querySelector("[data-pshare]");
      if (shareBtn) shareBtn.addEventListener("click", () => sharePost(it));
      scope.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => { history.replaceState(history.state, "", "#/post/" + encodeURIComponent(b.dataset.goto)); V.postOverlay(b.dataset.goto); }));
      scope.querySelectorAll(".rel-list [data-asset]").forEach((b) => b.addEventListener("click", () => { sel = Number(b.dataset.asset); render(); }));
      scope.querySelectorAll("[data-recreate]").forEach((a) => a.addEventListener("click", () => close(false)));
      scope.querySelectorAll(".toolcard2, .pauthor a").forEach((a) => a.addEventListener("click", () => close(false)));
    }

    function close(goBack) {
      document.body.classList.remove("noscroll");
      host.innerHTML = "";
      if (goBack !== false) {
        if (AH.directPost) location.hash = "#/feed";
        else if (history.length > 1) history.back();
        else location.hash = "#/feed";
      }
      if (AH.onPostClosed) AH.onPostClosed();
    }
    AH.closePost = close;
    render();
  };

  // ---------------------------------------------------------------- LEADERS
  V.leaders = function (root) {
    const q = AH.query();
    const range = ["today", "week", "month", "all"].includes(q.range) ? q.range : "week";
    const table = AH.leaderboard(range);
    const toolC = AH.toolCreators(range);
    const rec = AH.records();
    const label = { today: "Today", week: "This week", month: "This month", all: "All time" }[range];
    const avgShort = (c) => (c.avg ? c.avg.toFixed(1) + " avg" : "unrated");
    const tabHref = (r) => "#/leaders" + (r === "week" ? "" : "?range=" + r);
    const hof = new Set(AH.leaderboard("all").slice(0, 3).map((c) => c.name));

    // The top three by Recreates lead the page, then four spotlight roles. Seven places, seven different creators.
    const used = new Set();
    const take = (arr) => { const c = arr.find((x) => !used.has(x.name)) || null; if (c) used.add(c.name); return c; };
    const top3 = table.slice(0, 3);
    top3.forEach((c) => used.add(c.name));
    let newcomer = take(table.filter((c) => AH.isNewcomer(c.name)));
    if (!newcomer) {
      // No newcomer posted in this range yet, so fall back to the newest newcomer post on the board.
      const latest = AH.feedAll().filter((it) => AH.isNewcomer(it.author) && !used.has(it.author))
        .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))[0];
      if (latest) {
        const fallback = AH.creatorTable(AH.feedAll().filter((it) => it.author === latest.author))[0];
        if (fallback && !used.has(fallback.name)) { newcomer = fallback; used.add(fallback.name); }
      }
    }
    const newcomer2 = take(table.filter((c) => AH.isNewcomer(c.name))) || take(table);
    const toolTop = take(toolC) || take(table);
    const toolSecond = take(toolC) || take(table);
    const toolNames = new Set(toolC.map((c) => c.name));

    // Real works by a creator: posts they made, or results built with their tools.
    // In-range works come first, then all time, most recreated first. Never repeats an image.
    // With `shown`, pictures already used by another card on the page go last.
    function sampleList(name, shown) {
      const pool = AH.feedAll().filter((it) => {
        if (it.author === name) return true;
        const t = it.toolId ? AH.tool(it.toolId) : null;
        return !!(t && t.creator === name);
      });
      const inR = [], rest = [];
      pool.forEach((it) => (AH.inWindow(it, range) ? inR : rest).push(it));
      const rank = (a, b) => AH.recreatesOf(b) - AH.recreatesOf(a) || AH.scoreOf(b) - AH.scoreOf(a);
      inR.sort(rank); rest.sort(rank);
      const list = [], seen = new Set();
      for (const it of inR.concat(rest)) {
        const th = AH.mediaThumb(it);
        if (!th || !th.src || seen.has(th.src)) continue;
        seen.add(th.src);
        const t = it.toolId ? AH.tool(it.toolId) : null;
        list.push({ id: it.id, src: th.src, title: it.title || (t ? t.title : "Work") });
        if (list.length === 2 && !shown) break;
      }
      if (!shown) return list;
      const two = list.filter((x) => !shown.has(x.src)).concat(list.filter((x) => shown.has(x.src))).slice(0, 2);
      two.forEach((x) => shown.add(x.src));
      return two;
    }

    function sampleInner(list, name) {
      return list.map((s) => '<a href="#/post/' + encodeURIComponent(s.id) + '" aria-label="Open ' + esc(s.title) + ' by ' + esc(name) + '"><img src="' + esc(s.src) + '" alt="" loading="lazy" decoding="async"></a>').join("");
    }

    const onPage = new Set();
    function topCard(c, i) {
      const smp = sampleList(c.name, onPage), tags = specTags(c.name, range, false), lead = i === 0, name = encodeURIComponent(c.name);
      return '<article class="top3-card' + (lead ? " first" : "") + '" data-rank="' + c.rank + '">' +
        (lead && smp[0] ? '<a class="top3-bg" href="#/post/' + encodeURIComponent(smp[0].id) + '" data-open-bg aria-label="Open ' + esc(smp[0].title) + " by " + esc(c.name) + '"><img src="' + esc(smp[0].src) + '" alt=""></a>' : "") +
        '<div class="top3-in"><div class="top3-rank"><b>' + c.rank + "</b></div>" +
        '<div class="top3-who"><a href="#/u/' + name + '">' + AH.avatarHTML(c.name) + "<b>" + esc(c.name) + "</b></a>" +
        (tags.length ? '<span class="spec-pill">' + esc(tags.join(" · ")) + "</span>" : "") + "</div>" +
        '<div class="lspot-metric">' + "<b>" + c.recreates.toLocaleString("en-US") + "</b>" + "<span>recreates</span></div>" +
        '<div class="lspot-sub">' + AH.fmtNum(c.likes) + " likes, " + avgShort(c) + "</div>" +
        '<a class="lspot-cta" href="#/u/' + name + '" aria-label="View profile: ' + esc(c.name) + '">View profile ' + icon("chevronRight", "sm") + "</a></div>" +
        (lead ? (smp[1] ? '<span class="lsamples one">' + sampleInner(smp.slice(1), c.name) + "</span>" : "")
          : smp.length ? '<span class="lsamples' + (smp.length === 1 ? " single" : "") + '">' + sampleInner(smp, c.name) + "</span>" : "") +
        "</article>";
    }

    // Where the visitor stands, and the next person to pass
    function youHTML() {
      const at = table.findIndex((c) => c.name === "You"), me = table[at], next = table[at - 1];
      const line = !me ? "<b>You are not on the board yet</b><span>One post puts you in with " + table.length + " creators.</span>"
        : !next ? "<b>You lead the board</b><span>" + me.recreates.toLocaleString("en-US") + " recreates so far.</span>"
        : "<b>You are number " + me.rank + " of " + table.length + "</b><span>" + (next.recreates - me.recreates + 1).toLocaleString("en-US") + " more recreates to pass " + esc(next.name) + ".</span>";
      const streak = AH.streak();
      return '<div class="you-row">' + AH.avatarHTML("You") + '<div class="you-t">' + line + "</div>" + (streak ? '<span class="spec-pill">' + streak + " day streak</span>" : "") + '<span class="spec-pill">Demo data</span>' +
        (me && next ? '<div class="you-bar" aria-hidden="true"><i style="transform:scaleX(' + Math.max(0.03, me.recreates / (next.recreates + 1)).toFixed(3) + ')"></i></div>' : "") +
        '<a class="btn sm" href="#/publish">' + icon("plus", "sm") + (me ? "Post again" : "Publish a post") + "</a></div>";
    }

    const spots = [
      { role: "Rising Newcomer", cls: "mint", ico: "sparkle", c: newcomer, isTool: false },
      { role: "Newcomer Pick", cls: "violet", ico: "star", c: newcomer2, isTool: false },
      { role: "Top Tool Creator", cls: "blue", ico: "wand", c: toolTop, isTool: true },
      { role: "Featured Tool Creator", cls: "sky", ico: "layers", c: toolSecond, isTool: true },
    ];

    function spotCard(s) {
      const role = s.role, cls = s.cls, ico = s.ico, c = s.c;
      if (!c) {
        return '<article class="lspot-card lspot-empty"><div class="lspot-main"><span class="lspot-role ' + cls + '">' + icon(ico, "sm") + role +
          '</span><div class="lspot-sub">No one in this range yet.</div></div></article>';
      }
      const isTool = s.isTool && toolNames.has(c.name);
      const whoHref = isTool && c.topToolId ? "#/t/" + encodeURIComponent(c.topToolId) : "#/u/" + encodeURIComponent(c.name);
      const sub = isTool
        ? c.posts + " uses, " + AH.fmtNum(c.likes) + " likes, " + avgShort(c)
        : AH.fmtNum(c.likes) + " likes, " + avgShort(c);
      const smp = sampleList(c.name, onPage);
      const builder = s.isTool && toolNames.has(c.name);
      const tags = specTags(c.name, range, builder);
      return '<article class="lspot-card">' +
        '<div class="lspot-top">' +
        '<span class="lspot-role ' + cls + '">' + icon(ico, "sm") + role + "</span>" +
        '<a class="lspot-cta" href="#/u/' + encodeURIComponent(c.name) + '" aria-label="View profile: ' + esc(c.name) + '">View profile ' + icon("chevronRight", "sm") + "</a>" +
        "</div>" +
        '<div class="lspot-main">' +
        '<a class="lspot-who" href="' + whoHref + '">' + AH.avatarHTML(c.name) + "<b>" + esc(c.name) + "</b></a>" +
        (tags.length ? '<span class="spec-pill">' + esc(tags.join(" · ")) + "</span>" : "") +
        '<div class="lspot-metric">' + "<b>" + c.recreates.toLocaleString("en-US") + "</b>" + "<span>recreates</span></div>" +
        '<div class="lspot-sub">' + sub + "</div>" +
        "</div>" +
        (smp.length ? '<span class="lsamples' + (smp.length === 1 ? " single" : "") + '">' + sampleInner(smp, c.name) + "</span>" : "") +
        "</article>";
    }

    const rows = table.slice(0, 12).map((c) => {
      const pills = (AH.isNewcomer(c.name) ? '<span class="cpill newc">' + icon("sparkle", "sm") + "Newcomer</span>" : "") +
        (hof.has(c.name) ? '<span class="cpill hof">' + icon("crown", "sm") + "Hall of Fame</span>" : "");
      const smp = sampleList(c.name);
      const tags = specTags(c.name, range, false);
      return '<div class="crow' + (c.name === "You" ? " me" : "") + '">' +
        '<span class="crk">' + c.rank + "</span>" +
        '<a class="cwho" href="#/u/' + encodeURIComponent(c.name) + '">' + AH.avatarHTML(c.name) + '<span class="cwho-t"><span class="cname"><span class="cn">' + esc(c.name) + "</span>" + (pills ? '<span class="cpills">' + pills + "</span>" : "") + "</span>" +
        (tags.length ? '<span class="cspec">' + esc(tags.join(" · ")) + "</span>" : "") + "</span></a>" +
        '<span class="csamples' + (smp.length === 1 ? " single" : "") + '">' + sampleInner(smp, c.name) + "</span>" +
        '<span class="crec">' + c.recreates.toLocaleString("en-US") + "</span>" +
        '<span class="cposts">' + c.posts + "</span>" +
        '<span class="clikes">' + AH.fmtNum(c.likes) + "</span>" +
        '<span class="cavg">' + (c.avg ? c.avg.toFixed(1) : "-") + "</span>" +
        '<a class="cport" href="#/u/' + encodeURIComponent(c.name) + '" aria-label="View profile: ' + esc(c.name) + '"><span class="cp-t">View profile</span>' + icon("chevronRight", "sm") + "</a>" +
        "</div>";
    }).join("");

    const recRow = (href, k, title, sub, img) =>
      '<a class="recrow" href="' + href + '">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : "") +
      '<span class="rct"><em class="k">' + k + "</em><b>" + esc(title) + "</b><small>" + sub + "</small></span></a>";
    const toolTitle = (it) => (AH.tool(it.toolId) ? AH.tool(it.toolId).title : it.title);

    root.innerHTML =
      '<div class="comm-head">' + switchHTML("leaders", "Leaderboard") + '<div class="seg" role="group" aria-label="Leaderboard range">' +
      ["week", "month", "all"].map((r) => '<a href="' + tabHref(r) + '" class="' + (range === r ? "active" : "") + '"' + (range === r ? ' aria-current="true"' : "") + ">" + { week: "This week", month: "This month", all: "All time" }[r] + "</a>").join("") + "</div>" +
      '<p class="comm-cd">Awards lock in <b>' + AH.cdHTML("week") + "</b></p></div>" +
      (top3.length ? '<h2 class="sr">Top three, ' + label.toLowerCase() + '</h2><div class="top3">' + top3.map(topCard).join("") + "</div>" : "") +
      youHTML() +

      '<div class="sec-head lspot-head"><h2>Weekly Spotlight</h2><span class="muted">Four roles, four more creators</span></div>' +
      '<div class="lspot-grid">' + spots.map(spotCard).join("") + "</div>" +

      '<div class="sec-head ct-head"><h2>Creators</h2><span class="muted">' + label + " · " + table.length + " creators competing</span></div>" +
      '<div class="ctable">' +
      '<div class="crow chead"><span class="crk">#</span><span>Creator</span><span class="csamp-h">Samples</span><span class="crec">Recreates</span><span class="cposts">Posts</span><span class="clikes">Likes</span><span class="cavg">Avg rating</span><span class="cport-h">Profile</span></div>' +
      rows +
      "</div>" +
      (table.length ? "" : '<div class="empty"><h3>No posts in this window yet</h3><p>Switch to All time or publish the first one.</p></div>') +
      '<p class="lead-fine">Recreates here are a prototype estimate from the kit&#39;s sample feed (likes / 5 + rating count per post), because the starter data has no recreate events yet. In production this would count Recreate taps. Hall of Fame marks the all-time top 3; the featured placement and platform credits above are proposed concept rewards, not current AutoHDR payouts.</p>' +

      '<div class="lead-more">' +
      '<section class="lead-panel"><h3>Tool creators</h3><div class="sub">Ranked by recreates made with their tools · ' + label + "</div>" +
      (toolC.length
        ? toolC.slice(0, 5).map((c, i) => {
            const smp = sampleList(c.name);
            return '<div class="rrow"><span class="rrank">' + (i + 1) + "</span>" +
              '<a class="rwho" href="' + (c.topToolId ? "#/t/" + encodeURIComponent(c.topToolId) : "#/u/" + encodeURIComponent(c.name)) + '">' + AH.avatarHTML(c.name) +
              '<span class="rname">' + esc(c.name) + "</span></a>" +
              (smp.length ? '<span class="rsamples' + (smp.length === 1 ? " single" : "") + '">' + sampleInner(smp, c.name) + "</span>" : "") +
              '<span class="rpts">' + c.recreates.toLocaleString("en-US") + " rec</span></div>";
          }).join("")
        : '<div class="sub">No tool results in this range yet.</div>') +
      "</section>" +
      '<section class="lead-panel"><h3>All-time records</h3><div class="sub">Hall of Fame moments across the whole feed</div><div class="rec-list">' +
      (rec.byLikes ? recRow("#/post/" + encodeURIComponent(rec.byLikes.id), "Most loved photo or video", toolTitle(rec.byLikes), esc(rec.byLikes.author) + " · " + AH.likesOf(rec.byLikes).toLocaleString("en-US") + " likes", AH.mediaThumb(rec.byLikes).src) : "") +
      (rec.byRating ? recRow("#/post/" + encodeURIComponent(rec.byRating.id), "Highest rated result", toolTitle(rec.byRating), esc(rec.byRating.author) + " · " + AH.ratingText(rec.byRating) + " stars", AH.mediaThumb(rec.byRating).src) : "") +
      (rec.byShoot ? recRow("#/post/" + encodeURIComponent(rec.byShoot.id), "Most loved shoot", rec.byShoot.title, esc(rec.byShoot.author) + ", " + AH.likesOf(rec.byShoot).toLocaleString("en-US") + " likes, " + rec.byShoot.count + " photos", AH.mediaThumb(rec.byShoot).src) : "") +
      (rec.topTool ? recRow("#/t/" + encodeURIComponent(rec.topTool.toolId), "Tool of all time", rec.topTool.tool.title, "by " + esc(rec.topTool.tool.creator) + ", " + rec.topTool.posts + " posts, " + rec.topTool.avg.toFixed(1) + " stars", rec.topTool.tool.poster || rec.topTool.tool.after) : "") +
      "</div></section>" +
      "</div>";

    AH.hydrateLazy(root);
  };

  // ---------------------------------------------------------------- CREATOR
  V.creator = function (root, params) {
    const name = decodeURIComponent(params.name || "");
    const isYou = name === "You";
    const authored = AH.filterFeed({ author: name, sort: "top" });
    const ownedTools = isYou ? [] : AH.toolsList.filter((t) => t.creator === name);
    // A pure tool creator has no posts of their own. Show the results built with their tools instead.
    const ownedIds = new Set(ownedTools.map((t) => t.id));
    const toolWorks = ownedIds.size && !authored.length ? AH.filterFeed({ sort: "top" }).filter((it) => ownedIds.has(it.toolId)) : [];
    const items = authored.length ? authored : toolWorks;
    const isBuilder = !authored.length && ownedTools.length > 0;
    AH.postOrder = items.map((it) => it.id);
    const sum = authored.length || isYou ? AH.creatorSummary(name) : (AH.creatorTable(items)[0] || { points: 0, likes: 0, posts: 0, avg: 0 });
    const level = sum.level || AH.levelOfPoints(sum.points || 0);
    const allBoard = AH.leaderboard("all");
    const myRank = (allBoard.find((c) => c.name === name) || {}).rank;
    const liked = !!AH.state.follows[name];
    const tags = specTags(name, "all", isBuilder);

    root.innerHTML =
      '<div class="u-head u-compact">' + AH.avatarHTML(name, "xl") +
      '<div class="u-id"><h1>' + esc(name) + "</h1>" +
      '<div class="badgerow">' +
      (tags.length ? '<span class="spec-pill">' + esc(tags.join(" · ")) + "</span>" : "") +
      '<span class="badge-pill">' + icon("bolt", "sm") + "Level " + (isYou ? AH.levelOfPoints(AH.state.xp * 2) : level) + "</span>" +
      (myRank ? '<span class="badge-pill">' + icon("trophy", "sm") + "All time #" + myRank + "</span>" : "") +
      (!isBuilder && sum.posts > 0 && sum.posts <= 3 ? '<span class="badge-pill">' + icon("sparkle", "sm") + "Newcomer</span>" : "") +
      (sum.avg >= 4.6 && sum.posts > 0 ? '<span class="badge-pill">' + icon("star", "sm") + "Top rated</span>" : "") +
      "</div>" +
      '<div class="ustats">' +
      '<span class="ustat"><b>' + (isYou ? AH.state.xp : (sum.points || 0).toLocaleString("en-US")) + "</b>" + (isYou ? "XP" : "points") + "</span>" +
      '<span class="ustat"><b>' + sum.posts + "</b>" + (isBuilder ? "works" : "posts") + "</span>" +
      '<span class="ustat"><b>' + AH.fmtNum(sum.likes) + "</b>likes</span>" +
      '<span class="ustat"><b>' + (sum.avg ? sum.avg.toFixed(1) : "-") + "</b>avg stars</span>" +
      "</div></div>" +
      '<div class="u-act">' +
      (isYou ? (items.length ? '<a class="btn white" href="#/publish">Publish your work</a>' : "")
        : '<button class="btn" type="button" id="inquireBtn">' + icon("arrowRight", "sm") + "Request a shoot (demo)</button>" +
          '<button class="btn ' + (liked ? "" : "white") + '" type="button" id="followBtn">' + (liked ? "Following" : "Follow") + "</button>") +
      "</div></div>" +
      (items.length
        ? '<div class="fcols" id="fcols">' + items.map((it) => fcardHTML(it)).join("") + "</div>"
        : '<div class="empty"><h3>' + (isYou ? "You have not published yet" : "Nothing published yet") + "</h3><p>Try a tool with the example, then publish your result to the feed.</p>" +
          (isYou ? '<a class="btn white" href="#/publish">Publish your work</a>' : "") + "</div>");

    bindFeed(root);
    AH.hydrateLazy(root);
    const fb = root.querySelector("#followBtn");
    if (fb) fb.addEventListener("click", () => { const on = AH.toggleFollow(name); fb.textContent = on ? "Following" : "Follow"; fb.classList.toggle("white", !on); AH.toast(on ? "Following " + name : "Unfollowed " + name, "users"); });
    const iq = root.querySelector("#inquireBtn");
    if (iq) iq.addEventListener("click", () => openInquiry(name));
  };

  // ---------------------------------------------------------------- PUBLISH
  V.publish = function (root) {
    const q = AH.query();
    const firstTool = q.tool && AH.tool(q.tool) ? q.tool : (Object.keys(AH.state.generates).pop() || "model-true");
    const st = { toolId: firstTool, kind: "", media: null, assets: null, name: "", title: "", busy: false };
    // coming from a tool page: the result is already attached
    if (q.from === "result" && AH.draft && AH.draft.toolId === firstTool) Object.assign(st, { kind: AH.draft.kind, media: AH.draft.media, name: AH.draft.name, title: AH.draft.title || "", assets: AH.draft.assets || null });
    const ready = () => !!(st.media || st.assets);
    const clear = () => Object.assign(st, { kind: "", media: null, assets: null, name: "" });

    function buildPost() {
      const post = { kind: st.kind, toolId: st.toolId, title: st.title.trim() || "Untitled listing", media: st.media };
      if (st.assets) Object.assign(post, { count: st.assets.length, assets: st.assets.map((f, i) => ({ id: "mine-" + i, kind: "photo", toolId: f.toolId || st.toolId, src: f.url, poster: f.url })) });
      return post;
    }
    function previewHTML() {
      if (!ready()) return '<div class="pub-empty">Your post shows up here</div>';
      return fcardHTML(Object.assign({ id: "preview", mine: true, author: "You", likes: 0, rating: 0, ratingCount: 0, publishedAt: new Date(AH.DEMO_NOW).toISOString() }, buildPost()), { noHover: true });
    }
    async function take(files) {
      const usable = files.filter((f) => /^(image|video)\//.test(f.type));
      if (!usable.length || st.busy) { if (!st.busy) AH.toast("Add a photo or a video", "info"); return; }
      const photos = usable.filter((f) => f.type.indexOf("image/") === 0);
      try {
        if (photos.length > 1) {
          const read = [];
          for (const f of photos) read.push(await AH.readPhoto(f));
          clear(); Object.assign(st, { kind: "shoot", assets: read, name: read.length + " photos" });
        } else {
          const f = await AH.readFile(usable[0]);
          clear(); Object.assign(st, { kind: f.kind, name: f.name, media: f.kind === "video" ? { src: f.url, poster: f.poster, dur: f.dur, tl: null, inputs: [] } : { src: f.url, inputs: [] } });
        }
      } catch (e) { AH.toast(e.message, "info"); return; }
      if (root.contains(drop())) render();
    }
    const drop = () => root.querySelector("#drop");

    function render() {
      const t = AH.tool(st.toolId), bonus = AH.challenge.has(t.id) && !AH.challenge.done();
      // photos shared from a listing each keep the tool that made them
      const own = st.assets && st.assets[0].toolId ? Array.from(new Set(st.assets.map((x) => AH.tool(x.toolId).title))) : null;
      root.innerHTML =
        '<h1 class="display">Publish to the Live Feed</h1>' +
        '<div class="pub-grid"><div class="card pub-card">' +
        '<div class="field"><span class="flabel">Your result</span><button class="drop" type="button" id="drop">' + icon(ready() ? "check" : "upload") +
        "<b>" + (ready() ? esc(st.name) : "Add a photo or a video") + "</b><span>" + (ready() ? "Use a different file" : "Pick several photos to post a whole shoot.") + "</span></button>" +
        (ready() ? "" : '<button class="linkish" type="button" id="useExample">Use the example result</button>') +
        '<input type="file" id="pubFile" hidden accept="image/*,video/*" multiple></div>' +
        '<div class="field"><span class="flabel">Made with</span>' + (own ? '<p class="pub-tools">' + esc(own.join(", ")) + "</p></div>" : '<button class="toolcard2" type="button" id="pickTool">' +
        '<span class="tc-thumb"><img src="' + esc(t.poster || t.after || "") + '" alt=""></span><span><b>' + esc(t.title) + "</b><span>by " + esc(t.creator) + "</span></span>" + icon("chevronDown", "sm") + "</button></div>") +
        '<div class="field"><label class="flabel" for="pubTitle">Listing name</label><input class="inp" id="pubTitle" maxlength="48" placeholder="The Dune House" value="' + esc(st.title) + '"></div>' +
        '<button class="btn white big" type="button" id="publishBtn"' + (ready() ? "" : " disabled") + ">" + (ready() ? "Publish" : "Add a result first") + "</button>" +
        '<p class="pub-note">' + (bonus ? "Counts for tonight's challenge: +" + (25 + AH.challenge.xp) + " XP. " : "+25 XP. ") + "In this demo, posts are saved in your browser only.</p></div>" +
        '<div class="pub-preview" id="pubPreview" inert>' + previewHTML() + "</div></div>";

      const file = root.querySelector("#pubFile");
      drop().addEventListener("click", () => file.click());
      file.addEventListener("change", () => { if (file.files.length) take(Array.from(file.files)); });
      AH.dropZone(drop(), take);
      if (!own) root.querySelector("#pickTool").addEventListener("click", () => AH.openSheet({
        title: "Pick a tool", searchable: "Search tools",
        options: AH.toolsList.map((x) => ({ label: x.title, sub: AH.KIND_SINGULAR[x.kind] + ", by " + x.creator, value: x.id, active: x.id === st.toolId })),
        // a result carried over from a tool belongs to that tool, an uploaded file does not
        onPick: (o) => { if (o.value !== st.toolId && st.media && (st.media.sim || st.media.example || (AH.draft && st.media === AH.draft.media))) clear(); st.toolId = o.value; render(); },
      }));
      const ex = root.querySelector("#useExample");
      if (ex) ex.addEventListener("click", () => {
        const s = t.sample || {}, video = t.kind === "video" || t.kind === "templates";
        Object.assign(st, {
          kind: video ? "video" : "photo", name: "The example result",
          media: video ? { src: t.video, poster: t.poster, dur: s.duration || 0, tl: s.timeline || null, inputs: s.inputs || [], example: true }
            : { src: t.after || t.poster, inputs: t.before && t.before !== t.after ? [{ src: t.before }] : [], example: true },
        });
        render();
      });
      const title = root.querySelector("#pubTitle");
      title.addEventListener("input", () => { st.title = title.value; root.querySelector("#pubPreview").innerHTML = previewHTML(); });
      const btn = root.querySelector("#publishBtn");
      btn.addEventListener("click", async () => {
        if (!ready() || st.busy) return;
        st.busy = true; btn.disabled = true; btn.textContent = "Publishing";
        const post = buildPost(), done = await AH.addMyPost(post);
        AH.draft = null;
        // the feed draws first, so closing the moment shows the new post at the top
        window.addEventListener("hashchange", () => posted(AH.feedItem(post.id), done), { once: true });
        location.hash = "#/feed?time=today&sort=new";
      });
    }
    render();
  };

  // The moment after Publish: the picture resolves out of bits, the XP counts up, and the next step is one tap.
  function posted(post, done) {
    const level = (xp) => AH.levelOfPoints(xp * 2), xp = AH.state.xp, lv = level(xp);
    let from = xp, to = xp; // the XP range of this level
    while (from > 0 && level(from - 1) === lv) from--;
    while (level(to) === lv) to++;
    const pct = (n) => Math.max(0, Math.min(1, (n - from) / (to - from)));
    const dlg = document.createElement("dialog");
    dlg.className = "moment";
    dlg.setAttribute("aria-label", "Posted to the Live Feed");
    dlg.innerHTML = '<div class="mo-pic"><img src="' + esc(post.kind === "video" && !post.media.poster ? AH.tool(post.toolId).poster : AH.mediaThumb(post).src) + '" alt="Your post"></div>' +
      "<h2>Posted to the Live Feed</h2>" +
      '<div class="mo-xp"><b>+' + done.xp + " XP</b><span>" + (level(xp - done.xp) < lv ? "You reached Level " + lv : to - xp + " XP to Level " + (lv + 1)) + "</span></div>" +
      '<div class="mo-bar"><i style="transform:scaleX(' + pct(xp) + ')"></i></div>' +
      (done.entered ? "<p>You are in tonight's challenge.</p>" : "") +
      (done.kept ? "" : "<p>Your browser could not store the file, so this post lasts until you close the tab.</p>") +
      '<div class="mo-act"><button class="btn white" type="button" data-see autofocus>See it in the feed</button><button class="btn" type="button" data-mshare>' + icon("share", "sm") + "Share</button></div>" +
      '<div class="toasts" role="status"></div>';
    document.body.appendChild(dlg);
    const leave = () => dlg.close();
    window.addEventListener("hashchange", leave);
    dlg.addEventListener("close", () => { window.removeEventListener("hashchange", leave); dlg.remove(); });
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-see]")) leave(); });
    dlg.querySelector("[data-mshare]").addEventListener("click", () => sharePost(post));
    dlg.showModal();
    const pic = dlg.querySelector(".mo-pic");
    AH.bits(pic, {}).settle(pic.firstChild.src);
    if (AH.still()) return;
    const n = dlg.querySelector(".mo-xp b"), bar = dlg.querySelector(".mo-bar i"), t0 = performance.now() + 500;
    const count = (t) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 900)), e = 1 - Math.pow(1 - k, 3);
      n.textContent = "+" + Math.round(done.xp * e) + " XP";
      bar.style.transform = "scaleX(" + pct(xp - done.xp * (1 - e)) + ")";
      if (k < 1 && dlg.isConnected) requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
  }

  // ---------------------------------------------------------------- NOTES
  V.notes = function (root) {
    const few = AH.tool("clip-five-shot-sunlit-architecture-montage"), dusk = AH.tool("model-twilight-purple");
    const ext = (n, u) => '<a href="' + u + '" target="_blank" rel="noopener noreferrer" aria-label="' + n + ' (opens in a new tab)">' + n + "</a>";
    const trade = (h, chose, skipped) => '<div class="ncard"><h3>' + h + '</h3><dl class="tr"><dt>Chose</dt><dd>' + chose + "</dd><dt>Skipped</dt><dd>" + skipped + "</dd></dl></div>";
    const why = (h, t) => '<div class="ncard"><h3>' + h + "</h3><p>" + t + "</p></div>";
    const metric = (h, t, goal) => "<li><h3>" + h + "</h3><p>" + t + "</p><small>Brief: " + goal + "</small></li>";
    const row = (h, demo, prod) => '<tr role="row"><th scope="row" role="rowheader">' + h + '</th><td role="cell">' + demo + '</td><td role="cell">' + prod + "</td></tr>";
    root.innerHTML =
      '<div class="notes">' +
      '<header class="notes-hero"><div><h1>From an Instagram tap to a finished listing</h1>' +
      '<p class="lede" style="font-size:16px">Tool pages that show what to upload, and a feed people come back to.</p>' +
      '<div class="ncta"><a class="btn white" href="#/t/' + few.id + '">Open Five Shot</a><a class="btn" href="#/feed">Open the feed</a></div></div>' +
      '<figure><div class="nh-pic"><img src="' + dusk.after + '" alt="A house at dusk with its lights on"></div>' +
      '<figcaption>AutoHDR\'s code-to-house idea, now the loading state. <button class="linkish" type="button" id="replay">Play again</button></figcaption></figure></header>' +
      '<div class="credit"><div class="cid"><b>Chanwoo (Joshua) Kim</b><span class="ctitle">Product &amp; UX Designer &middot; M.A. Human Experience Design &amp; Interactions (CSULB)</span></div>' +
      '<p class="cbio">Built and shipped in plain HTML, CSS, and JS. In production I design and build real operational workflows end to end, from order automation tools to user-facing web apps, not just static Figma frames.</p>' +
      '<span class="clinks">' +
      ext("joshuakim.studio", "https://joshuakim.studio") + ext("LinkedIn", "https://www.linkedin.com/in/joshuakim-uiux") + ext("GitHub", "https://github.com/joshuakim-studio") + "</span></div>" +

      '<section class="nsec"><h2>Why these decisions</h2>' +
      '<div class="ncols two">' +
      why("One creation bar, four kinds of work", "Someone with 30 listing photos and someone who tapped an ad both start here. Add a photo and it is in the tool, with the price on the button and no account wall.") +
      why("Fixes chain on one photo", "Brighten it, then turn it to dusk. Each result is a version of the same photo, and Before is always the photo as it was shot.") +
      why("A whole listing in one batch", "Up to 50 photos take one look. The button shows the total, the batch stops at your balance, and everything downloads as one ZIP.") +
      why("Leaderboard inside Feed", "The 2-1-3 podium ranks by Recreates and reads 1-2-3 by keyboard. Four spotlight roles keep newcomers and tool creators in view, and clients can browse real work.") +
      "</div></section>" +

      '<section class="nsec"><h2>Key trade-offs</h2>' +
      '<div class="demo-strip" role="img" aria-label="The five example photos in Five Shot with the time each one appears">' + few.sample.timeline.map(([i, from]) => '<div class="seg-d" style="background-image:url(' + few.sample.inputs[i].src + ')"><span>' + (i + 1) + "</span><em>" + AH.fmtCue(from, few.sample.duration) + "</em></div>").join("") + "</div>" +
      '<div class="ncols">' +
      trade("Example slots, not blank dropzones", "An example photo in every slot shows what to shoot.", "An empty dropzone. Cleaner, but it never says what goes where.") +
      trade("Two window shots, two hints", "Shots 2 and 3 say how they differ, and cut times show tenths.", "Shared wording and whole seconds. Different shots looked the same.") +
      trade("Room for a face cam", "On a 390 x 844 phone, the space beside the title stays clear for creators on camera.", "A description there. The playing example covers it.") +
      "</div></section>" +

      '<section class="nsec"><h2>Production metrics and next actions</h2>' +
      '<ul class="nmetrics">' +
      metric("First-visit Try It conversion", "New visitors who run the example or add a photo. If visitors bounce before switching looks, test 1-click preset autoplay vs. static comparison.", "easy to start") +
      metric("Five Shot completion", "People who start and fill all five slots, with drop-off by slot. If drop-off spikes on slots 2 or 3, test shot-angle guidance and auto-reordering.", "clear inputs") +
      metric("Recreate click-through", "Post views that lead to a tap on Recreate. If feed views rarely convert to Recreate, move the CTA above the fold on mobile post modals.", "feed leads to tools") +
      metric("D7 return and first-post response", "Newcomers back on day 7, and first posts that get a like or rating inside 24h. If not, surface zero-response posts in Newcomer Pick.", "daily return") +
      "</ul></section>" +

      '<section class="nsec"><h2>First 30 days at AutoHDR</h2>' +
      '<div class="ncols">' +
      why("Week 1", "Instrument the real funnel (ad click to first render, Five Shot drop-off by slot, Recreate rate).") +
      why("Week 2", "Ship real mobile camera/upload UX and async render states (progress, retry, failure recovery).") +
      why("Week 3-4", "Replace client-side demo scoring with server-side Recreates, anti-gaming checks, and creator booking inquiries.") +
      "</div></section>" +

      '<section class="nsec"><h2>Demo and production</h2>' +
      '<table class="nbound" role="table"><thead role="rowgroup"><tr role="row"><td role="cell"></td><th scope="col" role="columnheader">This demo</th><th scope="col" role="columnheader">In production</th></tr></thead><tbody role="rowgroup">' +
      row("Rendering", "Short timer, browser preview", "Async queue with progress, retry and failed states") +
      row("Uploads", "Stay in this browser, unmoderated", "Moderated before they go public") +
      row("Leaderboard", "Scored in the browser", "Server-side scores, rate limits and fake-vote checks") +
      row("Rewards", "Hall of Fame marks the all-time top 3", "Proposal: last week's number 1 moves to Hall of Fame, and top creators earn featured placement and credits") +
      "</tbody></table>" +
      '<p class="nfine">Sample data: three newcomer names, some ratings, feed dates. Recreates are estimated from sample likes and ratings. Plain HTML, CSS and JavaScript.</p></section>' +
      "</div>";
    const pic = root.querySelector(".nh-pic");
    const play = () => AH.bits(pic, { from: dusk.before }).settle(dusk.after);
    root.querySelector("#replay").addEventListener("click", play);
    root.querySelector("#replay").hidden = AH.still();
    play();
  };
})();
