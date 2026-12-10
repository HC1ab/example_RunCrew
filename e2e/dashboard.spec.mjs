// 시나리오: 베타 사용자가 대시보드에 들어와 B variant KPI 카드를 보고, 카드를 눌러 지표 설명으로 이동한다.
// 외부 네트워크(지표 데이터, DORA API, Chart.js CDN, GitHub)는 모두 가짜 응답으로 바꿔 결과가 항상 같게 한다.
import { expect, test } from "@playwright/test";

const API = "https://api.e2e.test";

const report = {
  repository: "HC1ab/example_RunCrew",
  generatedAt: "2026-12-10T00:00:00Z",
  windowDays: 30,
  metrics: {
    deploymentFrequency: { total: 9, perWeek: 2.1, level: "High" },
    leadTime: { medianHours: 0.5, level: "Elite" },
    changeFailureRate: { rate: 0, failedDeployments: 0, incidents: 0, totalDeployments: 9, level: "Elite" },
    mttr: { meanHours: null, resolvedIncidents: 0, openIncidents: 0, level: null },
  },
  weekly: [{ weekStart: "2026-12-07", success: 3, failure: 0 }],
  deployments: [{ sha: "abcdef1234", state: "success", finishedAt: "2026-12-09T00:00:00Z", commitCount: 2, leadTimeHours: 0.5 }],
  incidents: [],
};

const flags = {
  user: "beta-tester",
  flags: { history_api: true, dashboard_level_guide: true, maintenance_banner: true, chaos_health_failure: false },
  experiments: { kpi_layout: "B" },
};

test("베타 사용자는 B variant와 베타 기능을 보고, 노출·클릭 이벤트가 기록된다", async ({ page }) => {
  const events = [];
  await page.route("**/config.json", (r) => r.fulfill({ json: { apiBase: API } }));
  await page.route("https://raw.githubusercontent.com/**", (r) => r.fulfill({ json: report }));
  await page.route("https://cdnjs.cloudflare.com/**", (r) =>
    r.fulfill({ contentType: "text/javascript", body: "window.Chart = class { static defaults = { font: {} }; };" }),
  );
  await page.route(`${API}/api/flags?user=beta-tester`, (r) => r.fulfill({ json: flags }));
  await page.route(`${API}/api/events`, async (r) => {
    events.push(JSON.parse(r.request().postData()));
    await r.fulfill({ status: 202, json: { accepted: true, variant: "B" } });
  });
  await page.route("https://github.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<h1>DORA 문서</h1>" }));

  await page.goto("/?user=beta-tester");

  // 지표와 플래그 적용
  await expect(page.locator("#kpis .card")).toHaveCount(4);
  await expect(page.locator("#kpis")).toHaveClass(/kpi-variant-B/);
  await expect(page.locator("#levelGuide")).toBeVisible();
  await expect(page.locator("#maintenance")).toBeVisible();
  await expect(page.locator("#experimentInfo")).toContainText("kpi_layout=B");

  // 노출 이벤트
  await expect.poll(() => events.map((e) => e.event)).toContain("exposure");

  // 카드 클릭 → 클릭 이벤트 + 문서로 이동
  await page.getByText("Lead Time for Changes").click();
  await expect.poll(() => events.map((e) => e.event)).toContain("kpi_click");
  await expect(page).toHaveURL(/github\.com\/HC1ab\/example_RunCrew/);
  expect(events.every((e) => e.user === "beta-tester" && e.experiment === "kpi_layout" && e.variant === "B")).toBe(true);

  // 실패 시 스크린샷 아티팩트를 확인하기 위한 장애 주입 (E2E_FORCE_FAIL=1일 때만)
  if (process.env.E2E_FORCE_FAIL) {
    await page.goBack();
    await expect(page.locator("#maintenance"), "E2E_FORCE_FAIL: 점검 배너가 숨겨져 있어야 한다는 일부러 틀린 기대").toBeHidden({ timeout: 1000 });
  }
});
