// Prompt 193 (Impeccable overdrive): three previews of the landing page at /, to compare side by side.
// Loaded only by /?about&land=a|b|c (scripts/landing.mjs); without it the landing page is unchanged.
//   a · Try THRUST: tap OSC-1 in the hero for a practice push (a surge, a shock ring, "+4 km", the stars speed up);
//       after five taps Start pushing lights up as "Make it count".
//   b · The page is the flight: scrolling flies OSC-1 out of the hero towards Mars, then along a mission rail of the
//       Grand Tour (the left margin on wide screens, a strip along the bottom on phones) to "The probe is waiting".
//   c · Live mission control: the live line becomes a readout; the km to Mars counts down at today's pace in rolling
//       digits, and pulses run up the trail into OSC-1 as often as the crew is pushing. Real numbers only.
// Everything draws in stepped frames (12 fps) and respects reduced motion. Styles: src/content/landing.css.
(function () {
  var mode = document.documentElement.dataset.land;
  if (mode !== "a" && mode !== "b" && mode !== "c") return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FPS = 12;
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
    origin: tok("--space-origin", "#2b5a8f"),
    rim: tok("--thrust-rim", "#b9e2ff"),
    t1: tok("--thrust-1", "#4a8fe0"),
    t3: tok("--thrust-3", "#25599f"),
  };
  var scene = document.querySelector(".land-scene");
  var probe = document.querySelector(".land-scene__probe");

  /** A canvas over the hero scene, under the probe, at the scene's size (1 canvas pixel = 1 CSS pixel). */
  function sceneCanvas() {
    var c = document.createElement("canvas");
    c.className = "landfx-canvas";
    c.setAttribute("aria-hidden", "true");
    scene.insertBefore(c, document.querySelector(".land-scene__mars"));
    var fit = function () {
      c.width = scene.clientWidth;
      c.height = scene.clientHeight;
    };
    fit();
    window.addEventListener("resize", fit);
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }

  /** Runs `frame` at 12 fps while it returns true; `kick()` starts it again. */
  function stepLoop(frame) {
    var t = 0;
    var run = function () {
      t = frame() ? window.setTimeout(run, 1000 / FPS) : 0;
    };
    return function () {
      if (!t) t = window.setTimeout(run, 0);
    };
  }

  /** The probe's box and its engine (the left middle) in scene pixels. */
  function probeAt() {
    var s = scene.getBoundingClientRect();
    var p = probe.getBoundingClientRect();
    return { x: p.left - s.left, y: p.top - s.top, w: p.width, h: p.height, ex: p.left - s.left + 4, ey: p.top - s.top + p.height * 0.55 };
  }

  /** A stepped pixel ring of radius r. */
  function ring(ctx, x, y, r, px) {
    var n = Math.max(8, Math.round((r * 6.28) / (px + 2)));
    for (var k = 0; k < n; k++) {
      var a = (k / n) * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(a) * r - px / 2), Math.round(y + Math.sin(a) * r - px / 2), px, px);
    }
  }

  /* ------------------------------------------------------------------ A · Try THRUST ------------------------------ */
  function tryThrust() {
    var KM = 4; // a new player's push per tap
    var heat = 0;
    var last = performance.now();
    var taps = 0;
    var rings = [];
    var bits = [];
    var warp = [];
    var ctx = reduce ? null : sceneCanvas();
    var stars = Array.prototype.slice.call(document.querySelectorAll(".land-scene__stars"));

    // The probe becomes a button (a 64px+ target over the sprite), with a hint under it.
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "landfx-tap";
    btn.setAttribute("aria-label", "Push OSC-1 (practice)");
    scene.appendChild(btn);
    var hint = document.createElement("span");
    hint.className = "land-scene__tag landfx-hint";
    hint.setAttribute("aria-hidden", "true");
    hint.textContent = "Tap to push";
    scene.appendChild(hint);
    var place = function () {
      var p = probeAt();
      btn.style.left = Math.round(p.x - 10) + "px";
      btn.style.top = Math.round(p.y + p.h / 2 - Math.max(32, p.h / 2 + 10)) + "px";
      btn.style.width = Math.round(p.w + 20) + "px";
      btn.style.height = Math.round(Math.max(64, p.h + 20)) + "px";
      hint.style.left = Math.round(p.x + p.w / 2) + "px";
      hint.style.top = Math.round(p.y + p.h + 10) + "px";
    };
    place();
    window.addEventListener("resize", place);

    var cool = function () {
      var now = performance.now();
      heat = Math.max(0, heat - ((now - last) / 1000) * 0.5);
      last = now;
      return heat;
    };
    var setStars = function (h) {
      stars.forEach(function (el) {
        el.getAnimations().forEach(function (a) {
          a.playbackRate = 1 + 9 * h;
        });
      });
    };

    var kick = stepLoop(function () {
      var h = cool();
      setStars(h);
      if (!ctx) return h > 0;
      var w = ctx.canvas.width;
      var hh = ctx.canvas.height;
      ctx.clearRect(0, 0, w, hh);
      var p = probeAt();
      // Warp lines rush past behind the probe while it's hot.
      if (h > 0.25) for (var i = 0; i < Math.round(h * 4); i++) warp.push({ x: w + Math.random() * 40, y: Math.random() * hh, len: 12 + Math.random() * 40 * h, v: 30 + 60 * h });
      warp = warp.filter(function (l) {
        l.x -= l.v;
        if (l.x + l.len < 0) return false;
        ctx.fillStyle = l.len > 30 ? C.blue : C.line;
        ctx.fillRect(Math.round(l.x), Math.round(l.y), Math.round(l.len), 2);
        return true;
      });
      // Exhaust from the engine, then the shock rings.
      bits = bits.filter(function (b) {
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 1;
        if (b.life <= 0) return false;
        ctx.fillStyle = b.life > 4 ? C.rim : b.life > 2 ? C.t1 : C.t3;
        ctx.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s);
        return true;
      });
      rings = rings.filter(function (r) {
        if (r.step > 4) return false;
        ctx.fillStyle = r.step < 2 ? C.rim : C.t1;
        ring(ctx, p.x + p.w / 2, p.y + p.h / 2, p.w * 0.45 + r.step * 9, r.step < 2 ? 3 : 2);
        r.step += 1;
        return true;
      });
      return h > 0 || bits.length > 0 || rings.length > 0 || warp.length > 0;
    });

    var pop = function () {
      var p = probeAt();
      var t = document.createElement("span");
      t.className = "landfx-pop";
      t.textContent = "+" + KM + " km";
      t.style.left = Math.round(p.x + p.w + 26 + Math.random() * 16) + "px";
      t.style.top = Math.round(p.y + (Math.random() - 0.5) * 10) + "px";
      scene.appendChild(t);
      if (reduce) {
        window.setTimeout(function () { t.remove(); }, 700);
        return;
      }
      t.animate(
        [
          { transform: "translate(-50%, 0)", opacity: 1 },
          { transform: "translate(-50%, -36px)", opacity: 0 },
        ],
        { duration: 800, easing: "steps(8)" },
      ).onfinish = function () { t.remove(); };
    };

    var cta = document.getElementById("start");
    var hot = function () {
      if (!cta || cta.classList.contains("landfx-hot")) return;
      cta.classList.add("landfx-hot");
      var label = cta.querySelector("span");
      if (label) label.textContent = "Make it count";
      var note = document.createElement("p");
      note.className = "landfx-note";
      note.setAttribute("role", "status");
      note.textContent = "Those were practice taps. In the game, every tap moves OSC-1.";
      cta.parentElement.insertAdjacentElement("afterend", note);
      hint.textContent = "Keep going";
    };

    btn.addEventListener("click", function () {
      cool();
      heat = Math.min(1, heat + 0.16);
      taps += 1;
      pop();
      if (taps >= 5) hot();
      if (!reduce) {
        var p = probeAt();
        rings.push({ step: 0 });
        for (var i = 0; i < 10 + Math.round(10 * heat); i++) {
          bits.push({ x: p.ex, y: p.ey + (Math.random() - 0.5) * 8, vx: -3 - Math.random() * 8 * (1 + heat), vy: (Math.random() - 0.5) * 4, s: Math.random() < 0.3 ? 4 : 2, life: 4 + Math.round(Math.random() * 4) });
        }
        // The surge: forward along the path, deeper when hot, then back in steps.
        var d = Math.round(6 + 10 * heat);
        probe.animate(
          [{ translate: "0 0" }, { translate: d + "px " + -Math.round(d / 4) + "px" }, { translate: "0 0" }],
          { duration: 420, easing: "steps(6, end)" },
        );
      }
      kick();
    });
  }

  /* ------------------------------------------------------------------ C · Live mission control -------------------- */
  function liveControl() {
    var mi = false;
    try { mi = localStorage.getItem("osc-units") === "mi"; } catch (e) {}
    var unit = mi ? "mi" : "km";
    var per = mi ? 1.609344 : 1;
    var gb = function (n) { return Math.max(0, Math.round(n)).toLocaleString("en-GB"); };
    var live = document.getElementById("land-live");
    var base = null; // { km, at, speed (km a second) }
    var crew = 0;

    // The readout: To <dest> (rolling digits), crew today, arriving about. Built once real numbers arrive.
    var box = document.createElement("div");
    box.className = "landfx-readout";
    box.hidden = true;
    box.innerHTML =
      '<div class="landfx-readout__cell landfx-readout__cell--km"><span class="landfx-readout__label"><span class="land-live__dot" aria-hidden="true"></span><span id="landfx-to">To Mars</span></span>' +
      '<span class="landfx-readout__km"><span class="landfx-odo" id="landfx-odo" aria-hidden="true"></span><span class="landfx-readout__unit">' + unit + "</span></span>" +
      '<span class="visually-hidden" id="landfx-km-text"></span></div>' +
      '<div class="landfx-readout__cell"><span class="landfx-readout__label">Crew today</span><span class="landfx-readout__value" id="landfx-crew"></span></div>' +
      '<div class="landfx-readout__cell" id="landfx-eta-cell"><span class="landfx-readout__label">Arriving about</span><span class="landfx-readout__value landfx-readout__value--date" id="landfx-eta"></span></div>';
    live.insertAdjacentElement("afterend", box);
    var odo = document.getElementById("landfx-odo");
    var cells = [];

    /** Shows `text` in the odometer: each changed character rolls in from above, in steps. */
    var show = function (text) {
      while (cells.length < text.length) {
        var s = document.createElement("span");
        s.className = "landfx-odo__ch";
        s.appendChild(document.createElement("span"));
        odo.insertBefore(s, odo.firstChild);
        cells.unshift(s);
      }
      while (cells.length > text.length) odo.removeChild(cells.shift());
      for (var i = 0; i < text.length; i++) {
        var ch = text.charAt(i);
        var el = cells[i];
        var inner = el.firstChild;
        if (inner.textContent === ch) continue;
        inner.textContent = ch;
        el.classList.toggle("is-sep", ch === ",");
        if (!reduce && el.dataset.seen) {
          inner.classList.remove("is-roll");
          void inner.offsetWidth;
          inner.classList.add("is-roll");
        }
        el.dataset.seen = "1";
      }
    };
    var now = function () {
      if (!base) return 0;
      return base.km - (base.speed * (Date.now() - base.at)) / 1000;
    };
    var tick = function () {
      if (!base) return;
      show(gb(now() / per));
    };
    var load = function () {
      fetch("/api/landing", { headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then(function (d) {
          if (typeof d.crew !== "number" || typeof d.toGoKm !== "number" || !d.dest) return;
          crew = d.crew;
          // Today's pace, from the same arrival estimate the game shows: km to go over the time left.
          var left = d.arrivalAt ? (d.arrivalAt - Date.now()) / 1000 : 0;
          base = { km: d.toGoKm, at: Date.now(), speed: left > 0 ? d.toGoKm / left : 0 };
          document.getElementById("landfx-to").textContent = "To " + d.dest;
          document.getElementById("landfx-crew").textContent = gb(d.crew);
          document.getElementById("landfx-km-text").textContent = gb(d.toGoKm / per) + " " + unit + " to " + d.dest;
          var eta = document.getElementById("landfx-eta-cell");
          if (d.arrivalAt) {
            document.getElementById("landfx-eta").textContent = new Date(d.arrivalAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
            eta.hidden = false;
          } else eta.hidden = true;
          box.classList.toggle("no-eta", !d.arrivalAt);
          tick();
          box.hidden = false;
          live.classList.add("landfx-replaced");
          if (!reduce) startPulses();
        })
        .catch(function () {});
    };
    load();
    window.setInterval(load, 60000);
    window.setInterval(tick, reduce ? 5000 : 250);

    // Pulses run up the trail into OSC-1: about one every 2 s for a lone player, up to 6 a second for a big crew.
    var started = false;
    function startPulses() {
      if (started) return;
      started = true;
      var ctx = sceneCanvas();
      var pulses = [];
      var flashes = [];
      var acc = 0;
      var trail = function () {
        var paths = document.querySelectorAll(".land-scene__trail");
        for (var i = 0; i < paths.length; i++) if (paths[i].getBoundingClientRect().width > 0) return paths[i];
        return null;
      };
      var STEPS = 14;
      var kick = stepLoop(function () {
        var p = trail();
        if (!p || document.hidden || scene.getBoundingClientRect().bottom < 0) return true;
        var svg = p.ownerSVGElement;
        var vb = svg.viewBox.baseVal;
        var sx = ctx.canvas.width / vb.width;
        var sy = ctx.canvas.height / vb.height;
        var len = p.getTotalLength();
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        acc += Math.min(6, 0.8 + crew * 0.25) / FPS;
        while (acc >= 1 && pulses.length < 24) {
          acc -= 1;
          pulses.push({ step: 0 });
        }
        pulses = pulses.filter(function (u) {
          u.step += 1;
          if (u.step > STEPS) {
            flashes.push({ step: 0 });
            return false;
          }
          for (var k = 3; k >= 0; k--) {
            var t = Math.max(0, u.step - k * 0.6) / STEPS;
            var pt = p.getPointAtLength(t * len);
            var sz = k === 0 ? 6 : k === 1 ? 4 : 2;
            var x = Math.round(pt.x * sx);
            var y = Math.round(pt.y * sy);
            if (k === 0) {
              ctx.globalAlpha = 0.35;
              ctx.fillStyle = C.blue;
              ctx.fillRect(x - 7, y - 7, 14, 14);
              ctx.globalAlpha = 1;
            }
            ctx.fillStyle = k === 0 ? C.text : k === 1 ? C.rim : k === 2 ? C.blue : C.line;
            ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
          }
          return true;
        });
        var pa = probeAt();
        flashes = flashes.filter(function (f) {
          if (f.step > 2) return false;
          ctx.fillStyle = f.step === 0 ? C.rim : C.t1;
          var d = 3 + f.step * 4;
          ctx.fillRect(Math.round(pa.ex - d), Math.round(pa.ey - 1), d * 2, 2);
          ctx.fillRect(Math.round(pa.ex - 1), Math.round(pa.ey - d), 2, d * 2);
          f.step += 1;
          return true;
        });
        return true; // runs while the page is open; stepLoop stops nothing else
      });
      kick();
    }
  }

  /* ------------------------------------------------------------------ B · The page is the flight ------------------ */
  function pageFlight() {
    // The Grand Tour's stops, each pinned to the part of the page where OSC-1 reaches it.
    var STOPS = [
      { name: "Earth", at: function () { return 0; }, draw: "earth" },
      { name: "Mars", at: function () { return top(".land-under"); }, draw: "mars" },
      { name: "Ceres or Vesta", at: function () { return top("#land-how"); }, draw: "rocks" },
      { name: "Jupiter", at: function () { return top("#land-mission"); }, draw: "jupiter" },
      { name: "Saturn", at: function () { return top("#land-tour"); }, draw: "saturn" },
      { name: "Uranus, Neptune, Pluto", at: function () { return top("#land-space"); }, draw: "outer" },
      { name: "The heliopause", at: function () { return top(".land-end") + 120; }, draw: "edge" },
    ];
    function top(sel) {
      var el = document.querySelector(sel);
      return el ? el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.55 : 0;
    }
    var wide = function () { return window.innerWidth >= 1280; };

    var c = document.createElement("canvas");
    c.className = "landfx-rail";
    c.setAttribute("aria-hidden", "true");
    document.body.appendChild(c);
    var label = document.createElement("p");
    label.className = "landfx-rail__label";
    label.setAttribute("aria-hidden", "true");
    document.body.appendChild(label);
    document.documentElement.classList.add("landfx-has-rail");
    var ctx = c.getContext("2d");
    var marks = []; // the scroll position of each stop
    var size = function () {
      var w = wide();
      var gutter = Math.floor((window.innerWidth - Math.min(window.innerWidth - 64, 1200)) / 2);
      var k = w ? 2 : 1;
      c.width = Math.floor((w ? gutter : window.innerWidth) / k);
      c.height = Math.floor((w ? window.innerHeight : 48) / k);
      c.style.width = c.width * k + "px";
      c.style.height = c.height * k + "px";
      c.classList.toggle("is-wide", w);
      label.classList.toggle("is-wide", w);
      // Each stop at least 40px after the last, and the last one reachable (no further than the page scrolls).
      var maxY = document.documentElement.scrollHeight - window.innerHeight;
      marks = STOPS.map(function (s) { return Math.max(0, s.at()); });
      marks[marks.length - 1] = Math.min(marks[marks.length - 1], maxY - 4);
      for (var i = marks.length - 2; i > 0; i--) marks[i] = Math.min(marks[i], marks[i + 1] - 40);
      ctx.imageSmoothingEnabled = false;
    };
    size();
    window.addEventListener("resize", size);
    window.addEventListener("load", size);

    /** Where along the rail (0..1) OSC-1 is for this scroll position, and the last stop it reached. */
    var along = function (y) {
      var n = STOPS.length - 1;
      for (var i = 0; i < n; i++) {
        if (y < marks[i + 1]) {
          var span = Math.max(1, marks[i + 1] - marks[i]);
          return { t: (i + Math.max(0, (y - marks[i]) / span)) / n, at: i };
        }
      }
      return { t: 1, at: n };
    };

    // The rail's ends, in canvas pixels: down the gutter on wide screens, across the strip on phones.
    var railPoint = function (t) {
      if (wide()) {
        var x = Math.round(c.width / 2);
        return { x: x, y: Math.round(60 + t * (c.height - 60 - 24)) };
      }
      return { x: Math.round(140 + t * (c.width - 140 - 24)), y: 24 };
    };
    var disc = function (x, y, r, fill) {
      ctx.fillStyle = fill;
      for (var dy = -r; dy <= r; dy++) {
        var dx = Math.floor(Math.sqrt(r * r - dy * dy));
        ctx.fillRect(x - dx, y + dy, dx * 2 + 1, 1);
      }
    };
    var art = function (kind, x, y, lit) {
      if (kind === "earth") { disc(x, y, 6, C.t1); disc(x - 1, y - 2, 2, C.blue); ctx.fillStyle = C.origin; ctx.fillRect(x + 1, y + 1, 3, 2); }
      else if (kind === "mars") { disc(x, y, 6, C.mars); ctx.fillStyle = C.orange; ctx.fillRect(x - 3, y - 4, 3, 2); }
      else if (kind === "rocks") { disc(x - 4, y, 3, C.muted); disc(x + 4, y + 1, 3, C.soft); }
      else if (kind === "jupiter") { disc(x, y, 8, C.warm); ctx.fillStyle = C.mars; ctx.fillRect(x - 7, y - 3, 15, 2); ctx.fillRect(x - 8, y + 2, 17, 2); }
      else if (kind === "saturn") { disc(x, y, 6, C.warm); ctx.fillStyle = C.soft; ctx.fillRect(x - 11, y, 23, 2); }
      else if (kind === "outer") { ctx.fillStyle = C.blue; for (var k = -1; k <= 1; k++) ctx.fillRect(x + k * 6 - 1, y - 1, 3, 3); }
      else { ctx.fillStyle = C.blue; ring(ctx, x, y, 8, 2); }
      if (lit) { ctx.fillStyle = C.orange; ring(ctx, x, y, 12, 2); }
    };
    // OSC-1, drawn in code: a body with two panels, and a flame behind it while it moves.
    var drawProbe = function (x, y, moving, frame) {
      var down = wide();
      ctx.fillStyle = C.t1;
      if (down) { ctx.fillRect(x - 11, y - 2, 6, 4); ctx.fillRect(x + 6, y - 2, 6, 4); }
      else { ctx.fillRect(x - 2, y - 11, 4, 6); ctx.fillRect(x - 2, y + 6, 4, 6); }
      ctx.fillStyle = C.text;
      ctx.fillRect(x - 4, y - 4, 9, 9);
      ctx.fillStyle = C.t3;
      ctx.fillRect(x - 1, y - 1, 3, 3);
      if (moving) {
        var f = 3 + (frame % 2) * 3;
        ctx.fillStyle = frame % 2 ? C.orange : C.warm;
        if (down) ctx.fillRect(x - 2, y - 5 - f, 5, f);
        else ctx.fillRect(x - 5 - f, y - 2, f, 5);
      }
    };

    var lastY = window.scrollY;
    var moving = 0;
    var frame = 0;
    var reached = -1;
    var flash = { i: -1, step: 0 };
    var puffs = [];
    var heroH = scene.offsetHeight;
    var endProbe = document.querySelector(".land-end__probe");
    var mars = document.querySelector(".land-scene__mars");
    var starEls = Array.prototype.slice.call(document.querySelectorAll(".land-scene__stars"));

    var draw = function () {
      frame += 1;
      var y = window.scrollY;
      if (Math.abs(y - lastY) > 1) moving = 4;
      else if (moving > 0) moving -= 1;
      lastY = y;
      var pos = along(y);

      // The hero: OSC-1 leaves for Mars as you scroll; Mars and the stars drift at their own depth.
      if (!reduce) {
        var p = Math.min(1, y / heroH);
        var q = function (v) { return Math.round(v / 2) * 2; };
        var m = mars.getBoundingClientRect();
        var pr = probe.getBoundingClientRect();
        var tx = (m.left + m.width * 0.3 - (pr.left - (parseFloat(probe.dataset.tx) || 0))) * p;
        var ty = (m.top + m.height * 0.4 - (pr.top - (parseFloat(probe.dataset.ty) || 0))) * p;
        probe.dataset.tx = String(q(tx));
        probe.dataset.ty = String(q(ty));
        probe.style.translate = q(tx) + "px " + q(ty) + "px";
        mars.style.translate = "0 " + q(-p * 40) + "px";
        starEls.forEach(function (el, i) { el.style.translate = "0 " + q(-y * (i ? 0.35 : 0.15)) + "px"; });
      }

      // The rail shows once the hero is half gone.
      var show = y > heroH * 0.5;
      c.classList.toggle("is-on", show);
      label.classList.toggle("is-on", show);
      ctx.clearRect(0, 0, c.width, c.height);
      var a = railPoint(0);
      var b = railPoint(1);
      var len = wide() ? b.y - a.y : b.x - a.x;
      var done = Math.round(pos.t * len);
      for (var d = 0; d <= len; d += 2) {
        var on = d <= done;
        if (on ? d % 6 >= 4 : d % 10 >= 4) continue;
        ctx.fillStyle = on ? C.blue : C.line;
        if (wide()) ctx.fillRect(a.x - 1, a.y + d, 2, 2);
        else ctx.fillRect(a.x + d, a.y - 1, 2, 2);
      }
      if (pos.at > reached) {
        reached = pos.at;
        flash = { i: pos.at, step: 0 };
        label.textContent = pos.at === 0 ? "Leaving Earth" : "Reached " + STOPS[pos.at].name.replace(/^The /, "the ");
        if (pos.at === STOPS.length - 1 && endProbe && !reduce) {
          endProbe.classList.remove("landfx-docked");
          void endProbe.offsetWidth;
          endProbe.classList.add("landfx-docked");
        }
      } else if (pos.at < reached) {
        reached = pos.at;
        label.textContent = pos.at === 0 ? "Leaving Earth" : "Reached " + STOPS[pos.at].name.replace(/^The /, "the ");
      }
      STOPS.forEach(function (s, i) {
        var pt = railPoint(i / (STOPS.length - 1));
        art(s.draw, pt.x, pt.y, !reduce && flash.i === i && flash.step < 6 && flash.step % 2 === 0);
      });
      if (flash.step < 6) flash.step += 1;
      var me = railPoint(pos.t);
      if (moving && !reduce && frame % 2 === 0) puffs.push({ x: me.x, y: me.y, life: 5 });
      puffs = puffs.filter(function (u) {
        u.life -= 1;
        if (u.life <= 0) return false;
        ctx.fillStyle = u.life > 3 ? C.blue : C.line;
        ctx.fillRect(u.x - 1 - (wide() ? 0 : 8), u.y - 1 - (wide() ? 8 : 0), 2, 2);
        return true;
      });
      drawProbe(me.x, me.y, moving > 0 && !reduce, frame);
      return moving > 0 || puffs.length > 0 || flash.step < 6;
    };
    var kick = stepLoop(draw);
    window.addEventListener("scroll", kick, { passive: true });
    kick();
  }

  if (mode === "a") tryThrust();
  if (mode === "b") pageFlight();
  if (mode === "c") liveControl();
})();
