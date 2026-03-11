FROM kalilinux/kali-rolling

# Ensure noninteractive frontend.
RUN echo 'debconf debconf/frontend select Noninteractive' | debconf-set-selections

# Overwrite the default sources list to use the official and stable mirror.
RUN echo "deb http://http.kali.org/kali kali-rolling main contrib non-free" > /etc/apt/sources.list

# Optionally, remove any extra sources that might reference other mirrors.
RUN rm -rf /etc/apt/sources.list.d/*


WORKDIR /usr

COPY requirements.txt /usr/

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
RUN sed -i 's/\r//' /docker-entrypoint.sh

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

USER root
#---------------------------------------

EXPOSE 8003 9392 443

ENTRYPOINT ["/docker-entrypoint.sh"]
