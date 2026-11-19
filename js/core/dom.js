
/* =========================================
   РАБОТА С HTML-ЭЛЕМЕНТАМИ
========================================= */

export const $ = (id) => document.getElementById(id);

/* =========================================
   СООБЩЕНИЯ АВТОРИЗАЦИИ
========================================= */

export function showAuthMessage(message, type = "info") {
    const element = $("authMessage");

    if (!element) return;

    element.textContent = message;
    element.className = `auth-message ${type}`;
    element.classList.remove("hidden");
}

export function clearAuthMessage() {
    const element = $("authMessage");

    if (!element) return;

    element.textContent = "";
    element.className = "auth-message hidden";
}

/* =========================================
   БЛОКИРОВКА ФОРМЫ
========================================= */

export function setFormBusy(
    form,
    busy,
    buttonText = "Обработка..."
) {
    if (!form) return;

    const button = form.querySelector(
        'button[type="submit"]'
    );

    if (!button) return;

    if (busy) {
        if (!button.dataset.originalText) {
            button.dataset.originalText = button.textContent;
        }

        button.textContent = buttonText;
        button.disabled = true;
    } else {
        button.textContent =
            button.dataset.originalText || button.textContent;

        button.disabled = false;
    }
}

/* =========================================
   ПЕРЕВОД ОШИБОК SUPABASE
========================================= */

export function getErrorMessage(error) {
    if (!error) {
        return "Произошла неизвестная ошибка.";
    }

    const message = error.message || "";

    if (message.includes("Invalid login credentials")) {
        return "Неверная электронная почта или пароль.";
    }

    if (message.includes("Email not confirmed")) {
        return "Необходимо подтвердить электронную почту. Проверьте свою почту.";
    }

    if (message.includes("User already registered")) {
        return "Пользователь с такой электронной почтой уже зарегистрирован.";
    }

    if (message.includes("Password should be at least")) {
        return "Пароль слишком короткий.";
    }

    if (message.includes("rate limit")) {
        return "Слишком много попыток. Попробуйте немного позже.";
    }

    return message || "Не удалось выполнить операцию.";
}
