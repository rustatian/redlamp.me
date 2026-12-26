# syntax=docker/dockerfile:1

FROM docker.io/library/golang:1.27.5-bookworm AS go-builder
WORKDIR /src/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/migrate ./cmd/migrate
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/sitegen ./cmd/sitegen

FROM docker.io/library/node:26-bookworm-slim AS web-builder
ARG PNPM_VERSION=10.34.10
RUN npm install -g "pnpm@${PNPM_VERSION}"
WORKDIR /src
COPY package.json pnpm-lock.yaml .npmrc tsconfig.json ./
RUN pnpm install --frozen-lockfile
COPY --from=go-builder /out/sitegen /usr/local/bin/sitegen
COPY web ./web
COPY shared ./shared
COPY scripts ./scripts
COPY public ./public
RUN SITEGEN_BIN=/usr/local/bin/sitegen pnpm run build

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /srv
COPY --from=go-builder /out/api /srv/api
COPY --from=go-builder /out/migrate /srv/migrate
COPY --from=web-builder /src/dist /srv/dist
ENV SITE_DIR=/srv/dist
ENV PORT=8080
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/srv/api"]
