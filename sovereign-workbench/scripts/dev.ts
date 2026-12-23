import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const port = Number(Bun.env.UI_PORT ?? 5173);
const apiBase = Bun.env.API_BASE ?? "http://127.0.0.1:8000";
const dist = resolve(root, "frontend", "dist");

const build = Bun.spawn(["bun", "run", resolve(root, "scripts", "build.ts")], {
  cwd: root,
  stdout: "inherit",
  stderr: "inherit",
});
if ((await build.exited) !== 0) process.exit(build.exitCode ?? 1);

const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".map": "application/json; charset=utf-8",
  ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp",
};
const server = Bun.serve({
  port,
  hostname: "127.0.0.1",
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const target = `${apiBase}${url.pathname}${url.search}`;
      return fetch(new Request(target, request));
    }
    const relative = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const safe = resolve(dist, relative);
    const root = resolve(dist, "index.html").replace(/index\.html$/, "");
    if (!safe.startsWith(root)) {
      return new Response("Not found", { status: 404 });
    }
    const file = Bun.file(safe);
    if (!(await file.exists())) return new Response("Not found", { status: 404 });
    return new Response(file, { headers: { "content-type": mime[safe.slice(safe.lastIndexOf("."))] ?? "application/octet-stream" } });
  },
});
console.log(`KARKHANA UI dev server: http://${server.hostname}:${server.port}`);
console.log(`API proxy: ${apiBase}`);
