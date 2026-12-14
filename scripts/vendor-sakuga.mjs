// After replacing a standalone Sakuga control, remove its extra copy of the runtime.
import { readFileSync, writeFileSync } from "node:fs";

for (const name of [
  "button",
  "slider",
  "tabs",
  "checkbox",
  "toast",
  "progress",
  "stepper",
  "hold-button",
]) {
  const url = new URL("../public/sakuga-vfx/" + name + ".js", import.meta.url);
  const source = readFileSync(url, "utf8");
  const shared = source
    .replace(/\/\/ >>> sakuga core[^]*?\/\/ <<< sakuga core\n/, "")
    .replace(
      /One file, no dependencies\. Load it with a script tag/g,
      "Load core.js before this script",
    );
  if (
    shared.includes("// >>> sakuga core") ||
    !shared.includes("window.SakugaFX")
  ) {
    throw new Error("Unexpected Sakuga source in " + name);
  }
  if (source !== shared) writeFileSync(url, shared);
}
