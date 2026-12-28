/* =========================================================
   مطعم الباشا — 2.5D isometric scene renderer
   Canvas, no dependencies. Draws the restaurant floor,
   furniture, staff and customers in an isometric projection.
   ========================================================= */
(function () {
  'use strict';

  var canvas = null, ctx = null, DPR = 1;
  var W = 0, H = 0;
  var TW = 54, TH = 27;          // tile width / height in px
  var COLS = 6, ROWS = 6;
  var OX = 0, OY = 0;            // screen position of grid corner (0,0)
  var WALL_H = 150;

  /* fixed layout (in grid cells) */
  var TABLES = [
    { x: 1.9, y: 2.9 },
    { x: 3.9, y: 2.9 },
    { x: 1.4, y: 4.6 },
    { x: 3.6, y: 4.6 },
    { x: 4.6, y: 3.9 }
  ];
  var ENTRANCE = { x: 5.5, y: 5.5 };
  var COUNTER = { x: 0, y: 0.2, w: 3.9, d: 0.9, h: 27 };
  var CASHIER = { x: 4.2, y: 0.25, w: 1.5, d: 0.85, h: 26 };
  var PLANT = { x: 5.5, y: 0.6 };

  var SKIN = ['#f0c9a4', '#e0b083', '#c68a5a', '#9c6b3f', '#f7d7b5'];
  var SHIRT = ['#e2703a', '#4a90d9', '#7ac74f', '#c9a227', '#b45fa8', '#3fa89b', '#d9534f'];
  var HAIR = ['#2b2118', '#3d2a1c', '#1c1611', '#4a3524'];

  function iso(x, y) {
    return { x: OX + (x - y) * (TW / 2), y: OY + (x + y) * (TH / 2) };
  }

  function init(el) {
    canvas = el;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas || !canvas.parentNode) return;
    var r = canvas.parentNode.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    WALL_H = Math.max(46, Math.min(150, H * 0.46));
    var twW = (W - 8) / ((COLS + ROWS) / 2);
    var twH = (H - WALL_H - 16) / ((COLS + ROWS) / 4);
    TW = Math.max(22, Math.min(58, Math.min(twW, twH)));
    TH = TW / 2;

    var floorH = (COLS + ROWS) * TH / 2;
    OX = W / 2;
    OY = H - floorH - 18;
  }

  /* ---------- primitives ---------- */

  function poly(pts, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function roundRect(x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  /* extruded box on the grid: base cell (x,y) size w×d, height h px */
  function box(x, y, w, d, h, top, right, left) {
    var a = iso(x, y), b = iso(x + w, y), c = iso(x + w, y + d), e = iso(x, y + d);
    // right face (x = x+w)
    poly([{ x: b.x, y: b.y }, { x: c.x, y: c.y }, { x: c.x, y: c.y - h }, { x: b.x, y: b.y - h }], right);
    // left face (y = y+d)
    poly([{ x: c.x, y: c.y }, { x: e.x, y: e.y }, { x: e.x, y: e.y - h }, { x: c.x, y: c.y - h }], left);
    // top face
    poly([{ x: a.x, y: a.y - h }, { x: b.x, y: b.y - h }, { x: c.x, y: c.y - h }, { x: e.x, y: e.y - h }], top);
    return { a: a, b: b, c: c, e: e, h: h };
  }

  /* ---------- static scene ---------- */

  function drawFloor() {
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var a = iso(x, y), b = iso(x + 1, y), c = iso(x + 1, y + 1), e = iso(x, y + 1);
        var alt = (x + y) % 2 === 0;
        poly([a, b, c, e], alt ? '#3d2b1c' : '#352416', 'rgba(0,0,0,.16)');
      }
    }
    // warm light pool from the kitchen
    var g = ctx.createRadialGradient(OX - TW * 0.6, OY + TH * 2.2, 4, OX - TW * 0.6, OY + TH * 2.2, TW * 3.2);
    g.addColorStop(0, 'rgba(255,180,90,.16)');
    g.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawWalls() {
    var p0 = iso(0, 0), p1 = iso(COLS, 0), p2 = iso(0, ROWS);

    // back-right wall (y = 0) — lit
    var g1 = ctx.createLinearGradient(0, p0.y - WALL_H, 0, p0.y);
    g1.addColorStop(0, '#57391f');
    g1.addColorStop(0.55, '#452b17');
    g1.addColorStop(1, '#33200f');
    poly([p0, p1, { x: p1.x, y: p1.y - WALL_H }, { x: p0.x, y: p0.y - WALL_H }], g1);
    // wainscot band
    poly([{ x: p0.x, y: p0.y - 6 }, { x: p1.x, y: p1.y - 6 }, { x: p1.x, y: p1.y - 22 }, { x: p0.x, y: p0.y - 22 }], 'rgba(30,18,10,.55)');
    poly([{ x: p0.x, y: p0.y }, p1, { x: p1.x, y: p1.y - 6 }, { x: p0.x, y: p0.y - 6 }], '#241509');
    poly([{ x: p0.x, y: p0.y - 22 }, { x: p1.x, y: p1.y - 22 }, { x: p1.x, y: p1.y - 24 }, { x: p0.x, y: p0.y - 24 }], 'rgba(255,205,140,.18)');

    // back-left wall (x = 0) — shaded
    var g2 = ctx.createLinearGradient(0, p0.y - WALL_H, 0, p0.y);
    g2.addColorStop(0, '#3c2513');
    g2.addColorStop(1, '#28180c');
    poly([p0, p2, { x: p2.x, y: p2.y - WALL_H }, { x: p0.x, y: p0.y - WALL_H }], g2);
    poly([{ x: p0.x, y: p0.y - 6 }, { x: p2.x, y: p2.y - 6 }, { x: p2.x, y: p2.y - 22 }, { x: p0.x, y: p0.y - 22 }], 'rgba(20,12,6,.5)');
    poly([{ x: p0.x, y: p0.y }, p2, { x: p2.x, y: p2.y - 6 }, { x: p0.x, y: p0.y - 6 }], '#1c1008');
    poly([{ x: p0.x, y: p0.y - 22 }, { x: p2.x, y: p2.y - 22 }, { x: p2.x, y: p2.y - 24 }, { x: p0.x, y: p0.y - 24 }], 'rgba(255,205,140,.10)');

    // door on the left wall
    var d0 = iso(0, 3.4), d1 = iso(0, 4.5);
    poly([{ x: d0.x, y: d0.y }, { x: d1.x, y: d1.y }, { x: d1.x, y: d1.y - 44 }, { x: d0.x, y: d0.y - 44 }], '#2b1a0e');
    poly([{ x: d0.x, y: d0.y - 44 }, { x: d1.x, y: d1.y - 44 }, { x: d1.x, y: d1.y - 46 }, { x: d0.x, y: d0.y - 46 }], 'rgba(255,205,140,.25)');
  }

  function drawMenuBoard(dish) {
    // hangs on the back-right wall above the counter
    var anchor = iso(1.5, 0);
    var bw = Math.min(104, TW * 2.0), bh = 42;
    var x = anchor.x, y = anchor.y - 86;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    roundRect(x, y, bw, bh, 6, '#3a2716');
    ctx.restore();
    roundRect(x + 1, y + 1, bw - 2, bh - 2, 5, '#241609');
    ctx.strokeStyle = 'rgba(255,205,140,.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 2.5, y + 2.5, bw - 5, bh - 5);

    ctx.fillStyle = 'rgba(255,220,175,.55)';
    ctx.font = '8px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('قائمة النهاردة', x + bw / 2, y + 10);

    ctx.fillStyle = '#ffe6bd';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(dish ? dish.name : '', x + bw / 2, y + 26);
  }

  function drawCounter() {
    var c = COUNTER;
    box(c.x, c.y, c.w, c.d, c.h, '#9c6a38', '#6b4529', '#4d301b');
    // steel top edge
    var a = iso(c.x, c.y), b = iso(c.x + c.w, c.y), e = iso(c.x + c.w, c.y + c.d);
    poly([{ x: a.x, y: a.y - c.h }, { x: b.x, y: b.y - c.h }, { x: e.x, y: e.y - c.h }], null, 'rgba(255,225,180,.18)');

    // stove on the counter
    var s = iso(1.0, c.y + 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - c.h - 2, TW * 0.30, TH * 0.34, 0, 0, 7);
    ctx.fillStyle = '#20242a';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - c.h - 3, TW * 0.16, TH * 0.18, 0, 0, 7);
    ctx.fillStyle = '#ff8a3c';
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.restore();

    // pot + plates
    var p = iso(2.4, c.y + 0.5);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - c.h - 3, TW * 0.13, TH * 0.15, 0, 0, 7);
    ctx.fillStyle = '#c9ccd2';
    ctx.fill();

    for (var i = 0; i < 3; i++) {
      var q = iso(3.2 + i * 0.42, c.y + 0.55);
      ctx.beginPath();
      ctx.ellipse(q.x, q.y - c.h - 1, TW * 0.11, TH * 0.12, 0, 0, 7);
      ctx.fillStyle = '#f3e6d0';
      ctx.fill();
    }
  }

  function drawCashier() {
    var c = CASHIER;
    box(c.x, c.y, c.w, c.d, c.h, '#7b5a3a', '#5a3f27', '#402b19');
    var p = iso(c.x + c.w * 0.5, c.y + c.d * 0.5);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - c.h - 1, TW * 0.12, TH * 0.13, 0, 0, 7);
    ctx.fillStyle = '#2f3b46';
    ctx.fill();
  }

  function drawTable(t, occupied) {
    var p = iso(t.x, t.y);
    var r = TW * 0.26;

    // shadow
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, r * 1.1, r * 0.55, 0, 0, 7);
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fill();

    // chairs (behind)
    chair(p.x - r * 0.9, p.y - r * 0.15, -1);
    chair(p.x + r * 0.9, p.y - r * 0.15, 1);

    // table side
    ctx.beginPath();
    ctx.moveTo(p.x - r, p.y - r * 0.95);
    ctx.lineTo(p.x - r, p.y - 3);
    ctx.ellipse(p.x, p.y - 3, r, r * 0.5, 0, Math.PI, 0, true);
    ctx.lineTo(p.x + r, p.y - r * 0.95);
    ctx.closePath();
    ctx.fillStyle = '#6b4529';
    ctx.fill();

    // table top
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - r * 0.95, r, r * 0.5, 0, 0, 7);
    ctx.fillStyle = occupied ? '#f6e8cf' : '#eadcc2';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,85,50,.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // plate on the table
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - r * 1.0, r * 0.34, r * 0.17, 0, 0, 7);
    ctx.fillStyle = '#fff8ea';
    ctx.fill();

    // chairs (in front)
    chair(p.x, p.y + r * 0.62, 0);          // the seat the customer takes
  }

  function chair(x, y, dir) {
    var w = TW * 0.15, h = TW * 0.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 1.5, w * 0.9, w * 0.42, 0, 0, 7);
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.fill();
    roundRect(x - w / 2, y - h, w, h, 2.5, '#4a2f1c');
    roundRect(x - w / 2, y - h - 3, w, 4, 2, '#6b4426');
  }

  function drawPlant() {
    var p = iso(PLANT.x, PLANT.y);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 10, 5, 0, 0, 7);
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fill();
    roundRect(p.x - 7, p.y - 12, 14, 13, 3, '#7a4a2a');
    ctx.beginPath();
    ctx.arc(p.x - 4, p.y - 20, 8, 0, 7);
    ctx.arc(p.x + 5, p.y - 23, 9, 0, 7);
    ctx.arc(p.x + 1, p.y - 30, 7, 0, 7);
    ctx.fillStyle = '#3f7a3a';
    ctx.fill();
  }

  /* ---------- characters ---------- */

  function drawPerson(sx, sy, o, t) {
    var bob = o.walking ? Math.abs(Math.sin(t / 130 + o.seed)) * 2 : Math.sin(t / 620 + o.seed) * 0.8;
    var h = TW * 0.72;
    var bodyH = h * 0.52, headR = h * 0.17;

    // shadow
    ctx.beginPath();
    ctx.ellipse(sx, sy, h * 0.26, h * 0.12, 0, 0, 7);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.fill();

    var gy = sy - bob;

    // legs
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(sx - h * 0.13, gy - bodyH * 0.42, h * 0.1, bodyH * 0.42);
    ctx.fillRect(sx + h * 0.03, gy - bodyH * 0.42, h * 0.1, bodyH * 0.42);

    // body
    ctx.beginPath();
    ctx.moveTo(sx - h * 0.17, gy - bodyH * 0.42);
    ctx.lineTo(sx - h * 0.15, gy - bodyH * 0.95);
    ctx.quadraticCurveTo(sx, gy - bodyH * 1.12, sx + h * 0.15, gy - bodyH * 0.95);
    ctx.lineTo(sx + h * 0.17, gy - bodyH * 0.42);
    ctx.closePath();
    ctx.fillStyle = o.color;
    ctx.fill();

    // apron / detail
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fillRect(sx - h * 0.06, gy - bodyH * 0.9, h * 0.12, bodyH * 0.45);

    // head
    ctx.beginPath();
    ctx.arc(sx, gy - bodyH * 1.18, headR, 0, 7);
    ctx.fillStyle = o.skin;
    ctx.fill();

    // hair
    ctx.beginPath();
    ctx.arc(sx, gy - bodyH * 1.2, headR, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fillStyle = o.hair;
    ctx.fill();

    return gy - bodyH * 1.45; // top of head
  }

  function drawChef(sx, sy, t) {
    var top = drawPerson(sx, sy, { color: '#f4f1ea', skin: SKIN[0], hair: HAIR[0], seed: 3, walking: false }, t);
    // hat
    ctx.beginPath();
    ctx.arc(sx, top + 1, TW * 0.14, Math.PI, 0);
    ctx.fillStyle = '#fdfaf3';
    ctx.fill();
    return top;
  }

  function drawBubble(sx, sy, text, hot) {
    ctx.font = 'bold 11px system-ui, sans-serif';
    var w = ctx.measureText(text).width + 14;
    var h = 17;
    var x = sx - w / 2, y = sy - h - 3;
    roundRect(x, y, w, h, 8, hot ? 'rgba(255,196,83,.95)' : 'rgba(30,22,16,.85)');
    ctx.fillStyle = hot ? '#2a1a05' : '#ffd98a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, sx, y + h / 2 + 0.5);
    // tail
    ctx.beginPath();
    ctx.moveTo(sx - 3, y + h);
    ctx.lineTo(sx + 3, y + h);
    ctx.lineTo(sx, y + h + 4);
    ctx.closePath();
    ctx.fillStyle = hot ? 'rgba(255,196,83,.95)' : 'rgba(30,22,16,.85)';
    ctx.fill();
  }

  /* ---------- frame ---------- */

  var positions = {};

  function render(now, data) {
    if (!ctx) return;
    // self-heal when the layout changed after the last resize (panel height, tabs, rotation)
    if (canvas && canvas.parentNode) {
      var r = canvas.parentNode.getBoundingClientRect();
      if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) resize();
    }
    positions = {};
    ctx.clearRect(0, 0, W, H);

    // ambient background
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a1a11');
    bg.addColorStop(0.62, '#1d120c');
    bg.addColorStop(1, '#150d08');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    drawWalls();
    drawFloor();
    drawMenuBoard(data.dish);

    var items = [];

    items.push({ d: 0.2, f: function () { drawCounter(); } });
    items.push({ d: 0.9, f: function () { drawCashier(); } });
    items.push({ d: PLANT.x + PLANT.y, f: drawPlant });

    // staff at the counter
    if (data.kitchenLevel > 0) {
      var ck = iso(3.35, 1.55);
      items.push({ d: 3.35 + 1.55, f: function () { drawChef(ck.x, ck.y, now); } });
    }
    var waiterCount = Math.min(3, data.waiters || 0);
    for (var wi = 0; wi < waiterCount; wi++) {
      (function (idx) {
        var wp = iso(2.2 + idx * 1.5, 2.0);
        items.push({
          d: 2.2 + idx * 1.5 + 2.0,
          f: function () { drawPerson(wp.x, wp.y, { color: '#2f3b46', skin: SKIN[1], hair: HAIR[1], seed: idx, walking: false }, now); }
        });
      })(wi);
    }

    // tables
    for (var i = 0; i < TABLES.length; i++) {
      (function (t) {
        var occupied = data.tables && data.tables.indexOf(i) > -1;
        items.push({ d: t.x + t.y, f: function () { drawTable(t, occupied); } });
      })(TABLES[i]);
    }

    var bubbles = [];
    // customers
    var cs = data.customers || [];
    for (var k = 0; k < cs.length; k++) {
      (function (c) {
        var p = iso(c.x, c.y);
        positions[c.id] = p;
        items.push({
          d: c.x + c.y + 0.05,
          f: function () {
            var top = drawPerson(p.x, p.y, {
              color: c.color, skin: c.skin, hair: c.hair, seed: c.seed, walking: c.state === 'walk' || c.state === 'leave'
            }, now);
            if (c.state === 'wait') {
              if (c.hot) {
                ctx.beginPath();
                ctx.ellipse(p.x, p.y + 1, TW * 0.24, TW * 0.12, 0, 0, 7);
                ctx.strokeStyle = 'rgba(255,196,83,' + (0.35 + 0.3 * Math.sin(now / 220)) + ')';
                ctx.lineWidth = 2;
                ctx.stroke();
              }
              var tb = TABLES[c.table] ? iso(TABLES[c.table].x, TABLES[c.table].y) : p;
              bubbles.push({ x: tb.x, y: tb.y - TW * 0.62, text: '+' + c.label, hot: c.hot });
            } else if (c.state === 'served') {
              var tb2 = TABLES[c.table] ? iso(TABLES[c.table].x, TABLES[c.table].y) : p;
              bubbles.push({ x: tb2.x, y: tb2.y - TW * 0.72, text: '+' + c.label, hot: true });
            }
          }
        });
      })(cs[k]);
    }

    items.sort(function (a, b) { return a.d - b.d; });
    for (var m = 0; m < items.length; m++) items[m].f();

    for (var b = 0; b < bubbles.length; b++) {
      drawBubble(bubbles[b].x, bubbles[b].y, bubbles[b].text, bubbles[b].hot);
    }

    // vignette
    var vg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  /* screen position of a customer (for float text / hit tests) */
  function screenOf(id) { return positions[id] || null; }

  function hitTest(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    var x = clientX - r.left, y = clientY - r.top;
    var best = null, bestD = 1e9;
    for (var id in positions) {
      if (!Object.prototype.hasOwnProperty.call(positions, id)) continue;
      var p = positions[id];
      var dx = p.x - x, dy = (p.y - TW * 0.35) - y;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = id; }
    }
    if (best && bestD <= (TW * 0.62) * (TW * 0.62)) return best;
    return null;
  }

  function entrance() { return ENTRANCE; }
  function tables() { return TABLES; }

  window.IsoScene = {
    init: init,
    resize: resize,
    render: render,
    hitTest: hitTest,
    screenOf: screenOf,
    entrance: entrance,
    tables: tables,
    skinColors: SKIN,
    shirtColors: SHIRT,
    hairColors: HAIR
  };
})();
