/* =========================================
   ГЛАВНАЯ ПАНЕЛЬ
   ПРОЕКТ «ЗАЯВКИ НА МЕРОПРИЯТИЯ КОЛЛЕДЖА»
   СТАТИСТИКА ИЗ SUPABASE
========================================= */

import { $ } from "../core/dom.js";

import { currentUser } from "../core/state.js";

import { supabase } from "../../supabase-config.js";


/* =========================================
   ПЕРЕМЕННЫЕ
========================================= */

let requestVersion = 0;


/* =========================================
   ОБНОВЛЕНИЕ ОДНОГО ПОКАЗАТЕЛЯ
========================================= */

function setStatistic(elementId, value) {

    const element = $(elementId);

    if (!element) {
        return;
    }

    element.textContent = String(value);
}


/* =========================================
   СБРОС СТАТИСТИКИ
========================================= */

function resetStatistics(value = 0) {

    setStatistic("dashboardApplicationsCount", value);

    setStatistic("dashboardPendingCount", value);

    setStatistic("dashboardApprovedCount", value);

}


/* =========================================
   ЗАГРУЗКА СТАТИСТИКИ ИЗ SUPABASE
========================================= */

export async function updateDashboardStatistics() {

    const currentRequest = ++requestVersion;

    // Если пользователь не авторизован,
    // отображаем нулевые значения.

    if (!currentUser?.id) {

        resetStatistics();

        return;
    }

    try {

        /*
         * RLS автоматически ограничивает данные:
         *
         * student  — только собственные заявки;
         * teacher  — заявки на собственные мероприятия;
         * admin    — все заявки.
         *
         * Используем точный подсчёт на стороне Supabase.
         */

        const [
            totalResult,
            pendingResult,
            approvedResult
        ] = await Promise.all([

            // Общее количество заявок.

            supabase
                .from("applications")
                .select("*", {
                    count: "exact",
                    head: true
                }),

            // Заявки на рассмотрении.

            supabase
                .from("applications")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("status", "pending"),

            // Допущенные заявки.

            supabase
                .from("applications")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("status", "approved")

        ]);

        if (totalResult.error) {
            throw totalResult.error;
        }

        if (pendingResult.error) {
            throw pendingResult.error;
        }

        if (approvedResult.error) {
            throw approvedResult.error;
        }

        // Не обновляем интерфейс устаревшим запросом.

        if (currentRequest !== requestVersion) {
            return;
        }

        // Записываем результаты в интерфейс.

        setStatistic(
            "dashboardApplicationsCount",
            totalResult.count ?? 0
        );

        setStatistic(
            "dashboardPendingCount",
            pendingResult.count ?? 0
        );

        setStatistic(
            "dashboardApprovedCount",
            approvedResult.count ?? 0
        );

    } catch (error) {

        console.error(
            "Ошибка загрузки статистики:",
            error
        );

        if (currentRequest !== requestVersion) {
            return;
        }

        // Не показываем ложные нулевые значения,
        // если база временно недоступна.

        resetStatistics("—");

    }

}


/* =========================================
   ИНИЦИАЛИЗАЦИЯ ГЛАВНОЙ ПАНЕЛИ
========================================= */

export function initializeDashboard() {

    // Первоначальная загрузка статистики.

    updateDashboardStatistics();

    // Обновляем статистику при открытии главной страницы.

    const dashboardButton = document.querySelector(
        '#sidebar [data-page="Главная"]'
    );

    if (
        dashboardButton &&
        dashboardButton.dataset.dashboardInitialized !== "true"
    ) {

        dashboardButton.addEventListener("click", () => {

            updateDashboardStatistics();

        });

        dashboardButton.dataset.dashboardInitialized = "true";

    }

    // Поддержка обновления статистики
    // после изменений заявок.

    document.addEventListener(
        "applications:changed",
        updateDashboardStatistics
    );

}