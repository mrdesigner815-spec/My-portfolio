/**
 * SCORM 1.2 API Wrapper for Google Antigravity Interactive Lesson
 * Supports LMSInitialize, LMSGetValue, LMSSetValue, LMSCommit, LMSFinish, and Offline Fallback.
 */

var ScormAPI = (function() {
  var apiHandle = null;
  var isInitialized = false;
  var startTime = null;
  var isOfflineMode = false;

  var mockData = {
    "cmi.core.student_id": "STU-" + Math.floor(1000 + Math.random() * 9000),
    "cmi.core.student_name": "طالب أجيال المواهب",
    "cmi.core.lesson_status": "not attempted",
    "cmi.core.score.raw": "0",
    "cmi.core.score.min": "0",
    "cmi.core.score.max": "100",
    "cmi.core.lesson_location": "0",
    "cmi.suspend_data": ""
  };

  function findAPI(win) {
    var findAttempts = 0;
    while (win.API == null && win.parent != null && win.parent != win) {
      findAttempts++;
      if (findAttempts > 7) return null;
      win = win.parent;
    }
    return win.API;
  }

  function getAPI() {
    var theAPI = findAPI(window);
    if (theAPI == null && window.opener != null && typeof window.opener != "undefined") {
      theAPI = findAPI(window.opener);
    }
    return theAPI;
  }

  function initialize() {
    startTime = new Date();
    apiHandle = getAPI();

    if (apiHandle != null) {
      var result = apiHandle.LMSInitialize("");
      if (result === "true" || result === true) {
        isInitialized = true;
        isOfflineMode = false;
        console.log("SCORM 1.2 API initialized successfully.");
        return true;
      }
    }

    // Standalone offline fallback
    console.warn("SCORM 1.2 API not found. Running in standalone offline mode.");
    isInitialized = true;
    isOfflineMode = true;

    // Load from localStorage if available
    try {
      var saved = localStorage.getItem("antigravity_scorm_state");
      if (saved) {
        var parsed = JSON.parse(saved);
        for (var k in parsed) {
          mockData[k] = parsed[k];
        }
      }
    } catch (e) {}

    return true;
  }

  function getValue(element) {
    if (!isInitialized) return "";
    if (apiHandle && !isOfflineMode) {
      return apiHandle.LMSGetValue(element);
    } else {
      return mockData[element] || "";
    }
  }

  function setValue(element, value) {
    if (!isInitialized) return false;
    if (apiHandle && !isOfflineMode) {
      var res = apiHandle.LMSSetValue(element, value);
      return res === "true" || res === true;
    } else {
      mockData[element] = String(value);
      try {
        localStorage.setItem("antigravity_scorm_state", JSON.stringify(mockData));
      } catch (e) {}
      return true;
    }
  }

  function commit() {
    if (!isInitialized) return false;
    if (apiHandle && !isOfflineMode) {
      var res = apiHandle.LMSCommit("");
      return res === "true" || res === true;
    }
    return true;
  }

  function formatSessionTime() {
    if (!startTime) return "00:00:00";
    var cur = new Date();
    var diff = Math.floor((cur - startTime) / 1000);
    var hrs = Math.floor(diff / 3600);
    diff %= 3600;
    var mins = Math.floor(diff / 60);
    var secs = diff % 60;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return pad(hrs) + ":" + pad(mins) + ":" + pad(secs);
  }

  function finish(scorePercent, isPassed) {
    if (!isInitialized) return false;

    var sessionTime = formatSessionTime();
    setValue("cmi.core.session_time", sessionTime);
    setValue("cmi.core.score.raw", String(scorePercent));
    setValue("cmi.core.score.min", "0");
    setValue("cmi.core.score.max", "100");

    var status = isPassed ? "passed" : "completed";
    setValue("cmi.core.lesson_status", status);
    commit();

    if (apiHandle && !isOfflineMode) {
      var res = apiHandle.LMSFinish("");
      isInitialized = false;
      return res === "true" || res === true;
    }
    isInitialized = false;
    return true;
  }

  return {
    initialize: initialize,
    getValue: getValue,
    setValue: setValue,
    commit: commit,
    finish: finish,
    formatSessionTime: formatSessionTime,
    isOffline: function() { return isOfflineMode; }
  };
})();
