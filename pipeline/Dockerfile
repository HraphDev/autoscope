FROM python:3.11-slim

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libpq-dev && rm -rf /var/lib/apt/lists/*

COPY requirements.txt requirements-mlops.txt ./
RUN pip install --no-cache-dir -r requirements.txt -r requirements-mlops.txt

COPY src ./src
COPY params.yaml ./
ENV PYTHONPATH=/app

CMD ["python", "-m", "src.data_engineering.pipeline_prefect"]
