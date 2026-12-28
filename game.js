/* =========================================================
   مطعم الباشا — idle restaurant tycoon
   single-file game logic, no dependencies
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- balance ---------------- */
  var BUILD = '2026-12-28.10';
  var SAVE_KEY = 'bashas-restaurant-v1';
  var OFFLINE_RATE = 0.5;
  var OFFLINE_CAP_SEC = 8 * 3600;
  var ARRIVE_SEC = 2.2;
  var rushUntil = 0, rushNext = 0, rushOn = false;
  var MAX_QUEUE = 4;
  var CUSTOMER_LIFE = 11;
  var COMBO_WINDOW = 2.6;
  var COMBO_MAX = 10;

  var STATIONS = [
    { id:'kitchen', name:'المطبخ',        icon:'kitchen', desc:'الشيف بيطبخ الأوردرات',         baseCost:40,        growth:1.45, baseIncome:1,        unlock:0 },
    { id:'tables',  name:'الطاولات',      icon:'tables', desc:'زباين أكتر قاعدة',               baseCost:600,       growth:1.45, baseIncome:9,        unlock:841 },
    { id:'cashier', name:'الكاشير',       icon:'cashier', desc:'الفلوس بتتحصّل أسرع',            baseCost:9000,      growth:1.45, baseIncome:110,      unlock:69769 },
    { id:'decor',   name:'الديكور',       icon:'decor', desc:'المكان يبقى أحلى والزباين أكتر',  baseCost:150000,    growth:1.45, baseIncome:1500,     unlock:17730640 },
    { id:'floor2',  name:'الطابق التاني', icon:'floor2', desc:'مساحة أكبر للزباين',             baseCost:2500000,   growth:1.45, baseIncome:20000,    unlock:4650590969 },
    { id:'branch',  name:'فرع تاني',      icon:'branch', desc:'مطعم جديد في مدينة تانية',       baseCost:40000000,  growth:1.45, baseIncome:280000,   unlock:139675259829 },
    { id:'chain',   name:'سلسلة مطاعم',   icon:'chain', desc:'مطاعم في كل حتة',                baseCost:700000000, growth:1.45, baseIncome:4000000,  unlock:4897333268305 }
  ];

  var STAFF = [
    { id:'chef',       name:'شيف',       icon:'chef', desc:'دخل المطبخ',        target:'kitchen', baseCost:300,     growth:1.6, effect:1.12, max:10 },
    { id:'waiter',     name:'نادل',      icon:'waiter', desc:'دخل الطاولات',      target:'tables',  baseCost:4000,    growth:1.6, effect:1.12, max:10 },
    { id:'accountant', name:'محاسب',     icon:'accountant', desc:'دخل الكاشير',        target:'cashier', baseCost:60000,   growth:1.6, effect:1.12, max:10 },
    { id:'designer',   name:'ديكوراتير', icon:'designer', desc:'دخل الديكور',        target:'decor',   baseCost:1000000, growth:1.6, effect:1.12, max:10 },
    { id:'manager',    name:'مدير',      icon:'manager', desc:'كل حاجة في المطعم',  target:'all',     baseCost:200000,  growth:1.8, effect:1.06, max:8 }
  ];

  var DISHES = [
    { id:'d1', name:'فول وطعمية', icon:'bowl', cat:'فطار', at:0, mult:1.0 },
    { id:'d2', name:'عيش بلدي بالجبنة', icon:'bread', cat:'فطار', at:5, mult:1.09 },
    { id:'d3', name:'فطار مصري كامل', icon:'egg', cat:'فطار', at:15, mult:1.19 },
    { id:'d4', name:'شكشوكة', icon:'egg', cat:'فطار', at:45, mult:1.3 },
    { id:'d5', name:'كشري', icon:'bowl', cat:'شعبي', at:138, mult:1.42 },
    { id:'d6', name:'ملوخية بالأرانب', icon:'leaf', cat:'شعبي', at:422, mult:1.56 },
    { id:'d7', name:'فتة باللحمة', icon:'pot', cat:'شعبي', at:1288, mult:1.7 },
    { id:'d8', name:'محشي كرنب وورق عنب', icon:'leaf', cat:'شعبي', at:3928, mult:1.86 },
    { id:'d9', name:'رز معمر', icon:'rice', cat:'شعبي', at:11982, mult:2.03 },
    { id:'d10', name:'بامية بالصلصة', icon:'pot', cat:'شعبي', at:36544, mult:2.22 },
    { id:'d11', name:'مسقعة', icon:'pot', cat:'شعبي', at:111460, mult:2.42 },
    { id:'d12', name:'حمام محشي', icon:'chicken', cat:'شعبي', at:339952, mult:2.65 },
    { id:'d13', name:'كبدة إسكندراني', icon:'meat', cat:'شعبي', at:1036855, mult:2.89 },
    { id:'d14', name:'مشويات مشكلة', icon:'meat', cat:'مشاوي', at:3162408, mult:3.16 },
    { id:'d15', name:'كباب وكفتة', icon:'meat', cat:'مشاوي', at:9645344, mult:3.45 },
    { id:'d16', name:'فراخ مشوية', icon:'chicken', cat:'مشاوي', at:29418300, mult:3.77 },
    { id:'d17', name:'ريش ضاني', icon:'meat', cat:'مشاوي', at:89725815, mult:4.12 },
    { id:'d18', name:'حمام مشوي', icon:'chicken', cat:'مشاوي', at:273663736, mult:4.5 },
    { id:'d19', name:'صيادية', icon:'fish', cat:'بحري', at:834674395, mult:4.91 },
    { id:'d20', name:'سمك بلطي مشوي', icon:'fish', cat:'بحري', at:2545756904, mult:5.37 },
    { id:'d21', name:'جمبري بالثوم', icon:'shrimp', cat:'بحري', at:7764558557, mult:5.86 },
    { id:'d22', name:'سبيط مقلي', icon:'fish', cat:'بحري', at:23681903600, mult:6.41 },
    { id:'d23', name:'سيجن مشوي', icon:'fish', cat:'بحري', at:72229805980, mult:7.0 },
    { id:'d24', name:'حلويات شرقية', icon:'cake', cat:'حلويات', at:220300908240, mult:7.65 },
    { id:'d25', name:'كنافة بالمكسرات', icon:'cake', cat:'حلويات', at:671917770133, mult:8.35 },
    { id:'d26', name:'بسبوسة', icon:'cake', cat:'حلويات', at:2049349198907, mult:9.13 },
    { id:'d27', name:'أم علي', icon:'cake', cat:'حلويات', at:6250515056667, mult:9.97 },
    { id:'d28', name:'رز بلبن', icon:'rice', cat:'حلويات', at:19064070922833, mult:10.89 },
    { id:'d29', name:'بقلاوة', icon:'cake', cat:'حلويات', at:58145416314640, mult:11.9 },
    { id:'d30', name:'عصير قصب وتمر هندي', icon:'juice', cat:'مشروبات', at:177343519759653, mult:13.0 }
  ];

  var FACES = ['🧑','👨','👩','🧕','👨‍🦱','👩‍🦰','🧔','👦','👧','🧓','👨‍🦳','👩‍🦱'];


  /* ---------------- inline SVG icons (no emoji in the UI) ---------------- */
  var ICONS = {
    plate: '<path d="M7 3v7M5 3v4a2 2 0 0 0 4 0V3M7 10v11"/><path d="M16 3c-1.4 1.6-2 3.2-2 5.2s.6 3 2 3 2-1 2-3S17.4 4.6 16 3zM16 11v10"/>',
    sound: '<path d="M4 10v4h3l4 3V7L7 10H4z"/><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 7a7 7 0 0 1 0 10"/>',
    mute: '<path d="M4 10v4h3l4 3V7L7 10H4z"/><path d="M16 10l4 4M20 10l-4 4"/>',
    stations: '<rect x="3" y="4" width="8" height="7" rx="1.6"/><rect x="13" y="4" width="8" height="7" rx="1.6"/><rect x="3" y="13" width="8" height="7" rx="1.6"/><rect x="13" y="13" width="8" height="7" rx="1.6"/>',
    staff: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17.5" cy="9.5" r="2.2"/><path d="M15.5 19a4 4 0 0 1 6-3.3"/>',
    dishes: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7.5c0-1.4 1-1.9 1-3M12 6.5c0-1.4 1-1.9 1-3M16 7.5c0-1.4 1-1.9 1-3"/>',
    gear: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    kitchen: '<path d="M5 10h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M3 10h18"/><path d="M9 6.5c0-1 .9-1.4.9-2.5M13.5 6.5c0-1 .9-1.4.9-2.5"/>',
    tables: '<path d="M7 4v9h10V4"/><path d="M7 13v7M17 13v7"/><path d="M7 9.5h10"/>',
    cashier: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    decor: '<path d="M12 3v3.5"/><path d="M6.5 12.5l5.5-6 5.5 6z"/><path d="M9 12.5a3 3 0 0 0 6 0"/><path d="M10 19h4"/>',
    floor2: '<rect x="5" y="3" width="14" height="18" rx="1.6"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>',
    branch: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9h16v1.5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0z"/><path d="M5.5 13v8h13v-8"/>',
    chain: '<path d="M3 21V9l5-3v15"/><path d="M8 21V6l6 3v12"/><path d="M14 21V11l7 3v7"/>',
    chef: '<path d="M7 12.5a3.5 3.5 0 0 1-1-6.9A3.6 3.6 0 0 1 12 4a3.6 3.6 0 0 1 6 1.6 3.5 3.5 0 0 1-1 6.9z"/><path d="M7 12.5V19h10v-6.5"/>',
    waiter: '<circle cx="12" cy="8" r="3"/><path d="M3 15h18"/><path d="M6 15a6 6 0 0 1 12 0"/>',
    accountant: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 12h1.5M12 12h1.5M15.5 12h.01M8.5 16h1.5M12 16h1.5M15.5 16h.01"/>',
    designer: '<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2.1-1 1.6-2.1s0-2.1 1.6-2.1H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z"/><circle cx="8.2" cy="10" r="1"/><circle cx="12" cy="7.6" r="1"/><circle cx="15.8" cy="10" r="1"/>',
    manager: '<circle cx="12" cy="7" r="3"/><path d="M5 21v-1.5a7 7 0 0 1 14 0V21"/><path d="M12 12.5l-1.3 2.6 1.3 2 1.3-2z"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M7 20h10"/>',
    leaf: '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19c3-3.5 6-5.5 9-6.5"/>',
    meat: '<path d="M7 17.5a4.5 4.5 0 0 1-.5-9h2A6 6 0 0 1 20 11a4.5 4.5 0 0 1-4.5 6.5z"/><circle cx="9" cy="13" r="1.6"/>',
    fish: '<path d="M3 12c3-4 7-6 11-6 4 0 7 3 7 6s-3 6-7 6c-4 0-8-2-11-6z"/><circle cx="17" cy="10.5" r="1"/><path d="M3 12l-1.5-3v6z"/>',
    cake: '<path d="M4 20h16v-6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3z"/><path d="M12 11V7.5"/><circle cx="12" cy="5.5" r="1.4"/>',
    wrap: '<path d="M6 20a6 6 0 0 1 0-12h12v12z"/><path d="M6 8.5h12"/><path d="M9 12h6"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    install: '<path d="M12 4v10M8 10l4 4 4-4"/><path d="M4 19h16"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    warning: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    star: '<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 5.9-5.3-3-5.3 3 1.1-5.9L3.4 9.8l6-.8z"/>',
    reset: '<path d="M4 12a8 8 0 1 1 2.6 5.9"/><path d="M4 20v-5h5"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    bread: '<ellipse cx="12" cy="13" rx="8" ry="5"/><path d="M8 9.5c0-2 1.6-3.5 4-3.5s4 1.5 4 3.5"/><path d="M9.5 12.5h5"/>',
    egg: '<ellipse cx="12" cy="13" rx="7" ry="6"/><circle cx="12" cy="13" r="2.6"/>',
    chicken: '<path d="M7 16.5a5 5 0 0 1 3.5-8.6A4.5 4.5 0 0 1 18 9.5a4.5 4.5 0 0 1-2.2 6.2z"/><path d="M8.5 19.5l2-2M12.5 19.5l2-2"/>',
    shrimp: '<path d="M18 6c-6 0-10 3-10 7s3 5 6 5"/><path d="M14 18c-3 0-5-1.6-5-4"/><path d="M18 6l2-2M18 9l2 0M17 12l2 1"/><circle cx="15.5" cy="7.5" r=".8"/>',
    pot: '<path d="M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 11h20"/><path d="M9 8c0-1.2 1-1.6 1-2.8M14 8c0-1.2 1-1.6 1-2.8"/>',
    rice: '<path d="M4 12h16a8 8 0 0 1-16 0z"/><path d="M8 9.5c0-1 .8-1.3.8-2.2M12 8.5c0-1 .8-1.3.8-2.2M16 9.5c0-1 .8-1.3.8-2.2"/>',
    juice: '<path d="M6 5h12l-1.5 15h-9z"/><path d="M6 9h12"/><path d="M13 5V2"/>',
    tea: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 9.5h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M7 5.5c0-1 .8-1.2.8-2"/>'
  };
  function icon(name, extra) {
    var body = ICONS[name] || ICONS.sparkle;
    return '<svg class="ic' + (extra ? ' ' + extra : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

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
    var gm = globalMult(levels, staff) * Math.pow(1.5, (S && S.prestige) || 0);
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
      prestige: 0,
      daily: null,
      ach: {},
      streak: { count: 0, last: '' },
      chestReadyAt: 0,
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
  var lastLvlSig = '';
  var lastAchCheck = -1e9;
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
  var regionEl = $('#region'), rushEl = $('#rush');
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

  /* ---------------- music: oud + qanun, hijaz ---------------- */
  var musicTimer = null, musicStep = 0;
  var HIJAZ = [293.66, 311.13, 369.99, 392.00, 440.00, 466.16, 523.25, 587.33];
  var MUSIC_PAT = [0, 2, 4, 3, 2, 4, 5, 4, 2, 0, -1, 2, 4, 6, 5, 4];
  function pluck(freq, when, dur, gain, type) {
    var a = ctx(); if (!a) return;
    var t0 = a.currentTime + when;
    var o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t0);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2400, t0);
    f.frequency.exponentialRampToValueAtTime(620, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f); f.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function musicTick() {
    if (!S.sound || document.hidden) return;
    var i = musicStep % MUSIC_PAT.length;
    var note = MUSIC_PAT[i];
    if (note >= 0) pluck(HIJAZ[note], 0, 0.85, 0.05, 'triangle');
    if (i % 4 === 0 && note >= 0) pluck(HIJAZ[Math.max(0, note - 2)] / 2, 0.02, 1.1, 0.045, 'sawtooth');
    if (i % 8 === 2 && note >= 0) pluck(HIJAZ[Math.min(7, note + 3)] * 2, 0.16, 0.45, 0.018, 'sine');
    if (i === 0) pluck(HIJAZ[0] / 2, 0, 1.6, 0.035, 'sine');
    musicStep++;
  }
  function startMusic() {
    if (musicTimer) return;
    if (!S.sound) return;
    musicTimer = setInterval(musicTick, 430);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }
  function sfxCoin() { tone(1320, 0.05, 'square', 0.05, 0); tone(1760, 0.06, 'square', 0.035, 0.045); }
  function sfxPour() { tone(320, 0.18, 'sine', 0.05, 0); tone(240, 0.22, 'sine', 0.04, 0.06); }
  function sfxServe() { sfxPour(); tone(760, 0.09, 'sine', 0.13, 0); tone(1180, 0.10, 'sine', 0.09, 0.055); tone(1568, 0.16, 'sine', 0.05, 0.10); sfxCoin(); }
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
    t.innerHTML = '<span class="toast-ic">' + icon(emoji || 'sparkle') + '</span><span></span>';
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

  var CUSTOMER_TYPES = [
    { id:'regular',  name:'زبون عادي',  mul:1.0, w:26 },
    { id:'student',  name:'طالب',       mul:0.9, w:12 },
    { id:'worker',   name:'عامل',       mul:0.85, w:10 },
    { id:'kid',      name:'طفل',        mul:0.7, w:7 },
    { id:'family',   name:'عيلة',       mul:1.4, w:10 },
    { id:'couple',   name:'عروسين',     mul:1.7, w:7 },
    { id:'grandpa',  name:'جدو',        mul:1.1, w:6 },
    { id:'grandma',  name:'تيتة',       mul:1.1, w:6 },
    { id:'player',   name:'لاعب كورة',  mul:1.6, w:5 },
    { id:'delivery', name:'دليفري',     mul:0.8, w:5 },
    { id:'tourist',  name:'سايح',       mul:1.8, w:5 },
    { id:'blogger',  name:'بلوجر',      mul:1.5, w:4 },
    { id:'business', name:'رجل أعمال',  mul:2.0, w:3 },
    { id:'critic',   name:'ناقد أكل',   mul:2.4, w:2 },
    { id:'vip',      name:'VIP',        mul:3.0, w:1 }
  ];
  function pickType() {
    var total = 0, i;
    for (i = 0; i < CUSTOMER_TYPES.length; i++) total += CUSTOMER_TYPES[i].w;
    var r = Math.random() * total;
    for (i = 0; i < CUSTOMER_TYPES.length; i++) {
      r -= CUSTOMER_TYPES[i].w;
      if (r <= 0) return CUSTOMER_TYPES[i];
    }
    return CUSTOMER_TYPES[0];
  }

  var REGIONS = [
    { name:'زقاق', at:0 },
    { name:'شارع', at:5000 },
    { name:'سوق', at:500000 },
    { name:'كورنيش', at:50000000 },
    { name:'دبي', at:5000000000 },
    { name:'لندن', at:1000000000000 }
  ];
  function regionOf(total) {
    var r = REGIONS[0];
    for (var i = 0; i < REGIONS.length; i++) if (total >= REGIONS[i].at) r = REGIONS[i];
    return r;
  }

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
    var ty = pickType();
    var v = customerValue() * ty.mul;
    var c = {
      id: ++customerSeq,
      value: v,
      tname: ty.name,
      tid: ty.id,
      vip: ty.id === 'vip' || ty.id === 'critic',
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
    if (S.daily) { S.daily.served = (S.daily.served || 0) + 1; S.daily.earned = (S.daily.earned || 0) + gain; }
    c.state = 'served';
    c.servedAt = performance.now();
    c.hot = false;
    c.label = fmt(gain);
    var sp = sceneScreenPos(c);
    if (ev && ev.clientX) { floatAt(ev.clientX, ev.clientY - 10, '+' + fmt(gain)); coinFly(ev.clientX, ev.clientY); }
    else if (sp) { floatAt(sp.x, sp.y, '+' + fmt(gain)); coinFly(sp.x, sp.y); }
    sfxServe();
    buzz(12);
    if (window.IsoScene) {
      var sp0 = IsoScene.screenOf(c.id);
      if (sp0) IsoScene.burst(sp0.x, sp0.y - 24, '#E3A019');
    }
    if (canvasEl && canvasEl.animate) {
      canvasEl.animate(
        [{ transform: 'translateY(0)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }],
        { duration: 140, easing: 'ease-out' }
      );
    }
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
    if (S.daily) S.daily.upgrades = (S.daily.upgrades || 0) + 1;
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
    if (s.max && count >= s.max) { toast('وصلت للحد الأقصى من ' + s.name, 'lock'); return; }
    var cost = staffCost(s, count);
    if (S.money < cost) { nope(); return; }
    S.money -= cost;
    S.staff[id] = count + 1;
    if (S.daily) S.daily.upgrades = (S.daily.upgrades || 0) + 1;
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
          toast('طبق جديد: ' + d.name + ' — الزبون بقى يدفع أكتر', 'sparkle');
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
    starsEl.textContent = starsOf(S.stations).toFixed(1);
    var rg = regionOf(S.totalEarned);
    if (regionEl && regionEl.textContent !== rg.name) regionEl.textContent = rg.name;
    var d = currentDish();
    if (menuEmojiEl && menuEmojiEl.getAttribute('data-d') !== d.id) { menuEmojiEl.setAttribute('data-d', d.id); menuEmojiEl.innerHTML = icon(d.icon); }
    if (menuNameEl && menuNameEl.textContent !== d.name) menuNameEl.textContent = d.name;
  }

  function stationRow(st) {
    var lvl = S.stations[st.id] || 0;
    var unlocked = lvl > 0 || S.totalEarned >= st.unlock;
    if (!unlocked) {
      var pct = Math.min(100, (S.totalEarned / st.unlock) * 100);
      return '<div class="row is-locked" data-row="' + st.id + '">' +
        '<div class="row-ico">' + icon('lock') + '</div>' +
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
      '<div class="row-ico">' + icon(st.icon) + '</div>' +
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
      '<div class="row-ico">' + icon(s.icon) + '</div>' +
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
        '<div class="dish-ico">' + icon(d.icon) + '</div>' +
        '<div class="dish-name">' + d.name + '</div>' +
        '<div class="dish-note">' + (unlocked ? (d.id === cur.id ? 'الطبق الحالي' : 'اتفتح') : 'عند ' + fmt(d.at)) + '</div>' +
        '<div class="dish-mult">' + (d.mult <= 1.0001 ? 'سعر البداية' : 'الزبون +' + Math.round((d.mult - 1) * 100) + '%') + '</div>' +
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
      out += '<button class="ghost gold" type="button" data-action="install">' + icon('install') + 'ثبّت اللعبة على الموبايل</button>';
    }
    out += '<button class="ghost" type="button" data-action="sound">' + icon(S.sound ? 'sound' : 'mute') + (S.sound ? 'الصوت شغال' : 'الصوت مقفول') + '</button>';
    out += '<button class="ghost" type="button" data-action="vibrate">' + icon(S.vibrate ? 'bell' : 'mute') + (S.vibrate ? 'الاهتزاز شغال' : 'الاهتزاز مقفول') + '</button>';
    out += achHTML();
    out += dailyHTML();
    out += '<div class="section-title">برستيج</div>';
    out += '<button class="ghost' + (canPrestige() ? ' is-gold' : '') + '" type="button" data-action="prestige">' + icon('star') +
      (canPrestige() ? ('برستيج ' + ((S.prestige || 0) + 1) + ' — ابدأ من جديد') : ('محتاج ' + fmt(prestigeCost()) + ' جنيه إجمالي')) + '</button>';
    out += '<div class="section-title">إعدادات</div>';
    out += '<button class="ghost danger" type="button" data-action="reset">' + icon('trash') + 'تصفير اللعبة</button>';
    out += '<button class="ghost" type="button" data-action="update">' + icon('reset') + 'دوّر على تحديث</button>';
    out += '<div class="section-title">اللعبة بتتحفظ لوحدها على المتصفح · تشتغل أوفلاين</div>';
    out += '<div class="build-stamp">نسخة ' + BUILD + '</div>';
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


  /* ---------------- achievements ---------------- */
  var ACH = [
    { id:'first_serve', name:'أول زبون',      icon:'bell',     need: function () { return S.served >= 1; } },
    { id:'serve10',     name:'١٠ زباين',       icon:'staff',    need: function () { return S.served >= 10; } },
    { id:'serve100',    name:'١٠٠ زبون',       icon:'staff',    need: function () { return S.served >= 100; } },
    { id:'serve1000',   name:'١٠٠٠ زبون',      icon:'star',     need: function () { return S.served >= 1000; } },
    { id:'up1',         name:'أول ترقية',      icon:'chart',    need: function () { return totalLevels(S.stations) >= 1; } },
    { id:'up25',        name:'٢٥ ترقية',       icon:'chart',    need: function () { return totalLevels(S.stations) >= 25; } },
    { id:'up100',       name:'١٠٠ ترقية',      icon:'chart',    need: function () { return totalLevels(S.stations) >= 100; } },
    { id:'money1m',     name:'مليون جنيه',     icon:'cashier',  need: function () { return S.totalEarned >= 1e6; } },
    { id:'money1b',     name:'مليار جنيه',     icon:'branch',   need: function () { return S.totalEarned >= 1e9; } },
    { id:'money1t',     name:'تريليون جنيه',   icon:'chain',    need: function () { return S.totalEarned >= 1e12; } },
    { id:'dish5',       name:'٥ أطباق',        icon:'dishes',   need: function () { return unlockedDishes() >= 5; } },
    { id:'dish15',      name:'١٥ طبق',         icon:'dishes',   need: function () { return unlockedDishes() >= 15; } },
    { id:'dish30',      name:'كل الأطباق',     icon:'dishes',   need: function () { return unlockedDishes() >= DISHES.length; } },
    { id:'staff5',      name:'طاقم ٥',         icon:'staff',    need: function () { return staffCount() >= 5; } },
    { id:'staff10',     name:'طاقم ١٠',        icon:'staff',    need: function () { return staffCount() >= 10; } },
    { id:'decor5',      name:'ديكور ٥',        icon:'decor',    need: function () { return (S.stations.decor || 0) >= 5; } },
    { id:'tables5',     name:'طاولات ٥',       icon:'tables',   need: function () { return (S.stations.tables || 0) >= 5; } },
    { id:'floor2',      name:'الطابق التاني',  icon:'floor2',   need: function () { return (S.stations.floor2 || 0) >= 1; } },
    { id:'branch',      name:'فرع تاني',       icon:'branch',   need: function () { return (S.stations.branch || 0) >= 1; } },
    { id:'chain',       name:'سلسلة مطاعم',    icon:'chain',    need: function () { return (S.stations.chain || 0) >= 1; } },
    { id:'combo10',     name:'كومبو ×١٠',      icon:'sparkle',  need: function () { return combo >= 10; } },
    { id:'prestige1',   name:'برستيج أول',     icon:'star',     need: function () { return (S.prestige || 0) >= 1; } },
    { id:'prestige3',   name:'برستيج ٣',       icon:'star',     need: function () { return (S.prestige || 0) >= 3; } },
    { id:'streak7',     name:'٧ أيام ورا بعض', icon:'bell',     need: function () { return (S.streak && S.streak.count) >= 7; } }
  ];
  function unlockedDishes() {
    var n = 0;
    for (var i = 0; i < DISHES.length; i++) if (S.totalEarned >= DISHES[i].at) n++;
    return n;
  }
  function staffCount() {
    var n = 0;
    for (var k in S.staff) if (Object.prototype.hasOwnProperty.call(S.staff, k)) n += S.staff[k];
    return n;
  }
  function checkAchievements() {
    if (!S.ach) S.ach = {};
    var rate = Math.max(100, ipsOf(S.stations, S.staff, S.totalEarned));
    for (var i = 0; i < ACH.length; i++) {
      var a = ACH[i];
      if (S.ach[a.id]) continue;
      var ok = false;
      try { ok = !!a.need(); } catch (e) { ok = false; }
      if (!ok) continue;
      S.ach[a.id] = 1;
      var gain = rate * 45;
      S.money += gain; S.totalEarned += gain;
      toast('إنجاز: ' + a.name + ' (+' + fmt(gain) + ')', 'star');
      sfxUnlock();
      save();
    }
  }
  function achHTML() {
    if (!S.ach) S.ach = {};
    var got = 0;
    for (var i = 0; i < ACH.length; i++) if (S.ach[ACH[i].id]) got++;
    var out = '<div class="section-title">الإنجازات ' + got + ' / ' + ACH.length + '</div>';
    out += '<div class="ach-grid">';
    for (var j = 0; j < ACH.length; j++) {
      var a = ACH[j], has = !!S.ach[a.id];
      out += '<div class="ach' + (has ? ' on' : '') + '" title="' + a.name + '">' + icon(has ? a.icon : 'lock') +
        '<span>' + a.name + '</span></div>';
    }
    out += '</div>';
    return out;
  }

  /* ---------------- dailies, streak, chest ---------------- */
  var DAY_MS = 86400000;
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function questDefs() {
    var rate = Math.max(1, ipsOf(S.stations, S.staff, S.totalEarned));
    return [
      { id:'serve',   text:'اخدم 15 زبون', goal:15, reward: Math.max(120, rate * 45), have: function () { return S.daily.served; } },
      { id:'upgrade', text:'اعمل 5 ترقيات', goal:5, reward: Math.max(180, rate * 70), have: function () { return S.daily.upgrades; } },
      { id:'earn',    text:'اكسب ' + fmt(Math.max(500, rate * 300)), goal: Math.max(500, rate * 300), reward: Math.max(250, rate * 100), have: function () { return S.daily.earned; } }
    ];
  }
  function rollDaily() {
    var t = todayKey();
    if (!S.daily || S.daily.day !== t) S.daily = { day: t, served: 0, upgrades: 0, earned: 0, claimed: {} };
    if (!S.streak) S.streak = { count: 0, last: '' };
    if (S.streak.last !== t) {
      var y = new Date(Date.now() - DAY_MS);
      var yk = y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2);
      S.streak.count = (S.streak.last === yk) ? Math.min(7, (S.streak.count || 0) + 1) : 1;
      S.streak.last = t;
    }
    if (!S.chestReadyAt) S.chestReadyAt = Date.now() + 4 * 3600000;
  }
  function chestLeft() { return Math.max(0, S.chestReadyAt - Date.now()); }
  function claimChest() {
    if (chestLeft() > 0) { nope(); return; }
    var rate = Math.max(50, ipsOf(S.stations, S.staff, S.totalEarned));
    var gain = rate * 240 * (1 + 0.25 * Math.min(7, S.streak.count || 1));
    S.money += gain; S.totalEarned += gain; S.daily.earned += gain;
    S.chestReadyAt = Date.now() + 4 * 3600000;
    sfxUnlock(); buzz(30);
    toast('الصندوق فتح: +' + fmt(gain) + ' جنيه', 'sparkle');
    save(); renderPanel(true);
  }
  function claimQuest(id) {
    var list = questDefs(), q = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) q = list[i];
    if (!q || S.daily.claimed[id]) return;
    if (q.have() < q.goal) { nope(); return; }
    S.daily.claimed[id] = 1;
    S.money += q.reward; S.totalEarned += q.reward;
    sfxUnlock(); buzz(24);
    toast('مهمة خلصت: +' + fmt(q.reward) + ' جنيه', 'star');
    save(); renderPanel(true);
  }
  function fmtTime(ms) {
    var m = Math.ceil(ms / 60000);
    if (m < 60) return m + ' دقيقة';
    return Math.floor(m / 60) + ' س ' + (m % 60) + ' د';
  }
  function dailyHTML() {
    rollDaily();
    var list = questDefs();
    var out = '<div class="section-title">مهام النهاردة</div>';
    for (var i = 0; i < list.length; i++) {
      var q = list[i];
      var have = Math.min(q.goal, q.have());
      var done = have >= q.goal;
      var claimed = !!S.daily.claimed[q.id];
      var pct = Math.min(100, (have / q.goal) * 100);
      out += '<div class="row quest' + (claimed ? ' is-done' : '') + '">' +
        '<div class="row-ico">' + icon(claimed ? 'star' : 'sparkle') + '</div>' +
        '<div class="row-body">' +
          '<div class="row-title">' + q.text + '</div>' +
          '<div class="row-sub">' + fmt(have) + ' / ' + fmt(q.goal) + ' · مكافأة ' + fmt(q.reward) + '</div>' +
          '<div class="lockbar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
        '</div>' +
        '<button class="buy' + (done && !claimed ? '' : ' is-soft') + '" type="button" data-claim="' + q.id + '"' + (done && !claimed ? '' : ' disabled') + '>' +
          (claimed ? 'اتاخدت' : (done ? 'استلم' : 'لسه')) + '</button>' +
      '</div>';
    }
    var days = '';
    for (var d = 1; d <= 7; d++) days += '<i class="' + (d <= (S.streak.count || 0) ? 'on' : '') + '"></i>';
    out += '<div class="section-title">سلسلة الأيام</div>';
    out += '<div class="streak"><div class="streak-days">' + days + '</div><div class="streak-note">اليوم ' +
      (S.streak.count || 1) + ' من ٧ · مكافأة الصندوق +' + Math.round(25 * Math.min(7, S.streak.count || 1)) + '%</div></div>';
    var left = chestLeft();
    out += '<button class="ghost' + (left === 0 ? ' is-gold' : '') + '" type="button" data-action="chest">' + icon('sparkle') +
      (left === 0 ? 'افتح صندوق المكافآت' : 'الصندوق بيفتح بعد ' + fmtTime(left)) + '</button>';
    return out;
  }

  /* ---------------- prestige ---------------- */
  function prestigeCost() { return 1e9 * Math.pow(6, S.prestige || 0); }
  function canPrestige() { return S.totalEarned >= prestigeCost(); }
  function doPrestige() {
    S.prestige = (S.prestige || 0) + 1;
    S.money = 0; S.totalEarned = 0;
    S.stations = {}; S.staff = {}; S.served = 0;
    customers = []; displayMoney = 0; combo = 0; comboUntil = 0;
    save(); renderPanel(true); renderHud();
    closeModal();
    toast('برستيج ' + S.prestige + ' — الدخل بقى ×' + Math.pow(1.5, S.prestige).toFixed(2), 'star');
    sfxUnlock();
    if (window.IsoScene) IsoScene.setLevels({ tables: 0, decor: 0 });
  }
  function confirmPrestige() {
    openModal(
      '<div class="modal-ico">' + icon('star') + '</div>' +
      '<h2>تبدأ من الأول ببرستيج؟</h2>' +
      '<p>هتبدأ بمطعم فاضي تاني، بس دخلك كله بيبقى ×' + Math.pow(1.5, (S.prestige || 0) + 1).toFixed(2) + ' للأبد. الأطباق اللي فتحتها بتفضل معاك.</p>' +
      '<div class="modal-actions"><button class="ghost" data-action="close">مش دلوقتي</button>' +
      '<button class="primary" data-action="prestige-yes">' + icon('star') + 'يلا، برستيج</button></div>'
    );
  }

  function renderPanel(force) {
    var html = panelHTML();
    if (!force && html === panelSignature) return;
    panelSignature = html;
    panelEl.innerHTML = html;
  }

  /* panel clicks */
  panelEl.addEventListener('click', function (e) {
    var cq = e.target.closest('[data-claim]');
    if (cq) { claimQuest(cq.getAttribute('data-claim')); return; }
    var b = e.target.closest('[data-buy-station]');
    if (b) { buyStation(b.getAttribute('data-buy-station')); return; }
    var s = e.target.closest('[data-buy-staff]');
    if (s) { buyStaff(s.getAttribute('data-buy-staff')); return; }
    var a = e.target.closest('[data-action]');
    if (!a) return;
    var act = a.getAttribute('data-action');
    if (act === 'sound') { S.sound = !S.sound; if (S.sound) startMusic(); else stopMusic(); soundBtn.classList.toggle('is-off', !S.sound); renderPanel(true); save(); }
    if (act === 'vibrate') { S.vibrate = !S.vibrate; buzz(15); renderPanel(true); save(); }
    if (act === 'reset') { confirmReset(); }
    if (act === 'install') { doInstall(); }
    if (act === 'update') { checkForUpdate(true); }
    if (act === 'chest') { claimChest(); return; }
    if (act === 'prestige') { if (!canPrestige()) { nope(); return; } confirmPrestige(); }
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
    if (S.sound) startMusic(); else stopMusic();
    soundBtn.innerHTML = icon(S.sound ? 'sound' : 'mute');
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
    if (act === 'prestige-yes') { doPrestige(); return; }
    if (act === 'reset-yes') {
      var keepSound = S.sound, keepVib = S.vibrate;
      S = defaultState();
      S.sound = keepSound; S.vibrate = keepVib;
      customers = []; combo = 0; displayMoney = 0;
      save(); closeModal(); renderPanel(true); renderHud();
      toast('اللعبة اتصفّرت — يلا من الأول', 'reset');
    }
  });

  function introModal() {
    openModal(
      '<div class="modal-ico">' + icon('plate') + '</div>' +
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
    if (!modalEl.hidden) { toast('اتفتح: ' + st.name, st.icon); sfxUnlock(); return; }
    openModal(
      '<div class="modal-ico">' + icon(st.icon) + '</div>' +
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
      '<div class="modal-ico">' + icon('warning') + '</div>' +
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
      '<div class="modal-ico">' + icon('clock') + '</div>' +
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
    toast('اللعبة اتثبتت على الموبايل', 'install');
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
      if (S.daily) S.daily.earned = (S.daily.earned || 0) + gain;
    }

    /* rush hour: a burst of customers every few minutes */
    if (!rushNext) rushNext = now + (location.search.indexOf('rushdemo') > -1 ? 1200 : 120000);
    if (!rushOn && now >= rushNext) {
      rushOn = true; rushUntil = now + 30000; rushNext = now + 240000;
      if (rushEl) { rushEl.hidden = false; }
      toast('وقت الزحمة! كل زبون بيدفع الضعف ٣٠ ثانية', 'sparkle');
      sfxUnlock();
    } else if (rushOn && now >= rushUntil) {
      rushOn = false;
      if (rushEl) { rushEl.hidden = true; }
    }

    /* customers */
    arriveTimer -= dt;
    if (arriveTimer <= 0) {
      if (freeTable() >= 0) spawnCustomer();
      arriveTimer = rushOn ? ARRIVE_SEC * 0.45 : ARRIVE_SEC;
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
      var lvlSig = (S.stations.tables || 0) + '/' + (S.stations.decor || 0);
      if (lvlSig !== lastLvlSig) {
        lastLvlSig = lvlSig;
        IsoScene.setLevels({ tables: S.stations.tables || 0, decor: S.stations.decor || 0 });
      }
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

    if (now - lastAchCheck > 1200) { lastAchCheck = now; checkAchievements(); }
    if (now - lastSave > 5000) { lastSave = now; save(); }

    requestAnimationFrame(tick);
  }

  /* ---------------- boot ---------------- */
  var gestureDone = false;
  function onFirstGesture() {
    if (gestureDone) return;
    gestureDone = true;
    if (S.sound) startMusic();
  }
  document.addEventListener('pointerdown', onFirstGesture);
  document.addEventListener('keydown', onFirstGesture);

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
      if (location.search.indexOf('demo=3') > -1) {
        S.money = 240000; S.totalEarned = 900000;
        S.stations = { kitchen: 8, tables: 6, cashier: 4, decor: 4 };
        S.staff = { chef: 4, waiter: 2 };
        S.served = 640;
        S.seenDishes = { st_tables: 1, st_cashier: 1, st_decor: 1, st_floor2: 1, st_branch: 1, st_chain: 1, koshary: 1, molokhia: 1, kebab: 1 };
        displayMoney = S.money;
        for (var dj = 0; dj < 5; dj++) spawnCustomer();
      } else if (location.search.indexOf('demo=2') > -1) {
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

    soundBtn.innerHTML = icon(S.sound ? 'sound' : 'mute');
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

  var swReg = null;
  var hadController = false;
  var reloading = false;

  function checkForUpdate(manual) {
    if (!swReg) { if (manual) toast('التحديث مش متاح في المتصفح ده', 'warning'); return; }
    swReg.update().then(function () {
      if (manual) toast('بنشوف لو فيه نسخة أحدث…', 'reset');
    }).catch(function () {
      if (manual) toast('مش عارفين نوصل للتحديث دلوقتي', 'warning');
    });
  }

  if ('serviceWorker' in navigator) {
    hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) { hadController = true; return; }
      if (reloading) return;
      reloading = true;
      location.reload();
    });
    window.addEventListener('load', function () {
      try {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
          swReg = reg;
          reg.update().catch(function () {});
        }).catch(function () {});
      } catch (e) {}
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopMusic(); else if (S.sound && gestureDone) startMusic();
  });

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
