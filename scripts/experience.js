/* Welcome intro + optional "Auto Show" (video-like slow autoplay of the flipbook) */
(function () {
  "use strict";

  const FB = window.PORTFOLIO_FLIPBOOK;
  if (!FB) return;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Auto Show ---------------- */
  const SLIDE_MS = 6500; // slow, comfortable pace per page / spread
  const btn = document.getElementById("fbAutoPlayBtn");
  const folio = document.getElementById("bookFolio");
  const fbView = document.getElementById("flipbookView");
  let timer = null;
  let playing = false;

  // Small floating control + timer bar shown while playing
  const hud = document.createElement("div");
  hud.className = "auto-hud";
  hud.hidden = true;
  hud.innerHTML = `
    <div class="auto-hud-bar"><span id="autoHudFill"></span></div>
    <div class="auto-hud-row">
      <span class="auto-hud-dot" aria-hidden="true"></span>
      <span class="auto-hud-txt" id="autoHudTxt">عرض تلقائي</span>
      <button type="button" class="auto-hud-btn" id="autoHudStop">⏸ إيقاف · Stop</button>
    </div>`;
  document.body.appendChild(hud);
  const hudFill = hud.querySelector("#autoHudFill");
  const hudTxt = hud.querySelector("#autoHudTxt");

  function restartBar() {
    hudFill.style.transition = "none";
    hudFill.style.width = "0%";
    void hudFill.offsetWidth;
    hudFill.style.transition = `width ${SLIDE_MS}ms linear`;
    hudFill.style.width = "100%";
  }

  function updateHudText() {
    const pages = FB.currentPages();
    hudTxt.textContent = `عرض تلقائي · ${pages.join("–")} / ${window.PORTFOLIO_BOOK.total}`;
  }

  function tick() {
    if (!playing) return;
    if (FB.isAtEnd()) {
      stop(true);
      return;
    }
    FB.nextSpread();
    updateHudText();
    restartBar();
    timer = setTimeout(tick, SLIDE_MS);
  }

  function start() {
    if (playing) return;
    FB.setViewMode("flipbook");
    if (FB.isAtEnd()) FB.goToBookPage(1, "prev");
    playing = true;
    document.body.classList.add("fb-autoplay");
    btn.setAttribute("aria-pressed", "true");
    btn.querySelector(".auto-ic").textContent = "⏸";
    btn.querySelector(".auto-lbl").textContent = "إيقاف العرض · Stop";
    hud.hidden = false;
    updateHudText();
    restartBar();
    if (folio) folio.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    timer = setTimeout(tick, SLIDE_MS);
  }

  function stop(finished) {
    playing = false;
    clearTimeout(timer);
    document.body.classList.remove("fb-autoplay");
    btn.setAttribute("aria-pressed", "false");
    btn.querySelector(".auto-ic").textContent = "▶";
    btn.querySelector(".auto-lbl").textContent = finished ? "إعادة العرض · Replay" : "عرض تلقائي · Auto Show";
    hud.hidden = true;
  }

  if (btn) btn.addEventListener("click", () => (playing ? stop(false) : start()));
  hud.querySelector("#autoHudStop").addEventListener("click", () => stop(false));

  // Any manual navigation pauses the show so the visitor stays in control
  ["fbPrevBtn", "fbNextBtn", "fbSlider", "fbPrevSecBtn", "fbNextSecBtn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("pointerdown", () => playing && stop(false));
  });
  document.addEventListener("keydown", (e) => {
    if (playing && ["ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End", "Escape"].includes(e.key)) stop(false);
  });
  document.addEventListener("click", (e) => {
    if (playing && e.target.closest("[data-jump-page], [data-open-page], #viewDetailsBtn, #openHrQuickBtn")) stop(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) stop(false);
  });

  window.PORTFOLIO_AUTOSHOW = { start, stop, isPlaying: () => playing };

  /* ---------------- Welcome intro ---------------- */
  function showWelcome() {
    const ov = document.createElement("div");
    ov.className = "welcome-overlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Welcome");
    const word = "Welcome";
    const letters = word
      .split("")
      .map((ch, i) => `<span class="wl" style="--i:${i}">${ch}</span>`)
      .join("");
    ov.innerHTML = `
      <div class="welcome-glow g1"></div><div class="welcome-glow g2"></div>
      <div class="welcome-sparkles" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--k:${i};left:${5 + i * 5.2}%;top:${10 + ((i * 37) % 80)}%"></i>`).join("")}</div>
      <div class="welcome-card">
        <img src="assets/ajyal-logo.png" alt="" class="welcome-logo" width="88" height="71">
        <h2 class="welcome-word" aria-label="Welcome">${letters}</h2>
        <div class="welcome-line" aria-hidden="true"></div>
        <p class="welcome-ar" lang="ar" dir="rtl">أهلاً وسهلاً بك في ملف إنجاز الأستاذ حمادة محمد ضيف</p>
        <p class="welcome-en">Hamada Mohamed Dife · International Teaching Portfolio</p>
        <div class="welcome-actions">
          <button type="button" class="welcome-btn primary" data-w="enter">📖 ابدأ التصفح · Explore</button>
          <button type="button" class="welcome-btn" data-w="auto">▶ شاهده تلقائياً · Auto Show</button>
        </div>
      </div>`;
    document.body.appendChild(ov);
    document.body.classList.add("welcome-open");
    const close = (auto) => {
      if (ov.classList.contains("leaving")) return;
      ov.classList.add("leaving");
      document.body.classList.remove("welcome-open");
      setTimeout(() => ov.remove(), reduceMotion ? 0 : 750);
      if (auto) setTimeout(start, reduceMotion ? 0 : 600);
    };
    ov.addEventListener("click", (e) => {
      const b = e.target.closest("[data-w]");
      if (b) close(b.dataset.w === "auto");
    });
    document.addEventListener("keydown", function onKey(e) {
      if (e.key === "Escape" || e.key === "Enter") {
        document.removeEventListener("keydown", onKey);
        close(false);
      }
    });
    setTimeout(() => {
      const first = ov.querySelector(".welcome-btn.primary");
      if (first) first.focus({ preventScroll: true });
    }, 50);
    setTimeout(() => close(false), 9000);
  }

  let seen = false;
  try {
    seen = sessionStorage.getItem("pf_welcome_seen") === "1";
    sessionStorage.setItem("pf_welcome_seen", "1");
  } catch (e) {
    /* storage unavailable: show the welcome every time */
  }
  if (!seen && !/[?&]nowelcome\b/.test(location.search)) showWelcome();
})();
