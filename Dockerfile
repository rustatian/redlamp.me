# syntax=docker/dockerfile:1

FROM docker.io/library/golang:1.27.4-bookworm AS go-builder
WORKDIR /src/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/migrate ./cmd/migrate

FROM docker.io/oven/bun:1.4.4-slim AS web-builder
WORKDIR /src
COPY --from=go-builder /usr/local/go /usr/local/go
COPY --from=go-builder /go/pkg/mod /go/pkg/mod
ENV GOPATH=/go
ENV PATH="/usr/local/go/bin:${PATH}"
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY web ./web
COPY shared ./shared
COPY scripts ./scripts
COPY public ./public
COPY backend ./backend
RUN bun run build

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
