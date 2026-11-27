// Rebuild the standalone files after changing the shared core.
import { readFileSync, writeFileSync } from "node:fs";
const core = readFileSync(
  new URL("../public/sakuga-vfx/core.js", import.meta.url),
  "utf8",
);
for (const component of [
  "button",
  "slider",
  "tabs",
  "checkbox",
  "toast",
  "progress",
]) {
  const file = new URL(`../public/sakuga-vfx/${component}.js`, import.meta.url);
  const source = readFileSync(file, "utf8");
  const start = source.indexOf("// >>> sakuga core");
  const end = source.indexOf("// <<< sakuga core", start);
  if (start < 0 || end < 0)
    throw new Error(`Missing core markers in ${component}`);
  const firstNewline = source.indexOf("\n", start);
  writeFileSync(
    file,
    source.slice(0, firstNewline + 1) + core + "\n" + source.slice(end),
  );
}
