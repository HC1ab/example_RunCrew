// 시나리오: 베타 사용자가 대시보드에 들어와 B variant KPI 카드를 보고, 카드를 눌러 지표 설명으로 이동한다.
// 외부 네트워크는 fixtures.mjs의 가짜 응답으로 바꿔 결과가 항상 같게 한다.
import { expect, test } from "@playwright/test";

import { flags, mockNetwork } from "./fixtures.mjs";

test("베타 사용자는 B variant와 베타 기능을 보고, 노출·클릭 이벤트가 기록된다", async ({ page }) => {
  const events = await mockNetwork(page, flags);
  await page.route("https://github.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<h1>DORA 문서</h1>" }));

  await page.goto("/?user=beta-tester");

  // 지표와 플래그 적용
  await expect(page.locator("#kpis .card")).toHaveCount(4);
  await expect(page.locator("#kpis")).toHaveClass(/kpi-variant-B/);
  await expect(page.locator("#levelGuide")).toBeVisible();
  await expect(page.locator("#maintenance")).toBeVisible();
  await expect(page.locator("#experimentInfo")).toContainText("kpi_layout=B");
  // B v2: 다음 레벨 안내 (사용자 시나리오 S1)
  await expect(page.locator("#kpis")).toContainText("Elite까지 주 4.9회 더 배포");
  await expect(page.locator("#kpis")).toContainText("최고 등급 유지 중");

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
