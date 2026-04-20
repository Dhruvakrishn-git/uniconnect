/**
 * toast.js — UniConnect shared toast notification system
 * Replaces all alert() calls with styled toasts.
 * Include this script in every HTML page.
 */
(function () {
    // Create container
    const container = document.createElement("div");
    container.id = "uc-toast-container";
    document.body.appendChild(container);

    const ICONS = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };

    /**
     * showToast(message, type, duration)
     * type: 'success' | 'error' | 'warning' | 'info'
     */
    window.showToast = function (message, type = "info", duration = 3500) {
        const toast = document.createElement("div");
        toast.className = "uc-toast " + type;

        const icon = document.createElement("span");
        icon.textContent = ICONS[type] || "ℹ️";

        const text = document.createElement("span");
        text.style.flex = "1";
        text.textContent = message;

        toast.appendChild(icon);
        toast.appendChild(text);
        container.appendChild(toast);

        requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add("show")));

        setTimeout(() => {
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 350);
        }, duration);
    };

    /**
     * showToastAction(message, actionLabel, actionFn, type, duration)
     * Shows a toast with a clickable action button.
     * Perfect for "Open Chat" notifications.
     */
    window.showToastAction = function (message, actionLabel, actionFn, type = "info", duration = 8000) {
        const toast = document.createElement("div");
        toast.className = "uc-toast " + type;
        toast.style.cssText += ";max-width:340px;flex-wrap:wrap;gap:6px";

        const icon = document.createElement("span");
        icon.textContent = ICONS[type] || "ℹ️";

        const text = document.createElement("span");
        text.style.flex = "1";
        text.textContent = message;

        const btn = document.createElement("button");
        btn.textContent = actionLabel;
        btn.style.cssText = [
            "padding:4px 12px",
            "border-radius:6px",
            "border:1.5px solid currentColor",
            "cursor:pointer",
            "font-weight:700",
            "font-size:12px",
            "background:transparent",
            "color:inherit",
            "white-space:nowrap",
            "font-family:inherit",
            "flex-shrink:0"
        ].join(";");

        btn.onclick = () => {
            toast.classList.remove("show");
            setTimeout(() => { toast.remove(); actionFn(); }, 150);
        };

        toast.appendChild(icon);
        toast.appendChild(text);
        toast.appendChild(btn);
        container.appendChild(toast);

        requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add("show")));

        const timer = setTimeout(() => {
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 350);
        }, duration);

        // Cancel auto-dismiss on hover
        toast.addEventListener("mouseenter", () => clearTimeout(timer));
    };
})();
