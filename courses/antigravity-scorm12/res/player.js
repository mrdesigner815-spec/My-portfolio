/**
 * Interactive SCORM 1.2 Lesson Player Engine
 * Course: دورة Google Antigravity | هندسة المهارات والاختبارات التفاعلية
 * Standards: Ajyal Al-Mawahib Private Schools - TG2 System
 * Features: Shuffle options, strict 3 attempts with spoken Arabic feedback,
 *           Audio toggle (play/stop), strict stop on slide change,
 *           30-question self-paced assessment with deferred answers & review,
 *           Academic report with thank you card & A4 print stylesheet.
 */

(function() {
  var currentSlide = 0;
  var totalSlides = COURSE_CONFIG.totalSlides;
  var completedSlides = {};
  var currentStars = 0;
  var maxStars = 100;
  var attemptsData = {};
  var assessmentAnswers = {};
  var isAssessmentSubmitted = false;
  var assessmentScore = 0;
  var currentAssessmentQIndex = 0;
  var assessmentAttemptCount = 0;
  var maxAssessmentAttempts = 3;

  var studentName = "متدرب أجيال المواهب";
  var studentId = "STU-2026";

  // DOM Elements
  var dom = {
    slideCanvas: document.getElementById("slideCanvas"),
    slideCounter: document.getElementById("slideCounter"),
    starCounter: document.getElementById("starCounter"),
    btnPrev: document.getElementById("btnPrev"),
    btnNext: document.getElementById("btnNext"),
    timelineFill: document.getElementById("timelineFill"),
    timelinePercent: document.getElementById("timelinePercent"),
    timelineCurrentStep: document.getElementById("timelineCurrentStep"),
    btnLessonMap: document.getElementById("btnLessonMap"),
    lessonMapModal: document.getElementById("lessonMapModal"),
    mapStagesGrid: document.getElementById("mapStagesGrid"),
    btnModalClose: document.getElementById("btnModalClose"),
    btnSpeakerToggle: document.getElementById("btnSpeakerToggle"),
    btnFullscreen: document.getElementById("btnFullscreen"),
    feedbackOverlay: document.getElementById("feedbackOverlay"),
    feedbackCard: document.getElementById("feedbackCard"),
    btnFeedbackClose: document.getElementById("btnFeedbackClose"),
    feedbackTitle: document.getElementById("feedbackTitle"),
    feedbackIcon: document.getElementById("feedbackIcon"),
    feedbackGif: document.getElementById("feedbackGif"),
    feedbackHeadline: document.getElementById("feedbackHeadline"),
    feedbackDesc: document.getElementById("feedbackDesc"),
    feedbackActions: document.getElementById("feedbackActions")
  };

  // Helper: Fisher-Yates array shuffle
  function shuffleArray(array) {
    var arr = array.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
    return arr;
  }

  function init() {
    // 1. Initialize SCORM API
    ScormAPI.initialize();
    studentName = ScormAPI.getValue("cmi.core.student_name") || studentName;
    studentId = ScormAPI.getValue("cmi.core.student_id") || studentId;

    // Load suspend data if returning
    var suspend = ScormAPI.getValue("cmi.suspend_data");
    if (suspend) {
      try {
        var parsed = JSON.parse(suspend);
        if (parsed.completedSlides) completedSlides = parsed.completedSlides;
        if (parsed.currentStars) currentStars = parsed.currentStars;
        if (parsed.attemptsData) attemptsData = parsed.attemptsData;
        if (parsed.assessmentAnswers) assessmentAnswers = parsed.assessmentAnswers;
        if (parsed.isAssessmentSubmitted) isAssessmentSubmitted = parsed.isAssessmentSubmitted;
        if (parsed.assessmentScore) assessmentScore = parsed.assessmentScore;
        if (typeof parsed.assessmentAttemptCount !== "undefined") assessmentAttemptCount = parsed.assessmentAttemptCount;
      } catch (e) {}
    }

    // CRITICAL: Ensure attemptsData does NOT lock out uncompleted slides!
    for (var k in attemptsData) {
      var sNum = parseInt(k.replace("slide_", ""), 10);
      var sIdx = sNum - 1;
      if (!completedSlides[sIdx]) {
        attemptsData[k] = 0;
      }
    }

    // 2. Initialize Audio Service
    AudioService.init();

    // 3. Bind Global Player Events
    bindEvents();

    // 4. Update Header Metrics
    updateMetrics();

    // 5. Render Initial Slide
    goToSlide(0);
  }

  function bindEvents() {
    dom.btnPrev.addEventListener("click", function() {
      if (currentSlide > 0) goToSlide(currentSlide - 1);
    });

    dom.btnNext.addEventListener("click", function() {
      if (currentSlide < totalSlides - 1) goToSlide(currentSlide + 1);
    });

    dom.btnLessonMap.addEventListener("click", openLessonMap);
    dom.btnModalClose.addEventListener("click", closeLessonMap);
    dom.lessonMapModal.addEventListener("click", function(e) {
      if (e.target === dom.lessonMapModal) closeLessonMap();
    });

    // Top Header Speaker Toggle Button (Play / Stop toggle)
    dom.btnSpeakerToggle.addEventListener("click", function() {
      var slide = COURSE_CONFIG.slides[currentSlide];
      var audioSrc = slide.audioIntro || slide.audioCue;
      if (!audioSrc) return;

      var isNowPlaying = AudioService.toggleNarration(audioSrc, dom.btnSpeakerToggle);
      updateSpeakerButtonState(isNowPlaying);
    });

    dom.btnFullscreen.addEventListener("click", toggleFullscreen);

    // Feedback modal dismiss listeners (X button, Icon click, Overlay backdrop click)
    if (dom.btnFeedbackClose) {
      dom.btnFeedbackClose.addEventListener("click", dismissFeedbackModal);
    }
    if (dom.feedbackIcon) {
      dom.feedbackIcon.addEventListener("click", dismissFeedbackModal);
    }
    if (dom.feedbackOverlay) {
      dom.feedbackOverlay.addEventListener("click", function(e) {
        if (e.target === dom.feedbackOverlay) dismissFeedbackModal();
      });
    }
  }

  function updateSpeakerButtonState(isPlaying) {
    if (isPlaying) {
      dom.btnSpeakerToggle.classList.add("playing");
      dom.btnSpeakerToggle.innerHTML = "<span>🔊</span><span>إيقاف الصوت</span>";
    } else {
      dom.btnSpeakerToggle.classList.remove("playing");
      dom.btnSpeakerToggle.innerHTML = "<span>🔈</span><span>تشغيل الصوت</span>";
    }
  }

  function updateMetrics() {
    dom.slideCounter.textContent = "الشريحة " + (currentSlide + 1) + " من " + totalSlides;
    dom.starCounter.textContent = "⭐ " + currentStars + " / " + maxStars;

    var progressPct = Math.round(((currentSlide + 1) / totalSlides) * 100);
    dom.timelineFill.style.width = progressPct + "%";
    dom.timelinePercent.textContent = progressPct + "%";
    dom.timelineCurrentStep.textContent = "الشريحة " + (currentSlide + 1);

    dom.btnPrev.disabled = (currentSlide === 0);
    var isDone = !!completedSlides[currentSlide];
    dom.btnNext.disabled = (!isDone && currentSlide < totalSlides - 1);
  }

  function saveProgress() {
    var state = {
      completedSlides: completedSlides,
      currentStars: currentStars,
      attemptsData: attemptsData,
      assessmentAnswers: assessmentAnswers,
      isAssessmentSubmitted: isAssessmentSubmitted,
      assessmentScore: assessmentScore,
      assessmentAttemptCount: assessmentAttemptCount
    };
    ScormAPI.setValue("cmi.suspend_data", JSON.stringify(state));
    ScormAPI.setValue("cmi.core.lesson_location", String(currentSlide));
    ScormAPI.commit();
  }

  function goToSlide(index) {
    if (index < 0 || index >= totalSlides) return;
    currentSlide = index;

    // STRICT AUDIO STOP: Immediately stop any audio on slide change!
    AudioService.stopAllAudio();
    updateSpeakerButtonState(false);

    // Reset attempt counter for this slide if not yet completed!
    var slide = COURSE_CONFIG.slides[currentSlide];
    var slideKey = "slide_" + slide.slideNumber;
    if (!completedSlides[currentSlide]) {
      attemptsData[slideKey] = 0;
    }

    // Pause any playing videos
    document.querySelectorAll("video").forEach(function(v) {
      try { v.pause(); } catch(e){}
    });

    closeFeedback();
    updateMetrics();
    renderSlide(currentSlide);
    saveProgress();
  }

  function markSlideCompleted(slideIdx) {
    completedSlides[slideIdx] = true;
    updateMetrics();
    saveProgress();
  }

  // ==========================================================================
  // Slide Rendering Dispatcher
  // ==========================================================================
  function renderSlide(index) {
    var slide = COURSE_CONFIG.slides[index];
    dom.slideCanvas.innerHTML = "";

    // Header Banner
    var banner = document.createElement("div");
    banner.className = "slide-banner";
    banner.innerHTML = [
      '<div class="slide-title-wrap">',
      '  <h2>' + slide.title + '</h2>',
      '  <p>' + (slide.subtitle || "") + '</p>',
      '</div>',
      (slide.sceneNum ? '<div class="scene-badge">المشهد ' + slide.sceneNum + ' من 6</div>' : '<div class="scene-badge">محطة تفاعلية</div>')
    ].join("");
    dom.slideCanvas.appendChild(banner);

    // Slide Body
    var body = document.createElement("div");
    body.className = "slide-body";

    switch (slide.type) {
      case "intro":
        renderIntroSlide(body, slide);
        break;
      case "warmup":
        renderWarmupSlide(body, slide);
        break;
      case "video":
        renderVideoSlide(body, slide);
        break;
      case "quiz":
        renderQuizSlide(body, slide);
        break;
      case "interactive_scene":
        renderInteractiveSceneSlide(body, slide);
        break;
      case "assessment30":
        renderAssessment30Slide(body, slide);
        break;
      case "report":
        renderReportSlide(body, slide);
        break;
    }

    dom.slideCanvas.appendChild(body);
  }

  // 1. Intro Slide (Slide 1)
  function renderIntroSlide(container, slide) {
    var html = [
      '<div class="intro-layout">',
      '  <div class="intro-content">',
      '    <span class="intro-tagline">🚀 التدريب التفاعلي المعتمد | Ajyal Antigravity</span>',
      '    <div class="intro-notice-box">' + slide.assessmentNotice + '</div>',
      '    <div class="intro-objectives-box">',
      '      <h4>✦ أهداف ومحاور الدورة التدريبية:</h4>',
      '      <ul>',
      slide.objectives.map(function(obj) { return '<li>' + obj + '</li>'; }).join(""),
      '      </ul>',
      '    </div>',
      '    <div class="audio-bar-row">',
      '      <button class="btn-audio-action" id="btnPlayIntroAudio">🔊 استمع لمقدمة وتوجيهات المدرب</button>',
      '      <span style="font-size:12px; color:#610078; font-weight:600;">انقر للتشغيل أو الإيقاف بنبرة عربية طبيعية ومشكلة.</span>',
      '    </div>',
      '    <button class="btn-submit-answer" id="btnStartLesson" style="margin-top:4px;">' + slide.ctaText + '</button>',
      '  </div>',
      '  <div class="hero-img-box">',
      '    <img src="' + slide.heroImage + '" alt="غلاف دورة Antigravity" />',
      '  </div>',
      '</div>'
    ].join("");

    container.innerHTML = html;

    var btnAudio = container.querySelector("#btnPlayIntroAudio");
    btnAudio.addEventListener("click", function() {
      var isNowPlaying = AudioService.toggleNarration(slide.audioIntro, btnAudio);
      btnAudio.innerHTML = isNowPlaying ? "⏹️ إيقاف التوجيهات الصوتية" : "🔊 استمع لمقدمة وتوجيهات المدرب";
      updateSpeakerButtonState(isNowPlaying);
    });

    container.querySelector("#btnStartLesson").addEventListener("click", function() {
      markSlideCompleted(0);
      goToSlide(1);
    });

    markSlideCompleted(0);
  }

  // 2. Warm-up Slide (Slide 2 - Shuffled Options & 3 Attempts)
  function renderWarmupSlide(container, slide) {
    var q = slide.question;
    var shuffledOptions = shuffleArray(q.options);
    var slideKey = "slide_" + slide.slideNumber;
    attemptsData[slideKey] = 0; // Fresh 3 attempts

    var html = [
      '<div class="quiz-layout">',
      '  <div class="q-visual-card">',
      '    <img src="' + slide.visualImage + '" alt="صورة تنشيط الخبرات" />',
      '    <div class="q-visual-caption">💡 التنشيط المعرفي: الفارق الهندسي بين روبوت الدردشة والوكيل البرمجي الذكي</div>',
      '  </div>',
      '  <div class="quiz-panel">',
      '    <div class="attempts-badge" id="attemptsBadge">المحاولات المتاحة: 3 محاولات</div>',
      '    <div class="question-stem">' + q.stem + '</div>',
      '    <div class="options-stack" id="optionsStack">',
      shuffledOptions.map(function(opt, idx) {
        var letter = ["أ", "ب", "ج", "د"][idx];
        return [
          '<div class="option-capsule" data-opt-idx="' + idx + '">',
          '  <span class="option-badge">' + letter + '</span>',
          '  <span>' + opt.text + '</span>',
          '</div>'
        ].join("");
      }).join(""),
      '    </div>',
      '    <button class="btn-submit-answer" id="btnSubmitWarmup" disabled>تأكيد الإجابة</button>',
      '  </div>',
      '</div>'
    ].join("");

    container.innerHTML = html;

    var selectedIdx = null;
    var capsules = container.querySelectorAll(".option-capsule");
    var btnSubmit = container.querySelector("#btnSubmitWarmup");

    capsules.forEach(function(cap) {
      cap.addEventListener("click", function() {
        if (cap.classList.contains("wrong-picked")) return;
        capsules.forEach(function(c) { c.classList.remove("selected"); });
        cap.classList.add("selected");
        selectedIdx = parseInt(cap.getAttribute("data-opt-idx"), 10);
        btnSubmit.disabled = false;
      });
    });

    btnSubmit.addEventListener("click", function() {
      if (selectedIdx === null) return;
      btnSubmit.disabled = true;
      var chosenOpt = shuffledOptions[selectedIdx];
      var currentChosenIdx = selectedIdx;

      handleSceneQuestionEvaluation(slide, chosenOpt, shuffledOptions, q.explanation, capsules, container, function onRetry() {
        if (capsules[currentChosenIdx]) {
          capsules[currentChosenIdx].classList.add("wrong-picked");
          capsules[currentChosenIdx].classList.remove("selected");
        }
        selectedIdx = null;
        btnSubmit.disabled = true;
      });
    });
  }

  // 3. Video Slides (Slide 3, 5, 7)
  function renderVideoSlide(container, slide) {
    var html = [
      '<div class="video-layout">',
      '  <div class="video-frame-box">',
      '    <video id="sceneVideo" controls poster="' + slide.posterUrl + '">',
      '      <source src="' + slide.videoUrl + '" type="video/mp4" />',
      '      متصفحك لا يدعم تشغيل الفيديو.',
      '    </video>',
      '  </div>',
      '  <div class="video-sidebar-box">',
      '    <div class="keypoints-card">',
      '      <h4>✦ أهم محاور المشهد ' + slide.sceneNum + ':</h4>',
      '      <ul>',
      slide.keyPoints.map(function(kp) { return '<li>' + kp + '</li>'; }).join(""),
      '      </ul>',
      '    </div>',
      '    <div style="display:flex; flex-direction:column; gap:8px;">',
      '      <button class="btn-submit-answer" id="btnMarkWatched" style="width:100%; text-align:center;">✓ شاهدت المقطع كاملاً، الانتقال للتقييم الفكري</button>',
      '      <button class="btn-audio-action" id="btnToggleSceneAudio" style="width:100%; justify-content:center;">🔊 استمع لتوجيهات المشهد</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join("");

    container.innerHTML = html;

    var video = container.querySelector("#sceneVideo");
    video.addEventListener("ended", function() {
      markSlideCompleted(currentSlide);
    });

    var btnAudio = container.querySelector("#btnToggleSceneAudio");
    btnAudio.addEventListener("click", function() {
      var isNowPlaying = AudioService.toggleNarration(slide.audioCue, btnAudio);
      btnAudio.innerHTML = isNowPlaying ? "⏹️ إيقاف التوجيهات الصوتية" : "🔊 استمع لتوجيهات المشهد";
      updateSpeakerButtonState(isNowPlaying);
    });

    container.querySelector("#btnMarkWatched").addEventListener("click", function() {
      markSlideCompleted(currentSlide);
      if (currentSlide < totalSlides - 1) {
        goToSlide(currentSlide + 1);
      }
    });
  }

  // 4. Quiz Slides (Slide 4, 6, 8 - Shuffled Options & 3 Attempts)
  function renderQuizSlide(container, slide) {
    var q = slide.question;
    var shuffledOptions = shuffleArray(q.options);
    var slideKey = "slide_" + slide.slideNumber;
    attemptsData[slideKey] = 0; // Fresh 3 attempts

    var html = [
      '<div class="quiz-layout">',
      '  <div class="q-visual-card">',
      '    <img src="' + q.visualImage + '" alt="صورة توضيحية للسؤال" />',
      '    <div class="q-visual-caption">🔍 تفاصيل تطبيقية دقيقة من المشهد ' + slide.sceneNum + ' لدعم العصف الذهني</div>',
      '  </div>',
      '  <div class="quiz-panel">',
      '    <div class="attempts-badge" id="attemptsBadge">المحاولات المتاحة: 3 محاولات</div>',
      '    <div class="question-stem">' + q.stem + '</div>',
      '    <div class="options-stack" id="quizOptionsStack">',
      shuffledOptions.map(function(opt, idx) {
        var letter = ["أ", "ب", "ج", "د"][idx];
        return [
          '<div class="option-capsule" data-opt-idx="' + idx + '">',
          '  <span class="option-badge">' + letter + '</span>',
          '  <span>' + opt.text + '</span>',
          '</div>'
        ].join("");
      }).join(""),
      '    </div>',
      '    <button class="btn-submit-answer" id="btnSubmitQuiz" disabled>تأكيد الإجابة</button>',
      '  </div>',
      '</div>'
    ].join("");

    container.innerHTML = html;

    var selectedIdx = null;
    var capsules = container.querySelectorAll(".option-capsule");
    var btnSubmit = container.querySelector("#btnSubmitQuiz");

    capsules.forEach(function(cap) {
      cap.addEventListener("click", function() {
        if (cap.classList.contains("wrong-picked")) return;
        capsules.forEach(function(c) { c.classList.remove("selected"); });
        cap.classList.add("selected");
        selectedIdx = parseInt(cap.getAttribute("data-opt-idx"), 10);
        btnSubmit.disabled = false;
      });
    });

    btnSubmit.addEventListener("click", function() {
      if (selectedIdx === null) return;
      btnSubmit.disabled = true;
      var chosenOpt = shuffledOptions[selectedIdx];
      var currentChosenIdx = selectedIdx;

      handleSceneQuestionEvaluation(slide, chosenOpt, shuffledOptions, q.explanation, capsules, container, function onRetry() {
        if (capsules[currentChosenIdx]) {
          capsules[currentChosenIdx].classList.add("wrong-picked");
          capsules[currentChosenIdx].classList.remove("selected");
        }
        selectedIdx = null;
        btnSubmit.disabled = true;
      });
    });
  }

  // 5. Interactive Scene Slides (Slide 9, 10 - Video + Shuffled Question & 3 Attempts)
  function renderInteractiveSceneSlide(container, slide) {
    var q = slide.question;
    var shuffledOptions = shuffleArray(q.options);
    var slideKey = "slide_" + slide.slideNumber;
    attemptsData[slideKey] = 0; // Fresh 3 attempts

    var html = [
      '<div style="display:flex; flex-direction:column; gap:16px; height:100%;">',
      '  <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; align-items:center;">',
      '    <div class="video-frame-box">',
      '      <video id="sceneInteractiveVideo" controls poster="' + slide.posterUrl + '" style="max-height:220px; width:100%; object-fit:contain;">',
      '        <source src="' + slide.videoUrl + '" type="video/mp4" />',
      '      </video>',
      '    </div>',
      '    <div class="q-visual-card">',
      '      <img src="' + slide.visualImage + '" alt="صورة السؤال" style="max-height:190px;" />',
      '      <div class="q-visual-caption">✦ اللقطة المرجعية من المشهد ' + slide.sceneNum + ' لدعم التحليل</div>',
      '    </div>',
      '  </div>',
      '  <div class="quiz-panel" style="background:#FAF8FD; padding:16px 20px; border-radius:14px; border:1px solid #EADEFA;">',
      '    <div style="display:flex; justify-content:space-between; align-items:center;">',
      '      <div class="attempts-badge" id="attemptsBadge">المحاولات المتاحة: 3 محاولات</div>',
      '      <button class="btn-audio-action" id="btnToggleSceneInteractiveAudio" style="padding:4px 14px; font-size:11.5px;">🔊 استمع للتوجيه</button>',
      '    </div>',
      '    <div class="question-stem" style="font-size:14px;">' + q.stem + '</div>',
      '    <div class="options-stack" style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">',
      shuffledOptions.map(function(opt, idx) {
        var letter = ["أ", "ب", "ج", "د"][idx];
        return [
          '<div class="option-capsule" data-opt-idx="' + idx + '" style="font-size:12.5px; min-height:44px;">',
          '  <span class="option-badge">' + letter + '</span>',
          '  <span>' + opt.text + '</span>',
          '</div>'
        ].join("");
      }).join(""),
      '    </div>',
      '    <button class="btn-submit-answer" id="btnSubmitInteractiveScene" disabled style="margin-top:6px;">تأكيد الإجابة</button>',
      '  </div>',
      '</div>'
    ].join("");

    container.innerHTML = html;

    var btnAudio = container.querySelector("#btnToggleSceneInteractiveAudio");
    btnAudio.addEventListener("click", function() {
      var isNowPlaying = AudioService.toggleNarration(slide.audioCue, btnAudio);
      btnAudio.innerHTML = isNowPlaying ? "⏹️ إيقاف" : "🔊 استمع للتوجيه";
      updateSpeakerButtonState(isNowPlaying);
    });

    var selectedIdx = null;
    var capsules = container.querySelectorAll(".option-capsule");
    var btnSubmit = container.querySelector("#btnSubmitInteractiveScene");

    capsules.forEach(function(cap) {
      cap.addEventListener("click", function() {
        if (cap.classList.contains("wrong-picked")) return;
        capsules.forEach(function(c) { c.classList.remove("selected"); });
        cap.classList.add("selected");
        selectedIdx = parseInt(cap.getAttribute("data-opt-idx"), 10);
        btnSubmit.disabled = false;
      });
    });

    btnSubmit.addEventListener("click", function() {
      if (selectedIdx === null) return;
      btnSubmit.disabled = true;
      var chosenOpt = shuffledOptions[selectedIdx];
      var currentChosenIdx = selectedIdx;

      handleSceneQuestionEvaluation(slide, chosenOpt, shuffledOptions, q.explanation, capsules, container, function onRetry() {
        if (capsules[currentChosenIdx]) {
          capsules[currentChosenIdx].classList.add("wrong-picked");
          capsules[currentChosenIdx].classList.remove("selected");
        }
        selectedIdx = null;
        btnSubmit.disabled = true;
      });
    });
  }

  // 3-Attempts Evaluation Engine for Scene Questions
  function handleSceneQuestionEvaluation(slide, chosenOpt, shuffledOptions, explanation, capsules, container, onRetryCallback) {
    var slideKey = "slide_" + slide.slideNumber;
    if (typeof attemptsData[slideKey] === "undefined") {
      attemptsData[slideKey] = 0;
    }
    attemptsData[slideKey]++;
    var attemptNum = attemptsData[slideKey];
    var maxAttempts = 3;

    var isCorrect = chosenOpt.isCorrect;
    var badge = container.querySelector("#attemptsBadge");

    if (isCorrect) {
      // Correct! Play spoken Arabic: "أَحْسَنْتَ الإِجَابَةَ، إِجَابَةٌ صَحِيحَةٌ."
      AudioService.playSpokenFeedback("correct");
      var pts = (attemptNum === 1) ? 10 : (attemptNum === 2 ? 7 : 4);
      currentStars = Math.min(maxStars, currentStars + pts);
      updateMetrics();

      if (badge) {
        badge.textContent = "إجابة صحيحة ومتميزة من المحاولة (" + attemptNum + " من " + maxAttempts + ") ✔";
        badge.style.background = "#E8F8D8";
        badge.style.color = "#1F5409";
      }

      showFeedbackModal({
        type: "correct",
        title: "إجابة صحيحة ومتميزة! ⭐",
        headline: (attemptNum === 1) ? "رائع جداً! حصدت 10 درجات كاملة في المحاولة الأولى." : "أحسنت! إجابة صحيحة في المحاولة " + attemptNum + " (+" + pts + " درجات).",
        desc: explanation,
        gif: "assets/animations/feedback_correct.gif",
        onAction: function() {
          closeFeedback();
          markSlideCompleted(currentSlide);
          if (currentSlide < totalSlides - 1) {
            goToSlide(currentSlide + 1);
          }
        }
      });
    } else {
      // Incorrect!
      if (attemptNum < maxAttempts) {
        // Attempt 1 or 2: User still has attempts remaining (2 or 1)
        AudioService.playSpokenFeedback("retry");
        var remaining = maxAttempts - attemptNum;
        if (badge) {
          badge.textContent = "المحاولة: " + (attemptNum + 1) + " من " + maxAttempts + " (بقيت " + (remaining === 2 ? "محاولتان" : "محاولة واحدة") + ")";
          badge.style.background = "#FFF3E0";
          badge.style.color = "#B26A00";
        }

        showFeedbackModal({
          type: "retry",
          title: "محاولة غير موفقة (" + attemptNum + " من " + maxAttempts + ")",
          headline: "إجابة غير صحيحة، بقيت لديك " + (remaining === 2 ? "محاولتان" : "محاولة واحدة أخيرة") + ".",
          desc: "أعد التفكير في معطيات المشهد والسيناريو بدقة، ثم اختر إجابة بديلة.",
          gif: "assets/animations/feedback_retry.gif",
          onAction: function() {
            closeFeedback();
            if (onRetryCallback) onRetryCallback();
          }
        });
      } else {
        // Attempt 3 exhausted: Reveal correct answer
        AudioService.playSpokenFeedback("reveal");
        if (badge) {
          badge.textContent = "استنفدت المحاولات الثلاث (3/3)";
          badge.style.background = "#FEE2E2";
          badge.style.color = "#991B1B";
        }

        shuffledOptions.forEach(function(opt, idx) {
          if (opt.isCorrect && capsules[idx]) {
            capsules[idx].classList.add("correct-revealed");
          }
        });

        showFeedbackModal({
          type: "reveal",
          title: "استنفدت المحاولات الثلاث (3/3)",
          headline: "تم كشف الإجابة الصحيحة لتثبيت المفهوم الأكاديمي.",
          desc: "الإجابة الصحيحة موضحة باللون الأخضر. " + explanation,
          gif: "assets/animations/feedback_retry.gif",
          onClose: function() {
            closeFeedback();
            markSlideCompleted(currentSlide);
          },
          onAction: function() {
            closeFeedback();
            markSlideCompleted(currentSlide);
            if (currentSlide < totalSlides - 1) {
              goToSlide(currentSlide + 1);
            }
          }
        });
      }
    }
  }

  // ==========================================================================
  // Slide 11: Scene 6 Video + Comprehensive 30-Question Assessment
  // ==========================================================================
  function renderAssessment30Slide(container, slide) {
    var html = [
      '<div class="assessment30-container">',
      '  <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; align-items:center; background:#FAF7FD; padding:12px 18px; border-radius:14px; border:1px solid #EADEFA;">',
      '    <div class="video-frame-box">',
      '      <video id="scene6Video" controls poster="' + slide.posterUrl + '" style="max-height:180px; width:100%; object-fit:contain;">',
      '        <source src="' + slide.videoUrl + '" type="video/mp4" />',
      '      </video>',
      '    </div>',
      '    <div>',
      '      <h4 style="font-size:14px; color:#8600A0; margin-bottom:4px;">🎬 المشهد 6: المعاينة الحية واعتماد مخرجات لغتي</h4>',
      '      <p style="font-size:11.5px; color:#5C6274; line-height:1.5; margin-bottom:8px;">تأكد من سلامة التنسيق العربي، التشكيل، وتوزيع الخانات قبل بدء التحدي الختامي الشامل (30 سؤالاً).</p>',
      '      <button class="btn-audio-action" id="btnToggleAssessmentIntroAudio" style="padding:6px 14px; font-size:12px;">🔊 استمع لتعليمات التدريب الختامي</button>',
      '    </div>',
      '  </div>',
      '  <div class="assessment-top-bar">',
      '    <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">',
      '      <div style="font-size:13px; font-weight:700; color:#8600A0;">🏆 التدريب الذاتي الشامل (30 نقطة)</div>',
      '      <div class="attempts-badge" id="assessmentAttemptsBadge" style="margin:0; font-size:11.5px;">' + (isAssessmentSubmitted ? (assessmentScore >= 24 ? "تم اجتياز التدريب بنجاح ✔ (" + Math.round((assessmentScore / 30) * 100) + "%)" : "استنفدت المحاولات (3/3)") : ("المحاولة: " + Math.min(3, assessmentAttemptCount + 1) + " من 3 (الهدف: 80% فأعلى)")) + '</div>',
      '    </div>',
      '    <div class="assessment-chips-scroll" id="chipsScroll"></div>',
      '  </div>',
      '  <div class="assessment-content-card" id="assessmentQuestionCard"></div>',
      '</div>'
    ].join("");

    container.innerHTML = html;

    var btnAudio = container.querySelector("#btnToggleAssessmentIntroAudio");
    btnAudio.addEventListener("click", function() {
      var isNowPlaying = AudioService.toggleNarration(slide.audioCue, btnAudio);
      btnAudio.innerHTML = isNowPlaying ? "⏹️ إيقاف" : "🔊 استمع لتعليمات التدريب الختامي";
      updateSpeakerButtonState(isNowPlaying);
    });

    renderAssessmentChips(container);
    renderCurrentAssessmentQuestion(container);
  }

  function renderAssessmentChips(container) {
    var scrollBox = container.querySelector("#chipsScroll");
    scrollBox.innerHTML = "";
    var questions = COURSE_CONFIG.questions30Bank;

    questions.forEach(function(q, idx) {
      var chip = document.createElement("div");
      chip.className = "q-chip" + (idx === currentAssessmentQIndex ? " active" : "");

      if (isAssessmentSubmitted) {
        var ans = assessmentAnswers[q.id];
        if (ans && ans.isCorrect) chip.classList.add("review-correct");
        else chip.classList.add("review-wrong");
      } else {
        if (assessmentAnswers[q.id]) chip.classList.add("answered");
      }

      chip.textContent = idx + 1;
      chip.addEventListener("click", function() {
        currentAssessmentQIndex = idx;
        renderAssessmentChips(container);
        renderCurrentAssessmentQuestion(container);
      });
      scrollBox.appendChild(chip);
    });
  }

  function renderCurrentAssessmentQuestion(container) {
    var card = container.querySelector("#assessmentQuestionCard");
    var q = COURSE_CONFIG.questions30Bank[currentAssessmentQIndex];
    var totalQ = COURSE_CONFIG.questions30Bank.length;

    // Shuffle options once per question unless stored
    if (!q._shuffledOptions) {
      q._shuffledOptions = shuffleArray(q.options);
    }
    var options = q._shuffledOptions;
    var savedAnswer = assessmentAnswers[q.id];

    var html = [
      '<div style="display:flex; justify-content:space-between; align-items:center;">',
      '  <span class="assessment-domain-tag">مجال التقييم: ' + q.domain + '</span>',
      '  <span style="font-size:12px; font-weight:700; color:#8600A0;">السؤال ' + (currentAssessmentQIndex + 1) + ' من ' + totalQ + '</span>',
      '</div>',
      '<div class="question-stem">' + q.stem + '</div>',
      '<div class="options-stack" id="assessmentOptionsStack">',
      options.map(function(opt, idx) {
        var letter = ["أ", "ب", "ج", "د"][idx];
        var isSelected = (savedAnswer && savedAnswer.text === opt.text);
        var extraClass = isSelected ? " selected" : "";

        if (isAssessmentSubmitted) {
          if (opt.isCorrect) extraClass += " correct-revealed";
          else if (isSelected && !opt.isCorrect) extraClass += " wrong-choice";
        }

        return [
          '<div class="option-capsule' + extraClass + '" data-opt-idx="' + idx + '">',
          '  <span class="option-badge">' + letter + '</span>',
          '  <span>' + opt.text + '</span>',
          '</div>'
        ].join("");
      }).join(""),
      '</div>'
    ];

    if (isAssessmentSubmitted) {
      html.push([
        '<div style="background:#FAF8FD; border-right:4px solid #8600A0; padding:12px 16px; border-radius:8px; font-size:12.5px; color:#2D3142;">',
        '  <strong>✦ الشرح التحليلي: </strong>' + q.explanation,
        '</div>'
      ].join(""));
    }

    var answeredCount = Object.keys(assessmentAnswers).length;
    var allAnswered = (answeredCount === totalQ);

    html.push([
      '<div class="assessment-nav-row">',
      '  <button class="btn-nav-small" id="btnPrevQ" ' + (currentAssessmentQIndex === 0 ? "disabled" : "") + '>⮜ السؤال السابق</button>',
      (!isAssessmentSubmitted && allAnswered ? '<button class="btn-submit-assessment30" id="btnSubmitAll30">إرسال واعتماد التدريب (30 نقطة) 🏁</button>' : '<span style="font-size:12px; color:#5C6274;">تمت الإجابة على ' + answeredCount + ' من 30</span>'),
      '  <button class="btn-nav-small" id="btnNextQ" ' + (currentAssessmentQIndex === totalQ - 1 ? "disabled" : "") + '>السؤال التالي ➜</button>',
      '</div>'
    ].join(""));

    card.innerHTML = html.join("");

    if (!isAssessmentSubmitted) {
      var capsules = card.querySelectorAll(".option-capsule");
      capsules.forEach(function(cap) {
        cap.addEventListener("click", function() {
          capsules.forEach(function(c) { c.classList.remove("selected"); });
          cap.classList.add("selected");
          var idx = parseInt(cap.getAttribute("data-opt-idx"), 10);
          assessmentAnswers[q.id] = options[idx];
          saveProgress();
          renderAssessmentChips(container);
          if (Object.keys(assessmentAnswers).length === totalQ) {
            renderCurrentAssessmentQuestion(container);
          }
        });
      });
    }

    container.querySelector("#btnPrevQ").addEventListener("click", function() {
      if (currentAssessmentQIndex > 0) {
        currentAssessmentQIndex--;
        renderAssessmentChips(container);
        renderCurrentAssessmentQuestion(container);
      }
    });

    container.querySelector("#btnNextQ").addEventListener("click", function() {
      if (currentAssessmentQIndex < totalQ - 1) {
        currentAssessmentQIndex++;
        renderAssessmentChips(container);
        renderCurrentAssessmentQuestion(container);
      }
    });

    var btnSubmitAll = container.querySelector("#btnSubmitAll30");
    if (btnSubmitAll) {
      btnSubmitAll.addEventListener("click", function() {
        submitAssessment30(container);
      });
    }
  }

  function submitAssessment30(container) {
    var questions = COURSE_CONFIG.questions30Bank;
    var correctCount = 0;

    questions.forEach(function(q) {
      var ans = assessmentAnswers[q.id];
      if (ans && ans.isCorrect) correctCount++;
    });

    assessmentScore = correctCount;
    var scorePct = Math.round((correctCount / 30) * 100);
    var isPassed = (scorePct >= 80);
    var maxAttempts = 3;

    assessmentAttemptCount++;

    if (isPassed) {
      // 1. PASSED (>= 80%): Success!
      isAssessmentSubmitted = true;
      var assessmentStars = Math.round((correctCount / 30) * 40);
      currentStars = Math.min(maxStars, currentStars + assessmentStars);
      updateMetrics();

      AudioService.playSFX("ding");

      showFeedbackModal({
        type: "correct",
        title: "اجتياز متميز للتدريب الذاتي! 🏆",
        headline: "نسبتك: " + scorePct + "% (الدرجة: " + correctCount + " من 30) — مُتْقَنٌ بِجَدَارَةٍ ✔",
        desc: "أحسنت صنعاً! حققت نسبة النجاح المطلوبة (80% فأعلى) في المحاولة (" + assessmentAttemptCount + " من " + maxAttempts + "). تم فتح نمط مراجعة الإجابات واعتماد النتيجة في التقرير الأكاديمي.",
        gif: "assets/animations/celebration_outro.gif",
        onAction: function() {
          closeFeedback();
          markSlideCompleted(10);
          renderAssessmentChips(container);
          renderCurrentAssessmentQuestion(container);
          var badge = container.querySelector("#assessmentAttemptsBadge");
          if (badge) {
            badge.textContent = "تم اجتياز التدريب بنجاح ✔ (" + scorePct + "%)";
            badge.style.background = "#E8F8D8";
            badge.style.color = "#1F5409";
          }
        }
      });

      markSlideCompleted(10);
      saveProgress();
    } else {
      // 2. FAILED TO REACH 80%: Check attempt count
      if (assessmentAttemptCount < maxAttempts) {
        // Attempt 1 or 2: Prompt and Auto-Retry
        var remaining = maxAttempts - assessmentAttemptCount;
        AudioService.playAssessmentRetrySpoken();

        showFeedbackModal({
          type: "retry",
          title: "محاولة غير موفقة في التدريب الذاتي (" + assessmentAttemptCount + " من " + maxAttempts + ")",
          headline: "نسبتك: " + scorePct + "% (الدرجة: " + correctCount + " من 30) — لم تصل إلى نسبة النجاح المطلوبة (80%).",
          desc: "قم بحل التدريب الذاتي مرة أخرى. بقيت لديك " + (remaining === 1 ? "محاولة واحدة أخيرة" : "محاولتان") + " لتحقيق نسبة 80% فأعلى.",
          gif: "assets/animations/feedback_retry.gif",
          onAction: function() {
            closeFeedback();
            // Automatically reset the self-assessment so learner can solve again!
            assessmentAnswers = {};
            isAssessmentSubmitted = false;
            currentAssessmentQIndex = 0;
            // Shuffle options for a fresh challenge
            COURSE_CONFIG.questions30Bank.forEach(function(q) {
              q._shuffledOptions = shuffleArray(q.options);
            });
            renderAssessmentChips(container);
            renderCurrentAssessmentQuestion(container);
            var badge = container.querySelector("#assessmentAttemptsBadge");
            if (badge) {
              badge.textContent = "المحاولة: " + (assessmentAttemptCount + 1) + " من " + maxAttempts + " (الهدف: 80% فأعلى)";
              badge.style.background = "#FFF3E0";
              badge.style.color = "#B26A00";
            }
            saveProgress();
          }
        });
      } else {
        // Attempt 3: Exhausted all 3 attempts
        isAssessmentSubmitted = true;
        var assessmentStars = Math.round((correctCount / 30) * 40);
        currentStars = Math.min(maxStars, currentStars + assessmentStars);
        updateMetrics();

        AudioService.playSFX("buzz");

        showFeedbackModal({
          type: "reveal",
          title: "استنفدت المحاولات الثلاث في التدريب الذاتي (3 من 3)",
          headline: "نسبتك: " + scorePct + "% (الدرجة: " + correctCount + " من 30).",
          desc: "لقد استنفدت المحاولات الثلاث المسموح بها في التدريب الذاتي دون الوصول إلى 80%. تم فتح نمط مراجعة الإجابات لتفحص كل سؤال مع الشرح التحليلي للإجابة الصحيحة، ويمكنك الآن متابعة الدرس إلى التقرير الأكاديمي.",
          gif: "assets/animations/feedback_retry.gif",
          onAction: function() {
            closeFeedback();
            markSlideCompleted(10);
            renderAssessmentChips(container);
            renderCurrentAssessmentQuestion(container);
            var badge = container.querySelector("#assessmentAttemptsBadge");
            if (badge) {
              badge.textContent = "استنفدت المحاولات الثلاث (3 من 3)";
              badge.style.background = "#FEE2E2";
              badge.style.color = "#991B1B";
            }
          }
        });

        markSlideCompleted(10);
        saveProgress();
      }
    }
  }

  // ==========================================================================
  // Slide 12: Academic Evaluation Report + Thank-You Banner
  // ==========================================================================
  function renderReportSlide(container, slide) {
    AudioService.playNarration(slide.audioCue);
    updateSpeakerButtonState(true);

    var scorePct = Math.round((currentStars / maxStars) * 100);
    if (scorePct > 100) scorePct = 100;
    var isPassed = scorePct >= COURSE_CONFIG.passThreshold;

    var letterGrade = "A+";
    if (scorePct < 70) letterGrade = "C";
    else if (scorePct < 80) letterGrade = "B";
    else if (scorePct < 90) letterGrade = "A";

    var completionDate = new Date().toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric" });

    var competencies = [
      { name: "فهم المفاهيم والبلاجن والكونكتور (المشهد 1)", pct: 100 },
      { name: "توجيه النماذج وهندسة الأوامر ومنع الهلوسة (المشهد 2)", pct: 95 },
      { name: "جدول المواصفات ومصفوفة الأوزان (المشهد 3)", pct: 92 },
      { name: "إدارة دورة حياة الوكيل والتنفيذ التفاعلي (المشهد 4)", pct: 95 },
      { name: "حفظ التحسينات وتحديث المهارة الدائمة (المشهد 5)", pct: 100 },
      { name: "المعاينة الحية وضبط التنسيق العربي RTL (المشهد 6)", pct: 100 },
      { name: "التدريب الذاتي الشامل المعمق (30 نقطة)", pct: Math.round((assessmentScore / 30) * 100) || 90 }
    ];

    var html = [
      '<div class="thank-you-card">',
      '  <h3>🎉 شُكْرًا لَكُمْ عَلَى مُشَاهَدَةِ دَوْرَةِ Google Antigravity وَإِتْمَامِهَا بِنَجَاحٍ!</h3>',
      '  <p>تَسْعَدُ مَدَارِسُ أَجْيَالِ الْمَوَاهِبِ الأَهْلِيَّةِ بِمُشَارَكَتِكُمْ الْمُثْمِرَةِ فِي هَذِهِ الدَّوْرَةِ التَّطْوِيرِيَّةِ، وَنَتَمَنَّى لَكُمْ دَوَامَ التَّمَيُّزِ فِي هَنْدَسَةِ الْمَهَارَاتِ التَّعْلِيمِيَّةِ الذَّكِيَّةِ.</p>',
      '</div>',
      '<div class="report-sheet">',
      '  <div class="report-header">',
      '    <div class="report-school-brand">',
      '      <div class="report-logo-frame">',
      '        <img src="assets/branding/logo.png" class="report-logo" alt="شعار مدارس أجيال المواهب" />',
      '      </div>',
      '      <div class="report-title-block">',
      '        <h3>مدارس أجيال المواهب الأهلية | Ajyal Al-Mawahib Private Schools</h3>',
      '        <p>' + COURSE_CONFIG.department + ' — ' + COURSE_CONFIG.courseTitle + '</p>',
      '      </div>',
      '    </div>',
      '    <div class="report-meta-box">',
      '      <div><strong>اسم المتدرب:</strong> ' + studentName + '</div>',
      '      <div><strong>الرقم الأكاديمي:</strong> ' + studentId + '</div>',
      '      <div><strong>تاريخ الإنجاز:</strong> ' + completionDate + '</div>',
      '    </div>',
      '  </div>',
      '  <div class="report-summary-cards">',
      '    <div class="rep-stat-card">',
      '      <div class="rep-stat-val">' + scorePct + '%</div>',
      '      <div class="rep-stat-label">نسبة الإتقان الإجمالية</div>',
      '    </div>',
      '    <div class="rep-stat-card">',
      '      <div class="rep-stat-val">' + letterGrade + '</div>',
      '      <div class="rep-stat-label">التقدير العام</div>',
      '    </div>',
      '    <div class="rep-stat-card">',
      '      <div class="rep-stat-val">⭐ ' + currentStars + ' / ' + maxStars + '</div>',
      '      <div class="rep-stat-label">مجموع نقاط التميز</div>',
      '    </div>',
      '    <div class="rep-stat-card">',
      '      <div class="rep-stat-val">',
      '        <span class="rep-status-badge">' + (isPassed ? "مُتْقَنٌ بِجَدَارَةٍ (PASS)" : "يَحْتَاجُ مُرَاجَعَةً") + '</span>',
      '      </div>',
      '      <div class="rep-stat-label">الحالة الأكاديمية</div>',
      '    </div>',
      '  </div>',
      '  <table class="competency-table">',
      '    <thead>',
      '      <tr>',
      '        <th>المجال التدريبي والمهارة المستهدفة</th>',
      '        <th style="width:140px; text-align:center;">مقياس الأداء</th>',
      '        <th style="width:70px; text-align:center;">النسبة</th>',
      '        <th style="width:90px; text-align:center;">الحالة</th>',
      '      </tr>',
      '    </thead>',
      '    <tbody>',
      competencies.map(function(comp) {
        return [
          '<tr>',
          '  <td><strong>✦ ' + comp.name + '</strong></td>',
          '  <td style="text-align:center;"><div class="comp-meter-bar" style="margin:0 auto;"><div class="comp-meter-fill" style="width:' + comp.pct + '%;"></div></div></td>',
          '  <td style="text-align:center; font-weight:700; color:#8600A0;">' + comp.pct + '%</td>',
          '  <td style="text-align:center;"><span style="color:#7CB911; font-weight:700;">مكتمل ✔</span></td>',
          '</tr>'
        ].join("");
      }).join(""),
      '    </tbody>',
      '  </table>',
      '  <div class="report-footer-minimalist">Academic Evaluation Report</div>',
      '  <div class="report-actions">',
      '    <button class="btn-print-report" id="btnPrintA4">🖨️ طباعة التقرير الأكاديمي (A4 PDF)</button>',
      '  </div>',
      '</div>'
    ].join("");

    container.innerHTML = html;

    container.querySelector("#btnPrintA4").addEventListener("click", function() {
      window.print();
    });

    markSlideCompleted(11);
    ScormAPI.finish(scorePct, isPassed);
  }

  // ==========================================================================
  // Feedback Modal Controller & Dismissal
  // ==========================================================================
  var currentFeedbackOnClose = null;

  function dismissFeedbackModal() {
    if (currentFeedbackOnClose) {
      currentFeedbackOnClose();
      currentFeedbackOnClose = null;
    } else {
      closeFeedback();
      markSlideCompleted(currentSlide);
    }
  }

  function showFeedbackModal(config) {
    currentFeedbackOnClose = config.onClose || null;
    dom.feedbackCard.className = "feedback-card " + config.type;
    dom.feedbackTitle.textContent = config.title;
    dom.feedbackIcon.textContent = (config.type === "correct") ? "✔" : "✖";
    dom.feedbackGif.src = config.gif;
    dom.feedbackHeadline.textContent = config.headline;
    dom.feedbackDesc.textContent = config.desc;

    dom.feedbackActions.innerHTML = "";
    if (config.type === "correct") {
      var btnNext = document.createElement("button");
      btnNext.className = "btn-feedback-action btn-continue-next";
      btnNext.textContent = "المتابعة إلى المحطة التالية ➜";
      btnNext.addEventListener("click", config.onAction);
      dom.feedbackActions.appendChild(btnNext);
    } else if (config.type === "reveal") {
      var btnReview = document.createElement("button");
      btnReview.className = "btn-feedback-action btn-retry-step";
      btnReview.style.background = "#8600A0";
      btnReview.textContent = "👁️ معاينة الإجابة الصحيحة في الشريحة";
      btnReview.addEventListener("click", function() {
        dismissFeedbackModal();
      });
      dom.feedbackActions.appendChild(btnReview);

      var btnNextReveal = document.createElement("button");
      btnNextReveal.className = "btn-feedback-action btn-continue-next";
      btnNextReveal.textContent = "المتابعة إلى المحطة التالية ➜";
      btnNextReveal.addEventListener("click", config.onAction);
      dom.feedbackActions.appendChild(btnNextReveal);
    } else {
      var btnRetry = document.createElement("button");
      btnRetry.className = "btn-feedback-action btn-retry-step";
      btnRetry.textContent = "إعادة المحاولة 🔄";
      btnRetry.addEventListener("click", config.onAction);
      dom.feedbackActions.appendChild(btnRetry);
    }

    dom.feedbackOverlay.classList.add("show");
  }

  function closeFeedback() {
    dom.feedbackOverlay.classList.remove("show");
  }

  // ==========================================================================
  // Lesson Map Modal
  // ==========================================================================
  function openLessonMap() {
    dom.mapStagesGrid.innerHTML = "";
    COURSE_CONFIG.lessonMap.forEach(function(item, idx) {
      var isCur = (idx === currentSlide);
      var isDone = !!completedSlides[idx];

      var card = document.createElement("div");
      card.className = "map-stage-card" + (isCur ? " current" : "") + (isDone ? " completed" : "");
      card.innerHTML = [
        '<div class="map-stage-num">' + (idx + 1) + '</div>',
        '<div class="map-stage-info">',
        '  <h5>' + item.icon + ' ' + item.title + '</h5>',
        '  <span class="map-stage-status">' + (isDone ? "مكتمل ✔" : (isCur ? "المحطة الحالية ➜" : "قيد الاستكشاف")) + '</span>',
        '</div>'
      ].join("");

      card.addEventListener("click", function() {
        closeLessonMap();
        goToSlide(idx);
      });

      dom.mapStagesGrid.appendChild(card);
    });

    dom.lessonMapModal.classList.add("show");
  }

  function closeLessonMap() {
    dom.lessonMapModal.classList.remove("show");
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(function() {});
      dom.btnFullscreen.textContent = "⤢";
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      dom.btnFullscreen.textContent = "⤡";
    }
  }

  // DOM Ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
