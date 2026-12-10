import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DAY,
  HOUR,
  appendHistory,
  computeReport,
  formatSummary,
  hoursBetween,
  isMetricsCommit,
  leadTimesFor,
  levels,
  mean,
  nextLevel,
  median,
  round,
  weeklySeries,
} from "../scripts/dora/metrics.mjs";

const NOW = Date.parse("2026-11-14T00:00:00Z");
const iso = (offsetMs) => new Date(NOW + offsetMs).toISOString();

describe("기본 통계 함수", () => {
  it("median: 홀수 개는 가운데 값", () => {
    assert.equal(median([5, 1, 3]), 3);
  });

  it("median: 짝수 개는 가운데 두 값의 평균", () => {
    assert.equal(median([4, 1, 3, 2]), 2.5);
  });

  it("median: 빈 배열은 null", () => {
    assert.equal(median([]), null);
  });

  it("median: 입력 배열을 바꾸지 않는다", () => {
    const values = [3, 1, 2];
    median(values);
    assert.deepEqual(values, [3, 1, 2]);
  });

  it("mean: 평균, 빈 배열은 null", () => {
    assert.equal(mean([1, 2, 3]), 2);
    assert.equal(mean([]), null);
  });

  it("round: 자릿수 반올림, null/undefined는 null", () => {
    assert.equal(round(1.23456), 1.23);
    assert.equal(round(0.33333, 4), 0.3333);
    assert.equal(round(null), null);
    assert.equal(round(undefined), null);
  });

  it("hoursBetween: 두 시각 사이의 시간", () => {
    assert.equal(hoursBetween(iso(0), iso(90 * 60 * 1000)), 1.5);
  });
});

const commit = (message, date = iso(0), name = "dev") => ({ commit: { message, author: { name, date } } });

describe("isMetricsCommit", () => {
  it("chore(metrics): 커밋은 지표 갱신 커밋", () => {
    assert.equal(isMetricsCommit(commit("chore(metrics): update DORA metrics", iso(0), "github-actions[bot]")), true);
  });

  it("Dependabot 커밋은 실제 변경이므로 제외 대상이 아님", () => {
    assert.equal(isMetricsCommit(commit("chore(deps): bump eslint from 10.15.0 to 10.16.0", iso(0), "dependabot[bot]")), false);
  });

  it("사람이 작성한 커밋은 지표 갱신 커밋이 아님", () => {
    assert.equal(isMetricsCommit(commit("feat: add group run")), false);
  });

  it("메시지가 없어도 오류 없이 false", () => {
    assert.equal(isMetricsCommit({}), false);
  });
});

describe("leadTimesFor", () => {
  it("지표 갱신 커밋만 빼고 커밋별 리드 타임을 계산한다", () => {
    const commits = [
      commit("feat: add dashboard", iso(-2 * HOUR)),
      commit("chore(metrics): update DORA metrics", iso(-1 * HOUR), "github-actions[bot]"),
      commit("chore(deps): bump globals", iso(-4 * HOUR), "dependabot[bot]"),
    ];
    assert.deepEqual(leadTimesFor(commits, iso(0)), [2, 4]);
  });
});

describe("levels (DORA 성과 등급)", () => {
  it("Deployment Frequency: 주당 배포 횟수 기준", () => {
    assert.equal(levels.deploymentFrequency(7), "Elite");
    assert.equal(levels.deploymentFrequency(1), "High");
    assert.equal(levels.deploymentFrequency(0.25), "Medium");
    assert.equal(levels.deploymentFrequency(0.1), "Low");
  });

  it("Lead Time: 하루 / 일주일 / 한 달 경계", () => {
    assert.equal(levels.leadTime(23.9), "Elite");
    assert.equal(levels.leadTime(24), "High");
    assert.equal(levels.leadTime(168), "Medium");
    assert.equal(levels.leadTime(720), "Low");
    assert.equal(levels.leadTime(null), null);
  });

  it("Change Failure Rate: 5% / 10% / 15% 경계", () => {
    assert.equal(levels.changeFailureRate(0.05), "Elite");
    assert.equal(levels.changeFailureRate(0.1), "High");
    assert.equal(levels.changeFailureRate(0.15), "Medium");
    assert.equal(levels.changeFailureRate(0.5), "Low");
    assert.equal(levels.changeFailureRate(null), null);
  });

  it("MTTR: 1시간 / 하루 / 일주일 경계", () => {
    assert.equal(levels.mttr(0.5), "Elite");
    assert.equal(levels.mttr(1), "High");
    assert.equal(levels.mttr(24), "Medium");
    assert.equal(levels.mttr(168), "Low");
    assert.equal(levels.mttr(null), null);
  });
});

describe("weeklySeries", () => {
  it("주 단위로 성공/실패 배포를 센다 (오래된 주부터)", () => {
    const deployments = [
      { finishedAt: iso(-1 * DAY), state: "success" },
      { finishedAt: iso(-2 * DAY), state: "failure" },
      { finishedAt: iso(-8 * DAY), state: "success" },
    ];
    const series = weeklySeries(deployments, NOW, 2);
    assert.equal(series.length, 2);
    assert.deepEqual(
      series.map(({ success, failure }) => ({ success, failure })),
      [
        { success: 1, failure: 0 },
        { success: 1, failure: 1 },
      ],
    );
  });

  it("기간 밖의 배포는 세지 않는다", () => {
    const series = weeklySeries([{ finishedAt: iso(-30 * DAY), state: "success" }], NOW, 2);
    assert.equal(series.reduce((sum, w) => sum + w.success, 0), 0);
  });
});

describe("computeReport", () => {
  const deployments = [
    { id: 1, sha: "a", finishedAt: iso(-10 * DAY), state: "success", leadTimesHours: [1, 3], leadTimeHours: 2 },
    { id: 2, sha: "b", finishedAt: iso(-5 * DAY), state: "failure" },
    { id: 3, sha: "c", finishedAt: iso(-1 * DAY), state: "success", leadTimesHours: [5], leadTimeHours: 5 },
    { id: 4, sha: "old", finishedAt: iso(-60 * DAY), state: "success", leadTimesHours: [100], leadTimeHours: 100 },
  ];
  const incidents = [
    { number: 10, createdAt: iso(-3 * DAY), closedAt: iso(-3 * DAY + 2 * HOUR), recoveryHours: 2 },
    { number: 11, createdAt: iso(-2 * DAY), closedAt: null, recoveryHours: null },
    { number: 12, createdAt: iso(-90 * DAY), closedAt: iso(-89 * DAY), recoveryHours: 24 },
  ];

  const report = computeReport({ repository: "owner/repo", deployments, incidents, now: NOW, windowDays: 28 });
  const m = report.metrics;

  it("기간(28일) 밖의 배포와 incident는 제외한다", () => {
    assert.equal(report.deployments.length, 3);
    assert.equal(report.incidents.length, 2);
  });

  it("Deployment Frequency: 성공 2회 / 4주 = 주 0.5회", () => {
    assert.equal(m.deploymentFrequency.total, 2);
    assert.equal(m.deploymentFrequency.perWeek, 0.5);
    assert.equal(m.deploymentFrequency.level, "Medium");
  });

  it("Lead Time: 성공 배포의 모든 커밋 리드 타임 중앙값", () => {
    // [1, 3, 5]의 중앙값
    assert.equal(m.leadTime.medianHours, 3);
    assert.equal(m.leadTime.level, "Elite");
  });

  it("Change Failure Rate: (실패 1 + incident 2) / 배포 3, 최대 100%", () => {
    assert.equal(m.changeFailureRate.failedDeployments, 1);
    assert.equal(m.changeFailureRate.incidents, 2);
    assert.equal(m.changeFailureRate.rate, 1);
  });

  it("MTTR: 해결된 incident만 평균", () => {
    assert.equal(m.mttr.resolvedIncidents, 1);
    assert.equal(m.mttr.openIncidents, 1);
    assert.equal(m.mttr.meanHours, 2);
    assert.equal(m.mttr.level, "High");
  });

  it("저장용 배포 목록에는 커밋별 리드 타임 배열을 넣지 않는다", () => {
    assert.ok(report.deployments.every((d) => !("leadTimesHours" in d)));
  });

  it("배포가 없으면 CFR은 null", () => {
    const empty = computeReport({ repository: "o/r", deployments: [], incidents: [], now: NOW, windowDays: 30 });
    assert.equal(empty.metrics.changeFailureRate.rate, null);
    assert.equal(empty.metrics.leadTime.medianHours, null);
    assert.equal(empty.metrics.deploymentFrequency.level, "Low");
  });
});

describe("appendHistory", () => {
  const report = computeReport({ repository: "o/r", deployments: [], incidents: [], now: NOW, windowDays: 30 });

  it("같은 날짜 스냅샷은 덮어쓴다", () => {
    const history = [{ date: "2026-11-14", deploymentsPerWeek: 99 }];
    const next = appendHistory(history, report);
    assert.equal(next.length, 1);
    assert.equal(next[0].deploymentsPerWeek, 0);
  });

  it("최근 limit개만 남긴다", () => {
    const history = Array.from({ length: 5 }, (_, i) => ({ date: `2026-10-0${i + 1}` }));
    const next = appendHistory(history, report, 3);
    assert.deepEqual(next.map((h) => h.date), ["2026-10-04", "2026-10-05", "2026-11-14"]);
  });
});

describe("formatSummary", () => {
  it("값이 없으면 '-'로 표시한다", () => {
    const report = computeReport({ repository: "o/r", deployments: [], incidents: [], now: NOW, windowDays: 30 });
    const summary = formatSummary(report);
    assert.match(summary, /최근 30일/);
    assert.match(summary, /\| Lead Time for Changes \| - \| - \|/);
    assert.match(summary, /\| Change Failure Rate \| - \| - \|/);
  });
});

describe("nextLevel (다음 등급까지 남은 거리)", () => {
  it("배포 빈도는 다음 등급까지 주당 더 필요한 횟수", () => {
    assert.deepEqual(nextLevel("deploymentFrequency", 2.1), { level: "Elite", gap: 4.9, message: "Elite까지 주 4.9회 더 배포" });
    assert.deepEqual(nextLevel("deploymentFrequency", 0), { level: "Medium", gap: 0.25, message: "Medium까지 주 0.25회 더 배포" });
  });

  it("리드 타임·MTTR은 다음 등급 기준보다 짧아지도록 줄여야 하는 시간", () => {
    assert.deepEqual(nextLevel("leadTime", 30), { level: "Elite", gap: 6, message: "Elite까지 6시간 단축" });
    assert.deepEqual(nextLevel("mttr", 2), { level: "Elite", gap: 1, message: "Elite까지 1시간 단축" });
  });

  it("변경 실패율은 줄여야 하는 %p", () => {
    assert.deepEqual(nextLevel("changeFailureRate", 0.08), { level: "Elite", gap: 3, message: "Elite까지 실패율 3%p 감소" });
  });

  it("이미 Elite이거나 값이 없으면 null", () => {
    assert.equal(nextLevel("deploymentFrequency", 9), null);
    assert.equal(nextLevel("leadTime", 0.5), null);
    assert.equal(nextLevel("mttr", null), null);
  });

  it("computeReport가 지표마다 next를 담는다", () => {
    const report = computeReport({ repository: "o/r", deployments: [], incidents: [], now: NOW, windowDays: 30 });
    assert.deepEqual(report.metrics.deploymentFrequency.next, { level: "Medium", gap: 0.25, message: "Medium까지 주 0.25회 더 배포" });
    assert.equal(report.metrics.leadTime.next, null);
  });
});
