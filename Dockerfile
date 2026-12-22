# Portable static deploy: docker build -t trueotd . && docker run -p 8080:80 trueotd
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile && pnpm build
FROM nginx:alpine
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
