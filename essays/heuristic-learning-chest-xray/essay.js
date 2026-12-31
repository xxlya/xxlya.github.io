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

  // Interactive animated pipeline diagram (bilingual via <script type="application/json" id="pipelineData">)
  var pipeFig = document.querySelector(".pipeline-fig");
  var pipeDataEl = document.getElementById("pipelineData");
  if (pipeFig && pipeDataEl) {
    try {
      var steps = JSON.parse(pipeDataEl.textContent);
      var pNodes = pipeFig.querySelectorAll(".pnode");
      var pEdges = ["pe01", "pe12", "pe23", "pe34"];
      var loopDown = document.getElementById("pLoopDown");
      var loopUp = document.getElementById("pLoopUp");
      var playBtn = document.getElementById("pipePlay");
      var nextBtn = document.getElementById("pipeNext");
      var titleEl = document.getElementById("pipeTitle");
      var badgeEl = document.getElementById("pipeBadge");
      var bodyEl = document.getElementById("pipeBody");
      var bars = [
        [38, 44, 35, 26, 20, 14],
        [46, 26, 48, 30, 18, 28],
        [24, 40, 29, 36, 32, 16]
      ];
      var barPhase = 0;
      var cur = 1;
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var playing = !reduced;
      var timer = null;
      var lblPause = root.lang === "en" ? "Pause" : "暂停动画";
      var lblPlay = root.lang === "en" ? "Play" : "继续播放";

      var renderPipe = function (idx) {
        cur = idx;
        pNodes.forEach(function (n) {
          n.classList.toggle("is-active", Number(n.dataset.step) === cur);
        });
        pEdges.forEach(function (id) {
          var el = document.getElementById(id);
          if (!el) return;
          var active = steps[cur].edge === id;
          el.setAttribute("class", active ? "flow-active" : "flow-line");
          el.setAttribute("marker-end", active ? "url(#parr-act)" : "url(#parr-dim)");
        });
        var isLoop = steps[cur].edge === "loop";
        if (loopDown) loopDown.style.opacity = isLoop ? "1" : "0.42";
        if (loopUp) loopUp.style.opacity = isLoop ? "1" : "0.42";
        if (cur === 3) {
          barPhase = (barPhase + 1) % bars.length;
          bars[barPhase].forEach(function (w, i) {
            var b = document.getElementById("pb" + i);
            if (b) b.setAttribute("width", w);
          });
        }
        var s = steps[cur];
        if (titleEl) titleEl.textContent = s.title;
        if (badgeEl) {
          badgeEl.textContent = s.badge;
          badgeEl.className = "pipeline-badge " + (s.badgeClass || "");
        }
        if (bodyEl) bodyEl.innerHTML = s.body;
      };

      var stopPipe = function () {
        if (timer) { clearInterval(timer); timer = null; }
      };
      var startPipe = function () {
        stopPipe();
        if (playing) timer = setInterval(function () { renderPipe((cur + 1) % steps.length); }, 2800);
      };

      if (playBtn) {
        playBtn.textContent = playing ? lblPause : lblPlay;
        pipeFig.classList.toggle("is-paused", !playing);
        playBtn.addEventListener("click", function () {
          playing = !playing;
          pipeFig.classList.toggle("is-paused", !playing);
          playBtn.textContent = playing ? lblPause : lblPlay;
          if (playing) startPipe(); else stopPipe();
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener("click", function () {
          renderPipe((cur + 1) % steps.length);
          if (playing) startPipe();
        });
      }
      pNodes.forEach(function (n) {
        n.addEventListener("click", function () {
          playing = false;
          pipeFig.classList.add("is-paused");
          if (playBtn) playBtn.textContent = lblPlay;
          stopPipe();
          renderPipe(Number(n.dataset.step));
        });
      });

      renderPipe(1);
      startPipe();
    } catch (e) {}
  }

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
