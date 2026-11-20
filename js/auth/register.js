
import { supabase } from "../../supabase-config.js";

import {
    $,
    showAuthMessage,
    clearAuthMessage,
    setFormBusy,
    getErrorMessage
} from "../core/dom.js";


/* =========================================
   РЕГИСТРАЦИЯ СТУДЕНТА
========================================= */

const REDIRECT_URL =
    "https://iliakrut121-collab.github.io/nauchny-navigator/";


/* =========================================
   ОБРАБОТКА ФОРМЫ РЕГИСТРАЦИИ
========================================= */

async function handleRegister(event) {

    event.preventDefault();

    const form = event.currentTarget;

    clearAuthMessage();

    const fullName =
        $("registerFullName")?.value.trim();

    const email =
        $("registerEmail")?.value.trim().toLowerCase();

    const groupName =
        $("registerGroup")?.value.trim();

    const specialty =
        $("registerSpecialty")?.value.trim();

    const password =
        $("registerPassword")?.value;

    const passwordConfirm =
        $("registerPasswordConfirm")?.value;


    // Проверка заполнения полей
    if (
        !fullName ||
        !email ||
        !groupName ||
        !specialty ||
        !password ||
        !passwordConfirm
    ) {
        showAuthMessage(
            "Заполните все поля регистрации.",
            "error"
        );
        return;
    }


    // Проверка пароля
    if (password.length < 6) {
        showAuthMessage(
            "Пароль должен содержать не менее 6 символов.",
            "error"
        );
        return;
    }


    // Проверка совпадения паролей
    if (password !== passwordConfirm) {
        showAuthMessage(
            "Введённые пароли не совпадают.",
            "error"
        );

        $("registerPasswordConfirm")?.focus();

        return;
    }


    setFormBusy(
        form,
        true,
        "Создаём аккаунт..."
    );


    try {

        console.log(
            "[REGISTER] Начало регистрации."
        );


        // Создание аккаунта в Supabase
        const { data, error } =
            await supabase.auth.signUp({

                email,
                password,

                options: {

                    emailRedirectTo: REDIRECT_URL,

                    data: {
                        full_name: fullName,
                        group_name: groupName,
                        specialty: specialty
                    }

                }

            });


        if (error) {
            throw error;
        }


        if (!data?.user) {
            throw new Error(
                "Supabase не вернул данные созданного пользователя."
            );
        }


        console.log(
            "[REGISTER] Аккаунт создан:",
            data.user.id
        );


        console.log(
            "[REGISTER] Сессия создана:",
            Boolean(data.session)
        );


        form.reset();


        if (data.session) {

            showAuthMessage(
                "Аккаунт создан. Выполняется вход в систему...",
                "success"
            );

        } else {

            showAuthMessage(
                "Регистрация прошла успешно! Проверьте электронную почту и перейдите по ссылке подтверждения.",
                "success"
            );

        }

    } catch (error) {

        console.error(
            "[REGISTER] Ошибка регистрации:",
            error
        );

        showAuthMessage(
            getErrorMessage(error),
            "error"
        );

    } finally {

        setFormBusy(
            form,
            false
        );

    }

}


/* =========================================
   ПОДКЛЮЧЕНИЕ ФОРМЫ
========================================= */

export function initializeRegisterForm() {

    const form = $("registerForm");


    if (!form) {

        console.error(
            "[REGISTER] Форма #registerForm не найдена."
        );

        return;

    }


    // Защита от повторного подключения
    if (
        form.dataset.registerInitialized === "true"
    ) {
        return;
    }


    form.dataset.registerInitialized = "true";


    form.addEventListener(
        "submit",
        handleRegister
    );


    console.log(
        "[REGISTER] Форма регистрации подключена."
    );

}
