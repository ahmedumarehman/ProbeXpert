https://hub.docker.com/repositories/pr0b3xp3rt
# For SubDomains
sudo docker run -d -p 8002:8002 pr0b3xp3rt/subdomains:latest
<br />
### http://192.168.18.102:8002/api/discover-subdomains

raw : json
{
  "url": "nu.edu.pk"
}
<br />

# OpenVAS (deferred)

The OpenVAS plugin source and Docker image/container are retained for later recovery.
OpenVAS is currently disabled in the active application workflow and is not started
by docker-compose.yml or start-all.ps1.

The Handler uses OPENVAS_ENABLED=false by default. Do not enable it until the
original Greenbone service and database have been repaired and verified.

Plugin implementation remains under:
- Plugins/OpenVas/
- Plugins/OpenVas_FP/

# For IP Reputitaion & Dns Health Check

sudo docker run -d -p 8004:8004 pr0b3xp3rt/ip_dns:latest
<br />
### http://192.168.18.102:8004/api/dns-health

{
  "domain": "nu.edu.pk"
}
<br />
### http://192.168.18.102:8004/api/ip-reputation

{
  "domain": "nu.edu.pk"
}


# For Handler

Sudo python3 Handler.py
<br />
### http://192.168.18.102:5000/api/start-scan

{
    "_id": "6755a94b315a6ebc6007e462",
    "target": "nu.edu.pk",
    "ports": "Shallow"
}

<br />
### http://192.168.18.102:5000/api/get-scan-progress
{
    "_id": "6755a94b315a6ebc6007e462",
    "target": "nu.edu.pk"
}


<br />

# For Application Security
sudo docker run -d -p 8002:8002 pr0b3xp3rt/subdomains:latest
<br />
### http://192.168.18.102:8005/api/scan-web-application

{
  "target": "flexstudent.nu.edu.pk"
}

<br />
===================================================================

####  How to run

1. sudo docker run -d -p 8002:8002 pr0b3xp3rt/subdomains:latest
2. i assume openvas is setup & inside the folder run {sudo python3 run.py}
3. sudo docker run -d -p 8004:8004 pr0b3xp3rt/ip_dns:latest
4. Sudo python3 Handler.py
