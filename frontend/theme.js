/**
 * UniConnect theme controller.
 * Keeps every page on the logo-derived background while allowing accent choices.
 */
(function () {
    const saved = localStorage.getItem("uc-theme");
    const initialTheme = saved || "dark";

    document.documentElement.setAttribute("data-theme", initialTheme);

    const ACCENTS = {
        mint:    { primary: "#00f5d4", hover: "#00c2a8", gradient: "linear-gradient(135deg, #00f5d4, #00bbf9)" },
        teal:    { primary: "#00f5d4", hover: "#00c2a8", gradient: "linear-gradient(135deg, #00f5d4, #00bbf9)" },
        indigo:  { primary: "#6366f1", hover: "#4f46e5", gradient: "linear-gradient(135deg, #818cf8, #6366f1)" },
        sunset:  { primary: "#f43f5e", hover: "#db2777", gradient: "linear-gradient(135deg, #fb7185, #f43f5e)" },
        cyan:    { primary: "#22d3ee", hover: "#0891b2", gradient: "linear-gradient(135deg, #67e8f9, #06b6d4)" },
        emerald: { primary: "#10b981", hover: "#059669", gradient: "linear-gradient(135deg, #34d399, #10b981)" }
    };

    function hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result
            ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
            : "0, 245, 212";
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
        root.style.setProperty("--glow", `0 12px 40px rgba(${rgb}, 0.15)`);
        root.style.setProperty("--glow-strong", `0 16px 48px rgba(${rgb}, 0.25)`);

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

    function runAllInjections() {
        injectBrandLockup();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", runAllInjections);
    } else {
        runAllInjections();
    }
})();
