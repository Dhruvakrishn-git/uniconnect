/**
 * UniConnect theme controller.
 * Keeps every page on the logo-derived background while allowing accent choices.
 */
(function () {
    const saved = localStorage.getItem("uc-theme");
    const initialTheme = saved || "dark";

    document.documentElement.setAttribute("data-theme", initialTheme);

    const ACCENTS = {
        mint:    { primary: "#42c9b7", hover: "#129c8c", gradient: "linear-gradient(135deg, #8ee3d3, #42c9b7)" },
        teal:    { primary: "#42c9b7", hover: "#129c8c", gradient: "linear-gradient(135deg, #8ee3d3, #42c9b7)" },
        cyan:    { primary: "#67e8f9", hover: "#0891b2", gradient: "linear-gradient(135deg, #a5f3fc, #22d3ee)" },
        emerald: { primary: "#34d399", hover: "#059669", gradient: "linear-gradient(135deg, #a7f3d0, #34d399)" }
    };

    function hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result
            ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
            : "66, 201, 183";
    }

    window.applyAccent = function (name) {
        const accent = ACCENTS[name] || ACCENTS.mint;
        const rgb = hexToRgb(accent.primary);
        const root = document.documentElement;

        root.style.setProperty("--primary", accent.primary);
        root.style.setProperty("--primary-rgb", rgb);
        root.style.setProperty("--secondary", accent.hover);
        root.style.setProperty("--grad-primary", accent.gradient);
        root.style.setProperty("--gradient", accent.gradient);
        root.style.setProperty("--glow", `0 18px 48px rgba(${rgb}, 0.18)`);

        localStorage.setItem("uc-accent", name);
    };

    window.toggleTheme = function () {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("uc-theme", next);
    };

    function injectBrandLockup() {
        if (document.querySelector(".uc-page-brand")) return;

        const home = localStorage.getItem("token") ? "dashboard.html" : "index.html";
        const brand = document.createElement("a");
        brand.className = "uc-page-brand";
        brand.href = home;
        brand.innerHTML = `
            <img src="logo.png" alt="UniConnect logo">
            <span>UniConnect</span>
        `;

        const sidebar = document.querySelector(".sidebar-left, .admin-sidebar, .events-sidebar");
        if (sidebar) {
            sidebar.insertBefore(brand, sidebar.firstChild);
        } else {
            document.body.insertBefore(brand, document.body.firstChild);
        }
    }

    applyAccent(localStorage.getItem("uc-accent") || "mint");

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", injectBrandLockup);
    } else {
        injectBrandLockup();
    }
})();
