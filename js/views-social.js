/* Views: Live Feed, post modal, Leaders, Creator, Publish, Design Notes. */
(function () {
  const AH = window.AH;
  const esc = AH.esc;
  const icon = AH.icon;
  const V = (AH.views = AH.views || {});

  const KIND_BADGE = { photo: "Photo", video: "Video", shoot: "Shoot" };

  // ---------------------------------------------------------------- feed card
  function fcardHTML(it, opts) {
    opts = opts || {};
    const t = it.toolId ? AH.tool(it.toolId) : null;
    const rating = AH.ratingOf(it);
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
        '<button class="fopen" data-open="' + esc(it.id) + '" aria-label="Open shoot">' +
        '<div class="fcollage">' + assets.map((a) => '<img src="' + esc(a.poster || a.src) + '" alt="" loading="lazy">').join("") + "</div>" +
        '<span class="more">' + (it.count || assets.length) + " photos · " + nPhoto + " stills" + (nVid ? " · " + nVid + " clip" + (nVid > 1 ? "s" : "") : "") + "</span></button>" +
        '<span class="fbadge">' + icon("layers", "sm") + "Shoot</span>" +
        (win ? '<span class="fbadge win">' + icon("crown", "sm") + "Weekly #1</span>" : isNew ? '<span class="fbadge new">New today</span>' : "") +
        "</div>";
    } else if (it.kind === "video") {
      const m = it.media || {};
      const dur = (m.dur || 0);
      mediaHTML = '<div class="fmedia" data-media data-id="' + esc(it.id) + '">' +
        '<button class="fopen" data-open="' + esc(it.id) + '" aria-label="Open video">' +
        '<img class="fimg" src="' + esc(m.poster || m.src) + '" alt="' + esc(it.title) + '" loading="lazy">' +
        '<span class="fplay">' + icon("play") + "</span></button>" +
        (opts.noHover ? "" : '<video muted loop playsinline preload="none" data-hover-src="' + esc(m.src) + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;pointer-events:none"></video>') +
        '<span class="fbadge">' + icon("video", "sm") + "Video</span>" +
        (it.mine ? '<span class="fbadge new">Your post</span>' : win ? '<span class="fbadge win">' + icon("crown", "sm") + "Weekly #1</span>" : isNew ? '<span class="fbadge new">New today</span>' : "") +
        '<span class="fdur">' + AH.fmtDur(dur) + "</span>" +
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
      ? '<a class="ftool" href="#/post/' + encodeURIComponent(it.id) + '">Shoot · ' + (function () { const n = it.assets ? new Set(it.assets.map((a) => a.toolId)).size : 0; return n + " tool" + (n === 1 ? "" : "s") + " used"; })() + "</a>"
      : t ? '<a class="ftool" href="#/t/' + encodeURIComponent(t.id) + '">made with <b>' + esc(t.title) + "</b> · by " + esc(t.creator) + "</a>" : "";

    const recreateHref = it.kind === "shoot"
      ? (function () {
          const a = (it.assets || [])[0];
          return a ? "#/t/" + encodeURIComponent(a.toolId) + "?recreate=" + encodeURIComponent(a.id) : "#/feed";
        })()
      : "#/t/" + encodeURIComponent(it.toolId) + "?recreate=" + encodeURIComponent(it.id);

    return '<article class="fcard" data-card="' + esc(it.id) + '">' + mediaHTML +
      '<div class="finfo">' +
      '<div class="frow1">' +
      '<a class="fauthor" href="#/u/' + encodeURIComponent(it.author) + '">' + AH.avatarHTML(it.author) + '<span class="nm">' + esc(it.author) + '</span>' +
      (it.mine ? "" : '<span class="lvl">Lv ' + AH.levelFor(it.author) + "</span>") + "</a>" +
      '<span class="frating">' + icon("star", "sm") + "<span>" + rating.toFixed(1) + " <em>(" + rcount + ")</em></span></span>" +
      "</div>" +
      toolLine +
      '<div class="factions">' +
      '<button class="act like ' + (liked ? "on" : "") + '" type="button" data-like="' + esc(it.id) + '" aria-label="Like">' + icon("heart", "sm") + "<span>" + AH.fmtNum(AH.likesOf(it)) + "</span></button>" +
      '<button class="act save ' + (saved ? "on" : "") + '" type="button" data-save="' + esc(it.id) + '" aria-label="Save">' + icon("bookmark", "sm") + "</button>" +
      '<button class="act" type="button" data-share="' + esc(it.id) + '" aria-label="Share">' + icon("share", "sm") + "</button>" +
      '<a class="act recreate" href="' + recreateHref + '">' + icon("wand", "sm") + "Recreate</a>" +
      "</div></div></article>";
  }
  AH.fcardHTML = fcardHTML;

  function bindFeed(root) {
    root.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      location.hash = "#/post/" + encodeURIComponent(b.dataset.open);
    }));
    root.querySelectorAll("[data-like]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const id = b.dataset.like;
      const on = AH.toggleLike(id);
      b.classList.toggle("on", on);
      const it = AH.feedItem(id);
      b.querySelector("span").textContent = AH.fmtNum(AH.likesOf(it));
    }));
    root.querySelectorAll("[data-save]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const on = AH.toggleSave(b.dataset.save);
      b.classList.toggle("on", on);
      AH.toast(on ? "Saved to your collection" : "Removed from saved", "check");
    }));
    root.querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const url = location.href.split("#")[0] + "#/post/" + b.dataset.share;
      AH.copyText(url).then(() => AH.toast("Post link copied", "check"));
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
  V.feed = function (root, params) {
    const q = AH.query();
    const kind = ["all", "photo", "video", "shoot"].includes(q.kind) ? q.kind : "all";
    const time = ["today", "week", "month", "all"].includes(q.time) ? q.time : "week";
    const rating = q.rating || "any";
    const toolId = q.tool || "";
    const sort = ["top", "loved", "new"].includes(q.sort) ? q.sort : "top";
    const fresh = q.fresh === "1";
    const tool = toolId ? AH.tool(toolId) : null;
    const href = (ov) => "#/feed" + AH.param(Object.assign({ kind, time, rating, tool: toolId, sort, fresh: fresh ? "1" : "", q: q.q || "" }, ov || {}));

    const items = AH.filterFeed({ kind, time, rating, tool: toolId, sort, fresh, q: q.q || "" });
    const weekly = AH.filterFeed({ time: "week", sort: "top" });
    const topWeek = weekly[0];
    const todayItems = AH.filterFeed({ time: "today", sort: "rising" });
    const rising = todayItems.filter((x) => x.id !== (topWeek && topWeek.id)).slice(0, 2);
    const showSpot = !toolId && rating === "any" && !fresh && kind === "all" && !q.q;
    const leaders = AH.leaderboard("week");
    const cd = AH.countdown();

    const fbtn = (label, value, active, ic) => '<button class="fbtn ' + (active ? "on" : "") + '" type="button" data-filter="' + esc(label) + '">' + (ic ? icon(ic, "sm") : "") + "<span>" + esc(value) + "</span>" + icon("chevronDown", "sm") + "</button>";

    let spotHTML = "";
    if (showSpot && topWeek) {
      const tm = AH.mediaThumb(topWeek);
      const tt = topWeek.toolId ? AH.tool(topWeek.toolId) : null;
      spotHTML = '<section class="spotlight" aria-label="Weekly spotlight">' +
        '<div class="spot-main" data-open="' + esc(topWeek.id) + '" role="button" tabindex="0">' +
        '<img class="spot-bg" src="' + esc(tm.src) + '" alt="">' +
        '<div class="spot-grad"></div>' +
        '<div class="spot-body">' +
        '<span class="spot-kicker">' + icon("crown", "sm") + "Weekly #1 · locks in " + cd.text + '</span>' +
        "<h2>" + esc(topWeek.kind === "shoot" ? topWeek.title : (tt ? tt.title : topWeek.title)) + "</h2>" +
        '<div class="spot-meta">' + AH.avatarHTML(topWeek.author) + "<span>" + esc(topWeek.author) + " · " + esc(topWeek.title) + " · " + AH.likesOf(topWeek).toLocaleString("en-US") + " likes · " + AH.ratingOf(topWeek).toFixed(1) + " stars</span></div>" +
        '<div class="spot-actions">' +
        (topWeek.kind === "shoot"
          ? '<a class="btn primary sm" href="#/post/' + encodeURIComponent(topWeek.id) + '">' + icon("eye", "sm") + "Open shoot</a>"
          : '<a class="btn primary sm" href="#/t/' + encodeURIComponent(topWeek.toolId) + '?recreate=' + encodeURIComponent(topWeek.id) + '">' + icon("wand", "sm") + "Recreate</a>") +
        '<button class="btn sm" type="button" data-open="' + esc(topWeek.id) + '">View details</button>' +
        "</div></div></div>" +
        '<div class="spot-side">' +
        (rising.length ? rising.map((r) => {
          const th = AH.mediaThumb(r);
          const rt = r.toolId ? AH.tool(r.toolId) : null;
          return '<button class="spot-mini" type="button" data-open="' + esc(r.id) + '">' +
            '<span class="sm-thumb"><img src="' + esc(th.src) + '" alt=""></span>' +
            '<span><span class="sm-k">' + icon("sparkle", "sm") + "Fresh today</span>" +
            "<h3>" + esc(rt ? rt.title : r.title) + "</h3>" +
            "<p>" + esc(r.author) + " · " + AH.ratingOf(r).toFixed(1) + " stars · " + AH.timeAgo(r.publishedAt) + "</p></span></button>";
        }).join("") : '<div class="spot-mini"><span class="sm-thumb"></span><span><span class="sm-k">Fresh today</span><h3>Nothing new yet</h3><p>Post the first result of the day.</p></span></div>') +
        "</div></section>";
    }

    const activeChips = [];
    if (tool) activeChips.push('<a class="chip mint" href="' + href({ tool: "" }) + '">Tool: ' + esc(tool.title) + " " + icon("close", "sm") + "</a>");
    if (rating !== "any") activeChips.push('<a class="chip mint" href="' + href({ rating: "any" }) + '">Rated ' + esc(rating) + "+ " + icon("close", "sm") + "</a>");
    if (fresh) activeChips.push('<a class="chip mint" href="' + href({ fresh: "" }) + '">Fresh today ' + icon("close", "sm") + "</a>");
    if (time !== "week") activeChips.push('<a class="chip" href="' + href({ time: "week" }) + '">' + AH.WINDOW_LABEL[time] + " · back to this week</a>");

    const railHTML =
      '<aside class="rail">' +
      '<div class="railcard"><h3>This week\'s leaders <a href="#/leaders">All →</a></h3>' +
      '<div class="sub">Awards lock in <span class="cd">' + cd.text + "</span></div>" +
      leaders.slice(0, 5).map((c, i) => '<a class="rrow" href="#/u/' + encodeURIComponent(c.name) + '">' +
        '<span class="rrank">' + (i + 1) + "</span>" + (i === 0 ? icon("crown", "sm") : "") + AH.avatarHTML(c.name) +
        '<span class="rname">' + esc(c.name) + '</span><span class="rpts">' + c.points.toLocaleString("en-US") + "</span></a>").join("") +
      "</div>" +
      '<div class="daily"><span class="k">' + icon("moon", "sm") + "Tonight's challenge</span>" +
      "<h4>Golden hour exteriors</h4>" +
      "<p>Post an exterior with a twilight or sunset look before midnight. Every entry gets +30 XP and a spot in tonight's feed.</p>" +
      '<div class="row"><a class="btn xs white" href="#/t/preset-pink-silk">Make one</a><a href="' + href({ time: "today", sort: "new", fresh: "" }) + '" style="color:var(--soft);font-size:12px;text-decoration:none">See today\'s entries →</a></div></div>' +
      '<div class="railcard"><div class="you-card">' + AH.avatarHTML("Joshua Kim", "me") +
      "<div><b>Joshua · Lv " + AH.levelOfPoints(AH.state.xp * 2) + "</b><span>" + AH.state.xp + " XP · " + AH.state.myPosts.length + " post" + (AH.state.myPosts.length === 1 ? "" : "s") + " · " + AH.state.streak + " day streak</span></div></div>" +
      '<div style="margin-top:10px"><a class="btn sm white" href="#/publish" style="width:100%">' + icon("plus", "sm") + "Publish your work</a></div></div>" +
      "</aside>";

    root.innerHTML =
      '<div class="feed-head"><div><h1>Live Feed</h1><p class="lede">Real results from the community. Rate them, save them, then make them yours.</p></div>' +
      '<a class="btn white" href="#/publish">' + icon("plus", "sm") + "Publish your work</a></div>" +

      '<div class="feed-controls">' +
      '<div class="seg" role="tablist" aria-label="Feed type">' +
      '<a href="' + href({ kind: "all" }) + '" class="' + (kind === "all" ? "active" : "") + '">All</a>' +
      '<a href="' + href({ kind: "photo" }) + '" class="' + (kind === "photo" ? "active" : "") + '">Photos</a>' +
      '<a href="' + href({ kind: "video" }) + '" class="' + (kind === "video" ? "active" : "") + '">Videos</a>' +
      '<a href="' + href({ kind: "shoot" }) + '" class="' + (kind === "shoot" ? "active" : "") + '">Shoots</a>' +
      "</div>" +
      '<div class="filters">' +
      '<button class="fbtn ' + (fresh ? "on" : "") + '" type="button" data-fresh="1">' + icon("bolt", "sm") + "Fresh</button>" +
      fbtn("time", AH.WINDOW_LABEL[time], time !== "week", "clock") +
      fbtn("rating", rating === "any" ? "Any rating" : rating + "+ stars", rating !== "any") +
      fbtn("tool", tool ? tool.title.slice(0, 22) + (tool.title.length > 22 ? "…" : "") : "All tools", !!tool) +
      fbtn("sort", sort === "top" ? "Top rated" : sort === "loved" ? "Most loved" : "Newest", sort !== "top", "sort") +
      "</div></div>" +

      (activeChips.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:-6px 0 14px">' + activeChips.join("") + "</div>" : "") +
      spotHTML +
      '<div class="feed-layout">' +
      '<div class="feed-grid">' +
      (items.length
        ? '<div class="fcols" id="fcols">' + items.map((it, i) => fcardHTML(it, { win: showSpot && topWeek && it.id === topWeek.id && sort === "top", isNew: false })).join("") + "</div>"
        : '<div class="empty"><h3>Nothing here yet</h3><p>Try a wider time range, or be the first to post with these filters.</p><a class="btn primary" href="#/publish">' + icon("plus", "sm") + "Publish your work</a> <a class=\"btn\" href=\"#/feed\">Reset filters</a></div>") +
      "</div>" +
      railHTML +
      "</div>";

    bindFeed(root);
    AH.hydrateLazy(root);

    // filter sheet buttons
    root.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => {
      const which = b.dataset.filter;
      let options = [], title = "", onPick = (o) => { location.hash = href(o.value); };
      if (which === "time") {
        title = "Time range";
        options = ["today", "week", "month", "all"].map((v) => ({ label: AH.WINDOW_LABEL[v], value: { time: v }, active: time === v }));
      } else if (which === "rating") {
        title = "Minimum rating";
        options = [["any", "Any rating"], ["4.5", "4.5 stars and up"], ["4.0", "4.0 stars and up"], ["3.5", "3.5 stars and up"]].map(([v, l]) => ({ label: l, value: { rating: v }, active: rating === v }));
      } else if (which === "sort") {
        title = "Sort by";
        options = [["top", "Top rated"], ["loved", "Most loved"], ["new", "Newest"]].map(([v, l]) => ({ label: l, value: { sort: v }, active: sort === v }));
      } else if (which === "tool") {
        title = "Made with tool";
        onPick = (o) => { location.hash = href({ tool: o.value }); };
        options = [{ label: "All tools", value: "", active: !toolId }].concat(
          AH.toolsList.slice().sort((a, b) => (b.feedCount || 0) - (a.feedCount || 0)).map((t) => ({ label: t.title, sub: AH.KIND_SINGULAR[t.kind] + " · " + (t.feedCount || 0) + " posts", value: t.id, active: toolId === t.id }))
        );
        AH.openSheet({ title, options, searchable: "Search tools", onPick });
        return;
      }
      AH.openSheet({ title, options, onPick });
    }));
    root.querySelectorAll("[data-fresh]").forEach((b) => b.addEventListener("click", () => { location.hash = href({ fresh: fresh ? "" : "1" }); }));
    root.querySelectorAll(".spot-main").forEach((el) => el.addEventListener("click", (e) => {
      if (e.target.closest("a,button")) return;
      location.hash = "#/post/" + encodeURIComponent(el.dataset.open);
    }));
  };

  // ---------------------------------------------------------------- POST OVERLAY
  V.postOverlay = function (postId) {
    const post = AH.feedItem(postId);
    const host = document.getElementById("modal-root");
    if (!post) { host.innerHTML = '<div class="overlay"><div class="sheet-panel"><b>Post not found</b><button class="btn" data-close>Close</button></div></div>'; return; }
    document.body.classList.add("noscroll");
    let sel = 0;
    const isShoot = post.kind === "shoot";
    const assets = isShoot ? (post.assets || []) : [];
    let compareApi = null, playerApi = null;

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
      return AH.playerHTML({ src: m.src, poster: m.poster, timeline: m.timeline, inputs: m.inputs, duration: m.duration });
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
        '<div class="who"><b><a href="#/u/' + encodeURIComponent(post.author) + '" style="text-decoration:none">' + esc(post.author) + '</a></b><span>' + AH.timeAgo(post.publishedAt) + " · " + esc(post.title) + (isShoot ? " · " + post.count + " photos" : "") + "</span></div>" +
        (post.author !== "You" ? '<button class="followbtn ' + (AH.state.follows[post.author] ? "on" : "") + '" type="button" data-follow="' + esc(post.author) + '">' + (AH.state.follows[post.author] ? "Following" : "Follow") + "</button>" : "") +
        "</div>" +
        "<h2>" + esc(t ? t.title : post.title) + "</h2>" +
        '<div class="pstats">' +
        '<span class="chip">' + icon("star", "sm") + AH.ratingOf(it).toFixed(1) + " <span class=\"muted\">(" + AH.ratingCountOf(it) + ")</span></span>" +
        '<span class="chip">' + icon("heart", "sm") + AH.fmtNum(AH.likesOf(it)) + " likes</span>" +
        '<span class="chip">' + icon("clock", "sm") + AH.timeAgo(it.publishedAt) + "</span>" +
        "</div>" +
        '<div class="ratebox"><span>Rate this result</span><span class="starbtns" data-stars="' + esc(it.id) + '">' +
        [1, 2, 3, 4, 5].map((n) => '<button class="starbtn ' + (n <= myRating ? "on" : "") + '" type="button" data-star="' + n + '" aria-label="' + n + ' stars">' + icon("star") + "</button>").join("") +
        "</span></div>" +
        '<div class="factions" style="margin-top:0">' +
        '<button class="act like ' + (liked ? "on" : "") + '" type="button" data-plike>' + icon("heart", "sm") + "<span>" + AH.fmtNum(AH.likesOf(it)) + " Like</span></button>" +
        '<button class="act save ' + (saved ? "on" : "") + '" type="button" data-psave>' + icon("bookmark", "sm") + (saved ? "Saved" : "Save") + "</button>" +
        '<button class="act" type="button" data-pshare>' + icon("share", "sm") + "Share</button>" +
        "</div>" +
        '<a class="btn primary big" href="#/t/' + encodeURIComponent(it.toolId) + "?recreate=" + encodeURIComponent(it.id) + '" data-recreate>' + icon("wand", "sm") + "Recreate this look</a>" +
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
            "<span><b>" + esc(rt ? rt.title : r.title) + "</b><span>" + esc(r.author) + " · " + AH.ratingOf(r).toFixed(1) + " stars</span></span></button>";
        }).join("") + "</div>" : "");
    }

    function render() {
      const it = currentItem();
      host.innerHTML = '<div class="overlay" data-overlay><button class="xclose" type="button" data-close aria-label="Close">' + icon("close") + "</button>" +
        '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(post.title) + '">' +
        '<div class="pmedia" data-pmedia><div class="stage-hold" data-hold>' + mediaHTML(it) + "</div>" + thumbsHTML() + "</div>" +
        '<div class="pinfo" data-pinfo>' + infoHTML(it) + "</div></div></div>";
      const hold = host.querySelector("[data-hold]");
      compareApi = AH.initCompare(hold, { animate: it.kind === "photo" && !(AH.mediaOf(it).before) ? false : true });
      if (it.kind === "video") {
        const m = AH.mediaOf(it);
        playerApi = AH.initPlayer(hold, { timeline: m.timeline, duration: m.duration, onActive: null });
      }
      bindInfo(host, it);
      const thumbs = host.querySelectorAll(".pthumb");
      thumbs.forEach((t) => t.addEventListener("click", () => { sel = Number(t.dataset.asset); render(); }));
      const overlay = host.querySelector("[data-overlay]");
      overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
      host.querySelector("[data-close]").addEventListener("click", close);
      host.querySelectorAll("[data-follow]").forEach((b) => b.addEventListener("click", () => { const on = AH.toggleFollow(b.dataset.follow); b.classList.toggle("on", on); b.textContent = on ? "Following" : "Follow"; AH.toast(on ? "Following " + b.dataset.follow : "Unfollowed", "users"); }));
      AH.hydrateLazy(host);
    }

    function bindInfo(scope, it) {
      scope.querySelectorAll("[data-star]").forEach((b) => b.addEventListener("click", () => {
        const n = Number(b.dataset.star);
        const cur = AH.setRating(it.id, n);
        scope.querySelectorAll("[data-star]").forEach((x) => x.classList.toggle("on", Number(x.dataset.star) <= cur));
        if (cur) AH.toast("Rated " + cur + " star" + (cur > 1 ? "s" : "") + " · thank you", "star");
      }));
      const likeBtn = scope.querySelector("[data-plike]");
      if (likeBtn) likeBtn.addEventListener("click", () => {
        const on = AH.toggleLike(it.id); likeBtn.classList.toggle("on", on);
        likeBtn.querySelector("span").textContent = AH.fmtNum(AH.likesOf(it)) + " Like";
      });
      const saveBtn = scope.querySelector("[data-psave]");
      if (saveBtn) saveBtn.addEventListener("click", () => { const on = AH.toggleSave(it.id); saveBtn.classList.toggle("on", on); saveBtn.innerHTML = icon("bookmark", "sm") + (on ? "Saved" : "Save"); AH.toast(on ? "Saved to your collection" : "Removed from saved", "check"); });
      const shareBtn = scope.querySelector("[data-pshare]");
      if (shareBtn) shareBtn.addEventListener("click", () => AH.copyText(location.href.split("#")[0] + "#/post/" + it.id).then(() => AH.toast("Post link copied", "check")));
      scope.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => { location.hash = "#/post/" + encodeURIComponent(b.dataset.goto); }));
      scope.querySelectorAll(".rel-list [data-asset]").forEach((b) => b.addEventListener("click", () => { sel = Number(b.dataset.asset); render(); }));
      const rec = scope.querySelector("[data-recreate]");
      if (rec) rec.addEventListener("click", () => close(false));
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
    const toolB = AH.toolBoard(range);
    const rec = AH.records();
    const cd = AH.countdown();
    const top3 = table.slice(0, 3);
    const rest = table.slice(3, 12);
    const label = { today: "Today", week: "This week", month: "This month", all: "All time" }[range];

    // newcomers: authors with very few posts overall but active this window
    const allCounts = {};
    AH.feedAll().forEach((it) => { allCounts[it.author] = (allCounts[it.author] || 0) + 1; });
    const newcomers = table.filter((c) => (allCounts[c.name] || 0) <= 3 && c.name !== "You").slice(0, 3);
    const myItems = AH.state.myPosts;
    const myUser = "You";
    const myTable = myItems.length ? AH.creatorTable(AH.feedAll().filter((it) => it.author === myUser))[0] : null;

    root.innerHTML =
      '<div class="lead-head"><div><span class="eyebrow">Recognition</span><h1 class="display" style="margin-top:10px">The Leaders</h1>' +
      '<p class="lede">Points come from likes and ratings on every post in the window. Post, get rated, climb. Weekly awards lock Sunday at 11:59 PM PT.</p></div>' +
      '<div class="lead-cd"><b>Awards lock in</b><span class="cd" style="font-size:20px">' + cd.text + "</span></div></div>" +

      '<div style="margin-top:18px" class="seg">' +
      ["week", "month", "all"].map((r) => '<a href="#/leaders' + AH.param({ range: r }) + '" class="' + (range === r ? "active" : "") + '">' + { week: "This week", month: "This month", all: "All time" }[r] + "</a>").join("") +
      "</div>" +

      '<div class="podium">' +
      [1, 0, 2].map((idx) => {
        const c = top3[idx];
        if (!c) return "<div></div>";
        const th = c.top ? AH.mediaThumb(c.top) : null;
        return '<div class="pod ' + (idx === 0 ? "first" : "") + '">' +
          '<span class="rank">' + (idx + 1) + "</span>" +
          (idx === 0 ? '<span class="pk" style="margin-top:-8px">' + icon("crown", "sm") + "Photographer of the week</span>" : "") +
          AH.avatarHTML(c.name, "xl") +
          '<h3><a href="#/u/' + encodeURIComponent(c.name) + '" style="text-decoration:none">' + esc(c.name) + "</a></h3>" +
          '<div class="pts">' + c.points.toLocaleString("en-US") + " pts</div>" +
          '<div class="sub">' + c.posts + " post" + (c.posts > 1 ? "s" : "") + " · " + c.likes.toLocaleString("en-US") + " likes · " + c.avg.toFixed(1) + " avg stars</div>" +
          (th ? '<a class="topthumb" href="#/post/' + encodeURIComponent(c.top.id) + '"><img src="' + esc(th.src) + '" alt="" loading="lazy"></a>' : "") +
          "</div>";
      }).join("") +
      "</div>" +

      '<div class="lead-grid">' +
      "<div>" +
      '<div class="sec-head" style="margin-bottom:10px"><h2 class="serif" style="font-size:26px">' + label + " leaderboard</h2><span class=\"muted\" style=\"font-size:12px\">" + table.length + " creators competing</span></div>" +
      table.slice(0, 12).map((c) => '<a class="lrow" href="#/u/' + encodeURIComponent(c.name) + '">' +
        '<span class="lr">' + c.rank + "</span>" + AH.avatarHTML(c.name) +
        '<span><span class="ln">' + esc(c.name) + '</span><span class="ls"> · ' + c.posts + " post" + (c.posts > 1 ? "s" : "") + " · " + c.avg.toFixed(1) + " avg</span></span>" +
        '<span class="lpts">' + c.points.toLocaleString("en-US") + "</span>" +
        '<span class="delta ' + (c.delta > 0 ? "up" : c.delta < 0 ? "down" : "flat") + '">' + (c.delta > 0 ? icon("up", "sm") + c.delta : c.delta < 0 ? icon("down", "sm") + Math.abs(c.delta) : c.isNew ? "NEW" : "-") + "</span></a>").join("") +
      (table.length ? "" : '<div class="empty"><h3>No posts in this window yet</h3><p>Switch to All time or publish the first one.</p></div>') +

      '<div class="sec-head" style="margin:26px 0 10px"><h2 class="serif" style="font-size:26px">Newcomer watch</h2><span class="muted" style="font-size:12px">For fresh voices: 3 posts or fewer</span></div>' +
      (newcomers.length ? newcomers.map((c) => '<a class="lrow" href="#/u/' + encodeURIComponent(c.name) + '">' +
        '<span class="lr">' + icon("sparkle", "sm") + "</span>" + AH.avatarHTML(c.name) +
        '<span><span class="ln">' + esc(c.name) + '</span><span class="ls"> · first week on the board</span></span>' +
        '<span class="lpts">' + c.points.toLocaleString("en-US") + "</span>" +
        '<span class="delta up" style="min-width:auto">Rising</span></a>').join("")
        : '<div class="ncard"><p>Every creator with 3 posts or fewer gets a Newcomer badge on their posts and a separate lane here, so a first post can be seen on day one. The top newcomer each week earns a spotlight card in the feed.</p></div>') +
      "</div>" +

      "<div>" +
      '<div class="railcard" style="margin-bottom:14px"><h3>Top tool creators</h3><div class="sub">Ranked by results made with their tools</div>' +
      toolC.slice(0, 5).map((c, i) => '<div class="rrow"><span class="rrank">' + (i + 1) + "</span>" + (i === 0 ? icon("crown", "sm") : "") + AH.avatarHTML(c.name) +
        '<span class="rname">' + esc(c.name) + '</span><span class="rpts">' + c.points.toLocaleString("en-US") + "</span></div>").join("") + "</div>" +
      '<div class="railcard" style="margin-bottom:14px"><h3>Top tools</h3><div class="sub">' + label + "</div>" +
      toolB.slice(0, 5).map((c, i) => '<a class="rrow" href="#/t/' + encodeURIComponent(c.toolId) + '" style="text-decoration:none">' +
        '<span class="rrank">' + (i + 1) + '</span><span class="rname">' + esc(c.tool.title) + '</span><span class="rpts">' + c.posts + " post" + (c.posts > 1 ? "s" : "") + "</span></a>").join("") + "</div>" +
      '<div class="railcard"><h3>Your standing</h3><div class="sub">' + (myItems.length ? "You are on the board" : "You have not posted this week yet") + "</div>" +
      '<div class="you-card">' + AH.avatarHTML("Joshua Kim", "me lg") + "<div><b>Joshua · Lv " + AH.levelOfPoints(AH.state.xp * 2) + "</b><span>" + AH.state.xp + " XP · " + myItems.length + " post" + (myItems.length === 1 ? "" : "s") + (myTable ? " · " + myTable.points.toLocaleString("en-US") + " pts" : "") + "</span></div></div>" +
      '<div style="margin-top:12px"><a class="btn primary sm" href="#/publish" style="width:100%">' + icon("plus", "sm") + "Publish your work</a></div></div>" +
      "</div></div>" +

      '<section style="margin-top:34px"><div class="sec-head"><h2>All time records</h2><span class="muted" style="font-size:12px">Hall of fame</span></div>' +
      '<div class="rec-grid">' +
      (rec.byLikes ? '<a class="rec" style="text-decoration:none" href="#/post/' + encodeURIComponent(rec.byLikes.id) + '"><span class="k">Most loved photo or video</span><b>' + esc(AH.tool(rec.byLikes.toolId) ? AH.tool(rec.byLikes.toolId).title : rec.byLikes.title) + "</b><span>" + esc(rec.byLikes.author) + " · " + AH.likesOf(rec.byLikes).toLocaleString("en-US") + " likes</span>" +
        '<img src="' + esc(AH.mediaThumb(rec.byLikes).src) + '" alt="" loading="lazy"></a>' : "") +
      (rec.byRating ? '<a class="rec" style="text-decoration:none" href="#/post/' + encodeURIComponent(rec.byRating.id) + '"><span class="k">Highest rated result</span><b>' + esc(AH.tool(rec.byRating.toolId) ? AH.tool(rec.byRating.toolId).title : rec.byRating.title) + "</b><span>" + esc(rec.byRating.author) + " · " + AH.ratingOf(rec.byRating).toFixed(1) + " stars</span>" +
        '<img src="' + esc(AH.mediaThumb(rec.byRating).src) + '" alt="" loading="lazy"></a>' : "") +
      (rec.byShoot ? '<a class="rec" style="text-decoration:none" href="#/post/' + encodeURIComponent(rec.byShoot.id) + '"><span class="k">Most loved shoot</span><b>' + esc(rec.byShoot.title) + "</b><span>" + esc(rec.byShoot.author) + " · " + AH.likesOf(rec.byShoot).toLocaleString("en-US") + " likes · " + rec.byShoot.count + " photos</span>" +
        '<img src="' + esc(AH.mediaThumb(rec.byShoot).src) + '" alt="" loading="lazy"></a>' : "") +
      (rec.topTool ? '<a class="rec" style="text-decoration:none" href="#/t/' + encodeURIComponent(rec.topTool.toolId) + '"><span class="k">Tool of all time</span><b>' + esc(rec.topTool.tool.title) + "</b><span>by " + esc(rec.topTool.tool.creator) + " · " + rec.topTool.posts + " posts · " + rec.topTool.avg.toFixed(1) + " stars</span>" +
        '<img src="' + esc(rec.topTool.tool.poster || rec.topTool.tool.after) + '" alt="" loading="lazy"></a>' : "") +
      "</div></section>";

    AH.hydrateLazy(root);
  };

  // ---------------------------------------------------------------- CREATOR
  V.creator = function (root, params) {
    const name = decodeURIComponent(params.name || "");
    const isYou = name === "You";
    const items = AH.filterFeed({ author: name, sort: "top" });
    const sum = AH.creatorSummary(name);
    const allBoard = AH.leaderboard("all");
    const myRank = (allBoard.find((c) => c.name === name) || {}).rank;
    const liked = !!AH.state.follows[name];

    root.innerHTML =
      '<div class="u-head">' + AH.avatarHTML(isYou ? "Joshua Kim" : name, "xl") +
      '<div style="flex:1;min-width:220px"><span class="eyebrow">' + (isYou ? "Your profile" : "Photographer") + '</span><h1 style="margin-top:8px">' + esc(isYou ? "Joshua (You)" : name) + "</h1>" +
      '<div class="badgerow"><span class="badge-pill">' + icon("bolt", "sm") + "Level " + (isYou ? AH.levelOfPoints(AH.state.xp * 2) : sum.level) + "</span>" +
      (myRank ? '<span class="badge-pill">' + icon("trophy", "sm") + "All time #" + myRank + "</span>" : "") +
      (sum.posts > 0 && sum.posts <= 3 ? '<span class="badge-pill">' + icon("sparkle", "sm") + "Newcomer</span>" : "") +
      (sum.avg >= 4.6 && sum.posts > 0 ? '<span class="badge-pill">' + icon("star", "sm") + "Top rated</span>" : "") +
      "</div>" +
      '<div class="ustats">' +
      '<span class="ustat"><b>' + (isYou ? AH.state.xp : sum.points.toLocaleString("en-US")) + "</b>" + (isYou ? "XP" : "points") + "</span>" +
      "<span class=\"ustat\"><b>" + sum.posts + "</b>posts</span>" +
      '<span class="ustat"><b>' + AH.fmtNum(sum.likes) + "</b>likes</span>" +
      '<span class="ustat"><b>' + (sum.avg ? sum.avg.toFixed(1) : "-") + "</b>avg stars</span>" +
      "</div></div>" +
      (isYou ? '<a class="btn primary" href="#/publish">' + icon("plus", "sm") + "Publish</a>" : '<button class="btn ' + (liked ? "white" : "") + '" type="button" id="followBtn">' + (liked ? "Following" : "Follow") + "</button>") +
      "</div>" +
      (items.length
        ? '<div class="fcols" id="fcols">' + items.map((it) => fcardHTML(it)).join("") + "</div>"
        : '<div class="empty"><h3>' + (isYou ? "You have not published yet" : "Nothing published yet") + "</h3><p>Try a tool with the example, then publish your result to the feed.</p>" +
          (isYou ? '<a class="btn primary" href="#/publish">' + icon("plus", "sm") + "Publish your first result</a>" : "") + "</div>");

    bindFeed(root);
    AH.hydrateLazy(root);
    const fb = root.querySelector("#followBtn");
    if (fb) fb.addEventListener("click", () => { const on = AH.toggleFollow(name); fb.textContent = on ? "Following" : "Follow"; fb.classList.toggle("white", on); AH.toast(on ? "Following " + name : "Unfollowed " + name, "users"); });
  };

  // ---------------------------------------------------------------- PUBLISH
  V.publish = function (root) {
    const q = AH.query();
    const firstTool = q.tool && AH.tool(q.tool) ? q.tool : (Object.keys(AH.state.generates)[0] || "model-true");
    const firstDef = AH.tool(firstTool) || {};
    const st = { toolId: firstTool, media: null, mediaKind: (firstDef.kind === "video" || firstDef.kind === "templates") ? "video" : "photo", title: "" };

    function tool() { return AH.tool(st.toolId); }

    function previewHTML() {
      const t = tool();
      if (!t) return "";
      if (st.mediaKind === "shoot" && st.media && st.media.files) {
        const tmpS = {
          id: "preview", kind: "shoot", toolId: t.id, author: "You", title: st.title || t.title, mine: true,
          likes: 0, rating: 5, ratingCount: 1, publishedAt: new Date(AH.DEMO_NOW).toISOString(),
          count: st.media.files.length,
          assets: st.media.files.map((f, i) => ({ id: "pv" + i, kind: "photo", toolId: t.id, src: f.src, poster: f.src })),
          media: null,
        };
        return fcardHTML(tmpS, { noHover: true });
      }
      const tmp = {
        id: "preview", kind: st.mediaKind, toolId: t.id, author: "You", title: st.title || t.title, mine: true,
        likes: 0, rating: 5, ratingCount: 1, publishedAt: new Date(AH.DEMO_NOW).toISOString(),
        media: st.mediaKind === "video"
          ? { src: st.media ? st.media.src : t.video, poster: (st.media && st.media.poster) || t.poster, dur: (t.sample && t.sample.duration) || 0, tl: (t.sample && t.sample.timeline) || [], inputs: (t.sample && t.sample.inputs) || [] }
          : { src: st.media ? st.media.src : (t.after || t.poster), inputs: t.before ? [{ src: t.before }] : [] },
      };
      if (!st.media && !t.poster && !t.after) return '<p class="pub-note">Pick a tool and add a result to see the preview.</p>';
      return fcardHTML(tmp, { noHover: true });
    }

    function render() {
      const t = tool();
      root.innerHTML =
        '<div style="max-width:760px"><span class="eyebrow">Share your work</span><h1 class="display" style="margin-top:10px">Publish to the <em>Live Feed</em></h1>' +
        '<p class="lede">Pick the tool you used, add your result, and post it. Likes and ratings turn into points on the leaderboard.</p></div>' +
        '<div class="pub-grid">' +
        '<div class="card pub-card">' +
        '<div class="field"><label>1 · Tool you used</label>' +
        '<button class="toolcard2" type="button" id="pickTool" style="width:100%">' +
        '<span class="tc-thumb"><img src="' + esc(t.poster || t.after || "") + '" alt=""></span>' +
        '<span><span class="tc-k">' + AH.KIND_SINGULAR[t.kind] + "</span><b>" + esc(t.title) + "</b><span>by " + esc(t.creator) + "</span></span>" +
        icon("chevronDown", "sm") + "</button></div>" +
        '<div class="field"><label>2 · Your result</label>' +
        '<button class="drop" type="button" id="drop">' + icon("upload") +
        "<b>" + (st.media ? esc(st.media.name || (st.media.files ? st.media.files.length + " photos ready" : "File ready")) : "Drop a photo, a video or a whole shoot") + "</b>" +
        "<span>" + (st.media ? "Tap to replace it" : "Pick one file, or several photos to post as one shoot. Files stay on this device.") + "</span></button>" +
        '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn xs" type="button" id="useExample">' + icon("sparkle", "sm") + "Use the example result</button>" +
        (st.media ? '<button class="btn xs ghost" type="button" id="clearMedia">Clear</button>' : "") + "</div>" +
        '<input type="file" id="pubFile" hidden accept="image/*,video/*" multiple></div>' +
        '<div class="field"><label>3 · Title</label><input class="inp" id="pubTitle" maxlength="48" placeholder="Name the property, for example The Dune House" value="' + esc(st.title) + '"></div>' +
        '<button class="btn primary big" type="button" id="publishBtn"' + (st.media ? "" : " disabled") + ">" + icon("sparkle", "sm") + (st.media ? "Publish to Feed" : "Add a result to publish") + "</button>" +
        '<p class="pub-note">Demo: posts are saved in this browser only and appear at the top of the feed as You.</p>' +
        "</div>" +
        '<div><div class="pub-preview" id="pubPreview">' + previewHTML() + "</div>" +
        '<div class="railcard" style="margin-top:14px"><h3 style="font-size:20px">What wins points</h3>' +
        '<ul class="nlist" style="margin:8px 0 0"><li><b>Strong hero shot.</b> Bright, clean, wide.</li><li><b>Credit the tool.</b> People tap Recreate from your post.</li><li><b>Post tonight.</b> Fresh posts get a Fresh today boost.</li></ul></div></div>' +
        "</div>";

      const pick = root.querySelector("#pickTool");
      pick.addEventListener("click", () => {
        AH.openSheet({
          title: "Pick a tool", searchable: "Search tools",
          options: AH.toolsList.map((x) => ({ label: x.title, sub: AH.KIND_SINGULAR[x.kind] + " · by " + x.creator, value: x.id, active: x.id === st.toolId })),
          onPick: (o) => { st.toolId = o.value; st.media = null; const nt = AH.tool(o.value) || {}; st.mediaKind = (nt.kind === "video" || nt.kind === "templates") ? "video" : "photo"; render(); },
        });
      });
      const file = root.querySelector("#pubFile");
      const drop = root.querySelector("#drop");
      drop.addEventListener("click", () => file.click());
      file.addEventListener("change", () => {
        const files = file.files ? Array.from(file.files) : [];
        if (!files.length) return;
        const allPhotos = files.every((f) => f.type.indexOf("image") === 0);
        if (files.length > 1 && allPhotos) {
          st.media = { kind: "shoot", files: files.map((f) => ({ src: URL.createObjectURL(f), name: f.name })) };
          st.mediaKind = "shoot";
        } else {
          const f = files[0];
          st.media = { src: URL.createObjectURL(f), name: f.name, poster: "" };
          st.mediaKind = f.type.indexOf("video") === 0 ? "video" : "photo";
        }
        render();
      });
      root.querySelector("#useExample").addEventListener("click", () => {
        const tt = tool();
        if (tt.kind === "video" || tt.kind === "templates") {
          if (!tt.video) { AH.toast("No example video for this tool yet", "info"); return; }
          st.media = { src: tt.video, name: "Example video", poster: tt.poster };
          st.mediaKind = "video";
        } else {
          st.media = { src: tt.after || tt.poster, name: "Example result", poster: "" };
          st.mediaKind = "photo";
        }
        render();
      });
      const clear = root.querySelector("#clearMedia");
      if (clear) clear.addEventListener("click", () => { st.media = null; render(); });
      const titleInp = root.querySelector("#pubTitle");
      titleInp.addEventListener("input", () => { st.title = titleInp.value; const pv = root.querySelector("#pubPreview"); if (pv) pv.innerHTML = previewHTML(); AH.hydrateLazy(pv); });
      root.querySelector("#publishBtn").addEventListener("click", () => {
        if (!st.media) return;
        const tt = tool();
        let post;
        if (st.mediaKind === "shoot" && st.media && st.media.files) {
          const stamp = Date.now().toString(36);
          post = {
            kind: "shoot", toolId: tt.id, title: st.title.trim() || tt.title,
            count: st.media.files.length,
            assets: st.media.files.map((f, i) => ({ id: "my-" + stamp + "-" + i, kind: "photo", toolId: tt.id, src: f.src, poster: f.src })),
            media: null,
          };
        } else {
          post = {
            kind: st.mediaKind, toolId: tt.id, title: st.title.trim() || tt.title,
            media: st.mediaKind === "video"
              ? { src: st.media.src, poster: st.media.poster || tt.poster || "", dur: (tt.sample && tt.sample.duration) || 0, tl: (tt.sample && tt.sample.timeline) || null, inputs: (tt.sample && tt.sample.inputs) || [] }
              : { src: st.media.src, inputs: tt.before ? [{ src: tt.before }] : [] },
          };
        }
        AH.addMyPost(post);
        AH.toast("Published. +25 XP · Live at the top of Today", "sparkle");
        location.hash = "#/feed?time=today&sort=new";
      });
    }
    render();
  };

  // ---------------------------------------------------------------- NOTES
  V.notes = function (root) {
    const few = "clip-five-shot-sunlit-architecture-montage";
    root.innerHTML =
      '<div class="notes">' +
      '<header class="notes-hero"><span class="eyebrow">Design notes · AutoHDR UI/UX bounty</span>' +
      "<h1>Built for the click from <em>Instagram</em> to a finished listing.</h1>" +
      '<p class="lede" style="font-size:16.5px">Two surfaces, one loop: tool pages that make the right upload obvious in three seconds, and a live feed that makes photographers want to post, compete and come back tomorrow.</p>' +
      '<div class="ncta"><a class="btn primary" href="#/t/' + few + '">Open the Five Shot tool</a><a class="btn" href="#/feed">Open the Live Feed</a><a class="btn" href="#/leaders">See the Leaders</a></div></header>' +

      "<section class='nsec'><h2><small>01 · What I optimized for</small>Read the brief, then design for the moment of arrival</h2>" +
      "<p>A photographer taps a link in an ad or a story while standing in a kitchen. They have one question: <b>what do I upload to get the result I just saw?</b> Everything on the tool page answers that before they scroll: the finished look is on screen first, the exact photos needed are shown as real examples in order, and one mint button tries it for them with no sign-in.</p>" +
      '<div class="ncols">' +
      '<div class="ncard">' + icon("wand") + "<h3>Intuitive</h3><p>Every tool states what goes in and what comes out in one line. Input slots show example photos, order numbers and plain-language hints, so nobody guesses.</p></div>" +
      '<div class="ncard">' + icon("feed") + "<h3>Sticky</h3><p>The feed turns every result into a post with ratings, likes, weekly rankings, streaks and a Fresh lane, then sends people straight back into the tool with Recreate.</p></div>" +
      '<div class="ncard">' + icon("sparkle") + "<h3>Aesthetic</h3><p>Deep black canvas, glass pills, the AutoHDR mint (#30d4f1), serif display titles and full-bleed photography. Nothing competes with the image.</p></div>" +
      "</div></section>" +

      "<section class='nsec'><h2><small>02 · Tool pages</small>The stage, the inputs, the proof</h2>" +
      "<ul class='nlist'>" +
      "<li><b>One stage, zero chrome.</b> Photos open as a draggable before and after comparison with a smooth first-load reveal. Videos play in place with a filmstrip timeline under them.</li>" +
      "<li><b>Numbered input slots with real examples.</b> Each slot names the shot, shows the example photo it expects and explains it in one line. Similar slots call each other out: the two window views in Five Shot are flagged as twins.</li>" +
      "<li><b>Order is visible.</b> Slot numbers match the filmstrip segments. Hovering a slot highlights where it lands, tapping its time chip jumps the video there, and playback lights the active slot in real time.</li>" +
      "<li><b>Try first, upload second.</b> Slots start preloaded with the example inputs, so the mint button reads Try it with the example. Adding a file swaps a slot to the visitor's own photo; Generate then renders a demo result and offers Publish to Feed.</li>" +
      "<li><b>Dynamic inputs for complex workflows.</b> The input row renders any type: photo, video, audio, text or number. Mixed workflows like Photo and Audio Slideshow or Twilight Conversion (video to video) get the same slot UI, so the layout scales as creative engineers ship stranger tools.</li>" +
      "<li><b>Looks and variants.</b> Models with several trained looks (Iris, Ember, Kasl, Staging) show a look switcher that swaps the comparison pair in place instead of sending people to another page.</li>" +
      "<li><b>Proof from the community.</b> Made with this tool shows real posts using that exact tool, and View all jumps to the feed filtered to that tool.</li>" +
      "</ul>" +
      "<div class='demo-strip' aria-hidden='true'>" +
      '<div class="seg-d" style="background-image:url(media/c03-01.jpg)"><span>1</span><em>0:00</em></div>' +
      '<div class="seg-d" style="background-image:url(media/c03-02.jpg)"><span>2</span><em>0:00.8</em></div>' +
      '<div class="seg-d" style="background-image:url(media/c03-03.jpg)"><span>3</span><em>0:01.5</em></div>' +
      '<div class="seg-d" style="background-image:url(media/c03-04.jpg)"><span>4</span><em>0:02.0</em></div>' +
      '<div class="seg-d" style="background-image:url(media/c03-05.jpg)"><span>5</span><em>0:02.6</em></div>' +
      "</div>" +
      "<p>That is the Five Shot Sunlit Architecture Montage: five photos, five ordered slots, five filmstrip segments. A first-time visitor can tell the two window shots apart from the example thumbnails and see exactly when each appears.</p>" +
      "</section>" +

      "<section class='nsec'><h2><small>03 · Live Feed</small>A gallery that feels alive, and a ladder worth climbing</h2>" +
      "<ul class='nlist'>" +
      "<li><b>Photo first.</b> A dark masonry grid lets the work lead. Cards carry one kind badge, a rating and a short credit line: made with Tool by Creator. Photos have a Before toggle right on the card.</li>" +
      "<li><b>Filters that match how people browse.</b> All, Photos, Videos, Shoots, plus Fresh, time range, minimum stars, made-with tool and sort. Everything is a real URL, so a filtered view can be shared.</li>" +
      "<li><b>Recreate is one tap away on every card.</b> It opens the exact tool with that post's inputs preloaded and a banner crediting the original shooter. Rendering then offers Publish to Feed, closing the loop.</li>" +
      "<li><b>Spotlight on the week.</b> The Weekly #1 card shows the crown, the live countdown to awards lock and a Recreate button. Two Fresh today picks give new posts a stage right at the top.</li>" +
      "<li><b>Recognition for both sides.</b> Photographers climb the weekly, monthly and all-time boards. Tool creators have their own Top tool creators board. Records, badges and levels give people a reason to still care a year from now.</li>" +
      "<li><b>Newcomer lane.</b> Creators with 3 posts or fewer get a Newcomer badge and their own watch list on the Leaders page, so a first post can be noticed on day one.</li>" +
      "</ul>" +
      '<div class="loop">' +
      '<span class="lp">Post a result</span><span class="ar">' + icon("arrowRight") + "</span>" +
      '<span class="lp">Get likes and stars</span><span class="ar">' + icon("arrowRight") + "</span>" +
      '<span class="lp">Climb the weekly board</span><span class="ar">' + icon("arrowRight") + "</span>" +
      '<span class="lp">Spotlight and share</span><span class="ar">' + icon("arrowRight") + "</span>" +
      '<span class="lp">Friend taps Recreate</span><span class="ar">' + icon("arrowRight") + "</span>" +
      '<span class="lp">They post their version</span>' +
      "</div></section>" +

      "<section class='nsec'><h2><small>04 · Conversion and vertical</small>Made for ads, screen recordings and cold traffic</h2>" +
      "<ul class='nlist'>" +
      "<li><b>No login, no paywall.</b> Try with the example works in one tap. Credits are shown but never block the demo.</li>" +
      "<li><b>Vertical first on mobile.</b> The header is thin, the result sits above the fold, and slots stack as full-width rows with 56px thumbnails so they read clearly on a phone screen recording.</li>" +
      "<li><b>Room for the affiliate.</b> On mobile the result sits in the middle of the screen and the Generate button lives in a bottom bar, so a small face cam in either top corner covers neither the result nor the upload controls.</li>" +
      "<li><b>Fast by design.</b> No external requests, local fonts, lazy images, compressed video and poster-first cards.</li>" +
      "</ul></section>" +

      "<section class='nsec'><h2><small>05 · Craft</small>Tokens, motion, accessibility</h2>" +
      '<div class="swatches">' +
      '<div class="sw"><i style="background:#04070a"></i>Canvas #04070a</div>' +
      '<div class="sw"><i style="background:#30d4f1"></i>Mint #30d4f1</div>' +
      '<div class="sw"><i style="background:#9af3ff"></i>Mint light #9af3ff</div>' +
      '<div class="sw"><i style="background:#5b8cff"></i>Blue #5b8cff</div>' +
      '<div class="sw"><i style="background:#ffcf5c"></i>Gold #ffcf5c</div>' +
      '<div class="sw"><i style="background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.2)"></i>Glass</div>' +
      "</div>" +
      '<div class="type-scale" style="margin-top:16px">' +
      '<div><span>Display serif</span><div class="serif" style="font-size:38px;line-height:1">Instrument Serif</div></div>' +
      '<div><span>Body sans</span><div style="font-size:15px">Geist, 15px, soft white 68%</div></div>' +
      '<div><span>Labels</span><div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--mint-2)">Chip label, uppercase, mint</div></div>' +
      "</div>" +
      "<ul class='nlist' style='margin-top:16px'>" +
      "<li><b>Accessible by default.</b> The comparison slider is a real slider with arrow key support, star ratings and filters are buttons, focus rings are visible, and reduced motion disables animations.</li>" +
      "<li><b>Demo data.</b> Photos, video and tool details come from the official starter kit. The feed clock is pinned to the most recent sample date so Today and This week always show data. Likes, saves, ratings, follows and published posts stay in this browser.</li>" +
      "</ul></section>" +
      "</div>";
  };
})();
