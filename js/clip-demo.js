/* Clip-style phone: made-up lines with word-by-word captions and a two-part title.
   Ported from the clipping business's own site demo; no names or marks. Pauses off screen; still frame under reduced motion. */
(function () {
  'use strict';
  var phone = document.querySelector('[data-clip-phone]');
  if (!phone) return;

  var CLIPS = [
    { setup: 'nobody tells you this', punch: 'about pricing',
      text: 'most coaches charge by the hour and that is exactly why they stay stuck' },
    { setup: 'the one habit that', punch: 'doubled our show',
      text: 'we stopped chasing big guests and answered one real question every week' },
    { setup: 'your first 100 sales', punch: "aren't the point",
      text: 'the first hundred teach you what to sell to the next thousand' }
  ];
  var WORD_MS = 270;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var setupEl = phone.querySelector('[data-cp-setup]');
  var punchEl = phone.querySelector('[data-cp-punch]');
  var titleEl = phone.querySelector('.cp-title');
  var capEl = phone.querySelector('[data-cp-caption]');
  var barEl = phone.querySelector('[data-cp-progress]');

  function chunks(text) {
    // 1-3 words per caption, short enough to stay big
    var words = text.split(/\s+/), out = [], cur = [];
    words.forEach(function (w) {
      var len = cur.join(' ').length + (cur.length ? 1 : 0) + w.length;
      if (cur.length && (cur.length >= 3 || len > 11)) { out.push(cur); cur = []; }
      cur.push(w);
    });
    if (cur.length) out.push(cur);
    return out;
  }

  function showChunk(words, on) {
    capEl.textContent = '';
    words.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'cp-w' + (i === on ? ' on' : '');
      s.textContent = w;
      capEl.appendChild(s);
      capEl.appendChild(document.createTextNode(' '));
    });
    // keep each caption on one line: shrink long ones to fit
    capEl.style.fontSize = '';
    if (capEl.scrollWidth > capEl.clientWidth) {
      var base = parseFloat(getComputedStyle(capEl).fontSize);
      capEl.style.fontSize = (base * capEl.clientWidth / capEl.scrollWidth * 0.97) + 'px';
    }
  }
  function setTitle(clip) { setupEl.textContent = clip.setup; punchEl.textContent = clip.punch; }

  var clipIdx = 0;
  if (reduce) {
    // one still frame, no loop
    setTitle(CLIPS[0]);
    showChunk(chunks(CLIPS[0].text)[1], 1);
    barEl.style.width = '35%';
    return;
  }

  var visible = false, timer = 0, resume = null;
  function wait(fn, ms) {
    timer = setTimeout(function () {
      timer = 0;
      if (!visible) { resume = fn; return; } // parked until the phone is back on screen
      fn();
    }, ms);
  }

  function playClip() {
    var clip = CLIPS[clipIdx], groups = chunks(clip.text);
    var total = groups.reduce(function (n, g) { return n + g.length; }, 0);
    var g = 0, w = 0, done = 0;
    setTitle(clip);
    titleEl.classList.remove('is-out');

    function step() {
      if (g >= groups.length) {
        titleEl.classList.add('is-out');
        capEl.textContent = '';
        wait(function () {
          clipIdx = (clipIdx + 1) % CLIPS.length;
          barEl.style.transition = 'none'; barEl.style.width = '0';
          void barEl.offsetWidth; barEl.style.transition = '';
          playClip();
        }, 650);
        return;
      }
      var words = groups[g];
      showChunk(words, w);
      if (w === 0) { capEl.classList.remove('cp-pop'); void capEl.offsetWidth; capEl.classList.add('cp-pop'); }
      done++;
      barEl.style.width = (done / total) * 100 + '%';
      var ms = WORD_MS + words[w].length * 12;
      w++;
      if (w >= words.length) { g++; w = 0; }
      wait(step, ms);
    }
    wait(step, 450);
  }

  // start and pause with visibility
  setTitle(CLIPS[0]);
  showChunk(chunks(CLIPS[0].text)[0], 0);
  var started = false;
  function setVisible(v) {
    visible = v;
    phone.classList.toggle('is-off', !v);
    if (v && !started) { started = true; capEl.textContent = ''; playClip(); }
    else if (v && resume && !timer) { var f = resume; resume = null; f(); }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { setVisible(es[0].isIntersecting); }).observe(phone);
  } else { setVisible(true); }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { setVisible(false); return; }
    var r = phone.getBoundingClientRect();
    setVisible(r.bottom > 0 && r.top < innerHeight);
  });
})();
