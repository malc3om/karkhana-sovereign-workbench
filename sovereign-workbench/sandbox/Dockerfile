# Sandbox image: executes untrusted agent code with no network.
# Build: docker build -t swb-sandbox:latest sandbox/
FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libgomp1 && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir pytest numpy pandas sympy matplotlib

# non-root, no shell niceties, workspace is bind-mounted at /work by the runner
RUN useradd -m sandbox_user
USER sandbox_user
WORKDIR /work

ENTRYPOINT ["python"]
