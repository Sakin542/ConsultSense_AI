FROM python:3.12-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
RUN useradd --system app && mkdir storage && chown app storage
USER app
EXPOSE 8001
HEALTHCHECK --interval=15s --timeout=3s --start-period=60s \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8001/health', timeout=2)"
# One worker: a retrained model is swapped in memory, and paused reports live in one SQLite file.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
