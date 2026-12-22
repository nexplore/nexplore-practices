# Build environment for the Anthropic OSS scanner (https://github.com/anthropics/oss-scanner).
# The scanner builds this image with the repository root as build context. Network access is only available
# during this build, so every dependency needed to build and test is restored here.
# The Node version must match ng/.nvmrc.
FROM node:26.13.0-bookworm-slim

ENV NX_DAEMON=false \
    NX_NO_CLOUD=true \
    CI=true

RUN apt-get update && apt-get install -y --no-install-recommends git \
    && rm -rf /var/lib/apt/lists/*

# scanner contract: the checkout lives inside the image, at /src
COPY . /src
WORKDIR /src

RUN cd ng && npm ci --no-audit --no-fund && npm run build-all

RUN chmod +x .oss-scanner/practices-test-ng \
    && ln -s /src/.oss-scanner/practices-test-ng /usr/local/bin/practices-test-ng

# A red baseline fails the build, so primary_contact is notified and the auditor never starts from failing tests.
RUN timeout 900 practices-test-ng

CMD ["bash"]
