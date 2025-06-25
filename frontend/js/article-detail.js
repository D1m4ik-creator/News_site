// js/article-detail.js
import { checkAuthAndRedirect, logout } from './auth.js';
import { callApi } from './api.js';

let currentArticleId = null; // Для сохранения ID текущей статьи

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('logout-button').addEventListener('click', logout);

    // Получаем ID статьи из URL
    const urlParams = new URLSearchParams(window.location.search);
    currentArticleId = urlParams.get('id');

    if (currentArticleId) {
        checkAuthAndRedirect(fetchArticleDetail); // Проверяем аутентификацию и загружаем детали
    } else {
        document.getElementById('error-message').textContent = 'ID статьи не указан.';
        document.getElementById('error-message').style.display = 'block';
        document.querySelector('.btn-group').style.display = 'none'; // Скрываем кнопки
    }

    document.getElementById('delete-button').addEventListener('click', deleteArticle);
});

async function fetchArticleDetail() {
    const titleElement = document.getElementById('article-title');
    const authorElement = document.getElementById('article-author');
    const contentElement = document.getElementById('article-content');
    const errorMessageElement = document.getElementById('error-message');
    const editButton = document.getElementById('edit-button');

    titleElement.textContent = 'Загрузка...';
    authorElement.textContent = '';
    contentElement.textContent = '';
    errorMessageElement.style.display = 'none';

    try {
        const article = await callApi(`news/${currentArticleId}/`);
        titleElement.textContent = article.title;
        authorElement.textContent = article.user_username || 'Неизвестно'; // Предполагаем, что ваш DRF возвращает author_username
        contentElement.textContent = article.content; // Для простоты, здесь не парсим HTML

        // Настраиваем ссылку для редактирования
        editButton.href = `create-edit-article.html?id=${article.id}`;

    } catch (error) {
        titleElement.textContent = '';
        errorMessageElement.textContent = `Ошибка при загрузке статьи: ${error.message}`;
        errorMessageElement.style.display = 'block';
        document.querySelector('.btn-group').style.display = 'none'; // Скрываем кнопки
    }
}

async function deleteArticle() {
    if (!currentArticleId) return;

    if (confirm('Вы уверены, что хотите удалить эту статью?')) {
        const errorMessageElement = document.getElementById('error-message');
        errorMessageElement.style.display = 'none';
        try {
            await callApi(`news/${currentArticleId}/`, {
                method: 'DELETE',
            });
            alert('Статья успешно удалена!');
            window.location.href = '/index.html'; // Перенаправляем на список
        } catch (error) {
            errorMessageElement.textContent = `Ошибка при удалении статьи: ${error.message}`;
            errorMessageElement.style.display = 'block';
        }
    }
}