#!/bin/bash
./ZAP_2.16.0/zap.sh -daemon -port 8080 -config api.key=gh80ek7vjim7ev6duk5md20vsj -config ajaxSpider.browserId=firefoxBiDi -config selenium.firefoxDriver=firefoxBiDi -config selenium.chromeDriver=chrome > /app/zap.log 2>&1 &

echo "Waiting for 35 seconds for ZAP to initialize..."
sleep 35

python3 /app/run.py
