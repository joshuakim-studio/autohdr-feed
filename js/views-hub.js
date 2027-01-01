/* Views: Submission Hub entrance shown at the root URL (#/). */
(function () {
  const AH = window.AH;
  const icon = AH.icon;
  const V = (AH.views = AH.views || {});
  const FIVE_SHOT = "clip-five-shot-sunlit-architecture-montage";
  const EXT = ' target="_blank" rel="noopener noreferrer"';

  // Outline pill with a right arrow for in-app destinations.
  const arrowPill = (label, href) =>
    '<a class="hub-pill" href="' + href + '"><span>' + label + "</span>" + icon("arrowRight", "sm") + "</a>";

  // Outline pill for external destinations, always a new tab.
  const extPill = (label, href) =>
    '<a class="hub-pill hub-pill-ext" href="' + href + '"' + EXT +
    ' aria-label="' + label + ' (opens in a new tab)"><span>' + label + '</span><span class="hub-ext-mark" aria-hidden="true">↗</span></a>';

  const row = (num, title, sub, acts, cls) =>
    '<div class="hub-row' + (cls ? " " + cls : "") + '">' +
    '<span class="hub-num" aria-hidden="true">' + num + "</span>" +
    '<div class="hub-txt"><h2 class="hub-h">' + title + '</h2><p class="hub-p">' + sub + "</p></div>" +
    '<div class="hub-acts">' + acts + "</div></div>";

  V.hub = function (root) {
    root.innerHTML =
      '<div class="hub">' +
      '<div class="hub-bg" aria-hidden="true">' +
      '<img class="hub-bg-dusk" src="media/p14-001.jpg" alt="" decoding="async">' +
      '<img class="hub-bg-bits" src="brand/hero.jpg" alt="" decoding="async">' +
      "</div>" +
      '<div class="hub-inner">' +
      '<p class="hub-id"><img src="brand/autohdr.svg" width="22" height="22" alt="">' +
      '<span class="hub-id-name">Chanwoo (Joshua) Kim</span><span class="hub-id-sep" aria-hidden="true">·</span>' +
      '<span class="hub-id-ch">AutoHDR UI/UX Challenge</span></p>' +
      '<h1 class="hub-title">AutoHDR redesign</h1>' +
      '<p class="hub-sub">A working prototype for AutoHDR, and the thinking behind it.</p>' +
      '<section class="hub-card" aria-label="Project overview">' +
      row("01", "Prototype", "Interactive Create, Live Feed, and 2-1-3 Leaderboard",
        '<a class="hub-pill hub-pill-strong" href="#/t/' + FIVE_SHOT + '"><span>Open Five Shot</span>' + icon("arrowRight", "sm") + "</a>" +
        '<a class="hub-cta" href="#/create"><span>Open prototype</span>' + icon("arrowRight", "sm") + "</a>",
        "is-primary") +
      row("02", "Design Notes", "Design decisions, metrics, and first 30 days",
        arrowPill("Read", "#/notes")) +
      row("03", "Leaderboard", "2-1-3 Recreates podium and 4 spotlight roles",
        arrowPill("Explore", "#/leaders")) +
      row("04", "Portfolio &amp; links", "M.A. Human Experience Design &amp; Interactions (CSULB)",
        extPill("joshuakim.studio", "https://joshuakim.studio") +
        extPill("LinkedIn", "https://www.linkedin.com/in/joshuakim-uiux") +
        extPill("GitHub", "https://github.com/joshuakim-studio")) +
      "</section>" +
      '<p class="hub-foot">Built in plain HTML, CSS, and JS <span aria-hidden="true">·</span> No sign-in required <span aria-hidden="true">·</span> Demo data only</p>' +
      "</div>" +
      "</div>";
  };
})();
