FROM kalilinux/kali-rolling

# Ensure noninteractive frontend.
RUN echo 'debconf debconf/frontend select Noninteractive' | debconf-set-selections

# Overwrite the default sources list to use the official and stable mirror.
RUN echo "deb http://http.kali.org/kali kali-rolling main contrib non-free" > /etc/apt/sources.list

# Optionally, remove any extra sources that might reference other mirrors.
RUN rm -rf /etc/apt/sources.list.d/*


WORKDIR /usr

COPY requirements.txt /usr/

# Update package cache and install packages in one RUN command.
# RUN apt update && \ C:\Users\bitlo\Documents\GitHub\FYP-Plugins\OpenVas\Dockerfile
#     apt install -y gvm gvmd dos2unix python3-pip && \
#     pip install --break-system-packages --no-cache-dir -r requirements.txt && \
#     apt autoremove -y && \
#     rm -rf /var/lib/apt/lists/*
RUN apt update && apt install -y --fix-missing \
    gvm \
    gvmd \
    openvas-scanner \
    notus-scanner \
    python3-pip \
    dos2unix \
    lsof \
    ospd-openvas \
    nmap \
    nsis \
    xsltproc \
    openssh-client \
    rsync \
    postgresql \
    redis-server \
    && pip install --break-system-packages --no-cache-dir -r requirements.txt \
    && apt clean \
    && rm -rf /var/lib/apt/lists/*


# Copy entrypoint, gsad.service, and start script.
COPY docker-entrypoint.sh /
COPY gsad.service /usr/
COPY start_openvas.sh /usr/

COPY app /usr/app/app/
COPY .env /usr/app/
COPY config.py /usr/app/
COPY run.py /usr/app/
COPY cli.py /usr/lib/python3/dist-packages/gvmtools/cli.py
COPY redis.conf /etc/redis/redis.conf

# Convert possible Windows CRLF to LF, then make the script executable.
RUN dos2unix /usr/start_openvas.sh && \
    chmod +x /usr/start_openvas.sh

RUN chmod +x /docker-entrypoint.sh


# Copy any extra config.
COPY conf/proxychains.conf /etc/proxychains.conf

#---------------------------------------
RUN mkdir -p /var/lib/gvm \
    /var/lib/openvas \
    /var/lib/notus \
    /var/run/redis-openvas \
    /var/lib/redis \
    /run/gvmd \
    /run/ospd \
    && chown -R _gvm:_gvm /var/lib/gvm \
                          /var/lib/openvas \
                          /var/lib/notus \
                          /var/run/redis-openvas \
                          /var/lib/redis \
                          /run/gvmd \
                          /run/ospd

RUN chown redis:redis /var/run/redis-openvas && \
    chmod 770 /var/run/redis-openvas
RUN chown redis:redis /var/lib/redis && \
    chmod 770 /var/lib/redis            

USER _gvm
RUN greenbone-feed-sync --type GVMD_DATA \
    && greenbone-feed-sync --type SCAP \
    && greenbone-feed-sync --type CERT \
    && greenbone-feed-sync --type NOTUS \
    && greenbone-feed-sync --type NVT
#
# 7) Switch back to root for final steps
#
USER root
#---------------------------------------

EXPOSE 8003 9392 443

# Start systemd-based entrypoint.
ENTRYPOINT ["/docker-entrypoint.sh"]
