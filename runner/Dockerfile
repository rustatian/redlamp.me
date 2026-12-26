# syntax=docker/dockerfile:1

FROM ghcr.io/astral-sh/ruff:0.17.8@sha256:49a800f3cfca89f992186078528dc5b8d331c25256b215b598dabcaa982f98fb AS ruff

FROM registry.fedoraproject.org/fedora:45 AS deps-builder
COPY runner/requirements.txt /tmp/requirements.txt
RUN dnf install -y --setopt=install_weak_deps=0 python3-pip \
    && pip3 install --no-cache-dir --require-hashes --only-binary=:all: --target /opt/runner-deps -r /tmp/requirements.txt \
    && chmod -R a+rX /opt/runner-deps \
    && dnf clean all

FROM registry.fedoraproject.org/fedora-minimal:45
RUN microdnf install -y --setopt=install_weak_deps=0 python3.14 \
    && microdnf clean all \
    && rm -rf /var/cache/dnf /var/lib/dnf/history*

WORKDIR /app
COPY --from=ruff /ruff /usr/local/bin/ruff
COPY --from=deps-builder /opt/runner-deps /opt/runner-deps
COPY content/_lib/constraints.py content/_lib/gen.py /app/
COPY runner/server.py runner/harness.py runner/compare.py runner/complete.py /app/

RUN chmod 0555 /app /usr/local/bin/ruff \
    && chmod 0500 /app/server.py \
    && chmod 0555 /app/harness.py /app/compare.py /app/complete.py /app/constraints.py /app/gen.py

ENV PORT=8080
EXPOSE 8080
# Run server.py as root so subprocess.Popen drops every child to nobody (65534:65534).
ENTRYPOINT ["python3.14", "-I", "/app/server.py"]
