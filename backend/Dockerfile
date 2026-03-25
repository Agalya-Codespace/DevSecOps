FROM python:3.11-slim

WORKDIR /app

# System deps — curl for healthcheck, build tools for compiled packages
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libpq-dev curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Copy ML training script into container
# (ml/ directory is mounted as a volume in docker-compose,
#  but we bake in the script so it works standalone too)
RUN mkdir -p /app/ml/models

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
