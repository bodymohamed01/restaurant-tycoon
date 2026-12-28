/* =========================================================
   مطعم الباشا — 2.5D isometric diorama
   Warm Arabic palette, lantern light, steam, brass and wood.
   ========================================================= */
(function () {
  'use strict';

  var canvas = null, ctx = null, DPR = 1;
  var W = 0, H = 0;
  var TW = 54, TH = 27;
  var COLS = 6, ROWS = 6;
  var OX = 0, OY = 0;
  var WALL_H = 150;

  /* ---------- palette (from the brief) ---------- */
  var C = {
    terra: '#B5651D',
    saffron: '#E3A019',
    cream: '#F4E9D8',
    olive: '#6B7F3A',
    brick: '#A64B2A',
    turq: '#1F5C63',
    copper: '#C08A3E',
    coal: '#2B2119',
    wood: '#8B5A2B',
    woodDark: '#5C3A1E',
    wall: '#E4D2B4',
    wallShade: '#CBB08C',
    plaster: '#EFE0C6'
  };

  var BASE_TABLES = [
    { x: 1.9, y: 2.9 },
    { x: 3.9, y: 2.9 },
    { x: 1.4, y: 4.6 },
    { x: 3.6, y: 4.6 },
    { x: 4.7, y: 3.9 }
  ];
  var EXTRA_TABLES = [
    { x: 5.2, y: 2.4 },
    { x: 0.9, y: 5.4 },
    { x: 5.3, y: 5.0 }
  ];
  var TABLES = BASE_TABLES.slice();
  var DECOR = 0;

  function setLevels(o) {
    o = o || {};
    var want = 5 + (o.tables >= 3 ? 1 : 0) + (o.tables >= 5 ? 1 : 0) + (o.tables >= 8 ? 1 : 0);
    TABLES = BASE_TABLES.concat(EXTRA_TABLES.slice(0, Math.max(0, want - BASE_TABLES.length)));
    DECOR = o.decor || 0;
  }
  var ENTRANCE = { x: 5.5, y: 5.5 };
  var COUNTER = { x: 0, y: 0.2, w: 3.9, d: 0.9, h: 30 };
  var CASHIER = { x: 4.2, y: 0.25, w: 1.5, d: 0.85, h: 27 };
  var PLANT = { x: 5.5, y: 0.6 };
  var RUG = { x: 1.0, y: 2.2, w: 3.9, d: 3.2 };

  var SKIN = ['#E8C39E', '#D2A075', '#B57B4E', '#8D5A34', '#F0D3B4'];
  var ROBE = ['#F4E9D8', '#6B7F3A', '#1F5C63', '#A64B2A', '#C08A3E', '#B5651D'];
  var HAIR = ['#2B2119', '#3A2A1C', '#1B140F', '#4A3524'];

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

    WALL_H = Math.max(46, Math.min(160, H * 0.5));
    var twW = (W - 6) / ((COLS + ROWS) / 2);
    var twH = (H - WALL_H - 14) / ((COLS + ROWS) / 4);
    TW = Math.max(22, Math.min(62, Math.min(twW, twH)));
    TH = TW / 2;

    var floorH = (COLS + ROWS) * TH / 2;
    OX = W / 2;
    OY = Math.max(WALL_H + 10, (H - floorH + WALL_H) / 2 - 8);
    if (OY + floorH > H - 8) OY = H - floorH - 8;
  }

  /* ---------- primitives ---------- */
  function poly(pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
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
  function box(x, y, w, d, h, top, right, left) {
    var a = iso(x, y), b = iso(x + w, y), c = iso(x + w, y + d), e = iso(x, y + d);
    poly([{ x: b.x, y: b.y }, { x: c.x, y: c.y }, { x: c.x, y: c.y - h }, { x: b.x, y: b.y - h }], right);
    poly([{ x: c.x, y: c.y }, { x: e.x, y: e.y }, { x: e.x, y: e.y - h }, { x: c.x, y: c.y - h }], left);
    poly([{ x: a.x, y: a.y - h }, { x: b.x, y: b.y - h }, { x: c.x, y: c.y - h }, { x: e.x, y: e.y - h }], top);
    return { a: a, b: b, c: c, e: e };
  }

  /* ---------- floor ---------- */
  function drawFloor() {
    var f0 = iso(0, 0), f1 = iso(COLS, 0), f2 = iso(COLS, ROWS), f3 = iso(0, ROWS);
    var th = 14;
    poly([f1, f2, { x: f2.x, y: f2.y + th }, { x: f1.x, y: f1.y + th }], '#4A2C13');
    poly([f2, f3, { x: f3.x, y: f3.y + th }, { x: f2.x, y: f2.y + th }], '#3A2110');
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var a = iso(x, y), b = iso(x + 1, y), c = iso(x + 1, y + 1), e = iso(x, y + 1);
        var alt = (x + y) % 2 === 0;
        poly([a, b, c, e], alt ? '#B9661F' : '#A85618', 'rgba(70,35,12,.42)');
        poly([{ x: a.x + (b.x - a.x) * 0.12, y: a.y + (b.y - a.y) * 0.12 },
              { x: b.x + (c.x - b.x) * 0.12, y: b.y + (c.y - b.y) * 0.12 },
              { x: c.x + (e.x - c.x) * 0.14, y: c.y + (e.y - c.y) * 0.14 },
              { x: e.x + (a.x - e.x) * 0.14, y: e.y + (a.y - e.y) * 0.14 }], 'rgba(255,210,150,.055)');
      }
    }
    [[1.1, 0.6], [3.0, 0.7]].forEach(function (sp) {
      var lp = iso(sp[0], sp[1]);
      var lg = ctx.createRadialGradient(lp.x, lp.y, 4, lp.x, lp.y, TW * 2.2);
      lg.addColorStop(0, 'rgba(255,196,90,.20)');
      lg.addColorStop(1, 'rgba(255,196,90,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(lp.x, lp.y, TW * 2.2, TW * 1.2, 0, 0, 7);
      ctx.fill();
    });
    // inset border stripe
    var b0 = iso(0.25, 0.25), b1 = iso(COLS - 0.25, 0.25), b2 = iso(COLS - 0.25, ROWS - 0.25), b3 = iso(0.25, ROWS - 0.25);
    poly([b0, b1, b2, b3], null, 'rgba(227,160,25,.20)', 2);
    // rug
    var r0 = iso(RUG.x, RUG.y), r1 = iso(RUG.x + RUG.w, RUG.y), r2 = iso(RUG.x + RUG.w, RUG.y + RUG.d), r3 = iso(RUG.x, RUG.y + RUG.d);
    poly([r0, r1, r2, r3], '#A64B2A');
    var m = 0.12;
    var s0 = iso(RUG.x + m, RUG.y + m), s1 = iso(RUG.x + RUG.w - m, RUG.y + m), s2 = iso(RUG.x + RUG.w - m, RUG.y + RUG.d - m), s3 = iso(RUG.x + m, RUG.y + RUG.d - m);
    poly([s0, s1, s2, s3], '#8E3D22');
    var t0 = iso(RUG.x + 0.3, RUG.y + 0.3), t1 = iso(RUG.x + RUG.w - 0.3, RUG.y + 0.3), t2 = iso(RUG.x + RUG.w - 0.3, RUG.y + RUG.d - 0.3), t3 = iso(RUG.x + 0.3, RUG.y + RUG.d - 0.3);
    poly([t0, t1, t2, t3], null, 'rgba(227,160,25,.55)', 1.2);
    // medallion
    var mx = RUG.x + RUG.w / 2, my = RUG.y + RUG.d / 2;
    var m0 = iso(mx, my - 0.7), m1 = iso(mx + 0.9, my), m2 = iso(mx, my + 0.7), m3 = iso(mx - 0.9, my);
    poly([m0, m1, m2, m3], null, 'rgba(244,233,216,.35)', 1.2);
    var n0 = iso(mx, my - 0.4), n1 = iso(mx + 0.5, my), n2 = iso(mx, my + 0.4), n3 = iso(mx - 0.5, my);
    poly([n0, n1, n2, n3], 'rgba(227,160,25,.18)');
  }

  /* ---------- walls ---------- */
  function drawWalls() {
    var p0 = iso(0, 0), p1 = iso(COLS, 0), p2 = iso(0, ROWS);

    // right wall (lit)
    var g1 = ctx.createLinearGradient(0, p0.y - WALL_H, 0, p0.y);
    g1.addColorStop(0, '#F0E0C4');
    g1.addColorStop(0.6, '#E4D2B4');
    g1.addColorStop(1, '#CBB08C');
    poly([p0, p1, { x: p1.x, y: p1.y - WALL_H }, { x: p0.x, y: p0.y - WALL_H }], g1);

    // left wall (shade)
    var g2 = ctx.createLinearGradient(0, p0.y - WALL_H, 0, p0.y);
    g2.addColorStop(0, '#DCC7A6');
    g2.addColorStop(1, '#B99C79');
    poly([p0, p2, { x: p2.x, y: p2.y - WALL_H }, { x: p0.x, y: p0.y - WALL_H }], g2);

    // arabesque: 8-point stars along both walls
    function star(cx, cy, r, alpha) {
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var ang = (Math.PI / 4) * i;
        var rr = i % 2 === 0 ? r : r * 0.62;
        var px = cx + Math.cos(ang) * rr;
        var py = cy + Math.sin(ang) * rr * 0.55;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(181,101,29,' + alpha + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    var ux = TW / 2, uy = TH / 2;
    for (var su = 0.5; su < COLS; su += 0.62) {
      for (var sv = 0.30; sv < 0.9; sv += 0.22) {
        var sp = { x: p0.x + su * ux, y: p0.y + su * uy - WALL_H * sv };
        star(sp.x, sp.y, Math.min(13, TW * 0.22), 0.22);
      }
    }
    for (var su2 = 0.5; su2 < ROWS; su2 += 0.62) {
      for (var sv2 = 0.30; sv2 < 0.9; sv2 += 0.22) {
        var sp2 = { x: p0.x - su2 * ux, y: p0.y + su2 * uy - WALL_H * sv2 };
        star(sp2.x, sp2.y, Math.min(13, TW * 0.22), 0.16);
      }
    }
    poly([{ x: p0.x, y: p0.y - WALL_H }, { x: p1.x, y: p1.y - WALL_H }, { x: p1.x, y: p1.y - WALL_H - 7 }, { x: p0.x, y: p0.y - WALL_H - 7 }], '#2B2119');
    poly([{ x: p0.x, y: p0.y - WALL_H }, { x: p2.x, y: p2.y - WALL_H }, { x: p2.x, y: p2.y - WALL_H - 7 }, { x: p0.x, y: p0.y - WALL_H - 7 }], '#221A14');

    // wainscot (terracotta tiles) on both walls
    var wR = 0.34;
    var wa = iso(0, 0), wb = iso(COLS, 0);
    poly([{ x: wa.x, y: wa.y }, { x: wb.x, y: wb.y }, { x: wb.x, y: wb.y - WALL_H * wR }, { x: wa.x, y: wa.y - WALL_H * wR }], '#A65A21');
    var wc = iso(0, ROWS);
    poly([{ x: wa.x, y: wa.y }, { x: wc.x, y: wc.y }, { x: wc.x, y: wc.y - WALL_H * wR }, { x: wa.x, y: wa.y - WALL_H * wR }], '#8E4A1A');

    // tile grout lines on the right wainscot
    ctx.strokeStyle = 'rgba(60,30,10,.25)';
    for (var t = 0.5; t < COLS; t += 0.5) {
      var q = iso(t, 0);
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x, q.y - WALL_H * wR);
      ctx.stroke();
    }
    var q2 = iso(0, 0);
    ctx.beginPath();
    ctx.moveTo(q2.x, q2.y - WALL_H * wR);
    ctx.lineTo(wb.x, wb.y - WALL_H * wR);
    ctx.stroke();

    // mashrabiya screen on the left wall (lit from behind)
    var m0 = iso(0, 3.6), m1 = iso(0, 5.1);
    var mh = WALL_H * 0.60;
    var mb = WALL_H * wR;
    var mq = [{ x: m0.x, y: m0.y - mb }, { x: m1.x, y: m1.y - mb },
              { x: m1.x, y: m1.y - mb - mh }, { x: m0.x, y: m0.y - mb - mh }];
    var mg = ctx.createLinearGradient(0, mq[2].y, 0, mq[0].y);
    mg.addColorStop(0, '#FFD79A');
    mg.addColorStop(1, '#C98A3E');
    poly(mq, mg);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mq[0].x, mq[0].y);
    for (var mi = 1; mi < 4; mi++) ctx.lineTo(mq[mi].x, mq[mi].y);
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = 'rgba(58,42,28,.85)';
    ctx.lineWidth = 1.6;
    for (var gu = 0.04; gu < 1; gu += 0.11) {
      var qa = { x: mq[0].x + (mq[1].x - mq[0].x) * gu, y: mq[0].y + (mq[1].y - mq[0].y) * gu };
      ctx.beginPath(); ctx.moveTo(qa.x, qa.y); ctx.lineTo(qa.x, qa.y - mh); ctx.stroke();
    }
    for (var gv = 0.12; gv < 1; gv += 0.14) {
      ctx.beginPath(); ctx.moveTo(mq[0].x - 6, mq[0].y - mh * gv); ctx.lineTo(mq[1].x + 6, mq[1].y - mh * gv); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(58,42,28,.55)';
    for (var du = 0.09; du < 1; du += 0.11) {
      for (var dv = 0.18; dv < 1; dv += 0.14) {
        var dx = mq[0].x + (mq[1].x - mq[0].x) * du;
        var dy = mq[0].y + (mq[1].y - mq[0].y) * du - mh * dv;
        ctx.beginPath();
        ctx.moveTo(dx, dy - 2.4); ctx.lineTo(dx + 2.2, dy); ctx.lineTo(dx, dy + 2.4); ctx.lineTo(dx - 2.2, dy);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    poly(mq, null, '#3A2A1C', 2.5);

    // shelf with jars above the counter
    var sh0 = iso(0.2, 0), sh1 = iso(2.6, 0);
    var shy = WALL_H * 0.50;
    poly([{ x: sh0.x, y: sh0.y - shy }, { x: sh1.x, y: sh1.y - shy }, { x: sh1.x, y: sh1.y - shy - 3 }, { x: sh0.x, y: sh0.y - shy - 3 }], '#6B4320');
    for (var jr = 0; jr < 6; jr++) {
      var jx = sh0.x + (sh1.x - sh0.x) * (0.1 + jr * 0.16);
      var jy = sh0.y + (sh1.y - sh0.y) * (0.1 + jr * 0.16) - shy - 3;
      var jh = 7 + (jr % 3) * 3;
      var col = ['#1F5C63', '#A64B2A', '#C08A3E', '#6B7F3A'][jr % 4];
      roundRect(jx - 2.5, jy - jh, 5, jh, 1.5, col);
    }

    // calligraphy frame on the right wall
    var f0 = iso(0.5, 0), f1 = iso(2.3, 0);
    var fy = WALL_H * 0.60;
    poly([{ x: f0.x, y: f0.y - fy }, { x: f1.x, y: f1.y - fy },
          { x: f1.x, y: f1.y - fy - 26 }, { x: f0.x, y: f0.y - fy - 26 }], '#2B2119');
    poly([{ x: f0.x + 3, y: f0.y - fy - 3 }, { x: f1.x - 3, y: f1.y - fy - 3 },
          { x: f1.x - 3, y: f1.y - fy - 23 }, { x: f0.x + 3, y: f0.y - fy - 23 }], '#F4E9D8');
    // squiggle "calligraphy"
    ctx.strokeStyle = '#2B2119';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    var cxm = (f0.x + f1.x) / 2, cym = (f0.y + f1.y) / 2 - fy - 13;
    ctx.moveTo(cxm - 16, cym + 3);
    ctx.quadraticCurveTo(cxm - 6, cym - 7, cxm + 2, cym + 1);
    ctx.quadraticCurveTo(cxm + 8, cym + 6, cxm + 16, cym - 4);
    ctx.stroke();
  }

  /* ---------- lanterns ---------- */
  function drawLanterns(now) {
    var spots = DECOR >= 2 ? [[0.8, 0.0], [2.2, 0.0], [3.4, 0.0]] : [[1.1, 0.0], [3.0, 0.0]];
    for (var i = 0; i < spots.length; i++) {
      var p = iso(spots[i][0], spots[i][1]);
      var y = p.y - WALL_H * 0.78 + Math.sin(now / 1400 + i) * 1.5;
      var glow = ctx.createRadialGradient(p.x, y + 6, 2, p.x, y + 6, TW * 1.5);
      glow.addColorStop(0, 'rgba(255,196,90,.42)');
      glow.addColorStop(0.45, 'rgba(255,170,70,.16)');
      glow.addColorStop(1, 'rgba(255,170,70,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, y + 6, TW * 1.5, 0, 7);
      ctx.fill();

      ctx.strokeStyle = '#3A2A1C';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, y - 16); ctx.lineTo(p.x, y - 6); ctx.stroke();
      // brass body
      poly([{ x: p.x - 8, y: y - 8 }, { x: p.x + 8, y: y - 8 }, { x: p.x + 5, y: y + 11 }, { x: p.x - 5, y: y + 11 }], '#C08A3E');
      poly([{ x: p.x - 5, y: y }, { x: p.x + 5, y: y }, { x: p.x + 4, y: y + 9 }, { x: p.x - 4, y: y + 9 }], '#FFD98A');
      ctx.fillStyle = '#8C6224';
      ctx.fillRect(p.x - 7, y - 11, 14, 3);
      ctx.fillRect(p.x - 4, y + 11, 8, 3);
    }
  }

  /* ---------- counter + food ---------- */
  function steam(x, y, now, scale, alpha) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,245,225,' + (alpha || 0.18) + ')';
    ctx.lineWidth = 1.6;
    for (var i = 0; i < 3; i++) {
      var ph = now / 900 + i * 1.7;
      ctx.beginPath();
      for (var s = 0; s < 5; s++) {
        var yy = y - s * 6 * (scale || 1);
        var xx = x + Math.sin(ph + s * 0.8) * 3 * (scale || 1);
        if (s === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCounter(now) {
    var c = COUNTER;
    var cs = iso(c.x + c.w * 0.5, c.y + c.d * 0.5);
    ctx.beginPath();
    ctx.ellipse(cs.x, cs.y + 3, TW * 1.5, TH * 0.9, 0, 0, 7);
    ctx.fillStyle = 'rgba(43,33,25,.34)';
    ctx.fill();
    box(c.x, c.y, c.w, c.d, c.h, '#EFE0C6', '#4E2F16', '#3A2110');
    var ta = iso(c.x, c.y), tb = iso(c.x + c.w, c.y), te = iso(c.x + c.w, c.y + c.d), tf = iso(c.x, c.y + c.d);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ta.x, ta.y - c.h); ctx.lineTo(tb.x, tb.y - c.h); ctx.lineTo(te.x, te.y - c.h); ctx.lineTo(tf.x, tf.y - c.h);
    ctx.closePath(); ctx.clip();
    ctx.strokeStyle = 'rgba(150,110,70,.35)';
    ctx.lineWidth = 1;
    for (var vi = 0; vi < 5; vi++) {
      ctx.beginPath();
      ctx.moveTo(ta.x + vi * 26, ta.y - c.h - 4);
      ctx.quadraticCurveTo(ta.x + vi * 26 + 14, ta.y - c.h + 6, ta.x + vi * 26 + 30, ta.y - c.h + 2);
      ctx.stroke();
    }
    ctx.restore();
    // copper edge
    var a = iso(c.x, c.y), b = iso(c.x + c.w, c.y), e = iso(c.x + c.w, c.y + c.d);
    poly([{ x: a.x, y: a.y - c.h }, { x: b.x, y: b.y - c.h }, { x: e.x, y: e.y - c.h }], null, 'rgba(192,138,62,.85)', 2);

    // grill with glowing coals
    var g = iso(0.9, c.y + 0.5);
    ctx.beginPath();
    ctx.ellipse(g.x, g.y - c.h - 1, TW * 0.30, TH * 0.32, 0, 0, 7);
    ctx.fillStyle = '#2B2119';
    ctx.fill();
    var coals = ctx.createRadialGradient(g.x, g.y - c.h - 1, 1, g.x, g.y - c.h - 1, TW * 0.26);
    coals.addColorStop(0, 'rgba(255,150,40,.95)');
    coals.addColorStop(0.6, 'rgba(200,70,20,.55)');
    coals.addColorStop(1, 'rgba(120,40,10,0)');
    ctx.fillStyle = coals;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y - c.h - 1, TW * 0.26, TH * 0.27, 0, 0, 7);
    ctx.fill();
    // skewers
    ctx.strokeStyle = '#D9C7A8';
    ctx.lineWidth = 1.4;
    for (var s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.moveTo(g.x + s * 7 - 8, g.y - c.h - 6 + s * 2);
      ctx.lineTo(g.x + s * 7 + 8, g.y - c.h - 2 + s * 2);
      ctx.stroke();
    }
    steam(g.x, g.y - c.h - 8, now, 1, 0.22);

    // hummus bowl
    var hb = iso(2.1, c.y + 0.45);
    ctx.beginPath();
    ctx.ellipse(hb.x, hb.y - c.h - 2, TW * 0.13, TH * 0.14, 0, 0, 7);
    ctx.fillStyle = '#F4E9D8';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hb.x, hb.y - c.h - 2, TW * 0.07, TH * 0.075, 0, 0, 7);
    ctx.fillStyle = '#6B7F3A';
    ctx.fill();

    // kabsa platter
    var kb = iso(2.8, c.y + 0.5);
    ctx.beginPath();
    ctx.ellipse(kb.x, kb.y - c.h - 1, TW * 0.16, TH * 0.17, 0, 0, 7);
    ctx.fillStyle = '#E3A019';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(kb.x, kb.y - c.h - 3, TW * 0.08, TH * 0.09, 0, 0, 7);
    ctx.fillStyle = '#A64B2A';
    ctx.fill();

    // kunafa tray
    var kn = iso(3.5, c.y + 0.5);
    ctx.beginPath();
    ctx.ellipse(kn.x, kn.y - c.h - 1, TW * 0.13, TH * 0.14, 0, 0, 7);
    ctx.fillStyle = '#C08A3E';
    ctx.fill();

    // brass teapot
    var tp = iso(3.9, c.y + 0.55);
    ctx.beginPath();
    ctx.ellipse(tp.x, tp.y - c.h - 4, TW * 0.08, TH * 0.09, 0, 0, 7);
    ctx.fillStyle = '#C08A3E';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tp.x, tp.y - c.h - 8, 2.4, 0, 7);
    ctx.fillStyle = '#E3A019';
    ctx.fill();
    steam(tp.x, tp.y - c.h - 10, now, 0.6, 0.16);
  }

  function drawCashier() {
    var c = CASHIER;
    var cs = iso(c.x + c.w * 0.5, c.y + c.d * 0.5);
    ctx.beginPath();
    ctx.ellipse(cs.x, cs.y + 2, TW * 0.7, TH * 0.7, 0, 0, 7);
    ctx.fillStyle = 'rgba(43,33,25,.30)';
    ctx.fill();
    box(c.x, c.y, c.w, c.d, c.h, '#B98A56', '#5C3A1E', '#43290F');
    var p = iso(c.x + c.w * 0.45, c.y + c.d * 0.5);
    var rw = TW * 0.30, rh = TW * 0.26;
    roundRect(p.x - rw / 2, p.y - c.h - rh, rw, rh, 2.5, '#C08A3E');
    roundRect(p.x - rw / 2 + 2, p.y - c.h - rh + 2.5, rw - 4, rh * 0.42, 1.5, '#8FE3C8');
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fillRect(p.x - rw / 2 + 3.5, p.y - c.h - rh + 4, rw - 7, 1);
    ctx.fillStyle = 'rgba(58,42,28,.65)';
    for (var ky = 0; ky < 2; ky++) for (var kx = 0; kx < 3; kx++) {
      ctx.fillRect(p.x - rw / 2 + 3 + kx * 4, p.y - c.h - rh * 0.42 + ky * 3.4, 2, 2);
    }
    var pl = iso(c.x + c.w * 0.86, c.y + c.d * 0.55);
    for (var pi = 0; pi < 3; pi++) {
      ctx.beginPath();
      ctx.ellipse(pl.x, pl.y - c.h - 2 - pi * 2, TW * 0.13, TH * 0.12, 0, 0, 7);
      ctx.fillStyle = pi === 2 ? '#F4E9D8' : '#E8DCC4';
      ctx.fill();
      ctx.strokeStyle = 'rgba(107,127,58,.45)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }

  function drawTable(t, occupied) {
    var p = iso(t.x, t.y);
    var r = TW * 0.27;

    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, r * 1.12, r * 0.56, 0, 0, 7);
    ctx.fillStyle = 'rgba(43,33,25,.32)';
    ctx.fill();

    chair(p.x - r * 0.95, p.y - r * 0.15);
    chair(p.x + r * 0.95, p.y - r * 0.15);

    // table body
    ctx.beginPath();
    ctx.moveTo(p.x - r, p.y - r * 0.95);
    ctx.lineTo(p.x - r, p.y - 2);
    ctx.ellipse(p.x, p.y - 2, r, r * 0.5, 0, Math.PI, 0, true);
    ctx.lineTo(p.x + r, p.y - r * 0.95);
    ctx.closePath();
    ctx.fillStyle = '#6B4320';
    ctx.fill();

    // table top: dark wood with a cream cloth
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - r * 0.95, r, r * 0.5, 0, 0, 7);
    ctx.fillStyle = '#8B5A2B';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,33,25,.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - r * 0.99, r * 0.72, r * 0.36, 0, 0, 7);
    ctx.fillStyle = occupied ? '#FBF2E2' : '#EFE2C8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(166,75,42,.45)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    for (var pi = -1; pi <= 1; pi += 2) {
      ctx.beginPath();
      ctx.ellipse(p.x + pi * r * 0.34, p.y - r * 1.0 + pi * r * 0.02, r * 0.20, r * 0.10, 0, 0, 7);
      ctx.fillStyle = '#F4E9D8';
      ctx.fill();
      ctx.strokeStyle = 'rgba(107,127,58,.6)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    if (occupied) {
      ctx.beginPath();
      ctx.ellipse(p.x + r * 0.30, p.y - r * 1.14, r * 0.09, r * 0.12, 0, 0, 7);
      ctx.fillStyle = 'rgba(31,92,99,.75)';
      ctx.fill();
    }
    if (DECOR >= 2) {
      var cx = p.x, cy = p.y - r * 1.02;
      ctx.fillStyle = '#C08A3E';
      ctx.fillRect(cx - 1.2, cy - 6, 2.4, 5);
      var fl = 1.6 + Math.sin(performance.now() / 180 + t.x * 3) * 0.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 7.5, fl * 0.8, fl * 1.5, 0, 0, 7);
      ctx.fillStyle = 'rgba(255,200,90,.95)';
      ctx.fill();
      var gl = ctx.createRadialGradient(cx, cy - 7, 1, cx, cy - 7, 14);
      gl.addColorStop(0, 'rgba(255,190,80,.28)');
      gl.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(cx, cy - 7, 14, 0, 7);
      ctx.fill();
    }

    chair(p.x, p.y + r * 0.62);
  }

  function chair(x, y) {
    var w = TW * 0.15, h = TW * 0.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 1.5, w * 0.9, w * 0.42, 0, 0, 7);
    ctx.fillStyle = 'rgba(43,33,25,.25)';
    ctx.fill();
    roundRect(x - w / 2, y - h, w, h, 2.5, '#6B4320');
    roundRect(x - w / 2, y - h - 3, w, 4, 2, '#8B5A2B');
    roundRect(x - w / 2 + 1, y - h + 3, w - 2, 2.5, 1.2, '#6B7F3A');
  }

  function drawPlant() { var q = iso(PLANT.x, PLANT.y); drawPlantAt(q.x, q.y, 1); }

  function drawPlantAt(px, py, sc) {
    var p = { x: px, y: py };
    sc = sc || 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(sc, sc);
    ctx.translate(-p.x, -p.y);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 10, 5, 0, 0, 7);
    ctx.fillStyle = 'rgba(43,33,25,.28)';
    ctx.fill();
    poly([{ x: p.x - 7, y: p.y - 11 }, { x: p.x + 7, y: p.y - 11 }, { x: p.x + 5, y: p.y + 1 }, { x: p.x - 5, y: p.y + 1 }], '#A64B2A');
    ctx.fillStyle = '#6B7F3A';
    ctx.beginPath(); ctx.arc(p.x - 5, p.y - 19, 7, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + 5, p.y - 22, 8, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y - 29, 6, 0, 7); ctx.fill();
    // jasmine dots
    ctx.fillStyle = '#F4E9D8';
    for (var i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(p.x - 6 + i * 4, p.y - 24 + (i % 2) * 4, 1.5, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- characters ---------- */
  function drawPerson(sx, sy, o, t) {
    var bob = o.walking ? Math.abs(Math.sin(t / 130 + o.seed)) * 2 : Math.sin(t / 620 + o.seed) * 0.8;
    var h = TW * 0.74;
    var bodyH = h * 0.54, headR = h * 0.17;

    ctx.beginPath();
    ctx.ellipse(sx, sy, h * 0.27, h * 0.12, 0, 0, 7);
    ctx.fillStyle = 'rgba(43,33,25,.32)';
    ctx.fill();

    var gy = sy - bob;

    // legs
    ctx.fillStyle = '#3A2A1C';
    ctx.fillRect(sx - h * 0.13, gy - bodyH * 0.42, h * 0.1, bodyH * 0.42);
    ctx.fillRect(sx + h * 0.03, gy - bodyH * 0.42, h * 0.1, bodyH * 0.42);

    // robe / body
    ctx.beginPath();
    ctx.moveTo(sx - h * 0.2, gy - bodyH * 0.36);
    ctx.lineTo(sx - h * 0.15, gy - bodyH * 0.95);
    ctx.quadraticCurveTo(sx, gy - bodyH * 1.12, sx + h * 0.15, gy - bodyH * 0.95);
    ctx.lineTo(sx + h * 0.2, gy - bodyH * 0.36);
    ctx.closePath();
    ctx.fillStyle = o.color;
    ctx.fill();

    // arms
    ctx.strokeStyle = o.color;
    ctx.lineWidth = Math.max(2, h * 0.075);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - h * 0.19, gy - bodyH * 0.92);
    ctx.lineTo(sx - h * 0.26, gy - bodyH * 0.52);
    ctx.moveTo(sx + h * 0.19, gy - bodyH * 0.92);
    ctx.lineTo(sx + h * 0.26, gy - bodyH * 0.52);
    ctx.stroke();

    // collar
    ctx.fillStyle = 'rgba(43,33,25,.18)';
    ctx.fillRect(sx - h * 0.06, gy - bodyH * 0.92, h * 0.12, bodyH * 0.18);

    // head
    ctx.beginPath();
    ctx.arc(sx, gy - bodyH * 1.18, headR, 0, 7);
    ctx.fillStyle = o.skin;
    ctx.fill();

    // hair / cap
    ctx.beginPath();
    ctx.arc(sx, gy - bodyH * 1.2, headR, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fillStyle = o.hair;
    ctx.fill();

    return gy - bodyH * 1.45;
  }

  function drawChef(sx, sy, t) {
    var top = drawPerson(sx, sy, { color: '#F4E9D8', skin: SKIN[0], hair: HAIR[0], seed: 3 }, t);
    ctx.beginPath();
    ctx.arc(sx, top + 1, TW * 0.15, Math.PI, 0);
    ctx.fillStyle = '#FFFBF2';
    ctx.fill();
    ctx.fillStyle = 'rgba(43,33,25,.18)';
    ctx.fillRect(sx - TW * 0.15, top, TW * 0.3, 2);
    return top;
  }

  function drawBubble(sx, sy, text, hot, name) {
    ctx.font = 'bold 11px system-ui, sans-serif';
    var w = ctx.measureText(text).width + 15;
    var h = 18;
    var x = sx - w / 2, y = sy - h - 2;
    if (name) {
      ctx.font = '700 8px system-ui, sans-serif';
      var nw = ctx.measureText(name).width + 10;
      roundRect(sx - nw / 2, y - 11, nw, 11, 5.5, hot ? 'rgba(166,75,42,.92)' : 'rgba(43,33,25,.72)');
      ctx.fillStyle = '#FFE6BD';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, sx, y - 5.2);
      ctx.font = 'bold 11px system-ui, sans-serif';
    }
    roundRect(x, y, w, h, 9, hot ? 'rgba(227,160,25,.97)' : 'rgba(43,33,25,.9)');
    ctx.fillStyle = hot ? '#2B2119' : '#F4E9D8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, sx, y + h / 2 + 0.5);
    ctx.beginPath();
    ctx.moveTo(sx - 3, y + h);
    ctx.lineTo(sx + 3, y + h);
    ctx.lineTo(sx, y + h + 4);
    ctx.closePath();
    ctx.fillStyle = hot ? 'rgba(227,160,25,.97)' : 'rgba(43,33,25,.9)';
    ctx.fill();
  }

  /* ---------- particles ---------- */
  var parts = [];
  var MOTES = [];
  function initMotes() {
    MOTES = [];
    for (var i = 0; i < 26; i++) {
      MOTES.push({ x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 1.4,
        sp: 0.000006 + Math.random() * 0.000012, ph: Math.random() * 6.28 });
    }
  }
  function drawMotes(now) {
    if (!MOTES.length) initMotes();
    ctx.save();
    for (var i = 0; i < MOTES.length; i++) {
      var m = MOTES[i];
      var yy = (m.y - now * m.sp) % 1;
      if (yy < 0) yy += 1;
      var xx = m.x + Math.sin(now / 2600 + m.ph) * 0.012;
      ctx.globalAlpha = 0.10 + 0.22 * Math.abs(Math.sin(now / 1400 + m.ph));
      ctx.fillStyle = '#FFD98A';
      ctx.beginPath();
      ctx.arc(xx * W, yy * H, m.r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function burst(x, y, color) {
    for (var i = 0; i < 10; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 30 + Math.random() * 70;
      parts.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.6 + Math.random() * 0.35,
        age: 0,
        r: 1.6 + Math.random() * 2,
        c: color || '#E3A019'
      });
    }
  }
  function drawParts(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      p.vy += 220 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var a = 1 - p.age / p.life;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 7);
      ctx.fillStyle = p.c;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- frame ---------- */
  var positions = {};
  var lastT = 0;

  function render(now, data) {
    if (!ctx) return;
    if (canvas && canvas.parentNode) {
      var r = canvas.parentNode.getBoundingClientRect();
      if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) resize();
    }
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
    lastT = now;
    positions = {};

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2B2119');
    bg.addColorStop(0.55, '#241B14');
    bg.addColorStop(1, '#1A1310');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    drawWalls();
    drawFloor();
    drawLanterns(now);

    var items = [];
    items.push({ d: 0.2, f: function () { drawCounter(now); } });
    items.push({ d: 0.9, f: drawCashier });
    items.push({ d: PLANT.x + PLANT.y, f: drawPlant });

    if (data.kitchenLevel > 0) {
      var ck = iso(3.35, 1.55);
      items.push({ d: 3.35 + 1.55, f: function () { drawChef(ck.x, ck.y, now); } });
    }
    var waiterCount = Math.min(2, data.waiters || 0);
    var PATROL = [
      [{ x: 2.0, y: 1.5 }, { x: 2.4, y: 2.3 }, { x: 1.9, y: 2.6 }, { x: 2.6, y: 1.9 }],
      [{ x: 3.6, y: 1.5 }, { x: 4.1, y: 2.4 }, { x: 4.4, y: 3.4 }, { x: 3.4, y: 2.6 }]
    ];
    for (var wi = 0; wi < waiterCount; wi++) {
      (function (idx) {
        var path = PATROL[idx % PATROL.length];
        var speed = 0.00018 + idx * 0.00002;
        var ph = ((now * speed) + idx * 0.4) % 1;
        var seg = Math.floor(ph * path.length);
        var loc = (ph * path.length) - seg;
        var a = path[seg % path.length], b = path[(seg + 1) % path.length];
        var wx = a.x + (b.x - a.x) * loc, wy = a.y + (b.y - a.y) * loc;
        var wp = iso(wx, wy);
        items.push({
          d: wx + wy,
          f: function () {
            drawPerson(wp.x, wp.y, { color: '#1F5C63', skin: SKIN[1], hair: HAIR[1], seed: idx, walking: true }, now);
          }
        });
      })(wi);
    }

    if (DECOR >= 1) {
      var p2 = iso(0.7, 5.2);
      items.push({ d: 0.7 + 5.2, f: function () { drawPlantAt(p2.x, p2.y, 0.85); } });
    }
    if (DECOR >= 3) {
      var p3 = iso(5.4, 1.6);
      items.push({ d: 5.4 + 1.6, f: function () { drawPlantAt(p3.x, p3.y, 1.1); } });
    }

    for (var i = 0; i < TABLES.length; i++) {
      (function (t) {
        var occupied = data.tables && data.tables.indexOf(i) > -1;
        items.push({ d: t.x + t.y, f: function () { drawTable(t, occupied); } });
      })(TABLES[i]);
    }

    var bubbles = [];
    var cs = data.customers || [];
    for (var k = 0; k < cs.length; k++) {
      (function (c) {
        var p = iso(c.x, c.y);
        positions[c.id] = p;
        items.push({
          d: c.x + c.y + 0.05,
          f: function () {
            drawPerson(p.x, p.y, {
              color: c.color, skin: c.skin, hair: c.hair, seed: c.seed,
              walking: c.state === 'walk' || c.state === 'leave'
            }, now);
            if (c.state === 'wait') {
              if (c.hot) {
                ctx.beginPath();
                ctx.ellipse(p.x, p.y + 1, TW * 0.26, TW * 0.13, 0, 0, 7);
                ctx.strokeStyle = 'rgba(227,160,25,' + (0.35 + 0.3 * Math.sin(now / 220)) + ')';
                ctx.lineWidth = 2;
                ctx.stroke();
              }
              var tb = TABLES[c.table] ? iso(TABLES[c.table].x, TABLES[c.table].y) : p;
              bubbles.push({ x: tb.x, y: tb.y - TW * 0.62, text: '+' + c.label, hot: c.hot, name: c.tname });
            } else if (c.state === 'served') {
              var tb2 = TABLES[c.table] ? iso(TABLES[c.table].x, TABLES[c.table].y) : p;
              bubbles.push({ x: tb2.x, y: tb2.y - TW * 0.72, text: '+' + c.label, hot: true, name: c.tname });
            }
          }
        });
      })(cs[k]);
    }

    items.sort(function (a, b) { return a.d - b.d; });
    for (var m = 0; m < items.length; m++) items[m].f();

    for (var b = 0; b < bubbles.length; b++) {
      drawBubble(bubbles[b].x, bubbles[b].y, bubbles[b].text, bubbles[b].hot, bubbles[b].name);
    }

    drawParts(dt);
    drawMotes(now);

    var vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.3, W / 2, H * 0.55, H * 1.0);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(20,12,8,.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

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

  window.IsoScene = {
    init: init,
    resize: resize,
    render: render,
    hitTest: hitTest,
    screenOf: screenOf,
    burst: burst,
    setLevels: setLevels,
    decor: function () { return DECOR; },
    entrance: function () { return ENTRANCE; },
    tables: function () { return TABLES; },
    skinColors: SKIN,
    shirtColors: ROBE,
    hairColors: HAIR
  };
})();
