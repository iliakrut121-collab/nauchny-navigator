
import { supabase } from "../../supabase-config.js";
import { currentProfile } from "../core/state.js";

/* =========================================
   1. СОСТОЯНИЕ МОДУЛЯ
========================================= */

let users = [];
let teacherRequests = [];

let initialized = false;
let loading = false;

const $ = id => document.getElementById(id);

/* =========================================
   2. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function isAdmin() {
    return currentProfile?.role === "admin";
}

function showMessage(message, type = "info") {
    const element = $("adminMessage");

    if (!element) return;

    element.textContent = message;
    element.className = `admin-message ${type}`;
    element.classList.remove("hidden");
}

function clearMessage() {
    const element = $("adminMessage");

    if (!element) return;

    element.textContent = "";
    element.className = "admin-message hidden";
}

function roleName(role) {
    return ({
        student: "Студент",
        teacher: "Преподаватель",
        admin: "Администратор"
    })[role] || role || "Не указана";
}

function requestStatusName(status) {
    return ({
        pending: "На рассмотрении",
        approved: "Одобрена",
        rejected: "Отклонена"
    })[status] || status || "Неизвестно";
}

function formatDate(value) {
    if (!value) return "Не указана";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Не указана";
    }

    return date.toLocaleDateString("ru-RU", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

/* =========================================
   3. ДОСТУП К ПАНЕЛИ
========================================= */

export function refreshAdminAccess() {
    const adminLink = $("adminNavLink");

    if (adminLink) {
        adminLink.classList.toggle("hidden", !isAdmin());
    }

    if (!isAdmin()) {
        users = [];
        teacherRequests = [];

        $("adminPage")?.classList.add("hidden");
    }
}

/* =========================================
   4. СТАТИСТИКА
========================================= */

function renderStatistics() {
    const total = users.length;

    const students = users.filter(
        user => user.role === "student"
    ).length;

    const teachers = users.filter(
        user => user.role === "teacher"
    ).length;

    const admins = users.filter(
        user => user.role === "admin"
    ).length;

    if ($("adminTotalUsers")) {
        $("adminTotalUsers").textContent = total;
    }

    if ($("adminStudents")) {
        $("adminStudents").textContent = students;
    }

    if ($("adminTeachers")) {
        $("adminTeachers").textContent = teachers;
    }

    if ($("adminAdmins")) {
        $("adminAdmins").textContent = admins;
    }
}

/* =========================================
   5. ЗАГРУЗКА ПОЛЬЗОВАТЕЛЕЙ
========================================= */

async function loadUsers() {
    const { data, error } = await supabase
        .from("profiles")
        .select(`
            id,
            full_name,
            email,
            role,
            group_name,
            specialty,
            department,
            position,
            created_at
        `)
        .order("created_at", {
            ascending: false
        });

    if (error) throw error;

    users = data || [];

    renderStatistics();
    renderUsers();
}

/* =========================================
   6. ЗАГРУЗКА ЗАЯВОК ПРЕПОДАВАТЕЛЕЙ
========================================= */

async function loadTeacherRequests() {
    const { data, error } = await supabase
        .from("teacher_requests")
        .select(`
            id,
            user_id,
            full_name,
            department,
            position,
            message,
            status,
            admin_comment,
            created_at,
            reviewed_at
        `)
        .order("created_at", {
            ascending: false
        });

    if (error) throw error;

    teacherRequests = data || [];

    renderTeacherRequests();
}

/* =========================================
   7. ОТОБРАЖЕНИЕ ПОЛЬЗОВАТЕЛЕЙ
========================================= */

function renderUsers() {
    const container = $("adminUsersList");

    if (!container) return;

    const search = (
        $("adminUserSearch")?.value || ""
    ).trim().toLowerCase();

    const roleFilter =
        $("adminRoleFilter")?.value || "all";

    const filteredUsers = users.filter(user => {
        const searchable = [
            user.full_name,
            user.email,
            user.group_name,
            user.specialty,
            user.department,
            user.position
        ].join(" ").toLowerCase();

        const matchesSearch =
            searchable.includes(search);

        const matchesRole =
            roleFilter === "all" ||
            user.role === roleFilter;

        return matchesSearch && matchesRole;
    });

    if (filteredUsers.length === 0) {
        container.innerHTML = `
            <div class="admin-empty">
                Пользователи не найдены.
            </div>
        `;
        return;
    }

    container.innerHTML = filteredUsers.map(user => {
        const ownAccount =
            user.id === currentProfile?.id;

        return `
            <article class="admin-user-card">

                <div class="admin-user-heading">
                    <div>
                        <h3>
                            ${escapeHTML(user.full_name || "Без ФИО")}
                        </h3>

                        <p>
                            ${escapeHTML(user.email || "Email не указан")}
                        </p>
                    </div>

                    <span class="admin-role-badge">
                        ${escapeHTML(roleName(user.role))}
                    </span>
                </div>

                <form
                    class="admin-user-form"
                    data-admin-user-form
                    data-user-id="${escapeHTML(user.id)}"
                >

                    <div class="admin-form-grid">

                        <label>
                            ФИО

                            <input
                                name="full_name"
                                type="text"
                                maxlength="150"
                                required
                                value="${escapeHTML(user.full_name)}"
                            >
                        </label>

                        <label>
                            Учебная группа

                            <input
                                name="group_name"
                                type="text"
                                maxlength="100"
                                value="${escapeHTML(user.group_name)}"
                            >
                        </label>

                        <label>
                            Специальность

                            <input
                                name="specialty"
                                type="text"
                                maxlength="150"
                                value="${escapeHTML(user.specialty)}"
                            >
                        </label>

                        <label>
                            Подразделение

                            <input
                                name="department"
                                type="text"
                                maxlength="150"
                                value="${escapeHTML(user.department)}"
                            >
                        </label>

                        <label>
                            Должность

                            <input
                                name="position"
                                type="text"
                                maxlength="150"
                                value="${escapeHTML(user.position)}"
                            >
                        </label>

                        <label>
                            Роль

                            <select
                                name="role"
                                ${ownAccount ? "disabled" : ""}
                            >
                                <option
                                    value="student"
                                    ${user.role === "student" ? "selected" : ""}
                                >
                                    Студент
                                </option>

                                <option
                                    value="teacher"
                                    ${user.role === "teacher" ? "selected" : ""}
                                >
                                    Преподаватель
                                </option>

                                <option
                                    value="admin"
                                    ${user.role === "admin" ? "selected" : ""}
                                >
                                    Администратор
                                </option>
                            </select>

                            ${ownAccount
                                ? `<small>Свою роль изменить нельзя.</small>`
                                : ""}
                        </label>

                    </div>

                    <div class="admin-user-footer">

                        <small>
                            Регистрация:
                            ${escapeHTML(formatDate(user.created_at))}
                        </small>

                        <button
                            type="submit"
                            class="primary-button"
                        >
                            Сохранить изменения
                        </button>

                    </div>

                </form>

            </article>
        `;
    }).join("");
}

/* =========================================
   8. СОХРАНЕНИЕ ПОЛЬЗОВАТЕЛЯ
========================================= */

async function handleUserSave(event) {
    const form = event.target.closest(
        "[data-admin-user-form]"
    );

    if (!form) return;

    event.preventDefault();

    if (!isAdmin()) {
        showMessage("Недостаточно прав.", "error");
        return;
    }

    const userId = form.dataset.userId;
    const formData = new FormData(form);

    const targetUser = users.find(
        user => user.id === userId
    );

    if (!targetUser) {
        showMessage("Пользователь не найден.", "error");
        return;
    }

    const roleSelect = form.elements.role;

    const role = targetUser.id === currentProfile.id
        ? targetUser.role
        : roleSelect.value;

    const fullName = String(
        formData.get("full_name") || ""
    ).trim();

    if (fullName.length < 5) {
        showMessage("Укажите корректное ФИО.", "error");
        return;
    }

    const button = form.querySelector(
        'button[type="submit"]'
    );

    if (button) {
        button.disabled = true;
        button.textContent = "Сохранение...";
    }

    try {
        const { error } = await supabase.rpc(
            "admin_update_profile",
            {
                p_user_id: userId,
                p_full_name: fullName,
                p_group_name: String(
                    formData.get("group_name") || ""
                ),
                p_specialty: String(
                    formData.get("specialty") || ""
                ),
                p_department: String(
                    formData.get("department") || ""
                ),
                p_position: String(
                    formData.get("position") || ""
                ),
                p_role: role
            }
        );

        if (error) throw error;

        showMessage(
            "Данные пользователя успешно обновлены.",
            "success"
        );

        await loadUsers();

    } catch (error) {
        console.error(
            "Ошибка обновления пользователя:",
            error
        );

        showMessage(
            error.message || "Не удалось обновить пользователя.",
            "error"
        );

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Сохранить изменения";
        }
    }
}

/* =========================================
   9. ОТОБРАЖЕНИЕ ЗАЯВОК
========================================= */

function renderTeacherRequests() {
    const container = $("adminRequestsList");

    if (!container) return;

    if (teacherRequests.length === 0) {
        container.innerHTML = `
            <div class="admin-empty">
                Заявок на получение прав преподавателя пока нет.
            </div>
        `;
        return;
    }

    container.innerHTML = teacherRequests.map(request => {
        const pending = request.status === "pending";

        return `
            <article class="admin-request-card">

                <div class="admin-request-heading">

                    <div>
                        <h3>
                            ${escapeHTML(request.full_name || "Без ФИО")}
                        </h3>

                        <p>
                            Подана:
                            ${escapeHTML(formatDate(request.created_at))}
                        </p>
                    </div>

                    <span class="admin-request-status ${escapeHTML(request.status)}">
                        ${escapeHTML(requestStatusName(request.status))}
                    </span>

                </div>

                <div class="admin-request-details">

                    <p>
                        <strong>Подразделение:</strong>
                        ${escapeHTML(request.department || "Не указано")}
                    </p>

                    <p>
                        <strong>Должность:</strong>
                        ${escapeHTML(request.position || "Не указана")}
                    </p>

                    <p>
                        <strong>Обоснование:</strong>
                        ${escapeHTML(request.message || "Не указано")}
                    </p>

                    ${request.admin_comment
                        ? `
                            <p>
                                <strong>Комментарий администратора:</strong>
                                ${escapeHTML(request.admin_comment)}
                            </p>
                        `
                        : ""}

                </div>

                ${pending ? `
                    <form
                        class="admin-review-form"
                        data-admin-review-form
                        data-request-id="${escapeHTML(request.id)}"
                    >

                        <label>
                            Комментарий администратора

                            <textarea
                                name="comment"
                                rows="2"
                                maxlength="1000"
                                placeholder="Необязательный комментарий"
                            ></textarea>
                        </label>

                        <div class="admin-review-actions">

                            <button
                                type="button"
                                class="admin-reject-button"
                                data-admin-decision="rejected"
                            >
                                Отклонить
                            </button>

                            <button
                                type="button"
                                class="admin-approve-button"
                                data-admin-decision="approved"
                            >
                                Одобрить
                            </button>

                        </div>

                    </form>
                ` : `
                    <p class="admin-reviewed-date">
                        Рассмотрена:
                        ${escapeHTML(formatDate(request.reviewed_at))}
                    </p>
                `}

            </article>
        `;
    }).join("");
}

/* =========================================
   10. РАССМОТРЕНИЕ ЗАЯВКИ
========================================= */

async function handleRequestDecision(button) {
    if (!isAdmin()) {
        showMessage("Недостаточно прав.", "error");
        return;
    }

    const form = button.closest(
        "[data-admin-review-form]"
    );

    if (!form) return;

    const requestId = form.dataset.requestId;
    const decision = button.dataset.adminDecision;

    if (!["approved", "rejected"].includes(decision)) {
        return;
    }

    const comment = String(
        new FormData(form).get("comment") || ""
    ).trim();

    const actionName = decision === "approved"
        ? "одобрить"
        : "отклонить";

    if (!confirm(
        `Вы действительно хотите ${actionName} эту заявку?`
    )) {
        return;
    }

    const buttons = form.querySelectorAll("button");

    buttons.forEach(item => {
        item.disabled = true;
    });

    try {
        const { error } = await supabase.rpc(
            "review_teacher_request",
            {
                p_request_id: requestId,
                p_decision: decision,
                p_comment: comment || null
            }
        );

        if (error) throw error;

        showMessage(
            decision === "approved"
                ? "Заявка одобрена. Пользователю назначена роль преподавателя."
                : "Заявка отклонена.",
            "success"
        );

        await Promise.all([
            loadUsers(),
            loadTeacherRequests()
        ]);

    } catch (error) {
        console.error(
            "Ошибка рассмотрения заявки:",
            error
        );

        showMessage(
            error.message || "Не удалось обработать заявку.",
            "error"
        );

    } finally {
        buttons.forEach(item => {
            item.disabled = false;
        });
    }
}

/* =========================================
   11. ЗАГРУЗКА ВСЕХ ДАННЫХ
========================================= */

export async function loadAdminData() {
    if (!isAdmin()) {
        showMessage("Доступ запрещён.", "error");
        return;
    }

    if (loading) return;

    loading = true;

    clearMessage();

    const usersContainer = $("adminUsersList");
    const requestsContainer = $("adminRequestsList");

    if (usersContainer) {
        usersContainer.innerHTML = `
            <div class="admin-empty">
                Загрузка пользователей...
            </div>
        `;
    }

    if (requestsContainer) {
        requestsContainer.innerHTML = `
            <div class="admin-empty">
                Загрузка заявок...
            </div>
        `;
    }

    try {
        await Promise.all([
            loadUsers(),
            loadTeacherRequests()
        ]);

    } catch (error) {
        console.error(
            "Ошибка загрузки административных данных:",
            error
        );

        showMessage(
            error.message || "Не удалось загрузить данные.",
            "error"
        );

    } finally {
        loading = false;
    }
}

/* =========================================
   12. ИНИЦИАЛИЗАЦИЯ МОДУЛЯ
========================================= */

export function initializeAdmin() {
    if (initialized) return;

    initialized = true;

    refreshAdminAccess();

    // Изменение состояния авторизации
    document.addEventListener(
        "auth:profile-changed",
        refreshAdminAccess
    );

    // Поиск пользователей
    $("adminUserSearch")?.addEventListener(
        "input",
        renderUsers
    );

    // Фильтр ролей
    $("adminRoleFilter")?.addEventListener(
        "change",
        renderUsers
    );

    // Обновление данных
    $("adminRefreshButton")?.addEventListener(
        "click",
        loadAdminData
    );

    // Сохранение пользователя
    $("adminUsersList")?.addEventListener(
        "submit",
        handleUserSave
    );

    // Одобрение и отклонение заявок
    $("adminRequestsList")?.addEventListener(
        "click",
        event => {
            const button = event.target.closest(
                "[data-admin-decision]"
            );

            if (button) {
                handleRequestDecision(button);
            }
        }
    );

    // Открытие административной панели
    document.addEventListener(
        "admin:open",
        loadAdminData
    );
}
