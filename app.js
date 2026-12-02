{
  // ---------- storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('mr.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('mr.' + k, JSON.stringify(v)); } catch {} },
  };
  let history = store.get('history', []);
  let settings = Object.assign({ goal: 4, off: [], beeps: true }, store.get('settings', {}));
  let weights = store.get('weights', {});
  let pick = store.get('pick', null); // { date, wid }

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WATCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="12" height="14" rx="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 5 L9.6 2 h4.8 L15 5 M9 19 l.6 3 h4.8 l.6-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';

  // ---------- dates ----------
  const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const todayKey = () => dayKey(new Date());
  const weekStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const fmt = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  // ---------- workout helpers ----------
  const byId = (id) => WORKOUTS.find((w) => w.id === id) || HOME_WORKOUTS.find((w) => w.id === id);
  const isHome = (h) => h.where === 'home';
  const gymLog = () => history.filter((h) => !isHome(h));
  const blockSecs = (b) => b.type === 'timed'
    ? b.segments.reduce((a, s) => a + s[0], 0)
    : b.items.reduce((a, it) => a + it.s * (45 + b.rest), 0);
  const mins = (w) => Math.round(w.blocks.reduce((a, b) => a + blockSecs(b), 0) / 60);
  const available = (w) => w.home || w.blocks.every((b) => !b.eq || !settings.off.includes(b.eq));
  const blockSummary = (b) => {
    if (b.type === 'sets') return b.items.map((i) => i.n.replace(/^[A-C]\d · /, '')).join(' · ');
    const labels = [...new Set(b.segments.map((s) => s[1].replace(/ \d+ of \d+$/, '')))];
    if (b.segments.length === 1) return b.segments[0][2];
    if (b.segments.length > 4) return `${labels.join(' / ')} · ${b.segments.length} segments`;
    return b.segments.map((s) => `${fmt(s[0]).replace(/:00$/, '')} min ${s[1].toLowerCase()}`).join(', ');
  };
  const movesFor = (b) => b.type === 'sets' ? b.items.map((i) => i.n)
    : [...new Set(b.segments.map((s) => s[1]))].filter((n) => guideKey(n));
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".18"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg>';
  const nameBtn = (name, cls) => guideKey(name)
    ? `<button class="gl ${cls}" data-guide="${guideKey(name)}">${esc(name.replace(/^[A-C]\d · /, ''))}${PLAY}</button>`
    : `<span class="${cls}">${esc(name)}</span>`;
  const inWeek = (list) => { const ws = weekStart().getTime(); return list.filter((h) => new Date(h.date).getTime() >= ws); };
  const thisWeek = () => inWeek(gymLog());
  const thisWeekHome = () => inWeek(history.filter(isHome));
  const lastDone = (id) => { const h = history.filter((x) => x.wid === id).map((x) => x.date).sort().pop(); return h ? new Date(h).getTime() : 0; };

  function plannedFocus() {
    const n = thisWeek().filter((h) => dayKey(h.date) !== todayKey()).length;
    let f = WEEK_PLAN[Math.min(n, WEEK_PLAN.length - 1)];
    const last = gymLog()[gymLog().length - 1];
    const yesterday = dayKey(Date.now() - 864e5);
    if (last && dayKey(last.date) === yesterday && f === 'hiit' && last.focus === 'hiit') f = 'cardio';
    if (f === 'recovery' && n < settings.goal - 1) f = 'mixed';
    return f;
  }

  function candidates(focus) {
    const lastStrength = [...gymLog()].reverse().map((h) => byId(h.wid)).find((w) => w && w.part);
    let list = WORKOUTS.filter((w) => w.focus === focus && available(w));
    if (!list.length) list = WORKOUTS.filter(available);
    return list
      .map((w, i) => ({ w, i, t: lastDone(w.id), same: lastStrength && w.part && w.part === lastStrength.part ? 1 : 0 }))
      .sort((a, b) => a.same - b.same || a.t - b.t || a.i - b.i)
      .map((x) => x.w);
  }

  let focus = null;
  let swap = 0;
  function currentWorkout() {
    if (pick && pick.date === todayKey() && byId(pick.wid) && !focus) return byId(pick.wid);
    const list = candidates(focus || plannedFocus());
    return list[swap % list.length];
  }

  // ---------- today view ----------
  function renderWeek() {
    const ws = weekStart();
    const done = new Set(thisWeek().map((h) => dayKey(h.date)));
    const homeDone = new Set(thisWeekHome().map((h) => dayKey(h.date)));
    const names = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    $('#week').innerHTML = names.map((n, i) => {
      const d = new Date(ws); d.setDate(ws.getDate() + i);
      const k = dayKey(d);
      return `<div class="day ${done.has(k) ? 'done' : ''} ${k === todayKey() ? 'today' : ''} ${homeDone.has(k) ? 'home' : ''}">${n}<i>${d.getDate()}</i></div>`;
    }).join('');
    const tw = thisWeek();
    const strength = tw.filter((h) => h.focus === 'strength' || (byId(h.wid) || {}).part).length;
    const left = Math.max(0, settings.goal - tw.length);
    const hw = thisWeekHome().length;
    $('#weeknote').innerHTML = `<b>${tw.length} of ${settings.goal}</b> gym mornings · ${strength} with strength` +
      (left ? ` · ${left} to go` : ' · goal hit') + (hw ? ` · <span class="hometag">${hw} home bonus</span>` : '');
    $('#today-date').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  }

  function renderFocus() {
    const planned = plannedFocus();
    const active = focus || (pick && pick.date === todayKey() && byId(pick.wid) ? byId(pick.wid).focus : planned);
    $('#focusrow').innerHTML = Object.entries(FOCUS).map(([k, v]) =>
      `<button class="chip" data-focus="${k}" aria-pressed="${k === active}">${v}${k === planned ? '<small>up next</small>' : ''}</button>`).join('');
  }

  function renderHero() {
    const w = currentWorkout();
    const doneToday = gymLog().filter((h) => dayKey(h.date) === todayKey());
    $('#hero').innerHTML = `
      ${doneToday.length ? `<span class="donebadge">Done today: ${esc(doneToday.map((h) => h.name).join(', '))}</span>` : ''}
      <div class="kicker">${esc(FOCUS[w.focus])}</div>
      <h3>${esc(w.name)}</h3>
      <div class="meta"><span><b>${mins(w)}</b> min</span><span><b>${w.blocks.length}</b> blocks</span></div>
      <p class="blurb">${esc(w.blurb)}</p>
      <ol class="blocks">${w.blocks.map((b) => `
        <li class="blk">${nameBtn(b.machine, 'm')}<span class="t">${Math.round(blockSecs(b) / 60)} min</span>
        ${movesFor(b).length ? `<span class="chips">${movesFor(b).map((n) => nameBtn(n, 'mv')).join('')}</span>` : `<span class="d">${esc(blockSummary(b))}</span>`}
        <span class="watch">${WATCH}Watch: ${esc(b.watch)}</span></li>`).join('')}
      </ol>
      <div class="actions">
        <button class="btn go" id="start">Start workout</button>
        <button class="btn ghost" id="swap">Another</button>
      </div>`;
    $('#start').onclick = () => startPlayer(w);
    $('#swap').onclick = () => { if (!focus) focus = w.focus; swap++; pick = null; store.set('pick', null); renderToday(); };
  }

  // ---------- home bonus ----------
  let homeSwap = 0;
  let homePick = store.get('homePick', null);
  function homeSuggestion() {
    if (homePick && homePick.date === todayKey() && byId(homePick.wid)) return byId(homePick.wid);
    const gymToday = gymLog().filter((h) => dayKey(h.date) === todayKey()).map((h) => byId(h.wid)).pop() || currentWorkout();
    const key = gymToday ? (gymToday.part && gymToday.focus === 'strength' ? gymToday.part : gymToday.focus) : 'none';
    const want = HOME_PAIR[key] || 'full';
    const lastH = (id) => { const d = history.filter((h) => h.wid === id).map((h) => h.date).sort().pop(); return d ? new Date(d).getTime() : 0; };
    const order = [...HOME_WORKOUTS].sort((a, b) => (a.focus === want ? 0 : 1) - (b.focus === want ? 0 : 1) || lastH(a.id) - lastH(b.id));
    return order[homeSwap % order.length];
  }
  const kitLabel = (w) => w.weights && w.weights.length ? `Dumbbells: ${w.weights.join(' / ')} lb` : 'No weights needed';
  function renderHome() {
    const w = homeSuggestion();
    const done = history.filter((h) => isHome(h) && dayKey(h.date) === todayKey());
    const moves = w.blocks.flatMap(movesFor);
    $('#homecard').innerHTML = `
      <div class="hc-top"><span class="hc-label">Bonus · later at home</span>${done.length ? '<span class="hc-done">Done today</span>' : ''}</div>
      <h3>${esc(w.name)}</h3>
      <div class="meta"><span><b>${mins(w)}</b> min</span><span>${esc(HOME_FOCUS[w.focus])}</span><span>${kitLabel(w)}</span></div>
      <p class="blurb">${esc(w.blurb)}</p>
      <span class="chips">${moves.map((n) => nameBtn(n, 'mv')).join('')}</span>
      <div class="actions"><button class="btn home" id="hstart">Start bonus</button><button class="btn ghost" id="hswap">Another</button></div>`;
    $('#hstart').onclick = () => startPlayer(w);
    $('#hswap').onclick = () => { homeSwap++; homePick = null; store.set('homePick', null); renderHome(); };
  }

  function renderToday() { renderWeek(); renderFocus(); renderHero(); renderHome(); }

  $('#focusrow').addEventListener('click', (e) => {
    const b = e.target.closest('[data-focus]'); if (!b) return;
    focus = b.dataset.focus; swap = 0; pick = null; store.set('pick', null); renderToday();
  });

  // ---------- library ----------
  let libWhere = 'gym';
  function renderLibrary() {
    document.querySelectorAll('#libseg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.where === libWhere)));
    $('#libnote').textContent = libWhere === 'gym' ? 'Morning workouts on Planet Fitness equipment. Tap one to make it today’s workout.' : 'Bonus sessions with a mat and your 5, 10 and 20 lb dumbbells. Tap one to make it today’s bonus.';
    const cats = libWhere === 'gym' ? FOCUS : HOME_FOCUS;
    const pool = libWhere === 'gym' ? WORKOUTS : HOME_WORKOUTS;
    $('#library').innerHTML = Object.entries(cats).map(([k, v]) => {
      const ws = pool.filter((w) => w.focus === k);
      if (!ws.length) return '';
      return `<div class="group"><h2>${v}<span>${ws.length}</span></h2>${ws.map((w) => `
        <button class="card ${available(w) ? '' : 'off'}" data-w="${w.id}">
          <span class="n">${esc(w.name)}</span><span class="t">${mins(w)} min</span>
          <span class="s">${esc(w.home ? kitLabel(w) + ' · ' + HOME_FOCUS[w.focus] : w.blocks.map((b) => b.machine).join(' → '))}${available(w) ? '' : ' · needs equipment you switched off'}</span>
        </button>`).join('')}</div>`;
    }).join('');
  }
  function renderGuideList() {
    const groups = {};
    Object.entries(GUIDE).forEach(([k, g]) => { const grp = g.kind.replace(/ \(.*\)/, ''); (groups[grp] = groups[grp] || []).push([k, g]); });
    $('#guidelist').innerHTML = Object.entries(groups).map(([grp, list]) => `<div class="group"><h2>${esc(grp)}<span>${list.length}</span></h2>${list.map(([k, g]) => `
      <button class="card" data-guide="${k}"><span class="n">${esc(g.t)}</span><span class="t">${g.v ? PLAY : ''}</span><span class="s">${esc(g.works)}</span></button>`).join('')}</div>`).join('');
  }
  $('#libseg').addEventListener('click', (e) => { const b = e.target.closest('[data-where]'); if (!b) return; libWhere = b.dataset.where; renderLibrary(); });
  $('#library').addEventListener('click', (e) => {
    const b = e.target.closest('[data-w]'); if (!b) return;
    if (byId(b.dataset.w).home) { homePick = { date: todayKey(), wid: b.dataset.w }; store.set('homePick', homePick); }
    else { pick = { date: todayKey(), wid: b.dataset.w }; store.set('pick', pick); focus = null; swap = 0; }
    show('today');
  });

  // ---------- history ----------
  function renderHistory() {
    const tw = thisWeek();
    const total = history.reduce((a, h) => a + (h.mins || 0), 0);
    let streak = 0;
    for (let i = 0; ; i++) {
      const ws = weekStart(); ws.setDate(ws.getDate() - 7 * i);
      const we = new Date(ws); we.setDate(ws.getDate() + 7);
      const n = gymLog().filter((h) => { const t = new Date(h.date); return t >= ws && t < we; }).length;
      if (n >= settings.goal) streak++; else if (i > 0) break;
      if (i > 104) break;
    }
    $('#stats').innerHTML = `
      <div class="stat"><b>${tw.length}<small>+${thisWeekHome().length}</small></b><span>gym + home this week</span></div>
      <div class="stat"><b>${streak}</b><span>goal weeks in a row</span></div>
      ${total < 120 ? `<div class="stat"><b>${total}</b><span>minutes logged</span></div>` : `<div class="stat"><b>${Math.round(total / 60)}</b><span>hours logged</span></div>`}`;
    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const ws = weekStart(); ws.setDate(ws.getDate() - 7 * i);
      const we = new Date(ws); we.setDate(ws.getDate() + 7);
      weeks.push({ label: `${ws.getMonth() + 1}/${ws.getDate()}`, n: gymLog().filter((h) => { const t = new Date(h.date); return t >= ws && t < we; }).length });
    }
    const max = Math.max(settings.goal, ...weeks.map((w) => w.n));
    $('#bars').innerHTML = weeks.map((w) => `<div class="bar ${w.n >= settings.goal ? 'hit' : ''}"><em>${w.n || ''}</em><i style="height:${(w.n / max) * 80}%"></i>${w.label}</div>`).join('');
    const rows = [...history].reverse();
    $('#log').innerHTML = rows.length ? rows.map((h) => `
      <li><span class="n">${esc(h.name)}${isHome(h) ? ' <span class="hometag">Home</span>' : ''}</span>
      <span class="s">${new Date(h.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · ${h.mins} min${h.feel ? ' · felt ' + esc(h.feel) : ''}</span>
      <button data-del="${esc(h.id)}" aria-label="Delete">Delete</button></li>`).join('')
      : '<li class="empty">Nothing logged yet. Finish a workout and tap Log it.</li>';
  }
  $('#log').addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    history = history.filter((h) => h.id !== b.dataset.del); store.set('history', history); renderHistory();
  });

  // ---------- settings ----------
  function renderSettings() {
    document.querySelectorAll('#goal button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.goal === settings.goal)));
    $('#sound').innerHTML = `<label class="toggle"><span>Beep at changes<small>${canMix() || !isIOS ? 'Quiet beeps that mix with your podcast or music, never pause it.' : 'This phone can’t mix sounds with your podcast, so beeps stay off. The screen flashes at each change instead.'}</small></span>
      <input type="checkbox" id="beeps" ${settings.beeps ? 'checked' : ''} ${canMix() || !isIOS ? '' : 'disabled'}></label>`;
    $('#beeps').onchange = (e) => { settings.beeps = e.target.checked; store.set('settings', settings); };
    $('#equip').innerHTML = EQUIPMENT.map(([k, v]) => `
      <label class="toggle"><span>${v}</span><input type="checkbox" data-eq="${k}" ${settings.off.includes(k) ? '' : 'checked'}></label>`).join('');
  }
  $('#goal').addEventListener('click', (e) => {
    const b = e.target.closest('[data-goal]'); if (!b) return;
    settings.goal = +b.dataset.goal; store.set('settings', settings); renderSettings();
  });
  $('#equip').addEventListener('change', (e) => {
    const k = e.target.dataset.eq; if (!k) return;
    settings.off = e.target.checked ? settings.off.filter((x) => x !== k) : [...settings.off, k];
    store.set('settings', settings);
  });
  $('#reset').addEventListener('click', () => {
    if (!confirm('Clear all history and saved weights on this phone?')) return;
    history = []; weights = {}; store.set('history', history); store.set('weights', weights);
    renderHistory();
  });

  // ---------- guide sheet ----------
  const list = (title, items, ordered) => items && items.length
    ? `<h3>${title}</h3><${ordered ? 'ol' : 'ul'}>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>` : '';
  function openSheet(kind, title, body) {
    $('#sh-kind').textContent = kind; $('#sh-title').textContent = title; $('#sh-body').innerHTML = body;
    $('#sheet').hidden = false; $('#sh-body').scrollTop = 0;
  }
  function closeSheet() { $('#sh-body').innerHTML = ''; $('#sheet').hidden = true; }
  function openGuide(key) {
    const g = GUIDE[key]; if (!g) return;
    let video = '<div class="novideo">No video for this one — the steps below cover it.</div>';
    if (g.v) {
      const [id, st, en, src] = g.v;
      const q = `start=${st}${en ? `&end=${en}` : ''}&autoplay=1&mute=1&controls=0&disablekb=1&fs=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3`;
      const url = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${q}`;
      video = `<div class="vid"><iframe id="vid" src="${url}" data-src="${url}" title="${esc(g.t)} demo" tabindex="-1"
        allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe><i class="vshield" aria-hidden="true"></i></div>
        <div class="vbar"><button class="btn ghost small" id="replay">Replay</button>
        <span class="credit">Silent demo · your audio keeps playing · Video: ${esc(src)} · <a href="https://www.youtube.com/watch?v=${encodeURIComponent(id)}&t=${st}s" target="_blank" rel="noopener">Watch with sound on YouTube</a></span></div>`;
    }
    openSheet(g.kind, g.t, `${video}
      <div class="facts"><div><b>Where</b>${esc(g.where)}</div><div><b>Works</b>${esc(g.works)}</div></div>
      ${list('Set up', g.setup, true)}${list('How to do it', g.steps, true)}${list('Form tips', g.cues)}${list('Avoid', g.avoid)}`);
  }
  function openHelp() {
    openSheet('Help', 'How Morning Rotation works', `
      <ol class="howlist">
        <li><b>Today</b> suggests a gym workout for the morning, using only Planet Fitness equipment. Over a week it rotates cardio + strength, strength, intervals, strength and endurance, so you get two strength days without planning it. Tap a focus chip or <b>Another</b> to change it.</li>
        <li><b>Bonus · later at home</b> is optional: a short mat, bodyweight or 5/10/20 lb dumbbell session picked to complement the morning (legs at home after an upper-body gym day, stretching after intervals). It counts separately from your gym goal.</li>
        <li><b>Tap any machine or exercise name</b> (the ones with a play icon) for a demo video, setup and form tips. It works mid-workout too.</li>
        <li><b>Start on your Apple Watch</b> with the workout type shown (Indoor Walk, Rower, Traditional Strength Training…). When the app says switch, swipe right on the watch, tap <b>New</b>, pick the next type.</li>
        <li><b>Start workout</b> runs a timer for each machine and beeps at every change. Strength blocks are a checklist: tap a set number when you finish it and a rest timer starts. Type the weight you used and it’s remembered next time.</li>
        <li><b>Log it</b> at the end to track your week. Everything stays on this phone.</li>
      </ol>
      <h3>Words you’ll see</h3>
      <dl class="gloss">${GLOSSARY.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>`);
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('#replay')) { const f = $('#vid'); if (f) f.src = f.dataset.src + '&r=' + Date.now(); return; }
    const g = e.target.closest('[data-guide]'); if (g) { e.preventDefault(); openGuide(g.dataset.guide); return; }
    if (e.target.closest('[data-close]')) closeSheet();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
  $('#help').addEventListener('click', openHelp);

  // ---------- tabs ----------
  function show(view) {
    document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== 'view-' + view; });
    document.querySelectorAll('#tabs button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.view === view));
    if (view === 'today') renderToday();
    if (view === 'library') { renderLibrary(); renderGuideList(); }
    if (view === 'history') renderHistory();
    if (view === 'settings') renderSettings();
    if (location.hash.slice(1) !== view) history_replace(view);
    window.scrollTo(0, 0);
  }
  const history_replace = (v) => { try { window.history.replaceState(null, '', '#' + v); } catch {} };
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); });

  // ---------- sound + wake lock ----------
  let audio = null, wake = null;
  // 'ambient' lets beeps mix quietly with a podcast or music instead of pausing it (Safari 16.4+).
  const canMix = () => { try { return 'audioSession' in navigator; } catch { return false; } };
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const beepsAllowed = () => settings.beeps && (canMix() || !isIOS);
  function startAudio() {
    if (!beepsAllowed() || audio) return;
    try { if (canMix()) navigator.audioSession.type = 'ambient'; } catch {}
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { audio = null; }
  }
  function flash() {
    const el = $('#player'); if (!el) return;
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  function beep(freq = 880, dur = 0.15, n = 1) {
    if (n > 1) flash();
    if (!audio) return;
    for (let i = 0; i < n; i++) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * (dur + 0.08);
      o.frequency.value = freq; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.02);
    }
    try { navigator.vibrate && navigator.vibrate(200); } catch {}
  }
  async function lockScreen() { try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch {} }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && P) { lockScreen(); tick(); } });

  // ---------- player ----------
  let P = null, timer = null;

  function startPlayer(w) {
    startAudio();
    lockScreen();
    P = { w, bi: 0, si: 0, running: false, endsAt: 0, remain: 0, started: Date.now(), done: {}, rest: null, feel: null, finished: false };
    $('#player').hidden = false;
    document.body.style.overflow = 'hidden';
    enterBlock(0);
    clearInterval(timer); timer = setInterval(tick, 250);
  }

  function enterBlock(i) {
    P.bi = i; P.si = 0; P.rest = null;
    const b = P.w.blocks[i];
    if (b && b.type === 'timed') { P.remain = b.segments[0][0]; P.running = false; }
    beep(660, 0.12, 2);
    renderPlayer();
  }

  function nextBlock() { if (P.bi + 1 < P.w.blocks.length) enterBlock(P.bi + 1); else finish(); }

  function tick() {
    if (!P || P.finished) return;
    const now = Date.now();
    $('#p-elapsed').textContent = fmt((now - P.started) / 1000);
    const b = P.w.blocks[P.bi];
    if (b.type === 'timed' && P.running) {
      let left = (P.endsAt - now) / 1000;
      while (left <= 0) {
        if (P.si + 1 < b.segments.length) {
          P.si++; P.endsAt += b.segments[P.si][0] * 1000; left = (P.endsAt - now) / 1000;
          beep(990, 0.2, 2); renderPlayer(); return;
        } else { P.running = false; beep(1200, 0.3, 3); nextBlock(); return; }
      }
      P.remain = left;
      const sec = Math.ceil(left);
      if (sec <= 3 && sec !== P.lastBeep) { P.lastBeep = sec; beep(700, 0.08); }
      updateClock();
    }
    if (P.rest) {
      const left = (P.rest.endsAt - now) / 1000;
      const el = $('#rest-left');
      if (left <= 0) { P.rest = null; beep(990, 0.2, 2); renderPlayer(); }
      else if (el) el.textContent = fmt(left);
    }
    progress();
  }

  function progress() {
    const total = P.w.blocks.reduce((a, b) => a + blockSecs(b), 0);
    let done = P.w.blocks.slice(0, P.bi).reduce((a, b) => a + blockSecs(b), 0);
    const b = P.w.blocks[P.bi];
    if (b && b.type === 'timed') done += b.segments.slice(0, P.si).reduce((a, s) => a + s[0], 0) + (b.segments[P.si][0] - P.remain);
    if (b && b.type === 'sets') { const all = b.items.reduce((a, it) => a + it.s, 0); const ticked = Object.keys(P.done).filter((k) => k.startsWith(P.bi + ':')).length; done += blockSecs(b) * ticked / all; }
    $('#p-bar').style.width = Math.min(100, (done / total) * 100) + '%';
  }

  function updateClock() {
    const b = P.w.blocks[P.bi]; const c = $('#clock'); if (!c) return;
    c.textContent = fmt(Math.ceil(P.remain));
    c.classList.toggle('last', P.remain <= 10);
    const seg = b.segments[P.si][0];
    $('#segbar').style.width = ((seg - P.remain) / seg) * 100 + '%';
  }

  function watchCall(b, prev) {
    const changed = !prev || prev.watch !== b.watch;
    return `<div class="watchcall">${WATCH}<span>${changed ? (prev ? 'Swipe right on your watch, tap New, choose' : 'Start on your watch:') : 'Watch: keep going on'} <b>${esc(b.watch)}</b></span></div>`;
  }

  function renderPlayer() {
    const w = P.w, b = w.blocks[P.bi], prev = w.blocks[P.bi - 1];
    $('#p-name').textContent = w.name;
    $('#p-step').textContent = `Block ${P.bi + 1} of ${w.blocks.length} · ${b.machine}`;
    if (b.type === 'timed') {
      const s = b.segments[P.si], nx = b.segments[P.si + 1], nb = w.blocks[P.bi + 1];
      const next = nx ? `Next: <b>${esc(nx[1])}</b> · ${fmt(nx[0])}` : nb ? `Then: <b>${esc(nb.machine)}</b>` : 'Last one';
      $('#p-body').innerHTML = `
        <div class="machinerow"><div class="machine">${esc(b.machine)}${b.segments.length > 1 ? ` · ${P.si + 1}/${b.segments.length}` : ''}</div>
          ${guideKey(b.machine) ? `<button class="howto" data-guide="${guideKey(b.machine)}">${PLAY}How to use</button>` : ''}</div>
        ${P.si === 0 ? watchCall(b, prev) : ''}
        <div class="seglabel">${esc(s[1])}</div>
        ${guideKey(s[1]) ? `<button class="howto inline" data-guide="${guideKey(s[1])}">${PLAY}Show me how</button>` : ''}
        <p class="segcue">${esc(s[2])}</p>
        <div class="clock" id="clock"></div>
        <div class="segbar"><i id="segbar"></i></div>
        <div class="nextup">${next}</div>
        <div class="controls">
          <button class="icon" id="p-back" aria-label="Previous segment"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <button class="btn go" id="p-play">${P.running ? 'Pause' : (P.remain < s[0] ? 'Resume' : 'Go')}</button>
          <button class="icon" id="p-skip" aria-label="Skip segment"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>`;
      updateClock();
      $('#p-play').onclick = () => {
        if (P.running) { P.running = false; P.remain = (P.endsAt - Date.now()) / 1000; }
        else { P.running = true; P.endsAt = Date.now() + P.remain * 1000; P.lastBeep = null; }
        renderPlayer();
      };
      $('#p-skip').onclick = () => {
        if (P.si + 1 < b.segments.length) { P.si++; P.remain = b.segments[P.si][0]; if (P.running) P.endsAt = Date.now() + P.remain * 1000; renderPlayer(); }
        else nextBlock();
      };
      $('#p-back').onclick = () => {
        if (P.remain < s[0] - 3 || P.si === 0) P.remain = s[0];
        else { P.si--; P.remain = b.segments[P.si][0]; }
        if (P.running) P.endsAt = Date.now() + P.remain * 1000;
        renderPlayer();
      };
    } else {
      $('#p-body').innerHTML = `
        <div class="machine">${esc(b.machine)} · rest ${b.rest}s between sets</div>
        ${watchCall(b, prev)}
        <ul class="exlist">${b.items.map((it, ii) => {
          const sets = Array.from({ length: it.s }, (_, si) => P.done[`${P.bi}:${ii}:${si}`]);
          return `<li class="ex ${sets.every(Boolean) ? 'complete' : ''}">
            <div class="top2">${guideKey(it.n) ? `<button class="n gl" data-guide="${guideKey(it.n)}">${esc(it.n)}${PLAY}</button>` : `<span class="n">${esc(it.n)}</span>`}<span class="r">${it.s} × ${esc(it.r)}</span></div>
            ${it.w ? `<div class="wtag">Grab: ${esc(it.w)}</div>` : ''}
            ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}
            <div class="row">${sets.map((d, si) => `<button class="setb" data-set="${ii}:${si}" aria-pressed="${!!d}" aria-label="Set ${si + 1}">${si + 1}</button>`).join('')}
              ${P.w.home && !it.w || /plank|dead bug|push-up|carry|back extension|bird dog|wall sit|thoracic/i.test(it.n) ? '' : `<label class="wt"><input inputmode="decimal" placeholder="Weight" data-wt="${esc(it.n)}" value="${esc(weights[it.n] || '')}" aria-label="Weight for ${esc(it.n)}"></label>`}
            </div></li>`;
        }).join('')}</ul>
        ${P.rest ? `<div class="rest"><span>Rest</span><b id="rest-left">${fmt((P.rest.endsAt - Date.now()) / 1000)}</b><button id="rest-skip">Skip</button></div>` : ''}
        <div class="blockfoot"><button class="btn go" id="p-nextblock" style="width:100%">${P.bi + 1 < w.blocks.length ? 'Next: ' + esc(w.blocks[P.bi + 1].machine) : 'Finish workout'}</button></div>`;
      $('#p-body').querySelectorAll('[data-set]').forEach((el) => el.onclick = () => {
        const key = `${P.bi}:${el.dataset.set}`;
        if (P.done[key]) delete P.done[key];
        else { P.done[key] = true; P.rest = { endsAt: Date.now() + b.rest * 1000 }; }
        renderPlayer();
      });
      $('#p-body').querySelectorAll('[data-wt]').forEach((el) => el.onchange = () => {
        weights[el.dataset.wt] = el.value.trim(); store.set('weights', weights);
      });
      const rs = $('#rest-skip'); if (rs) rs.onclick = () => { P.rest = null; renderPlayer(); };
      $('#p-nextblock').onclick = nextBlock;
    }
    progress();
  }

  function finish() {
    P.finished = true; P.running = false;
    const m = Math.max(1, Math.round((Date.now() - P.started) / 60000));
    $('#p-bar').style.width = '100%';
    $('#p-step').textContent = 'Complete';
    $('#p-body').innerHTML = `
      <div class="finish">
        <h3>Nice work.</h3>
        <div class="big">${m} min</div>
        <p class="muted">${esc(P.w.name)} · end the workout on your watch too.</p>
        <p>How did it feel?</p>
        <div class="feel" id="feel">${['Easy', 'Just right', 'Tough'].map((f) => `<button data-feel="${f}" aria-pressed="false">${f}</button>`).join('')}</div>
        <button class="btn go" id="log-it" style="width:100%">Log it</button>
        <button class="btn ghost" id="discard" style="width:100%;margin-top:10px">Don’t log</button>
      </div>`;
    $('#feel').onclick = (e) => { const b = e.target.closest('[data-feel]'); if (!b) return; P.feel = b.dataset.feel.toLowerCase(); $('#feel').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); };
    $('#log-it').onclick = () => {
      history.push({ id: String(Date.now()), wid: P.w.id, name: P.w.name, focus: P.w.focus, where: P.w.home ? 'home' : 'gym', date: new Date().toISOString(), mins: m, feel: P.feel });
      store.set('history', history); closePlayer();
    };
    $('#discard').onclick = closePlayer;
  }

  function closePlayer() {
    clearInterval(timer); P = null;
    try { wake && wake.release(); } catch {} wake = null;
    try { audio && audio.close(); } catch {} audio = null;
    $('#player').hidden = true; document.body.style.overflow = '';
    pick = null; store.set('pick', null); focus = null; swap = 0;
    show('today');
  }

  $('#p-close').onclick = () => {
    if (!P) return;
    if (P.finished) return closePlayer();
    const elapsed = (Date.now() - P.started) / 60000;
    if (elapsed < 1 || confirm('End this workout? You can log what you did.')) finish();
  };

  // ---------- boot ----------
  const start = location.hash.slice(1);
  show(['today', 'library', 'history', 'settings'].includes(start) ? start : 'today');
  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (['today', 'library', 'history', 'settings'].includes(v)) show(v); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
