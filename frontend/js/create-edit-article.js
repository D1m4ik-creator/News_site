// js/create-edit-article.js
import { checkAuthAndRedirect, logout } from './auth.js';
import { callApi } from './api.js';

let isEditMode = false;
let articleId = null;

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('logout-button').addEventListener('click', logout);

    const urlParams = new URLSearchParams(window.location.search);
    articleId = urlParams.get('id');

    if (articleId) {
        isEditMode = true;
        document.getElementById('form-title').textContent = 'Редактировать статью';
        document.getElementById('submit-button').textContent = 'Обновить статью';
        checkAuthAndRedirect(loadArticleForEdit); // Загружаем данные для редактирования
    } else {
        checkAuthAndRedirect(() => { }); // Просто проверяем аутентификацию
    }

    document.getElementById('article-form').addEventListener('submit', handleSubmit);
});

async function loadArticleForEdit() {
    const titleInput = document.getElementById('title');
    const contentInput = document.getElementById('content');
    const errorMessageElement = document.getElementById('error-message');

    try {
        const article = await callApi(`news/${articleId}/`);
        titleInput.value = article.title;
        contentInput.value = article.content;
    } catch (error) {
        errorMessageElement.textContent = `Ошибка при загрузке статьи: ${error.message}`;
        errorMessageElement.style.display = 'block';
    }
}

async function handleSubmit(event) {
    event.preventDefault();

    const title = document.getElementById('title').value;
    const content = document.getElementById('content').value;
    const errorMessageElement = document.getElementById('error-message');
    errorMessageElement.style.display = 'none';

    const articleData = { title, content };

    try {
        if (isEditMode) {
            await callApi(`news/${articleId}/`, {
                method: 'PUT',
                body: JSON.stringify(articleData),
            });
        } else {
            await callApi('news/', {
                method: 'POST',
                body: JSON.stringify(articleData),
            });
        }
        window.location.href = '/index.html'; // Перенаправляем на список статей
    } catch (error) {
        errorMessageElement.textContent = `Ошибка при сохранении статьи: ${error.message}`;
        errorMessageElement.style.display = 'block';
    }
}