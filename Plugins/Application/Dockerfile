FROM python:3.9-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update && \
    apt-get install -y wget openjdk-17-jre-headless apt-utils && \
    rm -rf /var/lib/apt/lists/*

RUN wget https://github.com/zaproxy/zaproxy/releases/download/v2.16.0/ZAP_2.16.0_Linux.tar.gz && \
    tar -xvzf ZAP_2.16.0_Linux.tar.gz && \
    rm ZAP_2.16.0_Linux.tar.gz

WORKDIR /app
COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

COPY . /app/

RUN chmod +x /app/start.sh
RUN sed -i 's/\r//' start.sh

COPY zap.sh /app/ZAP_2.16.0/zap.sh
RUN sed -i 's/\r//' /app/ZAP_2.16.0/zap.sh
RUN chmod +x /app/ZAP_2.16.0/zap.sh

EXPOSE 8005

CMD ["/app/start.sh"]
