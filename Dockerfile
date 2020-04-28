FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-fund --no-audit && npm cache clean --force

COPY . .
RUN mkdir -p upload && chown node:node upload

USER node
EXPOSE 3000
CMD ["node", "server.js"]
