/**
 * Audio Service for Google Antigravity SCORM 1.2 Lesson
 * Manages pure Arabic voiceovers, melodic bell chimes, audio toggling (play/stop),
 * and strict stop-on-slide-switch to prevent audio overlap.
 */

var AudioService = (function() {
  var isMuted = false;
  var currentNarration = null;
  var currentActiveButton = null;
  var currentActiveSrc = null;

  var SFX_MAP = {
    ding: "assets/audio/sfx_correct_ding.mp3",
    buzz: "assets/audio/sfx_incorrect_buzz.mp3",
    feedbackCorrect: "assets/audio/feedback_correct_spoken.mp3",
    feedbackRetry: "assets/audio/feedback_retry_spoken.mp3",
    feedbackReveal: "assets/audio/feedback_final_reveal.mp3",
    assessmentRetryPrompt: "assets/audio/assessment_retry_prompt.mp3",
    reportPrompt: "assets/audio/report_read_prompt.mp3"
  };

  function init() {
    // Preload basic sound chimes
    for (var key in SFX_MAP) {
      var a = new Audio();
      a.src = SFX_MAP[key];
      a.preload = "auto";
    }
  }

  function playSFX(key) {
    if (isMuted) return;
    try {
      var audio = new Audio(SFX_MAP[key]);
      audio.volume = 0.9;
      audio.play().catch(function(e) {
        console.warn("SFX play prevented:", e);
      });
    } catch (err) {
      console.warn("SFX error:", err);
    }
  }

  function playSpokenFeedback(type) {
    if (isMuted) return;
    var soundKey = "feedbackCorrect";
    if (type === "retry") soundKey = "feedbackRetry";
    else if (type === "reveal") soundKey = "feedbackReveal";

    // Play chime first, then spoken voice
    if (type === "correct") {
      playSFX("ding");
      setTimeout(function() {
        playNarration(SFX_MAP.feedbackCorrect);
      }, 550);
    } else if (type === "retry") {
      playSFX("buzz");
      setTimeout(function() {
        playNarration(SFX_MAP.feedbackRetry);
      }, 450);
    } else if (type === "reveal") {
      playNarration(SFX_MAP.feedbackReveal);
    }
  }

  function playAssessmentRetrySpoken() {
    if (isMuted) return;
    playSFX("buzz");
    setTimeout(function() {
      playNarration(SFX_MAP.assessmentRetryPrompt);
    }, 450);
  }

  function playNarration(src, onEndedCallback, buttonEl) {
    stopNarration();
    if (!src || isMuted) return;

    try {
      currentActiveSrc = src;
      currentActiveButton = buttonEl || null;
      currentNarration = new Audio(src);
      currentNarration.volume = 1.0;

      if (currentActiveButton) {
        currentActiveButton.classList.add("playing");
      }

      currentNarration.addEventListener("ended", function() {
        if (currentActiveButton) {
          currentActiveButton.classList.remove("playing");
        }
        currentActiveSrc = null;
        currentNarration = null;
        if (onEndedCallback) onEndedCallback();
      });

      currentNarration.play().catch(function(e) {
        console.warn("Narration playback notice:", e);
        if (currentActiveButton) currentActiveButton.classList.remove("playing");
      });
    } catch (err) {
      console.warn("Narration error:", err);
      if (currentActiveButton) currentActiveButton.classList.remove("playing");
    }
  }

  function toggleNarration(src, buttonEl) {
    // If currently playing this exact audio, STOP it
    if (currentNarration && !currentNarration.paused && currentActiveSrc === src) {
      stopNarration();
      return false; // now stopped
    } else {
      // Otherwise play it
      playNarration(src, null, buttonEl);
      return true; // now playing
    }
  }

  function stopNarration() {
    if (currentNarration) {
      try {
        currentNarration.pause();
        currentNarration.currentTime = 0;
      } catch (e) {}
      currentNarration = null;
    }
    if (currentActiveButton) {
      currentActiveButton.classList.remove("playing");
      currentActiveButton = null;
    }
    currentActiveSrc = null;
  }

  // Strict Stop on Slide Switch
  function stopAllAudio() {
    stopNarration();
  }

  function toggleMute() {
    isMuted = !isMuted;
    if (isMuted) {
      stopAllAudio();
    }
    return isMuted;
  }

  function isPlaying() {
    return !!(currentNarration && !currentNarration.paused);
  }

  return {
    init: init,
    playSFX: playSFX,
    playSpokenFeedback: playSpokenFeedback,
    playAssessmentRetrySpoken: playAssessmentRetrySpoken,
    playNarration: playNarration,
    toggleNarration: toggleNarration,
    stopNarration: stopNarration,
    stopAllAudio: stopAllAudio,
    toggleMute: toggleMute,
    isPlaying: isPlaying,
    getMuteState: function() { return isMuted; },
    getCurrentSrc: function() { return currentActiveSrc; }
  };
})();
