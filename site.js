// Сайт Shooter Ready: язык, шкала разделов, кольцо, сцена разбора, руководство, отчёт, праздники. Без него страницы полные.
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, lang = root.lang, still = !root.classList.contains('move');
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };

{ // Предложить язык посетителя, не навязывая
  const links = $$('#langs a');
  links.forEach(a => a.addEventListener('click', () => store('lang', a.lang)));
  const want = store('lang') || (navigator.languages || [navigator.language]).map(l => l.slice(0, 2).replace('iw', 'he')).find(l => links.some(a => a.lang === l));
  const to = links.find(a => a.lang === want), bar = $('.suggest');
  if (to && want !== lang && bar && !store('stay')) {
    const a = $('a', bar);
    Object.assign(a, { href: to.href + location.hash, lang: to.lang, textContent: to.dataset.say });
    a.addEventListener('click', () => store('lang', to.lang));
    $('button', bar).addEventListener('click', () => { store('stay', 1); bar.hidden = true; });
    bar.hidden = false;
  }
}

$$('#menu a').forEach(a => a.addEventListener('click', () => $('#menu').hidePopover?.())); // «Другие приложения» — на этой же странице

{ // Шкала: пройденные разделы — уже сделанные выстрелы
  const dots = $$('.string a').map(a => [a, $(a.hash)]).filter(x => x[1]);
  if (dots.length) {
    const box = $('.string .wrap');
    let now = -2, wait = false;
    const look = () => {
      wait = false;
      const line = innerHeight * .45;
      let i = -1;
      dots.forEach(([, s], n) => { if (s.getBoundingClientRect().top < line) i = n; });
      if (i === now) return;
      now = i;
      dots.forEach(([a], n) => { a.classList.toggle('shot', n <= i); a.classList.toggle('at', n === i); });
      const a = dots[Math.max(i, 0)][0], b = box.getBoundingClientRect(), r = a.getBoundingClientRect();
      if (box.scrollWidth > box.clientWidth) box.scrollBy({ left: r.left + r.width / 2 - b.left - b.width / 2, behavior: still ? 'auto' : 'smooth' });
    };
    addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(look); } }, { passive: true });
    look();
  }
}

const NS = 'http://www.w3.org/2000/svg';
const dot = (ring, at) => { // at — доля круга от верха по часовой
  const c = document.createElementNS(NS, 'circle'), a = (at * 360 - 90) * Math.PI / 180;
  c.setAttribute('cx', 150 * Math.cos(a)); c.setAttribute('cy', 150 * Math.sin(a)); c.setAttribute('r', 5);
  $('.dots', ring).append(c);
};
const GAPS = [1, .18, .25, .18, .26, .18], SHOTS = GAPS.map((s => g => +(s += g).toFixed(2))(0)), PAR = 3;
const KIND = ['first', 'split', 'trans', 'split', 'trans', 'split'];
const say = (x, d = 2) => lang === 'ru' ? x.toFixed(d).replace('.', ',') : x.toFixed(d);

{ // Кольцо первого экрана: точки встают в темпе прохода
  const halo = $('.halo');
  if (halo) SHOTS.forEach(s => still ? dot(halo, s / PAR) : setTimeout(() => dot(halo, s / PAR), 500 + s * 1000));
}

{ // Проба: сигнал и шесть касаний
  const stage = $('.stage');
  if (stage) {
    const w = JSON.parse(stage.dataset.words), ring = $('.live', stage), clock = $('.clock', stage), note = $('.note', stage), go = $('.go', stage), made = $('.made', stage), live = $('.sr', stage);
    const hits = $$('.hit', stage), way = $('.targets', stage);
    let state = 'idle', shots = [], t0 = 0, timers = [], sound, frame;
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    const beep = () => {
      try {
        const o = sound.createOscillator(), g = sound.createGain();
        o.type = 'square'; o.frequency.value = 2250; g.gain.value = .07;
        o.connect(g).connect(sound.destination); o.start(); o.stop(sound.currentTime + .28);
      } catch { /* без звука тоже видно */ }
    };
    const clear = () => {
      timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(frame); shots = [];
      $('.dots', ring).replaceChildren(); ring.style.setProperty('--run', 0); way.style.setProperty('--way', 0);
      hits.forEach(h => h.classList.remove('on')); stage.classList.remove('wait', 'late'); made.hidden = true;
    };
    const idle = text => { clear(); state = 'idle'; clock.textContent = say(0); note.textContent = text || `par ${say(PAR)}`; go.textContent = text ? w.again : w.start; go.hidden = false; };
    const begin = () => {
      clear(); state = 'wait'; go.hidden = true;
      try { sound ??= new (window.AudioContext || window.webkitAudioContext)(); sound.resume(); } catch { /* нет звука */ }
      stage.classList.add('wait'); clock.textContent = w.ready; note.textContent = '';
      later(() => clock.textContent = w.standby, 1100);
      later(() => {
        beep(); state = 'run'; t0 = performance.now(); stage.classList.remove('wait'); note.textContent = w.tap; live.textContent = w.tap;
        const tick = now => {
          const s = Math.max(0, (now - t0) / 1000);
          if (s > 12) return idle();
          clock.textContent = say(s); ring.style.setProperty('--run', Math.min(1, s / PAR)); stage.classList.toggle('late', s > PAR);
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      }, 2300 + Math.random() * 1800);
    };
    const end = () => {
      cancelAnimationFrame(frame); state = 'done';
      const total = shots.at(-1), gaps = shots.map((s, i) => s - (shots[i - 1] ?? 0));
      clock.textContent = say(total); ring.style.setProperty('--run', Math.min(1, total / PAR)); stage.classList.toggle('late', total > PAR);
      note.textContent = total <= PAR ? '✓ ' + w.under : w.over;
      $('.bar', made).innerHTML = gaps.map((g, i) => `<i class="${KIND[i]}" style="flex:${Math.max(g, .01)}"></i>`).join('');
      $('.chips', made).innerHTML = gaps.map((g, i) => `<li class="${KIND[i]}">${say(g)}</li>`).join('');
      made.hidden = false; go.textContent = w.again; go.hidden = false; live.textContent = `${say(total)} — ${note.textContent}`;
    };
    const tap = () => {
      if (state === 'idle') return begin();
      if (state === 'wait') return idle(w.early);
      if (state !== 'run') return;
      const s = (performance.now() - t0) / 1000;
      if (shots.length && s - shots.at(-1) < .04) return;
      shots.push(s); dot(ring, Math.min(s / PAR, 1)); hits[shots.length - 1].classList.add('on');
      way.style.setProperty('--way', [0, 0, .5, .5, 1, 1][shots.length - 1]);
      note.textContent = `${shots.length} ${w.of6}`;
      if (shots.length === 6) end();
    };
    const pad = $('.tapring', stage);
    pad.addEventListener('pointerdown', ev => { if (ev.button === 0) tap(); });
    pad.addEventListener('keydown', ev => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) { ev.preventDefault(); tap(); } });
    go.addEventListener('click', () => { begin(); pad.focus({ preventScroll: true }); });
    idle();
  }
}

{ // Разбор: прокрутка ведёт проход, потом называет части
  const box = $('.apart');
  if (box) {
    const hold = $('.hold', box), count = $('.count', box), hits = $$('.hit', box), parts = $$('.parts li', box), way = $('.targets', box), total = SHOTS.at(-1);
    const paint = p => {
      const t = Math.min(1, p / .55) * total, n = SHOTS.filter(s => s <= t + .001).length, k = Math.max(0, (p - .55) / .45);
      count.textContent = say(t); hold.style.setProperty('--done', t / total); hold.style.setProperty('--split', Math.min(1, k * 5));
      hits.forEach((h, i) => h.classList.toggle('on', i < n)); way.style.setProperty('--way', n > 4 ? 1 : n > 2 ? .5 : 0);
      parts.forEach((l, i) => l.classList.toggle('on', k > .12 + i * .24));
    };
    if (still) paint(1);
    else {
      let wait = false;
      const look = () => {
        wait = false;
        const r = box.getBoundingClientRect(), span = r.height - hold.offsetHeight;
        paint(span < 100 ? 1 : Math.min(1, Math.max(0, (112 - r.top) / (span * .92))));
      };
      addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(look); } }, { passive: true });
      addEventListener('resize', look); look();
    }
  }
}

if ($('.gbook')) { // Руководство: обложки, одна глава, поиск, устройство
  const chaps = $$('.chap'), front = $('.gfront'), field = $('[type=search]'), found = $('.found'), back = $('.back'), next = $('.next');
  const plain = s => s.toLowerCase().replace(/[’‘׳]/g, "'").normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '').replace(/ё/g, 'е');
  let dev = '';
  const shown = el => !dev || !el.closest('[data-devs]') || el.closest('[data-devs]').dataset.devs.split(' ').includes(dev);
  const device = d => {
    dev = d; $$('[data-dev]').forEach(b => b.setAttribute('aria-pressed', b.dataset.dev === d));
    $$('.gfront [data-devs], .toc [data-devs]').forEach(x => x.hidden = !shown(x));
    $$('.group').forEach(g => g.hidden = !$$('li', g).some(l => !l.hidden));
  };
  const open = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id === 'iphone') { device('iphone'); history.replaceState(null, '', location.pathname + location.search); return open(); }
    if (id === 'more') { $('#more').scrollIntoView(); return; } // полка под руководством: открытая глава остаётся
    const el = id && document.getElementById(id), c = el && el.closest('.chap');
    root.classList.toggle('reading', !!c); root.classList.remove('seeking');
    chaps.forEach(x => x.classList.toggle('now', x === c));
    $$('.toc a').forEach(a => a.classList.toggle('at', !!c && (a.hash === '#' + c.id || a.hash === '#' + id)));
    if (!c) { scrollTo(0, 0); return; }
    const list = chaps.filter(shown), i = list.indexOf(c);
    [[back, list[i - 1], '←'], [next, list[i + 1], '→']].forEach(([a, to]) => { a.hidden = !to; if (to) { a.href = '#' + to.id; a.textContent = $('h2', to).textContent; } });
    if (el === c) scrollTo({ top: 0, behavior: 'instant' }); else { el.scrollIntoView({ behavior: 'instant' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2000); }
  };
  // Поиск: каждый абзац и пункт — место; окончания слов открыты
  let places;
  const seek = () => {
    const q = plain(field.value).split(/\s+/).filter(x => x.length > 1).map(x => x.length > 5 ? x.slice(0, -2) : x.length > 4 ? x.slice(0, -1) : x);
    root.classList.toggle('seeking', q.length > 0); found.hidden = !q.length;
    if (!q.length) return;
    places ??= chaps.flatMap(c => $$('h2,h3,h4,.words p,.words li', c).map((el, i) => {
      el.id ||= `${c.id}-${i}`;
      return { el, c, text: el.textContent, low: plain(el.textContent), top: el.matches('h2') ? 30 : el.matches('h3,h4') ? 12 : 0, head: plain($('h2', c).textContent) };
    }));
    const hits = places.map(p => ({ p, s: q.every(x => p.low.includes(x) || p.head.includes(x)) && q.some(x => p.low.includes(x)) ? p.top + q.filter(x => p.head.includes(x)).length * 4 + 10 - Math.min(9, p.text.length / 90) + (shown(p.el) ? 20 : 0) : 0 }))
      .filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 24);
    $('ol', found).replaceChildren(...hits.map(({ p }) => {
      const li = document.createElement('li'), a = document.createElement('a'), sm = document.createElement('small');
      a.href = '#' + p.el.id; sm.textContent = $('h2', p.c).textContent;
      let at = Math.max(0, Math.min(...q.map(x => p.low.indexOf(x)).filter(x => x >= 0)) - 50);
      if (at) at = p.text.indexOf(' ', at) + 1;
      a.append(sm, (at ? '… ' : '') + p.text.slice(at, at + 170) + (p.text.length > at + 170 ? '…' : ''));
      li.append(a); return li;
    }));
    $('p', found).hidden = hits.length > 0;
  };
  field.addEventListener('input', seek);
  $$('[data-dev]').forEach(b => b.addEventListener('click', () => device(b.dataset.dev)));
  addEventListener('hashchange', open); device(''); open();
}

{ // Отчёт о проблеме
  const box = $('.reportform');
  if (box) {
    const t = $('textarea', box), cp = $('#cp', box);
    $('#go', box).addEventListener('click', () => open(box.dataset.to + encodeURIComponent(t.value.slice(0, 5000)), '_blank', 'noopener'));
    cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } cp.textContent = cp.dataset.done; });
  }
}

if (window.Festive && $('.hero')) { // Праздники: FestiveKit/web, в обычный день не рисует и не грузит ничего. ?holiday=hanukkah — посмотреть другой
  const holiday = new URLSearchParams(location.search).get('holiday') || undefined;
  const f = Festive.start({ language: lang, hero: $('.hero'), caps: '.hero .pill, .show .iphone img', words: '.hero h1, .hero .lead, .hero .facts', dark: true, holiday });
  if (f && f.holiday) {
    // Набор живёт только в первом экране. На остальной странице — свой неподвижный слой: падающее за словами, ответ на нажатие поверх
    const fall = document.createElement('div'), over = document.createElement('div'), dusk = matchMedia('(prefers-color-scheme: dark)');
    fall.className = 'fall'; over.className = 'fall over'; $('main').before(fall, over);
    let rest, from;
    const lift = () => { if (rest.on) over.append(fall.lastChild); };
    const lay = () => { rest?.stop(); rest = Festive.start({ language: lang, hero: fall, dark: dusk.matches, garland: false, holiday: f.holiday }); lift(); };
    lay(); dusk.addEventListener('change', lay);
    // Проба с мишенями (.stage) не отвечает снегом: там считают время
    document.addEventListener('pointerdown', ev => { from = ev.isPrimary && !ev.button && !ev.target.closest('.hero, .top, .string, .stage, [popover]') ? ev : null; }, { passive: true });
    document.addEventListener('pointerup', ev => {
      if (from && Math.hypot(ev.clientX - from.clientX, ev.clientY - from.clientY) < 10 && ev.timeStamp - from.timeStamp < 500) rest.tap(ev.clientX, ev.clientY);
      from = null;
    }, { passive: true });
    const b = Object.assign(document.createElement('button'), { className: 'ghost fest', type: 'button' });
    const set = () => { b.setAttribute('aria-pressed', f.on); root.classList.toggle('party', f.on); };
    b.textContent = f.label; b.addEventListener('click', () => { f.toggle(); rest.set(f.on); lift(); set(); }); set();
    $('.hero .act').append(b);
  }
}
