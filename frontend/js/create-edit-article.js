// js/create-edit-article.js
import { checkAuthAndRedirect, logout } from './auth.js';
import { callApi } from './api.js';

let isEditMode = false;
let articleId = null;

// Получаем ссылки на элементы формы
const articleForm = document.getElementById('article-form');
const formTitle = document.getElementById('form-title');
const titleInput = document.getElementById('title');
const contentTextarea = document.getElementById('content');
const submitButton = document.getElementById('submit-button');
const logoutButton = document.getElementById('logout-button');

const errorMessageDiv = document.getElementById('error-message');

// Получаем ссылки на новые элементы голосового ввода
const startRecordingButton = document.getElementById('start-recording');
const stopRecordingButton = document.getElementById('stop-recording');
const recordingStatusSpan = document.getElementById('recording-status');
const transcribedPreviewTextarea = document.getElementById('transcribed-preview');
const insertTextButton = document.getElementById('insert-text-button');
const voiceInputSection = document.querySelector('.voice-input-section'); // <-- НОВОЕ: Получаем ссылку на сам блок

let mediaRecorder;
let audioChunks = [];
let currentStream; // Переменная для хранения потока микрофона

// --- Вспомогательные функции ---

function showErrorMessage(message) {
    errorMessageDiv.textContent = message;
    errorMessageDiv.style.display = 'block';
}

function hideErrorMessage() {
    errorMessageDiv.style.display = 'none';
    errorMessageDiv.textContent = '';
}

// Функция для обновления состояния кнопок и индикаторов записи
function updateRecordingUI(isRecording, statusText = 'Готов к записи', statusColor = '#666') {
    startRecordingButton.disabled = isRecording;
    stopRecordingButton.disabled = !isRecording;
    recordingStatusSpan.textContent = statusText;
    recordingStatusSpan.style.color = statusColor;
    insertTextButton.disabled = true; // Отключаем кнопку вставки, пока нет текста
    transcribedPreviewTextarea.value = ''; // Очищаем предварительный просмотр
}

// 1. Обработчик кнопки "Начать запись"
if (startRecordingButton) {
    startRecordingButton.addEventListener('click', async () => {
        // hideErrorMessage();
        updateRecordingUI(true, 'Идет запись...', 'green');
        audioChunks = []; // Очищаем предыдущие аудиоданные

        try {
            currentStream = await navigator.mediaDevices.getUserMedia({ audio: true }); // Получаем поток
            mediaRecorder = new MediaRecorder(currentStream, { mimeType: 'audio/webm;codecs=opus' });

            mediaRecorder.ondataavailable = event => {
                audioChunks.push(event.data);
            };

            mediaRecorder.onstop = async () => {
                // Остановка всех треков в потоке после завершения записи
                if (currentStream) {
                    currentStream.getTracks().forEach(track => track.stop());
                    console.log('Поток микрофона остановлен.');
                }

                const audioBlob = new Blob(audioChunks, { type: 'audio/webm;codecs=opus' });
                console.log('Запись завершена. Размер Blob:', audioBlob.size, 'байт');

                updateRecordingUI(false, 'Отправка аудио на распознавание...', 'orange');

                try {
                    const transcribedText = await sendAudioForTranscription(audioBlob);
                    transcribedPreviewTextarea.value = transcribedText || 'Не удалось распознать текст.';
                    insertTextButton.disabled = false; // Включаем кнопку вставки
                    recordingStatusSpan.textContent = 'Распознано!';
                    recordingStatusSpan.style.color = 'blue';
                } catch (error) {
                    console.error('Ошибка распознавания:', error);
                    showErrorMessage('Ошибка распознавания речи: ' + error.message);
                    transcribedPreviewTextarea.value = 'Ошибка распознавания.';
                    recordingStatusSpan.textContent = 'Ошибка!';
                    recordingStatusSpan.style.color = 'red';
                }
            };

            mediaRecorder.start(); // Начинаем запись
            console.log('Запись начата. Состояние MediaRecorder:', mediaRecorder.state);

        } catch (err) {
            console.error('Ошибка доступа к микрофону или MediaRecorder:', err);
            if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
                showErrorMessage('Доступ к микрофону запрещен. Пожалуйста, разрешите доступ в настройках браузера.');
            } else {
                showErrorMessage('Не удалось получить доступ к микрофону. Проверьте разрешения.');
            }
            updateRecordingUI(false, 'Ошибка доступа к микрофону', 'red');
        }
    });
}

// 2. Обработчик кнопки "Остановить запись"
if (stopRecordingButton) {
    stopRecordingButton.addEventListener('click', () => {
        console.log('Кнопка "Остановить запись" нажата. Состояние MediaRecorder:', mediaRecorder ? mediaRecorder.state : 'не инициализирован');
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
            console.log('Вызван mediaRecorder.stop().');
        } else {
            console.warn('Невозможно остановить запись: mediaRecorder не в состоянии "recording".');
            showErrorMessage('Запись не активна.');
        }
    });
}

// 3. Отправка аудио на бэкенд для распознавания
async function sendAudioForTranscription(audioBlob) {
    try {
        const data = await callApi('transcribe/', {
            method: 'POST',
            body: audioBlob,
        });

        return data.text;
    } catch (error) {
        throw new Error('Ошибка сети при отправке аудио: ' + error.message);
    }
}

// 4. Обработчик кнопки "Вставить в содержание"
if (insertTextButton) {
    insertTextButton.addEventListener('click', () => {
        const textToInsert = transcribedPreviewTextarea.value;
        if (textToInsert) {
            contentTextarea.value += (contentTextarea.value ? '\n\n' : '') + textToInsert;
            transcribedPreviewTextarea.value = '';
            insertTextButton.disabled = true;
        }
    });
}

// --- Изменения в существующей логике DOMContentLoaded ---
document.addEventListener('DOMContentLoaded', () => {
    // Ваша существующая логика для кнопки выхода
    document.getElementById('logout-button').addEventListener('click', logout);

    const urlParams = new URLSearchParams(window.location.search);
    articleId = urlParams.get('id');

    if (articleId) {
        isEditMode = true;
        document.getElementById('form-title').textContent = 'Редактировать статью';
        document.getElementById('submit-button').textContent = 'Обновить статью';
        checkAuthAndRedirect(loadArticleForEdit);
    } else {
        isEditMode = false; // Явно устанавливаем false для режима создания
        document.getElementById('form-title').textContent = 'Создать новую статью';
        document.getElementById('submit-button').textContent = 'Создать статью';
        checkAuthAndRedirect(() => { });
    }

    // НОВОЕ: Условное отображение блока голосового ввода на основе isEditMode
    if (voiceInputSection) {
        if (isEditMode) {
            voiceInputSection.style.display = 'none'; // Скрываем блок при редактировании
            console.log('Блок голосового ввода скрыт, так как это страница редактирования.');
        } else {
            voiceInputSection.style.display = ''; // Отображаем блок при создании
            console.log('Блок голосового ввода отображается, так как это страница создания.');
        }
    }
    
    // Инициализируем UI голосового ввода при загрузке страницы (после определения isEditMode)
    updateRecordingUI(false); // Устанавливаем кнопки в начальное состояние

    document.getElementById('article-form').addEventListener('submit', handleSubmit);

    const voiceInputContent = sessionStorage.getItem('voiceInputContent');
    if (voiceInputContent) {
        contentTextarea.value = voiceInputContent;
        sessionStorage.removeItem('voiceInputContent');
    }
});

// ... (Ваши существующие функции loadArticleForEdit и handleSubmit) ...

async function loadArticleForEdit() {
    try {
        const article = await callApi(`news/${articleId}/`);
        titleInput.value = article.title;
        contentTextarea.value = article.content;
    } catch (error) {
        showErrorMessage(`Ошибка при загрузке статьи: ${error.message}`);
    }
}

async function handleSubmit(event) {
    event.preventDefault();

    const title = titleInput.value;
    const content = contentTextarea.value;
    // hideErrorMessage();

    const articleData = { title, content };

    try {
        if (isEditMode) {
            await callApi(`news/${articleId}/`, {
                method: 'PUT',
                body: articleData,
            });
        } else {
            await callApi('news/', {
                method: 'POST',
                body: articleData,
            });
        }
        window.location.href = '/index.html';
    } catch (error) {
        showErrorMessage(`Ошибка при сохранении статьи: ${error.message}`);
    }
}
