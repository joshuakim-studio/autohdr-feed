/* Home: one photo after each of two tools. The kit has this cottage as an original, as a model result,
   and as a preset on top of that result. */
(function () {
  const AH = window.AH, esc = AH.esc;
  AH.sceneHTML = function () {
    const edit = AH.feedItem("m14-001"), dusk = AH.feedItem("p14-001");
    const step = (src, alt, line, tool) => '<li><img src="' + esc(src) + '" alt="' + alt + '" loading="lazy" decoding="async"><p>' + line +
      (tool ? '<a href="' + AH.toolHref(tool.id) + '">' + esc(tool.title) + " by " + esc(tool.creator) + "</a>" : "") + "</p></li>";
    return '<section class="home-sec chain"><div class="sec-head"><h2>One photo, two fixes</h2></div><ol role="list">' +
      step(edit.media.inputs[0].src, "A shingled cottage at midday, flat and hazy", "The original photo.") +
      step(edit.media.src, "The same cottage with clear sky and deeper color", "First fix: ", AH.tool(edit.toolId)) +
      step(dusk.media.src, "The same cottage at dusk with the porch lights on", "Second fix: ", AH.tool(dusk.toolId)) +
      "</ol></section>";
  };
})();
