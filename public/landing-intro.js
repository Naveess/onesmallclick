// Prompt 195: the launch sequence that opens the landing page at / (picked from the prompt 194 previews).
// A pixel mission-control checklist with the real crew count, T-3, 2, 1, liftoff, then the hero opens out of
// THRUST's 8-sided shape. About 4 seconds; Skip, any key, tap, wheel or scroll ends it.
// scripts/landing.mjs decides whether it plays (once a visit, never with reduced motion; ?intro replays it) and
// loads this file only then. Styles: src/content/landing.css ("Launch sequence").
(function () {
  if (!document.documentElement.dataset.intro) return;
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

  /**
   * Prompt 198: draws in step with the screen (requestAnimationFrame), at most 30 times a second. `frame(f, dt)`
   * gets the time in beats of 1/15 s (the timeline below is written in beats, so it lasts the same at any rate) and
   * the beats since the last draw; it returns false to stop.
   */
  var BEAT = 1000 / 15;
  var DRAW = 1000 / 30;
  function beatLoop(frame) {
    var start = 0;
    var last = 0;
    var run = function (now) {
      if (!start) start = last = now - DRAW;
      // A frame or two of slack, so a 60 Hz screen draws every other refresh instead of drifting.
      if (now - last < DRAW - 4) return window.requestAnimationFrame(run);
      var dt = Math.min(now - last, 100) / BEAT;
      last = now;
      if (frame((now - start) / BEAT, dt)) window.requestAnimationFrame(run);
    };
    window.requestAnimationFrame(run);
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
    // The overlay now covers the page, so the page can stop hiding (scripts/landing.mjs hid it to avoid a flash).
    delete document.documentElement.dataset.intro;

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

    // Motion (stars, the climb, smoke, the opening) uses the smooth clock f; the retro bits (typing, the count,
    // the engine flicker, the shake, the probe's sprite) still change on the 15-a-second tick, `tick`.
    beatLoop(function (f, dt) {
      if (done) return false;
      var tick = Math.floor(f);
      ctx.fillStyle = C.deep;
      ctx.fillRect(0, 0, W, H);
      var lift = Math.max(0, f - T_COUNT);
      // Stars: still on the pad, streaking down as the camera follows the climb.
      var v = lift > 0 ? Math.min(70, 3 + lift * lift * 0.5) : 0;
      stars.forEach(function (s) {
        var dv = v * (s.z / 3);
        s.y += dv * dt;
        if (s.y > H) { s.y -= H; s.x = Math.random() * W; }
        ctx.fillStyle = s.z === 3 ? C.text : s.z === 2 ? C.blue : C.line;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.z === 3 ? 2 : 1, Math.max(s.z === 3 ? 2 : 1, Math.round(dv * 0.7)));
      });

      // The checklist, three letters a frame, until liftoff.
      if (f <= T_COUNT) {
        var budget = tick * 3;
        text.textContent = lines()
          .map(function (l) { var take = Math.max(0, Math.min(l.length, budget)); budget -= l.length; return l.slice(0, take); })
          .filter(Boolean)
          .join("\n");
      } else text.textContent = "";

      // T-3, T-2, T-1, then LIFTOFF for half a second.
      var label = "";
      if (f > T_TYPE && f <= T_COUNT) label = String(3 - Math.floor((tick - T_TYPE - 1) / 7));
      else if (lift > 0 && lift <= 8) label = "LIFTOFF";
      if (big.textContent !== label) {
        big.textContent = label;
        big.classList.remove("is-pop");
        void big.offsetWidth;
        big.classList.toggle("is-word", label.length > 1);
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
      wrap.style.translate = lift > 0 && lift < 12 ? ((tick % 2) * 4 - 2) + "px 0" : "";
      // The engine flickers on in the last second of the count and roars from liftoff.
      var flame = lift > 0 ? 40 + (tick % 2) * 20 + Math.min(110, lift * 9) : f > T_COUNT - 7 && tick % 2 ? 10 : 0;
      for (var k = 0; k < flame; k += 4) {
        var w = Math.max(2, scale * 8 - Math.floor(k / 12) * 2 + (tick % 2) * 2);
        ctx.fillStyle = k < 8 ? C.rim : k < 30 ? C.warm : k < 64 ? C.orange : C.mars;
        ctx.fillRect(Math.round(W / 2 - w / 2), Math.round(py + 10 * scale + k), w, 4);
      }
      if (lift > 0 && lift < 14) for (var s = 0, n = Math.round(7 * dt); s < n; s++) smoke.push({ x: W / 2 + (Math.random() - 0.5) * 30, y: gy - 6, vx: (Math.random() - 0.5) * 26, r: 4, life: 9 });
      smoke = smoke.filter(function (p) {
        p.x += p.vx * dt;
        p.y += lift * 3 * dt;
        p.r += 3 * dt;
        p.life -= dt;
        if (p.life <= 0 || p.y - p.r > H) return false;
        ctx.fillStyle = p.life > 6 ? C.text : p.life > 3 ? C.soft : C.muted;
        ctx.fillRect(Math.round(p.x - p.r), Math.round(p.y - p.r / 2), Math.round(p.r * 2), Math.round(p.r));
        return true;
      });
      drawProbe(ctx, W / 2, py, scale, tick);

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
    });
  }

  launchSequence();
})();
