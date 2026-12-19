FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1 HF_HOME=/app/cache OMP_NUM_THREADS=2 THREADS=2
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# Tải sẵn model lúc build -> máy khởi động không phải tải lại
RUN mkdir -p /app/cache && python -c "from faster_whisper import WhisperModel; WhisperModel('large-v3-turbo', device='cpu', compute_type='int8'); WhisperModel('distil-large-v3', device='cpu', compute_type='int8')" && chmod -R 777 /app/cache
COPY app.py .
RUN useradd -m -u 1000 user && chown -R user /app
USER user
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "7860", "--workers", "1"]
