/* ROYAL CHESS - 3D board view (v2.7.0)
   Real geometry only: no image textures are loaded from the network, so a missing
   or slow file can never paint a black block or a grey oval over the board.
   Board stays a perfect rectangle filling the width (orthographic, straight down);
   the pieces are sheared upward so they read as upright. 2D stays the fallback. */
(function () {
  'use strict';
  var RV3 = { supported: false, ready: false, active: false };
  window.RV3 = RV3;

  /* ---- webgl probe (never throws) ---- */
  try {
    var tc = document.createElement('canvas');
    RV3.supported = !!(window.THREE && (tc.getContext('webgl2') || tc.getContext('webgl')));
  } catch (e) { RV3.supported = false; }
  if (!RV3.supported) { stub(); return; }

  /* ---- geometry: real Staunton profiles, 1 unit = one square.
     Every type carries a top feature that reads by silhouette from straight above:
     rook square battlements, knight horse head, bishop mitre with slit, queen crown
     points, king cross, pawn ball. ---- */
  var PROF = {
    p: [[0.0001,0],[0.190,0],[0.290,0.012],[0.320,0.048],[0.320,0.086],[0.290,0.112],[0.215,0.134],[0.175,0.158],[0.150,0.230],[0.142,0.330],[0.150,0.420],[0.185,0.470],[0.200,0.500],[0.165,0.535],[0.140,0.560],[0.0001,0.560]],
    r: [[0.0001,0],[0.215,0],[0.330,0.012],[0.365,0.050],[0.365,0.090],[0.330,0.118],[0.255,0.142],[0.235,0.170],[0.225,0.300],[0.218,0.620],[0.228,0.760],[0.262,0.820],[0.290,0.870],[0.290,0.930],[0.0001,0.930]],
    b: [[0.0001,0],[0.205,0],[0.310,0.012],[0.340,0.048],[0.340,0.088],[0.310,0.114],[0.240,0.138],[0.216,0.164],[0.196,0.300],[0.188,0.620],[0.196,0.780],[0.232,0.850],[0.246,0.900],[0.220,0.940],[0.196,0.980],[0.186,1.060],[0.176,1.180],[0.130,1.300],[0.070,1.400],[0.0001,1.440]],
    q: [[0.0001,0],[0.210,0],[0.320,0.012],[0.352,0.050],[0.352,0.092],[0.320,0.118],[0.248,0.142],[0.224,0.168],[0.204,0.310],[0.196,0.640],[0.204,0.820],[0.240,0.890],[0.270,0.930],[0.286,0.960],[0.250,0.990],[0.220,1.010],[0.0001,1.010]],
    k: [[0.0001,0],[0.215,0],[0.326,0.012],[0.358,0.052],[0.358,0.094],[0.326,0.120],[0.252,0.144],[0.228,0.170],[0.208,0.320],[0.200,0.660],[0.208,0.840],[0.244,0.910],[0.274,0.950],[0.290,0.980],[0.254,1.010],[0.224,1.030],[0.0001,1.030]],
    n: [[0.0001,0],[0.210,0],[0.318,0.012],[0.348,0.050],[0.348,0.090],[0.318,0.116],[0.248,0.140],[0.232,0.168],[0.250,0.220],[0.258,0.265],[0.238,0.290],[0.0001,0.290]]
  };
  function lathe(pts, seg) {
    return new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 40);
  }
  function knightHead() {
    var pts = [[-0.300,0.250],[-0.360,0.450],[-0.380,0.620],[-0.330,0.780],[-0.360,0.950],[-0.300,1.050],[-0.320,1.180],[-0.240,1.260],[-0.200,1.420],[-0.120,1.280],[-0.040,1.320],[0.020,1.180],[0.120,1.120],[0.220,1.020],[0.320,0.920],[0.400,0.820],[0.440,0.720],[0.450,0.640],[0.420,0.580],[0.340,0.560],[0.280,0.620],[0.220,0.540],[0.140,0.460],[0.060,0.380],[-0.020,0.300],[-0.140,0.250]];
    var sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    var ex = new THREE.ExtrudeGeometry(sh, { depth: 0.190, bevelEnabled: true, bevelThickness: 0.030, bevelSize: 0.026, bevelSegments: 2, curveSegments: 2 });
    ex.translate(0, 0, -0.095);
    /* keep the profile in the x-y plane: the shear leans it toward the camera, so the
       horse head is the face you see from above (rotating it edge-on made a plain bar) */
    ex.scale(1.06, 1.22, 1.0);
    ex.translate(0, -0.28, 0);
    ex.rotateX(0.42);
    ex.translate(0, 0.370, 0);
    return ex;
  }
  var geoCache = {};
  /* ---- real Staunton set: Poly Haven "Chess Set" by Riley Queen, CC0 ----
     assets/pieces3d.bin holds one mesh per piece type, quantized to int16.
     Nothing here is hand-modelled: the silhouettes come from the sculpt. */
  var modelGeos = null, modelLoading = false;
  var SQM = 17.27;                 /* model units -> one board square = 1.0 */
  function parsePieces(buf) {
    var dv = new DataView(buf);
    if (dv.byteLength < 12 || dv.getUint8(0) !== 82 || dv.getUint8(1) !== 86 || dv.getUint8(2) !== 51 || dv.getUint8(3) !== 80) return null;
    /* header: magic(4) + uint16 version + uint16 piece count, then the pieces.
       reading the count from offset 4 (the version field) parsed nothing, so the
       app silently fell back to the hand-modelled pieces. */
    if (dv.getUint16(4, true) !== 1) return null;
    var o = 8, n = dv.getUint16(6, true), out = {};
    for (var k = 0; k < n; k++) {
      var t = String.fromCharCode(dv.getUint8(o)); o += 2;
      var nv = dv.getUint32(o, true); o += 4;
      var ni = dv.getUint32(o, true); o += 4;
      var mn = [dv.getFloat32(o, true), dv.getFloat32(o + 4, true), dv.getFloat32(o + 8, true)]; o += 12;
      var sc = [dv.getFloat32(o, true), dv.getFloat32(o + 4, true), dv.getFloat32(o + 8, true)]; o += 12;
      var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
      for (var i = 0; i < nv * 3; i++) pos[i] = (mn[i % 3] + dv.getInt16(o + i * 2, true) * sc[i % 3]) * SQM;
      o += nv * 6;
      for (var j = 0; j < nv * 3; j++) nor[j] = dv.getInt8(o + j) / 127;
      o += nv * 3;
      var idx = new Uint16Array(ni);
      for (var q = 0; q < ni; q++) idx[q] = dv.getUint16(o + q * 2, true);
      o += ni * 2;
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      out[t] = g;
    }
    return out;
  }
  function loadModels() {
    if (modelGeos || modelLoading) return;
    modelLoading = true;
    try {
      fetch('assets/pieces3d.bin').then(function (r) { return r.arrayBuffer(); }).then(function (b) {
        var g = parsePieces(b);
        if (g && g.k) { modelGeos = g; rebuild(); }
      }).catch(function () { modelLoading = false; });
    } catch (e) { modelLoading = false; }
  }
  function rebuild() {
    Object.keys(meshes).forEach(function (sq) { pieceGroup.remove(meshes[sq]); });
    meshes = {};
    if (lastState) sync(lastState);
    dirty = true;
  }
  function acc(geo) { geo.userData = geo.userData || {}; geo.userData.acc = true; return geo; }
  function pieceGeos(type) {
    if (geoCache[type]) return geoCache[type];
    var g = [lathe(PROF[type])], i, a;
    if (type === 'p') {
      var hd = acc(new THREE.SphereGeometry(0.215, 26, 20)); hd.translate(0, 0.665, 0); g.push(hd);
      var cl = acc(new THREE.CylinderGeometry(0.198, 0.198, 0.048, 24)); cl.translate(0, 0.505, 0); g.push(cl);
    } else if (type === 'r') {
      /* square battlement top: a castle seen from above */
      var plate = acc(new THREE.BoxGeometry(0.620, 0.130, 0.620)); plate.translate(0, 0.985, 0); g.push(plate);
      [[-0.215,-0.215],[0.215,-0.215],[-0.215,0.215],[0.215,0.215]].forEach(function (c) {
        var mr = acc(new THREE.BoxGeometry(0.200, 0.400, 0.200)); mr.translate(c[0], 1.240, c[1]); g.push(mr);
      });
    } else if (type === 'b') {
      var bt = acc(new THREE.SphereGeometry(0.075, 16, 12)); bt.translate(0, 1.470, 0); g.push(bt);
      /* the mitre slit: a dark groove, so the bishop is not just a cone */
      var sl = new THREE.BoxGeometry(0.075, 0.430, 0.360); sl.rotateZ(0.55); sl.translate(0.050, 1.235, 0);
      sl.userData = { dark: true }; g.push(sl);
    } else if (type === 'q') {
      var band = acc(new THREE.CylinderGeometry(0.262, 0.240, 0.075, 28)); band.translate(0, 1.045, 0); g.push(band);
      for (i = 0; i < 8; i++) {
        var cn = acc(new THREE.ConeGeometry(0.080, 0.380, 10)); a = i * Math.PI * 2 / 8;
        cn.translate(Math.cos(a) * 0.240, 1.260, Math.sin(a) * 0.240); g.push(cn);
      }
      var orb = acc(new THREE.SphereGeometry(0.100, 18, 14)); orb.translate(0, 1.360, 0); g.push(orb);
    } else if (type === 'k') {
      var band2 = acc(new THREE.CylinderGeometry(0.268, 0.246, 0.075, 28)); band2.translate(0, 1.065, 0); g.push(band2);
      for (i = 0; i < 6; i++) {
        var cn2 = acc(new THREE.ConeGeometry(0.058, 0.190, 10)); a = i * Math.PI * 2 / 6;
        cn2.translate(Math.cos(a) * 0.210, 1.185, Math.sin(a) * 0.210); g.push(cn2);
      }
      /* the cross: the clearest top-down mark of all */
      var v1 = acc(new THREE.BoxGeometry(0.150, 0.600, 0.150)); v1.translate(0, 1.400, 0); g.push(v1);
      var v2 = acc(new THREE.BoxGeometry(0.500, 0.150, 0.150)); v2.translate(0, 1.560, 0); g.push(v2);
    } else if (type === 'n') {
      g.push(acc(knightHead()));
      /* two ears at the poll: the plan shape of a horse head, which is what a
         straight-down camera can actually show */
      [-1, 1].forEach(function (sx) {
        var ear = acc(new THREE.ConeGeometry(0.070, 0.240, 8));
        ear.translate(sx * 0.090, 1.720, -0.040); g.push(ear);
      });
      /* mane crest along the back of the neck: the second half of the horse read */
      var mane = acc(new THREE.BoxGeometry(0.140, 0.760, 0.210));
      mane.rotateZ(0.14); mane.translate(-0.285, 1.130, 0); g.push(mane);
      var eye = new THREE.SphereGeometry(0.042, 10, 8); eye.scale(1, 1, 0.55); eye.translate(0.118, 1.230, 0.078);
      eye.userData = { dark: true }; g.push(eye);
    }
    g.forEach(function (geo) { geo.scale(0.88, 0.98, 0.88); });
    geoCache[type] = g;
    return g;
  }

  /* ---- palette ---- */
  var PSETS = {
    gold:    { w: 0xa4894f, b: 0x1e2f4f, wr: 0.20, br: 0.28, wm: 0.10, bm: 0.34 },
    crystal: { w: 0xd7e2ee, b: 0x1e3050, wr: 0.26, br: 0.26, wm: 0.12, bm: 0.44 },
    marble:  { w: 0xe2e6ee, b: 0x40495a, wr: 0.30, br: 0.26, wm: 0.08, bm: 0.36 },
    wood:    { w: 0xdfc49a, b: 0x4b3018, wr: 0.36, br: 0.30, wm: 0.06, bm: 0.22 },
    pearl:   { w: 0xe9e2d4, b: 0x3a3e4c, wr: 0.26, br: 0.22, wm: 0.14, bm: 0.42 },
    ivory:   { w: 0xf0e3c6, b: 0x2e3448, wr: 0.30, br: 0.24, wm: 0.10, bm: 0.42 }
  };
  var THEMES = {
    '':        { l: '#f6efdd', d: '#11523c', gold: 0xd8ad35, dark: 0x07332a },
    marble:    { l: '#d9d5cc', d: '#2b2b31', gold: 0xb9b9c4, dark: 0x1a1a1e },
    walnut:    { l: '#e6cfa8', d: '#6b4426', gold: 0xb98b3d, dark: 0x3a2213 },
    crystal:   { l: '#e3edf6', d: '#2a4a6b', gold: 0x9ec6e0, dark: 0x16304a },
    neon:      { l: '#9be9de', d: '#1a2b45', gold: 0x35acba, dark: 0x0d1626 },
    indian:    { l: '#f3deb8', d: '#5b2f22', gold: 0xbf8838, dark: 0x2d1710 }
  };

  /* ---- state ---- */
  var el = null, renderer = null, scene = null, camera = null, raycaster = null;
  var root = null, boardGroup = null, pieceGroup = null, hlGroup = null, fxGroup = null;
  var envMap = null, boardMesh = null, frameMeshes = [], shadowTex = null, glowTex = null, ringTex = null;
  var meshes = {}, hl = [], fxParts = [];
  var cfg = { pieces: 'gold', look: '3d', theme: '' };
  var orient = 'w', K = 0.50, X = 4.24, camZ = -0.2;
  var lastState = null, raf = 0, lastT = 0, dirty = true;
  var PS = 1.10;           /* piece scale: fills the square without touching the neighbour */
  var MAXH = 1.80 * PS;    /* king cross is the tallest silhouette */

  function stub() {
    RV3.attach = function () {}; RV3.setActive = function () {}; RV3.setTheme = function () {};
    RV3.setPieceSet = function () {}; RV3.settings = function () {}; RV3.sync = function () {};
    RV3.fx = function () {}; RV3.project = function () { return null; };
    RV3.stats = function () { return { supported: false, pieces: 0 }; };
  }

  /* ---- procedural textures (no files, cannot fail) ---- */
  function boardTexture(theme) {
    var T = THEMES[theme] || THEMES[''], S = 1024, n = S / 8;
    var c = document.createElement('canvas'); c.width = c.height = S;
    var x = c.getContext('2d');
    for (var r = 0; r < 8; r++) for (var f = 0; f < 8; f++) {
      var dark = (f + r) % 2 === 1;
      var px = f * n, py = r * n;
      var g = x.createLinearGradient(px, py, px + n, py + n);
      if (dark) { g.addColorStop(0, shade(T.d, 1.55)); g.addColorStop(0.42, T.d); g.addColorStop(1, shade(T.d, 0.62)); }
      else { g.addColorStop(0, '#fdf8ea'); g.addColorStop(0.40, T.l); g.addColorStop(1, shade(T.l, 0.80)); }
      x.fillStyle = g; x.fillRect(px, py, n, n);
      /* fine grain so the surface is not flat colour */
      x.globalAlpha = dark ? 0.10 : 0.07;
      for (var i = 0; i < 90; i++) {
        x.fillStyle = i % 2 ? '#000000' : '#ffffff';
        var w = 1 + Math.random() * 2.4;
        x.fillRect(px + Math.random() * n, py + Math.random() * n, w, w);
      }
      x.globalAlpha = 1;
      /* glossy sheen in the top-left of every square */
      var sg = x.createLinearGradient(px, py, px + n * 0.85, py + n * 0.85);
      sg.addColorStop(0, 'rgba(255,255,255,' + (dark ? 0.16 : 0.30) + ')');
      sg.addColorStop(0.5, 'rgba(255,255,255,0.03)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = sg; x.fillRect(px, py, n, n);
      /* crisp separation line */
      x.strokeStyle = 'rgba(0,0,0,' + (dark ? 0.30 : 0.16) + ')'; x.lineWidth = 2;
      x.strokeRect(px + 1, py + 1, n - 2, n - 2);
    }
    /* one wide specular streak across the whole board */
    var st = x.createLinearGradient(0, S, S, 0);
    st.addColorStop(0.30, 'rgba(255,255,255,0)');
    st.addColorStop(0.44, 'rgba(255,255,255,0.13)');
    st.addColorStop(0.52, 'rgba(255,255,255,0.05)');
    st.addColorStop(0.62, 'rgba(255,255,255,0)');
    x.fillStyle = st; x.fillRect(0, 0, S, S);
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    try { t.encoding = THREE.sRGBEncoding; } catch (e) {}
    return t;
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function cl(v) { return Math.max(0, Math.min(255, Math.round(v))); }
    return 'rgb(' + cl(r * f) + ',' + cl(g * f) + ',' + cl(b * f) + ')';
  }
  function radialTex(inner, outer, size) {
    var s = size || 128, c = document.createElement('canvas'); c.width = c.height = s;
    var x = c.getContext('2d'), g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    return new THREE.CanvasTexture(c);
  }
  function ringTexMake() {
    var s = 128, c = document.createElement('canvas'); c.width = c.height = s;
    var x = c.getContext('2d');
    x.strokeStyle = '#ffffff'; x.lineWidth = 9;
    x.beginPath(); x.arc(s / 2, s / 2, s / 2 - 12, 0, Math.PI * 2); x.stroke();
    x.globalAlpha = 0.35; x.lineWidth = 20;
    x.beginPath(); x.arc(s / 2, s / 2, s / 2 - 12, 0, Math.PI * 2); x.stroke();
    return new THREE.CanvasTexture(c);
  }
  function studioEnv() {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#2a2418'); g.addColorStop(0.42, '#141310'); g.addColorStop(1, '#080706');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    /* two soft window lights: these are what make the board and pieces shine */
    function win(cx, cy, w, h, a) {
      var wg = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h));
      wg.addColorStop(0, 'rgba(255,250,232,' + a + ')');
      wg.addColorStop(0.55, 'rgba(255,240,205,' + (a * 0.45) + ')');
      wg.addColorStop(1, 'rgba(255,235,190,0)');
      x.fillStyle = wg; x.fillRect(cx - w, cy - h, w * 2, h * 2);
    }
    win(120, 70, 90, 60, 0.95); win(380, 96, 70, 46, 0.62);
    x.fillStyle = 'rgba(140,190,220,0.22)'; x.fillRect(0, 210, 512, 46);
    var t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    return t;
  }

  /* ---- scene ---- */
  function build() {
    scene = new THREE.Scene();
    root = new THREE.Group();
    scene.add(root);

    boardGroup = new THREE.Group(); pieceGroup = new THREE.Group();
    hlGroup = new THREE.Group(); fxGroup = new THREE.Group();
    root.add(boardGroup); root.add(pieceGroup); root.add(hlGroup); root.add(fxGroup);

    envMap = studioEnv();
    try {
      var pm = new THREE.PMREMGenerator(renderer);
      envMap = pm.fromEquirectangular(envMap).texture;
      pm.dispose();
    } catch (e) { envMap = null; }   /* a raw equirect makes every surface wash out, so drop it */

    scene.add(new THREE.HemisphereLight(0xfff6e6, 0x0a0805, 0.26));
    var key = new THREE.DirectionalLight(0xfff4dc, 1.70); key.position.set(4.5, 11, 8); scene.add(key);
    var rim = new THREE.DirectionalLight(0xbfe6ff, 0.80); rim.position.set(-6, 7, -7); scene.add(rim);
    var fill = new THREE.DirectionalLight(0xffdca8, 0.18); fill.position.set(-3, 3, 8); scene.add(fill);
    /* rim from the near edge: this is what keeps the dark pieces from merging */
    var rim2 = new THREE.DirectionalLight(0xd6e8ff, 0.60); rim2.position.set(0.5, 6, 12); scene.add(rim2);
    /* far-side light: keeps the up-screen faces of the pieces (knight head, battlements) lit */
    var far = new THREE.DirectionalLight(0xe8f1ff, 0.85); far.position.set(-1, 9, -9); scene.add(far);

    shadowTex = radialTex('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)', 128);
    glowTex = radialTex('rgba(120,240,255,0.95)', 'rgba(120,240,255,0)', 128);
    ringTex = ringTexMake();
    buildBoard(cfg.theme);
  }

  function buildBoard(theme) {
    var T = THEMES[theme] || THEMES[''];
    while (boardGroup.children.length) {
      var o = boardGroup.children.pop();
      if (o.geometry) o.geometry.dispose();
    }
    /* slab */
    var slabMat = new THREE.MeshStandardMaterial({ color: T.dark, roughness: 0.45, metalness: 0.35, envMap: envMap, envMapIntensity: 0.7 });
    try { slabMat.color.convertSRGBToLinear(); } catch (e) {}
    var slab = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.26, 8.0), slabMat);
    slab.position.y = -0.14; boardGroup.add(slab);
    /* glossy top: the board texture, low roughness + env map = real reflections */
    /* the squares carry the 2D palette: keep them out of the env map and out of
       tone mapping so the same emerald and cream come out on every GPU */
    var btex = boardTexture(theme);
    /* unlit on purpose: the squares must be the 2D palette on every GPU, so nothing
       about the device's lighting, env map or tone mapping can tint them */
    var topMat = new THREE.MeshBasicMaterial({ map: btex });
    topMat.toneMapped = false;
    var top = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 8.0), topMat);
    top.rotation.x = -Math.PI / 2; top.position.y = 0.001; boardGroup.add(top);
    boardMesh = top;
    /* gold frame */
    var gold = new THREE.MeshStandardMaterial({ color: T.gold, roughness: 0.18, metalness: 0.95, envMap: envMap, envMapIntensity: 1.25 });
    try { gold.color.convertSRGBToLinear(); } catch (e) {}
    frameMeshes = [];
    var bar1 = new THREE.BoxGeometry(8.44, 0.20, 0.22), bar2 = new THREE.BoxGeometry(0.22, 0.20, 8.44);
    [[0, -0.02, 4.11, bar1], [0, -0.02, -4.11, bar1], [4.11, -0.02, 0, bar2], [-4.11, -0.02, 0, bar2]].forEach(function (d) {
      var m = new THREE.Mesh(d[3], gold); m.position.set(d[0], d[1], d[2]); boardGroup.add(m); frameMeshes.push(m);
    });
    /* corner studs */
    [[-4.11, -4.11], [4.11, -4.11], [-4.11, 4.11], [4.11, 4.11]].forEach(function (p) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.21, 14), gold);
      m.position.set(p[0], -0.02, p[1]); boardGroup.add(m);
    });
  }

  function pieceMat(color) {
    var P = PSETS[cfg.pieces] || PSETS.gold;
    var isW = color === 'w';
    var m = new THREE.MeshStandardMaterial({
      color: isW ? P.w : P.b,
      roughness: isW ? P.wr : P.br,
      metalness: isW ? P.wm : P.bm,
      envMap: envMap,
      envMapIntensity: isW ? 0.45 : 0.95,
      emissive: isW ? 0x120e06 : 0x0b1426,
      emissiveIntensity: isW ? 0.05 : 0.35
    });
    try { m.color.convertSRGBToLinear(); } catch (e) {}
    return m;
  }
  function goldMat() {
    var gm = new THREE.MeshStandardMaterial({ color: 0xf0c85a, roughness: 0.18, metalness: 0.98, envMap: envMap, envMapIntensity: 1.5 }); try { gm.color.convertSRGBToLinear(); } catch (e) {} return gm;
  }
  var matW = null, matB = null, matGold = null, outlineMat = null;
  function refreshMats() { matW = pieceMat('w'); matB = pieceMat('b'); matGold = goldMat(); }

  var outlineW = null, outlineB = null, darkMat = null, accW = null, accB = null;
  /* the accent tone is what makes the top of each piece readable at phone size:
     battlements, crown points, cross, mitre tip and knight head all catch it */
  function accentMat(color) {
    var m = new THREE.MeshStandardMaterial({
      color: color === 'w' ? 0xa88d5c : 0x7388b8,
      roughness: color === 'w' ? 0.42 : 0.28,
      metalness: color === 'w' ? 0.14 : 0.55,
      envMap: envMap, envMapIntensity: color === 'w' ? 1.0 : 2.1
    });
    try { m.color.convertSRGBToLinear(); } catch (e) {}
    return m;
  }
  function makePiece(type, color, sq) {
    var g = new THREE.Group();
    var mat = color === 'w' ? matW : matB;
    if (!outlineW) outlineW = new THREE.MeshBasicMaterial({ color: 0x2b1d0b, side: THREE.BackSide });
    if (!outlineB) outlineB = new THREE.MeshBasicMaterial({ color: 0x93b4e0, side: THREE.BackSide });
    if (!darkMat) darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0906, roughness: 0.5, metalness: 0.05 });
    if (!accW) { accW = accentMat('w'); accB = accentMat('b'); }
    var olMat = color === 'w' ? outlineW : outlineB;
    var accMat = color === 'w' ? accW : accB;
    if (modelGeos && modelGeos[type]) {
      var mm0 = new THREE.Mesh(modelGeos[type], mat);
      if (type === 'n') mm0.rotation.y = -0.62;   /* show the horse profile, not its side */
      g.add(mm0);
      var olm = new THREE.Mesh(modelGeos[type], olMat);
      if (type === 'n') olm.rotation.y = -0.62;
      var ow = color === 'w' ? 1.085 : 1.022;
      olm.scale.set(ow, 1.006, ow); olm.userData.noPick = true; g.add(olm);
    } else pieceGeos(type).forEach(function (geo) {
      var dark = geo.userData && geo.userData.dark;
      var m = new THREE.Mesh(geo, dark ? darkMat : (geo.userData && geo.userData.acc ? accMat : mat));
      g.add(m);
      if (!dark) {
        var ol = new THREE.Mesh(geo, olMat);
        ol.scale.set(1.045, 1.010, 1.045);
        ol.userData.noPick = true;
        g.add(ol);
      }
    });
    /* soft contact shadow under the foot: a shadow, not a ring */
    var shm = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: color === 'w' ? 0.76 : 0.46, depthWrite: false }));
    shm.rotation.x = -Math.PI / 2; shm.position.y = 0.004; shm.renderOrder = 1; shm.userData.shadow = true;
    g.add(shm);
    g.scale.setScalar(PS);
    /* undo the scale on the shadow so it stays square on the board */
    shm.scale.setScalar(1 / PS);
    g.userData = { type: type, color: color, sq: sq };
    g.traverse(function (o) { o.userData.piece = g; });
    return g;
  }

  function place(g, sq, y) {
    var f = sq.charCodeAt(0) - 97, r = sq.charCodeAt(1) - 49;
    g.position.set(f - 3.5, y || 0, 3.5 - r);
    g.userData.sq = sq;
  }

  /* ---- highlights ---- */
  function clearHl() {
    while (hlGroup.children.length) {
      var o = hlGroup.children.pop();
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    }
    hl = [];
  }
  function planeAt(sq, size, tex, color, opacity, additive) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: tex || null, color: color || 0xffffff, transparent: true, opacity: opacity == null ? 1 : opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.rotation.x = -Math.PI / 2;
    var f = sq.charCodeAt(0) - 97, r = sq.charCodeAt(1) - 49;
    m.position.set(f - 3.5, 0.008, 3.5 - r);
    hlGroup.add(m); hl.push(m);
    return m;
  }
  function drawHighlights(st) {
    clearHl();
    if (!st) return;
    if (st.last) {
      if (st.last.from) planeAt(st.last.from, 0.96, glowTex, 0xffd66a, 0.30, true);
      if (st.last.to) planeAt(st.last.to, 0.96, glowTex, 0xffd66a, 0.42, true);
    }
    if (st.check) planeAt(st.check, 0.94, glowTex, 0xff4d5e, 0.85, true);
    if (st.selected) planeAt(st.selected, 0.94, ringTex, 0x6ff0ff, 0.95, true);
    (st.legal || []).forEach(function (mv) {
      if (mv.cap) planeAt(mv.to, 0.86, ringTex, 0x6ff0ff, 0.85, true);
      else planeAt(mv.to, 0.34, glowTex, 0x9ff8ff, 0.95, true);
    });
  }

  /* ---- sync with the game ---- */
  function sync(st) {
    if (!st || !scene) return;
    lastState = st;
    if (st.theme !== cfg.theme) { cfg.theme = st.theme || ''; buildBoard(cfg.theme); }
    var want = {};
    (st.board || []).forEach(function (row) {
      row.forEach(function (p) { if (p) want[p.square] = p; });
    });
    /* a move: glide the piece from its old square */
    if (st.last && st.last.from && st.last.to && meshes[st.last.from]) {
      var mover = meshes[st.last.from];
      var victim = meshes[st.last.to];
      if (victim && victim !== mover) { fadeOut(victim); delete meshes[st.last.to]; }
      delete meshes[st.last.from];
      meshes[st.last.to] = mover;
      glide(mover, st.last.to);
    }
    /* remove pieces that are gone (captures the move data did not describe) */
    Object.keys(meshes).forEach(function (sq) {
      if (!want[sq]) { fadeOut(meshes[sq]); delete meshes[sq]; }
    });
    /* add or replace */
    Object.keys(want).forEach(function (sq) {
      var p = want[sq], cur = meshes[sq];
      if (cur && cur.userData.type === p.type && cur.userData.color === p.color) return;
      if (cur) { fadeOut(cur); delete meshes[sq]; }
      var g = makePiece(p.type, p.color, sq);
      place(g, sq, 0);
      pieceGroup.add(g);
      meshes[sq] = g;
      g.scale.setScalar(PS * 0.01);
      popIn(g);
    });
    drawHighlights(st);
    dirty = true;
  }
  var anims = [];
  function popIn(g) { anims.push({ g: g, t: 0, dur: 220, kind: 'pop' }); }
  function glide(g, sq) {
    var f = sq.charCodeAt(0) - 97, r = sq.charCodeAt(1) - 49;
    anims.push({ g: g, t: 0, dur: 260, kind: 'glide', fx: g.position.x, fz: g.position.z, tx: f - 3.5, tz: 3.5 - r });
  }
  function fadeOut(g) {
    anims.push({ g: g, t: 0, dur: 240, kind: 'fade', from: 1 });
  }
  function stepAnims(dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i]; a.t += dt;
      var u = Math.min(1, a.t / a.dur);
      if (a.kind === 'pop') {
        var s = PS * (0.6 + 0.4 * ease(u)) * (u < 0.5 ? 1 + 0.18 * u : 1);
        a.g.scale.setScalar(s);
        if (u >= 1) { a.g.scale.setScalar(PS); anims.splice(i, 1); }
      } else if (a.kind === 'glide') {
        var e = ease(u);
        a.g.position.x = a.fx + (a.tx - a.fx) * e;
        a.g.position.z = a.fz + (a.tz - a.fz) * e;
        a.g.position.y = Math.sin(u * Math.PI) * 0.18;
        if (u >= 1) { a.g.position.y = 0; a.g.userData.sq = lastState && lastState.last ? lastState.last.to : a.g.userData.sq; anims.splice(i, 1); }
      } else if (a.kind === 'fade') {
        a.g.traverse(function (o) { if (o.material) { o.material.transparent = true; o.material.opacity = 1 - u; } });
        a.g.scale.setScalar(PS * (1 - 0.35 * u));
        if (u >= 1) { pieceGroup.remove(a.g); anims.splice(i, 1); }
      }
    }
  }
  function ease(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }

  /* ---- effects ---- */
  function fx(kind, sq) {
    if (!scene) return;
    if (kind === 'blast' && sq) {
      var f = sq.charCodeAt(0) - 97, r = sq.charCodeAt(1) - 49;
      var base = new THREE.Vector3(f - 3.5, 0.12, 3.5 - r);
      for (var i = 0; i < 20; i++) {
        var m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5),
          new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0x9ff8ff : (i % 3 === 1 ? 0xffd66a : 0xffffff) }));
        m.position.copy(base);
        fxGroup.add(m);
        var a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 2.4;
        fxParts.push({ m: m, vx: Math.cos(a) * sp, vy: 1.4 + Math.random() * 2.6, vz: Math.sin(a) * sp, t: 0, dur: 0.62 + Math.random() * 0.2 });
      }
      var ring = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: ringTex, color: 0xffd66a, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(base.x, 0.01, base.z);
      fxGroup.add(ring); fxParts.push({ m: ring, ring: true, t: 0, dur: 0.5 });
    } else if (kind === 'celebrate') {
      for (var j = 0; j < 40; j++) {
        var p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.02),
          new THREE.MeshBasicMaterial({ color: [0xffd66a, 0x6ff0ff, 0xffffff, 0xff7f50][j % 4] }));
        p.position.set((Math.random() - 0.5) * 8, 3.5, (Math.random() - 0.5) * 8);
        fxGroup.add(p);
        fxParts.push({ m: p, vx: (Math.random() - 0.5) * 0.6, vy: -0.4 - Math.random() * 0.8, vz: (Math.random() - 0.5) * 0.6, t: 0, dur: 2.6, conf: true });
      }
    }
    dirty = true;
  }
  function stepFx(dt) {
    for (var i = fxParts.length - 1; i >= 0; i--) {
      var p = fxParts[i]; p.t += dt;
      var u = p.t / p.dur;
      if (p.ring) {
        var s = 0.6 + u * 2.6; p.m.scale.set(s, s, s);
        p.m.material.opacity = 0.95 * (1 - u);
      } else {
        p.vy -= 9.5 * dt;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        p.m.rotation.x += dt * 6; p.m.rotation.z += dt * 4;
        if (p.m.material) p.m.material.opacity = Math.max(0, 1 - u);
        if (p.m.material) p.m.material.transparent = true;
      }
      if (u >= 1) { fxGroup.remove(p.m); if (p.m.geometry) p.m.geometry.dispose(); fxParts.splice(i, 1); }
    }
  }

  /* ---- camera fit ---- */
  var ELEV = 48 * Math.PI / 180;   /* degrees above the board: pieces stand up, all ranks visible */
  function fit() {
    if (!camera || !el) return;
    var w = el.clientWidth || 320, h = el.clientHeight || 340;
    var R = 26;
    camera.up.set(0, 1, 0);
    var X0 = 4.24, Y0 = X0 * h / w;
    camera.left = -X0; camera.right = X0; camera.top = Y0; camera.bottom = -Y0;
    camera.position.set(0, R * Math.sin(ELEV), R * Math.cos(ELEV));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    var v = new THREE.Vector3(), bx = 0, y0 = 1e9, y1 = -1e9;
    [[-4.16, 0, -4.16], [4.16, 0, -4.16], [-4.16, 0, 4.16], [4.16, 0, 4.16],
     [-4.16, MAXH, -3.50], [4.16, MAXH, -3.50], [-4.16, 0.15, 4.16], [4.16, 0.15, 4.16]].forEach(function (c) {
      v.set(c[0], c[1], c[2]).project(camera);
      bx = Math.max(bx, Math.abs(v.x) * X0);
      y0 = Math.min(y0, v.y * Y0); y1 = Math.max(y1, v.y * Y0);
    });
    var cy = (y0 + y1) / 2, bh = (y1 - y0) / 2;
    var Xn = bx / 0.94, Yn = Xn * h / w;
    if (Yn < bh / 0.94) { Yn = bh / 0.94; Xn = Yn * w / h; }
    X = Xn;
    camera.left = -X; camera.right = X; camera.top = cy + Yn; camera.bottom = cy - Yn;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    dirty = true;
  }

  /* ---- input ---- */
  var downT = 0, downX = 0, downY = 0;
  function onDown(e) {
    downT = Date.now(); downX = e.clientX; downY = e.clientY;
  }
  function onUp(e) {
    if (Date.now() - downT > 900) return;
    if (Math.abs(e.clientX - downX) > 12 || Math.abs(e.clientY - downY) > 12) return;
    var r = renderer.domElement.getBoundingClientRect();
    var nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, camera);
    var hits = raycaster.intersectObjects(pieceGroup.children, true);
    var sq = null;
    for (var i = 0; i < hits.length; i++) {
      var p = hits[i].object.userData.piece;
      if (p && p.userData && p.userData.sq) { sq = p.userData.sq; break; }
    }
    if (!sq) {
      var hit = raycaster.intersectObject(boardMesh, false)[0];
      if (hit) {
        var f = Math.round(hit.point.x + 3.5), rk = Math.round(3.5 - hit.point.z);
        if (f >= 0 && f <= 7 && rk >= 0 && rk <= 7) sq = 'abcdefgh'[f] + (rk + 1);
      }
    }
    if (sq && typeof window.__rvTap === 'function') window.__rvTap(sq);
  }

  /* ---- loop ---- */
  function loop(t) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    if (!renderer || !RV3.active) return;
    if (anims.length) { stepAnims(dt * 1000); dirty = true; }
    if (fxParts.length) { stepFx(dt); dirty = true; }
    if (dirty) { renderer.render(scene, camera); dirty = false; }
  }

  /* ---- public API ---- */
  RV3.attach = function (container) {
    if (!container || renderer) { if (container && renderer && renderer.domElement.parentNode !== container) container.appendChild(renderer.domElement); return; }
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    } catch (e) { RV3.supported = false; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    try {
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
    } catch (e) {}
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;border-radius:7px;touch-action:none';
    container.appendChild(renderer.domElement);
    el = container;
    raycaster = new THREE.Raycaster();
    camera = new THREE.OrthographicCamera(-X, X, X, -X, 0.1, 60);
    camera.up.set(0, 1, 0);
    build();
    refreshMats();
    loadModels();
    if (lastState) sync(lastState);
    fit();
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 260); });
    RV3.ready = true;
    if (lastState) sync(lastState);
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
    renderer.render(scene, camera);
  };
  RV3.setActive = function (on) {
    RV3.active = !!on;
    if (on && renderer) { fit(); dirty = true; renderer.render(scene, camera); }
  };
  RV3.setTheme = function (theme) { cfg.theme = theme || ''; if (scene) buildBoard(cfg.theme); dirty = true; };
  RV3.setPieceSet = function (set) {
    if (!PSETS[set] || set === cfg.pieces) return;
    cfg.pieces = set; refreshMats();
    Object.keys(meshes).forEach(function (sq) { pieceGroup.remove(meshes[sq]); });
    meshes = {};
    if (lastState) sync(lastState);
    dirty = true;
  };
  RV3.settings = function (o) {
    if (!o) return;
    if (o.pieces && o.pieces !== cfg.pieces) RV3.setPieceSet(o.pieces);
    dirty = true;
  };
  RV3.sync = sync;
  RV3.fx = fx;
  RV3.project = function (sq) {
    if (!camera || !renderer || !sq) return null;
    var f = sq.charCodeAt(0) - 97, r = sq.charCodeAt(1) - 49;
    var v = new THREE.Vector3(f - 3.5, 0, 3.5 - r);
    v.applyMatrix4(root.matrixWorld).project(camera);
    var b = renderer.domElement.getBoundingClientRect();
    return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height };
  };
  RV3._dbg = function () {
    if (!camera || !renderer) return { noRenderer: true };
    var c = renderer.domElement;
    return { K: +K.toFixed(3), X: X, camZ: +camZ.toFixed(2), top: +camera.top.toFixed(2), left: +camera.left.toFixed(2),
      camPos: camera.position.toArray(), camUp: camera.up.toArray(),
      buf: c.width + 'x' + c.height, css: c.clientWidth + 'x' + c.clientHeight,
      el: (el ? el.clientWidth + 'x' + el.clientHeight : 'none'),
      root: root.matrix.elements.map(function (v) { return +v.toFixed(2); }).join(','),
      bg: scene.background ? 'set' : 'null', kids: pieceGroup.children.length,
      bpos: (meshes.e4 ? meshes.e4.position.toArray().map(function (v) { return +v.toFixed(2); }) : null),
      matW: matW ? '#' + matW.color.getHexString() : 'none',
      draw: renderer.info.render.triangles };
  };
  RV3.stats = function () {
    return { supported: RV3.supported, ready: RV3.ready, active: RV3.active, pieces: Object.keys(meshes).length, shear: +K.toFixed(2), tris: renderer ? renderer.info.render.triangles : 0 };
  };
})();
