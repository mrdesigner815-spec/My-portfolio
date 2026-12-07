(function () {
  "use strict";

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  let activeRoleFilter = "all";
  let currentLightboxPage = 1;
  let currentZoomPct = 100;
  let lightboxFitMode = true;
  let lastFocusedEl = null;
  let activeModalEl = null;

  const ROLE_GROUP_MAP = {};
  DATA.targetRoles.forEach((r) => {
    ROLE_GROUP_MAP[r.id] = r.group;
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function getThumbDims(pno) {
    if (pno === 4) return { w: 640, h: 480 };
    if (pno === 47 || pno === 48 || pno === 49) return { w: 640, h: 494 };
    if (pno === 45) return { w: 640, h: 828 };
    return { w: 640, h: 905 };
  }

  function renderHeroAndRail() {
    document.getElementById("heroHeadline").textContent = DATA.owner.headlineEn;

    const railList = document.getElementById("criteriaRailList");
    railList.innerHTML = DATA.sections
      .map((sec) => {
        const roleGroups = Array.from(new Set(sec.roles.map((r) => ROLE_GROUP_MAP[r]).filter(Boolean))).join(",");
        return `
      <li>
        <a href="#${sec.id}" class="rail-link" data-rail-id="${sec.id}" data-role-groups="${roleGroups}">
          <span class="rail-num">${sec.num}</span>
          <span>
            <span>${escapeHtml(sec.titleEn)}</span>
            <span class="rail-ar" lang="ar" dir="rtl">${escapeHtml(sec.titleAr)}</span>
          </span>
        </a>
      </li>`;
      })
      .join("");
  }

  function renderSvgSupervisoryChart() {
    const scores = [
      { label: "#1 (1444)", val: 9.0 },
      { label: "#2 (1446 T2)", val: 9.6 },
      { label: "#3 (1446 T3)", val: 9.0 },
      { label: "#4 (N/R)", val: null },
      { label: "#5 (Writing)", val: 9.0 },
      { label: "#6 (Follow-up)", val: 8.4 },
      { label: "#7 (Nov 2024)", val: 9.0 }
    ];
    const barW = 58;
    const gap = 24;
    const baseY = 174;
    const scaleY = 13.5;

    const bars = scores
      .map((s, idx) => {
        const x = 44 + idx * (barW + gap);
        if (s.val === null) {
          return `
            <rect x="${x}" y="${baseY - 120}" width="${barW}" height="120" rx="4" fill="none" stroke="#94A3B8" stroke-dasharray="5 4"/>
            <text x="${x + barW / 2}" y="${baseY - 56}" text-anchor="middle" font-size="13" font-weight="800" fill="#475569">N/R</text>
            <text x="${x + barW / 2}" y="${baseY + 20}" text-anchor="middle" font-size="12" fill="#334155">${s.label}</text>`;
        }
        const h = s.val * scaleY;
        const y = baseY - h;
        return `
          <rect x="${x}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="5" fill="#0F2342"/>
          <rect x="${x}" y="${y.toFixed(1)}" width="${barW}" height="5" rx="2" fill="#B68A35"/>
          <text x="${x + barW / 2}" y="${(y - 8).toFixed(1)}" text-anchor="middle" font-size="13.5" font-weight="800" fill="#0F2342">${s.val.toFixed(1)}</text>
          <text x="${x + barW / 2}" y="${baseY + 20}" text-anchor="middle" font-size="12" fill="#334155">${s.label}</text>`;
      })
      .join("");

    return `
      <div class="viz-box">
        <h3 class="viz-title">Supervisory Communication-System Score Trend (Out of 10)</h3>
        <p class="viz-subtitle">Source: Pages 25–28 official school logs. Entry #4 is shown as an empty dashed slot (N/R) because no numeric grade appeared in the original screenshot. Online drill completion (#3): 100%.</p>
        <svg viewBox="0 0 640 218" width="100%" role="img" aria-labelledby="supChartTitle supChartDesc">
          <title id="supChartTitle">Supervisory Evaluation Scores Across 7 Logged Entries</title>
          <desc id="supChartDesc">Bar chart showing scores 9.0, 9.6, 9.0, unrecorded slot for entry 4, 9.0, 8.4, and 9.0 out of 10.</desc>
          <line x1="34" y1="${baseY}" x2="620" y2="${baseY}" stroke="#94A3B8" stroke-width="1.5"/>
          <line x1="34" y1="${baseY - 5 * scaleY}" x2="620" y2="${baseY - 5 * scaleY}" stroke="#E2E8F0" stroke-dasharray="4 4"/>
          <line x1="34" y1="${baseY - 10 * scaleY}" x2="620" y2="${baseY - 10 * scaleY}" stroke="#E2E8F0" stroke-dasharray="4 4"/>
          <text x="26" y="${baseY - 10 * scaleY + 4}" text-anchor="end" font-size="12" fill="#475569">10</text>
          <text x="26" y="${baseY - 5 * scaleY + 4}" text-anchor="end" font-size="12" fill="#475569">5</text>
          <text x="26" y="${baseY + 4}" text-anchor="end" font-size="12" fill="#475569">0</text>
          ${bars}
        </svg>
      </div>`;
  }

  function renderSvgPeerObservationChart() {
    return `
      <div class="viz-box">
        <h3 class="viz-title">Peer Applied Lesson Observation Summary (20 Pedagogical Indicators)</h3>
        <p class="viz-subtitle">Source: Page 46 — Applied Lesson Form (Grade 5D, Workbook Check-up, Think-Pair-Share), evaluated by Mr. Mohammed Hassan Al-Talini.</p>
        <svg viewBox="0 0 640 128" width="100%" role="img" aria-labelledby="peerTitle peerDesc">
          <title id="peerTitle">Peer Observation 20-Item Breakdown</title>
          <desc id="peerDesc">15 items rated Strongly Agree (75%), 5 items rated Agree (25%), and 0 items rated Neutral or Disagree.</desc>
          <rect x="20" y="20" width="450" height="42" rx="6" fill="#0F6A47"/>
          <rect x="474" y="20" width="146" height="42" rx="6" fill="#1D3B6B"/>
          <text x="245" y="46" text-anchor="middle" font-size="14" font-weight="800" fill="#FFFFFF">Strongly Agree: 15 / 20 (75%)</text>
          <text x="547" y="46" text-anchor="middle" font-size="13.5" font-weight="800" fill="#FFFFFF">Agree: 5 (25%)</text>
          <text x="20" y="96" font-size="13.5" font-weight="700" fill="#334155">Neutral / Disagree / N/A: 0 / 20 (0%) — 100% Positive Pedagogical Alignment</text>
        </svg>
      </div>`;
  }

  function renderSvgSupervisorRubricChart() {
    const criteria = [
      { name: "Learning Strategies", pts: 35 },
      { name: "Assessment", pts: 15 },
      { name: "Learning Environment", pts: 15 },
      { name: "Student Achievement", pts: 15 },
      { name: "Professional Dev.", pts: 11 },
      { name: "Communication", pts: 10 },
      { name: "Lesson Planning", pts: 10 },
      { name: "Applications", pts: 10 },
      { name: "Recommendations", pts: 10 },
      { name: "Responsibility", pts: 5 }
    ];
    const rows = criteria
      .map((d, idx) => {
        const y = 16 + idx * 26;
        const w = d.pts * 9.5;
        return `
          <text x="172" y="${y + 14}" text-anchor="end" font-size="12.5" font-weight="700" fill="#0F172A">${d.name}</text>
          <rect x="182" y="${y}" width="${w}" height="18" rx="4" fill="${d.pts >= 15 ? "#0F2342" : "#1D3B6B"}"/>
          <text x="${190 + w}" y="${y + 14}" font-size="12.5" font-weight="800" fill="#7A5A17">Max Weight: ${d.pts} pts</text>`;
      })
      .join("");

    return `
      <div class="viz-box">
        <h3 class="viz-title">Al-Khobar Education Office Rubric: 10 Weighted Criteria (Overall Rating: Excellent — 5/5)</h3>
        <p class="viz-subtitle">Source: Pages 52–56 (30 Aug 2023) signed by Supervisor Ziyad Saad Al-Amer &amp; Principal Haitham Al-Othman. Bars display maximum rubric point weights (totaling 136 points); overall verified performance score is 5/5 Excellent.</p>
        <svg viewBox="0 0 640 282" width="100%" role="img" aria-labelledby="rubricTitle rubricDesc">
          <title id="rubricTitle">Education Office Evaluation 10 Weighted Criteria</title>
          <desc id="rubricDesc">Ten rubric criteria weights totaling 136 points led by Learning Strategies at 35 points, with verified overall rating Excellent 5 out of 5.</desc>
          ${rows}
        </svg>
      </div>`;
  }

  function renderSvgRemedialChart() {
    return `
      <div class="viz-box">
        <h3 class="viz-title">6-Week Master Remedial Plan Progression &amp; Exit Mastery Criterion</h3>
        <p class="viz-subtitle">Source: Pages 39–42 approved document (Grade 6 • 18 Sessions • 3 Sessions/Week • Target Exit Threshold ≥80% Grade B).</p>
        <svg viewBox="0 0 640 144" width="100%" role="img" aria-labelledby="remTitle remDesc">
          <title id="remTitle">6-Week Remedial Progression Architecture</title>
          <desc id="remDesc">Week 1 Baseline Grade D diagnosis, Weeks 2 to 5 targeted intervention across Phonics, Vocabulary, Grammar, and Writing, Week 6 Post-Assessment targeting at least 80 percent Grade B mastery.</desc>
          <rect x="14" y="18" width="142" height="78" rx="8" fill="#FDF2F4" stroke="#8F1D2C" stroke-width="1.5"/>
          <text x="85" y="45" text-anchor="middle" font-size="13.5" font-weight="800" fill="#8F1D2C">Week 1: Diagnosis</text>
          <text x="85" y="67" text-anchor="middle" font-size="12.5" fill="#0F172A">Baseline Grade D</text>
          <text x="85" y="85" text-anchor="middle" font-size="11.5" fill="#334155">3 Learner Profiles</text>

          <line x1="160" y1="57" x2="188" y2="57" stroke="#B68A35" stroke-width="2.5"/>
          <rect x="192" y="18" width="234" height="78" rx="8" fill="#F1F5F9" stroke="#1D3B6B" stroke-width="1.5"/>
          <text x="309" y="45" text-anchor="middle" font-size="13.5" font-weight="800" fill="#0F2342">Weeks 2–5: 4 Tracks</text>
          <text x="309" y="67" text-anchor="middle" font-size="12" fill="#0F172A">Phonics • Vocab • Syntax • Writing</text>
          <text x="309" y="85" text-anchor="middle" font-size="11.5" fill="#334155">Micro-Tasks + 10m Home Practice</text>

          <line x1="430" y1="57" x2="458" y2="57" stroke="#B68A35" stroke-width="2.5"/>
          <rect x="462" y="18" width="164" height="78" rx="8" fill="#ECFDF5" stroke="#0F6A47" stroke-width="1.5"/>
          <text x="544" y="45" text-anchor="middle" font-size="13.5" font-weight="800" fill="#0F6A47">Week 6: Exit Gate</text>
          <text x="544" y="67" text-anchor="middle" font-size="12.5" fill="#0F172A">≥ 80% (Grade B)</text>
          <text x="544" y="85" text-anchor="middle" font-size="11.5" fill="#334155">≥ 85% Tasks Target</text>
          <text x="14" y="124" font-size="12" font-weight="700" fill="#334155">Note: Thresholds represent documented plan criteria (Pages 39–42); post-test scores are not in source PDF.</text>
        </svg>
      </div>`;
  }

  function renderSvgSec18Chart() {
    const dims = ["Discipline", "Engagement", "Movement", "English Use", "Fluency", "Participation", "Handwriting", "Notebook Neatness"];
    const rows = dims
      .map((name, idx) => {
        const y = 14 + idx * 24;
        return `
          <text x="148" y="${y + 13}" text-anchor="end" font-size="12" font-weight="700" fill="#0F172A">${name}</text>
          <rect x="158" y="${y}" width="380" height="16" rx="4" fill="#0F6A47"/>
          <text x="548" y="${y + 13}" font-size="12" font-weight="800" fill="#0F2342">5.0 / 5</text>`;
      })
      .join("");
    return `
      <div class="viz-box">
        <h3 class="viz-title">Sample Student Statistical Scorecard (n=1, Student M. B. A. • Grade 6A)</h3>
        <p class="viz-subtitle">Source: Pages 69–71 (English World 6, Oct/Nov 2026). Illustrates individual student reporting format: EW6 Exam 20/20, 6/6 continuous Grade A ratings, and 8/8 daily indicators at 5.0/5.0 (SD = 0.0).</p>
        <svg viewBox="0 0 640 212" width="100%" role="img" aria-labelledby="s18Title s18Desc">
          <title id="s18Title">Sample Student Daily 8-Indicator Scorecard (n=1)</title>
          <desc id="s18Desc">Horizontal bar chart for sample student M. B. A. showing 5.0 out of 5 across Discipline, Engagement, Movement, English Use, Fluency, Participation, Handwriting, and Notebook Neatness.</desc>
          ${rows}
        </svg>
      </div>`;
  }

  function renderSectionCustomContent(sec) {
    let html = "";

    if (sec.arabicExtract && sec.arabicExtract.length) {
      html += `
        <div class="summary-box" dir="rtl" lang="ar" style="margin-bottom:18px;">
          <strong style="display:block;color:var(--navy-900);margin-bottom:8px;">${escapeHtml(sec.arabicExtractTitle)}</strong>
          <ul style="margin:0;padding-right:18px;color:var(--ink-muted);">
            ${sec.arabicExtract.map((item) => `<li style="margin-bottom:6px;">${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>`;
    }

    if (sec.num === "03") {
      html += `
        <div class="data-table-wrap">
          <table class="exec-table">
            <thead>
              <tr><th>Period</th><th>Role &amp; Institution</th><th>Documented Impact</th></tr>
            </thead>
            <tbody>
              ${DATA.experience
                .map(
                  (e) => `
                <tr>
                  <td><strong>${escapeHtml(e.period)}</strong></td>
                  <td><strong>${escapeHtml(e.roleEn)}</strong><br><span style="color:var(--ink-muted);font-size:0.82rem;">${escapeHtml(e.orgEn)}</span></td>
                  <td><ul style="margin:0;padding-left:18px;">${e.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    }

    if (sec.num === "07") {
      html += `
        <div class="data-table-wrap">
          <table class="exec-table">
            <thead>
              <tr><th>#</th><th>Course / Program</th><th>Issuing Organization</th><th>Domain</th></tr>
            </thead>
            <tbody>
              ${DATA.courses
                .map(
                  (c) => `
                <tr>
                  <td><strong>${c.num}</strong></td>
                  <td>${escapeHtml(c.title)}</td>
                  <td>${escapeHtml(c.org)}</td>
                  <td><span class="mini-chip">${escapeHtml(c.category)}</span></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    }

    if (sec.num === "08") {
      html += `
        <h3 style="margin:0 0 10px;color:var(--navy-900);font-size:1.05rem;">8 Live Interactive Question Banks &amp; Vocabulary Web Apps (Verified URLs)</h3>
        <div class="apps-grid">
          ${DATA.interactiveApps
            .map(
              (app) => `
            <article class="app-card">
              <div>
                <h4 class="app-title">${escapeHtml(app.title)}</h4>
                <p class="app-grade">${escapeHtml(app.grade)} (Page ${app.page})</p>
                <div class="chip-row" style="margin-top:8px;">
                  ${app.features.map((f) => `<span class="mini-chip">${escapeHtml(f)}</span>`).join("")}
                </div>
              </div>
              <a class="btn btn-primary" href="${escapeHtml(app.url)}" target="_blank" rel="noopener">Launch Live App ↗ <span class="sr-only">(opens in new tab)</span></a>
            </article>`
            )
            .join("")}
        </div>`;
    }

    if (sec.num === "09") {
      html += renderSvgSupervisoryChart();
      html += `
        <div class="data-table-wrap">
          <table class="exec-table">
            <thead>
              <tr><th>#</th><th>Log Entry</th><th>Period / Date</th><th>Score</th><th dir="rtl" style="text-align:right;">Supervisor</th><th>Documented Note</th></tr>
            </thead>
            <tbody>
              ${DATA.supervisoryLog
                .map(
                  (row) => `
                <tr>
                  <td><strong>${row.id}</strong></td>
                  <td><strong>${escapeHtml(row.titleEn)}</strong><br><span lang="ar" dir="rtl" style="font-size:0.8rem;color:var(--ink-muted);">${escapeHtml(row.titleAr)}</span></td>
                  <td>${escapeHtml(row.date)}</td>
                  <td><strong>${row.score === null ? "N/R" : row.score.toFixed(1) + " / 10"}</strong></td>
                  <td lang="ar" dir="rtl" style="text-align:right;">${escapeHtml(row.supervisor)}</td>
                  <td>${escapeHtml(row.note)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    }

    if (sec.num === "11") {
      html += renderSvgRemedialChart();
      const studentRows = [
        { masked: "Student T. S. K.", gap: "Phonics, decoding & spelling", style: "Visual-Kinesthetic + Peer Buddy", target: "85% (Grade B)" },
        { masked: "Student T. A. M.", gap: "Simple sentence building & punctuation", style: "Structural-Logical + Golden Cards", target: "80% (Grade B)" },
        { masked: "Student Y. R. S.", gap: "Reading fluency & comprehension", style: "Auditory-Interactive + Guided Stories", target: "85% (Grade B)" }
      ];
      html += `
        <div class="data-table-wrap">
          <table class="exec-table">
            <thead>
              <tr><th>Learner (PII Protected)</th><th>Core Skill Gap</th><th>Multi-Modal Differentiation</th><th>Target Exit Criteria</th></tr>
            </thead>
            <tbody>
              ${studentRows
                .map(
                  (s) => `
                <tr>
                  <td><strong class="privacy-name">${escapeHtml(s.masked)}</strong></td>
                  <td>${escapeHtml(s.gap)}</td>
                  <td>${escapeHtml(s.style)}</td>
                  <td>${escapeHtml(s.target)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    }

    if (sec.num === "12") {
      html += renderSvgPeerObservationChart();
      html += `
        <div class="viz-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <strong>Parents' Evaluation Records Verification (Page 44)</strong>
            <div style="font-size:0.84rem;color:var(--ink-muted);">Decoded QR link preserved directly from Page 44.</div>
          </div>
          <a class="btn btn-gold" href="https://me-qr.com/Zogl3O4B" target="_blank" rel="noopener">Verify Parents' Evaluation QR ↗ <span class="sr-only">(opens in new tab)</span></a>
        </div>`;
    }

    if (sec.num === "13") {
      html += `
        <div class="data-table-wrap">
          <table class="exec-table">
            <thead>
              <tr><th>#</th><th>Co-Curricular Activity</th><th>Pedagogical Mission</th><th>Aim</th><th>QR Verification</th></tr>
            </thead>
            <tbody>
              ${DATA.schoolActivities
                .map(
                  (a) => `
                <tr>
                  <td><strong>${a.num}</strong></td>
                  <td><strong>${escapeHtml(a.title)}</strong></td>
                  <td>${escapeHtml(a.mission)}</td>
                  <td>${escapeHtml(a.aim)}</td>
                  <td><a class="btn btn-outline" style="min-height:44px;padding:6px 12px;font-size:0.8rem;" href="${escapeHtml(a.url)}" target="_blank" rel="noopener">Open QR ↗ <span class="sr-only">(opens in new tab)</span></a></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    }

    if (sec.num === "14") {
      html += renderSvgSupervisorRubricChart();
    }

    if (sec.num === "16") {
      html += `
        <div class="viz-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div>
            <strong>Grade 5 First-Term Syllabus Verification (Page 60)</strong>
            <div style="font-size:0.84rem;color:var(--ink-muted);">Decoded QR link from Page 60 ("Scan to verify the syllabus").</div>
          </div>
          <a class="btn btn-gold" href="https://me-qr.com/TZqEVBBi" target="_blank" rel="noopener">Verify Syllabus Plan QR ↗ <span class="sr-only">(opens in new tab)</span></a>
        </div>`;
    }

    if (sec.num === "17") {
      const totalHrs = DATA.schoolWorkshops.reduce((acc, w) => acc + w.hours, 0);
      const exhibitors = [
        { masked: "Student M. E.", topic: "Science Project (CLIL)", aim: "Practice speaking English skill", url: "https://me-qr.com/3ChEOyDG" },
        { masked: "Student N.", topic: "Linguistic QR Video Project", aim: "Practice speaking & writing English", url: "https://me-qr.com/uE5AxvE9" },
        { masked: "Student I. A.", topic: "Science Project (CLIL)", aim: "Practice speaking English skill", url: "https://me-qr.com/DtTz798U" }
      ];
      html += `
        <div class="data-table-wrap">
          <table class="exec-table">
            <thead>
              <tr><th dir="rtl" style="text-align:right;">Workshop Title (Arabic Original)</th><th>English Equivalent</th><th>Hours</th></tr>
            </thead>
            <tbody>
              ${DATA.schoolWorkshops
                .map(
                  (w) => `
                <tr>
                  <td lang="ar" dir="rtl" style="text-align:right;"><strong>${escapeHtml(w.titleAr)}</strong></td>
                  <td>${escapeHtml(w.titleEn)}</td>
                  <td><strong>${w.hours} hrs</strong></td>
                </tr>`
                )
                .join("")}
              <tr>
                <td colspan="2"><strong>Total Documented School Workshop Hours (Page 62)</strong></td>
                <td><strong>${totalHrs} hrs</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
        <h3 style="margin:0 0 8px;color:var(--navy-900);font-size:1.05rem;">Final Exhibition Student Samples &amp; Decoded Video QR Links (Page 67)</h3>
        <div class="apps-grid">
          ${exhibitors
            .map(
              (ex) => `
            <article class="app-card">
              <div>
                <h4 class="app-title privacy-name">${escapeHtml(ex.masked)}</h4>
                <p class="app-grade">${escapeHtml(ex.topic)}</p>
                <p style="font-size:0.84rem;color:var(--ink-muted);margin:6px 0 0;">Aim: ${escapeHtml(ex.aim)}</p>
              </div>
              <a class="btn btn-outline" href="${escapeHtml(ex.url)}" target="_blank" rel="noopener">Open Student QR Video ↗ <span class="sr-only">(opens in new tab)</span></a>
            </article>`
            )
            .join("")}
        </div>`;
    }

    if (sec.num === "18") {
      html += renderSvgSec18Chart();
    }

    if (sec.num === "19") {
      html += `
        <div class="viz-box" style="display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:16px;align-items:center;">
          <div>
            <h3 class="viz-title">Interactive ADL SCORM 1.2 Course — Live Player &amp; QR Access</h3>
            <p class="viz-subtitle" style="margin-bottom:10px;">دورة Google Antigravity | هندسة المهارات والاختبارات التفاعلية (12 شريحة • 6 فيديوهات HD • اختبار 30 نقطة • معيار اجتياز 80%).</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button type="button" class="btn btn-primary" data-launch-scorm="true">▶ Play Interactive SCORM 1.2 Course</button>
              <a class="btn btn-gold" href="courses/antigravity-scorm12/res/index.html" target="_blank" rel="noopener">Open in New Tab ↗ <span class="sr-only">(opens in new tab)</span></a>
            </div>
          </div>
          <div style="text-align:center;background:#FFFFFF;padding:8px;border-radius:8px;border:1px solid var(--border);">
            <img src="assets/antigravity-scorm-qr.png" alt="QR Code for Google Antigravity SCORM 1.2 Course" width="130" height="130" style="margin:0 auto;">
            <span style="font-size:0.72rem;font-weight:700;color:var(--navy-900);">Scan on Mobile</span>
          </div>
        </div>`;
    }

    return html;
  }

  function buildSearchCorpus(sec) {
    const parts = [
      sec.num,
      sec.titleEn,
      sec.titleAr,
      sec.summaryEn,
      sec.summaryAr,
      sec.frameworks.join(" "),
      sec.cards.map((c) => `${c.title} ${c.challenge} ${c.action} ${c.outcome} ${c.evidence}`).join(" ")
    ];
    if (sec.num === "03") parts.push(DATA.experience.map((e) => `${e.roleEn} ${e.orgEn} ${e.highlights.join(" ")}`).join(" "));
    if (sec.num === "07") parts.push(DATA.courses.map((c) => `${c.title} ${c.org} ${c.category}`).join(" "));
    if (sec.num === "08") parts.push(DATA.interactiveApps.map((a) => `${a.title} ${a.grade} ${a.features.join(" ")}`).join(" "));
    if (sec.num === "09") parts.push(DATA.supervisoryLog.map((r) => `${r.titleEn} ${r.titleAr} ${r.supervisor} ${r.note}`).join(" "));
    if (sec.num === "13") parts.push(DATA.schoolActivities.map((a) => `${a.title} ${a.mission} ${a.aim}`).join(" "));
    if (sec.num === "17") parts.push(DATA.schoolWorkshops.map((w) => `${w.titleEn} ${w.titleAr}`).join(" "));
    return parts.join(" ").toLowerCase();
  }

  function renderSections() {
    const container = document.getElementById("sectionsContainer");
    container.innerHTML = DATA.sections
      .map((sec) => {
        const searchIndex = buildSearchCorpus(sec);
        const roleGroups = Array.from(new Set(sec.roles.map((r) => ROLE_GROUP_MAP[r]).filter(Boolean))).join(",");

        return `
        <section class="criterion-section" id="${sec.id}" data-sec-num="${sec.num}" data-role-groups="${roleGroups}" data-search="${escapeHtml(searchIndex)}" aria-labelledby="${sec.id}-h">
          <div class="criterion-header">
            <div>
              <div class="criterion-badge-row">
                <span class="criterion-num">CRITERION ${sec.num} / 18</span>
                <span class="page-pill">Original ${escapeHtml(sec.pageRangeLabel)}</span>
                <span class="role-outside-pill" hidden>Outside selected role filter</span>
              </div>
              <h2 id="${sec.id}-h" class="criterion-title-en">${escapeHtml(sec.titleEn)}</h2>
              <p class="criterion-title-ar" lang="ar" dir="rtl">${escapeHtml(sec.titleAr)}</p>
            </div>
            <div class="framework-tags">
              ${sec.frameworks.map((fw) => `<span class="framework-tag">${escapeHtml(fw)}</span>`).join("")}
            </div>
          </div>

          <div class="bilingual-summary-grid">
            <div class="summary-box" dir="ltr" lang="en">
              <p>${escapeHtml(sec.summaryEn)}</p>
            </div>
            <div class="summary-box" dir="rtl" lang="ar">
              <p>${escapeHtml(sec.summaryAr)}</p>
            </div>
          </div>

          ${
            sec.privacyNotes
              ? `<div class="privacy-banner"><strong>Privacy Governance:</strong> ${escapeHtml(sec.privacyNotes)}</div>`
              : ""
          }

          <div class="cards-stack">
            ${sec.cards
              .map(
                (card, idx) => `
              <details class="evidence-details" ${idx === 0 ? "open" : ""}>
                <summary class="evidence-summary">
                  <span><span class="evidence-chevron" aria-hidden="true">▾</span>${escapeHtml(card.title)}</span>
                  <span style="font-size:0.78rem;color:var(--gold-text);">Challenge → Action → Outcome → Impact</span>
                </summary>
                <div class="evidence-body">
                  <div class="cao-cell"><span class="cao-label">Challenge</span><p class="cao-text">${escapeHtml(card.challenge)}</p></div>
                  <div class="cao-cell"><span class="cao-label">Professional Action</span><p class="cao-text">${escapeHtml(card.action)}</p></div>
                  <div class="cao-cell"><span class="cao-label">Educational Outcome</span><p class="cao-text">${escapeHtml(card.outcome)}</p></div>
                  <div class="cao-cell"><span class="cao-label">Measurable Impact</span><p class="cao-text">${escapeHtml(card.impact)}</p></div>
                  <div class="cao-cell" style="grid-column:1 / -1;"><span class="cao-label">Supporting Evidence</span><p class="cao-text">${escapeHtml(card.evidence)}</p></div>
                </div>
              </details>`
              )
              .join("")}
          </div>

          ${renderSectionCustomContent(sec)}

          <div class="plates-heading">
            <span>Restored Archival Evidence Plates (${sec.pages.length} ${sec.pages.length === 1 ? "Page" : "Pages"} — Click any plate to zoom 300 PPI)</span>
          </div>
          <div class="plates-grid">
            ${sec.pages
              .map((pno) => {
                const dims = getThumbDims(pno);
                const pp = pad2(pno);
                return `
                <article class="plate-card">
                  <button type="button" class="plate-thumb-btn" data-open-page="${pno}" aria-label="Inspect book page ${pno} in full-screen lightbox">
                    <img src="book_pages/book_page_${pp}_thumb.webp" alt="Enhanced portfolio book page ${pno} — ${escapeHtml(sec.titleEn)}" width="${dims.w}" height="${dims.h}" loading="lazy" decoding="async">
                  </button>
                  <div class="plate-caption">
                    <span>Book Page ${pno}</span>
                    <span class="plate-zoom-tag">Inspect HD</span>
                  </div>
                </article>`;
              })
              .join("")}
          </div>
        </section>`;
      })
      .join("");
  }

  function renderFrameworksAndCompetencies() {
    document.getElementById("frameworksGrid").innerHTML = DATA.internationalFrameworks
      .map(
        (fw) => `
      <article class="comp-card">
        <h4 class="comp-title">${escapeHtml(fw.framework)}</h4>
        <p class="comp-proof">${escapeHtml(fw.alignment)}</p>
      </article>`
      )
      .join("");

    document.getElementById("competencyGrid").innerHTML = DATA.competencyMatrix
      .map(
        (c) => `
      <article class="comp-card">
        <h4 class="comp-title">${escapeHtml(c.domain)}</h4>
        <div class="comp-ev">Evidence: ${escapeHtml(c.evidence)}</div>
        <p class="comp-proof">${escapeHtml(c.proof)}</p>
      </article>`
      )
      .join("");
  }

  function renderHrQuickModal() {
    const body = document.getElementById("hrModalBody");
    body.innerHTML = `
      <div class="bilingual-summary-grid" style="margin-bottom:16px;">
        <div class="summary-box" dir="ltr">
          <strong style="color:var(--navy-900);display:block;margin-bottom:6px;">Candidate Snapshot (30–60s Recruiter Brief)</strong>
          <p>${escapeHtml(DATA.owner.summaryEn)}</p>
        </div>
        <div class="summary-box" dir="rtl" lang="ar">
          <strong style="color:var(--navy-900);display:block;margin-bottom:6px;">الملخص القيادي السريع</strong>
          <p>${escapeHtml(DATA.owner.summaryAr)}</p>
        </div>
      </div>

      <h3 style="margin:0 0 8px;color:var(--navy-900);font-size:1rem;">Target International &amp; Leadership Roles Supported by Evidence</h3>
      <div class="chip-row" style="margin-bottom:16px;">
        ${DATA.targetRoles.map((r) => `<span class="framework-tag">${escapeHtml(r.labelEn)}</span>`).join("")}
      </div>

      <div class="kpi-strip" style="margin-bottom:16px;">
        <div class="kpi-card"><div class="kpi-value">ETEC</div><div class="kpi-label">Professional Teacher License</div></div>
        <div class="kpi-card gold"><div class="kpi-value">ASU TESOL</div><div class="kpi-label">+ Cambridge PD &amp; British Council</div></div>
        <div class="kpi-card crimson"><div class="kpi-value">5 / 5</div><div class="kpi-label">Education Office Supervisor Rating</div></div>
        <div class="kpi-card"><div class="kpi-value">8 Apps</div><div class="kpi-label">Live GitHub Pages + 14 QR Proofs</div></div>
      </div>

      <h3 style="margin:0 0 8px;color:var(--navy-900);font-size:1rem;">Recruitment-Ready Deliverables &amp; Contact</h3>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:16px;">
        <a class="btn btn-primary" href="deliverables/Hamada_Dife_International_Teaching_Portfolio_Enhanced_A4_300PPI.pdf" target="_blank" rel="noopener">Download Enhanced A4 PDF Portfolio <span class="sr-only">(opens in new tab)</span></a>
        <a class="btn btn-gold" href="deliverables/Hamada_Dife_HR_Executive_Summary.pdf" target="_blank" rel="noopener">Download HR Executive Summary (PDF) <span class="sr-only">(opens in new tab)</span></a>
        <a class="btn btn-outline" href="deliverables/Hamada_Dife_ATS_Professional_Profile.docx" download>Download ATS Profile (DOCX)</a>
        <a class="btn btn-outline" href="deliverables/Technical_and_QA_Executive_Report.pdf" target="_blank" rel="noopener">Technical &amp; QA Report (PDF) <span class="sr-only">(opens in new tab)</span></a>
      </div>
      <p style="margin:0;font-size:0.88rem;color:var(--ink-muted);">
        <strong>Direct Contact:</strong> <a href="mailto:${escapeHtml(DATA.owner.email)}">${escapeHtml(DATA.owner.email)}</a> •
        <a href="tel:+966542914561">${escapeHtml(DATA.owner.phone)}</a> •
        <a href="${escapeHtml(DATA.owner.linkedin)}" target="_blank" rel="noopener">linkedin.com/in/hamadadife <span class="sr-only">(opens in new tab)</span></a>
      </p>`;
  }

  function applyRoleAndSearchFilters() {
    const query = (document.getElementById("portfolioSearch").value || "").trim().toLowerCase();
    const sections = document.querySelectorAll(".criterion-section");
    let visibleCount = 0;

    sections.forEach((el) => {
      const groups = (el.dataset.roleGroups || "").split(",");
      const matchesRole = activeRoleFilter === "all" || groups.includes(activeRoleFilter);
      const matchesSearch = !query || (el.dataset.search || "").includes(query);

      el.hidden = !matchesSearch;
      if (matchesSearch) visibleCount++;

      el.classList.toggle("role-highlighted", activeRoleFilter !== "all" && matchesRole && matchesSearch);
      el.classList.toggle("role-dimmed", activeRoleFilter !== "all" && !matchesRole && matchesSearch);
      const outsidePill = el.querySelector(".role-outside-pill");
      if (outsidePill) outsidePill.hidden = !(activeRoleFilter !== "all" && !matchesRole && matchesSearch);
    });

    document.querySelectorAll(".rail-link").forEach((a) => {
      const groups = (a.dataset.roleGroups || "").split(",");
      a.classList.toggle("rail-matched", activeRoleFilter !== "all" && groups.includes(activeRoleFilter));
    });

    document.getElementById("searchEmptyState").hidden = visibleCount > 0;

    const status = document.getElementById("searchStatus");
    if (query) {
      status.textContent = `Showing ${visibleCount} of 19 criteria matching "${query}"`;
    } else if (activeRoleFilter !== "all") {
      status.textContent = `Highlighting criteria matched to "${activeRoleFilter}" (all 19 criteria remain in original order)`;
    } else {
      status.textContent = "";
    }
  }

  function setBackgroundInert(isInert) {
    ["siteHeader", "flipbookView", "top", "siteFooter", "backToTopBtn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.inert = isInert;
    });
  }

  function getFocusableEls(container) {
    return Array.from(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
  }

  function openModal(modalEl) {
    lastFocusedEl = document.activeElement;
    activeModalEl = modalEl;
    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
    setBackgroundInert(true);
    const focusables = getFocusableEls(modalEl);
    const closeBtn = modalEl.querySelector("#closeHrModalBtn, #closeLightboxBtn") || focusables[0];
    if (closeBtn) closeBtn.focus();
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    activeModalEl = null;
    document.body.style.overflow = "";
    setBackgroundInert(false);
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function updateLightboxPage(pno) {
    currentLightboxPage = Math.max(1, Math.min(74, pno));
    const pp = pad2(currentLightboxPage);
    const sec = DATA.sections.find((s) => s.pages.includes(currentLightboxPage));
    const img = document.getElementById("lightboxImg");
    img.src = `book_pages/book_page_${pp}_hd.webp`;
    img.alt = `Portfolio Book Page ${currentLightboxPage} — ${sec ? sec.titleEn : ""}`;
    img.classList.toggle("fit-mode", lightboxFitMode);
    img.style.width = lightboxFitMode ? "auto" : `${currentZoomPct}%`;

    const modeLabel = lightboxFitMode ? "Fit Screen" : `${currentZoomPct}%`;
    document.getElementById("lightboxTitle").textContent = `Book Page ${currentLightboxPage} of 74`;
    document.getElementById("lightboxMeta").textContent = sec ? `Criterion ${sec.num}: ${sec.titleEn} (${modeLabel})` : `(${modeLabel})`;
    document.getElementById("lbDownload300Btn").href = `book_pages/book_page_${pp}_hd.webp`;

    document.getElementById("lbPrevBtn").disabled = currentLightboxPage <= 1;
    document.getElementById("lbNextBtn").disabled = currentLightboxPage >= 74;
    document.getElementById("lbZoomOutBtn").disabled = !lightboxFitMode && currentZoomPct <= 50;
    document.getElementById("lbZoomInBtn").disabled = !lightboxFitMode && currentZoomPct >= 250;
  }

  function setupEvents() {
    document.querySelectorAll("[data-role-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeRoleFilter = btn.dataset.roleFilter;
        document.querySelectorAll("[data-role-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        applyRoleAndSearchFilters();
      });
    });

    const searchInput = document.getElementById("portfolioSearch");
    searchInput.addEventListener("input", applyRoleAndSearchFilters);
    document.getElementById("clearSearchBtn").addEventListener("click", () => {
      searchInput.value = "";
      applyRoleAndSearchFilters();
      searchInput.focus();
    });

    // Public PII Shield Governance notice (no full student names exposed in client-side JS)
    document.getElementById("privacyInfoBtn").addEventListener("click", () => {
      const sec11 = document.getElementById("sec-11-remedial");
      if (sec11) sec11.scrollIntoView({ behavior: "smooth" });
    });

    // Mobile collapsible criteria rail
    const rail = document.getElementById("criteriaRail");
    const railToggle = document.getElementById("railMobileToggle");
    railToggle.addEventListener("click", () => {
      const isOpen = rail.classList.toggle("rail-open");
      railToggle.setAttribute("aria-expanded", String(isOpen));
      railToggle.textContent = isOpen ? "Hide Criteria List" : "Browse 18 Criteria";
    });
    document.getElementById("criteriaRailList").addEventListener("click", (ev) => {
      if (ev.target.closest(".rail-link") && window.innerWidth <= 1080) {
        rail.classList.remove("rail-open");
        railToggle.setAttribute("aria-expanded", "false");
        railToggle.textContent = "Browse 18 Criteria";
      }
    });

    const hrModal = document.getElementById("hrModal");
    document.getElementById("openHrQuickBtn").addEventListener("click", () => {
      renderHrQuickModal();
      openModal(hrModal);
    });
    document.getElementById("heroHrBtn").addEventListener("click", () => {
      renderHrQuickModal();
      openModal(hrModal);
    });
    document.getElementById("closeHrModalBtn").addEventListener("click", () => closeModal(hrModal));

    const lbModal = document.getElementById("lightboxModal");
    document.getElementById("openGalleryAllBtn").addEventListener("click", () => {
      lightboxFitMode = true;
      currentZoomPct = 100;
      updateLightboxPage(1);
      openModal(lbModal);
    });
    document.getElementById("closeLightboxBtn").addEventListener("click", () => closeModal(lbModal));

    document.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-open-page]");
      if (btn) {
        lightboxFitMode = true;
        currentZoomPct = 100;
        updateLightboxPage(Number(btn.dataset.openPage));
        openModal(lbModal);
      }
      if (ev.target === hrModal) closeModal(hrModal);
      if (ev.target === lbModal) closeModal(lbModal);
    });

    document.getElementById("lbPrevBtn").addEventListener("click", () => updateLightboxPage(currentLightboxPage - 1));
    document.getElementById("lbNextBtn").addEventListener("click", () => updateLightboxPage(currentLightboxPage + 1));
    document.getElementById("lbFitBtn").addEventListener("click", () => {
      lightboxFitMode = true;
      updateLightboxPage(currentLightboxPage);
    });
    document.getElementById("lbZoomInBtn").addEventListener("click", () => {
      lightboxFitMode = false;
      currentZoomPct = Math.min(250, currentZoomPct + 25);
      updateLightboxPage(currentLightboxPage);
    });
    document.getElementById("lbZoomOutBtn").addEventListener("click", () => {
      lightboxFitMode = false;
      currentZoomPct = Math.max(50, currentZoomPct - 25);
      updateLightboxPage(currentLightboxPage);
    });
    document.getElementById("lbZoomResetBtn").addEventListener("click", () => {
      lightboxFitMode = false;
      currentZoomPct = 100;
      updateLightboxPage(currentLightboxPage);
    });

    document.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        searchInput.focus();
      }
      if (activeModalEl && ev.key === "Tab") {
        const focusables = getFocusableEls(activeModalEl);
        if (focusables.length) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        }
      }
      if (ev.key === "Escape") {
        if (!lbModal.hidden) closeModal(lbModal);
        else if (!hrModal.hidden) closeModal(hrModal);
      }
      if (!lbModal.hidden) {
        const stage = document.getElementById("lightboxStage");
        const inStage = document.activeElement === stage;
        if (ev.key === "ArrowLeft" && !inStage) {
          ev.preventDefault();
          updateLightboxPage(currentLightboxPage - 1);
        }
        if (ev.key === "ArrowRight" && !inStage) {
          ev.preventDefault();
          updateLightboxPage(currentLightboxPage + 1);
        }
        if (ev.key === "+" || ev.key === "=") {
          lightboxFitMode = false;
          currentZoomPct = Math.min(250, currentZoomPct + 25);
          updateLightboxPage(currentLightboxPage);
        }
        if (ev.key === "-") {
          lightboxFitMode = false;
          currentZoomPct = Math.max(50, currentZoomPct - 25);
          updateLightboxPage(currentLightboxPage);
        }
      }
    });

    const backBtn = document.getElementById("backToTopBtn");
    backBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    window.addEventListener(
      "scroll",
      () => {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(100, Math.round((window.scrollY / docH) * 100)) : 0;
        document.getElementById("scrollProgressBar").style.width = `${pct}%`;
        backBtn.hidden = window.scrollY < 450;
      },
      { passive: true }
    );

    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.id;
              document.querySelectorAll(".rail-link").forEach((a) => {
                const isAct = a.dataset.railId === id;
                a.classList.toggle("active", isAct);
                if (isAct) a.setAttribute("aria-current", "true");
                else a.removeAttribute("aria-current");
              });
            }
          });
        },
        { rootMargin: "-25% 0px -65% 0px" }
      );
      document.querySelectorAll(".criterion-section").forEach((s) => obs.observe(s));
    }
  }

  renderHeroAndRail();
  renderSections();
  renderFrameworksAndCompetencies();
  setupEvents();
})();
