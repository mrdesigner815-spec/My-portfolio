(function () {
  "use strict";

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  const BOOK = window.PORTFOLIO_BOOK;
  const TOTAL_BOOK_PAGES = BOOK.total;
  let currentSinglePage = 1; // flipbook position 1..TOTAL_BOOK_PAGES
  let isSpreadMode = window.innerWidth >= 960;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSpreadPages(pageNum) {
    if (!isSpreadMode) return [pageNum];
    if (pageNum <= 1) return [1];
    if (pageNum >= TOTAL_BOOK_PAGES) return [TOTAL_BOOK_PAGES];
    const left = pageNum % 2 === 0 ? pageNum : pageNum - 1;
    const right = Math.min(TOTAL_BOOK_PAGES - 1, left + 1);
    return left === right ? [left] : [left, right];
  }

  function findCriterionForPage(pno) {
    const key = BOOK.keyAt(pno);
    return DATA.sections.find((s) => s.pages.some((k) => String(k) === String(key))) || DATA.sections[0];
  }

  function getContextLinksForPages(positions) {
    const links = [];
    const pages = positions.map((p) => BOOK.keyAt(p));
    if (pages.some((k) => String(k).startsWith("51h"))) {
      links.push({ type: "url", label: "📘 Download Handwriting Program PDF ↗", url: "assets/media/Adventure-Handwriting-Program.pdf" });
    }
    if (pages.includes("43c")) {
      links.push({ type: "url", label: "▶ Teacher's Day Honoring Video ↗", url: BOOK.videos["43c"].src });
    }
    if (pages.includes(72) || pages.includes(73)) {
      links.push({ type: "scorm", label: "▶ تشغيل الدورة التفاعلية الآن (Play SCORM 1.2 Course)" });
      links.push({ type: "url", label: "Open SCORM Course in New Tab ↗", url: "courses/antigravity-scorm12/res/index.html" });
    }
    DATA.interactiveApps.forEach((app) => {
      if (pages.includes(app.page)) {
        links.push({ type: "url", label: `${app.title} ↗`, url: app.url });
      }
    });
    if (pages.includes(51)) {
      links.push({ type: "url", label: "Activity 1 QR (Football) ↗", url: "https://me-qr.com/G2QgqHZI" });
      links.push({ type: "url", label: "Activity 4 QR (Young Teacher) ↗", url: "https://me-qr.com/oxId7dUo" });
    }
    if (pages.includes(65)) {
      links.push({ type: "url", label: "Ajyal Al-Mawaheb Portal ↗", url: "https://am.edu.sa/" });
    }
    if (pages.includes(67)) {
      links.push({ type: "url", label: "Student M. E. Video QR ↗", url: "https://me-qr.com/3ChEOyDG" });
      links.push({ type: "url", label: "Student N. Video QR ↗", url: "https://me-qr.com/uE5AxvE9" });
      links.push({ type: "url", label: "Student I. A. Video QR ↗", url: "https://me-qr.com/DtTz798U" });
    }
    return links;
  }

  function renderSpread(direction) {
    const spreadEl = document.getElementById("bookSpread");
    const folioEl = document.getElementById("bookFolio");
    if (!spreadEl || !folioEl) return;

    const pages = getSpreadPages(currentSinglePage);
    const isSingle = pages.length === 1;
    spreadEl.className = "book-spread" + (isSingle ? " single-cover" : "");

    if (direction === "next") {
      folioEl.classList.remove("turning-prev");
      folioEl.classList.remove("turning-next");
      void folioEl.offsetWidth;
      folioEl.classList.add("turning-next");
    } else if (direction === "prev") {
      folioEl.classList.remove("turning-next");
      folioEl.classList.remove("turning-prev");
      void folioEl.offsetWidth;
      folioEl.classList.add("turning-prev");
    }

    const leafHtml = pages.map((pno, idx) => {
      const key = BOOK.keyAt(pno);
      const sec = findCriterionForPage(pno);
      const vid = BOOK.videos[key];
      const imgTag = vid
        ? `
        <div class="book-leaf book-leaf-video" role="group" aria-label="Book Page ${pno} — Teacher's Day honoring video">
          <img src="${BOOK.file(key, "hd")}" alt="Portfolio Book Page ${pno} — ${escapeHtml(sec.titleEn)}">
          <video class="leaf-video" src="${vid.src}" poster="${vid.poster}" controls playsinline preload="metadata"
            style="left:${vid.rect.x * 100}%;top:${vid.rect.y * 100}%;width:${vid.rect.w * 100}%;height:${vid.rect.h * 100}%"></video>
          <span class="leaf-page-badge">p. ${pno} / ${TOTAL_BOOK_PAGES}</span>
        </div>`
        : `
        <button type="button" class="book-leaf" data-open-page="${pno}" aria-label="Zoom Book Page ${pno} — ${escapeHtml(sec.titleEn)}">
          <img src="${BOOK.file(key, "hd")}" alt="Portfolio Book Page ${pno} — ${escapeHtml(sec.titleEn)}">
          <span class="leaf-page-badge">p. ${pno} / ${TOTAL_BOOK_PAGES}</span>
        </button>`;
      if (!isSingle && idx === 0) {
        return imgTag + `<div class="book-spine" aria-hidden="true"></div>`;
      }
      return imgTag;
    });
    spreadEl.querySelectorAll("video").forEach((v) => v.pause());
    spreadEl.innerHTML = leafHtml.join("");

    // Update page readout, slider & arrow button states
    const readout = isSingle ? `Page ${pages[0]} / ${TOTAL_BOOK_PAGES}` : `Pages ${pages[0]}–${pages[1]} / ${TOTAL_BOOK_PAGES}`;
    document.getElementById("fbPageReadout").textContent = readout;
    document.getElementById("fbSlider").value = String(pages[0]);

    const fill = document.getElementById("fbProgressFill");
    if (fill) fill.style.width = ((pages[pages.length - 1] / TOTAL_BOOK_PAGES) * 100).toFixed(2) + "%";
    updateSectionStrip(findCriterionForPage(pages[0]));

    document.getElementById("fbPrevBtn").disabled = pages[0] <= 1;
    document.getElementById("fbNextBtn").disabled = pages[pages.length - 1] >= TOTAL_BOOK_PAGES;

    // Context bar
    const primarySec = findCriterionForPage(pages[0]);
    const ctxInfo = document.getElementById("fbContextInfo");
    ctxInfo.innerHTML = `<strong>Criterion ${primarySec.num}:</strong> ${escapeHtml(primarySec.titleEn)} <span lang="ar" dir="rtl" class="fb-ctx-ar">(${escapeHtml(primarySec.titleAr)})</span>`;

    const ctxLinksEl = document.getElementById("fbContextLinks");
    const links = getContextLinksForPages(pages);
    if (links.length) {
      ctxLinksEl.innerHTML = links
        .map((lk) => {
          if (lk.type === "scorm") {
            return `<button type="button" class="btn btn-fb-gold" id="fbLaunchScormBtn">${escapeHtml(lk.label)}</button>`;
          }
          return `<a class="btn btn-fb-glass" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener">${escapeHtml(lk.label)} <span class="sr-only">(opens in new tab)</span></a>`;
        })
        .join("");
    } else {
      ctxLinksEl.innerHTML = `<button type="button" class="btn btn-fb-glass" data-open-page="${pages[0]}">Zoom HD Plate (${readout})</button>`;
    }

    // Highlight active thumbnail if drawer is open
    document.querySelectorAll(".fb-thumb-btn").forEach((tb) => {
      tb.classList.toggle("active", pages.includes(Number(tb.dataset.jumpPage)));
    });
  }

  function sectionStartPos(sec) {
    return BOOK.posOf(sec.pages[0]);
  }

  function buildSectionStrip() {
    const strip = document.getElementById("fbSectionStrip");
    if (!strip) return;
    strip.innerHTML = DATA.sections
      .map((s, i) => `<button type="button" class="fb-sec-chip" data-sec-index="${i}" data-jump-page="${sectionStartPos(s)}" title="${escapeHtml(s.titleEn)} — p.${sectionStartPos(s)}">
        <span class="chip-num">${escapeHtml(String(s.num))}</span><span class="chip-ar" lang="ar" dir="rtl">${escapeHtml(s.titleAr)}</span></button>`)
      .join("");
  }

  let lastStripSec = null;
  function updateSectionStrip(sec) {
    const strip = document.getElementById("fbSectionStrip");
    if (!strip) return;
    const idx = DATA.sections.indexOf(sec);
    strip.querySelectorAll(".fb-sec-chip").forEach((c) => {
      const on = Number(c.dataset.secIndex) === idx;
      c.classList.toggle("active", on);
      c.classList.toggle("done", Number(c.dataset.secIndex) < idx);
      if (on) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
    });
    if (lastStripSec !== idx) {
      const active = strip.querySelector(".fb-sec-chip.active");
      if (active) {
        const left = active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2;
        strip.scrollTo({ left, behavior: "smooth" });
      }
      lastStripSec = idx;
    }
    const prevB = document.getElementById("fbPrevSecBtn");
    const nextB = document.getElementById("fbNextSecBtn");
    if (prevB) prevB.disabled = idx <= 0 && currentSinglePage <= 1;
    if (nextB) nextB.disabled = idx >= DATA.sections.length - 1;
  }

  function jumpSection(delta) {
    const cur = findCriterionForPage(getSpreadPages(currentSinglePage)[0]);
    let idx = DATA.sections.indexOf(cur);
    const start = sectionStartPos(cur);
    if (delta < 0 && getSpreadPages(currentSinglePage)[0] > start) {
      goToBookPage(start, "prev");
      return;
    }
    idx = Math.max(0, Math.min(DATA.sections.length - 1, idx + delta));
    goToBookPage(sectionStartPos(DATA.sections[idx]), delta > 0 ? "next" : "prev");
  }

  function goToBookPage(pno, direction) {
    currentSinglePage = Math.max(1, Math.min(TOTAL_BOOK_PAGES, pno));
    renderSpread(direction);
  }

  function nextSpread() {
    const pages = getSpreadPages(currentSinglePage);
    const nextP = Math.min(TOTAL_BOOK_PAGES, pages[pages.length - 1] + 1);
    if (nextP !== pages[pages.length - 1] || !pages.includes(TOTAL_BOOK_PAGES)) {
      goToBookPage(nextP, "next");
    }
  }

  function prevSpread() {
    const pages = getSpreadPages(currentSinglePage);
    const prevP = Math.max(1, pages[0] - 1);
    if (prevP !== pages[0] || !pages.includes(1)) {
      goToBookPage(prevP, "prev");
    }
  }

  function buildDrawers() {
    const tocDrawer = document.getElementById("fbTocDrawer");
    tocDrawer.innerHTML = DATA.sections
      .map(
        (s) => `
      <button type="button" class="fb-toc-item" data-jump-page="${BOOK.posOf(s.pages[0])}">
        <span><strong style="color:var(--gold-text);">${s.num}</strong> ${escapeHtml(s.titleEn)}<br><span lang="ar" dir="rtl" style="font-size:0.74rem;color:var(--ink-subtle);">${escapeHtml(s.titleAr)}</span></span>
        <span style="font-size:0.74rem;color:var(--navy-700);white-space:nowrap;">p.${BOOK.posOf(s.pages[0])}</span>
      </button>`
      )
      .join("");

    const thumbsDrawer = document.getElementById("fbThumbsDrawer");
    const thumbs = [];
    for (let p = 1; p <= TOTAL_BOOK_PAGES; p++) {
      thumbs.push(`
        <button type="button" class="fb-thumb-btn" data-jump-page="${p}" aria-label="Jump to Book Page ${p}">
          <img src="${BOOK.file(BOOK.keyAt(p), "thumb")}" alt="Page ${p}" width="120" height="170" loading="lazy" decoding="async">
          <span>p.${p}</span>
        </button>`);
    }
    thumbsDrawer.innerHTML = thumbs.join("");
  }

  function setViewMode(mode) {
    const fbView = document.getElementById("flipbookView");
    const detView = document.getElementById("top");
    const tbBand = document.getElementById("toolbarBand");
    const btnFb = document.getElementById("viewFlipbookBtn");
    const btnDet = document.getElementById("viewDetailsBtn");

    const showFlip = mode === "flipbook";
    fbView.hidden = !showFlip;
    detView.hidden = showFlip;
    if (tbBand) tbBand.hidden = showFlip;
    btnFb.setAttribute("aria-pressed", String(showFlip));
    btnDet.setAttribute("aria-pressed", String(!showFlip));
  }

  function openScormModal() {
    const modal = document.getElementById("scormModal");
    const frame = document.getElementById("scormIframe");
    frame.src = "courses/antigravity-scorm12/res/index.html";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    ["siteHeader", "flipbookView", "top", "siteFooter"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.inert = true;
    });
    document.getElementById("closeScormModalBtn").focus();
  }

  function closeScormModal() {
    const modal = document.getElementById("scormModal");
    const frame = document.getElementById("scormIframe");
    modal.hidden = true;
    frame.src = "about:blank";
    document.body.style.overflow = "";
    ["siteHeader", "flipbookView", "top", "siteFooter"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.inert = false;
    });
  }

  function init() {
    buildDrawers();
    buildSectionStrip();
    renderSpread();
    document.getElementById("fbPrevSecBtn").addEventListener("click", () => jumpSection(-1));
    document.getElementById("fbNextSecBtn").addEventListener("click", () => jumpSection(1));

    document.getElementById("fbPrevBtn").addEventListener("click", prevSpread);
    document.getElementById("fbNextBtn").addEventListener("click", nextSpread);
    document.getElementById("fbJumpScormBtn").addEventListener("click", () => goToBookPage(BOOK.posOf(72), "next"));
    document.getElementById("fbJumpInnovBtn").addEventListener("click", () => goToBookPage(BOOK.posOf("73a"), "next"));
    document.getElementById("fbSlider").addEventListener("input", (e) => goToBookPage(Number(e.target.value), null));

    document.getElementById("fbToggleTocBtn").addEventListener("click", (e) => {
      const d = document.getElementById("fbTocDrawer");
      const open = d.hidden;
      d.hidden = !open;
      e.currentTarget.setAttribute("aria-expanded", String(open));
      if (open) document.getElementById("fbThumbsDrawer").hidden = true;
    });

    document.getElementById("fbToggleThumbsBtn").addEventListener("click", (e) => {
      const d = document.getElementById("fbThumbsDrawer");
      const open = d.hidden;
      d.hidden = !open;
      e.currentTarget.setAttribute("aria-expanded", String(open));
      if (open) document.getElementById("fbTocDrawer").hidden = true;
    });

    document.getElementById("viewFlipbookBtn").addEventListener("click", () => setViewMode("flipbook"));

    document.addEventListener("click", (ev) => {
      const jBtn = ev.target.closest("[data-jump-page]");
      if (jBtn) {
        goToBookPage(Number(jBtn.dataset.jumpPage), "next");
        document.getElementById("fbTocDrawer").hidden = true;
      }
      if (ev.target.closest("#fbLaunchScormBtn") || ev.target.closest("[data-launch-scorm]")) {
        openScormModal();
      }
    });

    document.getElementById("closeScormModalBtn").addEventListener("click", closeScormModal);
    document.addEventListener("keydown", (ev) => {
      const scModal = document.getElementById("scormModal");
      if (ev.key === "Escape" && scModal && !scModal.hidden) {
        closeScormModal();
        return;
      }
      // Keyboard page navigation while the flipbook is visible and no dialog/input is active
      const fbView = document.getElementById("flipbookView");
      if (!fbView || fbView.hidden) return;
      if (document.querySelector(".modal-backdrop:not([hidden])")) return;
      const t = ev.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const map = { ArrowRight: () => nextSpread(), ArrowLeft: () => prevSpread(), PageDown: () => jumpSection(1), PageUp: () => jumpSection(-1),
        Home: () => goToBookPage(1, "prev"), End: () => goToBookPage(TOTAL_BOOK_PAGES, "next") };
      if (map[ev.key]) {
        ev.preventDefault();
        map[ev.key]();
      }
    });

    // Touch swipe on flipbook folio
    let touchStartX = null;
    const folio = document.getElementById("bookFolio");
    folio.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
    folio.addEventListener("touchend", (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (dx < -45) nextSpread();
      else if (dx > 45) prevSpread();
      touchStartX = null;
    }, { passive: true });

    window.addEventListener("resize", () => {
      const nextMode = window.innerWidth >= 960;
      if (nextMode !== isSpreadMode) {
        isSpreadMode = nextMode;
        renderSpread();
      }
    });

    // Expose hook for Executive View "Flipbook" switch
    window.PORTFOLIO_FLIPBOOK = {
      goToBookPage, setViewMode, openScormModal, jumpSection, nextSpread, prevSpread,
      isAtEnd: () => getSpreadPages(currentSinglePage).includes(TOTAL_BOOK_PAGES),
      currentPages: () => getSpreadPages(currentSinglePage)
    };
  }

  init();
})();
