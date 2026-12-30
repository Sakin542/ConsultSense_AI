# Production web server: the built React app, with /api passed to PHP-FPM.
FROM node:22-alpine AS build
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend .
# Same origin as the site, so the session cookie needs no cross-site setting.
RUN VITE_API_URL=/api/v1 npm run build

FROM nginx:1.27-alpine
COPY docker/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /srv/web
