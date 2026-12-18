FROM node:24-bookworm-slim
WORKDIR /srv/church
COPY package*.json ./
RUN --mount=type=secret,id=ca,target=/tmp/ca.pem if [ -f /tmp/ca.pem ]; then export NODE_EXTRA_CA_CERTS=/tmp/ca.pem; fi; npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY . .
RUN chmod -R a+rX /srv/church
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DATABASE_PATH=/data/church.sqlite
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
USER node
EXPOSE 3000
CMD ["node", "server.js"]
