
/* =========================================
   ГЛАВНЫЙ ФАЙЛ ПРИЛОЖЕНИЯ
   «ЗАЯВКИ НА МЕРОПРИЯТИЯ КОЛЛЕДЖА»
========================================= */

// Интерфейс
import { initializeUI } from "./js/ui/ui.js";

// Навигация
import { initializeRouter } from "./js/core/router.js";

// Каталог мероприятий
import { initializeEvents } from "./js/events/events.js";

// Управление мероприятиями
import {
    initializeEventManagement,
    refreshEventManagementAccess
} from "./js/events/event-management.js";

// Заявки
import {
    initializeApplications,
    refreshApplicationsAccess
} from "./js/applications/applications.js";

// Главная панель
import { initializeDashboard } from "./js/dashboard/dashboard.js";

// Профиль
import { initializeProfile } from "./js/auth/profile.js";

// Авторизация
import { initializeAuth } from "./js/auth/auth.js";

// Административная панель
import {
    initializeAdmin,
    refreshAdminAccess
} from "./js/admin/admin.js";


/* =========================================
   ЗАПУСК ПРИЛОЖЕНИЯ
========================================= */

async function startApplication() {

    try {

        console.log(
            "Запуск приложения «Заявки на мероприятия колледжа»..."
        );

        // 1. Инициализация интерфейса
        initializeUI();

        // 2. Настройка навигации
        initializeRouter();

        // 3. Инициализация каталога мероприятий
        initializeEvents();

        // 4. Инициализация управления мероприятиями
        initializeEventManagement();

        // 5. Инициализация заявок
        initializeApplications();

        // 6. Инициализация главной панели
        initializeDashboard();

        // 7. Инициализация профиля
        initializeProfile();

        // 8. Инициализация административной панели
        initializeAdmin();

        // 9. Авторизация и загрузка профиля
        await initializeAuth();

        // 10. Обновляем доступ к управлению мероприятиями
        refreshEventManagementAccess();

        // 11. Обновляем доступ к административной панели
        refreshAdminAccess();

        // 12. Обновляем раздел заявок с учётом роли
        refreshApplicationsAccess();

        console.log(
            "Приложение «Заявки на мероприятия колледжа» успешно запущено."
        );

    } catch (error) {

        console.error(
            "Ошибка запуска приложения:",
            error
        );

        alert(
            "Не удалось полностью запустить приложение. " +
            "Откройте консоль браузера (F12), чтобы посмотреть ошибку."
        );

    }

}


/* =========================================
   ЗАПУСК
========================================= */

startApplication();
