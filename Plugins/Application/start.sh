#!/bin/bash

: "${ZAP_API_KEY:?ZAP_API_KEY environment variable must be set}"

./ZAP_2.16.0/zap.sh -daemon -port 8080 -config api.key="$ZAP_API_KEY" -config ajaxSpider.browserId=firefoxBiDi -config selenium.firefoxDriver=firefoxBiDi -config selenium.chromeDriver=chrome > /app/zap.log 2>&1 &

echo "Waiting for 35 seconds for ZAP to initialize..."
sleep 35

python3 /app/run.py
