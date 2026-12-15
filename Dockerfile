FROM alpine:3.22 AS samples
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY scripts/generate-media.sh scripts/generate-media.sh
RUN sh scripts/generate-media.sh

FROM node:22-alpine AS vendor
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund && mkdir -p /vendor && cp node_modules/hls.js/dist/hls.min.js /vendor/hls.min.js && cp node_modules/dashjs/dist/dash.all.min.js /vendor/dash.all.min.js

FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node public ./public
COPY --from=vendor --chown=node:node /vendor ./public/vendor
COPY --from=vendor --chown=node:node /app/node_modules ./node_modules
COPY --from=samples --chown=node:node /app/media ./media
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production PORT=3000 SHOW_DEMO=0 STATE_FILE=/app/data/fastload.json MOVIDY_SYNC=1 MOVIDY_CACHE_FILE=/app/data/movidy-index.json
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","src/server.mjs"]
