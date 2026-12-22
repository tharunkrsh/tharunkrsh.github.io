/* Section nav: shows once the intro has scrolled away, and marks the section you're reading.
   Without script the nav is a plain row of links under the header. */
(function () {
  var nav = document.querySelector('.sections');
  if (!nav) return;
  var html = document.documentElement;
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var intro = document.querySelector('.intro');
  var queued = false;

  function update() {
    queued = false;
    html.classList.toggle('nav-on', !intro || intro.getBoundingClientRect().bottom < 80);
    var current = -1;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top < innerHeight * 0.4) current = i; });
    links.forEach(function (a, i) {
      if (i === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
})();
