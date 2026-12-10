import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { readConfig, run } from "../scripts/dora/cli.mjs";

const NOW = Date.parse("2026-12-10T12:00:00Z");
const routes = {
  "/deployments?environment=github-pages&per_page=100&page=1": [],
  "/issues?labels=incident&state=all&per_page=100&page=1": [],
};
const fetchImpl = async (url) => {
  const path = url.replace("https://api.github.com/repos/o/r", "");
  return { ok: true, status: 200, json: async () => routes[path] };
};

describe("readConfig", () => {
  it("기본값을 채운다", () => {
    assert.deepEqual(readConfig({ REPO: "o/r", GITHUB_TOKEN: "t" }), {
      repo: "o/r",
      token: "t",
      windowDays: 30,
      environment: "github-pages",
      outDir: "metrics",
      summaryPath: undefined,
    });
  });

  it("필수 값이 없으면 던진다", () => {
    assert.throws(() => readConfig({ REPO: "o/r" }), /REPO and GITHUB_TOKEN must be set/);
  });
});

describe("run", () => {
  const setup = () => {
    const outDir = join(mkdtempSync(join(tmpdir(), "dora-run-")), "out");
    return { ...readConfig({ REPO: "o/r", GITHUB_TOKEN: "t", OUT_DIR: outDir }), outDir };
  };

  it("보고서와 기록을 쓰고 지표를 로그로 남긴다", async () => {
    const config = setup();
    const logs = [];
    const { report, history } = await run(config, { fetchImpl, now: NOW, log: (m) => logs.push(m) });
    assert.equal(report.metrics.deploymentFrequency.total, 0);
    assert.equal(history.length, 1);
    assert.deepEqual(JSON.parse(readFileSync(join(config.outDir, "dora.json"), "utf8")), report);
    assert.deepEqual(JSON.parse(logs[0]), report.metrics);
  });

  it("기존 기록 파일이 깨져 있으면 새로 시작한다", async () => {
    const config = setup();
    await mkdir(config.outDir, { recursive: true });
    writeFileSync(join(config.outDir, "dora-history.json"), "{not json");
    const { history } = await run(config, { fetchImpl, now: NOW, log: () => {} });
    assert.equal(history.length, 1);
  });

  it("Step Summary 경로가 있으면 요약을 덧붙인다", async () => {
    const config = setup();
    const summaryPath = join(config.outDir, "..", "summary.md");
    writeFileSync(summaryPath, "");
    await run({ ...config, summaryPath }, { fetchImpl, now: NOW, log: () => {} });
    assert.match(readFileSync(summaryPath, "utf8"), /DORA/);
  });
});
