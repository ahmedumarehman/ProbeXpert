#!/bin/bash
gvm-setup
gvm-check-setup
gvm-stop
cp gsad.service /lib/systemd/system/gsad.service
systemctl daemon-reload
runuser -u _gvm -- gvmd --user=admin --new-password=NewStrongPassword123
gvm-start 
python3 /usr/app/run.py

# tail -f /dev/null