FROM python:3.11-slim

# LightGBM requires libgomp1 on Linux
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend ./backend
COPY HomeCreditProject/predict_model.py ./HomeCreditProject/predict_model.py
COPY HomeCreditProject/models ./HomeCreditProject/models
COPY HomeCreditProject/artifacts ./HomeCreditProject/artifacts

ENV PORT=7860
EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port ${PORT:-7860}"]

