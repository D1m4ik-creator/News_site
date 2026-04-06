// js/profile.js
import { checkAuthAndRedirect, logout } from './auth.js';

// Дефолтная аватарка. Путь к ней
const defaultAvatar = 'https://storage.yandexcloud.net/my-project-avatars/admin.jpg';
const newsWebSocket = new WebSocket('ws://localhost:8000/ws/profile/');

// Загрузка данных профиля и избранных статей
async function loadProfileAndFavorites() {
    try {
        const response = await fetch('http://localhost:8000/api/v1/profile/', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            if (response.status === 401) {
                alert('Сессия истекла. Войдите снова.');
                logout();
                return;
            }
            const text = await response.text().catch(() => 'Не удалось получить тело ответа');
            console.error('Ошибка при загрузке профиля', response.status, text);
            throw new Error('Ошибка загрузки профиля');
        }

        const data = await response.json();

        // Заполняем данные профиля
        document.getElementById('profile-username').textContent = data.username;
        // Устанавливаем аватар, если он есть, иначе - дефолтный
        document.getElementById('avatar-preview').src = data.image || defaultAvatar;

        // Заполняем список избранных статей
        updateFavoritesList(data.favorite_of_News);

    } catch (error) {
        console.error(error);
        alert('Не удалось загрузить профиль. Проверьте консоль для деталей.');
    }
}

// Отдельная функция для обновления списка избранных статей
function updateFavoritesList(articles) {
    const favoritesList = document.getElementById('favorites-list');
    favoritesList.innerHTML = ''; // Очищаем список перед заполнением

    if (articles && articles.length > 0) {
        articles.forEach(article => {
            const li = document.createElement('li');
            li.innerHTML = `<h3><a href="article-detail.html?id=${article.id}" class="article-link">${article.title}</a></h3>`;
            favoritesList.appendChild(li);
        });
    } else {
        favoritesList.innerHTML = '<li>Нет избранных статей</li>';
    }
}



// --- Логика для формы аватара ---
document.getElementById('change-avatar-button').addEventListener('click', () => {
    document.getElementById('avatar-form').style.display = 'block';
    document.getElementById('change-avatar-button').style.display = 'none';
});

document.getElementById('cancel-avatar-button').addEventListener('click', () => {
    document.getElementById('avatar-form').style.display = 'none';
    document.getElementById('change-avatar-button').style.display = 'block';
    document.getElementById('avatar-input').value = null;
});

document.getElementById('avatar-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const fileInput = document.getElementById('avatar-input');
    const file = fileInput.files[0];

    if (!file) {
        alert("Выберите файл!");
        return;
    }

    const formData = new FormData();
    formData.append('image', file);

    try {
        const response = await fetch('http://localhost:8000/api/v1/profile/', {
             method: 'POST',
             headers: {
                 'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
             },
             body: formData
        });

        if (!response.ok) {
            const errorText = await response.text().catch(() => 'Не удалось получить тело ответа');
            console.error('Ошибка загрузки аватара', response.status, errorText);
            throw new Error('Ошибка загрузки');
        }

        const data = await response.json();
        const avatarPreview = document.getElementById('avatar-preview');

        if (data.image_url) {
            avatarPreview.src = data.image_url;
            alert("Аватар обновлён!");
            document.getElementById('avatar-form').style.display = 'none';
            document.getElementById('change-avatar-button').style.display = 'block';
        }

    } catch (err) {
        console.error(err);
        alert("Ошибка при загрузке аватара");
    }
});

// Проверка авторизации и запуск загрузки профиля
checkAuthAndRedirect(loadProfileAndFavorites);


// Обработка WebSocket-сообщений
newsWebSocket.onmessage = function(e) {
    const data = JSON.parse(e.data);
    console.log(data.message); // Выводит "Новая статья была добавлена!"
    
    // Здесь вы вызываете функцию для обновления списка статей
    loadProfileAndFavorites(); 
};

newsWebSocket.onclose = function(e) {
    console.log('Соединение WebSocket закрыто.');
};

newsWebSocket.onerror = function(e) {
    console.error('Ошибка WebSocket:', e);
};

document.getElementById('logout-button').addEventListener('click', logout);