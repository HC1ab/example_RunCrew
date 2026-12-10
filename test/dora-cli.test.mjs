// scripts/dora-metrics.mjs 특성화 테스트 (characterization test)
// 테스트가 없던 CLI의 "현재 동작"을 실제 프로세스로 실행해 고정한다. 리팩토링 전후에 똑같이 통과해야 한다.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

const CLI = "scripts/dora-metrics.mjs";
const PRELOAD = new URL("./fixtures/fake-github.mjs", import.meta.url).href;

const routes = {
  "/deployments?environment=github-pages&per_page=100&page=1": [{ id: 1, sha: "s1", created_at: new Date(Date.now() - 3600e3).toISOString() }],
  "/deployments/1/statuses?per_page=100": [{ state: "success", created_at: new Date(Date.now() - 3000e3).toISOString() }],
  "/commits/s1": { sha: "s1", parents: [{ sha: "s0" }] },
  "/compare/s0...s1": {
    commits: [{ sha: "s1", commit: { message: "feat: x", author: { name: "dev", date: new Date(Date.now() - 7200e3).toISOString() } } }],
  },
  "/issues?labels=incident&state=all&per_page=100&page=1": [],
};

function run(env) {
  const dir = mkdtempSync(join(tmpdir(), "dora-cli-"));
  const routesFile = join(dir, "routes.json");
  writeFileSync(routesFile, JSON.stringify(routes));
  const summary = join(dir, "summary.md");
  writeFileSync(summary, "");
  const result = spawnSync(process.execPath, ["--import", PRELOAD, CLI], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, FAKE_GITHUB_ROUTES: routesFile, OUT_DIR: join(dir, "out"), GITHUB_STEP_SUMMARY: summary, ...env },
  });
  return { ...result, dir, summary };
}

describe("dora-metrics CLI (특성화)", () => {
  it("REPO·GITHUB_TOKEN이 없으면 종료 코드 1과 안내 메시지", () => {
    const r = run({});
    assert.equal(r.status, 1);
    assert.match(r.stderr, /REPO and GITHUB_TOKEN must be set/);
  });

  it("dora.json·dora-history.json을 쓰고 지표를 stdout과 Step Summary에 남긴다", () => {
    const r = run({ REPO: "o/r", GITHUB_TOKEN: "t" });
    assert.equal(r.status, 0, r.stderr);

    const report = JSON.parse(readFileSync(join(r.dir, "out", "dora.json"), "utf8"));
    assert.equal(report.repository, "o/r");
    assert.equal(report.windowDays, 30);
    assert.equal(report.metrics.deploymentFrequency.total, 1);
    // 커밋(2시간 전) → 배포 완료(50분 전) = 1.17시간 (소수 둘째 자리 반올림)
    assert.equal(report.metrics.leadTime.medianHours, 1.17);

    const history = JSON.parse(readFileSync(join(r.dir, "out", "dora-history.json"), "utf8"));
    assert.equal(history.length, 1);

    assert.deepEqual(JSON.parse(r.stdout), report.metrics);
    assert.match(readFileSync(r.summary, "utf8"), /DORA/);
  });

  it("WINDOW_DAYS와 DEPLOY_ENVIRONMENT를 환경 변수로 바꿀 수 있다", () => {
    const r = run({ REPO: "o/r", GITHUB_TOKEN: "t", WINDOW_DAYS: "7", DEPLOY_ENVIRONMENT: "nowhere" });
    // 다른 환경은 가짜 API에 경로가 없어 404 → 오류로 종료되는 것까지가 현재 동작
    assert.equal(r.status, 1);
    assert.match(r.stderr, /GitHub API 404/);
  });
});
