// E2E용 정적 서버: dashboard/ 폴더를 그대로 제공한다 (의존성 없이 node:http만 사용)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("../dashboard/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript" };

createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  // ".." 경로로 dashboard/ 밖의 파일을 읽지 못하게 막는다
  const file = normalize(join(ROOT, path === "/" ? "index.html" : path));
  if (!file.startsWith(normalize(ROOT))) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`dashboard on http://127.0.0.1:${PORT}`));
