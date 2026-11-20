
import { supabase } from "../../supabase-config.js";

import {
    $,
    showAuthMessage,
    clearAuthMessage,
    setFormBusy,
    getErrorMessage
} from "../core/dom.js";

import {
    setCurrentUser,
    setCurrentProfile
} from "../core/state.js";

import {
    loadUserProfile,
    resetUserProfile
} from "./profile.js";

import { showAuthPanel } from "../ui/ui.js";
import { openPage } from "../core/router.js";

import {
    renderApplications,
    refreshApplicationsAccess
} from "../applications/applications.js";

import { updateDashboardStatistics } from "../dashboard/dashboard.js";


/* =========================================
   1. СОСТОЯНИЕ АВТОРИЗАЦИИ
========================================= */

let authInitialized = false;
let recoveryMode = false;
let lastHandledUserId = null;
let authEventVersion = 0;
let profileLoading = false;


/* =========================================
   2. УВЕДОМЛЕНИЕ О СОСТОЯНИИ ПРОФИЛЯ
========================================= */

function notifyProfileChanged() {

    document.dispatchEvent(
        new Event("auth:profile-changed")
    );

}


/* =========================================
   3. ПОКАЗ ПРИЛОЖЕНИЯ
========================================= */

function showApp() {

    $("authScreen")?.classList.add("hidden");
    $("appShell")?.classList.remove("hidden");

    // Обновляем название раздела по роли пользователя.
    refreshApplicationsAccess();

    // Обновляем статистику главной панели.
    updateDashboardStatistics();

    // Загружаем заявки из Supabase.
    renderApplications();

    // Обновляем доступ к административным разделам.
    notifyProfileChanged();

    if (!recoveryMode) {

        openPage("Главная");

    }

}


/* =========================================
   4. ПОКАЗ АВТОРИЗАЦИИ
========================================= */

function hideApp() {

    $("appShell")?.classList.add("hidden");
    $("authScreen")?.classList.remove("hidden");

    // Возвращаем стандартное название раздела.
    refreshApplicationsAccess();

    // Обновляем доступ после выхода пользователя.
    notifyProfileChanged();

    showAuthPanel("loginPanel");

}


/* =========================================
   5. СОЗДАНИЕ ФОРМЫ НОВОГО ПАРОЛЯ
========================================= */

function createRecoveryPanel() {

    if ($("recoveryPanel")) return;

    const authCard = document.querySelector(".auth-card");

    if (!authCard) {

        console.error(
            "Не найден контейнер .auth-card"
        );

        return;
    }

    const panel = document.createElement("div");

    panel.className = "auth-panel hidden";
    panel.id = "recoveryPanel";

    panel.innerHTML = `
        <h2>Новый пароль</h2>

        <p class="auth-description">
            Придумайте новый пароль для своей учётной записи.
        </p>

        <form id="recoveryForm">

            <label for="newPassword">
                Новый пароль
            </label>

            <input
                type="password"
                id="newPassword"
                minlength="6"
                autocomplete="new-password"
                required
                placeholder="Минимум 6 символов"
            >

            <label for="newPasswordConfirm">
                Повторите пароль
            </label>

            <input
                type="password"
                id="newPasswordConfirm"
                minlength="6"
                autocomplete="new-password"
                required
                placeholder="Повторите новый пароль"
            >

            <button type="submit" class="auth-button">
                Сохранить пароль
            </button>

        </form>
    `;

    const message = $("authMessage");

    if (message) {

        authCard.insertBefore(panel, message);

    } else {

        authCard.appendChild(panel);

    }

    $("recoveryForm")?.addEventListener(
        "submit",
        updatePassword
    );

}


/* =========================================
   6. ВХОД В АККАУНТ
========================================= */

async function handleLogin(event) {

    event.preventDefault();

    const form = event.currentTarget;

    const email = $("loginEmail").value.trim();
    const password = $("loginPassword").value;

    clearAuthMessage();

    setFormBusy(
        form,
        true,
        "Выполняется вход..."
    );

    try {

        const { error } = await supabase.auth.signInWithPassword({

            email,
            password

        });

        if (error) throw error;

        showAuthMessage(
            "Вход выполнен успешно.",
            "success"
        );

    } catch (error) {

        showAuthMessage(
            getErrorMessage(error),
            "error"
        );

    } finally {

        setFormBusy(form, false);

    }

}


/* =========================================
   7. РЕГИСТРАЦИЯ СТУДЕНТА
========================================= */


async function handlePasswordReset(event) {
    event.preventDefault();

    console.log("[PASSWORD RESET] Обработчик запущен");

    clearAuthMessage();

    const emailInput = $("resetEmail");
    const email = emailInput?.value.trim();

    if (!email) {
        showAuthMessage("Введите адрес электронной почты.", "error");
        return;
    }

    const redirectTo =
        "https://iliakrut121-collab.github.io/nauchny-navigator/";

    try {
        setFormBusy("resetForm", true);

        const { error } = await supabase.auth.resetPasswordForEmail(
            email,
            { redirectTo }
        );

        if (error) {
            console.error("[PASSWORD RESET]", error);
            showAuthMessage(
                getErrorMessage(error),
                "error"
            );
            return;
        }

        showAuthMessage(
            "Письмо для восстановления пароля отправлено. Проверьте почту.",
            "success"
        );

    } catch (error) {
        console.error("[PASSWORD RESET]", error);

        showAuthMessage(
            "Не удалось отправить письмо. Попробуйте позже.",
            "error"
        );

    } finally {
        setFormBusy("resetForm", false);
    }
}

/* =========================================
   8. ВОССТАНОВЛЕНИЕ ПАРОЛЯ
========================================= */

async function handlePasswordReset(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const emailInput = $("resetEmail");

    console.log("[PASSWORD RESET] Обработчик запущен");

    if (!emailInput) {
        console.error("[PASSWORD RESET] Не найдено поле #resetEmail");

        showAuthMessage(
            "Ошибка формы: не найдено поле электронной почты.",
            "error"
        );

        return;
    }

    const email = emailInput.value.trim();

    if (!email) {
        showAuthMessage(
            "Введите адрес электронной почты.",
            "error"
        );

        emailInput.focus();
        return;
    }

    const redirectTo =
        `${window.location.origin}${window.location.pathname}`;

    console.log("[PASSWORD RESET] Параметры запроса:", {
        emailProvided: Boolean(email),
        redirectTo
    });

    setFormBusy(form, true, "Отправляем...");
    clearAuthMessage();

    try {
        console.log("[PASSWORD RESET] Отправляем запрос Supabase...");

        const { data, error } =
            await supabase.auth.resetPasswordForEmail(
                email,
                { redirectTo }
            );

        if (error) {
            console.error("[PASSWORD RESET] Ошибка Supabase:", {
                message: error.message,
                status: error.status,
                code: error.code,
                name: error.name
            });

            throw error;
        }

        console.log("[PASSWORD RESET] Ответ Supabase:", data);

        showAuthMessage(
            "Запрос принят. Если аккаунт с этой почтой существует, проверьте входящие письма и папку «Спам».",
            "success"
        );

    } catch (error) {
        console.error("[PASSWORD RESET] Ошибка выполнения:", {
            message: error?.message,
            status: error?.status,
            code: error?.code,
            name: error?.name
        });

        showAuthMessage(
            error?.message || getErrorMessage(error) || "Не удалось отправить запрос.",
            "error"
        );

    } finally {
        setFormBusy(form, false);
    }
}
/* =========================================
   9. СОХРАНЕНИЕ НОВОГО ПАРОЛЯ
========================================= */

async function updatePassword(event) {

    event.preventDefault();

    const form = event.currentTarget;

    const password = $("newPassword").value;
    const confirmPassword = $("newPasswordConfirm").value;

    if (password.length < 6) {

        showAuthMessage(
            "Пароль должен содержать не менее 6 символов.",
            "error"
        );

        return;
    }

    if (password !== confirmPassword) {

        showAuthMessage(
            "Пароли не совпадают.",
            "error"
        );

        return;
    }

    setFormBusy(
        form,
        true,
        "Сохраняем..."
    );

    try {

        const { error } = await supabase.auth.updateUser({

            password

        });

        if (error) throw error;

        recoveryMode = false;

        const { data, error: sessionError } =
            await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (data.session?.user) {

            await loadUserProfile(data.session.user);

            lastHandledUserId = data.session.user.id;

            showApp();

            showAuthMessage(
                "Пароль успешно изменён.",
                "success"
            );

        } else {

            resetUserProfile();

            lastHandledUserId = null;

            hideApp();

            showAuthMessage(
                "Пароль изменён. Теперь войдите в систему.",
                "success"
            );

        }

        form.reset();

    } catch (error) {

        console.error(
            "Ошибка смены пароля:",
            error
        );

        showAuthMessage(
            getErrorMessage(error),
            "error"
        );

    } finally {

        setFormBusy(form, false);

    }

}


/* =========================================
   10. ВЫХОД ИЗ АККАУНТА
========================================= */

async function handleLogout() {

    const confirmed = confirm(
        "Вы действительно хотите выйти из аккаунта?"
    );

    if (!confirmed) return;

    try {

        const { error } = await supabase.auth.signOut();

        if (error) throw error;

        lastHandledUserId = null;
        recoveryMode = false;

        resetUserProfile();

        hideApp();

    } catch (error) {

        alert(
            "Не удалось выйти: " + getErrorMessage(error)
        );

    }

}


/* =========================================
   11. ОБРАБОТКА СОСТОЯНИЯ АВТОРИЗАЦИИ
========================================= */

async function handleAuthState(eventName, session, version) {

    if (version !== authEventVersion) return;

    if (eventName === "PASSWORD_RECOVERY") {

        recoveryMode = true;

        setCurrentUser(session?.user || null);
        setCurrentProfile(null);

        createRecoveryPanel();

        $("authScreen")?.classList.remove("hidden");
        $("appShell")?.classList.add("hidden");

        showAuthPanel("recoveryPanel");

        notifyProfileChanged();

        showAuthMessage(
            "Введите новый пароль для своей учётной записи.",
            "info"
        );

        return;
    }

    if (recoveryMode) return;

    if (session?.user) {

        const userId = session.user.id;

        if (

            lastHandledUserId === userId &&

            eventName !== "INITIAL_SESSION" &&
            eventName !== "SIGNED_IN" &&
            eventName !== "USER_UPDATED"

        ) {

            return;

        }

        if (profileLoading) return;

        if (

            lastHandledUserId !== userId ||
            eventName === "INITIAL_SESSION"

        ) {

            profileLoading = true;

            try {

                await loadUserProfile(session.user);

                if (version !== authEventVersion) return;

                lastHandledUserId = userId;

                showApp();

            } catch (error) {

                console.error(
                    "Ошибка загрузки профиля:",
                    error
                );

                if (version !== authEventVersion) return;

                setCurrentUser(session.user);
                setCurrentProfile(null);

                lastHandledUserId = userId;

                showApp();

            } finally {

                profileLoading = false;

            }

        }

    } else {

        lastHandledUserId = null;

        resetUserProfile();

        hideApp();

    }

}


/* =========================================
   12. ПОДКЛЮЧЕНИЕ ФОРМ
========================================= */
function initializeAuthForms() {

    $("loginForm")?.addEventListener(
        "submit",
        handleLogin
    );

    $("registerForm")?.addEventListener(
        "submit",
        handleRegister
    );

    const resetForm = $("resetForm");

    if (resetForm) {
        resetForm.addEventListener(
            "submit",
            handlePasswordReset
        );

        console.log("[AUTH] Форма восстановления подключена.");
    } else {
        console.error("[AUTH] Не найдена форма #resetForm");
    }

    $("logoutButton")?.addEventListener(
        "click",
        handleLogout
    );
}
/* =========================================
   13. ПРОВЕРКА СОХРАНЁННОЙ СЕССИИ
========================================= */

async function checkSession() {

    try {

        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        const version = authEventVersion;

        await handleAuthState(
            "INITIAL_SESSION",
            data.session,
            version
        );

    } catch (error) {

        console.error(
            "Ошибка проверки сессии:",
            error
        );

        lastHandledUserId = null;

        resetUserProfile();

        hideApp();

    }

}


/* =========================================
   14. ЗАПУСК АВТОРИЗАЦИИ
========================================= */

export async function initializeAuth() {

    if (authInitialized) return;

    authInitialized = true;

    // Подключаем формы.
    initializeAuthForms();

    // Отслеживаем изменения авторизации Supabase.
    supabase.auth.onAuthStateChange((event, session) => {

        const version = ++authEventVersion;

        queueMicrotask(() => {

            handleAuthState(event, session, version)
                .catch(error => {

                    console.error(
                        "Ошибка обработки авторизации:",
                        error
                    );

                });

        });

    });

    // Проверяем сохранённую сессию.
    await checkSession();

}
