import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatAuditReport } from "../scripts/security/audit-report.mjs";

const vulnerable = {
  metadata: { vulnerabilities: { critical: 1, high: 0, moderate: 0, low: 1, info: 0 }, dependencies: { total: 80 } },
  vulnerabilities: {
    minimatch: {
      name: "minimatch", severity: "low", isDirect: false, range: "11.0.6 - 11.0.9", fixAvailable: true,
      via: [{ title: "Proto Key Bypasses Cache", url: "https://github.com/advisories/GHSA-3924-r96c-gp9w" }],
    },
    "cross-spawn": {
      name: "cross-spawn", severity: "critical", isDirect: false, range: "7.0.0 - 7.1.0", fixAvailable: true,
      via: [{ title: "Command injection | on Windows", url: "https://github.com/advisories/GHSA-ghv9-86vm-4v8m" }],
    },
    eslint: {
      name: "eslint", severity: "low", isDirect: true, range: "*", fixAvailable: { name: "eslint", version: "11.0.0", isSemVerMajor: true },
      via: ["minimatch"],
    },
  },
};

describe("formatAuditReport", () => {
  it("취약점 수를 첫 줄 마커와 total로 전달한다", () => {
    const { total, markdown } = formatAuditReport(vulnerable, { date: "2026-12-08" });
    assert.equal(total, 3);
    assert.match(markdown, /^<!-- vulnerabilities: 3 -->/);
  });

  it("심각도가 높은 순으로 정렬한다", () => {
    const { markdown } = formatAuditReport(vulnerable);
    assert.ok(markdown.indexOf("`cross-spawn`") < markdown.indexOf("`minimatch`"));
  });

  it("advisory 링크와 수정 방법을 표에 넣고, 제목의 | 는 이스케이프한다", () => {
    const { markdown } = formatAuditReport(vulnerable);
    assert.match(markdown, /\[GHSA-ghv9-86vm-4v8m\]\(https:\/\/github.com\/advisories\/GHSA-ghv9-86vm-4v8m\) Command injection \\\| on Windows/);
    assert.match(markdown, /eslint@11.0.0 \(major\)/);
  });

  it("다른 패키지 경유 취약점은 경유 패키지를 표시한다", () => {
    assert.match(formatAuditReport(vulnerable).markdown, /minimatch 경유/);
  });

  it("취약점이 없으면 0과 안내 문구", () => {
    const { total, markdown } = formatAuditReport({ metadata: { vulnerabilities: {} }, vulnerabilities: {} });
    assert.equal(total, 0);
    assert.match(markdown, /알려진 취약점이 없습니다/);
  });
});
