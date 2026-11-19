
/* =========================================
   1. ОБЩЕЕ СОСТОЯНИЕ ПРИЛОЖЕНИЯ
========================================= */

export let currentUser = null;
export let currentProfile = null;
export let currentEvent = null;
export let currentPage = "Главная";

export const STORAGE_PREFIX =
    "scientificNavigatorApplications_";


/* =========================================
   2. ИЗМЕНЕНИЕ СОСТОЯНИЯ
========================================= */

export function setCurrentUser(user) {
    currentUser = user;
}

export function setCurrentProfile(profile) {
    currentProfile = profile;
}

export function setCurrentEvent(event) {
    currentEvent = event;
}

export function setCurrentPage(page) {
    currentPage = page;
}


/* =========================================
   3. МЕРОПРИЯТИЯ
========================================= */

export const events = [];


/* =========================================
   4. СТРАНИЦЫ ПРИЛОЖЕНИЯ
========================================= */

export const pages = {

    "Главная": "dashboardPage",

    "Мероприятия": "eventsPage",

    "Управление мероприятиями": "manageEventsPage",

    "Мои заявки": "myApplicationsPage",

    "Подробности мероприятия": "eventDetailsPage",

    "Подача заявки": "applicationPage",

    "Мой профиль": "profilePage",

    "Уведомления": "notificationsPage",

    "Помощь": "helpPage",

    "Администрирование": "adminPage"

};


/* =========================================
   5. КЛЮЧ ХРАНИЛИЩА ЗАЯВОК
========================================= */

export function getStorageKey() {

    const userId = currentUser?.id || "guest";

    return STORAGE_PREFIX + userId;

}


/* =========================================
   6. ПОЛУЧЕНИЕ ЗАЯВОК
========================================= */

export function getApplications() {

    try {

        const data = localStorage.getItem(
            getStorageKey()
        );

        if (!data) {
            return [];
        }

        const applications = JSON.parse(data);

        if (!Array.isArray(applications)) {

            console.error(
                "Некорректный формат хранилища заявок."
            );

            return [];

        }

        return applications;

    } catch (error) {

        console.error(
            "Ошибка чтения заявок:",
            error
        );

        return [];

    }

}


/* =========================================
   7. СОХРАНЕНИЕ ЗАЯВОК
========================================= */

export function saveApplications(applications) {

    if (!Array.isArray(applications)) {

        throw new TypeError(
            "Для сохранения необходимо передать массив заявок."
        );

    }

    if (!currentUser?.id) {

        throw new Error(
            "Нельзя сохранять заявки без авторизованного пользователя."
        );

    }

    localStorage.setItem(
        getStorageKey(),
        JSON.stringify(applications)
    );

}
