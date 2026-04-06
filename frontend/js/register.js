// js/register.js
import { callApi } from './api.js'; // Импортируем вашу функцию callApi
import { login } from './auth.js'; // Возможно, вам понадобится функция login для автоматического входа после регистрации


document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('registerForm');
    const messageDiv = document.getElementById('message');

    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault(); // Предотвращаем стандартную отправку формы

        const username = document.getElementById('username').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const re_password = document.getElementById('re_password').value; // Поле для повтора пароля

        messageDiv.textContent = ''; // Очищаем предыдущие сообщения
        messageDiv.className = 'message'; // Сбрасываем классы

        if (password !== re_password) {
            showMessage('error', 'Пароли не совпадают!');
            return;
        }

        try {
            // Предполагаемый эндпоинт регистрации для Djoser
            const registrationData = await callApi('auth/users/', {
                method: 'POST',
                body: {
                    username: username,
                    email: email,
                    password: password,
                    re_password: re_password // Djoser ожидает re_password для подтверждения
                },
                // Заголовок Content-Type уже установлен в getAuthHeaders, но можно указать явно
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            console.log('Registration successful:', registrationData);
            showMessage('success', 'Регистрация прошла успешно! Вы будете перенаправлены на страницу входа.');

            window.location.href = '/login.html';

        } catch (error) {
            console.error('Registration error:', error);
            let errorMessage = 'Ошибка регистрации.';

            // Парсинг ошибок от DRF/Djoser
            try {
                const errorDetails = JSON.parse(error.message.split(': ')[1]); // Попытка получить JSON из сообщения
                if (errorDetails.username) {
                    errorMessage += ` Имя пользователя: ${errorDetails.username.join(', ')}.`;
                }
                if (errorDetails.email) {
                    errorMessage += ` Email: ${errorDetails.email.join(', ')}.`;
                }
                if (errorDetails.password) {
                    errorMessage += ` Пароль: ${errorDetails.password.join(', ')}.`;
                }
                if (errorDetails.non_field_errors) {
                    errorMessage += ` ${errorDetails.non_field_errors.join(', ')}.`;
                }
                if (errorDetails.detail) { // Общий detail-ошибки
                    errorMessage += ` ${errorDetails.detail}.`;
                }
            } catch (e) {
                // Если не удалось распарсить JSON, используем общее сообщение
                errorMessage = error.message;
            }
            showMessage('error', errorMessage);
        }
    });

    function showMessage(type, text) {
        messageDiv.textContent = text;
        messageDiv.classList.add(type);
    }
});

// window.handleGoogleLogin = async (response) => {
//     console.log("Google ID Token:", response.credential);
//     const errorMessageElement = document.getElementById('error-message');
//     if (errorMessageElement) errorMessageElement.style.display = 'none';

//     try {
//         const apiResponse = await callApi('auth/google/', {
//             headers: { 'Content-Type': 'application/json' },
//             method: 'POST',
//             body: JSON.stringify({ access_token: response.credential }),
//         });
        
//         const data = await apiResponse.json();

//         if (data && data.key) {
//             localStorage.setItem('accessToken', data.key);
//         } else if (data && data.access_token) {
//             localStorage.setItem('accessToken', data.access_token);
//         } else {
//             throw new Error('Не удалось получить токен аутентификации от сервера.');
//         }
        
//         window.location.href = '/index.html';
//     } catch (error) {
//         console.error('Ошибка аутентификации через Google:', error);
//         if (errorMessageElement) {
//             errorMessageElement.textContent = `Вход через Google не удался: ${error.message}`;
//             errorMessageElement.style.display = 'block';
//         }
//     }
// };