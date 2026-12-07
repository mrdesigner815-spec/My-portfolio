/* Executive Details dropdown: pick the exact section / view you need */
(function () {
  "use strict";

  const DATA = window.PORTFOLIO_DATA;
  const BOOK = window.PORTFOLIO_BOOK;
  const FB = window.PORTFOLIO_FLIPBOOK;
  if (!DATA || !BOOK || !FB) return;

  const wrap = document.getElementById("detailsMenu");
  const btn = document.getElementById("viewDetailsBtn");
  const panel = document.getElementById("detailsMenuPanel");
  const list = document.getElementById("navMenuList");
  const quick = document.getElementById("navMenuQuick");
  const filter = document.getElementById("navMenuFilter");
  if (!wrap || !btn || !panel || !list) return;

  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  quick.innerHTML = `
    <button type="button" role="menuitem" class="nav-quick-item" data-action="flipbook">📖 <span>عرض الكتاب التفاعلي</span><small>Flipbook</small></button>
    <button type="button" role="menuitem" class="nav-quick-item" data-action="details">📊 <span>التقرير التنفيذي الكامل</span><small>Full report</small></button>
    <button type="button" role="menuitem" class="nav-quick-item" data-action="hr">⚡ <span>ملخص HR في 60 ثانية</span><small>HR 60s</small></button>
    <button type="button" role="menuitem" class="nav-quick-item" data-action="frameworks">🌍 <span>المعايير الدولية والكفايات</span><small>Standards</small></button>`;

  list.innerHTML = DATA.sections
    .map((s) => {
      const pos = BOOK.posOf(s.pages[0]);
      const hay = `${s.num} ${s.titleAr} ${s.titleEn}`.toLowerCase();
      return `<li data-hay="${esc(hay)}">
        <button type="button" role="menuitem" class="nav-sec-item" data-sec-id="${esc(s.id)}" data-page="${pos}">
          <span class="nav-sec-num">${esc(String(s.num))}</span>
          <span class="nav-sec-text"><span class="nav-sec-ar" lang="ar" dir="rtl">${esc(s.titleAr)}</span><span class="nav-sec-en">${esc(s.titleEn)}</span></span>
          <span class="nav-sec-page">ص ${pos}</span>
        </button>
        <button type="button" class="nav-sec-details" data-sec-id="${esc(s.id)}" title="Open details card for this section" aria-label="Details: ${esc(s.titleEn)}">📊</button>
      </li>`;
    })
    .join("");

  function open() {
    panel.hidden = false;
    wrap.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    filter.value = "";
    applyFilter();
    markCurrent();
    setTimeout(() => filter.focus(), 30);
  }

  function close(returnFocus) {
    panel.hidden = true;
    wrap.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
    if (returnFocus) btn.focus();
  }

  function markCurrent() {
    const txt = (document.getElementById("fbContextInfo") || {}).textContent || "";
    const m = txt.match(/Criterion\s+([^:]+):/);
    list.querySelectorAll(".nav-sec-item").forEach((b) => {
      const sec = DATA.sections.find((s) => s.id === b.dataset.secId);
      b.classList.toggle("current", !!(m && sec && String(sec.num) === m[1].trim()));
    });
  }

  function applyFilter() {
    const q = filter.value.trim().toLowerCase();
    list.querySelectorAll("li").forEach((li) => {
      li.hidden = q && !li.dataset.hay.includes(q);
    });
  }

  function showDetailsSection(id) {
    FB.setViewMode("details");
    const el = id ? document.getElementById(id) : document.getElementById("top");
    if (el) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: "auto", block: "start" });
        el.classList.add("nav-flash");
        setTimeout(() => el.classList.remove("nav-flash"), 1600);
      }, 60);
    }
  }

  function showBookPage(pos) {
    FB.setViewMode("flipbook");
    FB.goToBookPage(pos, "next");
    const fb = document.getElementById("flipbookView");
    if (fb) fb.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (panel.hidden) open();
    else close(false);
  });

  filter.addEventListener("input", applyFilter);

  panel.addEventListener("click", (e) => {
    const q = e.target.closest("[data-action]");
    if (q) {
      const a = q.dataset.action;
      close(false);
      if (a === "flipbook") showBookPage(1);
      else if (a === "details") showDetailsSection(null);
      else if (a === "frameworks") showDetailsSection("international-frameworks");
      else if (a === "hr") document.getElementById("openHrQuickBtn").click();
      return;
    }
    const det = e.target.closest(".nav-sec-details");
    if (det) {
      close(false);
      showDetailsSection(det.dataset.secId);
      return;
    }
    const item = e.target.closest(".nav-sec-item");
    if (item) {
      close(false);
      showBookPage(Number(item.dataset.page));
    }
  });

  document.addEventListener("click", (e) => {
    if (!panel.hidden && !wrap.contains(e.target)) close(false);
  });

  panel.addEventListener("keydown", (e) => {
    const items = Array.from(panel.querySelectorAll("button")).filter((b) => b.offsetParent !== null);
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      (items[i + 1] || items[0]).focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (i <= 0) filter.focus();
      else items[i - 1].focus();
    } else if (e.key === "Enter" && document.activeElement === filter) {
      const first = list.querySelector("li:not([hidden]) .nav-sec-item");
      if (first) {
        e.preventDefault();
        first.click();
      }
    }
  });
})();
