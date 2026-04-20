/**
 * theme.js — UniConnect dark/light mode toggle
 * Include this as the FIRST script in every HTML page.
 * Applies the theme immediately to prevent flash of wrong theme.
 */
(function () {
    const saved = localStorage.getItem("uc-theme") || "light";
    document.documentElement.setAttribute("data-theme", saved);

    function updateBtn() {
        const btn = document.getElementById("themeToggle");
        if (btn) {
            const isDark = document.documentElement.getAttribute("data-theme") === "dark";
            btn.textContent = isDark ? "☀️" : "🌙";
            btn.title = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";
        }
    }

    window.toggleTheme = function () {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("uc-theme", next);
        updateBtn();
    };

    // Update button once DOM is ready
    document.addEventListener("DOMContentLoaded", updateBtn);
})();
