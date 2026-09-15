/* ============================================================
   Chronon Logistics — scroll-triggered motion

   The Figma file authors the whole page as one 16s looping
   timeline. Here that loop is re-anchored per section: each
   section animates once, when it scrolls into view, then plays
   on its own clock at the delays and durations in PART 5.
   Nothing is scrubbed to scroll position; nothing loops except
   the Proofbar continents marquee (Loop Track, 6102:391).
   ============================================================ */
(function () {
  'use strict';

  var DESIGN_WIDTH = 1920;
  var DESIGN_HEIGHT = 9229;

  /* --- Stage scaling -------------------------------------------------
     The root frame (6102:2) is authored at exactly 1920 x 9229. The
     stage is reproduced at that size and uniformly scaled to the
     viewport width, so the design is pixel-exact and the page never
     scrolls horizontally. ------------------------------------------- */
  var wrap = document.getElementById('stage-wrap');
  var stage = document.getElementById('stage');

  function fitStage() {
    var scale = document.documentElement.clientWidth / DESIGN_WIDTH;
    stage.style.transform = 'scale(' + scale + ')';
    wrap.style.height = (DESIGN_HEIGHT * scale) + 'px';
  }

  fitStage();
  window.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', fitStage);

  /* --- Scroll triggers ------------------------------------------------
     Trigger point: the section's top edge reaching 75% of the viewport
     height (the section is 25% visible). Pulling the observer root's
     bottom edge up by 25% of the viewport puts the intersection line
     exactly there, for sections of any height. Each section fires once
     and is then unobserved, so scrolling back up never replays it.
     ----------------------------------------------------------------- */
  function play(section) {
    var layers = section.querySelectorAll('[data-anim]');
    for (var i = 0; i < layers.length; i++) {
      layers[i].classList.add('is-in');
    }
  }

  var sections = document.querySelectorAll('[data-section]');

  if (!('IntersectionObserver' in window)) {
    // No observer available: show everything in its final state.
    for (var i = 0; i < sections.length; i++) play(sections[i]);
    return;
  }

  // Sections still waiting to be triggered.
  var pending = [];
  for (var s = 0; s < sections.length; s++) pending.push(sections[s]);

  // The trigger test, stated once: the section's top edge has reached 75% of
  // the viewport height. Any pending section that satisfies it plays and is
  // dropped, so each one fires exactly once and never replays.
  function settle() {
    for (var i = pending.length - 1; i >= 0; i--) {
      var section = pending[i];
      if (section.getBoundingClientRect().top > window.innerHeight * 0.75) continue;
      play(section);
      io.unobserve(section);
      pending.splice(i, 1);
    }
  }

  var io = new IntersectionObserver(settle, {
    root: null,
    rootMargin: '0px 0px -25% 0px',
    threshold: 0
  });

  for (var o = 0; o < sections.length; o++) io.observe(sections[o]);

  // The observer drives the normal case. A scroll listener covers the jumps it
  // cannot see: a section skipped in a single leap (End key, an anchor, a
  // restored scroll position) goes straight from below the viewport to above it
  // without ever intersecting, and would otherwise stay at its "from" state
  // forever — blank if the visitor then scrolled back up. Same test, so a
  // normal top-to-bottom read is unaffected.
  var queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      settle();
      if (!pending.length) window.removeEventListener('scroll', onScroll);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  settle();
})();
