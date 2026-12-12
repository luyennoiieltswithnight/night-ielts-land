FROM python:3.12-slim
RUN useradd -m -u 1000 user
WORKDIR /app
RUN pip install --no-cache-dir kokoro-onnx==0.6.1 numpy lameenc fastapi "uvicorn[standard]" huggingface_hub google-auth requests cachecontrol
RUN python -c "import urllib.request as u; b='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'; [u.urlretrieve(b + f, '/app/' + f) for f in ('kokoro-v1.0.onnx', 'voices-v1.0.bin')]"
COPY --chown=user app.py /app/app.py
USER user
ENV OMP_NUM_THREADS=2 HF_HOME=/tmp/hf KOKORO_MODEL=/app/kokoro-v1.0.onnx KOKORO_VOICES=/app/voices-v1.0.bin
EXPOSE 7860
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "7860"]
