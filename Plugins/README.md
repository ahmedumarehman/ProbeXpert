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

# For OpenVas Scan
docker run -t -p 8003:8003 --privileged --workdir /usr --name kali-openvas openvas /bin/bash -c "./start_openvas.sh"
<br />
### http://192.168.18.102:8003/api/initiate-scan
<br />
{
  "target": "nu.edu.pk",
  "ports": "Shallow",
  "target_name": "1",
  "task_name": "1"
}
<br />
{
  "target": "nu.edu.pk",
  "ports": "Deep",
  "target_name": "1",
  "task_name": "1"
}
<br />
{
    "targets": ["nu.edu.pk", "isb.nu.edu.pk", "flexstudent.nu.edu.pk", "slate.nu.edu.pk"],
    "ports": "Deep",
    "task_name": "MultiHostScan",
    "target_name": "MultiHostTarget"
}
<br />
{
  "target": "nu.edu.pk",
  "ports": "1-1024",
  "target_name": "1",
  "task_name": "1"
}
<br />

### http://192.168.18.102:8003/api/list-scans

<br />

### http://192.168.18.102:8003/api/export-csv-report

<br />
{
  "report_id": "cf19d446-fde8-479b-a1e5-22fe796e13a1"
}

### http://192.168.18.102:8003/api/get-progress

<br />
{
  "Task_id": "e0f788c3-90b0-4682-b664-a6d203f09aa3"
}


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
