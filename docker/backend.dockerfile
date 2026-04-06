FROM python:3.11.9

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Установка зависимостей
COPY drf/requirements.txt .
RUN pip install --upgrade pip
RUN pip install --no-cache-dir -r requirements.txt 
RUN apt-get update --fix-missing -qq && \
    apt-get install -y ffmpeg libsndfile1 ca-certificates && \
    rm -rf /var/lib/apt/lists/*
RUN ffmpeg -version && ffprobe -version
RUN pip install --no-cache-dir torch torchvision torchaudio
# Копируем исходники
COPY drf/testing/drf-aouth-firebase-adminsdk-fbsvc-b4c5ed1091.json /app/testing/drf-aouth-firebase-adminsdk-fbsvc-b4c5ed1091.json
COPY drf/ .
RUN python manage.py collectstatic --noinput
EXPOSE 8000

CMD ["python", "manage.py", "runserver", "0.0.0.0:8000", "--noreload"]
