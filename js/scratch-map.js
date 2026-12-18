/* Scratch map: world countries in gold foil, visited in green, next-to-visit in yellow.
   Drawn once from vendor/countries-110m.json (Natural Earth, public domain) and redrawn on resize. */
(function () {
  var root = document.querySelector('[data-scratch]');
  if (!root || !window.d3 || !d3.geoNaturalEarth1 || !window.topojson) return;
  var tip = document.querySelector('[data-scratch-tip]');

  /* names as spelled in countries-110m.json; England, Wales and Scotland are one shape (United Kingdom) */
  var BEEN = ['United Kingdom', 'Spain', 'France', 'Netherlands', 'Belgium', 'Germany', 'Switzerland', 'Austria',
    'Italy', 'Greece', 'Cyprus', 'Turkey', 'Morocco', 'India', 'Japan'];
  var NEXT = ['China', 'Brazil', 'Iceland'];
  var SHOW = { 'United Kingdom': 'United Kingdom (England, Wales, Scotland)' };
  var NS = 'http://www.w3.org/2000/svg';
  var features = null, lastW = 0;

  function status(name) { return BEEN.indexOf(name) >= 0 ? 'been' : NEXT.indexOf(name) >= 0 ? 'next' : ''; }
  function label(name) {
    var s = status(name), n = SHOW[name] || name;
    return s === 'been' ? n + ': visited' : s === 'next' ? n + ': dream trip' : n;
  }
  function el(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function showTip(name, x, y) {
    tip.textContent = label(name);
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
    tip.hidden = false;
  }
  function hideTip() { tip.hidden = true; }

  function draw() {
    var w = Math.round(root.clientWidth);
    if (!w || w === lastW) return;
    lastW = w;
    var fc = { type: 'FeatureCollection', features: features };
    var proj = d3.geoNaturalEarth1().fitWidth(w - 24, fc);
    var path = d3.geoPath(proj);
    var b = path.bounds(fc), h = Math.ceil(b[1][1] - b[0][1]) + 24;
    proj.translate([proj.translate()[0] + 12 - 0, proj.translate()[1] - b[0][1] + 12]);

    var svg = el('svg', { viewBox: '0 0 ' + w + ' ' + h, width: w, height: h, role: 'group', 'aria-label': 'World map' });
    var defs = el('defs', {});
    var g = el('linearGradient', { id: 'foil', x1: '0', y1: '0', x2: String(w), y2: String(h), gradientUnits: 'userSpaceOnUse' });
    [['0', '#E3D0A0'], ['0.45', '#D4BC84'], ['0.7', '#E0CB97'], ['1', '#CFB57B']].forEach(function (s) {
      g.appendChild(el('stop', { offset: s[0], 'stop-color': s[1] }));
    });
    defs.appendChild(g);
    svg.appendChild(defs);

    var lands = el('g', {});
    features.forEach(function (f) {
      var name = f.properties.name, st = status(name);
      var p = el('path', { d: path(f), class: 'land ' + (st || 'foil') });
      p.__name = name;
      if (st) { p.setAttribute('tabindex', '0'); p.setAttribute('role', 'img'); p.setAttribute('aria-label', label(name)); }
      lands.appendChild(p);
    });
    svg.appendChild(lands);
    root.textContent = '';
    root.appendChild(svg);
  }

  function nameAt(t) { return t && t.__name; }
  root.addEventListener('pointermove', function (e) {
    var n = nameAt(e.target);
    if (!n) return hideTip();
    var r = root.getBoundingClientRect();
    showTip(n, e.clientX - r.left, e.clientY - r.top);
  });
  root.addEventListener('pointerleave', hideTip);
  root.addEventListener('pointerdown', function (e) {
    var n = nameAt(e.target);
    if (!n) return hideTip();
    var r = root.getBoundingClientRect();
    showTip(n, e.clientX - r.left, e.clientY - r.top);
  });
  root.addEventListener('focusin', function (e) {
    var n = nameAt(e.target);
    if (!n) return;
    var bb = e.target.getBoundingClientRect(), r = root.getBoundingClientRect();
    showTip(n, bb.left + bb.width / 2 - r.left, bb.top - r.top);
  });
  root.addEventListener('focusout', hideTip);

  fetch('vendor/countries-110m.json').then(function (r) {
    if (!r.ok) throw new Error('map data ' + r.status);
    return r.json();
  }).then(function (topo) {
    features = topojson.feature(topo, topo.objects.countries).features.filter(function (f) {
      return f.properties.name !== 'Antarctica';
    });
    /* France's 110m shape includes French Guiana; colour only metropolitan France (and Corsica) */
    features.slice().forEach(function (f) {
      if (f.properties.name === 'France' && f.geometry.type === 'MultiPolygon') {
        var all = f.geometry.coordinates;
        f.geometry.coordinates = all.filter(function (poly) { return poly[0][0][0] > -20; });
        var away = all.filter(function (poly) { return poly[0][0][0] <= -20; });
        if (away.length) features.push({ type: 'Feature', properties: { name: 'French Guiana' }, geometry: { type: 'MultiPolygon', coordinates: away } });
      }
    });
    var have = features.map(function (f) { return f.properties.name; });
    BEEN.concat(NEXT).forEach(function (n) { if (have.indexOf(n) < 0) console.warn('scratch map: no shape named ' + n); });
    draw();
    var t = 0;
    if (window.ResizeObserver) new ResizeObserver(function () { clearTimeout(t); t = setTimeout(draw, 120); }).observe(root);
    else window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 120); });
  }).catch(function () { root.hidden = true; });
})();
