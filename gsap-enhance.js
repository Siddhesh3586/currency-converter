/* UNIQUE ANIMATION: Airport Exchange Counter — split-flap board.
   Every panel flips down into place around its top edge, row by row,
   like flaps settling on a departures board; counter tokens flip last.
   Safe: no-op without GSAP / reduced-motion, never hides content in CSS,
   transform/opacity only, idempotent. */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.__uniqueAnimDone) return;
  window.__uniqueAnimDone = true;

  var gsap = window.gsap;
  if (!gsap) return; // CDN failed: page stays exactly as it was.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(window.ScrollTrigger);

  /* Split-flap personality: rotationX from -70deg around the top edge,
     a quick mechanical settle, tight row-by-row stagger. */
  var CFG = { rotX: -70, dur: 0.55, stagger: 0.09, ease: "power3.out" };
  var CLEAR = "transform,opacity,visibility,transformPerspective";

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function flipIn(els, delay) {
    gsap.from(els, {
      rotationX: CFG.rotX, transformOrigin: "50% 0%",
      transformPerspective: 720, autoAlpha: 0,
      duration: CFG.dur, stagger: CFG.stagger,
      ease: CFG.ease, delay: delay || 0, clearProps: CLEAR
    });
  }
  /* Scroll-triggered flap rows, with a safety net so nothing stays hidden. */
  function flipOnScroll(els, delay) {
    if (!els.length) return;
    if (!hasST) { flipIn(els, delay); return; }
    gsap.set(els, {
      rotationX: CFG.rotX, transformOrigin: "50% 0%",
      transformPerspective: 720, autoAlpha: 0
    });
    window.ScrollTrigger.batch(els, {
      start: "top 94%",
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, {
          rotationX: 0, autoAlpha: 1, duration: CFG.dur,
          stagger: CFG.stagger, ease: CFG.ease, overwrite: true,
          clearProps: CLEAR
        });
      }
    });
    setTimeout(function () {
      els.forEach(function (el) {
        if (gsap.getProperty(el, "opacity") === 0) {
          gsap.set(el, { clearProps: CLEAR });
        }
      });
    }, 4000);
  }

  function run() {
    /* Board header strip flips down first. */
    var header = document.querySelector(".topbar");
    if (header && visible(header)) flipIn([header], 0);

    /* Rate-board hero: eyebrow, headline, lede, then the stat flaps. */
    var hero = document.querySelector(".hero");
    if (hero) {
      var bits = [].slice.call(
        hero.querySelectorAll(".eyebrow, h1, .lede, .stat")
      ).filter(visible);
      if (bits.length) flipIn(bits, 0.1);
    }

    /* Board panels flip in as they enter view. */
    var panels = [].slice.call(
      document.querySelectorAll(".card, .note, footer")
    ).filter(function (el) {
      return visible(el) && !el.closest("[hidden], .modal, dialog");
    });
    flipOnScroll(panels, 0.2);

    /* Counter tokens (quick amounts + currency pairs) flip like flap rows. */
    var tokens = [].slice.call(document.querySelectorAll(".chip"))
      .filter(visible);
    flipOnScroll(tokens, 0.3);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
