// DORA 수집 CLI 로직. 환경 변수 읽기·파일 쓰기를 한곳에 모으고, fetch·시간·출력은 주입할 수 있게 했다.
import { appendFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";

import { collectDeployments, collectIncidents, createClient } from "./github.mjs";
import { appendHistory, computeReport, formatSummary } from "./metrics.mjs";

export function readConfig(env) {
  if (!env.REPO || !env.GITHUB_TOKEN) throw new Error("REPO and GITHUB_TOKEN must be set");
  return {
    repo: env.REPO,
    token: env.GITHUB_TOKEN,
    windowDays: Number(env.WINDOW_DAYS ?? 30),
    environment: env.DEPLOY_ENVIRONMENT ?? "github-pages",
    outDir: env.OUT_DIR ?? "metrics",
    summaryPath: env.GITHUB_STEP_SUMMARY,
  };
}

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    // 파일이 없거나 깨졌으면 새로 시작한다
    return fallback;
  }
}

const toJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

export async function run(config, { fetchImpl = fetch, now = Date.now(), log = console.log } = {}) {
  const client = createClient({ repo: config.repo, token: config.token, fetchImpl });
  const [deployments, incidents] = await Promise.all([
    collectDeployments(client, config.environment),
    collectIncidents(client),
  ]);

  const report = computeReport({ repository: config.repo, deployments, incidents, now, windowDays: config.windowDays });
  const historyPath = `${config.outDir}/dora-history.json`;
  const history = appendHistory(await readJson(historyPath, []), report);

  await mkdir(config.outDir, { recursive: true });
  await writeFile(`${config.outDir}/dora.json`, toJson(report));
  await writeFile(historyPath, toJson(history));

  if (config.summaryPath) appendFileSync(config.summaryPath, formatSummary(report));
  log(JSON.stringify(report.metrics, null, 2));
  return { report, history };
}
