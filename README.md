# REST Training

Небольшой pet-проект: Django REST backend + статический frontend (Nginx), Postgres, Redis и Celery.

## Быстрый запуск

### 1) Требования
- Docker Desktop (или Docker Engine + Compose v2)

### 2) Проверка `docker-compose.yml`
Перед запуском проверьте два момента в `docker-compose.yml`:
- сервис `elasticsearch` должен быть на одном уровне с `backend`, `frontend`, `worker` (внутрь `frontend` его вкладывать нельзя);
- `backend.environment.DATABASE_USER` должен совпадать с пользователем Postgres (по умолчанию здесь используется `postgres`).

### 3) Запуск
```bash
docker compose up --build -d
```

### 4) Применить миграции
```bash
docker compose exec backend python manage.py migrate
```

### 5) Открыть проект
- Frontend: http://localhost:5000
- API: http://localhost:8000/api/v1/
- Swagger: http://localhost:8000/swagger/

## Полезные команды

Остановить контейнеры:
```bash
docker compose down
```

Остановить и удалить тома (полная очистка БД):
```bash
docker compose down -v
```
