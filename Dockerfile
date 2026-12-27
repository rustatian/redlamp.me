# syntax=docker/dockerfile:1

FROM docker.io/library/golang:1.27.5-bookworm AS sitegen-builder
WORKDIR /src/backend
COPY backend/go.mod backend/go.sum ./
COPY backend/cmd/sitegen ./cmd/sitegen
COPY backend/internal/site ./internal/site
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/sitegen ./cmd/sitegen

FROM registry.fedoraproject.org/fedora:45@sha256:e8f557c53f9cf21c1d1ee7a48630a1ab719ce43e3d3685b3c09ece33954eae8e AS app-builder
RUN dnf install -y --setopt=install_weak_deps=0 nodejs26 nodejs26-bin nodejs26-npm nodejs26-npm-bin \
    && dnf clean all
WORKDIR /src
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc ./
COPY server/package.json ./server/package.json
RUN pm="$(node -p 'const pm = require("./package.json").packageManager; if (!/^pnpm@\d+\.\d+\.\d+$/.test(pm)) throw new Error("invalid packageManager"); pm')" \
    && npm install -g --ignore-scripts --no-audit --no-fund "${pm}"
RUN pnpm install --frozen-lockfile
COPY --from=sitegen-builder /out/sitegen /usr/local/bin/sitegen
COPY tsconfig.json ./
COPY web ./web
COPY shared ./shared
COPY scripts ./scripts
COPY public ./public
COPY server ./server
RUN SITEGEN_BIN=/usr/local/bin/sitegen pnpm run build \
    && pnpm --filter server deploy --prod /out/server

FROM registry.fedoraproject.org/fedora-minimal:45@sha256:6f7506893065b70369572a457429ebdd2d95c112d570d8d13d7f512bf03d3468
RUN microdnf install -y --setopt=install_weak_deps=0 nodejs26 nodejs26-bin tini \
    && microdnf clean all \
    && rm -rf /var/cache/dnf /var/lib/dnf/history*

WORKDIR /srv
COPY --from=app-builder /out/server/node_modules /srv/server/node_modules
COPY --from=app-builder /src/server/dist/ /srv/server/
COPY --from=app-builder /src/server/migrations /srv/server/migrations
COPY --from=app-builder /src/dist /srv/dist
COPY content /srv/content

# Provide /srv/migrate shim so Cloud Run Job works both before and after Terraform command cutover.
RUN printf '#!/bin/sh\nexec /usr/bin/node /srv/server/migrate.mjs "$@"\n' > /srv/migrate \
    && chmod 0555 /srv/migrate \
    && chmod -R a+rX /srv

ENV SITE_DIR=/srv/dist
ENV CONTENT_DIR=/srv/content
ENV PORT=8080
ENV NODE_ENV=production
USER 65534:65534
EXPOSE 8080
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/bin/node", "/srv/server/index.mjs"]
