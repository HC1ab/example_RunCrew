// E2E 공용 목업: 외부 네트워크(지표 데이터, DORA API, Chart.js CDN)를 가짜 응답으로 바꿔 결과가 항상 같게 한다

export const API = "https://api.e2e.test";

export const report = {
  repository: "HC1ab/example_RunCrew",
  generatedAt: "2026-12-10T00:00:00Z",
  windowDays: 30,
  metrics: {
    deploymentFrequency: { total: 9, perWeek: 2.1, level: "High", next: { level: "Elite", gap: 4.9, message: "Elite까지 주 4.9회 더 배포" } },
    leadTime: { medianHours: 0.5, level: "Elite" },
    changeFailureRate: { rate: 0, failedDeployments: 0, incidents: 0, totalDeployments: 9, level: "Elite" },
    mttr: { meanHours: null, resolvedIncidents: 0, openIncidents: 0, level: null },
  },
  weekly: [{ weekStart: "2026-12-07", success: 3, failure: 0 }],
  deployments: [{ sha: "abcdef1234", state: "success", finishedAt: "2026-12-09T00:00:00Z", commitCount: 2, leadTimeHours: 0.5 }],
  incidents: [],
};

export const flags = {
  user: "beta-tester",
  flags: { history_api: true, dashboard_level_guide: true, maintenance_banner: true, chaos_health_failure: false },
  experiments: { kpi_layout: "B" },
};

export async function mockNetwork(page, flagsResponse, events = []) {
  await page.route("**/config.json", (r) => r.fulfill({ json: { apiBase: API } }));
  await page.route("https://raw.githubusercontent.com/**", (r) => r.fulfill({ json: report }));
  await page.route("https://cdnjs.cloudflare.com/**", (r) =>
    r.fulfill({ contentType: "text/javascript", body: "window.Chart = class { static defaults = { font: {} }; };" }),
  );
  await page.route(`${API}/api/flags?**`, (r) => r.fulfill({ json: flagsResponse }));
  await page.route(`${API}/api/events`, async (r) => {
    events.push(JSON.parse(r.request().postData()));
    await r.fulfill({ status: 202, json: { accepted: true, variant: flagsResponse.experiments.kpi_layout } });
  });
  return events;
}
