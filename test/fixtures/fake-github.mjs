// node --import로 먼저 불러와 전역 fetch를 가짜 GitHub API로 바꾼다.
// 응답 맵은 FAKE_GITHUB_ROUTES 환경 변수의 JSON 파일에서 읽는다 (키: /repos/<repo> 뒤의 경로).
import { readFileSync } from "node:fs";

// node --test는 test/ 아래 파일을 모두 실행하므로, 환경 변수가 없으면 아무것도 하지 않는다
if (process.env.FAKE_GITHUB_ROUTES) {
  const routes = JSON.parse(readFileSync(process.env.FAKE_GITHUB_ROUTES, "utf8"));

  globalThis.fetch = async (url) => {
    const path = String(url).replace(/^https:\/\/api\.github\.com\/repos\/[^/]+\/[^/]+/, "");
    if (!(path in routes)) {
      return { ok: false, status: 404, text: async () => `no route: ${path}`, json: async () => ({}) };
    }
    return { ok: true, status: 200, json: async () => routes[path] };
  };
}
