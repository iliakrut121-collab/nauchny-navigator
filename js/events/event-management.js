/* =========================================
   УПРАВЛЕНИЕ МЕРОПРИЯТИЯМИ
   «ЗАЯВКИ НА МЕРОПРИЯТИЯ КОЛЛЕДЖА»
========================================= */

import { $ } from "../core/dom.js";

import {
    currentProfile
} from "../core/state.js";

import {
    supabase
} from "../../supabase-config.js";

import {
    loadEvents
} from "./events.js";


/* =========================================
   1. СОСТОЯНИЕ МОДУЛЯ
========================================= */

let managedEvents = [];

let editingEventId = null;

let isSaving = false;


/* =========================================
   2. ПРОВЕРКА РОЛИ
========================================= */

function hasManagementAccess() {

    return (
        currentProfile?.role === "teacher" ||
        currentProfile?.role === "admin"
    );

}


function isAdmin() {

    return currentProfile?.role === "admin";

}


/* =========================================
   3. СООБЩЕНИЯ
========================================= */

function showManagerMessage(message, type = "success") {

    const element = $("eventsManagerMessage");

    if (!element) return;

    element.textContent = message;

    element.classList.remove(
        "hidden",
        "success",
        "error"
    );

    element.classList.add(type);

}


function hideManagerMessage() {

    const element = $("eventsManagerMessage");

    if (!element) return;

    element.textContent = "";

    element.classList.add("hidden");

    element.classList.remove(
        "success",
        "error"
    );

}


/* =========================================
   4. ДОСТУП К РАЗДЕЛУ
========================================= */

export function refreshEventManagementAccess() {

    const link = $("manageEventsNavLink");

    if (!link) return;

    link.classList.toggle(
        "hidden",
        !hasManagementAccess()
    );

}


/* =========================================
   5. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
========================================= */

function formatDate(value) {

    if (!value) return "Не указана";

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    }).format(date);

}


function statusLabel(status) {

    const labels = {
        draft: "Черновик",
        published: "Опубликовано",
        closed: "Приём заявок закрыт"
    };

    return labels[status] || status;

}


function typeLabel(type) {

    const labels = {
        conference: "Конференция",
        competition: "Конкурс",
        seminar: "Семинар"
    };

    return labels[type] || type || "Мероприятие";

}


function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;

}


/* =========================================
   6. ОЧИСТКА ФОРМЫ
========================================= */

function resetEventForm() {

    $("eventManagerForm")?.reset();

    $("managerEventId").value = "";

    editingEventId = null;

    $("eventManagerFormTitle").textContent =
        "Новое мероприятие";

    $("saveEventManagerButton").textContent =
        "Сохранить мероприятие";

    $("eventManagerFormCard")?.classList.add("hidden");

    hideManagerMessage();

}


/* =========================================
   7. ОТКРЫТИЕ ФОРМЫ СОЗДАНИЯ
========================================= */

function openCreateForm() {

    if (!hasManagementAccess()) {
        showManagerMessage(
            "У вас нет прав для создания мероприятий.",
            "error"
        );

        return;
    }

    resetEventForm();

    $("eventManagerFormTitle").textContent =
        "Новое мероприятие";

    $("managerEventStatus").value = "draft";

    $("eventManagerFormCard")?.classList.remove("hidden");

    $("eventManagerFormCard")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


/* =========================================
   8. ЗАГРУЗКА МЕРОПРИЯТИЙ
========================================= */

export async function loadManagedEvents() {

    if (!hasManagementAccess()) {
        return;
    }

    const list = $("managedEventsList");

    if (!list) return;

    list.replaceChildren();

    list.appendChild(
        createElement(
            "p",
            "empty-message",
            "Загружаем мероприятия..."
        )
    );

    try {

        const { data, error } = await supabase
            .from("events")
            .select("*")
            .order("created_at", {
                ascending: false
            });

        if (error) {
            throw error;
        }

        managedEvents = data || [];

        renderManagedEvents();

    } catch (error) {

        console.error(
            "Ошибка загрузки мероприятий:",
            error
        );

        list.replaceChildren();

        list.appendChild(
            createElement(
                "p",
                "empty-message",
                "Не удалось загрузить мероприятия."
            )
        );

        showManagerMessage(
            error.message || "Ошибка загрузки мероприятий.",
            "error"
        );

    }

}


/* =========================================
   9. ОТОБРАЖЕНИЕ СПИСКА
========================================= */

function renderManagedEvents() {

    const list = $("managedEventsList");

    if (!list) return;

    list.replaceChildren();

    if (managedEvents.length === 0) {

        list.appendChild(
            createElement(
                "p",
                "empty-message",
                "Мероприятий пока нет. Создайте первое мероприятие."
            )
        );

        return;
    }

    managedEvents.forEach(event => {

        const card = createElement(
            "article",
            "managed-event-card"
        );

        const info = createElement(
            "div",
            "managed-event-info"
        );

        const title = createElement(
            "h3",
            "",
            event.title
        );

        const meta = createElement(
            "div",
            "managed-event-meta"
        );

        meta.append(
            createElement(
                "span",
                "",
                typeLabel(event.event_type)
            ),

            createElement(
                "span",
                "",
                `Дата: ${formatDate(event.event_date)}`
            ),

            createElement(
                "span",
                "",
                statusLabel(event.status)
            )
        );

        const description = createElement(
            "p",
            "",
            event.description || "Описание отсутствует."
        );

        info.append(title, meta, description);

        const actions = createElement(
            "div",
            "managed-event-actions"
        );

        const isOwner =
            String(event.created_by || "").toLowerCase() ===
            String(currentProfile?.id || "").toLowerCase();

        const canManage =
            isAdmin() || isOwner;

        // Диагностика прав доступа
        console.log("Проверка прав мероприятия:", {
            role: currentProfile?.role,
            profileId: currentProfile?.id,
            eventId: event.id,
            createdBy: event.created_by,
            isOwner,
            isAdmin: isAdmin(),
            canManage
        });

        if (canManage) {

            const editButton = createElement(
                "button",
                "secondary-button",
                "Редактировать"
            );

            editButton.type = "button";

            editButton.addEventListener("click", () => {
                openEditForm(event);
            });

            const deleteButton = createElement(
                "button",
                "danger-button",
                "Удалить"
            );

            deleteButton.type = "button";

            deleteButton.addEventListener("click", () => {
                deleteManagedEvent(event);
            });

            actions.append(
                editButton,
                deleteButton
            );

        } else {

            actions.appendChild(
                createElement(
                    "span",
                    "managed-event-readonly",
                    "Нет прав на изменение"
                )
            );

        }

        card.append(info, actions);

        list.appendChild(card);

    });

}


/* =========================================
   10. РЕДАКТИРОВАНИЕ
========================================= */

function openEditForm(event) {

    const isOwner =
        event.created_by === currentProfile?.id;

    if (!isAdmin() && !isOwner) {

        showManagerMessage(
            "Вы можете редактировать только свои мероприятия.",
            "error"
        );

        return;
    }

    resetEventForm();

    editingEventId = event.id;

    $("managerEventId").value = event.id;

    $("managerEventTitle").value =
        event.title || "";

    $("managerEventType").value =
        event.event_type || "conference";

    $("managerEventFormat").value =
        event.event_format || "";

    $("managerEventDate").value =
        event.event_date || "";

    $("managerEventDeadline").value =
        event.application_deadline || "";

    $("managerEventDescription").value =
        event.description || "";

    $("managerEventFullDescription").value =
        event.full_description || "";

    $("managerEventRequirements").value =
        event.requirements || "";

    $("managerEventStatus").value =
        event.status || "draft";

    $("eventManagerFormTitle").textContent =
        "Редактирование мероприятия";

    $("saveEventManagerButton").textContent =
        "Сохранить изменения";

    $("eventManagerFormCard")?.classList.remove("hidden");

    $("eventManagerFormCard")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


/* =========================================
   11. ПОЛУЧЕНИЕ ДАННЫХ ФОРМЫ
========================================= */

function getEventFormData() {

    return {

        title: $("managerEventTitle").value.trim(),

        event_type: $("managerEventType").value,

        event_format:
            $("managerEventFormat").value || null,

        event_date:
            $("managerEventDate").value || null,

        application_deadline:
            $("managerEventDeadline").value || null,

        description:
            $("managerEventDescription").value.trim(),

        full_description:
            $("managerEventFullDescription").value.trim() || null,

        requirements:
            $("managerEventRequirements").value.trim() || null,

        status:
            $("managerEventStatus").value

    };

}


/* =========================================
   12. СОЗДАНИЕ / СОХРАНЕНИЕ
========================================= */

async function saveManagedEvent(event) {

    event.preventDefault();

    if (!hasManagementAccess()) {

        showManagerMessage(
            "Недостаточно прав для сохранения мероприятия.",
            "error"
        );

        return;
    }

    if (isSaving) return;

    const payload = getEventFormData();

    if (!payload.title || !payload.description) {

        showManagerMessage(
            "Заполните название и краткое описание.",
            "error"
        );

        return;
    }

    if (
        payload.event_date &&
        payload.application_deadline &&
        payload.application_deadline > payload.event_date
    ) {

        showManagerMessage(
            "Срок подачи заявок не может быть позже даты мероприятия.",
            "error"
        );

        return;
    }

    isSaving = true;

    const saveButton = $("saveEventManagerButton");

    saveButton.disabled = true;

    saveButton.textContent = "Сохранение...";

    try {

        let result;

        if (editingEventId) {

            result = await supabase
                .from("events")
                .update(payload)
                .eq("id", editingEventId)
                .select("id");

        } else {

            const {
                data: { user },
                error: userError
            } = await supabase.auth.getUser();

            if (userError || !user) {
                throw new Error(
                    "Не удалось определить пользователя."
                );
            }

            result = await supabase
                .from("events")
                .insert({
                    ...payload,
                    created_by: user.id
                })
                .select("id");

        }

        if (result.error) {
            throw result.error;
        }

        if (!result.data || result.data.length === 0) {
            throw new Error(
                "Операция не выполнена. Возможно, у вас недостаточно прав."
            );
        }

        showManagerMessage(
            editingEventId
                ? "Изменения успешно сохранены."
                : "Мероприятие успешно создано."
        );

        resetEventForm();

        await loadManagedEvents();

        await loadEvents();

    } catch (error) {

        console.error(
            "Ошибка сохранения мероприятия:",
            error
        );

        showManagerMessage(
            error.message || "Не удалось сохранить мероприятие.",
            "error"
        );

    } finally {

        isSaving = false;

        saveButton.disabled = false;

        saveButton.textContent =
            editingEventId
                ? "Сохранить изменения"
                : "Сохранить мероприятие";

    }

}


/* =========================================
   13. УДАЛЕНИЕ
========================================= */

async function deleteManagedEvent(event) {

    const isOwner =
        event.created_by === currentProfile?.id;

    if (!isAdmin() && !isOwner) {

        showManagerMessage(
            "Вы можете удалять только свои мероприятия.",
            "error"
        );

        return;
    }

    const confirmed = confirm(
        `Вы действительно хотите удалить мероприятие «${event.title}»?`
    );

    if (!confirmed) return;

    try {

        const { data, error } = await supabase
            .from("events")
            .delete()
            .eq("id", event.id)
            .select("id");

        if (error) {
            throw error;
        }

        if (!data || data.length === 0) {
            throw new Error(
                "Мероприятие не удалено. Проверьте свои права доступа."
            );
        }

        showManagerMessage(
            "Мероприятие успешно удалено."
        );

        if (editingEventId === event.id) {
            resetEventForm();
        }

        await loadManagedEvents();

        await loadEvents();

    } catch (error) {

        console.error(
            "Ошибка удаления мероприятия:",
            error
        );

        showManagerMessage(
            error.message || "Не удалось удалить мероприятие.",
            "error"
        );

    }

}


/* =========================================
   14. ИНИЦИАЛИЗАЦИЯ
========================================= */

export function initializeEventManagement() {

    $("createEventButton")?.addEventListener(
        "click",
        openCreateForm
    );

    $("cancelEventManagerButton")?.addEventListener(
        "click",
        resetEventForm
    );

    $("eventManagerForm")?.addEventListener(
        "submit",
        saveManagedEvent
    );

    $("refreshManagedEventsButton")?.addEventListener(
        "click",
        loadManagedEvents
    );

    document.addEventListener(
        "events:manage:open",
        () => {

            if (hasManagementAccess()) {
                loadManagedEvents();
            }

        }
    );

    document.addEventListener(
        "auth:profile-changed",
        refreshEventManagementAccess
    );

    refreshEventManagementAccess();

}