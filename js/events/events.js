
/* =========================================
   МОДУЛЬ МЕРОПРИЯТИЙ
   «НАУЧНЫЙ НАВИГАТОР»
========================================= */

import { $ } from "../core/dom.js";

import {
    events,
    currentEvent,
    currentProfile,
    setCurrentEvent
} from "../core/state.js";

import { openPage } from "../core/router.js";

import { fillStudentFields } from "../auth/profile.js";

import { supabase } from "../../supabase-config.js";


/* =========================================
   1. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
========================================= */

/* Преобразование даты */

function formatDate(value) {
    if (!value) {
        return "Не указана";
    }

    // Дата PostgreSQL обычно приходит как YYYY-MM-DD.
    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return new Intl.DateTimeFormat("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    }).format(date);
}


/* Преобразование типа мероприятия */

function normalizeEventType(value) {
    const type = String(value || "").toLowerCase();

    if (
        type.includes("conference") ||
        type.includes("конферен")
    ) {
        return {
            key: "conference",
            label: "Конференция",
            className: ""
        };
    }

    if (
        type.includes("competition") ||
        type.includes("конкурс")
    ) {
        return {
            key: "competition",
            label: "Конкурс",
            className: "purple-badge"
        };
    }

    if (
        type.includes("seminar") ||
        type.includes("семинар")
    ) {
        return {
            key: "seminar",
            label: "Семинар",
            className: "green-badge"
        };
    }

    return {
        key: type,
        label: value || "Мероприятие",
        className: ""
    };
}


/* Преобразование статуса */

function normalizeEventStatus(value) {
    const statuses = {
        published: "Приём заявок открыт",
        draft: "Черновик",
        closed: "Приём заявок закрыт"
    };

    return statuses[value] || value || "Не указан";
}


/* Преобразование требований */

function normalizeRequirements(value) {
    if (Array.isArray(value)) {
        return value;
    }

    if (typeof value === "string" && value.trim()) {
        return value
            .split(/\r?\n/)
            .map(item => item.trim())
            .filter(Boolean);
    }

    return [];
}


/* Преобразование записи Supabase
   в формат приложения */

function normalizeEvent(row) {
    const type = normalizeEventType(row.event_type);

    return {
        id: String(row.id),

        title: row.title || "Без названия",

        type: type.label,

        typeKey: type.key,

        typeClass: type.className,

        description:
            row.description || "",

        fullDescription:
            row.full_description ||
            row.description ||
            "",

        date:
            formatDate(row.event_date),

        deadline:
            formatDate(row.application_deadline),

        rawDate:
            row.event_date,

        rawDeadline:
            row.application_deadline,

        format:
            row.event_format || "Не указан",

        status:
            normalizeEventStatus(row.status),

        statusCode:
            row.status,

        requirements:
            normalizeRequirements(row.requirements)
    };
}


/* Проверка срока подачи заявки */

function isApplicationDeadlineOpen(event) {
    if (!event.rawDeadline) {
        return true;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(
        `${event.rawDeadline}T00:00:00`
    );

    return (
        !Number.isNaN(deadline.getTime()) &&
        deadline >= today
    );
}


/* =========================================
   2. ПОИСК И ФИЛЬТРАЦИЯ
========================================= */

export function filterEvents() {
    const search =
        $("eventSearch")?.value.toLowerCase().trim() || "";

    const filter =
        $("eventFilter")?.value || "all";

    const cards = document.querySelectorAll(
        "#eventsGrid .event-card"
    );

    let visibleCount = 0;

    cards.forEach(card => {
        const searchText =
            card.dataset.search || "";

        const type =
            card.dataset.type || "";

        const matchesSearch =
            searchText.includes(search);

        const matchesFilter =
            filter === "all" || filter === type;

        const visible =
            matchesSearch && matchesFilter;

        card.classList.toggle(
            "hidden",
            !visible
        );

        if (visible) {
            visibleCount++;
        }
    });

    const noEvents = $("noEvents");

    if (noEvents) {
        noEvents.textContent =
            "По вашему запросу мероприятий не найдено.";

        noEvents.classList.toggle(
            "hidden",
            visibleCount !== 0
        );
    }
}


/* =========================================
   3. СОЗДАНИЕ КАРТОЧКИ МЕРОПРИЯТИЯ
========================================= */

function createEventCard(event) {
    const card = document.createElement("article");

    card.className = "event-card";

    card.dataset.eventId = event.id;
    card.dataset.type = event.typeKey;

    card.dataset.search = [
        event.title,
        event.type,
        event.description,
        event.format
    ]
        .join(" ")
        .toLowerCase();

    /* Верхняя часть карточки */

    const top = document.createElement("div");

    top.className = "event-card-top";

    const badge = document.createElement("span");

    badge.className =
        `event-badge ${event.typeClass}`.trim();

    badge.textContent = event.type;

    const date = document.createElement("span");

    date.className = "event-date";
    date.textContent = event.date;

    top.append(badge, date);


    /* Название */

    const title = document.createElement("h3");

    title.textContent = event.title;


    /* Описание */

    const description = document.createElement("p");

    description.textContent = event.description;


    /* Нижняя часть */

    const bottom = document.createElement("div");

    bottom.className = "event-card-bottom";

    const deadline = document.createElement("span");

    deadline.textContent =
        event.rawDeadline
            ? `Приём заявок до ${event.deadline}`
            : "Срок подачи не указан";


    /* Кнопка */

    const button = document.createElement("button");

    button.className = "primary-button details-button";

    button.type = "button";

    button.dataset.eventId = event.id;

    button.textContent = "Подробнее";

    bottom.append(deadline, button);

    card.append(
        top,
        title,
        description,
        bottom
    );

    return card;
}


/* =========================================
   4. ОТОБРАЖЕНИЕ МЕРОПРИЯТИЙ
========================================= */

function renderEvents() {
    const grid = $("eventsGrid");

    if (!grid) {
        console.error(
            "Не найден контейнер eventsGrid."
        );

        return;
    }

    grid.replaceChildren();

    events.forEach(event => {
        grid.appendChild(
            createEventCard(event)
        );
    });

    filterEvents();
}


/* =========================================
   5. ЗАГРУЗКА ИЗ SUPABASE
========================================= */

export async function loadEvents() {
    const grid = $("eventsGrid");
    const noEvents = $("noEvents");

    if (!grid || !noEvents) {
        console.error(
            "Не найдены элементы каталога мероприятий."
        );

        return;
    }

    grid.replaceChildren();

    noEvents.textContent =
        "Загружаем мероприятия...";

    noEvents.classList.remove("hidden");

    try {
        const { data, error } = await supabase
            .from("events")
            .select("*")
            .order("event_date", {
                ascending: true
            });

        if (error) {
            throw error;
        }

        /* Обновляем общее состояние */

        const loadedEvents = (data || [])
            .map(normalizeEvent);

        events.splice(
            0,
            events.length,
            ...loadedEvents
        );

        /* Если мероприятий нет */

        if (events.length === 0) {
            noEvents.textContent =
                "Пока нет опубликованных мероприятий.";

            noEvents.classList.remove("hidden");

            return;
        }

        /* Отображаем карточки */

        renderEvents();

        console.log(
            "Мероприятия загружены:",
            events.length
        );

    } catch (error) {
        console.error(
            "Ошибка загрузки мероприятий:",
            error
        );

        noEvents.textContent =
            "Не удалось загрузить мероприятия. Попробуйте обновить страницу.";

        noEvents.classList.remove("hidden");
    }
}


/* =========================================
   6. ПОДРОБНОСТИ МЕРОПРИЯТИЯ
========================================= */

export function showEventDetails(eventId) {
    const selectedEvent = events.find(
        item => item.id === String(eventId)
    );

    if (!selectedEvent) {
        alert("Мероприятие не найдено.");

        return;
    }

    setCurrentEvent(selectedEvent);

    $("detailType").textContent =
        selectedEvent.type;

    $("detailTitle").textContent =
        selectedEvent.title;

    $("detailDescription").textContent =
        selectedEvent.description;

    $("detailDate").textContent =
        selectedEvent.date;

    $("detailDeadline").textContent =
        selectedEvent.deadline;

    $("detailFormat").textContent =
        selectedEvent.format;

    $("detailStatus").textContent =
        selectedEvent.status;

    $("detailFullDescription").textContent =
        selectedEvent.fullDescription;

    /* Требования */

    const requirements = $("detailRequirements");

    if (requirements) {
        requirements.replaceChildren();

        selectedEvent.requirements.forEach(item => {
            const li = document.createElement("li");

            li.textContent = item;

            requirements.appendChild(li);
        });
    }

    /* Доступность подачи заявки */

    const applyButton = $("applyButton");

    if (applyButton) {
        const canApply =
            currentProfile?.role === "student" &&
            selectedEvent.statusCode === "published" &&
            isApplicationDeadlineOpen(selectedEvent);

        applyButton.classList.toggle(
            "hidden",
            !canApply
        );
    }

    openPage("Подробности мероприятия");
}


/* =========================================
   7. ПЕРЕХОД К ФОРМЕ ЗАЯВКИ
========================================= */

export function openApplicationForm() {
    if (!currentEvent) {
        alert("Сначала выберите мероприятие.");

        return;
    }

    if (currentProfile?.role !== "student") {
        alert(
            "Подача заявок доступна только студентам."
        );

        return;
    }

    if (
        currentEvent.statusCode !== "published" ||
        !isApplicationDeadlineOpen(currentEvent)
    ) {
        alert(
            "Приём заявок на это мероприятие закрыт."
        );

        return;
    }

    $("applicationEventId").value =
        currentEvent.id;

    $("applicationEventTitle").textContent =
        currentEvent.title;

    $("applicationEventDate").textContent =
        currentEvent.date;

    fillStudentFields();

    openPage("Подача заявки");
}


/* =========================================
   8. ИНИЦИАЛИЗАЦИЯ КАТАЛОГА
========================================= */

export function initializeEvents() {
    /* Поиск */

    $("eventSearch")?.addEventListener(
        "input",
        filterEvents
    );

    /* Фильтр */

    $("eventFilter")?.addEventListener(
        "change",
        filterEvents
    );

    /* Обработка динамических кнопок */

    $("eventsGrid")?.addEventListener(
        "click",
        event => {
            const button = event.target.closest(
                ".details-button"
            );

            if (!button) {
                return;
            }

            showEventDetails(
                button.dataset.eventId
            );
        }
    );

    /* Подача заявки */

    $("applyButton")?.addEventListener(
        "click",
        openApplicationForm
    );

    /* Возврат к каталогу */

    $("backToEvents")?.addEventListener(
        "click",
        () => {
            openPage("Мероприятия");
        }
    );

    /* Возврат к мероприятию */

    $("backToDetails")?.addEventListener(
        "click",
        () => {
            openPage("Подробности мероприятия");
        }
    );

    /* Отмена заявки */

    $("cancelApplication")?.addEventListener(
        "click",
        () => {
            openPage("Подробности мероприятия");
        }
    );

    /* Первоначальная загрузка */

    loadEvents();
}
