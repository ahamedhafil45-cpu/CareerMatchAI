# CareerMatch AI — FastAPI + ML Backend Dockerfile
FROM python:3.12-slim

WORKDIR /app

# Install Python dependencies
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy backend code, ML training modules, and serialized models
COPY backend ./backend
COPY ml_training/preprocessing ./ml_training/preprocessing
COPY ml_training/scripts ./ml_training/scripts
COPY ml_training/models ./ml_training/models

# Ensure runtime storage directories exist
RUN mkdir -p /app/backend/storage/resumes

ENV PYTHONUNBUFFERED=1
ENV PORT=8000

EXPOSE 8000

CMD ["sh", "-c", "uvicorn backend.app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
