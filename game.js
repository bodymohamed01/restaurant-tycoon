/* =========================================================
   مطعم الباشا — idle restaurant tycoon
   single-file game logic, no dependencies
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- balance ---------------- */
  var SAVE_KEY = 'bashas-restaurant-v1';
  var OFFLINE_RATE = 0.5;
  var OFFLINE_CAP_SEC = 8 * 3600;
  var ARRIVE_SEC = 2.2;
  var MAX_QUEUE = 4;
  var CUSTOMER_LIFE = 11;
  var COMBO_WINDOW = 2.6;
  var COMBO_MAX = 10;

  var STATIONS = [
    { id:'kitchen', name:'المطبخ',        emoji:'🍳', desc:'الشيف بيطبخ الأوردرات',         baseCost:40,        growth:1.45, baseIncome:1,        unlock:0 },
    { id:'tables',  name:'الطاولات',      emoji:'🪑', desc:'زباين أكتر قاعدة',               baseCost:600,       growth:1.45, baseIncome:9,        unlock:841 },
    { id:'cashier', name:'الكاشير',       emoji:'🧾', desc:'الفلوس بتتحصّل أسرع',            baseCost:9000,      growth:1.45, baseIncome:110,      unlock:69769 },
    { id:'decor',   name:'الديكور',       emoji:'🪔', desc:'المكان يبقى أحلى والزباين أكتر',  baseCost:150000,    growth:1.45, baseIncome:1500,     unlock:17730640 },
    { id:'floor2',  name:'الطابق التاني', emoji:'🏢', desc:'مساحة أكبر للزباين',             baseCost:2500000,   growth:1.45, baseIncome:20000,    unlock:4650590969 },
    { id:'branch',  name:'فرع تاني',      emoji:'🏬', desc:'مطعم جديد في مدينة تانية',       baseCost:40000000,  growth:1.45, baseIncome:280000,   unlock:139675259829 },
    { id:'chain',   name:'سلسلة مطاعم',   emoji:'🏙️', desc:'مطاعم في كل حتة',                baseCost:700000000, growth:1.45, baseIncome:4000000,  unlock:4897333268305 }
  ];

  var STAFF = [
    { id:'chef',       name:'شيف',       emoji:'👨‍🍳', desc:'دخل المطبخ',        target:'kitchen', baseCost:300,     growth:1.6, effect:1.12, max:10 },
    { id:'waiter',     name:'نادل',      emoji:'🧑‍🍳', desc:'دخل الطاولات',      target:'tables',  baseCost:4000,    growth:1.6, effect:1.12, max:10 },
    { id:'accountant', name:'محاسب',     emoji:'🧮', desc:'دخل الكاشير',        target:'cashier', baseCost:60000,   growth:1.6, effect:1.12, max:10 },
    { id:'designer',   name:'ديكوراتير', emoji:'🎨', desc:'دخل الديكور',        target:'decor',   baseCost:1000000, growth:1.6, effect:1.12, max:10 },
    { id:'manager',    name:'مدير',      emoji:'🕴️', desc:'كل حاجة في المطعم',  target:'all',     baseCost:200000,  growth:1.8, effect:1.06, max:8 }
  ];

  var DISHES = [
    { id:'foul',     name:'فول وطعمية',   emoji:'🥙', at:0,                 mult:1   },
    { id:'koshary',  name:'كشري',         emoji:'🍛', at:180,               mult:1.5 },
    { id:'molokhia', name:'ملوخية',       emoji:'🥬', at:29911,             mult:2.2 },
    { id:'kebab',    name:'مشويات',       emoji:'🍖', at:4857841,           mult:3.2 },
    { id:'sayadiya', name:'صيادية',       emoji:'🐟', at:3093265699,        mult:4.6 },
    { id:'sweets',   name:'حلويات شرقية', emoji:'🍮', at:139651625229,      mult:6.5 },
    { id:'shawarma', name:'شاورما',       emoji:'🌯', at:4896664216106,     mult:9   },
    { id:'seafood',  name:'سي فود',       emoji:'🦐', at:155309705603569,   mult:13  }
  ];

  var FACES = ['🧑','👨','👩','🧕','👨‍🦱','👩‍🦰','🧔','👦','👧','🧓','👨‍🦳','👩‍🦱'];

  /* ---------------- economy (pure functions) ---------------- */
  function dishMult(totalEarned) {
    var m = 1;
    for (var i = 0; i < DISHES.length; i++) if (totalEarned >= DISHES[i].at) m = DISHES[i].mult;
    return m;
  }
  function totalLevels(levels) {
    var t = 0;
    for (var k in levels) if (Object.prototype.hasOwnProperty.call(levels, k)) t += levels[k];
    return t;
  }
  function starsOf(levels) {
    return Math.min(5, 1 + Math.floor(totalLevels(levels) / 12) * 0.5);
  }
  function globalMult(levels, staff) {
    return Math.pow(1.06, staff.manager || 0) * (1 + 0.05 * (starsOf(levels) - 1));
  }
  function dishFactor(totalEarned) {
    return 1 + (dishMult(totalEarned) - 1) * 0.12;
  }
  function stationIncome(st, levels, staff, gm) {
    var lvl = levels[st.id] || 0;
    if (lvl <= 0) return 0;
    var inc = st.baseIncome * lvl;
    var ms = Math.floor(lvl / 10);
    if (ms > 0) inc *= Math.pow(1.25, ms);
    for (var i = 0; i < STAFF.length; i++) {
      var s = STAFF[i];
      if (s.target === st.id) inc *= Math.pow(s.effect, staff[s.id] || 0);
    }
    return inc * gm;
  }
  function ipsOf(levels, staff) {
    var gm = globalMult(levels, staff);
    var sum = 0;
    for (var i = 0; i < STATIONS.length; i++) sum += stationIncome(STATIONS[i], levels, staff, gm);
    return sum;
  }
  function stationCost(st, lvl) { return Math.ceil(st.baseCost * Math.pow(st.growth, lvl)); }
  function staffCost(s, count) { return Math.ceil(s.baseCost * Math.pow(s.growth, count)); }
  function stationIncomeAt(st, levels, staff) {
    return stationIncome(st, levels, staff, globalMult(levels, staff));
  }

  /* ---------------- state ---------------- */
  function defaultState() {
    return {
      v: 1,
      money: 0,
      totalEarned: 0,
      stations: {},
      staff: {},
      served: 0,
      sound: true,
      vibrate: true,
      seenDishes: {},
      startedAt: Date.now(),
      lastSeen: Date.now()
    };
  }

  var S = load() || defaultState();


  var customers = [];
  var customerSeq = 0;
  var combo = 0, comboUntil = 0;
  var arriveTimer = 1.4;
  var displayMoney = S.money;
  var deferredInstall = null;
  var activeTab = 'stations';
  var panelSignature = '';

  var HAD_SAVE = false;
  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) HAD_SAVE = true;
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return null;
      var base = defaultState();
      for (var k in base) if (!(k in d)) d[k] = base[k];
      if (!d.stations || typeof d.stations !== 'object') d.stations = {};
      if (!d.staff || typeof d.staff !== 'object') d.staff = {};
      if (!d.seenDishes || typeof d.seenDishes !== 'object') d.seenDishes = {};
      d.money = Number(d.money) || 0;
      d.totalEarned = Number(d.totalEarned) || 0;
      return d;
    } catch (e) { return null; }
  }
  function save() {
    try {
      S.lastSeen = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    } catch (e) { /* storage full or blocked */ }
  }

  /* ---------------- formatting ---------------- */
  function fmt(n) {
    n = Math.floor(n);
    if (n < 1000) return String(n);
    if (n < 1e6) return trim(n / 1e3) + ' ألف';
    if (n < 1e9) return trim(n / 1e6) + ' مليون';
    if (n < 1e12) return trim(n / 1e9) + ' مليار';
    if (n < 1e15) return trim(n / 1e12) + ' تريليون';
    if (n < 1e18) return trim(n / 1e15) + ' كوادرليون';
    return trim(n / 1e18) + ' كوينتليون';
  }
  function trim(x) {
    var v = x >= 100 ? Math.round(x) : Math.round(x * 10) / 10;
    return String(v);
  }
  function fmtRate(n) {
    if (n < 10) return (Math.round(n * 10) / 10).toString();
    return fmt(n);
  }
  function fmtDuration(sec) {
    sec = Math.floor(sec);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    if (h > 0) return h + ' ساعة' + (m > 0 ? ' و' + m + ' دقيقة' : '');
    if (m > 0) return m + ' دقيقة';
    return Math.max(1, sec) + ' ثانية';
  }

  /* ---------------- dom ---------------- */
  var $ = function (s) { return document.querySelector(s); };
  var moneyEl = $('#money'), ipsEl = $('#ips'), starsEl = $('#stars');
  var canvasEl = $('#sceneCanvas'), panelEl = $('#panel'), tabsEl = $('#tabs');
  var fxEl = $('#fx'), toastsEl = $('#toasts'), modalEl = $('#modal'), modalCard = $('#modalCard');
  var comboEl = $('#combo'), hintEl = $('#hint'), soundBtn = $('#soundBtn');
  var menuEmojiEl = $('#menuEmoji'), menuNameEl = $('#menuName');

  /* ---------------- audio ---------------- */
  var ac = null;
  function ctx() {
    if (!S.sound) return null;
    try {
      if (!ac) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function tone(freq, dur, type, gain, delay) {
    var a = ctx(); if (!a) return;
    var t0 = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function sfxServe() { tone(760, 0.09, 'sine', 0.14, 0); tone(1180, 0.10, 'sine', 0.10, 0.055); }
  function sfxBuy() { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.13, 'triangle', 0.10, i * 0.055); }); }
  function sfxUnlock() { [659, 784, 988, 1318].forEach(function (f, i) { tone(f, 0.2, 'sine', 0.11, i * 0.085); }); }
  function sfxOffline() { tone(392, 0.2, 'sine', 0.1, 0); tone(587, 0.28, 'sine', 0.1, 0.1); }
  function buzz(ms) {
    if (!S.vibrate) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  /* ---------------- fx ---------------- */
  function floatAt(x, y, text, cls) {
    var d = document.createElement('div');
    d.className = 'float' + (cls ? ' ' + cls : '');
    d.textContent = text;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    fxEl.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1000);
  }
  function coinFly(x, y) {
    var m = moneyEl.getBoundingClientRect();
    var d = document.createElement('div');
    d.className = 'coin';
    d.style.left = (x - 7) + 'px';
    d.style.top = (y - 7) + 'px';
    fxEl.appendChild(d);
    var dx = (m.left + m.width / 2) - x;
    var dy = (m.top + m.height / 2) - y;
    requestAnimationFrame(function () {
      d.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.5)';
      d.style.opacity = '0.2';
    });
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 680);
  }
  function toast(text, emoji) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<span>' + (emoji || '✨') + '</span><span></span>';
    t.lastChild.textContent = text;
    toastsEl.appendChild(t);
    setTimeout(function () {
      t.classList.add('out');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 320);
    }, 2600);
  }

  /* ---------------- customers ---------------- */
  function currentDish() {
    var d = DISHES[0];
    for (var i = 0; i < DISHES.length; i++) if (S.totalEarned >= DISHES[i].at) d = DISHES[i];
    return d;
  }
  function customerValue() {
    var rate = ipsOf(S.stations, S.staff);
    return Math.max(2, rate * 0.4) * dishFactor(S.totalEarned);
  }
  function comboMult() { return 1 + Math.min(COMBO_MAX, combo) * 0.1; }

  var SPEED = 1.7;                 // cells per second
  var ENTR = { x: 6.5, y: 6.6 };

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function occupiedTables() {
    var used = [];
    for (var i = 0; i < customers.length; i++) {
      var c = customers[i];
      if (c.state !== 'leave') used.push(c.table);
    }
    return used;
  }
  function freeTable() {
    var used = occupiedTables();
    var n = (window.IsoScene && IsoScene.tables()) ? IsoScene.tables().length : 5;
    for (var i = 0; i < n; i++) if (used.indexOf(i) === -1) return i;
    return -1;
  }
  function seatOf(tableIndex) {
    var t = IsoScene.tables()[tableIndex];
    return { x: t.x + 0.52, y: t.y + 0.52 };
  }

  function spawnCustomer() {
    var idx = freeTable();
    if (idx < 0) return null;
    var seat = seatOf(idx);
    var v = customerValue();
    var c = {
      id: ++customerSeq,
      value: v,
      label: fmt(v),
      state: 'walk',
      table: idx,
      x: ENTR.x, y: ENTR.y,
      tx: seat.x, ty: seat.y,
      born: performance.now(),
      hot: false,
      color: pick(IsoScene.shirtColors),
      skin: pick(IsoScene.skinColors),
      hair: pick(IsoScene.hairColors),
      seed: Math.random() * 6
    };
    customers.push(c);
    return c;
  }

  function pruneQueue() {
    customers = customers.filter(function (c) { return c.state !== 'done'; });
  }

  function sceneScreenPos(c) {
    var p = IsoScene.screenOf(c.id);
    if (!p) return null;
    var r = canvasEl.getBoundingClientRect();
    return { x: r.left + p.x, y: r.top + p.y - 34 };
  }

  function serve(c, ev) {
    if (!c || c.state !== 'wait') return;
    var gain = c.value * comboMult();
    S.money += gain;
    S.totalEarned += gain;
    S.served++;
    combo = Math.min(COMBO_MAX + 1, combo + 1);
    comboUntil = performance.now() + COMBO_WINDOW * 1000;
    c.state = 'served';
    c.servedAt = performance.now();
    c.hot = false;
    c.label = fmt(gain);
    var sp = sceneScreenPos(c);
    if (ev && ev.clientX) { floatAt(ev.clientX, ev.clientY - 10, '+' + fmt(gain)); coinFly(ev.clientX, ev.clientY); }
    else if (sp) { floatAt(sp.x, sp.y, '+' + fmt(gain)); coinFly(sp.x, sp.y); }
    sfxServe();
    buzz(12);
    hintEl.classList.add('is-hidden');
    updateCombo();
  }

  function autoServe(c) {
    if (!c || c.state !== 'wait') return;
    var gain = c.value;
    S.money += gain;
    S.totalEarned += gain;
    S.served++;
    c.state = 'served';
    c.servedAt = performance.now();
    c.hot = false;
    c.label = fmt(gain);
    var sp = sceneScreenPos(c);
    if (sp) floatAt(sp.x, sp.y, '+' + fmt(gain));
  }

  function updateCustomers(dt, now) {
    for (var i = customers.length - 1; i >= 0; i--) {
      var c = customers[i];
      var dx = c.tx - c.x, dy = c.ty - c.y;
      var dist = Math.sqrt(dx * dx + dy * dy);

      if (c.state === 'walk') {
        if (dist < 0.08) { c.state = 'wait'; c.hot = true; c.waitFrom = now; }
        else { c.x += dx / dist * SPEED * dt; c.y += dy / dist * SPEED * dt; }
      } else if (c.state === 'wait') {
        if (now - c.born > CUSTOMER_LIFE * 1000) {
          c.state = 'leave'; c.hot = false; c.tx = ENTR.x; c.ty = ENTR.y;
        }
      } else if (c.state === 'served') {
        if (now - c.servedAt > 380) { c.state = 'leave'; c.tx = ENTR.x; c.ty = ENTR.y; }
      } else if (c.state === 'leave') {
        if (dist < 0.1) { customers.splice(i, 1); continue; }
        c.x += dx / dist * SPEED * dt;
        c.y += dy / dist * SPEED * dt;
      }
    }
  }

  function updateCombo() {
    var on = combo > 1 && performance.now() < comboUntil;
    comboEl.textContent = '×' + (Math.round(comboMult() * 10) / 10);
    comboEl.classList.toggle('is-on', on);
  }

  /* ---------------- purchasing ---------------- */
  function buyStation(id) {
    var st = null;
    for (var i = 0; i < STATIONS.length; i++) if (STATIONS[i].id === id) st = STATIONS[i];
    if (!st) return;
    var lvl = S.stations[id] || 0;
    if (S.totalEarned < st.unlock && lvl === 0) return;
    var cost = stationCost(st, lvl);
    if (S.money < cost) { nope(); return; }
    S.money -= cost;
    S.stations[id] = lvl + 1;
    sfxBuy(); buzz(24);
    var row = panelEl.querySelector('[data-row="' + id + '"]');
    if (row) { row.classList.add('flash'); setTimeout(function () { row.classList.remove('flash'); }, 420); }
    afterBuy(st, lvl + 1);
  }
  function buyStaff(id) {
    var s = null;
    for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) s = STAFF[i];
    if (!s) return;
    var count = S.staff[id] || 0;
    if (s.max && count >= s.max) { toast('وصلت للحد الأقصى من ' + s.name, '🚫'); return; }
    var cost = staffCost(s, count);
    if (S.money < cost) { nope(); return; }
    S.money -= cost;
    S.staff[id] = count + 1;
    sfxBuy(); buzz(24);
    afterBuy(s, count + 1);
  }
  function afterBuy() {
    checkUnlocks();
    renderPanel(true);
  }
  function nope() {
    buzz(8);
    moneyEl.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
      { duration: 220 }
    );
  }

  /* ---------------- unlocks ---------------- */
  function checkUnlocks() {
    for (var i = 0; i < DISHES.length; i++) {
      var d = DISHES[i];
      if (S.totalEarned >= d.at && !S.seenDishes[d.id]) {
        S.seenDishes[d.id] = 1;
        if (d.at > 0) {
          toast('طبق جديد: ' + d.name + ' — الزبون بقى يدفع ×' + (1 + (d.mult - 1) * 0.12).toFixed(2), d.emoji);
          sfxUnlock();
        }
      }
    }
    for (var j = 0; j < STATIONS.length; j++) {
      var st = STATIONS[j];
      var key = 'st_' + st.id;
      if (S.totalEarned >= st.unlock && !S.seenDishes[key]) {
        S.seenDishes[key] = 1;
        if (st.unlock > 0) {
          unlockModal(st);
        }
      }
    }
  }

  /* ---------------- rendering ---------------- */
  function moneyText(v) { return fmt(v); }

  function renderHud() {
    var txt = moneyText(displayMoney);
    moneyEl.textContent = txt;
    moneyEl.style.fontSize = txt.length > 12 ? '26px' : txt.length > 9 ? '32px' : '40px';
    var rate = ipsOf(S.stations, S.staff, S.totalEarned);
    ipsEl.textContent = fmtRate(rate);
    starsEl.textContent = '⭐ ' + starsOf(S.stations).toFixed(1);
    var d = currentDish();
    if (menuEmojiEl && menuEmojiEl.textContent !== d.emoji) menuEmojiEl.textContent = d.emoji;
    if (menuNameEl && menuNameEl.textContent !== d.name) menuNameEl.textContent = d.name;
  }

  function stationRow(st) {
    var lvl = S.stations[st.id] || 0;
    var unlocked = lvl > 0 || S.totalEarned >= st.unlock;
    if (!unlocked) {
      var pct = Math.min(100, (S.totalEarned / st.unlock) * 100);
      return '<div class="row is-locked" data-row="' + st.id + '">' +
        '<div class="row-ico">🔒</div>' +
        '<div class="row-body">' +
          '<div class="row-title">' + st.name + '</div>' +
          '<div class="row-sub">يفتح عند ' + fmt(st.unlock) + ' جنيه إجمالي</div>' +
          '<div class="lockbar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
        '</div>' +
        '<button class="buy" type="button" disabled>مقفول</button>' +
      '</div>';
    }
    var cost = stationCost(st, lvl);
    var inc = stationIncomeAt(st, S.stations, S.staff, S.totalEarned);
    var can = S.money >= cost;
    return '<div class="row" data-row="' + st.id + '">' +
      '<div class="row-ico">' + st.emoji + '</div>' +
      '<div class="row-body">' +
        '<div class="row-title">' + st.name + (lvl > 0 ? '<span class="lvl">مستوى ' + lvl + '</span>' : '') + '</div>' +
        '<div class="row-sub">' + (lvl > 0 ? '<b>' + fmtRate(inc) + '</b> في الثانية · ' : '') + st.desc + '</div>' +
      '</div>' +
      '<button class="buy' + (can ? ' can' : '') + '" type="button" data-buy-station="' + st.id + '"' + (can ? '' : ' disabled') + '>' +
        (lvl > 0 ? 'طوّر' : 'افتح') + '<span class="cost">' + fmt(cost) + '</span>' +
      '</button>' +
    '</div>';
  }

  function staffRow(s) {
    var count = S.staff[s.id] || 0;
    var capped = s.max && count >= s.max;
    var cost = staffCost(s, count);
    var can = !capped && S.money >= cost;
    var targetName = s.target === 'all' ? 'كل حاجة' : (function () {
      for (var i = 0; i < STATIONS.length; i++) if (STATIONS[i].id === s.target) return STATIONS[i].name;
      return s.target;
    })();
    return '<div class="row" data-row="' + s.id + '">' +
      '<div class="row-ico">' + s.emoji + '</div>' +
      '<div class="row-body">' +
        '<div class="row-title">' + s.name + (count > 0 ? '<span class="lvl">×' + count + ' / ' + s.max + '</span>' : '') + '</div>' +
        '<div class="row-sub">+' + Math.round((s.effect - 1) * 100) + '% على ' + targetName + '</div>' +
      '</div>' +
      (capped
        ? '<button class="buy" type="button" disabled>الحد الأقصى</button>'
        : '<button class="buy' + (can ? ' can' : '') + '" type="button" data-buy-staff="' + s.id + '"' + (can ? '' : ' disabled') + '>وظّف<span class="cost">' + fmt(cost) + '</span></button>') +
    '</div>';
  }

  function dishesHTML() {
    var cur = currentDish();
    var out = '<div class="dish-grid">';
    for (var i = 0; i < DISHES.length; i++) {
      var d = DISHES[i];
      var unlocked = S.totalEarned >= d.at;
      out += '<div class="dish' + (unlocked ? '' : ' is-locked') + '">' +
        '<div class="dish-ico">' + d.emoji + '</div>' +
        '<div class="dish-name">' + d.name + '</div>' +
        '<div class="dish-note">' + (unlocked ? (d.id === cur.id ? 'الطبق الحالي' : 'اتفتح') : 'عند ' + fmt(d.at)) + '</div>' +
        '<div class="dish-mult">الزبون ×' + (1 + (d.mult - 1) * 0.12).toFixed(2) + '</div>' +
      '</div>';
    }
    out += '</div>';
    return out;
  }

  function moreHTML() {
    var rate = ipsOf(S.stations, S.staff, S.totalEarned);
    var lvls = totalLevels(S.stations);
    var out = '<div class="stats">' +
      '<div class="stat"><div class="stat-k">إجمالي الأرباح</div><div class="stat-v">' + fmt(S.totalEarned) + '</div></div>' +
      '<div class="stat"><div class="stat-k">الدخل في الثانية</div><div class="stat-v">' + fmtRate(rate) + '</div></div>' +
      '<div class="stat"><div class="stat-k">عدد الترقيات</div><div class="stat-v">' + lvls + '</div></div>' +
      '<div class="stat"><div class="stat-k">زباين اتخدموا</div><div class="stat-v">' + fmt(S.served) + '</div></div>' +
    '</div>';
    if (deferredInstall) {
      out += '<button class="ghost gold" type="button" data-action="install">📲 ثبّت اللعبة على الموبايل</button>';
    }
    out += '<button class="ghost" type="button" data-action="sound">' + (S.sound ? '🔊 الصوت شغال' : '🔇 الصوت مقفول') + '</button>';
    out += '<button class="ghost" type="button" data-action="vibrate">' + (S.vibrate ? '📳 الاهتزاز شغال' : '📴 الاهتزاز مقفول') + '</button>';
    out += '<button class="ghost danger" type="button" data-action="reset">🗑️ تصفير اللعبة</button>';
    out += '<div class="section-title">اللعبة بتتحفظ لوحدها على المتصفح · تشتغل أوفلاين</div>';
    return out;
  }

  function panelHTML() {
    if (activeTab === 'stations') {
      var out = '<div class="section-title">طوّر كل حاجة في المطعم</div>';
      for (var i = 0; i < STATIONS.length; i++) out += stationRow(STATIONS[i]);
      return out;
    }
    if (activeTab === 'staff') {
      var s = '<div class="section-title">الطاقم بيرفع دخل المطعم</div>';
      for (var j = 0; j < STAFF.length; j++) s += staffRow(STAFF[j]);
      return s;
    }
    if (activeTab === 'dishes') return '<div class="section-title">كل طبق جديد بيرفع سعر الزبون</div>' + dishesHTML();
    return moreHTML();
  }

  function renderPanel(force) {
    var html = panelHTML();
    if (!force && html === panelSignature) return;
    panelSignature = html;
    panelEl.innerHTML = html;
  }

  /* panel clicks */
  panelEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-buy-station]');
    if (b) { buyStation(b.getAttribute('data-buy-station')); return; }
    var s = e.target.closest('[data-buy-staff]');
    if (s) { buyStaff(s.getAttribute('data-buy-staff')); return; }
    var a = e.target.closest('[data-action]');
    if (!a) return;
    var act = a.getAttribute('data-action');
    if (act === 'sound') { S.sound = !S.sound; soundBtn.classList.toggle('is-off', !S.sound); renderPanel(true); save(); }
    if (act === 'vibrate') { S.vibrate = !S.vibrate; buzz(15); renderPanel(true); save(); }
    if (act === 'reset') { confirmReset(); }
    if (act === 'install') { doInstall(); }
  });

  tabsEl.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]');
    if (!t) return;
    activeTab = t.getAttribute('data-tab');
    var all = tabsEl.querySelectorAll('.tab');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('is-active', all[i] === t);
    renderPanel(true);
    panelEl.scrollTop = 0;
  });

  soundBtn.addEventListener('click', function () {
    S.sound = !S.sound;
    soundBtn.textContent = S.sound ? '🔊' : '🔇';
    soundBtn.classList.toggle('is-off', !S.sound);
    save();
    if (activeTab === 'more') renderPanel(true);
  });

  /* ---------------- modals ---------------- */
  function openModal(html) {
    modalCard.innerHTML = html;
    modalEl.hidden = false;
  }
  function closeModal() { modalEl.hidden = true; }

  modalEl.addEventListener('click', function (e) {
    if (e.target === modalEl) return;
    var b = e.target.closest('[data-modal]');
    if (!b) return;
    var act = b.getAttribute('data-modal');
    if (act === 'claim') {
      var amt = Number(b.getAttribute('data-amount')) || 0;
      S.money += amt;
      S.totalEarned += amt;
      closeModal();
      sfxBuy(); buzz(30);
      var r = moneyEl.getBoundingClientRect();
      floatAt(r.left + r.width / 2, r.top + r.height, '+' + fmt(amt));
      renderPanel(true);
    }
    if (act === 'close') closeModal();
    if (act === 'reset-yes') {
      var keepSound = S.sound, keepVib = S.vibrate;
      S = defaultState();
      S.sound = keepSound; S.vibrate = keepVib;
      customers = []; combo = 0; displayMoney = 0;
      save(); closeModal(); renderPanel(true); renderHud();
      toast('اللعبة اتصفّرت — يلا من الأول', '🔄');
    }
  });

  function introModal() {
    openModal(
      '<div class="modal-ico">🍽️</div>' +
      '<div class="modal-title">أهلاً في مطعم الباشا</div>' +
      '<div class="modal-text" style="text-align:start;line-height:2">' +
        '١. دوس على الزبون اللي واقف — بتاخد فلوسه.<br>' +
        '٢. طوّر المحطات من تحت عشان الدخل يزيد لوحده.<br>' +
        '٣. تقفل اللعبة وتيجي بعدين؟ المطعم بيكمل شغل وبتلاقي فلوس مستنياك.' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button class="ghost gold" type="button" data-modal="close">يلا نبدأ</button>' +
      '</div>'
    );
  }

  function unlockModal(st) {
    if (!modalEl.hidden) { toast('اتفتح: ' + st.name, st.emoji); sfxUnlock(); return; }
    openModal(
      '<div class="modal-ico">' + st.emoji + '</div>' +
      '<div class="modal-title">اتفتح: ' + st.name + '</div>' +
      '<div class="modal-text">' + st.desc + '</div>' +
      '<div class="modal-actions">' +
        '<button class="ghost gold" type="button" data-modal="close">يلا نطوّر</button>' +
      '</div>'
    );
    sfxUnlock();
    buzz(30);
  }

  function confirmReset() {
    openModal(
      '<div class="modal-ico">⚠️</div>' +
      '<div class="modal-title">تصفير اللعبة؟</div>' +
      '<div class="modal-text">كل الفلوس والترقيات والطاقم هيتمسحوا. مفيش رجوع.</div>' +
      '<div class="modal-actions">' +
        '<button class="ghost danger" type="button" data-modal="reset-yes">أيوه، امسح كل حاجة</button>' +
        '<button class="ghost" type="button" data-modal="close">لأ خليني</button>' +
      '</div>'
    );
  }

  function offlineModal(gain, away) {
    openModal(
      '<div class="modal-ico">🕒</div>' +
      '<div class="modal-title">وانت مش موجود</div>' +
      '<div class="modal-text">المطعم فضل شغال ' + fmtDuration(away) + ' وربح:</div>' +
      '<div class="modal-big">' + fmt(gain) + ' جنيه</div>' +
      '<div class="modal-text">ده ' + Math.round(OFFLINE_RATE * 100) + '% من دخلك (بحد أقصى 8 ساعات).</div>' +
      '<div class="modal-actions">' +
        '<button class="ghost gold" type="button" data-modal="claim" data-amount="' + Math.floor(gain) + '">استلم الفلوس</button>' +
      '</div>'
    );
    sfxOffline();
  }

  /* ---------------- install (PWA) ---------------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    if (activeTab === 'more') renderPanel(true);
  });
  function doInstall() {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    deferredInstall.userChoice.then(function () {
      deferredInstall = null;
      renderPanel(true);
    });
  }
  window.addEventListener('appinstalled', function () {
    deferredInstall = null;
    toast('اللعبة اتثبتت على الموبايل', '📲');
    renderPanel(true);
  });

  /* ---------------- main loop ---------------- */
  var lastFrame = performance.now();
  var lastPanelCheck = 0;
  var lastSave = Date.now();

  function tick(now) {
    var dt = Math.min(0.5, (now - lastFrame) / 1000);
    lastFrame = now;

    var rate = ipsOf(S.stations, S.staff, S.totalEarned);
    if (rate > 0) {
      var gain = rate * dt;
      S.money += gain;
      S.totalEarned += gain;
    }

    /* customers */
    arriveTimer -= dt;
    if (arriveTimer <= 0) {
      if (freeTable() >= 0) spawnCustomer();
      arriveTimer = ARRIVE_SEC;
    }
    updateCustomers(dt, now);

    /* auto serve when the cashier is upgraded */
    var cashierLvl = S.stations.cashier || 0;
    if (cashierLvl >= 2) {
      for (var q = 0; q < customers.length; q++) {
        var cc = customers[q];
        if (cc.state === 'wait' && now - cc.waitFrom > 900) {
          var chance = Math.min(0.85, 0.045 * cashierLvl) * dt * 2.2;
          if (Math.random() < chance) autoServe(cc);
        }
      }
    }

    /* combo decay */
    if (combo > 0 && now > comboUntil) { combo = 0; updateCombo(); }

    /* money display smoothing */
    var diff = S.money - displayMoney;
    if (Math.abs(diff) < 0.5) displayMoney = S.money;
    else displayMoney += diff * Math.min(1, dt * 9);
    renderHud();

    if (window.IsoScene) {
      IsoScene.render(now, {
        dish: currentDish(),
        customers: customers,
        tables: occupiedTables(),
        kitchenLevel: S.stations.kitchen || 0,
        waiters: S.staff.waiter || 0
      });
    }

    /* periodic refresh of buy buttons */
    if (now - lastPanelCheck > 260) {
      lastPanelCheck = now;
      renderPanel(false);
    }

    if (now - lastSave > 5000) { lastSave = now; save(); }

    requestAnimationFrame(tick);
  }

  /* ---------------- boot ---------------- */
  function boot() {
    if (window.IsoScene) {
      IsoScene.init(canvasEl);
      canvasEl.addEventListener('click', function (ev) {
        var id = IsoScene.hitTest(ev.clientX, ev.clientY);
        if (!id) return;
        for (var i = 0; i < customers.length; i++) {
          if (customers[i].id === Number(id)) { serve(customers[i], ev); return; }
        }
      });
    }

    try {
      if (location.search.indexOf('demo=2') > -1) {
        S.money = 900; S.totalEarned = 900;
        S.stations = {}; S.staff = {}; S.seenDishes = {};
        displayMoney = S.money;
      } else if (location.search.indexOf('demo') > -1) {
        S.money = 40000; S.totalEarned = 42000;
        S.stations = { kitchen: 7, tables: 4, cashier: 2 };
        S.staff = { chef: 3, waiter: 1 };
        S.served = 128;
        S.seenDishes = { st_tables: 1, st_cashier: 1, st_decor: 1, st_floor2: 1, st_branch: 1, st_chain: 1, koshary: 1, molokhia: 1 };
        displayMoney = S.money;
        for (var di = 0; di < 3; di++) spawnCustomer();
      }
    } catch (e) {}

    try {
      var m = location.search.match(/tab=(dishes|staff|more|stations)/);
      if (m) {
        activeTab = m[1];
        var tabs = tabsEl.querySelectorAll('.tab');
        for (var ti = 0; ti < tabs.length; ti++) {
          tabs[ti].classList.toggle('is-active', tabs[ti].getAttribute('data-tab') === activeTab);
        }
      }
    } catch (e) {}

    soundBtn.textContent = S.sound ? '🔊' : '🔇';
    soundBtn.classList.toggle('is-off', !S.sound);
    renderPanel(true);
    renderHud();

    if (!HAD_SAVE && !/demo/.test(location.search)) introModal();

    /* offline earnings */
    var awaySec = (Date.now() - (S.lastSeen || Date.now())) / 1000;
    if (awaySec > 60) {
      var rate = ipsOf(S.stations, S.staff, S.totalEarned);
      var gain = Math.min(OFFLINE_CAP_SEC, awaySec) * rate * OFFLINE_RATE;
      if (gain >= 1) offlineModal(gain, awaySec);
    }

    checkUnlocks();
    setTimeout(function () { hintEl.classList.add('is-hidden'); }, 9000);
    requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  window.addEventListener('beforeunload', save);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    });
  }

  boot();

  /* for the balance simulator */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      STATIONS: STATIONS, STAFF: STAFF, DISHES: DISHES,
      stationCost: stationCost, staffCost: staffCost,
      stationIncomeAt: stationIncomeAt, ipsOf: ipsOf,
      dishMult: dishMult, starsOf: starsOf
    };
  }
})();
