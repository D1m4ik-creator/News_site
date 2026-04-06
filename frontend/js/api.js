const API_BASE_URL = 'http://localhost:8000/api/v1';

function getAuthHeaders() {
    const accessToken = localStorage.getItem('accessToken');
    const headers = new Headers();
    if (accessToken) {
        // Проверяем, есть ли у токена уже префикс "Bearer "
        if (accessToken.startsWith('Bearer ')) {
            // Если да, используем его как есть
            headers.append('Authorization', accessToken);
        } else {
            // Если нет, добавляем префикс "Bearer "
            headers.append('Authorization', `Bearer ${accessToken}`);
        }
    }
    return headers;
}

async function handleApiResponse(response) {
    // Если статус 204 (No Content) или тело пустое, возвращаем null, так как парсить нечего.
    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    // Клонируем ответ, чтобы иметь возможность прочитать его текст
    // и, если нужно, распарсить как JSON. Это предотвращает ошибку
    // "body already used" при попытке прочитать его дважды.
    const responseClone = response.clone();

    // Пытаемся прочитать ответ как текст
    let responseText;
    try {
        responseText = await responseClone.text();
    } catch (e) {
        // Если не удалось прочитать как текст, значит, возможно, тело было пустым
        // или произошла другая ошибка чтения. Обрабатываем как пустой ответ.
        console.warn("Failed to read response body as text. It might be empty or malformed.", e);
        if (!response.ok) {
            throw new Error(`API Error ${response.status}: ${response.statusText}`);
        }
        return null; // Успешный ответ без тела
    }

    // Если ответ не успешный (например, 4xx, 5xx)
    if (!response.ok) {
        let errorData = { detail: 'Неизвестная ошибка API.' };
        try {
            // Пытаемся распарсить текст как JSON для получения детальной ошибки
            if (responseText) { // Проверяем, что текст не пустой
                errorData = JSON.parse(responseText);
            }
        } catch (e) {
            // Если JSON невалиден, используем весь текст как часть ошибки
            console.error("Failed to parse error response as JSON:", responseText, e);
            errorData = { detail: `Не удалось распарсить ответ как JSON: ${responseText}` };
        }
        // Выбрасываем ошибку с деталями ответа сервера
        throw new Error(`API Error ${response.status}: ${errorData.detail || response.statusText}`);
    }

    // Если ответ успешный и есть текст, парсим его как JSON
    try {
        return JSON.parse(responseText);
    } catch (e) {
        // Если успешный ответ не является валидным JSON, это также ошибка.
        console.error("Failed to parse successful response as JSON:", responseText, e);
        throw new Error(`Invalid JSON response from API: ${responseText}`);
    }
}


async function callApi(endpoint, options = {}) {
    let urlToFetch;

    if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
        urlToFetch = endpoint;
    } else {
        urlToFetch = `${API_BASE_URL}/${endpoint}`;
    }

    // Создаем копию заголовков для этого конкретного запроса
    const requestHeaders = getAuthHeaders();
    let body = options.body;
    let finalBody = body;

    // Сначала проверяем, является ли тело запроса файлом (Blob/FormData)
    if (body instanceof Blob) {
        // Оборачиваем Blob в FormData, чтобы Django мог его обработать через request.FILES
        const formData = new FormData();
        formData.append('audio_file', body, 'audio.webm'); // 'audio_file' - это имя поля на бэкенде
        finalBody = formData;
        // ВНИМАНИЕ: Заголовок Content-Type для FormData не добавляется.
        // Браузер установит его автоматически на 'multipart/form-data'.
    } else if (body instanceof FormData) {
        // Если тело уже FormData, ничего не делаем.
        finalBody = body;
    } else if (body !== undefined && body !== null) {
        // Если это не файл, предполагаем, что это JSON-объект.
        requestHeaders.append('Content-Type', 'application/json');
        finalBody = JSON.stringify(body);
    }
    // Если body == null/undefined, ничего не делаем.

    // Объединяем пользовательские заголовки из options.headers с нашими
    
    if (options.headers) {
        for (const [key, value] of Object.entries(options.headers)) {
            requestHeaders.set(key, value);
        }
    }
    try {
        const response = await fetch(urlToFetch, {
            // Переносим все опции, кроме headers и body, чтобы избежать конфликтов
            ...options,
            headers: requestHeaders,
            body: finalBody,
        });

        return await handleApiResponse(response);

    } catch (error) {
        console.error('Ошибка вызова API:', error);
        throw error;
    }
}

// --- Экспорт функций ---
export { API_BASE_URL, callApi };