// js/article-detail.js
import { checkAuthAndRedirect, logout } from './auth.js';
import { callApi } from './api.js';

let currentArticleId = null;

const sourceLinkElement = document.getElementById('source-link');
const articleSourceUrlContainer = document.getElementById('article-source-url');
const favoriteIcon = document.getElementById('favorite-icon'); // 💡 Находим иконку
const deleteButton = document.getElementById('delete-button');
const likeIcon = document.getElementById('like-icon');
const likeCountElement = document.getElementById('like-count');


document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('logout-button').addEventListener('click', logout);

    const urlParams = new URLSearchParams(window.location.search);
    currentArticleId = urlParams.get('id');

    if (currentArticleId) {
        checkAuthAndRedirect(fetchArticleDetail);
    } else {
        document.getElementById('error-message').textContent = 'ID статьи не указан.';
        document.getElementById('error-message').style.display = 'block';
        document.querySelector('.btn-group').style.display = 'none';
    }

    if (deleteButton) {
        deleteButton.addEventListener('click', deleteArticle);
    }

    if (favoriteIcon) {
        favoriteIcon.addEventListener('click', toggleFavoriteStatus);
    }
    if (likeIcon) {
        likeIcon.addEventListener('click', toggleLikeStatus);
    }
});

/**
 * Обновляет внешний вид иконки "Избранное"
 * @param {boolean} isFavorite - Текущий статус избранного
 */
function updateFavoriteIcon(isFavorite) {
    if (isFavorite) {
        favoriteIcon.classList.add('active'); // Активируем цвет
        favoriteIcon.classList.remove('fa-regular'); // Пустая звезда
        favoriteIcon.classList.add('fa-solid'); // Заполненная звезда

    } else {

        favoriteIcon.classList.remove('fa-solid'); // Заполненная звезда
        favoriteIcon.classList.add('fa-regular'); // Пустая звезда

    }
}


/**
 * 🔥 Обновляет внешний вид иконки "Лайк" и счётчик
 * @param {boolean} isLiked - Текущий статус лайка
 * @param {number} likeCount - Текущее количество лайков
 */
function updateLikeUI(isLiked, likeCount) {
    if (isLiked) {
        likeIcon.classList.remove('fa-regular');
        likeIcon.classList.add('fa-solid');
    } else {
        likeIcon.classList.remove('fa-solid');
        likeIcon.classList.add('fa-regular');
    }
    likeCountElement.textContent = likeCount;
}


async function toggleFavoriteStatus() {
    try {
        const response = await callApi(`news/${currentArticleId}/favorite/`, {
            method: 'POST',
        });
        updateFavoriteIcon(response.is_favorite);
        alert(response.message);
    } catch (error) {
        console.error('Ошибка при обновлении избранного:', error);
        alert('Ошибка при обновлении избранного. Попробуйте ещё раз.');
    }
}


/**
 * 🔥 Обработчик клика по иконке лайка
 */
async function toggleLikeStatus() {
    try {
        // Определяем действие: 'like' или 'unlike'
        const action = likeIcon.classList.contains('fa-solid') ? 'unlike' : 'like';

        // Отправляем запрос на сервер
        const response = await callApi(`news/${currentArticleId}/${action}/`, {
            method: 'POST',
        });
        
        // Обновляем UI на основе ответа сервера
        updateLikeUI(response.is_liked, response.total_likes);
    } catch (error) {
        console.error('Ошибка при обновлении лайка:', error);
        alert('Ошибка при обновлении лайка. Попробуйте ещё раз.');
    }
}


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
        authorElement.textContent = article.user_username || 'Неизвестно';

        if (article.content.includes('<p>') || article.content.includes('<h2>')) {
            contentElement.innerHTML = article.content;
        } else {
            const paragraphs = article.content
                .split(/\n+/)
                .map(p => `<p>${p.trim()}</p>`)
                .join('');
            contentElement.innerHTML = paragraphs;
        }

        editButton.href = `create-edit-article.html?id=${article.id}`;
        
        if (article.source_url) {
            sourceLinkElement.href = article.source_url;
            sourceLinkElement.textContent = "Перейти к источнику";
            articleSourceUrlContainer.style.display = '';
        } else {
            articleSourceUrlContainer.style.display = 'none';
        }

        // Логика для избранного: обновляем иконку
        updateFavoriteIcon(article.is_favorite);

    } catch (error) {
        titleElement.textContent = '';
        errorMessageElement.textContent = `Ошибка при загрузке статьи: ${error.message}`;
        errorMessageElement.style.display = 'block';
        document.querySelector('.btn-group').style.display = 'none';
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
            window.location.href = '/index.html';
        } catch (error) {
            errorMessageElement.textContent = `Ошибка при удалении статьи: ${error.message}`;
            errorMessageElement.style.display = 'block';
        }
    }
}