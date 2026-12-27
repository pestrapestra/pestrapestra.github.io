// Oyunun kapağı: katmanlar tek iç tuvale çizilir, sonra geçişin son karesine (#dunya)
// ve oyun bölümünün açılışına (.oyun-kapak) aynen kopyalanır.
(function () {
  'use strict';
  var kapakKutu = document.querySelector('.oyun-kapak');
  if (!kapakKutu) return;
  var tuvaller = Array.prototype.slice.call(document.querySelectorAll('#dunya canvas, .oyun-kapak canvas'));
  var dunya = document.getElementById('dunya');
  var ust = document.querySelector('.ust');
  var hareketsiz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var GOK_RENK = '#1e1a2a', TOPRAK = '#3e2a1c';
  var SG = 576, SY = 324;          // sahne boyu (sanat pikseli)
  var KARE = 12;                   // saniyede kare
  var DURAGAN = 12;                // durağan karenin anı: şahin, göz ve ışık yok
  var EK_YANSIMA = 30, GECIS = 28; // üstte aynalanan, altta toprağa karışan satır
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function esik(x, y) { return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16; }
  // aynı sayıya hep aynı 0..1 değeri
  function karma(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function tuval(g, y) {
    var t = document.createElement('canvas'); t.width = g; t.height = y;
    var c = t.getContext('2d'); c.imageSmoothingEnabled = false;
    return { t: t, c: c };
  }

  // ---------- sahne koordinatları ----------
  var ATLI = [283, 142], BAS_UST = 142, BAS_SAG = 353;
  var SANCAK = [500, 171];
  var GOZ = [[213, 91], [214, 91], [214, 92], [215, 92]];
  var GOZ_ISIMA = [[212, 91], [213, 90], [214, 90], [215, 91], [216, 92], [213, 92], [214, 93], [215, 93]];
  var KOZ = [[98, 232, 34], [147, 231, 34], [98, 232, 26], [147, 231, 28], [121, 222, 52], [126, 224, 58], [147, 231, 40], [98, 232, 30]];
  // tarama yapılamazsa (file://) efektler bu sabit noktalara düşer
  var irmak = [[327, 255], [347, 253], [331, 256], [346, 257], [325, 258], [302, 259], [276, 260], [311, 260], [269, 261], [304, 261],
    [263, 262], [298, 262], [296, 263], [257, 264], [292, 264], [245, 265], [280, 265], [234, 266], [273, 266], [219, 267],
    [257, 267], [242, 268], [277, 268], [246, 269], [282, 269], [267, 270], [253, 272]];
  var alev = [[98, 232], [99, 232], [134, 235], [133, 240], [132, 241], [147, 231], [148, 231], [146, 232], [150, 234]];
  var yildizlar = [[281, 12], [306, 31], [322, 8], [339, 46], [352, 19], [368, 6], [384, 34], [397, 15], [415, 52], [428, 9],
    [441, 27], [459, 5], [472, 41], [488, 17], [503, 33], [519, 11], [534, 49], [548, 23], [562, 7], [296, 55], [377, 61], [508, 62]];

  // ---------- görseller ----------
  var adlar = ['gok', 'on', 'sancak', 'atli', 'logo'], resim = {}, kalan = adlar.length, hazir = false;
  var ic = tuval(1, 1), zemin = tuval(1, 1), gecisSerit = tuval(1, 1), logoT = tuval(223, 125);
  var W = 0, H = 0, sol = 0, dy = 0, menu = 0, lx = 0, ly = 0, ekYildiz = [];

  function tara() {
    try {
      var t = tuval(SG, SY);
      t.c.drawImage(resim.gok, 0, 0);
      var v = t.c.getImageData(0, 0, SG, SY).data;
      var bul = function (x0, y0, x1, y1, uyar) {
        var l = [];
        for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
          var i = (y * SG + x) * 4;
          if (uyar(v[i], v[i + 1], v[i + 2])) l.push([x, y]);
        }
        return l;
      };
      var i1 = bul(180, 248, 440, 290, function (r, g, b) { return g > r + 25 && b > r + 20 && g > 75; });
      var a1 = bul(55, 205, 195, 255, function (r, g, b) { return r > 200 && g > 80 && b < 110 && r - b > 130; });
      // koyu gök: kurdun sağı
      var k = bul(265, 4, 572, 76, function (r, g, b) { return r + g + b < 135; });
      var y1 = [];
      for (var n = 0; n < 400 && y1.length < 22 && k.length; n++) {
        var p = k[Math.floor(karma(n) * k.length)];
        if (y1.every(function (q) { return Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) > 16; })) y1.push(p);
      }
      if (i1.length) irmak = i1;
      if (a1.length) alev = a1;
      if (y1.length) yildizlar = y1;
    } catch (hata) {}
  }

  // ---------- boyut: görünüm oranına göre iç çözünürlük ----------
  function boyutla() {
    var vw = kapakKutu.clientWidth, vh = kapakKutu.clientHeight;
    if (!vw || !vh) return;
    var a = vw / vh;
    W = a >= 1.5 ? SG : Math.max(240, Math.round(SG * a / 1.5));
    H = Math.round(W / a);
    sol = Math.round(165 * (SG - W) / (SG - 240));
    dy = H - SY;
    menu = Math.round((ust ? ust.offsetHeight : 0) * H / vh);
    ic.t.width = W; ic.t.height = H; ic.c.imageSmoothingEnabled = false;
    tuvaller.forEach(function (cv) {
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    });

    if (W >= 440) {
      lx = Math.round(Math.min(458 - sol, W - 114) - 111.5);
      ly = menu + 3;
      // alçak ekranda atlının başından sağa kaç
      if (ly + 125 > dy + BAS_UST && lx < BAS_SAG - sol + 6) lx = W - 225;
    } else {
      lx = Math.round((W - 223) / 2);
      ly = Math.max(menu + 3, Math.round((menu + dy + 36 - 125) / 2));
    }

    ekYildiz = [];
    if (dy > EK_YANSIMA + 16) {
      var yer = dy - EK_YANSIMA - menu;
      for (var n = 0; n < 8 && yer > 0; n++)
        ekYildiz.push([Math.floor(karma(n + 50) * W), menu + Math.floor(karma(n + 70) * yer)]);
    }
    if (hazir) zeminKur();
  }

  // gök ve alttaki toprak geçişi boyut başına bir kez hazırlanır
  function zeminKur() {
    var c = zemin.c, x, y, k;
    zemin.t.width = W; zemin.t.height = H; c.imageSmoothingEnabled = false;
    c.fillStyle = GOK_RENK; c.fillRect(0, 0, W, H);
    c.drawImage(resim.gok, -sol, dy);
    if (dy > 0) {
      c.save(); c.translate(0, dy); c.scale(1, -1);
      c.drawImage(resim.gok, sol, 0, W, EK_YANSIMA, 0, 0, W, EK_YANSIMA);
      c.restore();
      c.fillStyle = GOK_RENK;
      for (k = 0; k < EK_YANSIMA; k++) {
        y = dy - 1 - k;
        for (x = 0; x < W; x++) if (esik(x, y) < k / EK_YANSIMA) c.fillRect(x, y, 1, 1);
      }
    }
    var g = gecisSerit.c;
    gecisSerit.t.width = W; gecisSerit.t.height = GECIS;
    g.fillStyle = TOPRAK;
    for (y = 0; y < GECIS; y++)
      for (x = 0; x < W; x++) if (esik(x, H - GECIS + y) < (y + 1) / GECIS) g.fillRect(x, y, 1, 1);
  }

  // ---------- efektler (k: kare sayısı, t: saniye) ----------
  function nokta(x, y, renk, a) {
    var c = ic.c;
    c.globalAlpha = a === undefined ? 1 : a;
    c.fillStyle = renk; c.fillRect(x, y, 1, 1);
    c.globalAlpha = 1;
  }
  function sahneNokta(p, renk, a) { nokta(p[0] - sol, p[1] + dy, renk, a); }

  function yildiz(x, y, n, t) {
    if (x >= lx && x < lx + 223 && y >= ly && y < ly + 125) return;
    var per = 2.5 + karma(n) * 3.5, f = (t / per + karma(n + 9)) % 1;
    if (f > 0.3) { nokta(x, y, '#f4f1e8', 0.2); return; }
    var guc = f < 0.1 || f > 0.2 ? 0.55 : 1;
    nokta(x, y, '#f4f1e8', guc);
    if (guc === 1 && n % 3 === 0) {
      nokta(x - 1, y, '#f4f1e8', 0.35); nokta(x + 1, y, '#f4f1e8', 0.35);
      nokta(x, y - 1, '#f4f1e8', 0.35); nokta(x, y + 1, '#f4f1e8', 0.35);
    }
  }

  function irmakCiz(k) {
    for (var i = 0; i < 18; i++) {
      var adim = k + i * 3, n = Math.floor(adim / 7), f = adim % 7;
      if (f > 4) continue;
      var p = irmak[Math.floor(karma(n * 31 + i) * irmak.length)];
      var tepe = f === 2;
      sahneNokta(p, tepe ? '#e8fff6' : '#8fe0d0', tepe ? 0.95 : 0.6);
      if (tepe) { sahneNokta([p[0] - 1, p[1]], '#8fe0d0', 0.55); sahneNokta([p[0] + 1, p[1]], '#8fe0d0', 0.55); }
    }
  }

  function atesCiz(k) {
    alev.forEach(function (p, i) {
      var r = karma(k * 13 + i);
      if (r < 0.22) sahneNokta(p, '#fff1b0', 0.8);
      else if (r < 0.42) sahneNokta(p, '#a8321c', 0.75);
      else if (r > 0.92) sahneNokta([p[0], p[1] - 1], '#f07a2e', 0.9);
    });
    KOZ.forEach(function (z, i) {
      var sure = 2 + karma(i) * 1.6, u = (k / KARE / sure + karma(i + 20)) % 1;
      var x = z[0] + Math.round(Math.sin(u * 7 + i) * 2 + u * u * 6 * (i % 2 ? -1 : 0.4));
      var y = z[1] - 2 - Math.round(u * z[2]);
      sahneNokta([x, y], u < 0.35 ? '#ffc94a' : u < 0.7 ? '#f07a2e' : '#c4402a', u < 0.75 ? 1 : (1 - u) * 4);
    });
  }

  function gozCiz(t) {
    var u = (t % 6.5) / 1.8;
    if (u >= 1) return;
    var guc = Math.round(Math.sin(Math.PI * u) * 4) / 4;
    if (!guc) return;
    GOZ.forEach(function (p) { sahneNokta(p, '#ff4a2e', guc); });
    GOZ_ISIMA.forEach(function (p) { sahneNokta(p, '#ff4a2e', guc * 0.3); });
  }

  var SAHIN = {
    duz: ['...........', '###.....###', '...#####...', '.....#.....'],
    yukari: ['##.......##', '..##...##..', '....###....', '.....#.....'],
    asagi: ['...........', '....###....', '..##.#.##..', '##.......##']
  };
  var CIRPIS = ['duz', 'duz', 'duz', 'duz', 'duz', 'duz', 'duz', 'duz', 'yukari', 'duz', 'asagi', 'duz', 'yukari', 'duz', 'asagi', 'duz'];
  function sahinCiz(t) {
    var u = ((t + 5) % 14) / 9;   // sayfa açıldıktan kısa süre sonra ilk geçiş
    if (u >= 1) return;
    var x = Math.round(-12 + u * (W + 24));
    var y = Math.max(menu + 6, dy + 112 - Math.round(Math.sin(Math.PI * u) * 16));
    var sekil = SAHIN[CIRPIS[Math.floor(t * 6) % CIRPIS.length]];
    ic.c.fillStyle = '#100b14';
    for (var i = 0; i < sekil.length; i++)
      for (var j = 0; j < sekil[i].length; j++)
        if (sekil[i].charAt(j) === '#') ic.c.fillRect(x + j, y + i, 1, 1);
  }

  function logoCiz(t) {
    var c = logoT.c, u = (t % 8) / 0.9;
    c.clearRect(0, 0, 223, 125);
    c.globalCompositeOperation = 'source-over';
    c.drawImage(resim.logo, 0, 0);
    if (u < 1) {
      var bas = Math.round(-20 + u * 330);
      c.globalCompositeOperation = 'source-atop';
      for (var y = 0; y < 125; y++) {
        var x = bas - (y >> 1);
        c.fillStyle = 'rgba(255,241,176,.35)'; c.fillRect(x - 5, y, 16, 1);
        c.fillStyle = 'rgba(255,241,176,.8)'; c.fillRect(x, y, 6, 1);
      }
    }
    ic.c.drawImage(logoT.t, lx, ly);
  }

  // bez sütun sütun dalgalanır; direkten uzaklaştıkça en çok 2 piksel
  function sancakCiz(k) {
    var r = resim.sancak, x = SANCAK[0] - sol, y = SANCAK[1] + dy;
    for (var s = 0; s < r.width; s++) {
      var genlik = Math.min(2, Math.max(0, s - 4) / 14);
      var kay = Math.round(genlik * Math.sin(s * 0.22 - k * 0.6));
      ic.c.drawImage(r, s, 0, 1, r.height, x + s, y + kay, 1, r.height);
    }
  }

  // ---------- kare ----------
  function ciz(zaman) {
    if (!W) return;
    var c = ic.c;
    if (!hazir) {
      c.fillStyle = GOK_RENK; c.fillRect(0, 0, W, H);
    } else {
      var k = Math.floor(zaman * KARE), t = k / KARE;
      c.drawImage(zemin.t, 0, 0);
      yildizlar.forEach(function (p, i) { yildiz(p[0] - sol, p[1] + dy, i, t); });
      ekYildiz.forEach(function (p, i) { yildiz(p[0], p[1], i + 40, t); });
      irmakCiz(k);
      atesCiz(k);
      gozCiz(t);
      sahinCiz(t);
      logoCiz(t);
      c.drawImage(resim.atli, ATLI[0] - sol, ATLI[1] + dy);
      c.drawImage(resim.on, -sol, dy);
      sancakCiz(k);
      // geniş ekranda direk logoya değer: logonun sağ yanı sancağın önünde kalır
      var x0 = Math.max(0, SANCAK[0] - 40 - sol - lx);
      if (x0 < 223) c.drawImage(logoT.t, x0, 0, 223 - x0, 125, lx + x0, ly, 223 - x0, 125);
      c.drawImage(gecisSerit.t, 0, H - GECIS);
    }
    tuvaller.forEach(function (cv) { cv.getContext('2d').drawImage(ic.t, 0, 0); });
  }

  // ---------- döngü: yalnız görünürken ----------
  var kapakGorunur = false, girisGorunur = false, calisiyor = false, sonKare = -1, tutulan = null;
  function sabit() { return hareketsiz || document.documentElement.classList.contains('sade'); }
  function simdi() { return tutulan !== null ? tutulan : sabit() ? DURAGAN : performance.now() / 1000; }
  function gerek() {
    return hazir && !sabit() && tutulan === null && !document.hidden &&
      (kapakGorunur || (girisGorunur && dunya && parseFloat(dunya.style.opacity) > 0));
  }
  function dongu() {
    if (!gerek()) { calisiyor = false; return; }
    var t = simdi(), k = Math.floor(t * KARE);
    if (k !== sonKare) { sonKare = k; ciz(t); }
    requestAnimationFrame(dongu);
  }
  function uyan() {
    if (calisiyor || !gerek()) return;
    calisiyor = true; sonKare = -1;
    dongu();
  }
  function yenile() { boyutla(); ciz(simdi()); uyan(); }

  if (window.IntersectionObserver) {
    var gozcu = new IntersectionObserver(function (liste) {
      liste.forEach(function (g) {
        var var_ = g.isIntersecting && g.intersectionRect.height > 0;   // yalnız kenar değmesi sayılmaz
        if (g.target === kapakKutu) kapakGorunur = var_; else girisGorunur = var_;
      });
      uyan();
    });
    gozcu.observe(kapakKutu);
    if (dunya) gozcu.observe(dunya.parentNode);
  } else kapakGorunur = girisGorunur = true;
  if (dunya && window.MutationObserver) new MutationObserver(uyan).observe(dunya, { attributes: true, attributeFilter: ['style'] });
  document.addEventListener('visibilitychange', uyan);
  window.addEventListener('resize', yenile);
  window.addEventListener('load', yenile);   // yazı tipleri menü yüksekliğini değiştirebilir

  yenile();
  adlar.forEach(function (ad) {
    var r = new Image();
    r.onload = function () {
      if (--kalan) return;
      hazir = true; tara(); yenile();
    };
    r.src = 'gorseller/kapak/' + ad + '.webp?v=10';
    resim[ad] = r;
  });

  // deneme kancası: kapak.ciz(saniye) o anı çizip tutar, kapak.ciz() akışa döner
  window.kapak = {
    ciz: function (saniye) {
      tutulan = typeof saniye === 'number' ? saniye : null;
      ciz(simdi()); uyan();
    }
  };
})();
