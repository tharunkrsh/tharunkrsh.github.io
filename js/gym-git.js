/* "Gym or git?": the HTML ships labelled; this turns it into a two-button quiz, then reveals and counts in. */
(function () {
  var root = document.querySelector('[data-gg]');
  if (!root) return;
  var pair = root.querySelector('[data-gg-pair]');
  var cards = Array.prototype.slice.call(pair.querySelectorAll('[data-gg-card]'));
  if (Math.random() < 0.5) { pair.appendChild(cards[0]); cards.reverse(); }
  cards.forEach(function (c, i) { c.querySelector('[data-gg-letter]').textContent = i ? 'B' : 'A'; });

  var ask = root.querySelector('[data-gg-ask]');
  var answer = root.querySelector('[data-gg-answer]');
  var verdict = root.querySelector('[data-gg-verdict]');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('is-quiz');
  ask.hidden = false;
  answer.hidden = false;

  function countIn(el) {
    var end = +el.getAttribute('data-gg-count');
    if (still) { el.textContent = end; return; }
    var t0 = performance.now(), dur = 1100, done = false;
    function step() {
      if (done) return;
      var p = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e);
      if (p < 1) requestAnimationFrame(step); else done = true;
    }
    el.textContent = '0';
    requestAnimationFrame(step);
    /* lands on the total even when frames are throttled (background tab) */
    setTimeout(function () { done = true; el.textContent = end; }, dur + 250);
  }

  answer.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-gg-pick]');
    if (!btn) return;
    var picked = cards[+btn.getAttribute('data-gg-pick')];
    var right = picked.getAttribute('data-gg-card') === 'gym';
    picked.classList.add('is-picked');
    root.classList.remove('is-quiz');
    root.classList.add('is-revealed');
    answer.hidden = true;
    ask.hidden = true;
    verdict.textContent = right ? 'Correct.' : 'Nope, that\u2019s GitHub.';
    verdict.classList.toggle('is-wrong', !right);
    verdict.setAttribute('tabindex', '-1');
    verdict.focus({ preventScroll: true });
    Array.prototype.forEach.call(root.querySelectorAll('[data-gg-count]'), countIn);
  });
})();
