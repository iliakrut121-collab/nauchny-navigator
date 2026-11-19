
import { $ , clearAuthMessage } from "../core/dom.js";

/* =========================================
   ОКНА АВТОРИЗАЦИИ
========================================= */

export function showAuthPanel(panelName) {
    const panels = [
        "loginPanel",
        "registerPanel",
        "resetPanel",
        "recoveryPanel"
    ];

    panels.forEach((id) => {
        const panel = $(id);

        if (panel) {
            panel.classList.toggle(
                "hidden",
                id !== panelName
            );
        }
    });

    clearAuthMessage();
}

/* =========================================
   ПЕРЕКЛЮЧЕНИЕ ФОРМ
========================================= */

export function initializeAuthNavigation() {
    document.querySelectorAll("[data-auth-view]").forEach((button) => {
        button.addEventListener("click", () => {
            const view = button.dataset.authView;

            const panelMap = {
                login: "loginPanel",
                register: "registerPanel",
                reset: "resetPanel"
            };

            if (panelMap[view]) {
                showAuthPanel(panelMap[view]);
            }
        });
    });

    showAuthPanel("loginPanel");
}

/* =========================================
   МОБИЛЬНОЕ МЕНЮ
========================================= */

export function initializeMobileMenu() {
    $("menuButton")?.addEventListener("click", () => {
        $("sidebar")?.classList.toggle("open");
    });
}

/* =========================================
   ИНИЦИАЛИЗАЦИЯ ИНТЕРФЕЙСА
========================================= */

export function initializeUI() {
    initializeAuthNavigation();
    initializeMobileMenu();
}
