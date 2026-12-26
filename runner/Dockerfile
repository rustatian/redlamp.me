# syntax=docker/dockerfile:1

FROM ghcr.io/astral-sh/ruff:0.17.8@sha256:49a800f3cfca89f992186078528dc5b8d331c25256b215b598dabcaa982f98fb AS ruff

FROM registry.fedoraproject.org/fedora:45@sha256:e8f557c53f9cf21c1d1ee7a48630a1ab719ce43e3d3685b3c09ece33954eae8e AS deps-builder
COPY runner/requirements.txt /tmp/requirements.txt
RUN dnf install -y --setopt=install_weak_deps=0 python3-pip python3.14 \
    && pip3 install --no-cache-dir --no-compile --python-version 3.14 --require-hashes --only-binary=:all: --target /opt/runner-deps -r /tmp/requirements.txt \
    && python3.14 -m compileall -q /opt/runner-deps \
    && chmod -R a+rX /opt/runner-deps \
    && dnf clean all

FROM registry.fedoraproject.org/fedora-minimal:45@sha256:6f7506893065b70369572a457429ebdd2d95c112d570d8d13d7f512bf03d3468
RUN microdnf install -y --setopt=install_weak_deps=0 python3.14 tini \
    && microdnf clean all \
    && rm -rf /var/cache/dnf /var/lib/dnf/history*

WORKDIR /app
COPY --from=ruff /ruff /usr/local/bin/ruff
COPY --from=deps-builder /opt/runner-deps /opt/runner-deps
COPY content/_lib/constraints.py content/_lib/gen.py /app/
COPY runner/_common.py runner/server.py runner/harness.py runner/compare.py runner/complete.py /app/

RUN mkdir -p /run/runner \
    && chmod 0711 /run/runner \
    && chmod 0755 /tmp /var/tmp \
    && chmod 0555 /app /usr/local/bin/ruff \
    && chmod 0500 /app/server.py \
    && chmod 0555 /app/_common.py /app/harness.py /app/compare.py /app/complete.py /app/constraints.py /app/gen.py

ENV PORT=8080
EXPOSE 8080
# Run tini as PID 1 so orphaned processes are reaped, and run server.py as root so subprocess.Popen drops every child to nobody (65534:65534).
ENTRYPOINT ["/usr/bin/tini", "--", "python3.14", "-I", "/app/server.py"]
