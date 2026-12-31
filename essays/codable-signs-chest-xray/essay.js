(function () {
  var root = document.documentElement;
  var saved = null;
  try {
    saved = localStorage.getItem("essay-theme");
  } catch (e) {}

  if (saved === "dark" || saved === "light") {
    root.setAttribute("data-theme", saved);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    root.setAttribute("data-theme", "dark");
  }

  var toggleBtn = document.getElementById("themeToggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("essay-theme", next);
      } catch (e) {}
    });
  }

  var progressBar = document.getElementById("progressBar");
  var topbarTitle = document.getElementById("topbarTitle");
  var essayTitle = document.getElementById("essayTitle");

  function updateScroll() {
    var scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    if (progressBar) {
      progressBar.style.width = pct.toFixed(2) + "%";
    }
    if (topbarTitle && essayTitle) {
      var rect = essayTitle.getBoundingClientRect();
      if (rect.bottom < 48) {
        topbarTitle.classList.add("visible");
      } else {
        topbarTitle.classList.remove("visible");
      }
    }
  }

  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", updateScroll, { passive: true });
  updateScroll();

  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    var viewportH = window.innerHeight || 800;
    var hasBelowFold = false;
    for (var j = 0; j < reveals.length; j++) {
      var r = reveals[j].getBoundingClientRect();
      if (r.top < viewportH * 0.95) {
        reveals[j].classList.add("is-visible");
      } else {
        hasBelowFold = true;
      }
    }
    if (hasBelowFold) {
      root.classList.add("js-reveal");
      var observer = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add("is-visible");
            observer.unobserve(entries[i].target);
          }
        }
      }, { threshold: 0.06, rootMargin: "0px 0px -20px 0px" });
      for (var m = 0; m < reveals.length; m++) {
        if (!reveals[m].classList.contains("is-visible")) {
          observer.observe(reveals[m]);
        }
      }
    }
  }

  // Replacing a measurement by its training mean sets its standardized term to zero.
  var calculator = document.querySelector(".calculator");
  if (calculator) {
    var rows = calculator.querySelectorAll("tr[data-term]");
    var updateScore = function () {
      var logit = Number(calculator.dataset.bias);
      rows.forEach(function (row) {
        var useMean = row.querySelector("input").checked;
        var contribution = useMean ? 0 : Number(row.dataset.term);
        row.classList.toggle("replaced", useMean);
        row.cells[2].textContent = (contribution > 0 ? "+" : "") + contribution.toFixed(3);
        logit += contribution;
      });
      document.getElementById("logit").textContent = logit.toFixed(3);
      document.getElementById("prediction").textContent = (1 / (1 + Math.exp(-logit))).toFixed(3);
    };
    calculator.addEventListener("change", updateScore);
    document.getElementById("restore").addEventListener("click", function () {
      rows.forEach(function (row) { row.querySelector("input").checked = false; });
      updateScore();
    });
    calculator.classList.add("interactive");
    updateScore();
  }

  // Lung comparison: an illustrative drawing, with the asymmetry arithmetic computed from its cells.
  var lungFig = document.querySelector(".lungfig");
  if (lungFig) {
    var NS = "http://www.w3.org/2000/svg", svg = document.getElementById("lungSvg");
    var W = 126, H = 196, NX = 14, NY = 22, TOP = 46, cw = W / NX, ch = H / NY;
    var el = function (tag, attrs, parent) {
      var n = document.createElementNS(NS, tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(n);
      return n;
    };
    // u: 0 = outer edge, 1 = edge nearest the spine; v: 0 = apex, 1 = base
    var outer = function (v) { var q = 1 - Math.min(1, v / 0.8); return 0.52 - 0.49 * Math.sqrt(1 - q * q); };
    var inner = function (v, heart) {
      var q = 1 - Math.min(1, v / 0.4), x = 0.52 + 0.43 * Math.sqrt(1 - q * q);
      return heart && v > 0.42 ? x - 0.34 * Math.sin(Math.PI * (v - 0.42) / 0.78) : x;
    };
    var base = function (u) { return 1 - 0.13 * Math.max(0, u - 0.05); };
    var inside = function (u, v, heart) {
      return v > 0.02 && v < base(u) && u > outer(v) && u < inner(v, heart);
    };
    var outline = function (heart) {
      var p = [], v;
      for (v = 0; v <= 0.96; v += 0.01) p.push([outer(v), v]);
      for (v = 0.08; v <= 1; v += 0.04) {
        var u = outer(1) + (inner(0.9, heart) - outer(1)) * v;
        p.push([u, base(u)]);
      }
      for (v = 0.86; v >= 0; v -= 0.01) p.push([inner(v, heart), v]);
      return "M" + p.map(function (q) { return (q[0] * W).toFixed(1) + " " + (q[1] * H).toFixed(1); }).join("L") + "Z";
    };
    var noise = function (i, j, s) { var x = Math.sin(i * 12.9 + j * 78.2 + s * 37.7) * 43758.5; return x - Math.floor(x); };
    var gray = function (v) { var g = Math.round(38 + 190 * Math.min(1, v)); return "rgb(" + g + "," + (g - 4) + "," + (g - 9) + ")"; };

    var body = el("g", {}, svg);
    el("path", { d: "M8 290V78Q20 30 122 22L150 0H210L238 22Q340 30 352 78V290Z", fill: "#5d564f" }, body);
    el("rect", { x: 168, y: 0, width: 24, height: 290, rx: 8, fill: "#8b8278" }, body);
    el("path", { d: "M166 92C160 124 146 160 150 204C154 236 196 242 232 236C262 230 266 208 252 184C236 158 206 140 202 96C198 78 170 76 166 92Z", fill: "#a39a8f" }, body);
    var defs = el("defs", {}, svg);
    var lungs = [0, 1].map(function (side) {
      var clip = el("clipPath", { id: "lungClip" + side }, defs);
      el("path", { d: outline(side === 1) }, clip);
      var g = el("g", {}, svg), cells = el("g", { "clip-path": "url(#lungClip" + side + ")" }, g), list = [];
      for (var j = 0; j < NY; j++) for (var i = 0; i < NX; i++) {
        list.push(el("rect", { x: i * cw, y: j * ch, width: cw + 0.4, height: ch + 0.4 }, cells));
      }
      var line = el("path", { d: outline(side === 1), fill: "none", stroke: side ? "#E9B565" : "#8FC0A2", "stroke-width": 2.5, "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": 1 }, g);
      return { g: g, cells: list, line: line };
    });
    var diffG = el("g", { transform: "translate(117 " + TOP + ")" }, svg), diffs = [];
    var valid = [];
    for (var jj = 0; jj < NY; jj++) for (var ii = 0; ii < NX; ii++) {
      var uu = (ii + 0.5) / NX, vv = (jj + 0.5) / NY;
      if (inside(uu, vv, false) && inside(uu, vv, true)) {
        valid.push(jj * NX + ii);
        diffs.push(el("rect", { x: ii * cw + 0.6, y: jj * ch + 0.6, width: cw - 1.2, height: ch - 1.2, rx: 1.5 }, diffG));
      }
    }
    var $ = function (id) { return document.getElementById(id); };
    var recompute = function () {
      var dens = Number($("kDens").value) / 100, size = Number($("kSize").value) / 100;
      // The nearest cells to the centre of the opacity form the requested share of the shared lung area.
      var dist = function (k) {
        var x = ((k % NX) + 0.5) * cw - 0.4 * W, y = (Math.floor(k / NX) + 0.5) * ch - 0.6 * H;
        return Math.sqrt(x * x + y * y);
      };
      var sorted = valid.map(dist).sort(function (a, b) { return a - b; });
      var count = Math.max(1, Math.round(size * sorted.length)), r = sorted[count - 1] + 0.01;
      var value = [[], []];
      lungs.forEach(function (lung, side) {
        lung.cells.forEach(function (rect, k) {
          var v = 0.1 + 0.07 * noise(k % NX, Math.floor(k / NX), side);
          if (side === 0 && dist(k) <= r) v += 0.75 * dens * (1 - 0.25 * dist(k) / r);
          value[side][k] = v;
          rect.setAttribute("fill", gray(v));
        });
      });
      var d = valid.map(function (k) { return Math.abs(value[0][k] - value[1][k]); });
      var s = d.slice().sort(function (a, b) { return a - b; });
      var pos = 0.85 * (s.length - 1), lo = Math.floor(pos);
      var p85 = s[lo] + (pos - lo) * (s[Math.min(lo + 1, s.length - 1)] - s[lo]);
      var mean = d.reduce(function (a, b) { return a + b; }, 0) / d.length;
      diffs.forEach(function (rect, i) {
        rect.setAttribute("fill", "#E8794F");
        rect.setAttribute("fill-opacity", (0.06 + 0.94 * Math.min(1, d[i] / 0.6)).toFixed(3));
        rect.dataset.high = d[i] >= p85 ? "1" : "";
      });
      var shadow = valid.filter(function (k) { return dist(k) <= r; }).length / valid.length;
      $("areaOut").textContent = Math.round(shadow * 100) + "%";
      $("densOut").textContent = Math.round(dens * 100) + "%";
      $("rMean").textContent = mean.toFixed(3);
      $("rP85").textContent = p85.toFixed(3);
      $("rRes").textContent = (0.5 * (mean + p85)).toFixed(3);
    };
    // Drawing state at each step: trace, fold, difference, highlight
    var keys = [[1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0], [1, 1, 1, 1]];
    var draw = function (s) {
      var fold = s[1], diff = s[2];
      body.setAttribute("opacity", (1 - 0.82 * fold).toFixed(3));
      lungs[0].g.setAttribute("transform", "translate(" + (28 + 89 * fold) + " " + TOP + ")");
      lungs[1].g.setAttribute("transform", "translate(" + (332 - 215 * fold) + " " + TOP + ") scale(" + (-1 + 2 * fold || 0.001) + " 1)");
      lungs[0].g.setAttribute("opacity", 1 - 0.85 * diff);
      lungs[1].g.setAttribute("opacity", (1 - 0.5 * fold) * (1 - 0.85 * diff));
      lungs.forEach(function (l) { l.line.setAttribute("stroke-dashoffset", 1 - s[0]); });
      diffG.setAttribute("opacity", diff);
      diffs.forEach(function (rect) {
        rect.setAttribute("stroke", rect.dataset.high && s[3] > 0.5 ? "#F6D9A8" : "none");
      });
      lungFig.querySelector(".readout").style.opacity = 0.35 + 0.65 * s[3];
    };
    var buttons = lungFig.querySelectorAll("[data-step]"), playButton = $("lungPlay");
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var state = [0, 0, 0, 0], step = 0, raf = 0, wait = 0, playingLungs = !still, onScreen = false;
    var go = function (next) {
      cancelAnimationFrame(raf);
      step = next;
      buttons.forEach(function (b, i) {
        b.classList.toggle("on", i === step);
        if (i === step) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      var from = step === 0 ? [0, 0, 0, 0] : state.slice(), to = keys[step], t0 = null;
      if (still) { state = to.slice(); draw(state); return; }
      var tick = function (t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / 1300), e = p * p * (3 - 2 * p);
        state = to.map(function (v, i) { return from[i] + (v - from[i]) * e; });
        draw(state);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    var schedule = function () {
      clearTimeout(wait);
      if (playingLungs && onScreen) wait = setTimeout(function () { go((step + 1) % 4); schedule(); }, step === 3 ? 4600 : 2900);
    };
    var setPlaying = function (on) {
      playingLungs = on;
      playButton.textContent = on ? lungFig.dataset.pause : lungFig.dataset.play;
      schedule();
    };
    playButton.addEventListener("click", function () {
      var on = !playingLungs;
      if (on) go((step + 1) % 4);
      setPlaying(on);
    });
    buttons.forEach(function (b, i) { b.addEventListener("click", function () { setPlaying(false); go(i); }); });
    ["kSize", "kDens"].forEach(function (id) {
      $(id).addEventListener("input", function () {
        recompute();
        if (playingLungs) setPlaying(false);
        if (step !== 3) go(3); else draw(state);
      });
    });
    recompute();
    draw([1, 0, 0, 0]);
    go(still ? 3 : 0);
    setPlaying(playingLungs);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        var now = entries[entries.length - 1].isIntersecting;
        if (now && !onScreen && playingLungs) go(0);
        onScreen = now;
        schedule();
      }, { threshold: 0.35 }).observe(svg);
    } else { onScreen = true; schedule(); }
  }

  document.querySelectorAll(".panel").forEach(function (panel) {
    var tip = panel.querySelector(".tip"), cross = panel.querySelector(".cross");
    panel.querySelectorAll(".hit").forEach(function (hit) {
      var show = function () {
        tip.textContent = hit.dataset.t;
        cross.setAttribute("transform", "translate(" + hit.dataset.x + " 0)");
        cross.style.opacity = 1;
      };
      hit.addEventListener("pointerenter", show);
      hit.addEventListener("click", show);
    });
    panel.addEventListener("pointerleave", function () { tip.textContent = " "; cross.style.opacity = 0; });
  });

  var copyBtn = document.getElementById("copyLinkBtn");
  var copyLabel = document.getElementById("copyLinkLabel");
  if (copyBtn && copyLabel) {
    var label = copyLabel.textContent;
    var copied = root.lang === "en" ? "Copied" : "已复制";
    copyBtn.addEventListener("click", function () {
      var url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          copyLabel.textContent = copied;
          setTimeout(function () {
            copyLabel.textContent = label;
          }, 2000);
        });
      } else {
        var input = document.createElement("input");
        input.value = url;
        document.body.appendChild(input);
        input.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(input);
        copyLabel.textContent = copied;
        setTimeout(function () {
          copyLabel.textContent = label;
        }, 2000);
      }
    });
  }
})();
