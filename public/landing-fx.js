// Prompt 194 (Impeccable overdrive, second round): three more previews of the landing page at /, to compare.
// Loaded only by /?about&land=d|e|f (scripts/landing.mjs); without it the landing page is unchanged.
//   d · Launch sequence: a pixel mission-control countdown, liftoff, then the hero opens out of THRUST's 8-sided shape.
//       About 4 seconds; any tap, key or scroll skips it. (Plays on every load in the preview; once a visit if picked.)
//   e · Star wordmark: a giant ONE SMALL CLICK made of stars that fly in and assemble; your pointer or finger scatters
//       them and they settle back; now and then OSC-1 flies straight through the letters.
//   f · Launch into the game: point at Start pushing and OSC-1 fires up its engine; click it and a shock wave and a
//       warp jump carry you into /play.
// Everything draws in stepped frames and respects reduced motion (d and f are skipped, e is drawn still).
(function () {
  var mode = document.documentElement.dataset.land;
  if (mode !== "d" && mode !== "e" && mode !== "f") return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = getComputedStyle(document.documentElement);
  var tok = function (name, fallback) {
    return root.getPropertyValue(name).trim() || fallback;
  };
  var C = {
    blue: tok("--space-blue", "#8ccfff"),
    line: tok("--space-line", "#3c5a8e"),
    dim: tok("--space-line-dim", "#1b2a55"),
    orange: tok("--space-orange", "#ffb37a"),
    mars: tok("--space-mars", "#c8743e"),
    text: tok("--space-text", "#eef3ff"),
    soft: tok("--space-text-soft", "#c9d4ee"),
    muted: tok("--space-text-muted", "#a8b6d6"),
    warm: tok("--space-text-warm", "#ffd9a8"),
    deep: tok("--space-3", "#05091a"),
    rim: tok("--thrust-rim", "#b9e2ff"),
    t1: tok("--thrust-1", "#4a8fe0"),
    t3: tok("--thrust-3", "#25599f"),
    sky: tok("--sky-6", "#05091a"),
  };
  var scene = document.querySelector(".land-scene");
  var probe = document.querySelector(".land-scene__probe");

  /** Runs `frame` every `ms` while it returns true; `kick()` starts it again. */
  function stepLoop(ms, frame) {
    var t = 0;
    var run = function () {
      t = frame() ? window.setTimeout(run, ms) : 0;
    };
    return function () {
      if (!t) t = window.setTimeout(run, 0);
    };
  }

  /** An 8-sided outline (THRUST's shape) of half-size h round (x, y), in px squares. */
  function octagon(ctx, x, y, h, px) {
    var c = h * 0.6;
    var pts = [[-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c]];
    for (var i = 0; i < 8; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % 8];
      var n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / px));
      for (var k = 0; k < n; k++) ctx.fillRect(Math.round(x + a[0] + ((b[0] - a[0]) * k) / n - px / 2), Math.round(y + a[1] + ((b[1] - a[1]) * k) / n - px / 2), px, px);
    }
  }

  /** The probe's thruster sheet (5 frames of 64×40), for drawing OSC-1 on a canvas at a whole-number scale. */
  var sheet = new Image();
  sheet.src = "/sprites/thruster-sheet.png";
  function drawProbe(ctx, x, y, scale, frame) {
    if (!sheet.complete || !sheet.naturalWidth) return;
    ctx.drawImage(sheet, (frame % 5) * 64, 0, 64, 40, Math.round(x - 32 * scale), Math.round(y - 20 * scale), 64 * scale, 40 * scale);
  }

  /** A full-screen canvas (1 canvas pixel = 1 CSS pixel). */
  function screenCanvas(cls) {
    var c = document.createElement("canvas");
    c.className = cls;
    c.setAttribute("aria-hidden", "true");
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return { c: c, ctx: ctx };
  }

  /* ------------------------------------------------------------------ D · Launch sequence ------------------------- */
  function launchSequence() {
    if (reduce) return;
    var wrap = document.createElement("div");
    wrap.className = "landfx-intro";
    wrap.setAttribute("aria-hidden", "true");
    var cv = screenCanvas("landfx-intro__canvas");
    wrap.appendChild(cv.c);
    var text = document.createElement("div");
    text.className = "landfx-intro__text";
    wrap.appendChild(text);
    var big = document.createElement("div");
    big.className = "landfx-intro__count";
    wrap.appendChild(big);
    var skip = document.createElement("button");
    skip.type = "button";
    skip.className = "landfx-intro__skip";
    skip.textContent = "Skip";
    wrap.appendChild(skip);
    document.body.appendChild(wrap);

    var ctx = cv.ctx;
    var W = cv.c.width;
    var H = cv.c.height;
    var crew = null;
    fetch("/api/landing", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && typeof d.crew === "number") crew = d.crew; })
      .catch(function () {});
    var lines = function () {
      return ["MISSION CONTROL", "OSC-1 · EARTH TO MARS", crew === null ? "ALL STATIONS GO" : "CREW TODAY: " + crew.toLocaleString("en-GB"), "GO FOR LAUNCH"];
    };
    var stars = [];
    for (var i = 0; i < 110; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, z: 1 + Math.floor(Math.random() * 3) });
    var smoke = [];
    var f = 0;
    var done = false;

    var end = function () {
      if (done) return;
      done = true;
      wrap.remove();
    };
    skip.addEventListener("click", end);
    window.setTimeout(function () {
      ["keydown", "wheel", "pointerdown", "touchmove"].forEach(function (ev) {
        window.addEventListener(ev, function (e) { if (e.target !== skip) end(); }, { once: true, passive: true });
      });
    }, 300);

    var T_TYPE = 20; // the checklist types in
    var T_COUNT = T_TYPE + 21; // 3, 2, 1 (7 frames each)
    var T_LIFT = T_COUNT + 18; // liftoff and the climb
    var T_IRIS = T_LIFT + 9; // the hero opens out of the octagon
    var groundY = Math.round(H * 0.8);
    var padY = groundY - 22;
    var scale = W >= 1024 ? 3 : 2;

    stepLoop(1000 / 15, function () {
      if (done) return false;
      f += 1;
      ctx.fillStyle = C.deep;
      ctx.fillRect(0, 0, W, H);
      var lift = Math.max(0, f - T_COUNT);
      // Stars: still on the pad, streaking down as the camera follows the climb.
      var v = lift > 0 ? Math.min(70, 3 + lift * lift * 0.5) : 0;
      stars.forEach(function (s) {
        var dv = v * (s.z / 3);
        s.y += dv;
        if (s.y > H) { s.y -= H; s.x = Math.random() * W; }
        ctx.fillStyle = s.z === 3 ? C.text : s.z === 2 ? C.blue : C.line;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.z === 3 ? 2 : 1, Math.max(s.z === 3 ? 2 : 1, Math.round(dv * 0.7)));
      });

      // The checklist, three letters a frame, until liftoff.
      if (f <= T_COUNT) {
        var budget = f * 3;
        text.textContent = lines()
          .map(function (l) { var take = Math.max(0, Math.min(l.length, budget)); budget -= l.length; return l.slice(0, take); })
          .filter(Boolean)
          .join("\n");
      } else text.textContent = "";

      // T-3, T-2, T-1, then LIFTOFF for half a second.
      var label = "";
      if (f > T_TYPE && f <= T_COUNT) label = String(3 - Math.floor((f - T_TYPE - 1) / 7));
      else if (lift > 0 && lift <= 8) label = "LIFTOFF";
      if (big.textContent !== label) {
        big.textContent = label;
        big.classList.remove("is-pop");
        void big.offsetWidth;
        if (label) big.classList.add("is-pop");
      }

      // The pad falls away below as OSC-1 climbs; the camera keeps it a little above the middle.
      var rise = lift > 0 ? Math.min(lift * lift * 2.2, H * 0.32) : 0;
      var py = padY - rise;
      var gy = groundY + (lift > 0 ? Math.round(lift * lift * 3) : 0);
      if (gy < H) {
        ctx.fillStyle = C.dim;
        ctx.fillRect(0, gy, W, H - gy);
        ctx.fillStyle = C.line;
        for (var x = 0; x < W; x += 8) ctx.fillRect(x, gy, 4, 2);
        ctx.fillStyle = C.t3;
        ctx.fillRect(Math.round(W / 2 - 40), gy - 6, 80, 6);
      }
      wrap.style.translate = lift > 0 && lift < 12 ? ((f % 2) * 4 - 2) + "px 0" : "";
      // The engine flickers on in the last second of the count and roars from liftoff.
      var flame = lift > 0 ? 40 + (f % 2) * 20 + Math.min(110, lift * 9) : f > T_COUNT - 7 && f % 2 ? 10 : 0;
      for (var k = 0; k < flame; k += 4) {
        var w = Math.max(2, scale * 8 - Math.floor(k / 12) * 2 + (f % 2) * 2);
        ctx.fillStyle = k < 8 ? C.rim : k < 30 ? C.warm : k < 64 ? C.orange : C.mars;
        ctx.fillRect(Math.round(W / 2 - w / 2), Math.round(py + 10 * scale + k), w, 4);
      }
      if (lift > 0 && lift < 14) for (var s = 0; s < 7; s++) smoke.push({ x: W / 2 + (Math.random() - 0.5) * 30, y: gy - 6, vx: (Math.random() - 0.5) * 26, r: 4, life: 9 });
      smoke = smoke.filter(function (p) {
        p.x += p.vx;
        p.y += lift * 3;
        p.r += 3;
        p.life -= 1;
        if (p.life <= 0 || p.y - p.r > H) return false;
        ctx.fillStyle = p.life > 6 ? C.text : p.life > 3 ? C.soft : C.muted;
        ctx.fillRect(Math.round(p.x - p.r), Math.round(p.y - p.r / 2), p.r * 2, p.r);
        return true;
      });
      drawProbe(ctx, W / 2, py, scale, f);

      // The hero opens out of an 8-sided hole that grows from the middle, rimmed in THRUST's light blue.
      if (f > T_LIFT) {
        var t = (f - T_LIFT) / (T_IRIS - T_LIFT);
        var r = Math.round(t * t * Math.hypot(W, H) * 0.62);
        var cx = W / 2;
        var cy = H / 2;
        var c = r * 0.6;
        var hole = [[cx - r + c, cy - r], [cx + r - c, cy - r], [cx + r, cy - r + c], [cx + r, cy + r - c], [cx + r - c, cy + r], [cx - r + c, cy + r], [cx - r, cy + r - c], [cx - r, cy - r + c]];
        var px = function (p) { return Math.round(p[0]) + "px " + Math.round(p[1]) + "px"; };
        wrap.style.clipPath = "polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, " + hole.map(px).join(", ") + ", " + px(hole[0]) + ")";
        ctx.fillStyle = C.rim;
        octagon(ctx, cx, cy, r + 4, 6);
        ctx.fillStyle = C.t1;
        octagon(ctx, cx, cy, r + 12, 4);
      }
      if (f > T_IRIS) {
        end();
        return false;
      }
      return true;
    })();
  }
  /* ------------------------------------------------------------------ E · Star wordmark --------------------------- */
  function starWordmark() {
    var cv = document.createElement("canvas");
    cv.className = "landfx-word";
    cv.setAttribute("aria-hidden", "true");
    scene.appendChild(cv);
    var ctx = cv.getContext("2d");
    var stars = [];
    var W = 0;
    var H = 0;
    var cell = 4;
    var pointer = null;
    var fly = null; // OSC-1 crossing through the letters
    var nextFly = 70;
    var f = 0;
    var palette = [C.text, C.text, C.soft, C.blue];

    /** Lays the words out as a grid of star cells, sampled from Pixelify Sans drawn off screen. */
    var build = function () {
      W = cv.width = scene.clientWidth;
      H = cv.height = scene.clientHeight;
      ctx.imageSmoothingEnabled = false;
      var wide = W >= 1024;
      cell = wide ? 6 : 4;
      var rows = wide ? [["ONE SMALL ", "CLICK"]] : [["ONE SMALL", ""], ["", "CLICK"]];
      var maxW = wide ? Math.min(980, W - 340) : W - 28;
      var off = document.createElement("canvas");
      var o = off.getContext("2d");
      var fs = 100;
      o.font = "600 " + fs + 'px "Pixelify Sans"';
      var widest = Math.max.apply(null, rows.map(function (r) { return o.measureText(r[0] + r[1]).width; }));
      fs = Math.floor((fs * maxW) / widest / cell) * cell;
      var lineH = Math.round(fs * 1.05);
      off.width = Math.ceil(maxW + cell * 4);
      off.height = lineH * rows.length + cell * 2;
      o.font = "600 " + fs + 'px "Pixelify Sans"';
      o.textBaseline = "top";
      rows.forEach(function (r, i) {
        var total = o.measureText(r[0] + r[1]).width;
        var x0 = (off.width - total) / 2;
        o.fillStyle = "#fff";
        o.fillText(r[0], x0, i * lineH);
        var split = x0 + o.measureText(r[0]).width;
        if (r[1]) {
          o.fillStyle = "#f00";
          o.fillText(r[1], split, i * lineH);
        }
      });
      var img = o.getImageData(0, 0, off.width, off.height).data;
      var left = Math.round((W - off.width) / 2);
      var top = wide ? 42 : 16;
      var old = stars;
      stars = [];
      for (var y = 0; y < off.height; y += cell) {
        for (var x = 0; x < off.width; x += cell) {
          var p = ((y + (cell >> 1)) * off.width + x + (cell >> 1)) * 4;
          if (y + (cell >> 1) >= off.height || x + (cell >> 1) >= off.width || !(img[p + 3] >= 128)) continue;
          var orange = img[p + 1] < 100; // the red pass marks CLICK
          var prev = old[stars.length];
          stars.push({
            tx: left + x, ty: top + y,
            x: prev ? prev.x : Math.random() * W, y: prev ? prev.y : Math.random() * H,
            vx: 0, vy: 0,
            col: orange ? (Math.random() < 0.2 ? C.warm : C.orange) : palette[Math.floor(Math.random() * palette.length)],
          });
        }
      }
      if (reduce) stars.forEach(function (s) { s.x = s.tx; s.y = s.ty; });
    };

    var draw = function () {
      ctx.clearRect(0, 0, W, H);
      var sz = cell - 1;
      stars.forEach(function (s) {
        var tw = !reduce && Math.random() < 0.006;
        ctx.fillStyle = tw ? C.rim : s.col;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
      });
    };

    var push = function (px, py, R, k) {
      stars.forEach(function (s) {
        var dx = s.x - px;
        var dy = s.y - py;
        var d2 = dx * dx + dy * dy;
        if (d2 > R * R || d2 === 0) return;
        var d = Math.sqrt(d2);
        var force = ((R - d) / R) * k;
        s.vx += (dx / d) * force;
        s.vy += (dy / d) * force;
      });
    };

    var step = function () {
      f += 1;
      if (pointer) push(pointer.x, pointer.y, W >= 1024 ? 70 : 46, 9);
      // OSC-1's pass through the letters, every eight seconds or so, left to right along the middle of the words.
      if (!fly && f >= nextFly && stars.length) {
        var ys = stars.map(function (s) { return s.ty; });
        var mid = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
        fly = { x: -80, y: mid + (W >= 1024 ? 0 : (Math.random() < 0.5 ? -24 : 24)), v: W / 34 };
      }
      stars.forEach(function (s) {
        s.vx += (s.tx - s.x) * 0.12;
        s.vy += (s.ty - s.y) * 0.12;
        s.vx *= 0.72;
        s.vy *= 0.72;
        s.x += s.vx;
        s.y += s.vy;
      });
      draw();
      if (fly) {
        fly.x += fly.v;
        push(fly.x, fly.y, W >= 1024 ? 54 : 36, 14);
        // Exhaust behind it.
        for (var k = 0; k < 6; k++) {
          ctx.fillStyle = k < 2 ? C.rim : k < 4 ? C.t1 : C.t3;
          ctx.fillRect(Math.round(fly.x - 40 - k * 10 - Math.random() * 6), Math.round(fly.y + (Math.random() - 0.5) * 8), 4, 4);
        }
        drawProbe(ctx, fly.x, fly.y, W >= 1024 ? 2 : 1, f);
        if (fly.x > W + 80) {
          fly = null;
          nextFly = f + 90 + Math.round(Math.random() * 40);
        }
      }
      return true;
    };

    var started = false;
    var go = function () {
      build();
      if (reduce) {
        draw();
        return;
      }
      if (started) return;
      started = true;
      // 20 fps while the hero is on screen; idle otherwise.
      stepLoop(50, function () {
        if (document.hidden || scene.getBoundingClientRect().bottom < 0) return true;
        return step();
      })();
    };
    var ready = document.fonts && document.fonts.load ? document.fonts.load('600 40px "Pixelify Sans"') : Promise.resolve();
    ready.then(go, go);
    window.addEventListener("resize", function () { if (W !== scene.clientWidth) build(); });

    var at = function (e) {
      var r = scene.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    scene.addEventListener("pointermove", at);
    scene.addEventListener("pointerdown", at);
    scene.addEventListener("pointerleave", function () { pointer = null; });
    scene.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") pointer = null; });
  }
  /* ------------------------------------------------------------------ F · Launch into the game -------------------- */
  function launchIntoGame() {
    // Engine ready: pointing at (or focusing) a Start pushing button lights OSC-1's engine in the hero.
    var cv = document.createElement("canvas");
    cv.className = "landfx-engine";
    cv.setAttribute("aria-hidden", "true");
    scene.insertBefore(cv, probe);
    var ctx = cv.getContext("2d");
    var bits = [];
    var ready = false;
    var f = 0;
    var fit = function () {
      cv.width = scene.clientWidth;
      cv.height = scene.clientHeight;
      ctx.imageSmoothingEnabled = false;
    };
    fit();
    window.addEventListener("resize", fit);
    var kick = stepLoop(1000 / 12, function () {
      f += 1;
      ctx.clearRect(0, 0, cv.width, cv.height);
      var s = scene.getBoundingClientRect();
      var p = probe.getBoundingClientRect();
      var ex = p.left - s.left + p.width * 0.12;
      var ey = p.top - s.top + p.height * 0.62;
      if (ready) for (var i = 0; i < 8; i++) bits.push({ x: ex, y: ey + (Math.random() - 0.5) * 8, vx: -5 - Math.random() * 10, vy: (Math.random() - 0.5) * 3, life: 5 + Math.round(Math.random() * 4), s: Math.random() < 0.4 ? 6 : 4 });
      bits = bits.filter(function (b) {
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 1;
        if (b.life <= 0) return false;
        ctx.fillStyle = b.life > 5 ? C.warm : b.life > 3 ? C.orange : C.mars;
        ctx.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s);
        return true;
      });
      if (ready && f % 6 < 3) {
        // A small ring pulses round the probe while it waits for you.
        ctx.fillStyle = f % 6 === 0 ? C.rim : C.t1;
        octagon(ctx, p.left - s.left + p.width / 2, p.top - s.top + p.height / 2, p.width * 0.5 + (f % 6) * 5, 2);
      }
      return ready || bits.length > 0;
    });
    var setReady = function (on) {
      ready = on && !reduce;
      probe.classList.toggle("landfx-ready", ready);
      if (ready) kick();
    };

    var launching = false;
    var launch = function (from, href) {
      launching = true;
      setReady(true);
      var sc = screenCanvas("landfx-launch");
      document.body.appendChild(sc.c);
      var x = sc.ctx;
      var W = sc.c.width;
      var H = sc.c.height;
      var cx = from.left + from.width / 2;
      var cy = from.top + from.height / 2;
      var far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
      var warp = [];
      var n = 0;
      var FR = 16; // frames, at 20 fps: 0.8 s
      document.documentElement.classList.add("landfx-launching");
      stepLoop(50, function () {
        n += 1;
        x.clearRect(0, 0, W, H);
        var t = n / FR;
        // The sky closes in behind the shock waves, darker every frame.
        x.globalAlpha = Math.min(1, Math.max(0, (t - 0.25) * 1.6));
        x.fillStyle = C.sky;
        x.fillRect(0, 0, W, H);
        x.globalAlpha = 1;
        // Warp lines from the middle of the screen, longer and faster each frame.
        for (var i = 0; i < 10 + n * 3; i++) {
          var a = Math.random() * Math.PI * 2;
          warp.push({ a: a, r: 20 + Math.random() * 60, v: 30 + n * 8 });
        }
        warp = warp.filter(function (w) {
          w.r += w.v;
          if (w.r > Math.hypot(W, H)) return false;
          var len = Math.min(140, w.v * 1.4);
          for (var d = 0; d < len; d += 6) {
            x.fillStyle = d < 12 ? C.text : C.blue;
            x.fillRect(Math.round(W / 2 + Math.cos(w.a) * (w.r - d)), Math.round(H / 2 + Math.sin(w.a) * (w.r - d)), 3, 3);
          }
          return true;
        });
        // Three 8-sided shock waves out of the button.
        for (var k = 0; k < 3; k++) {
          var tk = t - k * 0.12;
          if (tk <= 0) continue;
          x.fillStyle = k === 0 ? C.rim : k === 1 ? C.t1 : C.orange;
          octagon(x, cx, cy, Math.round(from.height / 2 + tk * tk * far * 1.3), k === 0 ? 8 : 5);
        }
        if (n === 1) {
          x.fillStyle = C.rim;
          x.fillRect(from.left - 6, from.top - 6, from.width + 12, from.height + 12);
        }
        if (n >= FR) {
          window.location.href = href;
          return false;
        }
        return true;
      })();
      // Coming back to this page (the back button): clear the launch.
      window.addEventListener("pageshow", function () {
        sc.c.remove();
        launching = false;
        document.documentElement.classList.remove("landfx-launching");
        setReady(false);
      }, { once: true });
    };

    Array.prototype.forEach.call(document.querySelectorAll("a.land-cta"), function (a) {
      a.addEventListener("pointerenter", function () { setReady(true); });
      a.addEventListener("pointerleave", function () { if (!launching) setReady(false); });
      a.addEventListener("focus", function () { setReady(true); });
      a.addEventListener("blur", function () { if (!launching) setReady(false); });
      a.addEventListener("click", function (e) {
        // A plain click only; new tabs, new windows and reduced motion go straight there.
        if (reduce || launching || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        launch(a.getBoundingClientRect(), a.href);
      });
    });
  }

  if (mode === "d") launchSequence();
  if (mode === "e") starWordmark();
  if (mode === "f") launchIntoGame();
})();
