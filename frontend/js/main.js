// js/main.js
import { checkAuthAndRedirect, logout } from './auth.js';
import { callApi } from './api.js';

let nextPageUrl = null;
let previousPageUrl = null;
let currentPageNum = 1; 
let totalArticlesCount = 0;
const API_BASE_URL = 'news/'; 
const ARTICLES_PER_PAGE = 10;

document.addEventListener('DOMContentLoaded', () => {
    checkAuthAndRedirect(fetchArticles);

    document.getElementById('logout-button').addEventListener('click', logout);

    document.getElementById('prev-page-button').addEventListener('click', () => {
        if (previousPageUrl) {
            fetchArticles(previousPageUrl);
        }
    });

    document.getElementById('next-page-button').addEventListener('click', () => {
        if (nextPageUrl) {
            fetchArticles(nextPageUrl);
        }
    });
});

async function fetchArticles(url = API_BASE_URL) {
    const articlesListDiv = document.getElementById('articles-list');
    const errorMessageElement = document.getElementById('error-message');
    const prevButton = document.getElementById('prev-page-button');
    const nextButton = document.getElementById('next-page-button');
    const pageInfoSpan = document.getElementById('page-info'); // Новый элемент для информации о странице

    articlesListDiv.innerHTML = '<p>Загрузка статей...</p>';
    errorMessageElement.style.display = 'none';
    pageInfoSpan.textContent = 'Загрузка...'; // Обновляем информацию о странице
    prevButton.disabled = true;
    nextButton.disabled = true;

    try {
        const apiResponse = await callApi(url);

        let articlesToRender = [];
        if (apiResponse && Array.isArray(apiResponse.results)) {
            articlesToRender = apiResponse.results;

            nextPageUrl = apiResponse.next;
            previousPageUrl = apiResponse.previous;
            totalArticlesCount = apiResponse.count; // Получаем общее количество статей

            // --- Расчет текущей страницы ---
            if (url === API_BASE_URL) {
                currentPageNum = 1; // Если это базовый URL, то это первая страница
            }
            else {
                // Извлекаем номер страницы из 'offset' или 'page' в URL
                const urlParams = new URLSearchParams(new URL(url).search);
                const offset = parseInt(urlParams.get('page')) || 0;
                const limit = parseInt(urlParams.get('limit')) || ARTICLES_PER_PAGE;
                currentPageNum = Math.floor(offset / limit) + 1;
            }
            // -----------------------------

        } else if (Array.isArray(apiResponse)) {
            articlesToRender = apiResponse;
            nextPageUrl = null;
            previousPageUrl = null;
            currentPageNum = 1; // Если пагинации нет, то это всегда страница 1
            totalArticlesCount = articlesToRender.length; // Общее количество - это количество на странице
        } else {
            console.error("Неожиданный формат данных от сервера. Ожидался массив в 'results':", apiResponse);
            throw new Error("Неверный формат ответа от сервера.");
        }

        articlesListDiv.innerHTML = '';

        if (articlesToRender.length === 0) {
            articlesListDiv.innerHTML = '<p>Статей пока нет.</p>';
            pageInfoSpan.textContent = 'Нет статей';
            return;
        }

        articlesToRender.forEach(article => {
            const articleDiv = document.createElement('div');
            articleDiv.className = 'article-item';
            articleDiv.innerHTML = `
                <h3><a href="article-detail.html?id=${article.id}">${article.title}</a></h3>
                <p>${article.content.substring(0, 100)}...</p>
            `;
            articlesListDiv.appendChild(articleDiv);
        });

        // --- Обновление и отображение информации о текущей странице ---
        const totalPages = Math.ceil(totalArticlesCount / ARTICLES_PER_PAGE);
        pageInfoSpan.textContent = `Страница ${currentPageNum} из ${totalPages} `;
        // ---------------------------------------------------------------

        prevButton.disabled = !previousPageUrl;
        nextButton.disabled = !nextPageUrl;

    } catch (error) {
        articlesListDiv.innerHTML = '';
        errorMessageElement.textContent = `Ошибка при загрузке статей: ${error.message}`;
        errorMessageElement.style.display = 'block';
        pageInfoSpan.textContent = 'Ошибка загрузки'; // Обновляем информацию о странице при ошибке

        prevButton.disabled = true;
        nextButton.disabled = true;
    }
}
