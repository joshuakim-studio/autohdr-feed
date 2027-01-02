/* Tasks: the 83 tools sorted by the job a photographer came to do, plus their price and example pair. */
(function () {
  const AH = window.AH;
  const m = (s) => s.split(" ").map((x) => "model-" + x);
  const p = (s) => s.split(" ").map((x) => "preset-" + x);

  // The first tool in each group is the one a task opens with.
  AH.GROUPS = [
    { id: "hdr", label: "HDR", mode: "photo", tools: m("iris pure folio pulse melt true luxe editorial brut aura") },
    { id: "brighten", label: "Brighten", mode: "photo", tools: m("kasl luma classic lisa fuse") },
    { id: "twilight", label: "Twilight", mode: "photo", tools: p("melt-blue-hour").concat(m("twilight-purple twilight-pink twilight-golden"), p("pink-silk midnight-in-aspen")) },
    { id: "golden", label: "Golden hour", mode: "photo", tools: m("ember").concat(p("flash-fire golden-edge nantucket nantucket-summer-hosting melt-golden-hour")) },
    { id: "remove", label: "Object removal", mode: "photo", tools: m("autoremove de-clutter") },
    { id: "grass", label: "Grass", mode: "photo", tools: m("grass") },
    { id: "restyle", label: "Repaint & stage", mode: "photo", tools: m("re-paint staging ai-re-edit") },
    { id: "people", label: "People & cars", mode: "photo", tools: p("melt-descent melt-flex melt-classic melt-construction melt-learning") },
    { id: "mood", label: "Sky & mood", mode: "photo", tools: p("skyfall stark-coastal-light noir-echo spectral-offset cloud-streak-architecture melt-afternoon-rain melt-natural-light-birds") },
    { id: "clips", label: "Clips", mode: "video", tools: ("clip-five-shot-sunlit-architecture-montage clip-arrival-kitchen-and-living-lifestyle clip-car-arrival-and-walk-to-door clip-courtyard-sunrise-and-coastal-rush-montage clip-exterior-lights-out-and-interior-reveal clip-glass-doors-and-curtains-close clip-kitchen-wide-and-detail-burst clip-lamborghini-arrival-v1 clip-low-exterior-tilt-and-rush clip-pool-pullback-and-whip clip-pool-terrace-lifestyle clip-warm-bathroom-shadow-detail-and-reveal two-angle-interior-detail-montage example-04 example-07").split(" ") },
    { id: "short", label: "Short tours", mode: "video", tools: "pure-allure vice-city velvet-living the-50th-floor film-golden-penthouse film-i-had-to-tell-ya film-the-one".split(" ") },
    { id: "full", label: "Full tours", mode: "video", tools: "film-swift-tour evening-rizz last-light film-sunrise-autumn film-smooth-living film-aspirational-journey film-driven-together film-groove-estate film-perfect-world film-lumiere film-modern-hype film-morning-veil".split(" ") },
    { id: "footage", label: "Your footage", mode: "video", tools: "example-01 example-05 example-06 example-08".split(" ") },
  ];
  AH.MODES = [
    { id: "photo", label: "Edit Photo", short: "Photo" },
    { id: "listing", label: "Full Listing", short: "Listing" },
    { id: "video", label: "Listing Video", short: "Video" },
    { id: "all", label: "Presets & Models", short: "All tools" },
  ];

  // A tool added to the kit later still lands in a sensible group.
  const group = (id) => AH.GROUPS.find((g) => g.id === id), home = { models: "hdr", photo: "mood", video: "clips", templates: "full" };
  const placed = new Set(AH.GROUPS.flatMap((g) => g.tools));
  AH.toolsList.forEach((t) => { if (!placed.has(t.id)) group(home[t.kind] || "hdr").tools.push(t.id); });
  const of = {};
  AH.GROUPS.forEach((g) => { g.tools = g.tools.filter(AH.tool); g.tools.forEach((id) => { of[id] = g; }); });
  AH.groupOf = (id) => of[id];
  AH.groupsIn = (mode) => AH.GROUPS.filter((g) => g.mode === mode);

  // One base look suits every room of a listing. Twilight does not, so only these two groups are offered for a batch.
  const first = m("iris kasl classic true luxe folio");
  AH.LISTING_LOOKS = first.concat(group("hdr").tools.concat(group("brighten").tools).filter((id) => !first.includes(id)));

  // ---------- price ----------
  AH.isVideo = (tool) => tool.kind === "video" || tool.kind === "templates";
  AH.priceOf = (tool) => (AH.isVideo(tool) ? 0 : tool.credits || 0); // the kit prices no video tool
  AH.credText = (n) => n + (n === 1 ? " credit" : " credits");
  AH.priceText = (tool) => AH.priceOf(tool) ? AH.credText(AH.priceOf(tool)) : AH.isVideo(tool) ? "free in demo" : "free";

  // ---------- example pair ----------
  // The tool's own before and after. Without one, the best liked community pair made with it.
  function communityPair(post) {
    const md = AH.mediaOf(post);
    return { before: md.before, after: md.after, alt: post.title, by: post.author };
  }
  AH.pairOf = function (tool) {
    if (tool.before && tool.after && tool.before !== tool.after) return { before: tool.before, after: tool.after, alt: tool.title };
    const posts = AH.isVideo(tool) ? [] : AH.feedAll().filter((f) => f.toolId === tool.id && f.kind === "photo" && !f.mine)
      .filter((f) => { const md = AH.mediaOf(f); return md.before && md.before !== md.after; });
    posts.sort((a, b) => b.likes - a.likes);
    return posts.length ? communityPair(posts[0]) : { before: "", after: tool.after || tool.poster, alt: tool.title };
  };
  // Full-screen pictures: these two tools ship 512px examples, so Home shows a larger community pair.
  const LARGE = { "preset-melt-descent": "p03-010", "preset-skyfall": "p01-013", "preset-melt-blue-hour": "p07-000" };
  AH.heroPair = function (tool) {
    const post = LARGE[tool.id] && AH.feedItem(LARGE[tool.id]);
    return post ? communityPair(post) : AH.pairOf(tool);
  };
  AH.toolThumb = (tool) => (AH.isVideo(tool) ? tool.poster : AH.pairOf(tool).after) || tool.poster || tool.after;
})();
