#!/usr/bin/env node
// DORA 4대 지표 수집 진입점
//
// GitHub API에서 배포·incident를 모아 metrics/dora.json, metrics/dora-history.json을 갱신한다.
// 실행 로직은 ./dora/cli.mjs, 계산은 ./dora/metrics.mjs, API 호출은 ./dora/github.mjs에 있다.
//
// 사용법: REPO=owner/name GITHUB_TOKEN=... node scripts/dora-metrics.mjs

import { readConfig, run } from "./dora/cli.mjs";

try {
  await run(readConfig(process.env));
} catch (err) {
  console.error(err);
  process.exit(1);
}
