#!/usr/bin/env node
// `npm audit --json` 결과를 이슈·Job Summary용 마크다운 보고서로 바꾼다.
//
// 사용법: npm audit --json > audit.json; node scripts/security/audit-report.mjs audit.json > report.md
// 종료 코드는 항상 0 (취약점 유무는 첫 줄 "<!-- vulnerabilities: N -->"로 전달)

import { readFileSync } from "node:fs";

const SEVERITIES = ["critical", "high", "moderate", "low", "info"];
const ICON = { critical: "🟥", high: "🟧", moderate: "🟨", low: "🟦", info: "⬜" };

// via에는 advisory 객체 또는 "이 패키지 때문에 취약하다"는 다른 패키지 이름(문자열)이 섞여 있다
function advisories(vuln) {
  return vuln.via.filter((v) => typeof v === "object");
}

function fixText(fix) {
  if (fix === true) return "`npm audit fix`";
  if (fix && typeof fix === "object") return `${fix.name}@${fix.version}${fix.isSemVerMajor ? " (major)" : ""}`;
  return "없음";
}

export function formatAuditReport(audit, { date = new Date().toISOString().slice(0, 10) } = {}) {
  const vulns = Object.values(audit.vulnerabilities ?? {}).sort(
    (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || a.name.localeCompare(b.name),
  );
  const counts = audit.metadata?.vulnerabilities ?? {};
  const total = vulns.length;

  const lines = [
    `<!-- vulnerabilities: ${total} -->`,
    `## 🔒 의존성 보안 스캔 (${date})`,
    "",
    `도구: \`npm audit\` · 대상: \`package-lock.json\` (의존성 ${audit.metadata?.dependencies?.total ?? "?"}개)`,
    "",
    "| 심각도 | 건수 |",
    "|---|---|",
    ...SEVERITIES.map((s) => `| ${ICON[s]} ${s} | ${counts[s] ?? 0} |`),
    "",
  ];

  if (total === 0) {
    lines.push("✅ 알려진 취약점이 없습니다.");
    return { total, markdown: lines.join("\n") + "\n" };
  }

  lines.push("| 패키지 | 심각도 | 영향 버전 | 직접 의존성 | 수정 방법 | Advisory |", "|---|---|---|---|---|---|");
  for (const v of vulns) {
    const links = advisories(v)
      .map((a) => `[${a.url.split("/").pop()}](${a.url}) ${a.title.replace(/\|/g, "\\|")}`)
      .join("<br>");
    const via = advisories(v).length ? links : `${v.via.join(", ")} 경유`;
    lines.push(
      `| \`${v.name}\` | ${ICON[v.severity]} ${v.severity} | \`${v.range}\` | ${v.isDirect ? "예" : "아니오"} | ${fixText(v.fixAvailable)} | ${via} |`,
    );
  }
  lines.push(
    "",
    "### 처리 방법",
    "- Dependabot 보안 업데이트 PR이 열리면 자동 머지 정책(`.github/workflows/dependabot-auto-merge.yml`)을 따릅니다.",
    "- PR이 없으면 `npm audit fix`로 lockfile을 갱신하는 PR을 올립니다.",
  );
  return { total, markdown: lines.join("\n") + "\n" };
}

// CLI로 실행될 때만 (테스트에서 import할 때는 실행하지 않음)
if (process.argv[1]?.endsWith("audit-report.mjs")) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: audit-report.mjs <audit.json>");
    process.exit(2);
  }
  process.stdout.write(formatAuditReport(JSON.parse(readFileSync(file, "utf8"))).markdown);
}
