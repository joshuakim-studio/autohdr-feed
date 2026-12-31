/* Home scroll stage: one photo in three states. Scrolling pulls the finished edit across it, then dusk down over it.
   CSS scroll timelines do the work (css/app.css, "Scroll stage"). Browsers without them get the same motion from
   --p, set here by one frame loop that runs only while the stage is on screen. With reduced motion the three
   states sit side by side instead. */
(function () {
  const AH = window.AH, esc = AH.esc;
  // The kit has this photo as an original, as a model result, and as a preset on top of that result.
  const EDIT = "m14-001", DUSK = "p14-001";
  const bits = (n) => Array.from({ length: n }, () => (Math.random() < 0.5 ? "0" : "1")).join("");

  AH.sceneHTML = function () {
    const edit = AH.feedItem(EDIT), dusk = AH.feedItem(DUSK);
    const step = (src, alt, line, tool) => '<li><div class="sc-pic"><img src="' + esc(src) + '" alt="' + alt + '" loading="lazy" decoding="async"></div>' +
      '<div class="sc-cap"><p>' + line + "</p>" +
      (tool ? '<a href="' + AH.toolHref(tool.id) + '"><b>' + esc(tool.title) + "</b> by " + esc(tool.creator) + AH.icon("arrowRight", "sm") + "</a>" : "") + "</div></li>";
    return '<section class="scene" aria-labelledby="sceneTitle"><div class="scene-pin">' +
      '<h2 class="sr" id="sceneTitle">One photo, two tools</h2>' +
      '<a class="btn sm sc-skip" href="#/?sort=top" data-tools>Skip to tools</a>' +
      '<ol role="list">' +
      step(edit.media.inputs[0].src, "A shingled cottage at midday, flat and hazy", "Start with your own photo.") +
      step(edit.media.src, "The same cottage with clear sky and deeper color", "A model finishes the edit.", AH.tool(edit.toolId)) +
      step(dusk.media.src, "The same cottage at dusk with the porch lights on", "A preset changes the mood.", AH.tool(dusk.toolId)) +
      "</ol>" +
      '<span class="sc-seam across" aria-hidden="true"><i>' + bits(420) + '</i></span><span class="sc-seam down" aria-hidden="true"><i>' + bits(900) + "</i></span>" +
      "</div></section>";
  };

  AH.initScene = function (sec) {
    if (AH.still() || CSS.supports("animation-timeline: view()")) return;
    const pin = sec.firstElementChild;
    let raf = 0;
    const step = () => {
      raf = 0;
      if (!sec.isConnected) return io.disconnect();
      const p = -sec.getBoundingClientRect().top / (sec.offsetHeight - pin.offsetHeight);
      sec.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(4));
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) raf = raf || requestAnimationFrame(step);
      else { cancelAnimationFrame(raf); raf = 0; }
    });
    io.observe(sec);
  };
})();
