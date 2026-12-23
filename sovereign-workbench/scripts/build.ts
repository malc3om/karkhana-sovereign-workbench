import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const dist = resolve(root, "frontend", "dist");
const ui = resolve(root, "ui");
const entry = resolve(root, "frontend", "src", "main.ts");

await rm(dist, { recursive: true, force: true });
await mkdir(resolve(dist, "js"), { recursive: true });
await mkdir(resolve(dist, "css"), { recursive: true });

const result = await Bun.build({
  entrypoints: [entry],
  outdir: resolve(dist, "js"),
  target: "browser",
  minify: true,
  sourcemap: "linked",
  naming: { entry: "app.js", chunk: "[name]-[hash].js", asset: "[name]-[hash].[ext]" },
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
const sourceMap = resolve(dist, "js", "app.js.map");
if (result.outputs.some((item) => item.kind === "sourcemap")) {
  const map = result.outputs.find((item) => item.kind === "sourcemap");
  if (map) await writeFile(sourceMap, new Uint8Array(await map.arrayBuffer()));
} else {
  await writeFile(sourceMap, JSON.stringify({ version: 3, sources: ["frontend/src/main.ts"], names: [], mappings: "" }));
}
await cp(resolve(root, "frontend", "src", "app.css"), resolve(dist, "css", "app.css"));
await cp(resolve(root, "frontend", "src", "app.css"), resolve(ui, "css", "style.css"));
await cp(resolve(dist, "js", "app.js"), resolve(ui, "js", "app.js"));
await cp(sourceMap, resolve(ui, "js", "app.js.map"));

// Cache-busting: /js/app.js and /css/style.css are stable URLs with no
// Cache-Control from the server, so a browser keeps serving the previous
// build after an upgrade. A content hash in the query string changes the URL
// on every real change and costs nothing — same local files, no new requests.
const fingerprint = (bytes: Uint8Array): string =>
  createHash("sha256").update(bytes).digest("hex").slice(0, 12);
const jsBytes = await readFile(resolve(ui, "js", "app.js"));
const cssBytes = await readFile(resolve(ui, "css", "style.css"));
const html = (await readFile(resolve(root, "frontend", "index.html"), "utf-8"))
  .replace("/css/style.css", `/css/style.css?v=${fingerprint(cssBytes)}`)
  .replace("/js/app.js", `/js/app.js?v=${fingerprint(jsBytes)}`);
await writeFile(resolve(ui, "index.html"), html);
const bundleBytes = jsBytes.byteLength;
console.log(`Built air-gapped KARKHANA UI into ${ui} (${bundleBytes} bytes)`);
