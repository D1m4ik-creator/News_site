// js/auth.js
import { API_BASE_URL, callApi } from './api.js';

/**
 * Проверяет, аутентифицирован ли пользователь.
 * @returns {boolean} True, если accessToken присутствует.
 */
function isAuthenticated() {
    return localStorage.getItem('accessToken') !== null;
}

/**
 * Обновляет accessToken, используя refreshToken.
 * @returns {Promise<boolean>} True, если токен успешно обновлен, иначе False.
 */
async function refreshAccessToken() {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
        console.warn('No refresh token found.');
        return false;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/token/refresh/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refresh: refreshToken }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('Failed to refresh token:', errorData);
            logout(); // Если refresh токен недействителен, выходим из системы
            return false;
        }

        const data = await response.json();
        localStorage.setItem('accessToken', data.access);
        console.log('Access token refreshed successfully.');
        return true;
    } catch (error) {
        console.error('Error refreshing token:', error);
        logout(); // В случае сетевой ошибки или другой проблемы, выходим
        console.log("54")
        return false;
    }
}

/**
 * Входит пользователя в систему.
 * @param {string} username - Имя пользователя.
 * @param {string} password - Пароль.
 * @returns {Promise<boolean>} True, если вход успешен, иначе False.
 */
async function login(username, password) {
    try {
        const data = await callApi('token/', { // или 'token/obtain/'
            method: 'POST',
            body: JSON.stringify({ username, password }),
            headers: { 'Content-Type': 'application/json' }, // Специально для логина, без Auth заголовка
        });

        localStorage.setItem('accessToken', data.access);
        localStorage.setItem('refreshToken', data.refresh);
        return true;
    } catch (error) {
        console.error('Login failed:', error.message);
        throw error; // Пробрасываем ошибку для отображения пользователю
    }
}

/**
 * Выходит пользователя из системы.
 */
function logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    window.location.href = '/login.html'; // Перенаправляем на страницу входа
}

/**
 * Функция для проверки аутентификации перед доступом к защищенным страницам.
 * Вызывает refresh token, если access token истек.
 * @param {Function} callback - Функция, которая будет вызвана, если пользователь аутентифицирован.
 */
async function checkAuthAndRedirect(callback) {
    if (isAuthenticated()) {
        const accessToken = localStorage.getItem('accessToken');
        // Простая проверка на истечение токена (не идеальна, лучше проверять на сервере)
        // В реальном приложении: можно декодировать JWT и проверять 'exp'
        // Или просто положиться на 401 ответ сервера и interceptor.
        try {
            await callApi('auth/users/me/'); // Пример: запрос к защищенному эндпоинту пользователя
            if (callback) callback();
        } catch (error) {
            if (error.message.includes('401')) { // Unauthorized
                console.log('Access token expired or invalid, attempting refresh...');
                const refreshed = await refreshAccessToken();
                if (refreshed) {
                    if (callback) callback();
                } else {
                    alert('Ваша сессия истекла. Пожалуйста, войдите снова.');
                    logout();
                }
            } else {
                console.error('Authentication check failed:', error);
                alert('Произошла ошибка проверки аутентификации. Пожалуйста, войдите снова.');
                logout();
            }
        }
    } else {
        window.location.href = '/login.html';
    }
}


// Добавляем обработчик для всех запросов с помощью fetch
// Это не аналог перехватчиков Axios, но можно обернуть fetch.
// Однако, для простоты, `callApi` уже включает логику получения токенов и ошибок.
// Логику обновления токена лучше реализовать в callApi, как показано,
// или при получении 401 ответа, попытаться обновить токен и повторить запрос.

// Export functions
export { isAuthenticated, login, logout, checkAuthAndRedirect, refreshAccessToken };