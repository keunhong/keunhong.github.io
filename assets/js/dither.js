/*
 * Ordered (Bayer) dithering for page chrome, written from scratch.
 *
 * Decoration never touches evidence: research images and videos are never
 * filtered. Dither is used for
 *   1. the "floor" that closes the page (.k-floor), with an organic edge,
 *   2. the placeholder texture behind media that is still loading.
 *
 * Colors and pixel size come from CSS custom properties on <html>.
 */
(function () {
  var root = document.documentElement;

  // 8x8 Bayer matrix, values 0..63.
  var BAYER = [
     0, 32,  8, 40,  2, 34, 10, 42,
    48, 16, 56, 24, 50, 18, 58, 26,
    12, 44,  4, 36, 14, 46,  6, 38,
    60, 28, 52, 20, 62, 30, 54, 22,
     3, 35, 11, 43,  1, 33,  9, 41,
    51, 19, 59, 27, 49, 17, 57, 25,
    15, 47,  7, 39, 13, 45,  5, 37,
    63, 31, 55, 23, 61, 29, 53, 21
  ];
  function threshold(x, y) { return (BAYER[(y & 7) * 8 + (x & 7)] + 0.5) / 64; }

  function cssVar(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function num(name, fallback) { var v = parseFloat(cssVar(name)); return isNaN(v) ? fallback : v; }

  // Parse a CSS color string into [r, g, b, a] by letting the browser resolve it.
  var probe = document.createElement("canvas").getContext("2d");
  function rgba(color) {
    probe.fillStyle = "#000";
    probe.fillStyle = color || "#000";
    var s = probe.fillStyle;
    if (s[0] === "#") {
      return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
    }
    var m = s.match(/[\d.]+/g) || [0, 0, 0, 1];
    return [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]];
  }

  /* ---------- Smooth 2D value noise, seeded, for organic edges ---------- */
  function makeNoise(seed) {
    var perm = new Uint8Array(512);
    var s = seed >>> 0;
    for (var i = 0; i < 256; i++) perm[i] = i;
    for (i = 255; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      var j = s % (i + 1), t = perm[i]; perm[i] = perm[j]; perm[j] = t;
    }
    for (i = 0; i < 256; i++) perm[i + 256] = perm[i];
    function h(x, y) { return perm[(perm[x & 255] + y) & 511] / 255; }
    function fade(t) { return t * t * (3 - 2 * t); }
    function noise(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var u = fade(xf), v = fade(yf);
      var a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
    }
    return function fbm(x, y) {
      return 0.6 * noise(x, y) + 0.3 * noise(x * 2.03, y * 2.03) + 0.1 * noise(x * 4.11, y * 4.11);
    };
  }

  /* ---------- 1. Floor ---------- */
  function drawFloor(el) {
    var px = Math.max(1, Math.round(num("--dither-px", 2)));
    var c = rgba(cssVar("--floor-ink"));

    var cw = Math.ceil(el.clientWidth / px), ch = Math.ceil(el.clientHeight / px);
    if (!cw || !ch) return;

    var canvas = el.querySelector("canvas") || el.appendChild(document.createElement("canvas"));
    canvas.width = cw; canvas.height = ch;
    var ctx = canvas.getContext("2d");
    var layer = ctx.createImageData(cw, ch);
    var d = layer.data;
    var fbm = makeNoise(7);
    for (var y = 0; y < ch; y++) {
      var t = y / (ch - 1);
      for (var x = 0; x < cw; x++) {
        // Density ramps from 0 at the top to full at the bottom, and the
        // noise pushes the edge up and down so it reads as organic.
        var n = fbm(x * 0.045, y * 0.09) - 0.5;
        var dens = t * 1.6 - 0.35 + n * 0.9 * (1 - t * 0.7);
        if (dens > threshold(x, y)) {
          var i = (y * cw + x) * 4;
          d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = Math.round(255 * c[3]);
        }
      }
    }
    ctx.putImageData(layer, 0, 0);
  }

  /* ---------- 2. Placeholder tile ---------- */
  function makeTile() {
    var ink = rgba(cssVar("--placeholder-ink") || "rgba(0,0,0,.2)");
    var c = document.createElement("canvas");
    c.width = 8; c.height = 8;
    var ctx = c.getContext("2d");
    var img = ctx.createImageData(8, 8);
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      if (threshold(x, y) < 0.32) {
        var i = (y * 8 + x) * 4;
        img.data[i] = ink[0]; img.data[i + 1] = ink[1]; img.data[i + 2] = ink[2]; img.data[i + 3] = Math.round(255 * ink[3]);
      }
    }
    ctx.putImageData(img, 0, 0);
    root.style.setProperty("--k-dither-tile", "url(" + c.toDataURL() + ")");
  }

  /* ---------- Wiring ---------- */
  makeTile();

  // A ResizeObserver reports each floor once on observe and again whenever
  // its size changes, which covers the first draw and every redraw.
  var floors = document.querySelectorAll(".k-floor");
  if ("ResizeObserver" in window) {
    var ro = new ResizeObserver(function (entries) {
      entries.forEach(function (en) { drawFloor(en.target); });
    });
    floors.forEach(function (el) { ro.observe(el); });
  } else {
    floors.forEach(drawFloor);
  }
})();
