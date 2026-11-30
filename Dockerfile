FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Runtime: the Node server (no dependencies) serves dist/ and the shared SQLite database API.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=80 \
    INGRESS_PORT=8099 \
    DB_PATH=/data/courses.db \
    STATIC_DIR=/app/dist
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
EXPOSE 80 8099
CMD ["node", "--disable-warning=ExperimentalWarning", "dist-server/index.js"]
