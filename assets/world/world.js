/* SHIRO の「動くHP」：スクロールで5場面を進み、層を奥行きごとに動かす。音は WebAudio で作る。 */
(function () {
  'use strict';
  var root = document.documentElement;
  var world = document.getElementById('world');
  if (!world) return;

  var base = 'assets/world/';
  var stage = world.querySelector('.world__stage');
  var scenes = Array.prototype.slice.call(world.querySelectorAll('.scene'));
  var flash = world.querySelector('.world__flash');
  var hint = world.querySelector('.world__hint');
  var skip = world.querySelector('.world__skip');
  var soundBtn = world.querySelector('.world__sound');
  var animated = root.classList.contains('world-on');
  // world.css の「動く版」と同じ条件。低い横向きの画面は静止版にする
  var roomy = window.matchMedia('(min-height: 521px), (orientation: portrait)');
  var current = 0;

  // ─── 飛ばして本文へ ───
  skip.addEventListener('click', function (e) {
    var body = document.getElementById('top');
    if (!body) return;
    e.preventDefault();
    var head = document.querySelector('header');
    var y = body.getBoundingClientRect().top + window.pageYOffset - (head ? head.offsetHeight : 0);
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, y);
    root.style.scrollBehavior = '';
    body.setAttribute('tabindex', '-1');
    body.focus({ preventScroll: true });
  });

  setupSound();
  if (!animated) return;

  try { setupMotion(); }
  catch (err) { root.classList.remove('world-on'); throw err; }

  // ─── 動き ───
  function setupMotion() {
    var ART_W = 1672, ART_H = 941;
    var N = scenes.length;
    var XF = 0.14; // 場面の切り替わりの幅
    var W = 0, H = 0, U = 0, portrait = false, seg = 1, headH = 96;

    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    function mix(a, b, t) { return a + (b - a) * t; }
    var sin = Math.sin;

    /* 層の置き方
       L（横長の画面）: 絵コンテの座標 1672×941。x,y=中心、b=下端、w か h で大きさ。
       P（縦長の画面）: x=中央からのずれ（U の倍数）、y=中心（高さの割合）、b=下端（高さの割合）、w=幅（U の倍数）。
       z: 奥行き。大きいほど手前で、寄ると大きく外へ流れる。 */
    function img(src, L, P, z, o) { var s = { type: 'img', src: src, L: L, P: P, z: z }; for (var k in o) s[k] = o[k]; return s; }
    function bg(src, z, o) { var s = { type: 'bg', src: src, z: z, fit: 0.5, pos: 0.5 }; for (var k in o) s[k] = o[k]; return s; }
    function bob(amp, speed, phase, rot) { return function (p, t) { return { dy: sin(t * speed + phase) * amp, r: (rot || 0) * sin(t * speed * 0.7 + phase) }; }; }
    function glow(L, P, z, speed, phase, lo, hi) {
      return { type: 'glow', L: L, P: P, z: z, move: function (p, t) { return { o: mix(lo, hi, 0.5 + 0.5 * sin(t * speed + phase) * sin(t * speed * 2.3 + phase * 3)) }; } };
    }

    // 場面2：ばらばらの書類が、奥の光へ一列にそろう
    var docs = [];
    var scatterL = [[250, 420], [1430, 330], [180, 700], [1330, 760], [420, 300], [1210, 250], [330, 860], [1520, 560], [680, 330], [1180, 860]];
    var scatterP = [[-0.40, 0.36], [0.40, 0.33], [-0.46, 0.62], [0.38, 0.84], [-0.24, 0.31], [0.22, 0.29], [-0.34, 0.90], [0.46, 0.56], [-0.05, 0.33], [0.14, 0.92]];
    var names = ['i-env1', 'i-paper1', 'i-paper2', 'i-env2', 'i-paper4', 'i-env1', 'i-paper1', 'i-env2', 'i-paper2', 'i-paper4'];
    scatterL.forEach(function (from, i) {
      var k = i / (scatterL.length - 1);
      docs.push(img(names[i], { x: from[0], y: from[1], w: 120 }, { x: scatterP[i][0], y: scatterP[i][1], w: 0.19 }, 0.10, {
        line: { L: [mix(1330, 1062, k), mix(545, 372, k), mix(78, 20, k)], P: [mix(0.47, 0.17, k), mix(0.47, 0.385, k), mix(0.13, 0.035, k)] },
        move: function (p, t) {
          return { dx: sin(t * 0.7 + i) * 8 * (1 - p), dy: sin(t * 0.9 + i * 2) * 9 * (1 - p), r: (i % 2 ? 1 : -1) * 22 * (1 - smooth(0.2, 0.75, p)) + sin(t * 0.6 + i) * 5 * (1 - p), m: smooth(0.16, 0.74, p) };
        }
      }));
    });

    var SCENES = [
      { // 1 朝の机
        focus: { L: [0.5, 0.56], P: [0.5, 0.60] },
        layers: [
          bg('s1-bg', 0.07, { fit: 1, pos: 0.5 }),
          img('i-bell', { x: 424, y: 424, w: 92 }, { x: -0.36, y: 0.40, w: 0.16 }, 0.16, { move: bob(9, 1.6, 0, 7) }),
          img('i-mail', { x: 1188, y: 470, w: 82 }, { x: 0.34, y: 0.37, w: 0.14 }, 0.16, { move: bob(8, 1.8, 2, 6) }),
          img('i-mail', { x: 1186, y: 632, w: 94 }, { x: 0.40, y: 0.54, w: 0.15 }, 0.22, { move: bob(10, 1.4, 4, 6) }),
          img('i-env2', { x: 1358, y: 385, w: 92 }, { x: 0.15, y: 0.33, w: 0.15 }, 0.14, { move: bob(12, 0.9, 1, 10) }),
          img('i-paper1', { x: 345, y: 527, w: 132 }, { x: -0.40, y: 0.52, w: 0.23 }, 0.30, { move: bob(14, 0.8, 3, 9) }),
          img('i-env1', { x: 295, y: 640, w: 112 }, { x: -0.20, y: 0.33, w: 0.15 }, 0.36, { move: bob(10, 1.1, 5, 12) }),
          img('i-paper2', { x: 1345, y: 580, w: 190 }, { x: 0.42, y: 0.65, w: 0.27 }, 0.38, { move: bob(15, 0.75, 2, 8) }),
          img('i-note-y', { x: 522, y: 485, w: 46 }, { x: -0.22, y: 0.45, w: 0.08 }, 0.20, { move: bob(11, 1.3, 1, 16) }),
          img('i-note-g', { x: 1113, y: 550, w: 56 }, { x: 0.27, y: 0.46, w: 0.09 }, 0.26, { move: bob(9, 1.2, 4, 16) }),
          // 係は机の層より後ろ。書類の陰からせり上がる
          img('k-fumimaru', { x: 478, y: 668, h: 168 }, { x: -0.34, b: 0.80, w: 0.27 }, 0.16, {
            move: function (p, t) { var up = Math.max(smooth(0.02, 0.4, p), 0.5 + 0.5 * sin(t * 0.8 - 1.2)); return { dy: (1 - up) * 70 * (portrait ? U / 390 : W / ART_W) + sin(t * 1.7) * 4, r: sin(t * 1.1) * 4 }; }
          }),
          img('s1-desk', { x: 836, b: 941, w: 1672 }, { x: 0, b: 1.0, w: 2.15 }, 0.16, { span: true, art: [0, 296, 1672, 941], blink: { src: 's1-blink', box: [735, 500, 945, 610] } }),
          img('i-paper3', { x: 70, y: 872, w: 430 }, { x: -0.50, y: 0.95, w: 0.55 }, 0.90, { blur: true, move: bob(10, 0.7, 0, 5) }),
          img('i-paper4', { x: 1600, y: 850, w: 420 }, { x: 0.52, y: 0.90, w: 0.52 }, 0.90, { blur: true, move: bob(12, 0.6, 3, 6) })
        ]
      },
      { // 2 雲の中を奥へ
        focus: { L: [0.627, 0.385], P: [0.66, 0.40] },
        layers: [bg('s2-bg', 0.34, { pos: 0.627 })].concat(docs, [
          img('k-fumimaru-carry', { x: 580, y: 452, h: 190 }, { x: -0.33, y: 0.44, w: 0.25 }, 0.10, { move: bob(13, 1.3, 0, 4) }),
          img('k-carry', { x: 1096, y: 606, h: 205 }, { x: 0.35, y: 0.70, w: 0.27 }, 0.16, { move: bob(12, 1.2, 2.2, 4) }),
          img('s2-man', { x: 802, y: 604, h: 590 }, { x: -0.02, y: 0.61, w: 0.76 }, 0.13, { move: bob(14, 1.05, 1, 2.4) }),
          img('k-carry', { x: 588, y: 765, h: 205 }, { x: -0.32, y: 0.80, w: 0.28 }, 0.24, { move: bob(15, 1.1, 4, 5) }),
          img('cloud1', { x: 110, y: 850, w: 620 }, { x: -0.62, y: 0.94, w: 1.0 }, 1.30, { move: bob(8, 0.5, 0) }),
          img('cloud2', { x: 1590, y: 870, w: 640 }, { x: 0.66, y: 0.97, w: 1.0 }, 1.45, { move: bob(8, 0.55, 2) }),
          img('cloud3', { x: 40, y: 520, w: 380 }, { x: -0.72, y: 0.50, w: 0.62 }, 1.00, { move: bob(10, 0.45, 4) }),
          img('cloud4', { x: 1650, y: 470, w: 360 }, { x: 0.74, y: 0.47, w: 0.60 }, 0.95, { move: bob(10, 0.5, 1) })
        ])
      },
      { // 3 空に浮かぶ白い城
        focus: { L: [0.5, 0.455], P: [0.5, 0.50] },
        layers: [
          bg('s3-bg', 0.08),
          img('cloud3', { x: 300, y: 330, w: 300 }, { x: -0.46, y: 0.30, w: 0.42 }, 0.06, { alpha: 0.75, move: function (p, t) { return { dx: (p * 90 + sin(t * 0.18) * 30) }; } }),
          img('cloud4', { x: 1400, y: 270, w: 260 }, { x: 0.50, y: 0.33, w: 0.38 }, 0.06, { alpha: 0.7, move: function (p, t) { return { dx: -(p * 80 + sin(t * 0.16 + 2) * 26) }; } }),
          img('s3-castle', { x: 838, y: 462, w: 672 }, { x: 0, y: 0.485, w: 1.12 }, 0.55, {
            move: function (p, t) { return { dy: sin(t * 0.8) * 7 }; },
            gate: { at: [0.50, 0.53], size: 0.34 }
          }),
          img('k-wave', { x: 646, y: 540, h: 116 }, { x: -0.27, y: 0.595, w: 0.18 }, 0.62, { move: bob(9, 1.5, 0, 7) }),
          img('k-wave', { x: 1024, y: 540, h: 116 }, { x: 0.27, y: 0.595, w: 0.18 }, 0.62, { flip: true, move: bob(9, 1.4, 2.6, 7) }),
          img('k-fumimaru', { x: 780, y: 522, h: 104 }, { x: -0.07, y: 0.580, w: 0.16 }, 0.66, { move: bob(8, 1.6, 4.4, 6) }),
          img('man-guide', { x: 884, y: 768, h: 384 }, { x: 0.08, y: 0.795, w: 0.50 }, 0.20, { move: bob(8, 1.0, 0.5, 1.2) }),
          img('cloud1', { x: 870, y: 950, w: 500 }, { x: 0.08, y: 0.963, w: 0.95 }, 0.26, { move: bob(8, 1.0, 0.5) }),
          img('cloud2', { x: 130, y: 870, w: 640 }, { x: -0.62, y: 0.93, w: 0.95 }, 0.70, { move: function (p, t) { return { dx: sin(t * 0.22) * 18 }; } }),
          img('cloud4', { x: 1550, y: 850, w: 620 }, { x: 0.66, y: 0.89, w: 0.90 }, 0.70, { move: function (p, t) { return { dx: sin(t * 0.2 + 2) * 18 }; } })
        ]
      },
      { // 4 城の大広間（机の係・影・床は背景の1枚にまとめて、一緒に動かす）
        focus: { L: [0.5, 0.40], P: [0.5, 0.45] },
        layers: [
          bg('s4-bg', 0.20, { tall: 's4-bg-tall' })
        ].concat(
          [{ type: 'scrim' }],
          [[178, 258, 130], [380, 290, 80], [550, 322, 62], [1120, 322, 62], [1286, 298, 80], [1505, 256, 130]].map(function (l, i) {
            return glow({ x: l[0], y: l[1], w: l[2] }, null, 0.20, 3.1, i * 1.9, 0.25, 0.85);
          }),
          [[-0.43, 0.405, 0.24], [0.43, 0.405, 0.24], [-0.29, 0.455, 0.14], [0.29, 0.455, 0.14]].map(function (l, i) {
            return glow(null, { x: l[0], y: l[1], w: l[2] }, 0.20, 3.1, i * 2.3, 0.2, 0.75);
          }),
          [
            img('k-carry', { x: 668, y: 292, h: 88 }, { x: -0.27, y: 0.410, w: 0.15 }, 0.34, { move: function (p, t) { return { dx: sin(t * 0.5) * 46, dy: sin(t * 1.7) * 8, r: sin(t * 0.5) * 6 }; } }),
            img('k-fly', { x: 850, y: 276, h: 92 }, { x: 0.04, y: 0.385, w: 0.17 }, 0.38, { move: function (p, t) { return { dx: sin(t * 0.42 + 2) * 70, dy: sin(t * 1.5 + 1) * 10, r: sin(t * 0.42 + 2) * 8 }; } }),
            img('k-fly', { x: 1046, y: 294, h: 84 }, { x: 0.29, y: 0.430, w: 0.15 }, 0.34, { flip: true, move: function (p, t) { return { dx: sin(t * 0.48 + 4) * 52, dy: sin(t * 1.6 + 3) * 9, r: -sin(t * 0.48 + 4) * 6 }; } }),
            img('i-plane1', { x: 1330, y: 390, w: 68 }, { x: 0.36, y: 0.455, w: 0.12 }, 0.45, { move: plane(0.00, 9) }),
            img('i-plane2', { x: 1450, y: 350, w: 62 }, { x: 0.20, y: 0.505, w: 0.11 }, 0.50, { move: plane(0.37, 11) }),
            img('i-plane1', { x: 1600, y: 380, w: 80 }, { x: 0.46, y: 0.480, w: 0.13 }, 0.55, { move: plane(0.68, 10) }),
            img('man-guide', { x: 818, y: 838, h: 590 }, { x: 0.0, y: 0.875, w: 0.58 }, 0.20, { move: bob(5, 1.0, 0, 0.8) })
          ]
        )
      },
      { // 5 天守の白い朝（ゆっくり引く）
        focus: { L: [0.5, 0.52], P: [0.5, 0.58] },
        pull: true,
        layers: [
          bg('s5-bg', 0.16, { fit: 1 }),
          img('cloud1', { x: 360, y: 690, w: 520 }, { x: -0.40, y: 0.66, w: 0.85 }, 0.10, { alpha: 0.7, drift: 14 }),
          img('cloud3', { x: 1240, y: 640, w: 460 }, { x: 0.42, y: 0.56, w: 0.75 }, 0.08, { alpha: 0.6, drift: 9 }),
          img('k-wave', { x: 646, y: 474, h: 160 }, { x: -0.30, y: 0.485, w: 0.24 }, 0.20, { move: bob(11, 1.2, 0, 5) }),
          img('k-fumimaru-tea', { x: 586, y: 664, h: 180 }, { x: -0.34, y: 0.650, w: 0.27 }, 0.22, { move: bob(9, 1.0, 2, 3) }),
          img('k-doze', { x: 978, y: 682, h: 186 }, { x: 0.33, y: 0.640, w: 0.27 }, 0.22, { move: function (p, t) { var n = sin(t * 0.55); return { dy: sin(t * 0.9) * 5 + Math.max(0, n) * 9, r: Math.max(0, n) * 9 }; } }),
          img('s5-man', { x: 836, b: 941, w: 1672 }, { x: 0.01, b: 1.0, w: 2.15 }, 0.24, { span: true, art: [0, 410, 1672, 941], steam: [735, 655] })
        ]
      }
    ];

    function plane(phase, period) {
      return function (p, t) {
        var k = (t / period + phase) % 1;
        var span = portrait ? U * 1.3 : W * 0.5;
        return { dx: span * (0.35 - k), dy: -sin(k * Math.PI) * H * 0.05 + k * H * 0.03, o: smooth(0, 0.15, k) * (1 - smooth(0.8, 1, k)) };
      };
    }

    // ─── DOM を作る ───
    var nodes = SCENES.map(function (def, i) {
      var holder = scenes[i].querySelector('.scene__layers');
      def.el = scenes[i];
      def.text = scenes[i].querySelector('.scene__text');
      def.loaded = false;
      def.layers.forEach(function (s) {
        var d = document.createElement('div');
        d.className = 'wl' + (s.type === 'bg' ? ' wl--bg' : '') + (s.type === 'glow' ? ' wl--glow' : '') + (s.type === 'scrim' ? ' wl--scrim' : '') + (s.blur ? ' wl--blur' : '');
        if (s.type === 'img' || s.type === 'bg') {
          var im = document.createElement('img');
          im.alt = '';
          im.decoding = 'async';
          d.appendChild(im);
          s.img = im;
          // 左右いっぱいの絵（机・手すり）は、横長の画面で足りない幅を、端を鏡写しにした写しで埋める
          if (s.span) {
            s.mirrors = ['l', 'r'].map(function (side) {
              var c = document.createElement('img');
              c.alt = ''; c.decoding = 'async'; c.className = 'wl__mirror wl__mirror--' + side;
              d.appendChild(c);
              return c;
            });
          }
          im.addEventListener('load', function () { if (s.type === 'img') { s.ratio = im.naturalWidth / im.naturalHeight; layoutLayer(s, def); } });
        }
        s.el = d;
        holder.appendChild(d);
        if (s.blink) {
          var b = document.createElement('img');
          b.alt = ''; b.className = 'wl__part'; b.style.opacity = '0';
          var a = s.art, bx = s.blink.box;
          b.style.left = (bx[0] - a[0]) / (a[2] - a[0]) * 100 + '%';
          b.style.top = (bx[1] - a[1]) / (a[3] - a[1]) * 100 + '%';
          b.style.width = (bx[2] - bx[0]) / (a[2] - a[0]) * 100 + '%';
          d.appendChild(b); s.blinkEl = b;
        }
        if (s.gate) {
          var g = document.createElement('div');
          g.className = 'wl__part wl--glow';
          g.style.left = (s.gate.at[0] - s.gate.size / 2) * 100 + '%';
          g.style.top = s.gate.at[1] * 100 + '%';
          g.style.width = s.gate.size * 100 + '%';
          g.style.aspectRatio = '1';
          g.style.transform = 'translateY(-50%)';
          d.appendChild(g); s.gateEl = g;
        }
        if (s.steam) {
          var ns = 'http://www.w3.org/2000/svg';
          var svg = document.createElementNS(ns, 'svg');
          svg.setAttribute('viewBox', '0 0 60 100');
          svg.setAttribute('class', 'wl__steam');
          ['M14 98C2 76 30 66 16 44S24 16 16 2', 'M32 98C46 78 20 62 34 42S28 18 36 4', 'M48 96C38 80 60 66 46 48S56 24 48 10'].forEach(function (dPath) {
            var pa = document.createElementNS(ns, 'path'); pa.setAttribute('d', dPath); pa.setAttribute('pathLength', '100'); svg.appendChild(pa);
          });
          var ar = s.art;
          svg.style.left = (s.steam[0] - 34 - ar[0]) / (ar[2] - ar[0]) * 100 + '%';
          svg.style.top = (s.steam[1] - 112 - ar[1]) / (ar[3] - ar[1]) * 100 + '%';
          svg.style.width = 68 / (ar[2] - ar[0]) * 100 + '%';
          svg.style.height = 110 / (ar[3] - ar[1]) * 100 + '%';
          d.appendChild(svg);
        }
      });
      return def;
    });

    function load(def) {
      if (def.loaded) return;
      def.loaded = true;
      def.layers.forEach(function (s) {
        if (!s.img) return;
        var name = portrait && s.tall ? s.tall : s.src;
        var src = base + name + '.webp';
        if (s.img.getAttribute('src') !== src) s.img.src = src;
        if (s.mirrors) s.mirrors.forEach(function (c) { if (c.getAttribute('src') !== src) c.src = src; });
        if (s.blinkEl) s.blinkEl.src = base + s.blink.src + '.webp';
      });
    }

    // ─── 大きさと位置の計算 ───
    // 人物・係・城などの層の大きさ。16:9 より横長の画面（ツールバーで低くなった Mac など）では、
    // 絵コンテ全体が高さに収まるように縮め、左右の余りは背景（画面を覆う）と鏡写しで埋める。
    // ただし左右の余りが絵の幅の3割を超えるほど横長なら、それ以上は縮めない。
    var SPAN_MAX = 1.6;
    function fitArt(fitY) {
      var cover = Math.max(W / ART_W, H / ART_H);
      var s = W / H > ART_W / ART_H ? Math.min(cover, Math.max(H / ART_H, W / (ART_W * SPAN_MAX))) : cover;
      return { s: s, x: (W - ART_W * s) / 2, y: (H - ART_H * s) * fitY };
    }

    function place(spec, ratio, sceneFit) {
      var w, h, cx, cy;
      if (!portrait) {
        var f = fitArt(sceneFit);
        if (spec.w != null) { w = spec.w * f.s; h = w / ratio; } else { h = spec.h * f.s; w = h * ratio; }
        cx = f.x + spec.x * f.s;
        cy = spec.b != null ? f.y + spec.b * f.s - h / 2 : f.y + spec.y * f.s;
      } else {
        w = spec.w * U; h = w / ratio;
        cx = W / 2 + spec.x * U;
        cy = spec.b != null ? spec.b * H - h / 2 : spec.y * H;
      }
      return { w: w, h: h, cx: cx, cy: cy };
    }

    function layoutLayer(s, def) {
      var fitY = def.fitY;
      if (s.type === 'scrim') { s.box = null; return; }
      if (s.type === 'bg') {
        var tall = portrait && s.tall;
        var iw = tall ? 941 : ART_W, ih = tall ? 1672 : ART_H;
        var k = Math.max(W / iw, H / ih);
        var w = iw * k, h = ih * k;
        var px = portrait && !tall ? s.pos : 0.5;
        s.box = { w: w, h: h, cx: (W - w) * px + w / 2, cy: (H - h) * (tall ? 0.6 : s.fit) + h / 2 };
      } else {
        var spec = portrait ? s.P : s.L;
        if (!spec) { s.box = null; s.el.style.display = 'none'; return; }
        var ratio = s.type === 'glow' ? 1 : s.ratio;
        if (!ratio) { s.box = null; s.el.style.display = 'none'; return; }
        s.box = place(spec, ratio, fitY);
        if (s.line) {
          var t = s.line[portrait ? 'P' : 'L'];
          s.to = place({ x: t[0], y: t[1], w: t[2] }, ratio, fitY);
        }
      }
      s.el.style.display = '';
      s.el.style.width = s.box.w + 'px';
      s.el.style.height = s.box.h + 'px';
    }

    function layout() {
      if (!roomy.matches) return;
      var head = document.querySelector('header');
      headH = head ? head.offsetHeight : 0;
      world.style.setProperty('--world-head', headH + 'px');
      W = stage.clientWidth;
      H = stage.clientHeight;
      var was = portrait;
      portrait = W / H < 1;
      U = Math.min(W, H * 0.56);
      seg = Math.max(1, (world.offsetHeight - H) / N);
      nodes.forEach(function (def) {
        def.fitY = def.layers[0].fit == null ? 0.5 : def.layers[0].fit;
        def.layers.forEach(function (s) { layoutLayer(s, def); });
        if (was !== portrait && def.loaded) { def.loaded = false; load(def); }
      });
    }

    // ─── 1コマ描く ───
    var FLASH = [null,
      'radial-gradient(circle at 50% 50%, #fffdf6, #fdf6e8 70%)',
      'radial-gradient(circle at 62% 40%, #ffffff, #fff1c6 45%, #fdf6e8 80%)',
      'radial-gradient(circle at 50% 46%, #fffbe8, #ffd98a 40%, #7a5a3a 100%)',
      'radial-gradient(circle at 50% 40%, #ffffff, #fdf6e8 75%)'
    ];
    var flashNo = 0;

    function scrollT() {
      var r = world.getBoundingClientRect();
      return clamp((headH - r.top) / seg, 0, N - 0.0001);
    }

    function draw(time) {
      var t = scrollT();
      current = Math.floor(t);
      load(nodes[current]);
      if (current + 1 < N && (t > 0.02 || document.readyState === 'complete')) load(nodes[current + 1]);

      var near = Math.round(t);
      var f = near > 0 && near < N ? Math.max(0, 1 - Math.abs(t - near) / XF) : 0;
      if (f > 0 && flashNo !== near) { flash.style.background = FLASH[near]; flashNo = near; }
      flash.style.opacity = (f * f * (near === 1 ? 0.8 : 0.96)).toFixed(3);
      hint.style.opacity = (1 - smooth(0.02, 0.18, t)).toFixed(2);

      nodes.forEach(function (def, i) {
        var o = i === 0 ? 1 : smooth(i - XF * 0.6, i + XF * 0.6, t);
        var covered = i + 1 < N && t > i + 1 + XF * 0.6;
        var vis = o > 0 && !covered;
        def.el.style.opacity = vis ? o : 0;
        def.el.style.visibility = vis ? 'visible' : 'hidden';
        if (!vis) return;

        var u = t - i;
        var p = clamp(i === 0 ? u / 1.1 : (u + XF) / (1 + XF * 2), 0, 1);
        if (i === N - 1) p = clamp((u + XF) / (1 + XF - 0.05), 0, 1);
        var cam = def.pull ? 1 - p : p;
        var fc = def.focus[portrait ? 'P' : 'L'];
        var fx = fc[0] * W, fy = fc[1] * H;

        var textIn = i === 0 ? 1 : smooth(0.0, XF + 0.04, u);
        var textOut = i === N - 1 ? 1 : 1 - smooth(0.80, 0.95, u);
        def.text.style.opacity = (textIn * textOut).toFixed(3);
        def.text.style.transform = 'translateY(' + ((1 - textIn) * 16).toFixed(1) + 'px)';
        def.text.style.visibility = textIn * textOut > 0.01 ? 'visible' : 'hidden';

        def.layers.forEach(function (s) {
          if (!s.box) return;
          var m = s.move ? s.move(p, time) : {};
          var cx = s.box.cx, cy = s.box.cy, w = 1;
          if (s.to) {
            var k = m.m || 0;
            cx = mix(cx, s.to.cx, k); cy = mix(cy, s.to.cy, k); w = mix(1, s.to.w / s.box.w, k);
          }
          var z = 1 + s.z * cam;
          var scale = z * w;
          if (s.type === 'bg') scale = z * 1.001;
          var dx = m.dx || 0, dy = m.dy || 0;
          if (s.drift) dx += ((time * s.drift) % (W * 0.5)) - W * 0.25 + p * 30;
          var x = fx + (cx - fx) * z + dx - s.box.w / 2;
          var y = fy + (cy - fy) * z + dy - s.box.h / 2;
          s.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) rotate(' + (m.r || 0).toFixed(2) + 'deg) scale(' + (s.flip ? -scale : scale).toFixed(4) + ',' + scale.toFixed(4) + ')';
          var alpha = (s.alpha == null ? 1 : s.alpha) * (m.o == null ? 1 : m.o);
          if (s.drift) { var edge = ((time * s.drift) % (W * 0.5)) / (W * 0.5); alpha *= smooth(0, 0.2, edge) * (1 - smooth(0.8, 1, edge)); }
          if (s.alpha != null || m.o != null || s.drift) s.el.style.opacity = alpha.toFixed(3);
          if (s.blinkEl) { var bt = time % 4.3; s.blinkEl.style.opacity = (bt < 0.14 || (bt > 0.3 && bt < 0.4 && (time % 12.9) < 4.3)) ? '1' : '0'; }
          if (s.gateEl) s.gateEl.style.opacity = clamp(0.3 + p * 0.7 + sin(time * 2) * 0.08, 0, 1).toFixed(3);
        });
      });
    }

    // ─── 回す ───
    var running = false, seen = true, t0 = null;
    function frame(now) {
      if (!seen || document.hidden || !roomy.matches) { running = false; return; }
      if (t0 === null) t0 = now;
      draw((now - t0) / 1000);
      requestAnimationFrame(frame);
    }
    function start() { if (!running && seen && !document.hidden && roomy.matches) { running = true; requestAnimationFrame(frame); } }

    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; start(); }).observe(world);
    document.addEventListener('visibilitychange', start);
    var timer;
    window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(function () { layout(); start(); }, 80); });
    function turn() {
      if (roomy.matches) { layout(); load(nodes[0]); draw(0); start(); return; }
      // 静止版へ戻すときは、付けた指定を外す
      nodes.forEach(function (def) { def.el.removeAttribute('style'); def.text.removeAttribute('style'); });
    }
    if (roomy.addEventListener) roomy.addEventListener('change', turn); else roomy.addListener(turn);
    window.addEventListener('load', function () { if (roomy.matches) load(nodes[1]); });
    turn();
  }

  // ─── 音（最初は無音。ボタンを押したときだけ作る） ───
  function setupSound() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    soundBtn.hidden = false;
    var ctx = null, master = null, echo = null, on = false, timer = null, pads = [], chordNo = -1, nextBell = 0, step = 0;
    // 場面ごとの和音（低めの持続音）と、鈴の音に使う高さ
    var CHORDS = [
      [220.00, 261.63, 329.63], // 朝の机
      [174.61, 261.63, 349.23], // 雲の中
      [196.00, 261.63, 392.00], // 白い城
      [146.83, 220.00, 349.23], // 大広間
      [261.63, 329.63, 493.88]  // 白い朝
    ];
    var BELLS = [
      [440, 523.25, 659.25], [523.25, 698.46, 880], [523.25, 783.99, 1046.5],
      [587.33, 698.46, 880, 1174.66], [659.25, 783.99, 987.77]
    ];

    function build() {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      var comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      echo = ctx.createDelay(1); echo.delayTime.value = 0.38;
      var fb = ctx.createGain(); fb.gain.value = 0.34;
      echo.connect(fb); fb.connect(echo); echo.connect(master);
      var filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
      filter.connect(master);
      for (var i = 0; i < 3; i++) {
        var g = ctx.createGain(); g.gain.value = 0.11; g.connect(filter);
        var a = ctx.createOscillator(), b = ctx.createOscillator();
        a.type = 'triangle'; b.type = 'sine';
        b.detune.value = 7;
        a.connect(g); b.connect(g); a.start(); b.start();
        pads.push([a, b]);
      }
    }
    function bell(freq, when, vol) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(vol, when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 1.6);
      o.connect(g); g.connect(master); g.connect(echo);
      o.start(when); o.stop(when + 1.7);
    }
    function sceneNow() {
      if (animated && roomy.matches) return current;
      var mid = window.innerHeight / 2, n = 0;
      scenes.forEach(function (s, i) { if (s.getBoundingClientRect().top < mid) n = i; });
      return n;
    }
    function tick() {
      var i = sceneNow();
      if (i !== chordNo) {
        chordNo = i;
        CHORDS[i].forEach(function (f, k) {
          pads[k].forEach(function (osc) { osc.frequency.setTargetAtTime(f, ctx.currentTime, 0.5); });
        });
        bell(BELLS[i][0], ctx.currentTime + 0.05, 0.14);
      }
      if (ctx.currentTime >= nextBell) {
        var set = BELLS[i];
        bell(set[(step * 2 + (step % 3)) % set.length], ctx.currentTime + 0.03, 0.07);
        step++;
        nextBell = ctx.currentTime + (i === 3 ? 0.42 : i === 4 ? 1.9 : 1.15);
      }
    }
    function apply() {
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      soundBtn.textContent = on ? '音を止める' : '音を出す';
      clearInterval(timer);
      if (!ctx) return;
      var now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      if (on && !document.hidden && inWorld()) {
        ctx.resume();
        master.gain.setTargetAtTime(0.5, now, 0.4);
        nextBell = now + 0.6;
        timer = setInterval(watch, 120);
      } else {
        master.gain.setTargetAtTime(0, now, 0.08);
        timer = setInterval(watch, 500);
        if (!on) clearInterval(timer);
      }
    }
    var wasIn = true;
    function inWorld() { return world.getBoundingClientRect().bottom > window.innerHeight * 0.35; }
    // 本文まで進んだら音を引く。戻ったらまた鳴る
    function watch() {
      var now = inWorld();
      if (now !== wasIn) { wasIn = now; apply(); return; }
      if (now && on) tick();
    }
    soundBtn.addEventListener('click', function () {
      on = !on;
      if (on && !ctx) build();
      wasIn = inWorld();
      chordNo = -1;
      apply();
    });
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      if (document.hidden) ctx.suspend(); else apply();
    });
  }
})();
