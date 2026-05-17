/**
 * idle-logout.js — UniConnect Idle Session Manager
 * ─────────────────────────────────────────────────
 * Automatically logs out the user after IDLE_LIMIT ms of inactivity.
 * A warning toast appears WARN_BEFORE ms before expiry.
 * Activity events: mousemove, keydown, mousedown, touchstart, scroll, click.
 *
 * Usage: drop <script src="idle-logout.js"></script> on every protected page.
 * Requires: toast.js (showToast / showToastAction) to already be loaded.
 */

(function () {
  "use strict";

  /* ── Config ──────────────────────────────────────── */
  const IDLE_LIMIT  = 15 * 60 * 1000;  // 15 minutes
  const WARN_BEFORE =  1 * 60 * 1000;  // warn 1 minute before logout
  const WARN_AT     = IDLE_LIMIT - WARN_BEFORE; // 14 min into idle → show warning

  /* ── State ──────────────────────────────────────── */
  let idleTimer     = null;
  let warnTimer     = null;
  let warnToastId   = null;  // reference so we can dismiss it manually
  let warningShown  = false;

  /* ── Helpers ─────────────────────────────────────── */
  function doLogout(reason) {
    clearAll();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("isAdmin");
    if (typeof showToast === "function") {
      showToast(reason || "⏰ You were logged out due to inactivity.", "warning");
    }
    setTimeout(() => {
      window.location.href = "index.html";
    }, reason ? 600 : 1800);
  }

  /* ── Global logout() for nav buttons ────────────────────────── */
  window.logout = function () {
    clearAll();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("isAdmin");
    window.location.href = "index.html";
  };

  function showWarningToast() {
    warningShown = true;
    if (typeof showToastAction === "function") {
      showToastAction(
        "⚠️ You'll be logged out in 1 minute due to inactivity.",
        "Stay logged in",
        resetTimer,   // clicking the CTA resets the idle timer
        "warning",
        58000         // toast lives for 58 s (just under the remaining time)
      );
    } else if (typeof showToast === "function") {
      showToast("⚠️ You'll be logged out in 1 minute due to inactivity.", "warning");
    }
  }

  function clearAll() {
    clearTimeout(idleTimer);
    clearTimeout(warnTimer);
    idleTimer   = null;
    warnTimer   = null;
    warningShown = false;
  }

  function resetTimer() {
    // Skip if there is no active session (e.g. on login page)
    if (!localStorage.getItem("token")) return;

    clearAll();

    // Schedule warning
    warnTimer = setTimeout(() => {
      showWarningToast();
    }, WARN_AT);

    // Schedule logout
    idleTimer = setTimeout(() => {
      doLogout();
    }, IDLE_LIMIT);
  }

  /* ── Activity listeners ─────────────────────────── */
  const EVENTS = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "click"];

  function onActivity() {
    resetTimer();
  }

  EVENTS.forEach(evt =>
    document.addEventListener(evt, onActivity, { passive: true })
  );

  /* ── Visibility change: pause when tab hidden, resume on focus ── */
  // We track when the tab was hidden so we can calculate elapsed idle time.
  let hiddenAt = null;

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hiddenAt = Date.now();
    } else {
      // Tab became visible again
      if (hiddenAt !== null) {
        const elapsed = Date.now() - hiddenAt;
        // If user was away longer than the idle limit, log them out immediately
        if (elapsed >= IDLE_LIMIT) {
          doLogout();
          return;
        }
      }
      hiddenAt = null;
      // Check token still exists (e.g. logged out in another tab)
      if (!localStorage.getItem("token")) return;
      resetTimer();
    }
  });

  /* ── Cross-tab logout sync ───────────────────────── */
  window.addEventListener("storage", (e) => {
    if (e.key === "token" && !e.newValue) {
      // Another tab logged out — redirect this tab too
      clearAll();
      if (typeof showToast === "function") {
        showToast("Logged out in another tab.", "info");
      }
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    }
  });

  /* ── Bootstrap ───────────────────────────────────── */
  // Only activate on pages that have an authenticated session
  if (localStorage.getItem("token")) {
    resetTimer();
  }

})();
