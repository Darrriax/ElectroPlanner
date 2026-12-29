# Build stage
FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_APP_BASE_URL=/api/
ARG VITE_APP_SECRET_KEY=electroplan-dev-secret
ENV VITE_APP_BASE_URL=${VITE_APP_BASE_URL}
ENV VITE_APP_SECRET_KEY=${VITE_APP_SECRET_KEY}
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Serve stage
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
