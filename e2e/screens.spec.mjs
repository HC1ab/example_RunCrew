// 페르소나 평가용 A/B 화면 캡처. SCREENSHOT_DIR이 있을 때만 실행한다 (CI에서는 건너뜀)
//   SCREENSHOT_DIR=experiments/kpi-layout/screens npx playwright test e2e/screens.spec.mjs
import { test } from "@playwright/test";

import { flags, mockNetwork } from "./fixtures.mjs";

const dir = process.env.SCREENSHOT_DIR;

for (const variant of ["A", "B"]) {
  test(`variant ${variant} 화면`, async ({ page }) => {
    test.skip(!dir, "SCREENSHOT_DIR이 없으면 건너뜀");
    const user = { ...flags, user: "persona", flags: { ...flags.flags, maintenance_banner: false, dashboard_level_guide: false }, experiments: { kpi_layout: variant } };
    await mockNetwork(page, user);
    await page.goto("/?user=persona");
    await page.locator("#kpis .card").first().waitFor();
    await page.locator("main").screenshot({ path: `${dir}/variant-${variant}.png` });
  });
}
