
import { $ } from "./dom.js";

import {
    pages,
    setCurrentPage,
    currentProfile
} from "./state.js";


/* =========================================
   1. ДИНАМИЧЕСКОЕ НАЗВАНИЕ СТРАНИЦЫ
========================================= */

function getDisplayPageName(pageName) {

    if (pageName !== "Мои заявки") {
        return pageName;
    }

    const role = currentProfile?.role;

    if (role === "teacher") {
        return "Заявки участников";
    }

    if (role === "admin") {
        return "Все заявки";
    }

    return "Мои заявки";
}


/* =========================================
   2. ПЕРЕКЛЮЧЕНИЕ СТРАНИЦ
========================================= */

export function openPage(pageName) {

    // Проверяем доступ к административной панели
    if (
        pageName === "Администрирование" &&
        currentProfile?.role !== "admin"
    ) {
        console.warn(
            "Доступ к административной панели запрещён."
        );
        return;
    }

    // Проверяем доступ к управлению мероприятиями
    if (
        pageName === "Управление мероприятиями" &&
        !["teacher", "admin"].includes(currentProfile?.role)
    ) {
        console.warn(
            "Доступ к управлению мероприятиями запрещён."
        );
        return;
    }

    // Получаем идентификатор страницы
    const targetId = pages[pageName];

    if (!targetId) {
        console.warn(
            "Страница не найдена:",
            pageName
        );
        return;
    }

    // Скрываем все страницы приложения
    Object.values(pages).forEach(id => {
        $(id)?.classList.add("hidden");
    });

    // Находим нужную страницу
    const targetPage = $(targetId);

    if (!targetPage) {
        console.error(
            "HTML-элемент страницы не найден:",
            targetId
        );
        return;
    }

    // Показываем выбранную страницу
    targetPage.classList.remove("hidden");

    // Сохраняем настоящее название раздела
    // для внутренней маршрутизации
    setCurrentPage(pageName);

    // Получаем название для отображения
    const displayPageName = getDisplayPageName(pageName);

    // Обновляем активный пункт меню
    document
        .querySelectorAll("#sidebar [data-page]")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === pageName
            );

        });

    // Обновляем верхний заголовок страницы
    const pageTitle = $("pageTitle");

    if (pageTitle) {
        pageTitle.textContent = displayPageName;
    }

    // Обновляем внутренний заголовок раздела заявок
    if (pageName === "Мои заявки") {

        const heading = document.querySelector(
            "#myApplicationsPage h1, " +
            "#myApplicationsPage h2, " +
            "#myApplicationsPage h3"
        );

        if (heading) {
            heading.textContent = displayPageName;
        }

    }

    // Закрываем мобильное меню
    $("sidebar")?.classList.remove("open");

    // Событие открытия административной панели
    if (pageName === "Администрирование") {

        document.dispatchEvent(
            new CustomEvent("admin:open")
        );

    }

    // Событие открытия управления мероприятиями
    if (pageName === "Управление мероприятиями") {

        document.dispatchEvent(
            new CustomEvent("events:manage:open")
        );

    }

}


/* =========================================
   3. НАСТРОЙКА НАВИГАЦИИ
========================================= */

export function initializeRouter() {

    document
        .querySelectorAll("[data-page]")
        .forEach(button => {

            if (button.dataset.routerInitialized === "true") {
                return;
            }

            button.addEventListener("click", event => {

                event.preventDefault();

                const pageName = button.dataset.page;

                if (pages[pageName]) {

                    openPage(pageName);

                } else {

                    console.warn(
                        "Для этой кнопки страница пока не настроена:",
                        pageName
                    );

                }

            });

            button.dataset.routerInitialized = "true";

        });

}
