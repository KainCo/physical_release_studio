/*
 * Physical Release Studio – 3D case viewer (GPL-3.0, eigener Code).
 * Benötigt Three.js (MIT, lokal in assets/vendor/three/three.min.js) als globales THREE.
 * Zeigt Beispiel-Hüllen (PC Big Box, DVD, Blu-ray, CD-Jewelcase, Game-Boy- und N64-Schachtel) mit selbst erzeugtem Beispiel-Artwork:
 * keine Fremdlogos, keine Bilder Dritter, nichts wird geladen oder hochgeladen. Maße sind Annäherungen nur für die Optik.
 */
(function (global) {
  'use strict';
  var U = 0.12; // cm -> Szeneneinheiten

  // ---------------------------------------------------------------- Beispiel-Artwork (Canvas)
  var THEMES = {
    bigbox: { t1: 'GAMETITLE', t2: '', sub: '', c1: '#0e1722', c2: '#2a475e', acc: '#66c0f4', side: '#16202d', seed: 3 },
    dvd: { t1: 'GAMETITLE', t2: '', sub: '', c1: '#0e1722', c2: '#2a475e', acc: '#66c0f4', side: '#16202d', seed: 4 },
    bluray: { t1: 'GAMETITLE', t2: '', sub: '', c1: '#0e1722', c2: '#2a475e', acc: '#66c0f4', side: '#16202d', seed: 5 },
    jewel: { t1: 'GAMETITLE', t2: '', sub: '', c1: '#0e1722', c2: '#2a475e', acc: '#66c0f4', side: '#16202d', seed: 6 },
    gb: { t1: 'GAMETITLE', t2: '', sub: '', c1: '#0e1722', c2: '#2a475e', acc: '#66c0f4', side: '#16202d', seed: 7 },
    n64: { t1: 'GAMETITLE', t2: '', sub: '', c1: '#0e1722', c2: '#2a475e', acc: '#66c0f4', side: '#16202d', seed: 8 }
  };
  var CASES = { // Maße aus Design Studio (Inlay-Panels) bzw. Hüllen in cm – nur Annäherung für die Optik
    jewel:  { W: 14.2, H: 12.4, D: 1.04, glass: true,  tray: 0x16161c, fw: 12.0,  fh: 12.0, fx: 0.3, bw: 13.8,  bh: 11.75, fpx: [1024, 1024], bpx: [1100, 1000], target: 2.4 },
    dvd:    { W: 13.6, H: 19.0, D: 1.4,  glass: false, shell: 0x13141a, tray: 0x1d1f27, inner: 0x262831, fw: 13.5,  fh: 18.3, fx: 0,   bw: 12.7,  bh: 18.3,  fpx: [760, 1080], bpx: [760, 1080], target: 2.9, wrap: [12.7, 1.4, 13.5] },
    bluray: { W: 13.4, H: 15.4, D: 1.2,  glass: false, shell: 0x1b63d6, tray: 0x1a52b3, inner: 0x2a5fb8, fw: 12.85, fh: 14.8, fx: 0,   bw: 12.85, bh: 14.8,  fpx: [760, 880], bpx: [760, 880], target: 2.6, wrap: [12.85, 1.2, 12.85] }
  };
  var BOXES = {
    gb:  { W: 12.52, H: 12.52, D: 2.29, side: 0x16202d, fpx: [800, 800], target: 2.3 },
    n64: { W: 19.5,  H: 14.5,  D: 4.8,  side: 0x16202d, fpx: [1000, 760], target: 3.0 }
  };
  function rng(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var FONT = 'Inter, "Segoe UI", system-ui, sans-serif';

  function drawFront(w, h, th) {
    var c = cv(w, h), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0e1722'); g.addColorStop(0.55, '#1b2838'); g.addColorStop(1, '#2a475e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    var rg = x.createRadialGradient(w * 0.7, h * 0.25, 0, w * 0.7, h * 0.25, Math.max(w, h) * 0.6); rg.addColorStop(0, 'rgba(102,192,244,0.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, w, h);
    var fs = Math.min(w * 0.14, h * 0.16); x.font = '900 ' + fs + 'px ' + FONT; while (x.measureText(th.t1).width > w * 0.86 && fs > 10) { fs -= 2; x.font = '900 ' + fs + 'px ' + FONT; }
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(th.t1, w / 2, h * 0.52); return c;
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function drawBack(w, h, th) {
    var c = cv(w, h), x = c.getContext('2d'), i;
    var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.c1); g.addColorStop(1, th.side); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.font = '900 ' + Math.round(h * 0.07) + 'px ' + FONT; x.fillText(th.t1 + ' ' + th.t2, w * 0.07, h * 0.12);
    x.fillStyle = th.acc; x.fillRect(w * 0.07, h * 0.15, w * 0.12, h * 0.008);
    for (i = 0; i < 3; i++) { var sg = x.createLinearGradient(0, 0, w, h); sg.addColorStop(0, th.c2); sg.addColorStop(1, th.c1); x.fillStyle = sg; rr(x, w * (0.07 + i * 0.31), h * 0.2, w * 0.28, h * 0.19, h * 0.012); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.28)';
    for (i = 0; i < 9; i++) rrFill(x, w * 0.07, h * (0.47 + i * 0.03), w * (i % 3 === 2 ? 0.5 : 0.84), h * 0.012);
    x.fillStyle = 'rgba(255,255,255,0.1)'; rr(x, w * 0.07, h * 0.76, w * 0.58, h * 0.15, h * 0.012); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.4)'; for (i = 0; i < 4; i++) rrFill(x, w * 0.09, h * (0.785 + i * 0.03), w * (0.4 - i * 0.04), h * 0.01);
    x.fillStyle = '#fff'; x.fillRect(w * 0.72, h * 0.77, w * 0.21, h * 0.14);
    x.fillStyle = '#000'; for (i = 0; i < 24; i++) x.fillRect(w * (0.73 + i * 0.0085), h * 0.78, w * (i % 3 === 0 ? 0.004 : 0.0025), h * 0.12);
    return c;
  }
  function rrFill(x, a, b, w, h) { rr(x, a, b, w, h, h / 2); x.fill(); }
  function drawSpine(w, h, th) {
    var c = cv(w, h), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, th.side); g.addColorStop(1, th.c1); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = th.acc; x.fillRect(0, 0, w, h * 0.012); x.fillRect(0, h * 0.988, w, h * 0.012);
    x.save(); x.translate(w / 2, h * 0.05); x.rotate(Math.PI / 2); x.textBaseline = 'middle';
    x.fillStyle = '#fff'; x.font = '900 ' + Math.round(w * 0.5) + 'px ' + FONT; x.fillText(th.t1 + ' ', 0, 0);
    var off = x.measureText(th.t1 + ' ').width; x.fillStyle = th.acc; x.fillText(th.t2, off, 0); x.restore();
    return c;
  }
  function ringFill(x, m, ro, ri) { x.beginPath(); x.arc(m, m, ro, 0, Math.PI * 2); x.moveTo(m + ri, m); x.arc(m, m, ri, 0, Math.PI * 2, true); x.fill('evenodd'); }
  function drawDisc(s, th, label) {
    var c = cv(s, s), x = c.getContext('2d'), m = s / 2;
    var ag = x.createConicGradient ? x.createConicGradient(0, m, m) : null;
    if (ag) { ['#e8ecf2', '#aeb6c4', '#f6f8fb', '#9aa4b5', '#e8ecf2', '#b9c1ce', '#f6f8fb', '#a3adbd', '#e8ecf2'].forEach(function (cc, i, a) { ag.addColorStop(i / (a.length - 1), cc); }); x.fillStyle = ag; } else x.fillStyle = '#c9d0dc';
    x.beginPath(); x.arc(m, m, m, 0, 7); x.fill();
    var lg = x.createLinearGradient(0, 0, s, s); lg.addColorStop(0, th.c2); lg.addColorStop(1, th.c1);
    x.fillStyle = lg; ringFill(x, m, m * 0.97, m * 0.28);
    x.fillStyle = th.acc; ringFill(x, m, m * 0.72, m * 0.7);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '900 ' + Math.round(s * 0.085) + 'px ' + FONT; x.fillText(th.t1 + ' ' + th.t2, m, m * 0.62);
    x.fillStyle = 'rgba(255,255,255,0.8)'; x.font = '700 ' + Math.round(s * 0.05) + 'px ' + FONT; x.fillText(label || 'DISC 1', m, m * 1.55);
    x.fillStyle = 'rgba(255,255,255,0.35)'; ringFill(x, m, m * 0.28, m * 0.12);
    return c;
  }
  function glossTex() {
    var c = cv(256, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.32, 'rgba(255,255,255,0.0)'); g.addColorStop(0.42, 'rgba(255,255,255,0.28)'); g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.58, 'rgba(255,255,255,0.14)'); g.addColorStop(0.64, 'rgba(255,255,255,0.0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return c;
  }
  function shadowTex() {
    var c = cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
  }

  function drawEdge(w, h, th) {
    var c = cv(w, h), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.c1); g.addColorStop(1, th.side); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = th.acc; x.fillRect(0, 0, w, h * 0.06); x.fillRect(0, h * 0.94, w, h * 0.06);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '900 ' + Math.round(h * 0.34) + 'px ' + FONT;
    x.fillText(th.t1 + ' ' + th.t2, w / 2, h / 2); return c;
  }
  function paperTex() {
    var c = cv(128, 128), x = c.getContext('2d'), r = rng(99), i; x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128);
    for (i = 0; i < 2600; i++) { var v = 110 + Math.floor(r() * 50); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1); }
    return c;
  }
  // Artwork zuschneiden (cover) und Durchschnittsfarbe – alles lokal im Browser
  function coverCanvas(img, aspect) {
    var sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height, ia = sw / sh, cw = sw, ch = sh, cx = 0, cy = 0;
    if (ia > aspect) { cw = sh * aspect; cx = (sw - cw) / 2; } else { ch = sw / aspect; cy = (sh - ch) / 2; }
    var ow = Math.round(Math.min(1600, cw)), oh = Math.round(ow / aspect), c = cv(ow, oh); c.getContext('2d').drawImage(img, cx, cy, cw, ch, 0, 0, ow, oh); return c;
  }
  function avgColor(img) {
    var c = cv(4, 4), x = c.getContext('2d'); x.drawImage(img, 0, 0, 4, 4); var d = x.getImageData(0, 0, 4, 4).data, r = 0, g = 0, b = 0, i;
    for (i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    var n = d.length / 4; return [Math.round(r / n * 0.5), Math.round(g / n * 0.5), Math.round(b / n * 0.5)];
  }
  function plainCanvas(rgb) { var c = cv(32, 32), x = c.getContext('2d'); x.fillStyle = 'rgb(' + rgb.join(',') + ')'; x.fillRect(0, 0, 32, 32); return c; }

  // ---------------------------------------------------------------- Modelle
  function build(THREE, kind, env) {
    var maxAniso = env.aniso;
    function tex(canvas) { var t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; }
    function std(o) { var m = new THREE.MeshStandardMaterial(o); m.envMapIntensity = o.envMapIntensity !== undefined ? o.envMapIntensity : 0.3; return m; }
    function box(parent, w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; }
    function plane(parent, w, h, x, y, z, map, ry, rough) {
      var pm = new THREE.MeshPhysicalMaterial({ map: map, roughness: rough === undefined ? 0.55 : rough, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, envMapIntensity: 0.3 }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm);
      m.position.set(x, y, z); if (ry) m.rotation.y = ry; parent.add(m); return m;
    }
    function edges(parent, mesh, op) { var l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: op || 0.35 })); l.position.copy(mesh.position); parent.add(l); }
    var th = THEMES[kind], root = new THREE.Group(), lid = new THREE.Group(), api = { group: root }, art = { front: [], back: [], spine: [], top: [], bottom: [], side: [], tint: [] }, custom = {};
    function reg(list, m, aspect) { m.userData.orig = m.material.map; if (aspect) m.userData.aspect = aspect; list.push(m); return m; }
    function tint(m) { m.userData.col = m.color.getHex(); art.tint.push(m); return m; }
    function setMap(m, canvas) {
      var old = m.material.map, o = m.userData.orig, t;
      if (canvas) { t = tex(canvas); t.repeat.copy(o.repeat); t.offset.copy(o.offset); } else t = o;
      if (old && old !== o) old.dispose(); m.material.map = t; m.material.emissiveMap = t; m.material.needsUpdate = true;
    }
    function aspectOf(m) { return m.userData.aspect || m.geometry.parameters.width / m.geometry.parameters.height; }
    function rbox(parent, w, h, d, x, y, z, mat, b) {
      var sh = new THREE.Shape(), hw = w / 2 - b, hh = h / 2 - b; sh.moveTo(-hw, -hh); sh.lineTo(hw, -hh); sh.lineTo(hw, hh); sh.lineTo(-hw, hh); sh.closePath();
      var g = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -(d - 2 * b) / 2);
      var m = new THREE.Mesh(g, mat); m.position.set(x, y, z); parent.add(m); return m;
    }
    api.setArt = function (side, img) {
      var list = art[side]; if (!list || !list.length) return;
      list.forEach(function (m) { setMap(m, img ? coverCanvas(img, aspectOf(m)) : null); });
      if (img) custom[side] = true; else delete custom[side];
      if (side === 'front') {
        var col = img ? avgColor(img) : null;
        ['spine', 'top', 'bottom', 'side'].forEach(function (sd) { if (!custom[sd]) art[sd].forEach(function (m) { setMap(m, col ? plainCanvas(col) : null); }); });
        art.tint.forEach(function (m) { if (col) m.color.setRGB(col[0] / 255, col[1] / 255, col[2] / 255, THREE.SRGBColorSpace); else m.color.setHex(m.userData.col); });
      }
    };
    api.resetArt = function () { custom = {}; ['front', 'back', 'spine', 'top', 'bottom', 'side'].forEach(function (sd) { art[sd].forEach(function (m) { setMap(m, null); }); }); art.tint.forEach(function (m) { m.color.setHex(m.userData.col); }); };
    api.setWrap = function (img) {
      if (!api.wrap) throw new Error('no-wrap');
      var w = api.wrap, tot = w[0] + w[1] + w[2], sw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, x = 0, parts = {};
      ['back', 'spine', 'front'].forEach(function (nm, i) { var pw = Math.round(sw * w[i] / tot), c = cv(Math.max(4, pw), ih); c.getContext('2d').drawImage(img, x, 0, pw, ih, 0, 0, c.width, c.height); x += pw; parts[nm] = c; });
      api.setArt('back', parts.back); api.setArt('spine', parts.spine); api.setArt('front', parts.front);
    };
    api.setDefaults = function (imgs) {
      ['front', 'back', 'spine'].forEach(function (side) {
        if (!imgs[side]) return;
        art[side].forEach(function (m) {
          var o = m.userData.orig, t = new THREE.Texture(imgs[side]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.repeat.copy(o.repeat); t.offset.copy(o.offset); t.needsUpdate = true;
          var cur = m.material.map === o; m.userData.orig = t; if (cur) { m.material.map = t; m.material.emissiveMap = t; m.material.needsUpdate = true; }
        });
      });
    };

    if (kind === 'bigbox') {
      var W = 18 * U, H = 23 * U, D = 4 * U, T = 0.3 * U, LD = 1.5 * U, BD = D - LD;
      var pap = new THREE.CanvasTexture(paperTex()); pap.wrapS = pap.wrapT = THREE.RepeatWrapping; pap.repeat.set(6, 6);
      var card = std({ color: new THREE.Color(th.side), roughness: 0.85, metalness: 0, envMapIntensity: 0.15, bumpMap: pap, bumpScale: 0.6 }); tint(card);
      var inner = std({ color: 0x8c8478, roughness: 0.95, metalness: 0, envMapIntensity: 0.1 });
      var fTex = tex(drawFront(720, 920, th)), bTex = tex(drawBack(720, 920, th)), sTex = tex(drawSpine(160, 920, th));
      // Unterteil (Rückwand + Wände), offen nach vorne
      var baseZ0 = -D / 2, baseZ1 = D / 2 - LD;
      rbox(root, W, H, T, 0, 0, baseZ0 + T / 2, card, 0.01);
      box(root, T, H, BD, -W / 2 + T / 2, 0, (baseZ0 + baseZ1) / 2, card); box(root, T, H, BD, W / 2 - T / 2, 0, (baseZ0 + baseZ1) / 2, card);
      box(root, W - 2 * T, T, BD, 0, H / 2 - T / 2, (baseZ0 + baseZ1) / 2, card); box(root, W - 2 * T, T, BD, 0, -H / 2 + T / 2, (baseZ0 + baseZ1) / 2, card);
      reg(art.back, plane(root, W, H, 0, 0, baseZ0 - 0.001, bTex, Math.PI));
      var sb = sTex.clone(); sb.needsUpdate = true; sb.repeat.set(BD / D, 1); sb.offset.set(0, 0); reg(art.spine, plane(root, BD, H, -W / 2 - 0.001, 0, (baseZ0 + baseZ1) / 2, sb, -Math.PI / 2), D / H);
      // Inhalt: Handbuch, Kartonlage, Disc
      box(root, W - 2 * T - 0.1, H - 2 * T - 0.1, 0.1, 0, 0, baseZ0 + T + 0.05, inner);
      var man = box(root, 14.8 * U, 20.5 * U, 0.22 * U, 0, 0, baseZ0 + T + 0.1 + 0.11 * U, std({ color: 0xf2eee4, roughness: 0.8, metalness: 0 }));
      plane(root, 14.0 * U, 19.6 * U, 0, 0, baseZ0 + T + 0.1 + 0.23 * U, tex(drawBack(480, 660, THEMES.bigbox)), 0, 0.8).scale.set(1, 1, 1);
      var dsk = new THREE.Mesh(new THREE.RingGeometry(0.75 * U, 6 * U, 72), new THREE.MeshStandardMaterial({ map: tex(drawDisc(512, th, 'DISC 1')), side: THREE.DoubleSide, roughness: 0.35, metalness: 0.4, envMapIntensity: 0.9 }));
      dsk.position.set(0, -3.2 * U, baseZ0 + T + 0.1 + 0.23 * U + 0.01); root.add(dsk);
      // Deckel (klappt am linken Rand nach vorne auf)
      lid.position.set(-W / 2, 0, D / 2);
      var oz = -D / 2 + (D / 2); // Platzhalter
      var lw = W, lz0 = -LD;
      rbox(lid, W, H, T, W / 2, 0, -T / 2, card, 0.01);
      box(lid, T, H, LD - T, T / 2, 0, -(LD + T) / 2, card); box(lid, T, H, LD - T, W - T / 2, 0, -(LD + T) / 2, card);
      box(lid, W - 2 * T, T, LD - T, W / 2, H / 2 - T / 2, -(LD + T) / 2, card); box(lid, W - 2 * T, T, LD - T, W / 2, -H / 2 + T / 2, -(LD + T) / 2, card);
      reg(art.front, plane(lid, W, H, W / 2, 0, 0.001, fTex, 0, 0.5));
      var inCard = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * T, H - 2 * T), std({ color: 0x9d9588, roughness: 0.9, metalness: 0, envMapIntensity: 0.1 })); inCard.position.set(W / 2, 0, -T - 0.002); inCard.rotation.y = Math.PI; lid.add(inCard);
      var sl = sTex.clone(); sl.needsUpdate = true; sl.repeat.set(LD / D, 1); sl.offset.set(BD / D, 0); reg(art.spine, plane(lid, LD, H, -0.001, 0, -LD / 2, sl, -Math.PI / 2), D / H);
      // bedruckte Ober- und Unterseite
      var eT = tex(drawEdge(1024, Math.round(1024 * D / W), th)), eB = eT.clone(); eB.needsUpdate = true;
      var tT = eT.clone(); tT.needsUpdate = true; tT.repeat.set(1, LD / D); tT.offset.set(0, 0);
      var tB = eT.clone(); tB.needsUpdate = true; tB.repeat.set(1, BD / D); tB.offset.set(0, LD / D);
      var bT = eT.clone(); bT.needsUpdate = true; bT.repeat.set(1, LD / D); bT.offset.set(0, 1 - LD / D);
      var bB = eT.clone(); bB.needsUpdate = true; bB.repeat.set(1, BD / D); bB.offset.set(0, 0);
      var pt = reg(art.top, plane(lid, W, LD, W / 2, H / 2 + 0.001, -LD / 2, tT, 0, 0.6), W / D); pt.rotation.set(-Math.PI / 2, 0, 0);
      var pb = reg(art.bottom, plane(lid, W, LD, W / 2, -H / 2 - 0.001, -LD / 2, bT, 0, 0.6), W / D); pb.rotation.set(Math.PI / 2, 0, 0);
      var pt2 = reg(art.top, plane(root, W, BD, 0, H / 2 + 0.001, (baseZ0 + baseZ1) / 2, tB, 0, 0.6), W / D); pt2.rotation.set(-Math.PI / 2, 0, 0);
      var pb2 = reg(art.bottom, plane(root, W, BD, 0, -H / 2 - 0.001, (baseZ0 + baseZ1) / 2, bB, 0, 0.6), W / D); pb2.rotation.set(Math.PI / 2, 0, 0);
      // rechte Seite (Standard: einfarbig, optional Upload)
      var rT = tex(plainCanvas([22, 32, 45])), rl = rT.clone(), rb = rT.clone(); rl.needsUpdate = rb.needsUpdate = true; rl.repeat.set(LD / D, 1); rl.offset.set(0, 0); rb.repeat.set(BD / D, 1); rb.offset.set(LD / D, 0);
      reg(art.side, plane(lid, LD, H, W + 0.001, 0, -LD / 2, rl, Math.PI / 2), D / H); reg(art.side, plane(root, BD, H, W / 2 + 0.001, 0, (baseZ0 + baseZ1) / 2, rb, Math.PI / 2), D / H);
      api.wrap = [18, 4, 18];
      root.add(lid);
      api.size = { w: W, h: H, d: D }; api.target = 3.0;
      api.setOpen = function (t) { lid.rotation.y = -t * 2.6; };
    } else if (CASES[kind]) {
      var C = CASES[kind], W2 = C.W * U, H2 = C.H * U, D2 = C.D * U, glassy = !!C.glass;
      var shell = glassy ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, envMapIntensity: 1.2, depthWrite: false }) : std({ color: C.shell, roughness: 0.38, metalness: 0, envMapIntensity: 0.8 });
      var tray = std({ color: C.tray, roughness: 0.45, metalness: 0, envMapIntensity: 0.9 });
      var front = tex(drawFront(C.fpx[0], C.fpx[1], th)), back = tex(drawBack(C.bpx[0], C.bpx[1], th)), spine = tex(drawSpine(Math.max(64, Math.round(1180 * (C.D - 0.1) / (C.H - 0.5))), 1180, th));
      // Rückseite
      var bp = box(root, W2, H2, 0.1 * U, 0, 0, -D2 / 2 + 0.05 * U, shell);
      if (glassy) { bp.renderOrder = 3; edges(root, bp, 0.4); reg(art.back, plane(root, C.bw * U, C.bh * U, 0.1 * U, 0, -D2 / 2 + 0.12 * U, back, Math.PI)); }
      else reg(art.back, plane(root, C.bw * U, C.bh * U, 0, 0, -D2 / 2 - 0.002, back, Math.PI, 0.5));
      // Tray
      box(root, W2 - 0.9 * U, H2 - 0.5 * U, 0.12 * U, 0.15 * U, 0, -D2 / 2 + 0.2 * U, tray);
      box(root, W2 - 0.9 * U, 0.12 * U, 0.35 * U, 0.15 * U, H2 / 2 - 0.3 * U, -D2 / 2 + 0.3 * U, tray); box(root, W2 - 0.9 * U, 0.12 * U, 0.35 * U, 0.15 * U, -H2 / 2 + 0.3 * U, -D2 / 2 + 0.3 * U, tray);
      box(root, 0.12 * U, H2 - 0.5 * U, 0.35 * U, W2 / 2 - 0.45 * U, 0, -D2 / 2 + 0.3 * U, tray);
      var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * U, 0.85 * U, 0.3 * U, 28), tray); hub.rotation.x = Math.PI / 2; hub.position.set(0.3 * U, 0, -D2 / 2 + 0.4 * U); root.add(hub);
      var dsk2 = new THREE.Mesh(new THREE.RingGeometry(0.75 * U, 5.9 * U, 72), new THREE.MeshStandardMaterial({ map: tex(drawDisc(512, th, 'DISC 1')), side: THREE.DoubleSide, roughness: 0.3, metalness: 0.45, envMapIntensity: 1.0 }));
      dsk2.position.set(0.3 * U, 0, -D2 / 2 + 0.6 * U); root.add(dsk2);
      // Rücken (links)
      var sp = box(root, 0.4 * U, H2, D2, -W2 / 2 + 0.2 * U, 0, 0, shell); sp.renderOrder = 3;
      if (glassy) reg(art.spine, plane(root, D2 - 0.1 * U, H2 - 0.5 * U, -W2 / 2 + 0.05 * U, 0, 0, spine, -Math.PI / 2));
      else reg(art.spine, plane(root, D2, C.fh * U, -W2 / 2 - 0.002, 0, 0, spine, -Math.PI / 2, 0.5));
      // Deckel (klappt am Rücken nach links auf)
      lid.position.set(-W2 / 2, 0, 0);
      var lp = box(lid, W2, H2, 0.1 * U, W2 / 2, 0, D2 / 2 - 0.05 * U, shell);
      if (glassy) {
        lp.renderOrder = 4; edges(lid, lp, 0.45);
        reg(art.front, plane(lid, C.fw * U, C.fh * U, W2 / 2 + C.fx * U, 0, D2 / 2 - 0.16 * U, front, 0, 0.45));
        var gl = new THREE.Mesh(new THREE.PlaneGeometry(W2, H2), new THREE.MeshBasicMaterial({ map: tex(glossTex()), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        gl.position.set(W2 / 2, 0, D2 / 2 + 0.002); gl.renderOrder = 5; lid.add(gl);
        var pg = new THREE.Mesh(new THREE.PlaneGeometry(C.fw * U, C.fh * U), std({ color: 0xb4b4bc, roughness: 0.8, metalness: 0, envMapIntensity: 0.15 })); pg.position.set(W2 / 2 + C.fx * U, 0, D2 / 2 - 0.17 * U); pg.rotation.y = Math.PI; lid.add(pg);
      } else {
        reg(art.front, plane(lid, C.fw * U, C.fh * U, W2 / 2 + C.fx * U, 0, D2 / 2 + 0.002, front, 0, 0.45));
        var pg2 = new THREE.Mesh(new THREE.PlaneGeometry(W2 - 0.6 * U, H2 - 0.6 * U), std({ color: C.inner, roughness: 0.6, metalness: 0, envMapIntensity: 0.3 })); pg2.position.set(W2 / 2, 0, D2 / 2 - 0.102 * U); pg2.rotation.y = Math.PI; lid.add(pg2);
      }
      box(lid, 0.2 * U, H2, D2 * 0.55, 0.1 * U, 0, D2 * 0.2, tray);
      root.add(lid);
      api.size = { w: W2, h: H2, d: D2 }; api.target = C.target; api.wrap = C.wrap || null;
      api.setOpen = function (t) { lid.rotation.y = -t * 2.55; };
    } else if (BOXES[kind]) {
      var B = BOXES[kind], Wb = B.W * U, Hb = B.H * U, Db = B.D * U;
      var bmat = std({ color: B.side, roughness: 0.8, metalness: 0, envMapIntensity: 0.15 }); tint(bmat); var bx = box(root, Wb, Hb, Db, 0, 0, 0, bmat); edges(root, bx, 0.16);
      reg(art.front, plane(root, Wb, Hb, 0, 0, Db / 2 + 0.002, tex(drawFront(B.fpx[0], B.fpx[1], th)), 0, 0.6));
      reg(art.back, plane(root, Wb, Hb, 0, 0, -Db / 2 - 0.002, tex(drawBack(B.fpx[0], B.fpx[1], th)), Math.PI, 0.7));
      reg(art.spine, plane(root, Db, Hb, -Wb / 2 - 0.002, 0, 0, tex(drawSpine(Math.round(1000 * B.D / B.H), 1000, th)), -Math.PI / 2, 0.7));
      api.size = { w: Wb, h: Hb, d: Db }; api.target = B.target; api.flip = true;
      api.setOpen = function (t) { root.rotation.y = t * Math.PI; };
    }
    // Schatten
    var sh = new THREE.Mesh(new THREE.PlaneGeometry(api.size.w * 1.5, api.size.d * 7 + 0.6), new THREE.MeshBasicMaterial({ map: tex(shadowTex()), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -api.size.h / 2 - 0.02; api.shadow = sh;
    return api;
  }

  function roomEnv(THREE, renderer) {
    var s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
    s.add(new THREE.Mesh(new THREE.BoxGeometry(14, 10, 14), new THREE.MeshBasicMaterial({ color: 0x1b1f2e, side: THREE.BackSide })));
    function panel(w, h, x, y, z, c, ry) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); if (ry) m.rotation.y = ry; s.add(m); }
    panel(7, 3, 0, 4.9, 0, 0xffffff, 0); s.children[s.children.length - 1].rotation.x = Math.PI / 2;
    panel(3, 5, -6.9, 1, 1, 0xdfe7ff, Math.PI / 2); panel(3, 5, 6.9, 1, -2, 0xffe9d2, Math.PI / 2); panel(5, 3, 0, 1, -6.9, 0xbcd0ff, 0);
    var t = pm.fromScene(s, 0.03).texture; pm.dispose(); return t;
  }

  // ---------------------------------------------------------------- Viewer
  function mount(el, opt) {
    opt = opt || {};
    var THREE = global.THREE; if (!THREE) { opt.onFail && opt.onFail('no-three'); return null; }
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { opt.onFail && opt.onFail('no-webgl'); return null; }
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2)); el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline:none';
    renderer.domElement.setAttribute('tabindex', '0'); renderer.domElement.setAttribute('role', 'img'); if (opt.label) renderer.domElement.setAttribute('aria-label', opt.label);
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    scene.environment = roomEnv(THREE, renderer);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2f45, 1.0));
    var key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 6); scene.add(key);
    var rim = new THREE.DirectionalLight(0x9fb4ff, 1.1); rim.position.set(4, 2, -3); scene.add(rim);
    var kinds = opt.kinds || ['bigbox', 'dvd', 'bluray', 'jewel', 'gb', 'n64'], env = { aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()) };
    var items = kinds.map(function (k, i) {
      var m = build(THREE, k, env), wrap = new THREE.Group(); wrap.add(m.group); wrap.userData.i = i;
      var s = (m.target || 2.3) / Math.max(m.size.w, m.size.h); m.group.scale.setScalar(s); m.shadow.scale.setScalar(s); m.shadow.position.y *= s; wrap.add(m.shadow);
      m.group.position.y = 0; scene.add(wrap);
      return { wrap: wrap, m: m, open: 0, openT: 0, s: s, h: m.size.h * s, x: 0, z: 0, sc: 1, yaw: 0, spin: 0 };
    });
    (function () {
      var A = global.PRS_SHOWCASE_ART; if (!A) return;
      kinds.forEach(function (k, i) {
        var a = A[k]; if (!a) return; var got = {}, n = 0, sides = Object.keys(a);
        sides.forEach(function (side) { var im = new Image(); im.onload = function () { got[side] = im; if (++n === sides.length) items[i].m.setDefaults(got); }; im.onerror = function () { n++; }; im.src = a[side]; });
      });
    })();
    var zoom = 1, zoomT = 1, vt = null, sel = opt.start || 0, yawU = 0, pitchU = 0, drag = null, hover = false, idle = 0, visible = true, raf = 0, last = performance.now();
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

    function layout() {
      var w = el.clientWidth || 600, h = el.clientHeight || 420; renderer.setSize(w, h, false); camera.aspect = w / h;
      var dist = 10.5, fovH = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect); camera.position.set(0, 0.2, dist * zoom);
      camera.lookAt(0, 0.05, 0); camera.updateProjectionMatrix();
      var vh = 2 * Math.tan(camera.fov * Math.PI / 360) * dist; layout.k = Math.min(1, (vh * 0.9) / 3.3);
      layout.sideX = Math.min(3.9, Math.max(1.5, 2 * Math.tan(fovH / 2) * dist * 0.5 * 0.62));
    }
    function pick(e) {
      var r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera); var hits = ray.intersectObjects(items.filter(function (it) { return it.wrap.visible; }).map(function (it) { return it.wrap; }), true);
      for (var i = 0; i < hits.length; i++) { var o = hits[i].object; while (o && o.userData.i === undefined) o = o.parent; if (o) return o.userData.i; }
      return -1;
    }
    function select(i, silent) {
      i = (i + items.length) % items.length; if (i === sel) return; items[sel].openT = 0; sel = i; yawU = 0; pitchU = 0; vt = null; idle = 0;
      if (!silent && opt.onSelect) opt.onSelect(sel);
    }
    function toggle() { items[sel].openT = items[sel].openT ? 0 : 1; if (opt.onToggle) opt.onToggle(items[sel].openT); }
    var d = renderer.domElement;
    d.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return; var i = pick(e); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: yawU, pitch: pitchU, moved: false, hit: i }; d.setPointerCapture(e.pointerId);
    });
    d.addEventListener('pointermove', function (e) {
      if (drag && e.pointerId === drag.id) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; if (drag.hit >= 0 && drag.hit !== sel) select(drag.hit); d.style.cursor = 'grabbing'; }
        if (drag.moved) { vt = null; yawU = drag.yaw + dx * 0.012; pitchU = Math.max(-1.25, Math.min(1.25, drag.pitch + dy * 0.006)); idle = 0; }
      } else { var h = pick(e); d.style.cursor = h >= 0 ? 'pointer' : 'grab'; hover = h === sel; }
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return; var dr = drag; drag = null; d.style.cursor = 'grab';
      if (!dr.moved) { if (dr.hit < 0) return; if (dr.hit === sel) toggle(); else select(dr.hit); }
    }
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', function () { drag = null; });
    d.addEventListener('wheel', function (e) { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
    function zoomBy(f) { zoomT = Math.max(0.5, Math.min(1.3, zoomT / f)); if (!raf) start(); }
    function view(n) { vt = n === 'top' ? { yaw: 0, pitch: 1.15 } : n === 'bottom' ? { yaw: 0, pitch: -1.15 } : n === 'back' ? { yaw: Math.PI, pitch: 0 } : n === 'left' ? { yaw: Math.PI / 2, pitch: 0 } : n === 'right' ? { yaw: -Math.PI / 2, pitch: 0 } : { yaw: 0, pitch: 0 }; if (!raf) start(); }
    function loadArt(side, file) {
      return new Promise(function (ok, no) {
        if (!file || !/^image\//.test(file.type) || file.size > 25 * 1048576) { no(new Error('bad-file')); return; }
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () { try { if (side === 'wrap') items[sel].m.setWrap(im); else items[sel].m.setArt(side, im); ok(); } catch (e) { no(e); } URL.revokeObjectURL(url); };
        im.onerror = function () { URL.revokeObjectURL(url); no(new Error('decode')); }; im.src = url;
      });
    }
    function resetArt() { items.forEach(function (it) { it.m.resetArt(); }); }
    d.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { select(sel - 1); e.preventDefault(); } else if (e.key === 'ArrowRight') { select(sel + 1); e.preventDefault(); } else if (e.key === 'Enter' || e.key === ' ') { toggle(); e.preventDefault(); }
    });

    function frame(now) {
      raf = 0; if (!visible) return; var dt = Math.min(0.05, (now - last) / 1000); last = now; idle += dt;
      if (vt) { yawU += (vt.yaw - yawU) * (1 - Math.pow(0.004, dt)); pitchU += (vt.pitch - pitchU) * (1 - Math.pow(0.004, dt)); }
      if (Math.abs(zoomT - zoom) > 0.0005) { zoom += (zoomT - zoom) * (1 - Math.pow(0.004, dt)); camera.position.z = 10.5 * zoom; }
      var k = layout.k || 1, sx = layout.sideX || 3, f = 1 - Math.pow(0.0008, dt), f2 = 1 - Math.pow(0.02, dt);
      items.forEach(function (it, i) {
        var off = i - sel; if (off > items.length / 2) off -= items.length; if (off < -items.length / 2) off += items.length;
        var active = off === 0, tx = off * sx + (items[sel].m.flip ? 0 : items[sel].open) * (active ? 0.55 * items[sel].m.size.w * items[sel].s : (off < 0 ? -0.9 : 0.9)), tz = active ? 0 : -1.4 - Math.abs(off) * 0.3, tsc = (active ? 1 : 0.68) * k;
        it.x += (tx - it.x) * f; it.z += (tz - it.z) * f; it.sc += (tsc - it.sc) * f; it.open += (it.openT - it.open) * f2;
        var e = it.open * it.open * (3 - 2 * it.open); it.m.setOpen(e);
        var bob = reduce ? 0 : Math.sin(now / 1100 + i) * 0.03, wob = reduce || drag ? 0 : Math.sin(now / 1900 + i) * 0.07;
        var ty = active ? (-0.16 + yawU - (it.m.flip ? 0 : 0.22) * e + wob) : (off < 0 ? 0.52 : -0.52);
        it.yaw += (ty - it.yaw) * f; it.wrap.visible = Math.abs(off) <= (camera.aspect > 1.7 ? 2 : 1); it.wrap.position.set(it.x, bob, it.z); it.wrap.scale.setScalar(it.sc); it.wrap.rotation.y = it.yaw;
        it.wrap.rotation.x += (((active ? pitchU : 0) - 0.03) - it.wrap.rotation.x) * f;
      });
      renderer.render(scene, camera); raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    var ro = global.ResizeObserver ? new ResizeObserver(function () { layout(); if (!raf) renderer.render(scene, camera); }) : null; ro && ro.observe(el); layout();
    if (global.IntersectionObserver) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }, { threshold: 0.01 }).observe(el);
    // Startzustand sofort sichtbar rendern
    items.forEach(function (it, i) { var off = i - sel; if (off > items.length / 2) off -= items.length; if (off < -items.length / 2) off += items.length; it.x = off * (layout.sideX || 3); it.sc = (off === 0 ? 1 : 0.68) * (layout.k || 1); it.z = off === 0 ? 0 : -1.4; it.yaw = off === 0 ? -0.16 : (off < 0 ? 0.52 : -0.52); });
    start();
    return { select: select, toggle: toggle, zoomBy: zoomBy, view: view, loadArt: loadArt, resetArt: resetArt, get index() { return sel; }, get count() { return items.length; }, isOpen: function () { return !!items[sel].openT; } };
  }

  global.PRSCaseViewer = { mount: mount };
})(window);
