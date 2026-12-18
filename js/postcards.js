/* Trip postcards over the globe: a photo comes up at its stop, stays through the dwell and the first half
   of the next leg, then drops into the "collected" tray. Driven by globe.js's 'globe:stop' event. */
(function () {
  var box = document.querySelector('[data-postcards]');
  var globe = document.querySelector('[data-globe]');
  if (!box || !globe) return;
  var cards = Array.prototype.slice.call(box.querySelectorAll('[data-pc]'));
  var thumbs = Array.prototype.slice.call(box.querySelectorAll('[data-pc-go]'));
  var stops = cards.map(function (c) { return +c.getAttribute('data-pc'); });
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) box.classList.add('is-still');

  /* 'up' while at the stop and through the first half of the leg leaving it; 'kept' after that */
  function statusOf(stop, d) {
    if (d.stop < stop) return 'none';
    if (d.stop === stop && (d.phase === 'dwell' || d.phase === 'leave' || d.phase === 'outro')) return 'up';
    return 'kept';
  }

  globe.addEventListener('globe:stop', function (e) {
    var d = e.detail;
    box.hidden = false;
    cards.forEach(function (c, i) {
      var s = statusOf(stops[i], d);
      c.classList.toggle('is-up', s === 'up');
      c.classList.toggle('is-kept', s === 'kept');
      var t = thumbs[i];
      if (s === 'kept') {
        if (t.hidden) { t.hidden = false; void t.offsetWidth; }
        t.classList.add('is-in');
      } else if (document.activeElement !== t) { /* the button just pressed stays put so focus isn't lost */
        t.classList.remove('is-in');
        t.hidden = true;
      }
    });
  });

  /* the photos start hidden (display:none / opacity 0), where lazy loading can stall: fetch all eight
     img tags (four files) once the globe is within ~a screen of the viewport */
  function fetchPhotos() { box.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; }); }
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (en) {
      if (en.some(function (x) { return x.isIntersecting; })) { near.disconnect(); fetchPhotos(); }
    }, { rootMargin: '100% 0px' });
    near.observe(globe);
  } else fetchPhotos();

  thumbs.forEach(function (t, i) {
    t.addEventListener('click', function () {
      if (window.tripGlobe && window.tripGlobe.seekStop) window.tripGlobe.seekStop(stops[i]);
    });
  });
})();
