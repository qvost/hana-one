import "./vendor/studio-effects.js";
import "./vendor/sakuga-studio.js";
import { createBlossom } from "./blossom";
import { element, type SakugaFX } from "./sakuga";

const groups = [
  [
    ["Petals", "star-rating"],
    ["Layers", "radio"],
    ["Seed", "otp"],
    ["Reorder", "sortable"],
    ["Reset", "dialog"],
  ],
  [
    ["Wind", "dial"],
    ["Spin", "toggle"],
    ["Direction", "popover"],
    ["Grow", "agent-status"],
    ["Shuffle", "pull-refresh"],
  ],
  [
    ["Palette", "swipe-deck"],
    ["Tint", "select"],
    ["Light", "rating"],
    ["From a file", "dropzone"],
    ["Copy seed", "copy"],
  ],
  [
    ["Wish", "composer"],
    ["Name", "input"],
    ["Commands", "command"],
    ["Wishes", "notify-stack"],
    ["Guide", "accordion"],
    ["Tip", "tooltip"],
  ],
] as const;
type Tool = (typeof groups)[number][number][1];
const tags = {
  "star-rating": "",
  radio: 'label="Petal layers"',
  otp: "",
  sortable: "",
  dialog: 'heading="Start over?"',
  dial: "",
  toggle: 'label="Spin automatically"',
  popover: 'label="Turn flower"',
  "agent-status": "",
  "pull-refresh": "",
  "swipe-deck": "",
  select: 'placeholder="Choose a tint"',
  rating: 'label="Petal brightness"',
  dropzone: 'label="Choose a file"',
  copy: "",
  composer: 'placeholder="Make a wish"',
  input: 'label="Flower name" placeholder="Name your flower" maxlength="30"',
  command: "",
  "notify-stack": "",
  accordion: 'heading="Flower controls"',
  tooltip:
    'label="How to use a seed" text="Enter four digits under Shape to grow a flower. The same digits give the same bloom."',
} satisfies Record<Tool, string>;
const hints: Partial<Record<Tool, string>> = {
  "star-rating": "Choose five to nine petals per layer.",
  otp: "Enter any four digits to grow a new flower.",
  dropzone:
    "Only the file name sets the color. Your file stays on this device.",
  toggle: "Turn automatic rotation on or off.",
  rating: "Pick a brightness from one to five.",
  copy: "Copy the starting seed to grow this flower again.",
  composer: "Send a wish into the petals. It stays on this page.",
  "notify-stack": "Clear the stack to release the wishes.",
};
const skin = `
  :host{font:500 15px/1.35 'DM Sans',sans-serif;max-width:100%;--sk-bw:0px}
  *,*:before,*:after{border-width:0!important;box-shadow:none!important;font-family:'DM Sans',sans-serif!important;letter-spacing:normal!important;text-transform:none!important}
  :focus-visible{outline:2px solid var(--sk-pri)!important;outline-offset:3px}
  :host-context(body[data-reduced=true]) *{transition:none!important;animation:none!important}
  .sh,.sh-p,.out,.out-p,.dash,.arc-out,.arc-sh,.crease,.seam-crack,.topbar svg,.num:empty{display:none}
  .bar,.trig,.cap,.btns button,.presets button,.nav button,.demo-btn,.acts button,.item,.add-btn,.clear,.hint,.opt,.row{font-weight:550!important}
  .bar{background:var(--sk-soft)}
  .opt:focus,.opt:hover,.btns button:hover,.presets button:hover,.nav button:hover,.demo-btn:hover,.row:hover{background:var(--sk-soft)}
  .stage,.shell,.wrap,.sel,.pal,.bar,.rad,.body,.deck,.row{max-width:100%}
  .star,.stars button{width:44px;height:46px}
  .tip,.pill,.bar,.trig,.opts,.row,.cell,.code,input,button{font-size:15px}
  .tag{font:italic 38px/1 Instrument!important}
  .tag,.note,.row,.read{white-space:normal}
  .nav,.rad{flex-wrap:wrap;justify-content:center}
  .tip:after,.tip:before{display:none}
  .topbar {pointer-events:none}
  .card,.toast{border-radius:24px}
  .nav button,.presets button,.demo-btn,.btns button,.acts button{min-height:40px;border-radius:24px}
  .nav button{padding:8px 11px;font-size:13px}
  .nav{max-width:340px}
  .trig{min-height:48px}
  input:focus-visible{outline-offset:-2px}
`;
function style(node: HTMLElement, css = "") {
  const sheet = document.createElement("style");
  sheet.textContent = skin + css;
  node.shadowRoot?.append(sheet);
}
const hash = (s: string) =>
  Array.from(s).reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 360, 0);
export function createStudio(fx: SakugaFX, signal: AbortSignal) {
  const host = element("blossom"),
    flower = createBlossom(host, fx, signal),
    category = element("tool-category");
  const list = element("tool-list"),
    stage = element("tool-stage"),
    status = element("tool-status"),
    name = element("flower-name");
  style(
    category,
    `.bar{padding:5px;gap:0;display:flex}.bar button{font-size:clamp(12px,1vw,15px);min-height:42px;padding:8px clamp(8px,1.2vw,21px);flex:auto}.ghost{background:var(--sk-acc)!important}.thumb path{fill:var(--sk-ink)}`,
  );
  if ("snapThumb" in category && typeof category.snapThumb === "function") {
    const snap = category.snapThumb.bind(category);
    const resize = new ResizeObserver(() =>
      snap(
        [...category.shadowRoot!.querySelectorAll("button")].findIndex(
          (b) => b.getAttribute("aria-pressed") === "true",
        ),
      ),
    );
    resize.observe(category);
    signal.addEventListener("abort", () => resize.disconnect());
  }
  const colors = [342, 15, 271, 197];
  let title = "",
    brightness = 1,
    lastWish = "",
    timeout = 0;
  function say(text: string) {
    status.textContent = text;
  }
  function surprise() {
    flower.plant(String(Math.floor(Math.random() * 10000)).padStart(4, "0"));
  }
  function showTool(tool: Tool) {
    for (const b of list.querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.dataset.tool === tool));
    const opts =
      tool === "radio"
        ? ["Single", "Double", "Triple"]
        : tool === "select"
          ? ["Rose", "Peach", "Wisteria", "Sky"]
          : [];
    const content = opts
      .map((o, i) => `<option value="${i + 1}">${o}</option>`)
      .join("");
    const extra =
      tool === "copy"
        ? `value="${flower.seed}"`
        : tool === "toggle" && flower.auto
          ? "checked"
          : tool === "radio"
            ? `value="${flower.rings}"`
            : "";
    stage.innerHTML = `<sakuga-${tool} ${tags[tool]} ${extra}>${content}</sakuga-${tool}>`;
    say(hints[tool] ?? "");
    const node = stage.querySelector<HTMLElement>("sakuga-" + tool)!;
    style(node);
    const scope = node.shadowRoot!;
    const on = (event: string, callback: () => void) =>
      node.addEventListener(event, () => {
        if (node.isConnected) callback();
      });
    function detail(
      event: string,
      callback: (v: Record<string, unknown>) => void,
    ) {
      node.addEventListener(event, (e) => {
        if (node.isConnected && e instanceof CustomEvent)
          callback(e.detail ?? {});
      });
    }
    const value = () => Number(Reflect.get(node, "value"));
    switch (tool) {
      case "star-rating": {
        Reflect.set(node, "value", flower.count - 4);
        scope
          .querySelector("[role=radiogroup]")
          ?.setAttribute("aria-label", "Petals per layer");
        scope
          .querySelectorAll("button")
          .forEach((button, i) =>
            button.setAttribute("aria-label", i + 5 + " petals"),
          );
        detail("change", (v) => flower.petals(4 + Number(v.value)));
        break;
      }
      case "radio":
        on("change", () => flower.layers(value()));
        break;
      case "otp":
        detail("complete", (v) => {
          flower.plant(String(v.code));
          say("Grown from " + flower.seed + ".");
        });
        break;
      case "sortable": {
        const labels = ["Outer petals", "Middle petals", "Inner petals"];
        if ("rebuildRows" in node && typeof node.rebuildRows === "function") {
          Reflect.set(
            node,
            "items",
            flower.order.map((i) => labels[i]),
          );
          node.rebuildRows();
        }
        detail("reorder", ({ items }) => {
          if (Array.isArray(items))
            flower.arrange(items.map((label) => labels.indexOf(label)));
        });
        break;
      }
      case "dialog":
        detail("close", (v) => {
          if (v.reason === "confirm") {
            flower.reset();
            host.style.filter = "";
            brightness = 1;
            title = lastWish = "";
            clearTimeout(timeout);
            name.textContent = "";
            say("Flower reset.");
          }
        });
        break;
      case "dial":
        Reflect.set(node, "value", flower.speed);
        on("change", () => flower.wind(value()));
        break;
      case "toggle":
        on("change", () => {
          flower.motion(Reflect.get(node, "checked"));
          say(
            fx.calm
              ? "Turn off reduced motion to see automatic rotation."
              : flower.auto
                ? "Rotation on."
                : "Rotation off.",
          );
        });
        break;
      case "popover":
        detail("action", (v) => {
          if (v.action === "Face forward") flower.front();
          else flower.turn(v.action === "Spin left" ? -Math.PI : Math.PI);
        });
        break;
      case "agent-status":
        detail("statechange", (v) =>
          flower.grow(
            { idle: 0.12, thinking: 0.2, tool: 0.42, streaming: 0.74, done: 1 }[
              String(v.state)
            ] ?? 1,
          ),
        );
        break;
      case "pull-refresh":
        on("refresh", surprise);
        break;
      case "swipe-deck":
        detail("swipe", (v) => flower.recolor(colors[Number(v.index)]));
        break;
      case "select": {
        const index = colors.indexOf(flower.hue);
        if (index >= 0) Reflect.set(node, "value", String(index + 1));
        on("change", () => flower.recolor(colors[value() - 1]));
        break;
      }
      case "rating":
        Reflect.set(node, "value", Math.round((brightness - 0.55) / 0.15));
        on("change", () => {
          brightness = 0.55 + value() * 0.15;
          host.style.filter = `brightness(${brightness})`;
        });
        break;
      case "dropzone":
        detail("change", (v) => {
          flower.recolor(hash(String(v.name)));
          say("The file name set the petal color.");
        });
        break;
      case "copy":
        on("copyerror", () =>
          say("Copy this seed by hand instead. " + flower.seed),
        );
        break;
      case "composer":
        detail("send", (v) => {
          lastWish = String(v.text).slice(0, 50);
          name.textContent = lastWish;
          flower.recolor(hash(lastWish));
          flower.grow(1);
          flower.turn(1.55);
          clearTimeout(timeout);
          timeout = window.setTimeout(() => {
            name.textContent = title;
          }, 4200);
        });
        break;
      case "input": {
        const input = scope.querySelector("input")!;
        input.value = title;
        input.maxLength = 30;
        input.addEventListener("input", () => {
          clearTimeout(timeout);
          name.textContent = title = input.value;
        });
        break;
      }
      case "command":
        detail("execute", (v) => {
          if (!v.item || typeof v.item !== "object" || !("id" in v.item))
            return;
          if (v.item.id === "theme") flower.recolor(flower.hue + 87);
          else if (v.item.id === "deploy") flower.grow(1);
          else flower.turn(Math.PI * 2);
        });
        break;
      case "notify-stack": {
        if (
          lastWish &&
          "incoming" in node &&
          typeof node.incoming === "function"
        )
          node.incoming(lastWish);
        on("clear", () => {
          lastWish = "";
          flower.turn(Math.PI * 2);
          flower.grow(1);
          say("Wishes released.");
        });
        break;
      }
    }
    fx.requestRender();
  }
  const remembered: Tool[] = [];
  function choose(index: number) {
    list.replaceChildren();
    for (const [label, tool] of groups[index]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset.tool = tool;
      button.addEventListener("click", () => {
        remembered[index] = tool;
        showTool(tool);
      });
      list.append(button);
    }
    showTool(remembered[index] ?? groups[index][0][1]);
  }
  category.addEventListener(
    "change",
    (e) => {
      if (e instanceof CustomEvent) choose(e.detail.index);
    },
    { signal },
  );
  signal.addEventListener("abort", () => clearTimeout(timeout));
  choose(0);
}
