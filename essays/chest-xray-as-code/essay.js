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

  // Flow chart: highlight the modules of one kind.
  var flow = document.querySelector(".flow");
  if (flow) {
    var tabs = flow.querySelectorAll("[data-text]");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        flow.dataset.show = tab.dataset.show;
        tabs.forEach(function (t) { t.setAttribute("aria-pressed", t === tab ? "true" : "false"); });
        flow.querySelector(".say").textContent = tab.dataset.text;
      });
    });
  }

  // Case figure: show the pixels read by the selected feature.
  var caseFig = document.querySelector(".case");
  if (caseFig) {
    var caseRows = caseFig.querySelectorAll("tr[data-layer]"), cnnButton = caseFig.querySelector(".cnnbtn");
    var show = function (layer, text) {
      caseFig.querySelectorAll(".stack [data-layer]").forEach(function (im) { im.hidden = im.dataset.layer !== layer; });
      caseFig.querySelector(".lines").hidden = layer === "cnn";
      caseRows.forEach(function (row) { row.classList.toggle("sel", row.dataset.layer === layer); });
      cnnButton.setAttribute("aria-pressed", layer === "cnn" ? "true" : "false");
      caseFig.querySelector(".say").textContent = text;
    };
    caseRows.forEach(function (row) {
      row.addEventListener("click", function () { show(row.dataset.layer, row.dataset.say); });
    });
    cnnButton.addEventListener("click", function () { show("cnn", cnnButton.dataset.say); });
    caseRows[0].classList.add("sel");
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
