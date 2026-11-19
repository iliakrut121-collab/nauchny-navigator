
import { supabase } from "../../supabase-config.js";
import { $ } from "../core/dom.js";

import {
    currentUser,
    currentProfile,
    setCurrentUser,
    setCurrentProfile
} from "../core/state.js";

/* =========================================
   1. СОСТОЯНИЕ ПРОФИЛЯ
========================================= */

let profileRequestVersion = 0;
let profileInitialized = false;


/* =========================================
   2. ЗАГРУЗКА ПРОФИЛЯ ИЗ SUPABASE
========================================= */

export async function loadUserProfile(user) {

    if (!user?.id) {

        profileRequestVersion++;

        setCurrentUser(null);
        setCurrentProfile(null);

        clearStudentFields();
        renderProfile();
        updateSidebar();

        return;
    }

    const previousUserId = currentUser?.id;

    if (previousUserId && previousUserId !== user.id) {
        clearStudentFields();
    }

    // Сохраняем авторизованного пользователя
    setCurrentUser(user);

    // Сбрасываем старый профиль перед загрузкой нового
    setCurrentProfile(null);

    const requestVersion = ++profileRequestVersion;

    try {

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
                position
            `)
            .eq("id", user.id)
            .maybeSingle();

        // Проверяем актуальность запроса
        if (requestVersion !== profileRequestVersion) {
            return;
        }

        if (currentUser?.id !== user.id) {
            return;
        }

        if (error) {
            throw error;
        }

        if (!data) {

            console.warn(
                "Профиль пользователя не найден в таблице profiles."
            );

            setCurrentProfile(null);

        } else {

            // Гарантируем наличие ID профиля
            const profile = {
                ...data,
                id: data.id || user.id
            };

            setCurrentProfile(profile);

            console.log(
                "Профиль успешно загружен:",
                profile
            );

        }

        updateSidebar();
        fillStudentFields();
        renderProfile();

        // Сообщаем другим модулям об обновлении профиля
        document.dispatchEvent(
            new Event("auth:profile-changed")
        );

    } catch (error) {

        console.error(
            "Ошибка загрузки профиля:",
            error
        );

        if (requestVersion === profileRequestVersion) {

            setCurrentProfile(null);

            updateSidebar();
            fillStudentFields();
            renderProfile();

            showProfileMessage(
                "Не удалось загрузить профиль. Попробуйте обновить страницу.",
                "error"
            );

        }

    }

}


/* =========================================
   3. ОБНОВЛЕНИЕ БОКОВОГО МЕНЮ
========================================= */

function updateSidebar() {

    const metadata = currentUser?.user_metadata || {};

    const fullName =
        currentProfile?.full_name ||
        metadata.full_name ||
        currentUser?.email ||
        "Пользователь";

    const role = currentProfile?.role || "student";

    const roleNames = {
        student: "Студент",
        teacher: "Преподаватель",
        admin: "Администратор"
    };

    const nameElement = $("sidebarUserName");
    const roleElement = $("sidebarUserRole");
    const avatarElement = $("sidebarAvatar");

    if (nameElement) {
        nameElement.textContent = fullName;
    }

    if (roleElement) {
        roleElement.textContent =
            roleNames[role] || "Неизвестная роль";
    }

    if (avatarElement) {

        avatarElement.textContent =
            fullName.trim().charAt(0).toUpperCase() || "П";

    }

}


/* =========================================
   4. ЗАПОЛНЕНИЕ ПОЛЕЙ ЗАЯВКИ
========================================= */

export function fillStudentFields() {

    if (!currentUser) return;

    const metadata = currentUser.user_metadata || {};

    const values = {

        studentName:
            currentProfile?.full_name ||
            metadata.full_name ||
            "",

        studentGroup:
            currentProfile?.group_name ||
            metadata.group_name ||
            "",

        studentSpecialty:
            currentProfile?.specialty ||
            metadata.specialty ||
            "",

        studentEmail:
            currentUser.email || ""

    };

    Object.entries(values).forEach(([id, value]) => {

        const field = $(id);

        if (field) {
            field.value = value;
        }

    });

}


/* =========================================
   5. ИНИЦИАЛИЗАЦИЯ ПРОФИЛЯ
========================================= */

export function initializeProfile() {

    if (profileInitialized) return;

    profileInitialized = true;

    const form = $("profileForm");

    if (!form) {

        console.warn(
            "Форма profileForm не найдена в index.html."
        );

        return;
    }

    form.addEventListener(
        "submit",
        saveUserProfile
    );

}


/* =========================================
   6. ОТОБРАЖЕНИЕ ПРОФИЛЯ
========================================= */

export function renderProfile() {

    const metadata = currentUser?.user_metadata || {};
    const profile = currentProfile || {};

    const values = {

        profileFullName:
            profile.full_name ||
            metadata.full_name ||
            "",

        profileEmail:
            currentUser?.email || "",

        profileGroup:
            profile.group_name ||
            metadata.group_name ||
            "",

        profileSpecialty:
            profile.specialty ||
            metadata.specialty ||
            "",

        profileRole:
            getRoleName(profile.role),

        profileDepartment:
            profile.department || "",

        profilePosition:
            profile.position || ""

    };

    Object.entries(values).forEach(([id, value]) => {

        const field = $(id);

        if (field) {
            field.value = value;
        }

    });


    // Аватар профиля

    const avatar = $("profileAvatar");

    if (avatar) {

        const name =
            values.profileFullName || "Пользователь";

        avatar.textContent =
            name.trim().charAt(0).toUpperCase() || "П";

    }


    // Информация о загрузке

    const status = $("profileLoadStatus");

    if (status) {

        if (!currentUser) {

            status.textContent =
                "Войдите в аккаунт, чтобы просмотреть профиль.";

        } else if (!currentProfile) {

            status.textContent =
                "Запись профиля не найдена. Обратитесь к администратору.";

        } else {

            status.textContent =
                "Данные профиля загружены.";

        }

    }


    // Кнопка сохранения

    const saveButton = $("profileSaveButton");

    if (saveButton) {

        saveButton.disabled =
            !currentUser ||
            !currentProfile;

    }

}


/* =========================================
   7. СОХРАНЕНИЕ ПРОФИЛЯ
========================================= */

async function saveUserProfile(event) {

    event.preventDefault();

    if (!currentUser?.id) {

        showProfileMessage(
            "Для сохранения необходимо войти в аккаунт.",
            "error"
        );

        return;
    }

    if (!currentProfile) {

        showProfileMessage(
            "Профиль не загружен. Сохранение невозможно.",
            "error"
        );

        return;
    }


    // Получаем значения формы

    const fullName =
        $("profileFullName")?.value.trim() || "";

    const groupName =
        $("profileGroup")?.value.trim() || "";

    const specialty =
        $("profileSpecialty")?.value.trim() || "";


    // Проверяем обязательные поля

    if (!fullName || !groupName || !specialty) {

        showProfileMessage(
            "Заполните ФИО, учебную группу и специальность.",
            "error"
        );

        return;
    }

    if (fullName.length < 5) {

        showProfileMessage(
            "Проверьте правильность введённого ФИО.",
            "error"
        );

        return;
    }


    const saveButton = $("profileSaveButton");

    if (saveButton) {

        saveButton.disabled = true;

        saveButton.textContent =
            "Сохранение...";

    }


    try {

        const userId = currentUser.id;

        const { data, error } = await supabase
            .from("profiles")
            .update({

                full_name: fullName,

                group_name: groupName,

                specialty: specialty

            })
            .eq("id", userId)
            .select(`
                id,
                full_name,
                email,
                role,
                group_name,
                specialty,
                department,
                position
            `)
            .single();


        if (error) {
            throw error;
        }


        if (!data) {

            throw new Error(
                "Сервер не вернул обновлённые данные профиля."
            );

        }


        // Проверяем, что пользователь не сменился

        if (currentUser?.id !== userId) {
            return;
        }


        // Обновляем профиль и сохраняем его ID

        const updatedProfile = {
            ...data,
            id: data.id || userId
        };

        setCurrentProfile(updatedProfile);


        // Обновляем интерфейс

        updateSidebar();

        fillStudentFields();

        renderProfile();


        // Сообщаем остальным модулям об изменении профиля

        document.dispatchEvent(
            new Event("auth:profile-changed")
        );


        showProfileMessage(
            "Изменения успешно сохранены.",
            "success"
        );


        console.log(
            "Профиль обновлён:",
            updatedProfile
        );


    } catch (error) {

        console.error(
            "Ошибка сохранения профиля:",
            error
        );

        showProfileMessage(
            error.message ||
            "Не удалось сохранить изменения. Попробуйте ещё раз.",
            "error"
        );

    } finally {

        if (saveButton) {

            saveButton.textContent =
                "Сохранить изменения";

            saveButton.disabled =
                !currentUser ||
                !currentProfile;

        }

    }

}


/* =========================================
   8. НАЗВАНИЕ РОЛИ
========================================= */

function getRoleName(role) {

    const roles = {

        student: "Студент",

        teacher: "Преподаватель",

        admin: "Администратор"

    };

    return roles[role] || "Не определена";

}


/* =========================================
   9. СООБЩЕНИЯ ПРОФИЛЯ
========================================= */

function showProfileMessage(message, type) {

    const element = $("profileMessage");

    if (!element) return;

    element.textContent = message;

    element.className =
        `profile-message ${type}`;

}


/* =========================================
   10. ОЧИСТКА ДАННЫХ ЗАЯВКИ
========================================= */

function clearStudentFields() {

    const fieldIds = [

        "studentName",

        "studentGroup",

        "studentSpecialty",

        "studentEmail"

    ];

    fieldIds.forEach(id => {

        const field = $(id);

        if (field) {
            field.value = "";
        }

    });

}


/* =========================================
   11. СБРОС ПРОФИЛЯ
========================================= */

export function resetUserProfile() {

    profileRequestVersion++;

    setCurrentUser(null);

    setCurrentProfile(null);

    clearStudentFields();

    renderProfile();

    updateSidebar();


    const message = $("profileMessage");

    if (message) {

        message.textContent = "";

        message.className =
            "profile-message hidden";

    }

}
