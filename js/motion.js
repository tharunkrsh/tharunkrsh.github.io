/* One-shot reveals (fade + 16px rise) and, where scroll-driven animations aren't supported, the
   zoom-in fallback. The hidden start state only exists under html.js, so nothing is hidden without script. */
(function () {
  var html = document.documentElement;
  var reveals = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var scrollDriven = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  var zooms = scrollDriven ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-zoom]'));
  var all = reveals.concat(zooms);
  if (!('IntersectionObserver' in window)) { all.forEach(function (el) { el.classList.add('is-in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      el.style.setProperty('--d', Math.min(n++, 3) * 60 + 'ms'); /* blocks arriving together step 60 ms apart */
      el.classList.add('is-in');
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
  all.forEach(function (el) { io.observe(el); });
  /* tall blocks (the timeline products on phones) may never reach 15%: reveal once their top is well inside */
  addEventListener('scroll', function onScroll() {
    var left = 0;
    all.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      left++;
      if (el.getBoundingClientRect().top < innerHeight * 0.8) { el.classList.add('is-in'); io.unobserve(el); }
    });
    if (!left) removeEventListener('scroll', onScroll);
  }, { passive: true });
  html.classList.add('motion-ready');
})();
