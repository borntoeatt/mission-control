# Base images are pinned by tag and digest: a rebuild gives the same image until
# someone bumps both on purpose.
FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Compress once here, so nginx does not have to with its 50m CPU limit.
RUN npm run build \
 && find dist -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.svg' -o -name '*.json' \) -exec gzip -9 -k {} + \
 && chmod -R a+rX dist

FROM nginx:1.31.11-alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d/default.conf && mkdir /etc/nginx/templates
COPY --chmod=644 nginx/*.conf /etc/nginx/
COPY --chmod=644 nginx/templates/api-upstream.conf.template /etc/nginx/templates/
COPY --chmod=755 nginx/entrypoint/ /docker-entrypoint.d/
# DEMO_KEY is NASA's public key; set NASA_API_KEY at run time to use another.
# Templates are rendered to /tmp, so a read-only root filesystem works too.
ENV NASA_API_KEY=DEMO_KEY \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_OUTPUT_DIR=/tmp/nginx-conf \
    NGINX_ENVSUBST_FILTER='^(NASA_API_KEY|NGINX_LOCAL_RESOLVERS)$'
COPY --from=build /app/dist /usr/share/nginx/html
# Runs as root by default. Also works with a read-only root filesystem, user 101
# and no capabilities, if /tmp is writable and net.ipv4.ip_unprivileged_port_start=0.
EXPOSE 80
