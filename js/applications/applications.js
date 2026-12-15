/* =========================================
   ЗАЯВКИ
   ПРОЕКТ «ЗАЯВКИ НА МЕРОПРИЯТИЯ КОЛЛЕДЖА»
   SUPABASE
========================================= */

import { $ } from "../core/dom.js";

import {
    currentUser,
    currentProfile
} from "../core/state.js";

import { fillStudentFields } from "../auth/profile.js";
import { openPage } from "../core/router.js";

import { supabase } from "../../supabase-config.js";


/* =========================================
   1. НАСТРОЙКИ
========================================= */

const STORAGE_BUCKET = "application-files";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];

const MIME_TYPES = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png"
};

const STATUS_LABELS = {
    pending: "На рассмотрении",
    approved: "Допущена",
    rejected: "Отклонена",
    revision_required: "Требуется доработка"
};

const STATUS_ACTIONS = [
    {
        status: "approved",
        label: "Допустить"
    },
    {
        status: "rejected",
        label: "Отклонить"
    },
    {
        status: "revision_required",
        label: "На доработку"
    }
];


/* =========================================
   2. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
========================================= */

function getFieldValue(id) {
    return $(id)?.value?.trim() || "";
}


function getUserRole() {
    return currentProfile?.role || null;
}


function formatDate(dateValue) {

    if (!dateValue) {
        return "Не указана";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Не указана";
    }

    return date.toLocaleString("ru-RU");
}


function getStatusLabel(status) {
    return STATUS_LABELS[status] || "Неизвестный статус";
}


function getEventTitle(application) {

    const event = application.event;

    if (Array.isArray(event)) {
        return event[0]?.title || "Мероприятие";
    }

    return event?.title || "Мероприятие";
}


function createInfoElement(label, value) {

    const element = document.createElement("p");

    const strong = document.createElement("strong");

    strong.textContent = label + ": ";

    const text = document.createElement("span");

    text.textContent = value || "Не указано";

    element.append(strong, text);

    return element;
}


function createMessage(container, message) {

    const element = document.createElement("div");

    element.className = "empty-message";

    element.textContent = message;

    container.appendChild(element);
}


function sanitizeFileName(fileName) {

    return fileName
        .replace(/[\\/]/g, "_")
        .replace(/[?#%:*|"<>]/g, "_")
        .trim();
}


function isValidEmail(email) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}


function isValidPhone(phone) {

    const digits = phone.replace(/\D/g, "");

    return digits.length >= 6 && digits.length <= 15;
}


/* =========================================
   3. ПРОВЕРКА СОГЛАСИЯ
========================================= */

export function validateWorkFile(file) {

    if (!file) {

        alert(
            "Необходимо прикрепить подписанное согласие на обработку персональных данных."
        );

        return false;
    }

    const extension = file.name
        .split(".")
        .pop()
        .toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {

        alert(
            "Можно прикреплять только PDF, JPG, JPEG и PNG."
        );

        return false;
    }

    if (file.size > MAX_FILE_SIZE) {

        alert(
            "Размер согласия не должен превышать 10 МБ."
        );

        return false;
    }

    if (file.size === 0) {

        alert("Выбранный файл пустой.");

        return false;
    }

    return true;
}


/* =========================================
   4. ФОРМИРОВАНИЕ ДАННЫХ ЗАЯВКИ
========================================= */

function createApplicationData(file) {

    const applicationId = crypto.randomUUID();

    const studentId = currentUser.id;

    const filePath =
        studentId + "/" +
        applicationId + "/" +
        sanitizeFileName(file.name);

    return {

        id: applicationId,

        event_id: getFieldValue("applicationEventId"),

        student_id: studentId,

        student_name: getFieldValue("studentName"),

        student_group: getFieldValue("studentGroup"),

        student_specialty: getFieldValue("studentSpecialty"),

        student_email: getFieldValue("studentEmail"),

        student_education_place: getFieldValue("studentEducationPlace"),

        student_phone: getFieldValue("studentPhone"),

        student_course: getFieldValue("studentCourse"),

        work_title: getFieldValue("workTitle"),

        work_description: getFieldValue("workDescription"),

        supervisor: getFieldValue("supervisor"),

        supervisor_email: getFieldValue("supervisorEmail"),

        supervisor_position: getFieldValue("supervisorPosition"),

        status: "pending",

        teacher_comment: null,

        file_path: filePath,

        file_name: file.name,

        file_size: file.size

    };
}


/* =========================================
   5. ПРОВЕРКА ФОРМЫ
========================================= */

function validateApplication(application) {

    if (!application.event_id) {

        alert("Сначала выберите мероприятие.");

        return false;
    }

    if (!application.student_name) {

        alert("Укажите ФИО участника.");

        $("studentName")?.focus();

        return false;
    }

    if (!application.student_group) {

        alert("Укажите учебную группу.");

        $("studentGroup")?.focus();

        return false;
    }

    if (!application.student_specialty) {

        alert("Укажите специальность.");

        $("studentSpecialty")?.focus();

        return false;
    }

    if (!application.student_course) {

        alert("Укажите курс обучения.");

        $("studentCourse")?.focus();

        return false;
    }

    if (!application.student_education_place) {

        alert("Укажите место обучения.");

        $("studentEducationPlace")?.focus();

        return false;
    }

    if (!application.student_email) {

        alert("Укажите электронную почту участника.");

        $("studentEmail")?.focus();

        return false;
    }

    if (!isValidEmail(application.student_email)) {

        alert("Укажите корректную электронную почту участника.");

        $("studentEmail")?.focus();

        return false;
    }

    if (!application.student_phone) {

        alert("Укажите телефон участника.");

        $("studentPhone")?.focus();

        return false;
    }

    if (!isValidPhone(application.student_phone)) {

        alert("Проверьте правильность номера телефона.");

        $("studentPhone")?.focus();

        return false;
    }

    if (!application.work_title) {

        alert("Укажите название вашей работы.");

        $("workTitle")?.focus();

        return false;
    }

    if (!application.work_description) {

        alert("Добавьте описание вашей работы.");

        $("workDescription")?.focus();

        return false;
    }

    if (!application.supervisor) {

        alert("Укажите ФИО научного руководителя.");

        $("supervisor")?.focus();

        return false;
    }

    if (!application.supervisor_email) {

        alert("Укажите электронную почту научного руководителя.");

        $("supervisorEmail")?.focus();

        return false;
    }

    if (!isValidEmail(application.supervisor_email)) {

        alert("Укажите корректную электронную почту научного руководителя.");

        $("supervisorEmail")?.focus();

        return false;
    }

    if (!application.supervisor_position) {

        alert("Укажите должность научного руководителя.");

        $("supervisorPosition")?.focus();

        return false;
    }

    if (!$("personalDataConsent")?.checked) {

        alert(
            "Необходимо подтвердить согласие на обработку персональных данных."
        );

        return false;
    }

    return true;
}


/* =========================================
   6. ЗАГРУЗКА СОГЛАСИЯ В SUPABASE STORAGE
========================================= */

async function uploadApplicationFile(file, filePath) {

    const extension = file.name
        .split(".")
        .pop()
        .toLowerCase();

    const contentType =
        MIME_TYPES[extension];

    const { data, error } = await supabase
        .storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file, {

            cacheControl: "3600",

            upsert: false,

            contentType

        });

    if (error) {
        throw error;
    }

    return data;
}


/* =========================================
   7. УДАЛЕНИЕ ФАЙЛА ИЗ STORAGE
========================================= */

async function removeApplicationFile(filePath) {

    if (!filePath) {
        return;
    }

    const { error } = await supabase
        .storage
        .from(STORAGE_BUCKET)
        .remove([filePath]);

    if (error) {

        console.warn(
            "Не удалось удалить файл из Storage:",
            error
        );

    }
}


/* =========================================
   8. ПОДАЧА НОВОЙ ЗАЯВКИ
========================================= */

async function handleApplicationSubmit(event) {

    event.preventDefault();

    if (!currentUser?.id) {

        alert(
            "Для подачи заявки необходимо войти в аккаунт."
        );

        return;
    }

    if (getUserRole() !== "student") {

        alert(
            "Подача заявок доступна только студентам."
        );

        return;
    }

    const form = $("applicationForm");

    if (!form) {

        console.error("Форма подачи заявки не найдена.");

        return;
    }

    const submitButton = form.querySelector(
        '[type="submit"]'
    );

    const file = $("workFile")?.files?.[0] || null;

    // Согласие обязательно.

    if (!validateWorkFile(file)) {
        return;
    }

    const application = createApplicationData(file);

    if (!validateApplication(application)) {
        return;
    }

    if (submitButton) {

        submitButton.disabled = true;

        submitButton.textContent = "Отправка...";

    }

    let uploadedFilePath = null;

    try {

        /*
         * Сначала загружаем подписанное согласие.
         */

        await uploadApplicationFile(
            file,
            application.file_path
        );

        uploadedFilePath = application.file_path;


        /*
         * Только после успешной загрузки файла
         * создаём заявку в базе данных.
         */

        const { error: insertError } = await supabase
            .from("applications")
            .insert(application);

        if (insertError) {
            throw insertError;
        }


        /*
         * Заявка и согласие успешно сохранены.
         */

        form.reset();

        fillStudentFields();

        document.dispatchEvent(
            new Event("applications:changed")
        );

        openPage("Мои заявки");

        await renderApplications();

        alert(
            "Заявка успешно отправлена!\n\n" +
            "Подписанное согласие на обработку персональных данных прикреплено."
        );

    } catch (error) {

        console.error(
            "Ошибка подачи заявки:",
            error
        );


        /*
         * Если файл загрузился, но заявка
         * не создалась, удаляем файл.
         */

        if (uploadedFilePath) {

            await removeApplicationFile(
                uploadedFilePath
            );

        }

        alert(
            "Не удалось отправить заявку.\n\n" +
            (error.message || "Попробуйте ещё раз.")
        );

    } finally {

        if (submitButton) {

            submitButton.disabled = false;

            submitButton.textContent = "Отправить заявку";

        }

    }

}


/* =========================================
   9. СКАЧИВАНИЕ СОГЛАСИЯ
========================================= */

async function downloadApplicationFile(filePath) {

    if (!filePath) {

        alert("Согласие не прикреплено.");

        return;
    }

    try {

        const { data, error } = await supabase
            .storage
            .from(STORAGE_BUCKET)
            .createSignedUrl(filePath, 60);

        if (error) {
            throw error;
        }

        if (!data?.signedUrl) {

            throw new Error(
                "Не удалось получить ссылку на документ."
            );

        }

        window.open(
            data.signedUrl,
            "_blank",
            "noopener,noreferrer"
        );

    } catch (error) {

        console.error(
            "Ошибка скачивания согласия:",
            error
        );

        alert(
            "Не удалось открыть согласие. Возможно, файл ещё не загружен или у вас нет доступа."
        );

    }

}


/* =========================================
   10. РАССМОТРЕНИЕ ЗАЯВКИ
========================================= */

async function reviewApplication(
    applicationId,
    newStatus,
    comment
) {

    if (!["teacher", "admin"].includes(getUserRole())) {

        alert(
            "У вас нет прав для рассмотрения заявок."
        );

        return false;
    }

    if (!STATUS_LABELS[newStatus]) {

        alert("Неизвестный статус заявки.");

        return false;
    }

    try {

        const { data, error } = await supabase
            .from("applications")
            .update({

                status: newStatus,

                teacher_comment: comment.trim() || null,

                updated_at: new Date().toISOString()

            })
            .eq("id", applicationId)
            .select("id")
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {

            throw new Error(
                "Заявка не найдена или у вас нет прав на её изменение."
            );

        }

        alert(
            "Решение по заявке успешно сохранено."
        );

        document.dispatchEvent(
            new Event("applications:changed")
        );

        await renderApplications();

        return true;

    } catch (error) {

        console.error(
            "Ошибка рассмотрения заявки:",
            error
        );

        alert(
            "Не удалось изменить статус заявки.\n\n" +
            (error.message || "Попробуйте ещё раз.")
        );

        return false;

    }

}


/* =========================================
   11. ПАНЕЛЬ РАССМОТРЕНИЯ
========================================= */

function createReviewPanel(application) {

    const panel = document.createElement("div");

    panel.className = "application-review-panel";

    const heading = document.createElement("h4");

    heading.textContent = "Рассмотрение заявки";

    const commentLabel = document.createElement("label");

    commentLabel.textContent = "Комментарий к решению";

    const commentField = document.createElement("textarea");

    commentField.rows = 3;

    commentField.placeholder =
        "Напишите комментарий студенту...";

    commentField.value =
        application.teacher_comment || "";

    commentLabel.appendChild(commentField);

    const buttons = document.createElement("div");

    buttons.className = "application-review-buttons";

    STATUS_ACTIONS.forEach(action => {

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = action.label;

        button.addEventListener("click", async () => {

            if (button.disabled) {
                return;
            }

            button.disabled = true;

            const success = await reviewApplication(
                application.id,
                action.status,
                commentField.value
            );

            if (!success) {
                button.disabled = false;
            }

        });

        buttons.appendChild(button);

    });

    panel.append(
        heading,
        commentLabel,
        buttons
    );

    return panel;
}


/* =========================================
   12. РЕДАКТИРОВАНИЕ ЗАЯВКИ СТУДЕНТОМ
========================================= */

function createRevisionEditor(application) {

    const editor = document.createElement("form");

    editor.className = "application-edit-form";

    const heading = document.createElement("h4");

    heading.textContent = "Исправление работы";


    const titleLabel = document.createElement("label");

    titleLabel.textContent = "Название работы";

    const titleInput = document.createElement("input");

    titleInput.type = "text";

    titleInput.maxLength = 250;

    titleInput.required = true;

    titleInput.value = application.work_title || "";

    titleLabel.appendChild(titleInput);


    const descriptionLabel = document.createElement("label");

    descriptionLabel.textContent = "Описание работы";

    const descriptionInput = document.createElement("textarea");

    descriptionInput.rows = 5;

    descriptionInput.required = true;

    descriptionInput.value =
        application.work_description || "";

    descriptionLabel.appendChild(descriptionInput);


    const supervisorLabel = document.createElement("label");

    supervisorLabel.textContent = "Научный руководитель";

    const supervisorInput = document.createElement("input");

    supervisorInput.type = "text";

    supervisorInput.value =
        application.supervisor || "";

    supervisorLabel.appendChild(supervisorInput);


    const fileLabel = document.createElement("label");

    fileLabel.textContent =
        "Новое подписанное согласие (необязательно)";

    const fileInput = document.createElement("input");

    fileInput.type = "file";

    fileInput.accept =
        ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

    fileLabel.appendChild(fileInput);


    const fileHint = document.createElement("small");

    fileHint.textContent = application.file_name
        ? "Текущее согласие: " + application.file_name +
          ". Если новый файл не выбрать, прежнее согласие останется."
        : "При необходимости прикрепите новое подписанное согласие.";


    const actions = document.createElement("div");

    actions.className = "form-actions";


    const cancelButton = document.createElement("button");

    cancelButton.type = "button";

    cancelButton.className = "secondary-button";

    cancelButton.textContent = "Отмена";

    cancelButton.addEventListener("click", () => {
        editor.remove();
    });


    const submitButton = document.createElement("button");

    submitButton.type = "submit";

    submitButton.className = "primary-button";

    submitButton.textContent = "Отправить повторно";


    actions.append(
        cancelButton,
        submitButton
    );


    editor.append(
        heading,
        titleLabel,
        descriptionLabel,
        supervisorLabel,
        fileLabel,
        fileHint,
        actions
    );


    editor.addEventListener("submit", async event => {

        event.preventDefault();

        const workTitle = titleInput.value.trim();

        const workDescription =
            descriptionInput.value.trim();

        const supervisor =
            supervisorInput.value.trim();

        const file = fileInput.files[0] || null;

        if (!workTitle || !workDescription) {

            alert(
                "Укажите название и описание работы."
            );

            return;
        }

        if (file && !validateWorkFile(file)) {
            return;
        }

        submitButton.disabled = true;

        submitButton.textContent = "Отправка...";

        cancelButton.disabled = true;

        let uploadedFilePath = null;

        try {

            /*
             * Если выбрано новое согласие,
             * сначала загружаем его в Storage.
             */

            if (file) {

                uploadedFilePath =
                    currentUser.id + "/" +
                    application.id + "/" +
                    crypto.randomUUID() + "-" +
                    sanitizeFileName(file.name);

                await uploadApplicationFile(
                    file,
                    uploadedFilePath
                );

            }


            /*
             * Используем существующую RPC-функцию.
             * Её параметры не изменяем.
             */

            const { error } = await supabase.rpc(
                "resubmit_application",
                {

                    p_application_id: application.id,

                    p_work_title: workTitle,

                    p_work_description: workDescription,

                    p_supervisor: supervisor || null,

                    p_file_path: uploadedFilePath,

                    p_file_name: file?.name || null,

                    p_file_size: file?.size ?? null

                }
            );

            if (error) {
                throw error;
            }


            /*
             * После успешного обновления заявки
             * удаляем старое согласие, если оно заменено.
             */

            if (
                uploadedFilePath &&
                application.file_path &&
                application.file_path !== uploadedFilePath
            ) {

                await removeApplicationFile(
                    application.file_path
                );

            }


            alert(
                "Работа успешно исправлена и повторно отправлена!\n\n" +
                "Заявка снова находится на рассмотрении."
            );

            document.dispatchEvent(
                new Event("applications:changed")
            );

            await renderApplications();

        } catch (error) {

            console.error(
                "Ошибка повторной подачи:",
                error
            );


            /*
             * Если новый файл загрузился,
             * но обновление заявки не удалось,
             * удаляем временный файл.
             */

            if (uploadedFilePath) {

                await removeApplicationFile(
                    uploadedFilePath
                );

            }

            alert(
                "Не удалось повторно отправить работу.\n\n" +
                (error.message || "Попробуйте ещё раз.")
            );

            submitButton.disabled = false;

            submitButton.textContent = "Отправить повторно";

            cancelButton.disabled = false;

        }

    });

    return editor;
}


/* =========================================
   13. КАРТОЧКА ЗАЯВКИ
========================================= */

function createApplicationCard(application) {

    const card = document.createElement("article");

    card.className = "application-card";


    const title = document.createElement("h3");

    title.textContent =
        application.work_title || "Работа без названия";


    const event = createInfoElement(
        "Мероприятие",
        getEventTitle(application)
    );


    const student = createInfoElement(
        "Участник",
        application.student_name
    );

    const group = createInfoElement(
        "Группа",
        application.student_group
    );

    const specialty = createInfoElement(
        "Специальность",
        application.student_specialty
    );

    const course = createInfoElement(
        "Курс",
        application.student_course
    );

    const educationPlace = createInfoElement(
        "Место обучения",
        application.student_education_place
    );

    const email = createInfoElement(
        "Электронная почта участника",
        application.student_email
    );

    const phone = createInfoElement(
        "Телефон участника",
        application.student_phone
    );

    const supervisor = createInfoElement(
        "Научный руководитель",
        application.supervisor
    );

    const supervisorEmail = createInfoElement(
        "Электронная почта руководителя",
        application.supervisor_email
    );

    const supervisorPosition = createInfoElement(
        "Должность руководителя",
        application.supervisor_position
    );


    const descriptionTitle = document.createElement("h4");

    descriptionTitle.textContent = "Описание работы";

    const description = document.createElement("p");

    description.textContent =
        application.work_description || "Описание отсутствует";

    description.style.whiteSpace = "pre-wrap";


    const date = createInfoElement(
        "Дата подачи",
        formatDate(application.created_at)
    );


    const status = document.createElement("span");

    status.className = "application-status";

    status.textContent =
        getStatusLabel(application.status);


    card.append(
        title,
        event,
        student,
        group,
        specialty,
        course,
        educationPlace,
        email,
        phone,
        supervisor,
        supervisorEmail,
        supervisorPosition,
        descriptionTitle,
        description,
        date,
        status
    );


    /*
     * Подписанное согласие на обработку
     * персональных данных.
     */

    if (application.file_path) {

        const fileContainer = document.createElement("div");

        fileContainer.className = "application-file";

        const fileName = document.createElement("p");

        fileName.textContent =
            "Подписанное согласие: " +
            (application.file_name || "Прикреплённый файл");

        const downloadButton = document.createElement("button");

        downloadButton.type = "button";

        downloadButton.textContent = "Скачать согласие";

        downloadButton.addEventListener("click", () => {

            downloadApplicationFile(
                application.file_path
            );

        });

        fileContainer.append(
            fileName,
            downloadButton
        );

        card.appendChild(fileContainer);

    } else {

        card.appendChild(
            createInfoElement(
                "Подписанное согласие",
                "Не прикреплено"
            )
        );

    }


    // Комментарий преподавателя

    if (application.teacher_comment) {

        const commentTitle = document.createElement("h4");

        commentTitle.textContent =
            "Комментарий преподавателя";

        const comment = document.createElement("p");

        comment.textContent =
            application.teacher_comment;

        comment.style.whiteSpace = "pre-wrap";

        card.append(
            commentTitle,
            comment
        );

    }


    /*
     * Студент получает возможность редактирования
     * только заявки со статусом revision_required.
     */

    if (
        getUserRole() === "student" &&
        application.student_id === currentUser.id &&
        application.status === "revision_required"
    ) {

        const editButton = document.createElement("button");

        editButton.type = "button";

        editButton.className = "primary-button";

        editButton.textContent = "Исправить работу";

        editButton.addEventListener("click", () => {

            if (card.querySelector(".application-edit-form")) {
                return;
            }

            const editor = createRevisionEditor(application);

            card.appendChild(editor);

            editButton.disabled = true;

            editor.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        });

        card.appendChild(editButton);

    }


    // Панель преподавателя и администратора

    if (["teacher", "admin"].includes(getUserRole())) {

        card.appendChild(
            createReviewPanel(application)
        );

    }

    return card;
}


/* =========================================
   14. ЗАГРУЗКА ЗАЯВОК ИЗ SUPABASE
========================================= */

export async function renderApplications() {

    const container = $("applicationsList");

    if (!container) {
        return;
    }

    container.replaceChildren();

    if (!currentUser?.id) {

        createMessage(
            container,
            "Для просмотра заявок необходимо войти в аккаунт."
        );

        return;
    }

    const role = getUserRole();

    if (!["student", "teacher", "admin"].includes(role)) {

        createMessage(
            container,
            "Не удалось определить роль пользователя. Перезайдите в аккаунт."
        );

        return;
    }

    createMessage(
        container,
        "Загрузка заявок..."
    );

    try {

        let applicationsQuery = supabase
            .from("applications")
            .select(`
                id,
                event_id,
                student_id,
                student_name,
                student_group,
                student_specialty,
                student_email,
                student_education_place,
                student_phone,
                student_course,
                supervisor_email,
                supervisor_position,
                work_title,
                work_description,
                supervisor,
                status,
                teacher_comment,
                created_at,
                updated_at,
                file_path,
                file_name,
                file_size,
                event:events!applications_event_id_fkey (
                    title
                )
            `)
            .order("created_at", {
                ascending: false
            });


        // Преподаватель видит только новые заявки.

        if (role === "teacher") {

            applicationsQuery = applicationsQuery.eq(
                "status",
                "pending"
            );

        }


        const { data, error } = await applicationsQuery;

        if (error) {
            throw error;
        }

        container.replaceChildren();

        let applications = Array.isArray(data)
            ? data
            : [];


        // Студент видит только собственные заявки.

        if (role === "student") {

            applications = applications.filter(
                application =>
                    application.student_id === currentUser.id
            );

        }


        if (applications.length === 0) {

            if (role === "student") {

                createMessage(
                    container,
                    "У вас пока нет поданных заявок. Перейдите в каталог мероприятий, чтобы выбрать событие."
                );

            } else if (role === "teacher") {

                createMessage(
                    container,
                    "Новых заявок на рассмотрение пока нет."
                );

            } else {

                createMessage(
                    container,
                    "В системе пока нет поданных заявок."
                );

            }

            return;
        }


        applications.forEach(application => {

            container.appendChild(
                createApplicationCard(application)
            );

        });

    } catch (error) {

        console.error(
            "Ошибка загрузки заявок:",
            error
        );

        container.replaceChildren();

        createMessage(
            container,
            "Не удалось загрузить заявки. Проверьте подключение и права доступа."
        );

    }

}


/* =========================================
   15. ДИНАМИЧЕСКОЕ НАЗВАНИЕ РАЗДЕЛА
========================================= */

export function refreshApplicationsAccess() {

    const role = getUserRole();

    let title = "Мои заявки";

    if (role === "teacher") {
        title = "Заявки участников";
    }

    if (role === "admin") {
        title = "Все заявки";
    }


    const menuButton = document.querySelector(
        '#sidebar [data-page="Мои заявки"]'
    );

    if (menuButton) {

        const textNode = Array.from(
            menuButton.childNodes
        ).find(node =>

            node.nodeType === Node.TEXT_NODE &&
            node.textContent.trim()

        );

        if (textNode) {

            textNode.textContent = " " + title;

        } else {

            const span = menuButton.querySelector("span");

            if (span) {

                span.textContent = title;

            } else {

                menuButton.appendChild(
                    document.createTextNode(" " + title)
                );

            }

        }

    }


    const heading = document.querySelector(
        "#myApplicationsPage h1, " +
        "#myApplicationsPage h2, " +
        "#myApplicationsPage h3"
    );

    if (heading) {
        heading.textContent = title;
    }

    return title;
}


/* =========================================
   16. ИНИЦИАЛИЗАЦИЯ
========================================= */

export function initializeApplications() {

    // Форма подачи новой заявки.

    const form = $("applicationForm");

    if (
        form &&
        form.dataset.applicationInitialized !== "true"
    ) {

        form.addEventListener(
            "submit",
            handleApplicationSubmit
        );

        form.dataset.applicationInitialized = "true";

    }


    // Обновление списка при открытии раздела.

    const menuButton = document.querySelector(
        '#sidebar [data-page="Мои заявки"]'
    );

    if (
        menuButton &&
        menuButton.dataset.applicationsInitialized !== "true"
    ) {

        menuButton.addEventListener("click", () => {

            refreshApplicationsAccess();

            renderApplications();

        });

        menuButton.dataset.applicationsInitialized = "true";

    }


    refreshApplicationsAccess();

}