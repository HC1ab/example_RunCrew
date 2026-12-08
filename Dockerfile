# DORA 지표 수집 CLI 이미지 (ghcr.io/hc1ab/runcrew-dora-metrics)
# 사용: docker run --rm -e REPO=owner/repo -e GITHUB_TOKEN=... -v "$PWD/out:/out" ghcr.io/hc1ab/runcrew-dora-metrics
FROM node:22-alpine

WORKDIR /app

# shortcut: 런타임 의존성이 없어 npm install을 생략한다. dependencies가 생기면 package*.json 복사 + npm ci --omit=dev 추가
COPY scripts/dora-metrics.mjs scripts/dora-metrics.mjs
COPY scripts/dora/ scripts/dora/
COPY package.json LICENSE ./

# 결과는 /out에 저장한다. 루트가 아닌 node 사용자로 실행
RUN mkdir -p /out && chown node:node /out
USER node
ENV NODE_ENV=production \
    OUT_DIR=/out

ENTRYPOINT ["node", "scripts/dora-metrics.mjs"]
