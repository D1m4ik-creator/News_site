import { checkAuthAndRedirect, logout } from './auth.js';
import { callApi } from './api.js';

// --- Переменные состояния ---
let nextPageUrl = null;
let previousPageUrl = null;
let currentPageNum = 1;
let totalArticlesCount = 0;
let currentSearchQuery = '';

const API_BASE_URL = 'http://localhost:8000/api/v1/news/';
const newsWebSocket = new WebSocket('http://localhost:8000/ws/news/'); 
const ARTICLES_PER_PAGE = 10;
// парсинг
const parseNewsButton = document.getElementById('parse-news-button');
const errorMessageDiv = document.getElementById('error-message'); // Убедимся, что у нас есть ссылка на это

const articlesListDiv = document.getElementById('articles-list');
const errorMessageElement = document.getElementById('error-message');
const logoutButton = document.getElementById('logout-button');
const prevPageButton = document.getElementById('prev-page-button');
const nextPageButton = document.getElementById('next-page-button');
const pageInfoSpan = document.getElementById('page-info');

const searchInput = document.getElementById('search-input');
const searchButton = document.getElementById('search-button');
const resetSearchButton = document.getElementById('reset-search-button');

// --- Инициализация и слушатели событий ---
document.addEventListener('DOMContentLoaded', () => {
    checkAuthAndRedirect(fetchArticles);

    logoutButton.addEventListener('click', logout);

    // Обработчик для поля ввода поиска (нажатие Enter)
    searchInput.addEventListener('keypress', (event) => { // Используем 'keypress' или 'keydown'
        if (event.key === 'Enter') {
            event.preventDefault(); // Предотвращаем стандартное действие (например, отправку формы)
            currentSearchQuery = searchInput.value;
            currentPageNum = 1; // Сбрасываем на первую страницу при новом поиске
            fetchArticles();
        }
    });

    prevPageButton.addEventListener('click', () => {
        const urlParams = new URLSearchParams(new URL(previousPageUrl).search);
        const baseUrlWithoutParams = previousPageUrl.split('?')[0];
        urlParams.set('page', currentPageNum - 1);
        if (currentSearchQuery) {
            urlParams.set('search', encodeURIComponent(currentSearchQuery));
        }
        fetchArticles(`${baseUrlWithoutParams}?${urlParams.toString()}`);
    });

    nextPageButton.addEventListener('click', () => {
        const urlParams = new URLSearchParams(new URL(nextPageUrl).search);
        const baseUrlWithoutParams = nextPageUrl.split('?')[0];
        urlParams.set('page', currentPageNum + 1);
        if (currentSearchQuery) {
            urlParams.set('search', encodeURIComponent(currentSearchQuery));
        }
        fetchArticles(`${baseUrlWithoutParams}?${urlParams.toString()}`);
    });

    // Слушатели событий для поиска
    searchButton.addEventListener('click', () => {
        currentSearchQuery = searchInput.value.trim();
        currentPageNum = 1;
        fetchArticles();
    });

    resetSearchButton.addEventListener('click', () => {
        searchInput.value = '';
        currentSearchQuery = '';
        currentPageNum = 1;
        fetchArticles();
    });
});

// --- Функция для загрузки статей ---
async function fetchArticles(url = null) {
    if (!url) {
        url = `${API_BASE_URL}?page=${currentPageNum}`;
        if (currentSearchQuery) {
            url += `&search=${encodeURIComponent(currentSearchQuery)}`;
        }
    } else {

        const urlParams = new URLSearchParams(new URL(url).search);
        const pageParam = parseInt(urlParams.get('page')) || 1;
        currentPageNum = pageParam; // Обновляем currentPageNum
    }


    articlesListDiv.innerHTML = '<p>Загрузка статей...</p>';
    errorMessageElement.style.display = 'none';
    pageInfoSpan.textContent = 'Загрузка...';
    prevPageButton.disabled = true;
    nextPageButton.disabled = true;

    try {
        const apiResponse = await callApi(url);

        let articlesToRender = [];
        if (apiResponse && Array.isArray(apiResponse.results)) {
            articlesToRender = apiResponse.results;
            nextPageUrl = apiResponse.next;
            previousPageUrl = apiResponse.previous;
            totalArticlesCount = apiResponse.count;

            const urlObj = new URL(url);
            const pageParam = urlObj.searchParams.get('page');
            if (pageParam) {
                currentPageNum = parseInt(pageParam);
            } else {

                currentPageNum = 1;
            }

        } else if (Array.isArray(apiResponse)) {
            // Этот блок для случая, если API возвращает простой массив без пагинации
            articlesToRender = apiResponse;
            nextPageUrl = null;
            previousPageUrl = null;
            currentPageNum = 1;
            totalArticlesCount = articlesToRender.length;
        } else {
            console.error("Неожиданный формат данных от сервера. Ожидался массив в 'results':", apiResponse);
            throw new Error("Неверный формат ответа от сервера.");
        }

        articlesListDiv.innerHTML = '';

        if (articlesToRender.length === 0) {
            articlesListDiv.innerHTML = '<p>Статей не найдено.</p>';
            pageInfoSpan.textContent = `Статей не найдено ${currentSearchQuery ? `по запросу "${currentSearchQuery}"` : ''}`;
            return;
        }

        articlesToRender.forEach(article => {
            const articleDiv = document.createElement('div');
            articleDiv.className = 'article-item'; // Убедитесь, что у вас есть стили для этого класса
            articleDiv.innerHTML = `
                <h3><a href="article-detail.html?id=${article.id}">${article.title}</a></h3>
                <p>${article.content ? article.content.substring(0, 100) + '...' : ''}</p>
                <div class="article-actions">
                    <a href="article-detail.html?id=${article.id}" class="btn-small">Редактировать</a>
                    <button class="btn-small btn-delete" data-article-id="${article.id}">Удалить</button>
                </div>
            `;
            articlesListDiv.appendChild(articleDiv);
        });

        // Добавляем слушатели событий для кнопок удаления
        document.querySelectorAll('.btn-delete').forEach(button => {
            button.addEventListener('click', (event) => {
                const articleId = event.target.dataset.articleId;
                if (confirm('Вы уверены, что хотите удалить эту статью?')) {
                    deleteArticle(articleId);
                }
            });
        });

        const totalPages = Math.ceil(totalArticlesCount / ARTICLES_PER_PAGE);
        pageInfoSpan.textContent = `Страница ${currentPageNum} из ${totalPages}.`;

        prevPageButton.disabled = !previousPageUrl;
        nextPageButton.disabled = !nextPageUrl;

    } catch (error) {
        articlesListDiv.innerHTML = '';
        errorMessageElement.textContent = `Ошибка при загрузке статей: ${error.message}`;
        errorMessageElement.style.display = 'block';
        pageInfoSpan.textContent = 'Ошибка загрузки';

        prevPageButton.disabled = true;
        nextPageButton.disabled = true;
    }
}

// Функция удаления статьи (возможно, уже есть у вас)
async function deleteArticle(articleId) {
    try {
        const response = await callApi(`${API_BASE_URL}${articleId}/`, {
            method: 'DELETE'
        });

            // Удаляем статью из DOM
            const articleElement = document.querySelector(`[data-article-id="${articleId}"]`)?.closest('.article-item');
            if (articleElement) {
                articleElement.remove();
            }

            // Обновляем счётчик
            totalArticlesCount -= 1;
            const totalPages = Math.ceil(totalArticlesCount / ARTICLES_PER_PAGE);
            pageInfoSpan.textContent = `Страница ${currentPageNum} из ${totalPages}.`;

            // Если на странице больше нет статей — перезагружаем
            if (articlesListDiv.children.length === 0 && currentPageNum > 1) {
                currentPageNum -= 1;
                fetchArticles();
            }


    } catch (error) {
        errorMessageElement.textContent = `Ошибка при удалении статьи: ${error.message}`;
        errorMessageElement.style.display = 'block';
        console.error('Ошибка удаления статьи:', error);
    }
}

// Функция для отображения сообщений об ошибках
function showErrorMessage(message) {
    errorMessageDiv.textContent = message;
    errorMessageDiv.style.display = 'block';
}

// Функция для скрытия сообщений об ошибках
function hideErrorMessage() {
    errorMessageDiv.style.display = 'none';
    errorMessageDiv.textContent = '';
}

// --- НОВЫЙ КОД ДЛЯ КНОПКИ ПАРСИНГА ---
if (parseNewsButton) {
    parseNewsButton.addEventListener('click', async () => {
        hideErrorMessage(); // Скрываем предыдущие ошибки перед новым запросом
        parseNewsButton.disabled = true; // Отключаем кнопку, чтобы избежать повторных кликов
        parseNewsButton.textContent = 'Парсинг запущен...'; // Изменяем текст кнопки

        try {
            const accessToken = localStorage.getItem('accessToken');
            if (!accessToken) {
                showErrorMessage('Вы не авторизованы. Пожалуйста, войдите.');
                window.location.href = 'login.html';
                return;
            }

            const response = await fetch('http://localhost:8000/start-parsing/', { // Убедитесь, что это правильный URL
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                },
                // Если ваш POST-эндпоинт не ожидает тела запроса, body не нужен.
                // В данном случае, поскольку он просто запускает задачу, тело не требуется.
            });

            if (response.ok) {
                const data = await response.json();
                alert(data.detail || 'Задача парсинга успешно запущена!');
                // После запуска парсинга, возможно, стоит обновить список статей
                // fetchArticles(currentPage); // Если у вас есть такая функция
            } else {
                const errorData = await response.json();
                showErrorMessage(`Ошибка запуска парсинга: ${errorData.detail || response.statusText}`);
            }
        } catch (error) {
            console.error('Ошибка сети или запроса парсинга:', error);
            showErrorMessage('Произошла ошибка при попытке запустить парсинг. Проверьте соединение.');
        } finally {
            parseNewsButton.disabled = false; // Включаем кнопку обратно
            parseNewsButton.textContent = 'Запустить парсинг новостей'; // Возвращаем исходный текст
        }
    });
}

newsWebSocket.onmessage = function(e) {
    const data = JSON.parse(e.data);
    console.log(data.message); // Выводит "Новая статья была добавлена!"
    
    // Здесь вы вызываете функцию для обновления списка статей
    fetchArticles(); 
};

newsWebSocket.onclose = function(e) {
    console.log('Соединение WebSocket закрыто.');
};

newsWebSocket.onerror = function(e) {
    console.error('Ошибка WebSocket:', e);
};
