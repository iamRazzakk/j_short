# Backend (Node + TypeScript) image.
# For now the server runs OUTSIDE Docker; this file is ready for when you
# want to containerize it. Redis/MongoDB come from docker-compose.yml.

# ---------- Build stage ----------
FROM node:20-alpine AS builder
WORKDIR /app

# bcrypt needs build tools for its native addon
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Keep only production dependencies for the runtime stage
RUN npm prune --omit=dev

# ---------- Runtime stage ----------
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY assets ./assets

RUN mkdir -p uploads temp_uploads winston && chown -R node:node /app
USER node

# PORT / SOCKET_PORT come from .env at runtime (docker run --env-file .env)
EXPOSE 6000

CMD ["node", "dist/server.js"]
