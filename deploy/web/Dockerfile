# The `web` component of vps.yaml: the static site (the Astro build), served by nginx-unprivileged
# (uid 101) on 8080. Built from the repository root (vps.yaml: build.context ".") by deploy-actions'
# vps-deploy.yml.
#
# The build stage: Node (pinned below), NODE_ENV=production, npm ci with the dev dependencies (Astro is
# one), `npm run build` (astro check, astro build into dist/) with the public telemetry endpoint
# baked in, then the inline-code guard over that same dist/: an image whose pages the
# Content-Security-Policy would break doesn't build.
FROM docker.io/library/node:26.15.1-trixie-slim@sha256:a266399daba0040fc86e4be2b4f076df939265fe7f924814e71542bba94f9c9c AS build
ENV NODE_ENV=production
# Astro's anonymous telemetry stays off (scripts/astro.mjs sets it as well)
ENV ASTRO_TELEMETRY_DISABLED=1
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY . .
# astro.config.mjs exposes VITE_ variables to the browser code (vite.envPrefix)
ARG VITE_TRACK_ENDPOINT=https://hostettler.io/track
RUN VITE_TRACK_ENDPOINT="$VITE_TRACK_ENDPOINT" npm run build \
 && node scripts/check-inline-code.mjs dist

# The linux/amd64 manifest of nginx-unprivileged 1.31.11-alpine3.24. From nginx/, not nginxinc/: Docker
# Hub's nginxinc/ name stopped at 1.31.7; the same maintainers publish newer builds only under nginx/.
FROM docker.io/nginx/nginx-unprivileged:1.31.11-alpine3.24@sha256:a81619720de704e4b0af5135a0e8fc1ead4de5cdc810492564fc7f646f2725b6
USER root
RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d/default.conf
COPY deploy/web/nginx.conf /etc/nginx/nginx.conf
COPY deploy/web/mime.types /etc/nginx/mime.types
COPY --from=build /src/dist/ /usr/share/nginx/html/
USER 101
EXPOSE 8080
