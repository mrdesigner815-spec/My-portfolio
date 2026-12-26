/* Portfolio assistant robot: answers questions about Hamada Dife's career in Arabic + English.
   Fully client-side: answers come from the knowledge base below and PORTFOLIO_DATA. */
(function () {
  "use strict";

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;
  const O = DATA.owner;

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function norm(t) {
    return String(t)
      .toLowerCase()
      .replace(/[ً-ْـ]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const courseList = DATA.courses.map((c) => `${c.title} — ${c.org}`);
  const expAr = [
    "2022 – الآن: معلم لغة إنجليزية في مدارس أجيال المواهب الأهلية بالخبر (السعودية).",
    "2018 – 2021: وكيل منسق أكاديمية اللغة الإنجليزية ومدرّب لمسارات SAT وIGCSE.",
    "2018 – 2020: وكيل رئيس قسم اللغة الإنجليزية ومعلم في مدرسة أكسفورد شبه الدولية.",
    "2015 – 2017: معلم لغة إنجليزية في مدرسة الرسالة للغات (مصر)، وحصل على لقب «المعلم المثالي»."
  ];
  const expEn = DATA.experience.map((e) => `${e.period}: ${e.roleEn} — ${e.orgEn}.`);

  const KB = [
    {
      id: "greet",
      keys: ["مرحبا", "اهلا", "السلام", "هاي", "صباح", "مساء", "hello", "hi", "hey", "good morning", "salam"],
      ar: "أهلاً وسهلاً! 😊 أنا المساعد الذكي لملف إنجاز الأستاذ حمادة ضيف. اسألني عن مساره المهني، خبراته، مؤهلاته، دوراته، أو إنجازاته.",
      en: "Hello and welcome! 😊 I'm the portfolio assistant of Mr. Hamada Dife. Ask me about his career path, experience, qualifications, courses or achievements."
    },
    {
      id: "about",
      keys: ["من هو", "مين", "عرفني", "نبذه", "تعريف", "who is", "about", "introduce", "tell me about", "summary", "profile"],
      ar: `الأستاذ حمادة محمد ضيف معلم لغة إنجليزية مرخّص مهنياً من هيئة تقويم التعليم والتدريب (ETEC)، ومصمم مناهج وتعليم تفاعلي، بخبرة تزيد على 10 سنوات (2015 – الآن). يعمل حالياً في مدارس أجيال المواهب الأهلية بالخبر، ويجمع بين التدريس والقيادة الأكاديمية وتوظيف الذكاء الاصطناعي في التعليم.`,
      en: `Mr. Hamada Mohamed Dife is an ETEC-licensed ESL teacher and curriculum & instructional designer with 10+ years of experience (2015–present). He currently teaches at Ajyal Al-Mawaheb Private Schools in Al Khobar, combining classroom teaching, academic leadership and AI-powered educational design.`
    },
    {
      id: "career",
      keys: ["مسار", "مهني", "خبره", "خبرات", "الحياه العمليه", "عمل", "اشتغل", "وظائف سابقه", "سنوات", "career", "experience", "work history", "worked", "jobs", "years", "path", "background"],
      ar: "المسار المهني باختصار:\n• " + expAr.join("\n• "),
      en: "Career path in brief:\n• " + expEn.join("\n• ")
    },
    {
      id: "current",
      keys: ["حاليا", "الان", "يعمل اين", "اين يعمل", "مدرسته", "المدرسه", "اجيال", "الخبر", "current", "currently", "now", "school", "where does he work", "ajyal"],
      ar: "يعمل حالياً (منذ سبتمبر 2022) معلماً للغة الإنجليزية في مدارس أجيال المواهب الأهلية بالخبر، ويدرّس مناهج English World 5/6 وTop Goal 2/3 للصفوف العليا في المرحلة الابتدائية (خامس/أ، سادس/أ، سادس/ب).",
      en: "Since September 2022 he has been an English teacher at Ajyal Al-Mawaheb Private Schools, Al Khobar, teaching English World 5/6 and Top Goal 2/3 to upper-primary classes (5A, 6A, 6B)."
    },
    {
      id: "education",
      keys: ["مؤهل", "مؤهلات", "شهاده جامعيه", "جامعه", "بكالوريوس", "دراسه", "تخرج", "الازهر", "education", "degree", "university", "bachelor", "graduate", "qualification", "qualifications", "study"],
      ar: `${O.educationAr}.\nكما يحمل ${O.licenseAr}.`,
      en: `${O.educationEn}.\nHe also holds the ${O.licenseEn}.`
    },
    {
      id: "license",
      keys: ["رخصه", "مهنيه", "هيئه تقويم", "etec", "license", "licensed"],
      ar: `نعم، هو حاصل على ${O.licenseAr}.`,
      en: `Yes — he holds the ${O.licenseEn}.`
    },
    {
      id: "courses",
      keys: ["دورات", "دوره", "شهادات", "تدريب", "تطوير مهني", "تيسول", "courses", "course", "certificates", "certificate", "training", "tesol", "cpd"],
      ar: `أتمّ ${DATA.courses.length} دورة تدريبية دولية ومحلية موثقة، أبرزها: TESOL من جامعة ولاية أريزونا، ودورات Oxford وBritish Council وCambridge وPearson وIELTS (IDP) وETS، والذكاء الاصطناعي التوليدي من Microsoft وLinkedIn، وموارد التعليم المفتوحة من UNESCO. بالإضافة إلى 60 ساعة من ورش العمل المدرسية (البنائية، بلوم، بناء الاختبارات، الحوكمة، Agile، التعلم النشط).`,
      en: `He has completed ${DATA.courses.length} documented courses, including:\n• ` + courseList.slice(0, 10).join("\n• ") + `\n…plus 60 hours of school workshops (Constructivism, Bloom's, Test Construction, Governance, Agile, Active Learning).`
    },
    {
      id: "curricula",
      keys: ["مناهج", "منهج", "يدرس", "صفوف", "مراحل", "ايجي", "سات", "curriculum", "curricula", "teach", "teaches", "igcse", "sat", "ib", "grades", "english world", "top goal"],
      ar: "يدرّس حالياً English World 5/6 وTop Goal 2/3، وله خبرة سابقة في تدريس مسارات SAT وIGCSE (2018 – 2021)، ومعرفة موثقة بمناهج IB وOxford Discover وHarcourt وCommon Core وClose Up.",
      en: "He currently teaches English World 5/6 and Top Goal 2/3, with prior SAT and IGCSE teaching (2018–2021) and documented familiarity with IB, Oxford Discover, Harcourt, Common Core and Close Up."
    },
    {
      id: "tech",
      keys: ["ذكاء", "اصطناعي", "تقنيه", "تكنولوجيا", "تطبيقات", "تطبيق", "رقمي", "سكورم", "منصه", "ai", "artificial", "technology", "tech", "apps", "app", "digital", "scorm", "edtech", "web"],
      ar: "يوظّف التقنية والذكاء الاصطناعي بشكل عملي: صمّم 8 تطبيقات ويب تفاعلية منشورة (بنوك أسئلة ومراكز مفردات بالصوت والتغذية الراجعة)، ودورة تفاعلية بمعيار SCORM 1.2 (Google Antigravity)، ويستخدم Quizizz وKahoot وWordwall وClassPoint وClassDojo. وحصل على تدريب في الذكاء الاصطناعي التوليدي (Microsoft & LinkedIn) وهندسة الأوامر (دبي) وبناء موظفين بالذكاء الاصطناعي (Claude Lab).",
      en: "He applies EdTech and AI in practice: 8 live interactive web apps (question banks and vocabulary hubs with audio and feedback), a SCORM 1.2 interactive course (Google Antigravity), and tools such as Quizizz, Kahoot, Wordwall, ClassPoint and ClassDojo. Trained in Generative AI (Microsoft & LinkedIn), prompt engineering (Dubai) and building AI employees (Claude Lab)."
    },
    {
      id: "innovations",
      keys: ["ابتكار", "ابتكارات", "ابتكاراتي", "مبتكر", "اختراع", "تحليل البيانات", "brainquake", "tracker", "test reports", "فجوات", "innovation", "innovations", "innovative", "invented", "data analysis"],
      ar: "ابتكر ثلاثة مواقع تعليمية لفصوله:\n• Brainquake: اختبارات مباشرة يدخلها الطلاب من الآيباد، مع تقارير تشخيصية حسب الوحدة والمهارة.\n• Ajyal Class Tracker: تقييم يومي لثماني مهارات صفية مع تحليل إحصائي أسبوعي.\n• Ajyal English Test Reports: تقارير اختبارات تكشف الفجوات التعليمية ونقاط القوة والضعف.\nتجد العرض في الصفحات 104 – 109، وكل البيانات فيه وهمية.",
      en: "He created three educational web apps for his classroom:\n• Brainquake: live quizzes students join from their iPads, with diagnostic reports by unit and skill.\n• Ajyal Class Tracker: daily ratings of eight classroom skills with a weekly statistical analysis.\n• Ajyal English Test Reports: test reports that reveal learning gaps, strengths and weaknesses.\nSee pages 104–109; all data shown there is demo data."
    },
    {
      id: "achievements",
      keys: ["انجاز", "انجازات", "تقييم", "ممتاز", "مشرف", "زياره", "تميز", "جوائز", "شكر", "achievement", "achievements", "rating", "evaluation", "supervisor", "excellent", "award", "awards", "recognition"],
      ar: "من أبرز إنجازاته:\n• تقييم «ممتاز 5/5» من مشرف مكتب التعليم بالخبر (أغسطس 2023).\n• 20/20 مؤشراً إيجابياً في زيارة الدرس التطبيقي من زميل.\n• درجات متابعة إشرافية بين 8.4 و9.6 من 10.\n• لقب «المعلم المثالي» وتكريم في يوم المعلم وشهادات شكر وتقدير.\n• ثناء موثّق من أولياء الأمور.",
      en: "Key achievements:\n• 'Excellent (5/5)' rating from the Al-Khobar Education Office supervisor (Aug 2023).\n• 20/20 positive indicators in a peer lesson observation.\n• Supervisory follow-up scores between 8.4 and 9.6 out of 10.\n• 'Ideal Teacher' award, Teacher's Day honoring and appreciation certificates.\n• Documented praise from parents."
    },
    {
      id: "leadership",
      keys: ["قياده", "قيادي", "رئيس قسم", "منسق", "اشراف", "لجان", "اختبارات", "leadership", "leader", "coordinator", "head of", "department", "committee", "mentor"],
      ar: "له خبرة قيادية: وكيل رئيس قسم اللغة الإنجليزية (2018 – 2020)، ووكيل منسق أكاديمية اللغة الإنجليزية (2018 – 2021)، وقيادة لجان الاختبارات والكنترول، وتقديم ورش تدريبية للمعلمين في التعلم النشط.",
      en: "Leadership experience: Vice Head of the English Department (2018–2020), Vice English Academy Coordinator (2018–2021), examination committee leadership, and teacher-training workshops on active learning."
    },
    {
      id: "activities",
      keys: ["انشطه", "نشاط", "فعاليات", "مبادرات", "activities", "activity", "initiatives", "events"],
      ar: "نفّذ أنشطة صفية ولا صفية متنوعة، منها: «المعلم الصغير»، و«التاجر الصغير»، ولعب الأدوار لمهارة التحدث، و«من سيربح المليون» للمراجعة، وتحدي ركلات الجزاء، وتدريب فريق كرة القدم، والإذاعة المدرسية، وعرض مشاريع العلوم بالإنجليزية.",
      en: "Activities include: The Young Teacher, The Young Trader simulation, speaking role-plays, 'Who Wants to Be a Millionaire?' revision, a penalty-questions challenge, football team coaching, school broadcasting and science project presentations in English."
    },
    {
      id: "strategies",
      keys: ["استراتيجيات", "طريقه التدريس", "اسلوب", "اساليب", "فروق فرديه", "علاجي", "ضعاف", "strategies", "methods", "approach", "teaching style", "differentiation", "remedial", "intervention"],
      ar: "يعتمد التعلم النشط المتمركز حول الطالب: Think-Pair-Share، والاستجابة الجسدية الكاملة (TPR)، والاكتشاف الموجّه، والتعلم البنائي، مع مراعاة الفروق الفردية. وصمّم خطة علاجية لمدة 6 أسابيع (18 حصة) بمعيار إتقان ≥ 80%.",
      en: "He uses active, student-centred learning: Think-Pair-Share, TPR, guided discovery and constructivist learning with differentiated instruction — plus a 6-week, 18-session remedial plan with an ≥80% mastery exit criterion."
    },
    {
      id: "roles",
      keys: ["يناسب", "وظيفه", "وظائف", "توظيف", "مؤهل لـ", "منصب", "roles", "role", "position", "positions", "hire", "hiring", "suitable", "fit"],
      ar: "يناسب الأدوار التالية: " + DATA.targetRoles.map((r) => r.labelAr).join("، ") + ".",
      en: "Suitable roles: " + DATA.targetRoles.map((r) => r.labelEn).join(", ") + "."
    },
    {
      id: "parents",
      keys: ["اولياء الامور", "ولي امر", "اهالي", "parents", "parent", "families"],
      ar: "يحرص على شراكة قوية مع أولياء الأمور، ويضم الملف تقييمات أولياء الأمور عبر المنصة و19 رسالة ثناء موثقة (مع إخفاء الأسماء حفاظاً على الخصوصية).",
      en: "He builds strong partnerships with parents; the portfolio includes platform evaluations from parents and 19 documented praise messages (names masked for privacy)."
    },
    {
      id: "schedule",
      keys: ["جدول", "حصص", "نصاب", "schedule", "timetable", "sessions", "periods"],
      ar: "في الفصل الدراسي الأول 1448هـ يدرّس 12 حصة لغة إنجليزية أسبوعياً لفصول سادس/أ وسادس/ب وخامس/أ، من الأحد إلى الخميس.",
      en: "In the first term of 1448 H he teaches 12 English sessions per week to classes 6A, 6B and 5A, Sunday to Thursday."
    },
    {
      id: "contact",
      keys: ["تواصل", "رقم", "جوال", "هاتف", "ايميل", "بريد", "لينكد", "contact", "email", "phone", "mobile", "linkedin", "reach"],
      ar: `للتواصل مع الأستاذ حمادة ضيف:\n📞 ${O.phone}\n✉️ ${O.email}\n🔗 LinkedIn: linkedin.com/in/hamadadife`,
      en: `Contact Mr. Hamada Dife:\n📞 ${O.phone}\n✉️ ${O.email}\n🔗 LinkedIn: linkedin.com/in/hamadadife`
    },
    {
      id: "location",
      keys: ["يسكن", "مقيم", "مدينه", "بلد", "جنسيه", "location", "based", "city", "live", "lives"],
      ar: `مقيم في ${O.locationAr}.`,
      en: `Based in ${O.locationEn}.`
    },
    {
      id: "thanks",
      keys: ["شكرا", "مشكور", "يعطيك العافيه", "thanks", "thank you", "great", "awesome"],
      ar: "العفو! سعيد بخدمتك 🌟 هل تريد معرفة شيء آخر عن الأستاذ حمادة؟",
      en: "You're welcome! 🌟 Anything else you'd like to know about Mr. Hamada?"
    }
  ];

  const KBN = KB.map((k) => ({ ...k, nkeys: k.keys.map(norm) }));

  function answer(q) {
    const nq = " " + norm(q) + " ";
    let best = null;
    let bestScore = 0;
    KBN.forEach((k) => {
      let score = 0;
      k.nkeys.forEach((key) => {
        if (key && nq.includes(key)) score += key.length > 4 ? 2 : 1;
      });
      if (score > bestScore) {
        bestScore = score;
        best = k;
      }
    });
    if (!best) {
      return {
        ar: "لم أفهم سؤالك تماماً 🤔 جرّب أن تسألني عن: المسار المهني، المؤهلات، الدورات، الإنجازات، التقنية والذكاء الاصطناعي، أو طرق التواصل.",
        en: "I didn't quite get that 🤔 Try asking about his career path, qualifications, courses, achievements, EdTech & AI, or contact details."
      };
    }
    return best;
  }

  const SUGGESTIONS = [
    { q: "من هو الأستاذ حمادة ضيف؟" },
    { q: "ما هو مساره المهني؟" },
    { q: "What are his qualifications?" },
    { q: "أين يعمل حالياً؟" },
    { q: "ما أبرز إنجازاته؟" },
    { q: "What courses has he completed?" },
    { q: "كيف يوظف الذكاء الاصطناعي في التعليم؟" },
    { q: "What leadership experience does he have?" },
    { q: "ما الوظائف التي تناسبه؟" },
    { q: "كيف أتواصل معه؟" }
  ];

  const ROBOT_SVG = `
    <svg viewBox="0 0 64 64" aria-hidden="true" class="bot-svg">
      <line x1="32" y1="6" x2="32" y2="14" stroke="#B68A35" stroke-width="3" stroke-linecap="round"/>
      <circle cx="32" cy="6" r="4" fill="#FBBF24" class="bot-antenna"/>
      <rect x="10" y="14" width="44" height="34" rx="12" fill="#FFFFFF" stroke="#0F2342" stroke-width="3"/>
      <rect x="16" y="21" width="32" height="18" rx="9" fill="#0F2342"/>
      <g class="bot-eyes"><circle cx="25" cy="30" r="4" fill="#5EEAD4"/><circle cx="39" cy="30" r="4" fill="#5EEAD4"/></g>
      <path d="M26 43 Q32 47 38 43" stroke="#0F2342" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="4" y="26" width="6" height="12" rx="3" fill="#B68A35"/><rect x="54" y="26" width="6" height="12" rx="3" fill="#B68A35"/>
      <rect x="22" y="50" width="20" height="8" rx="4" fill="#0F2342"/>
    </svg>`;

  const root = document.createElement("div");
  root.className = "bot-root";
  root.innerHTML = `
    <button type="button" class="bot-fab" id="botFab" aria-expanded="false" aria-controls="botPanel" aria-label="Open portfolio assistant chat">
      ${ROBOT_SVG}
      <span class="bot-fab-tip" lang="ar" dir="rtl">اسألني عن حمادة 👋</span>
    </button>
    <section class="bot-panel" id="botPanel" role="dialog" aria-label="Portfolio assistant chat" hidden>
      <header class="bot-head">
        <div class="bot-avatar">${ROBOT_SVG}</div>
        <div class="bot-title"><strong>المساعد الذكي · Portfolio Bot</strong><span><i class="bot-online"></i> متصل الآن · Online</span></div>
        <button type="button" class="bot-close" id="botClose" aria-label="Close chat">✕</button>
      </header>
      <div class="bot-msgs" id="botMsgs" aria-live="polite"></div>
      <div class="bot-suggest" id="botSuggest"></div>
      <form class="bot-form" id="botForm" autocomplete="off">
        <label for="botInput" class="sr-only">اكتب سؤالك</label>
        <input id="botInput" type="text" placeholder="اكتب سؤالك… / Type your question…" maxlength="300">
        <button type="submit" class="bot-send" aria-label="Send">➤</button>
      </form>
    </section>`;
  document.body.appendChild(root);

  const fab = root.querySelector("#botFab");
  const panel = root.querySelector("#botPanel");
  const msgs = root.querySelector("#botMsgs");
  const sugg = root.querySelector("#botSuggest");
  const form = root.querySelector("#botForm");
  const input = root.querySelector("#botInput");
  let greeted = false;

  sugg.innerHTML = SUGGESTIONS.map((s) => `<button type="button" class="bot-chip" dir="auto">${esc(s.q)}</button>`).join("");

  // Isolate Latin runs inside Arabic text so mixed-direction sentences stay in order
  function fmt(t) {
    return String(t)
      .split(/([A-Za-z+][A-Za-z0-9 .\/&+\-()'’:@]*[A-Za-z0-9)])/)
      .map((part, i) => (i % 2 ? `<bdi dir="ltr">${esc(part)}</bdi>` : esc(part)))
      .join("")
      .replace(/\n/g, "<br>");
  }

  function addUser(text) {
    const d = document.createElement("div");
    d.className = "bot-msg user";
    d.setAttribute("dir", "auto");
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function addBot(a, delay) {
    const typing = document.createElement("div");
    typing.className = "bot-msg bot typing";
    typing.innerHTML = "<span></span><span></span><span></span>";
    msgs.appendChild(typing);
    msgs.scrollTop = msgs.scrollHeight;
    setTimeout(() => {
      typing.remove();
      const d = document.createElement("div");
      d.className = "bot-msg bot";
      d.innerHTML = `<div class="bot-ar" lang="ar" dir="rtl">${fmt(a.ar)}</div><div class="bot-sep"></div><div class="bot-en" lang="en" dir="ltr">${fmt(a.en)}</div>`;
      msgs.appendChild(d);
      msgs.scrollTop = msgs.scrollHeight;
    }, delay);
  }

  function ask(q) {
    q = String(q || "").trim();
    if (!q) return;
    addUser(q);
    addBot(answer(q), 650);
  }

  function openPanel() {
    panel.hidden = false;
    root.classList.add("open");
    fab.setAttribute("aria-expanded", "true");
    if (!greeted) {
      greeted = true;
      addBot(
        {
          ar: "مرحباً بك! 🤖 أنا المساعد الذكي لملف إنجاز الأستاذ حمادة محمد ضيف. يمكنك سؤالي عن مساره المهني وحياته العملية ومؤهلاته وإنجازاته، أو اختيار أحد الأسئلة المقترحة بالأسفل.",
          en: "Welcome! 🤖 I'm the assistant for Mr. Hamada Mohamed Dife's portfolio. Ask me about his career path, work experience, qualifications and achievements — or tap one of the suggested questions below."
        },
        500
      );
    }
    setTimeout(() => input.focus({ preventScroll: true }), 60);
  }

  function closePanel() {
    panel.hidden = true;
    root.classList.remove("open");
    fab.setAttribute("aria-expanded", "false");
    fab.focus();
  }

  fab.addEventListener("click", () => (panel.hidden ? openPanel() : closePanel()));
  root.querySelector("#botClose").addEventListener("click", closePanel);
  sugg.addEventListener("click", (e) => {
    const c = e.target.closest(".bot-chip");
    if (c) ask(c.textContent);
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
    input.value = "";
  });
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closePanel();
    }
  });

  window.PORTFOLIO_BOT = { open: openPanel, ask, answer };
})();
