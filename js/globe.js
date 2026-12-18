/* Summer 2022 route on a d3-geo orthographic globe, drawn on a canvas.
   ?t=0.35 renders that point of the timeline (0..1) and does not autoplay.
   window.tripGlobe = { setT, play, pause, total } for checks. */
(function () {
  'use strict';

  var root = document.querySelector('[data-globe]');
  if (!root) return;
  if (!window.d3 || !d3.geoOrthographic || !window.topojson) { document.documentElement.classList.add('no-globe'); return; }

  var RAD = Math.PI / 180;
  var EARTH_KM = 6371;

  // [lon, lat]
  var STOPS = [
    { name: 'London',     country: 'United Kingdom', at: [-0.1276, 51.5072], day: 1 },
    { name: 'Tenerife',   country: 'Spain',          at: [-16.63, 28.29],    day: 1,  by: 'air', leave: 5 },
    { name: 'London',     country: 'United Kingdom', at: [-0.1276, 51.5072], day: 5,  by: 'air' },
    { name: 'Amsterdam',  country: 'Netherlands',    at: [4.9041, 52.3676],  day: 6,  by: 'rail', note: 'Eurostar' },
    { name: 'Brussels',   country: 'Belgium',        at: [4.3517, 50.8503],  day: 8,  by: 'rail' },
    { name: 'Berlin',     country: 'Germany',        at: [13.405, 52.52],    day: 10, by: 'rail' },
    { name: 'Bern',       country: 'Switzerland',    at: [7.4474, 46.948],   day: 12, by: 'rail' },
    { name: 'Interlaken', country: 'Switzerland',    at: [7.8632, 46.6863],  day: 13, by: 'rail' },
    { name: 'Milan',      country: 'Italy',          at: [9.19, 45.4642],    day: 15, by: 'rail' },
    { name: 'Rome',       country: 'Italy',          at: [12.4964, 41.9028], day: 17, by: 'rail' },
    { name: 'Naples',     country: 'Italy',          at: [14.2681, 40.8518], day: 19, by: 'rail' },
    { name: 'Pompeii',    country: 'Italy',          at: [14.4848, 40.7491], day: 20, by: 'rail' },
    { name: 'Naples',     country: 'Italy',          at: [14.2681, 40.8518], day: 20, by: 'rail' },
    { name: 'Corfu',      country: 'Greece',         at: [19.9197, 39.6243], day: 21, by: 'air' },
    { name: 'London',     country: 'United Kingdom', at: [-0.1276, 51.5072], day: 24, by: 'air' }
  ];
  var TOTAL_DAYS = 24, TOTAL_COUNTRIES = 8;

  /* ---------- timeline ---------- */
  var INTRO = 1.3, DWELL = 0.42, OUTRO = 1.9, RUN = 24;
  var legs = [];
  for (var i = 1; i < STOPS.length; i++) {
    var a = STOPS[i - 1].at, b = STOPS[i].at, ang = d3.geoDistance(a, b);
    var air = STOPS[i].by === 'air';
    legs.push({
      from: i - 1, to: i, air: air, ang: ang, km: ang * EARTH_KM,
      interp: d3.geoInterpolate(a, b),
      lift: air ? Math.min(0.12, Math.max(0.018, ang * 0.33)) : 0,
      zoom: air ? Math.max(1.75, Math.min(2.6, 0.6 / Math.sin(ang / 2 + 4 * RAD))) : 4.6,
      raw: air ? 1.1 + ang * EARTH_KM / 1600 : 0.5 + ang * EARTH_KM / 320
    });
  }
  var rawSum = legs.reduce(function (s, l) { return s + l.raw; }, 0);
  function dwellFor(i) { return DWELL * (STOPS[i].leave ? 3 : 1); }
  var dwellSum = 0; STOPS.forEach(function (s, i) { dwellSum += dwellFor(i); });
  var legScale = (RUN - INTRO - OUTRO - dwellSum) / rawSum;

  var segs = [], T0 = 0;
  function seg(o) { o.t0 = T0; T0 += o.dur; o.t1 = T0; segs.push(o); }
  seg({ kind: 'intro', dur: INTRO, stop: 0 });
  seg({ kind: 'dwell', dur: DWELL, stop: 0 });
  legs.forEach(function (l, k) {
    seg({ kind: 'leg', dur: l.raw * legScale, leg: k });
    seg({ kind: 'dwell', dur: dwellFor(l.to), stop: l.to });
  });
  seg({ kind: 'outro', dur: OUTRO, stop: STOPS.length - 1 });
  var TOTAL = T0;

  var kmBefore = [0];
  legs.forEach(function (l, k) { kmBefore[k + 1] = kmBefore[k] + l.km; });

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeRail(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  function segAt(T) {
    T = Math.max(0, Math.min(TOTAL, T));
    for (var i = 0; i < segs.length; i++) if (T <= segs[i].t1) return segs[i];
    return segs[segs.length - 1];
  }

  // Where is the traveller at time T
  function state(T) {
    T = Math.max(0, Math.min(TOTAL, T));
    var s = segAt(T), out = { seg: s };
    if (s.kind === 'leg') {
      var l = legs[s.leg], f = (T - s.t0) / s.dur, e = l.air ? ease(f) : easeRail(f);
      out.leg = l; out.f = e; out.at = l.interp(e); out.alt = l.lift * Math.sin(Math.PI * e);
      out.reached = l.from;
      var d0 = STOPS[l.from].leave || STOPS[l.from].day;
      out.day = d0 + (STOPS[l.to].day - d0) * f;
      out.km = kmBefore[s.leg] + l.km * e;
    } else {
      out.at = STOPS[s.stop].at; out.alt = 0; out.reached = s.stop;
      var sp = STOPS[s.stop];
      out.day = s.kind === 'dwell' && sp.leave ? sp.day + (sp.leave - sp.day) * ((T - s.t0) / s.dur) : sp.day;
      out.km = s.stop === 0 ? 0 : kmBefore[s.stop];
      if (s.kind === 'intro') out.km = 0;
    }
    return out;
  }

  // Camera target at time T (before smoothing)
  var START_VIEW = [-32, 30], END_VIEW = [1.5, 40.5];
  function camTarget(T) {
    var s = segAt(T);
    if (s.kind === 'intro') {
      var f = ease(Math.max(0, Math.min(1, (T - s.t0) / s.dur)));
      return { at: d3.geoInterpolate(START_VIEW, STOPS[0].at)(f), z: 1 + (legs[0].zoom - 1) * f };
    }
    if (s.kind === 'outro') return { at: END_VIEW, z: 2.8 };
    if (s.kind === 'leg') { var st = state(T); return { at: st.at, z: legs[s.leg].zoom }; }
    var next = legs[s.stop]; // leg leaving this stop
    var prev = legs[s.stop - 1];
    var z = next ? (prev ? (next.zoom + prev.zoom) / 2 : next.zoom) : 2.8;
    return { at: STOPS[s.stop].at, z: z };
  }
  function vec(ll) { var l = ll[0] * RAD, p = ll[1] * RAD, c = Math.cos(p); return [c * Math.cos(l), c * Math.sin(l), Math.sin(p)]; }
  function unvec(v) { var n = Math.hypot(v[0], v[1], v[2]); return [Math.atan2(v[1], v[0]) / RAD, Math.asin(v[2] / n) / RAD]; }
  /* Camera = the target path smoothed with a Gaussian (sigma SIG seconds).
     Built ONCE at load on a fine 1/240 s grid (exact discrete convolution over +-3 sigma), then read per frame by
     linear interpolation. The old version summed 15 samples 0.2 s apart every frame: each time one of those samples
     crossed a zoom change (e.g. Tenerife -> London -> rail), the zoom jumped up to 7% in one frame = the stutter. */
  var SIG = 0.55, CAM_DT = 1 / 240;
  var camN = 0, camX, camY, camZ, camL;
  (function buildCamera() {
    var pad = Math.ceil(3 * SIG / CAM_DT);
    camN = Math.ceil(TOTAL / CAM_DT) + 1;
    var m = camN + 2 * pad, rx = new Float64Array(m), ry = new Float64Array(m), rz = new Float64Array(m), rl = new Float64Array(m);
    for (var i = 0; i < m; i++) {
      var tt = Math.max(0, Math.min(TOTAL, (i - pad) * CAM_DT)), c = camTarget(tt), v = vec(c.at);
      rx[i] = v[0]; ry[i] = v[1]; rz[i] = v[2]; rl[i] = Math.log(c.z);
    }
    var kw = new Float64Array(2 * pad + 1), ksum = 0;
    for (var k = -pad; k <= pad; k++) { var s = k * CAM_DT; kw[k + pad] = Math.exp(-s * s / (2 * SIG * SIG)); ksum += kw[k + pad]; }
    camX = new Float64Array(camN); camY = new Float64Array(camN); camZ = new Float64Array(camN); camL = new Float64Array(camN);
    for (var j = 0; j < camN; j++) {
      var sx = 0, sy = 0, sz = 0, sl = 0;
      for (var q = 0; q <= 2 * pad; q++) { var w = kw[q], r = j + q; sx += rx[r] * w; sy += ry[r] * w; sz += rz[r] * w; sl += rl[r] * w; }
      camX[j] = sx; camY[j] = sy; camZ[j] = sz; camL[j] = sl / ksum;
    }
  })();
  function camera(T) {
    var x = Math.max(0, Math.min(camN - 1, T / CAM_DT)), i = Math.min(camN - 2, Math.floor(x)), f = x - i;
    var v = [camX[i] + (camX[i + 1] - camX[i]) * f, camY[i] + (camY[i + 1] - camY[i]) * f, camZ[i] + (camZ[i + 1] - camZ[i]) * f];
    return { at: unvec(v), z: Math.exp(camL[i] + (camL[i + 1] - camL[i]) * f) };
  }

  /* ---------- canvas ---------- */
  var canvas = root.querySelector('canvas');
  var sphereEl = root.querySelector('.globe-sphere'), lastSphere = '';
  var ctx = canvas.getContext('2d');
  var hud = root.querySelector('.hud');
  var hudCity = root.querySelector('.hud-city');
  var hudLeg = root.querySelector('.hud-leg');
  var hudCountry = root.querySelector('[data-hud="country"]');
  var hudDay = root.querySelector('[data-hud="day"]');
  var hudKm = root.querySelector('[data-hud="km"]');
  var controls = root.querySelector('.globe-controls');
  var btnPlay = root.querySelector('.btn-play');
  var btnReplay = root.querySelector('.btn-replay');
  var scrub = root.querySelector('.scrub');

  var W = 0, H = 0, DPR = 1;
  var projection = d3.geoOrthographic().clipAngle(90).precision(0); // 110m data is dense enough; adaptive resampling cost ~3 ms a frame
  var path = d3.geoPath(projection, ctx);
  var graticule = d3.geoGraticule10();
  var sphere = { type: 'Sphere' };
  var world = null, countries = null, borders = null, land = null, visitedLand = null, visitedByStop = [];
  var glowImg = null, GLOW_R = 256, GLOW_OUT = 1.16;

  var T = 0, playing = false, following = true, manualRotate = null;
  var inView = false, played = false, needsDraw = true, lastTs = 0;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var fontBody = 'system-ui, sans-serif';

  function resize() {
    var r = { width: root.clientWidth, height: root.clientHeight }; // layout size, so the scroll-zoom transform never shrinks the canvas
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    DPR = Math.min(window.devicePixelRatio || 1, W * H > 450000 ? 1.25 : 1.5); // backing store capped: the zoom phases were fill-bound above this
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    projection.clipExtent([[-8, -8], [W + 8, H + 8]]);
    fontBody = getComputedStyle(document.body).fontFamily || fontBody;
    requestDraw();
  }

  function makeGlow() {
    var c = document.createElement('canvas'), n = Math.ceil(GLOW_R * GLOW_OUT);
    c.width = c.height = 2 * n;
    var g = c.getContext('2d'), gr = g.createRadialGradient(n, n, GLOW_R * 0.96, n, n, n);
    gr.addColorStop(0, 'rgba(96, 190, 225, 0.28)');
    gr.addColorStop(0.35, 'rgba(70, 160, 210, 0.10)');
    gr.addColorStop(1, 'rgba(50, 130, 190, 0)');
    g.fillStyle = gr; g.beginPath(); g.arc(n, n, n, 0, 2 * Math.PI); g.fill();
    return c;
  }

  function center() {
    var wide = W > 760;
    return [wide ? W * 0.58 : W / 2, wide ? H * 0.5 : H * 0.56];
  }
  function baseR() { return Math.min(W * (W > 760 ? 0.8 : 1), H) * 0.42; }

  var rotFn = null, cx = 0, cy = 0, scale = 1;
  function project(ll, alt) {
    var r = rotFn(ll), l = r[0] * RAD, p = r[1] * RAD, c = Math.cos(p);
    var x = c * Math.sin(l), y = Math.sin(p), z = c * Math.cos(l), k = 1 + (alt || 0);
    return { x: cx + scale * k * x, y: cy - scale * k * y, vis: z > 0 || k * Math.hypot(x, y) > 1.0 };
  }

  function strokeLeg(l, upto, opts) {
    var n = Math.max(10, Math.ceil(l.ang / RAD * (l.air ? 3 : 6)));
    var m = Math.max(1, Math.ceil(n * upto));
    var pts = [];
    for (var i = 0; i <= m; i++) {
      var f = Math.min(upto, i / n);
      pts.push(project(l.interp(f), opts.lifted ? l.lift * Math.sin(Math.PI * f) : 0));
    }
    ctx.beginPath();
    var pen = false;
    for (var j = 0; j < pts.length; j++) {
      var p = pts[j];
      if (!p.vis) { pen = false; continue; }
      if (pen) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pen = true; }
    }
    ctx.stroke();
  }

  function drawPlane(x, y, ang, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
    ctx.beginPath();
    var P = [[11, 0], [8, -1.4], [2.5, -1.6], [-2.5, -9.5], [-5, -9.5], [-2.2, -1.6], [-7.5, -1.5], [-9.6, -4.6], [-11.4, -4.6], [-10, -0.8]];
    ctx.moveTo(P[0][0], P[0][1]);
    for (var i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
    for (var j = P.length - 1; j >= 1; j--) ctx.lineTo(P[j][0], -P[j][1]);
    ctx.closePath();
    ctx.fillStyle = '#E0A800'; ctx.strokeStyle = '#061224'; ctx.lineWidth = 1.4 / s;
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function drawTrain(x, y, ang, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
    // top-down: two cars and a pointed power car at the front (+x)
    ctx.lineWidth = 1.1 / s; ctx.strokeStyle = '#061224';
    function car(x0, x1, nose) {
      ctx.beginPath();
      ctx.moveTo(x0 + 1.2, -3.2); ctx.lineTo(x1 - (nose ? 3.2 : 1.2), -3.2);
      if (nose) ctx.quadraticCurveTo(x1 + 1, -2.6, x1 + 1, 0), ctx.quadraticCurveTo(x1 + 1, 2.6, x1 - 3.2, 3.2);
      else ctx.quadraticCurveTo(x1, -3.2, x1, -2), ctx.lineTo(x1, 2), ctx.quadraticCurveTo(x1, 3.2, x1 - 1.2, 3.2);
      ctx.lineTo(x0 + 1.2, 3.2); ctx.quadraticCurveTo(x0, 3.2, x0, 2); ctx.lineTo(x0, -2); ctx.quadraticCurveTo(x0, -3.2, x0 + 1.2, -3.2);
      ctx.closePath(); ctx.fillStyle = '#E0A800'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#061224'; ctx.fillRect(x0 + 1.5, -0.9, x1 - x0 - (nose ? 5 : 3), 1.8);
    }
    car(-12, -2.6, false); car(-1.4, 9, true);
    ctx.restore();
  }

  function label(text, x, y, align, strong) {
    ctx.font = (strong ? '600 ' : '500 ') + (strong ? 14 : 12.5) + 'px ' + fontBody;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(6, 18, 36, 0.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = strong ? '#F2F5F0' : 'rgba(242, 245, 240, 0.72)';
    ctx.fillText(text, x, y);
  }

  var UNIQUE = [];
  STOPS.forEach(function (s, i) { if (!UNIQUE.some(function (u) { return u.name === s.name; })) UNIQUE.push({ name: s.name, at: s.at, first: i }); });

  function draw() {
    needsDraw = false;
    if (!countries) return;
    var st = state(T);
    var cam = camera(T);
    var c = center(); cx = c[0]; cy = c[1];
    var rot = following || !manualRotate ? [-cam.at[0], -cam.at[1], 0] : manualRotate;
    if (following) manualRotate = rot.slice();
    scale = baseR() * cam.z;
    projection.rotate(rot).translate([cx, cy]).scale(scale);
    rotFn = d3.geoRotation(rot);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // sea + atmosphere: a CSS layer behind the canvas, only its transform changes (no full-canvas repaint per frame)
    var tf = 'translate3d(' + (cx - 500).toFixed(2) + 'px,' + (cy - 500).toFixed(2) + 'px,0) scale(' + (scale / 500).toFixed(5) + ')';
    if (tf !== lastSphere) { lastSphere = tf; sphereEl.style.transform = tf; }

    ctx.beginPath(); path(graticule); ctx.strokeStyle = 'rgba(242, 245, 240, 0.045)'; ctx.lineWidth = 0.8; ctx.stroke();

    // land as one merged shape (fill + coastline from the same path), visited countries as a second merged shape
    ctx.beginPath(); path(land);
    ctx.fillStyle = '#1F4E69'; ctx.fill();
    ctx.strokeStyle = '#3A7899'; ctx.lineWidth = 0.9; ctx.stroke();
    visitedLand = visitedByStop[st.reached];
    ctx.beginPath(); path(visitedLand); ctx.fillStyle = '#2F7894'; ctx.fill();
    ctx.beginPath(); path(borders); ctx.strokeStyle = 'rgba(64, 128, 160, 0.7)'; ctx.lineWidth = 0.6; ctx.stroke();

    // route: finished legs, then the current one
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var curLeg = st.seg.kind === 'leg' ? st.seg.leg : -1;
    var doneLegs = st.seg.kind === 'leg' ? st.seg.leg : (st.seg.kind === 'intro' ? 0 : st.reached);
    function routeLeg(l, upto, drawing) {
      if (l.air) {
        ctx.setLineDash([]); ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'; ctx.lineWidth = 1.6; strokeLeg(l, upto, { lifted: false });
        ctx.strokeStyle = '#E0A800'; ctx.lineWidth = 1.8;
        ctx.setLineDash(drawing ? [5, 5] : []);
        strokeLeg(l, upto, { lifted: true });
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(224, 168, 0, 0.28)'; ctx.lineWidth = 5.5; strokeLeg(l, upto, { lifted: false });
        ctx.strokeStyle = '#E0A800'; ctx.lineWidth = 2.2; strokeLeg(l, upto, { lifted: false });
      }
    }
    for (var k = 0; k < doneLegs; k++) routeLeg(legs[k], 1, false);
    if (curLeg >= 0 && st.f > 0) routeLeg(legs[curLeg], st.f, true);

    // city dots
    UNIQUE.forEach(function (u) {
      var p = project(u.at, 0); if (!p.vis) return;
      var lit = u.first <= st.reached;
      ctx.beginPath();
      if (lit) {
        ctx.fillStyle = 'rgba(224, 168, 0, 0.22)'; ctx.arc(p.x, p.y, 8, 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, 2 * Math.PI); ctx.fillStyle = '#E0A800'; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = '#061224'; ctx.stroke();
      } else {
        ctx.arc(p.x, p.y, 2.6, 0, 2 * Math.PI); ctx.strokeStyle = 'rgba(242, 245, 240, 0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
    });

    // labels: current stop and the one before it only
    var cur = STOPS[st.reached], prev = st.reached > 0 ? STOPS[st.reached - 1] : null;
    var pc = project(cur.at, 0);
    if (pc.vis) label(cur.name, pc.x + 11, pc.y - 10, 'left', true);
    if (prev && prev.name !== cur.name) {
      var pp = project(prev.at, 0);
      if (pp.vis) {
        var close = Math.hypot(pp.x - pc.x, pp.y - pc.y) < 90;
        var left = close ? pp.x <= pc.x : false;
        var dy = close ? (pp.y >= pc.y ? 14 : -22) : -10;
        label(prev.name, pp.x + (left ? -11 : 11), pp.y + dy, left ? 'right' : 'left', false);
      }
    }

    // traveller
    if (st.seg.kind === 'leg') {
      var l = st.leg, here = project(st.at, st.alt);
      var f2 = Math.min(1, st.f + 0.004), f1 = Math.max(0, st.f - 0.004);
      var a2 = project(l.interp(f2), l.lift * Math.sin(Math.PI * f2)), a1 = project(l.interp(f1), l.lift * Math.sin(Math.PI * f1));
      var heading = Math.atan2(a2.y - a1.y, a2.x - a1.x);
      if (here.vis) {
        if (l.air) {
          var gs = project(st.at, 0);
          ctx.beginPath(); ctx.ellipse(gs.x, gs.y, 6, 3, heading, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'; ctx.fill();
          drawPlane(here.x, here.y, heading, 1.05);
        } else {
          drawTrain(here.x, here.y, heading, 1);
        }
      }
    } else {
      var hp = project(STOPS[st.reached].at, 0);
      if (hp.vis) {
        ctx.beginPath(); ctx.arc(hp.x, hp.y, 11, 0, 2 * Math.PI); ctx.strokeStyle = 'rgba(224, 168, 0, 0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    }

    updateHud(st);
    emitStop(st);
  }

  /* postcards.js listens: 'globe:stop' fires when the stop or its phase changes, and on every seek */
  var lastStopKey = '', seekFlag = true;
  function emitStop(st) {
    var k = st.seg.kind, phase = k;
    if (k === 'leg') phase = (T - st.seg.t0) / st.seg.dur < 0.5 ? 'leave' : 'travel';
    var key = st.reached + '|' + phase;
    if (key === lastStopKey && !seekFlag) return;
    lastStopKey = key;
    var seek = seekFlag; seekFlag = false;
    root.dispatchEvent(new CustomEvent('globe:stop', { bubbles: true, detail: { stop: st.reached, name: STOPS[st.reached].name, phase: phase, seek: seek } }));
  }
  function seekStop(i) {
    var sg = segs.filter(function (x) { return x.kind === 'dwell' && x.stop === i; })[0];
    if (!sg) return;
    if (playing) setPlaying(false);
    played = true; following = true; seekFlag = true;
    T = sg.t0 + sg.dur * 0.05; draw();
  }

  var lastHud = '', lastP = '';
  function updateHud(st) {
    var cur = STOPS[st.reached];
    var countrySet = {};
    for (var i = 0; i <= st.reached; i++) countrySet[STOPS[i].country] = 1;
    var nC = Object.keys(countrySet).length;
    var day = Math.max(1, Math.min(TOTAL_DAYS, Math.floor(st.day + 1e-6)));
    var km = Math.round(st.km / 10) * 10;
    var legText = '\u00a0';
    if (st.seg.kind === 'leg') {
      var to = STOPS[st.leg.to];
      legText = (st.leg.air ? 'Flying to ' : (to.note ? 'By ' + to.note + ' to ' : 'By train to ')) + to.name;
    } else if (st.seg.kind === 'outro' || (st.seg.kind === 'dwell' && st.reached === STOPS.length - 1)) {
      legText = 'Home';
    }
    var key = cur.name + legText + nC + day + km;
    if (key !== lastHud) {
      lastHud = key;
      hudCity.textContent = cur.name;
      hudLeg.textContent = legText;
      hudCountry.textContent = nC;
      hudDay.textContent = day;
      hudKm.textContent = km.toLocaleString('en-GB');
      scrub.setAttribute('aria-valuetext', cur.name + ', day ' + day + ' of 24');
    }
    var p = Math.round(T / TOTAL * 1000);
    if (+scrub.value !== p && document.activeElement !== scrub) scrub.value = p;
    var pp = (T / TOTAL * 100).toFixed(1);
    if (pp !== lastP) { lastP = pp; scrub.style.setProperty('--p', pp + '%'); }
  }

  function requestDraw() {
    if (playing || needsDraw) return;
    needsDraw = true;
    requestAnimationFrame(function () { if (needsDraw) draw(); });
  }

  function setPlaying(on) {
    playing = on;
    btnPlay.classList.toggle('is-playing', on);
    btnPlay.setAttribute('aria-label', on ? 'Pause the route' : 'Play the route');
    if (on) { lastTs = 0; requestAnimationFrame(tick); }
  }
  /* ?perf=1: frame-time log over the first and last 3 s of the route */
  var PERF = /[?&]perf=1/.test(location.search), perfLog = { start: [], end: [] }, perfPrinted = false;
  function perfNote(gap, cost) {
    if (!PERF) return;
    var b = T <= 3 ? perfLog.start : (T >= TOTAL - 3 ? perfLog.end : null);
    if (b) b.push([gap, cost, +T.toFixed(3)]);
  }
  function perfReport() {
    if (!PERF || perfPrinted) return; perfPrinted = true;
    function sum(a, i) { if (!a.length) return 'n/a'; var t = 0, w = 0; a.forEach(function (x) { t += x[i]; w = Math.max(w, x[i]); }); return 'avg ' + (t / a.length).toFixed(2) + ' ms, worst ' + w.toFixed(2) + ' ms'; }
    var out = { dpr: DPR, size: W + 'x' + H };
    ['start', 'end'].forEach(function (k) { out[k] = { frames: perfLog[k].length, interval: sum(perfLog[k], 0), draw: sum(perfLog[k], 1) }; });
    window.__perf = out; window.__perfLog = perfLog;
    console.log('[globe perf] ' + JSON.stringify(out));
  }
  function tick(ts) {
    if (!playing) return;
    if (!inView || document.hidden) { lastTs = 0; return; } // resumed by observer/visibility
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    var gap = lastTs && dt ? (ts - lastTs) : 0;
    lastTs = ts;
    T += dt;
    var c0 = performance.now();
    if (T >= TOTAL) { T = TOTAL; draw(); setPlaying(false); perfReport(); return; }
    draw();
    if (gap) perfNote(gap, performance.now() - c0);
    requestAnimationFrame(tick);
  }
  function play() {
    if (T >= TOTAL - 1e-3) T = 0;
    following = true; played = true;
    setPlaying(true);
  }
  // autoplay waits a beat so the scroll/decode work that brought the globe on screen is done before the zoom starts
  var autoTimer = 0;
  function autoPlay() {
    if (autoTimer) return;
    autoTimer = setTimeout(function () { autoTimer = 0; if (!played && inView) play(); }, 300);
  }
  function pause() { setPlaying(false); requestDraw(); }
  function setT(t) { if (playing) setPlaying(false); seekFlag = true; T = Math.max(0, Math.min(1, t)) * TOTAL; following = true; draw(); }

  btnPlay.addEventListener('click', function () { if (playing) pause(); else play(); });
  btnReplay.addEventListener('click', function () { T = 0; play(); });
  scrub.addEventListener('input', function () {
    if (playing) setPlaying(false);
    played = true; following = true; seekFlag = true;
    T = scrub.value / 1000 * TOTAL; draw();
  });

  // drag to spin: pauses playback and following until Play is pressed
  var drag = null;
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, rot: (manualRotate || projection.rotate()).slice() };
    played = true;
    if (playing) setPlaying(false);
    following = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var k = 0.35 / Math.max(1, scale / baseR());
    var r = drag.rot.slice();
    r[0] = drag.rot[0] + (e.clientX - drag.x) * k;
    if (e.pointerType !== 'touch') r[1] = Math.max(-80, Math.min(80, drag.rot[1] - (e.clientY - drag.y) * k));
    manualRotate = r; draw();
  });
  function endDrag() { drag = null; }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  document.addEventListener('visibilitychange', function () { if (!document.hidden && playing) { lastTs = 0; requestAnimationFrame(tick); } });

  var qs = new URLSearchParams(location.search);
  if (qs.get('export') === 'still') document.documentElement.classList.add('export-still');
  var fixedT = qs.has('t') ? parseFloat(qs.get('t')) : null;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var was = inView;
        inView = en.isIntersecting;
        if (en.intersectionRatio >= 0.5 && !played && !reduce && fixedT === null && countries) autoPlay();
        else if (inView && !was && playing) { lastTs = 0; requestAnimationFrame(tick); }
      });
    }, { threshold: [0, 0.5] }).observe(root);
  } else { inView = true; }

  window.addEventListener('resize', function () { resize(); if (!playing) draw(); });
  new ResizeObserver(function () { resize(); if (!playing) draw(); }).observe(root);

  fetch('vendor/countries-110m.json').then(function (r) {
    if (!r.ok) throw new Error('map ' + r.status);
    return r.json();
  }).then(function (w) {
    world = w;
    countries = true;
    land = topojson.merge(world, world.objects.countries.geometries);
    borders = topojson.mesh(world, world.objects.countries, function (a, b) { return a !== b; });

    // visited countries after each stop, merged once up front so no frame pays for it mid-route
    var seen = {};
    STOPS.forEach(function (sp, i) {
      seen[sp.country] = true;
      visitedByStop[i] = topojson.merge(world, world.objects.countries.geometries.filter(function (g) { return seen[g.properties.name]; }));
    });
    root.classList.add('is-live');
    hud.hidden = false; controls.hidden = false;
    if (fixedT !== null && !isNaN(fixedT)) T = Math.max(0, Math.min(1, fixedT)) * TOTAL;
    else if (reduce) T = TOTAL;
    resize(); draw();
    var r = root.getBoundingClientRect();
    if (!reduce && fixedT === null && !played && r.top < innerHeight - r.height * 0.5 && r.bottom > r.height * 0.5) autoPlay();
  }).catch(function () {
    document.documentElement.classList.add('no-globe');
  });

  window.tripGlobe = { setT: setT, seekStop: seekStop, play: play, pause: pause, total: TOTAL, state: function () { return { T: T, playing: playing, following: following }; } };
})();
