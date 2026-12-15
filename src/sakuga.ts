export type Spring = {
  x: number;
  v: number;
  to: number;
  step(dt: number): number;
};
type EffectOptions = { [key: string]: number | string | boolean };
export type SakugaFX = {
  calm: boolean;
  paused: boolean;
  now: number;
  g: CanvasRenderingContext2D;
  P: {
    fill: string;
    shade: string;
    line: string;
    accent: string;
    ink: string;
    sfx: string[];
  };
  Spring: new (x?: number, stiffness?: number, damping?: number) => Spring;
  scene(
    draw: (progress: number, time: number, dt: number) => void,
    paints?: () => boolean,
  ): () => void;
  requestRender(): void;
  setReducedMotion(value: boolean): void;
  later(ms: number, callback: () => void): void;
  at(
    element: Element,
    x?: number,
    y?: number,
  ): { x: number; y: number; w: number; h: number };
  burst(x: number, y: number, options?: EffectOptions): void;
  puff(x: number, y: number, options?: EffectOptions): void;
  shards(x: number, y: number, options?: EffectOptions): void;
  ring(x: number, y: number, options?: EffectOptions): void;
  slash(x: number, y: number, options?: EffectOptions): void;
  sfx(word: string, x: number, y: number, options?: EffectOptions): void;
};
declare global {
  interface Window {
    SakugaFX: SakugaFX;
  }
}
export type SakugaControl = HTMLElement & {
  value: string;
  valueAsNumber: number;
  checked: boolean;
  selected: number;
  set(value: number, instant?: boolean): void;
  show(message: string): void;
};
export function element(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element: ${id}`);
  return node;
}
export function control(id: string): SakugaControl {
  const node = element(id);
  if (!node.tagName.startsWith("SAKUGA-"))
    throw new Error(`Expected Sakuga control: ${id}`);
  return node as SakugaControl;
}
export function styleControls(scope: ParentNode = document) {
  scope
    .querySelectorAll(
      "sakuga-button,sakuga-tabs,sakuga-checkbox,sakuga-slider,sakuga-toast,sakuga-progress",
    )
    .forEach((node) => {
      const shadow = node.shadowRoot;
      if (!shadow || shadow.querySelector("[data-hana-style]")) return;
      const label = node.getAttribute("aria-label");
      if (label)
        shadow.querySelector("button")?.setAttribute("aria-label", label);
      const style = document.createElement("style");
      style.dataset.hanaStyle = "";
      style.textContent = `button:focus-visible{outline:2px solid var(--sk-pri);outline-offset:5px}:host-context(body[data-reduced=true]) *{transition:none!important;animation:none!important}:host-context(html[data-cursor=true]) *{cursor:none!important}button{font-family:'DM Sans',sans-serif}button[aria-selected=true]{translate:none!important;font-weight:500!important;color:var(--sk-ink)}`;
      if (node.id === "finish-tabs")
        style.textContent += `button:before{content:'';width:13px;height:13px;border-radius:50%;background:#e67b8b;}button:nth-of-type(2):before{background:#e9e4da}button:nth-of-type(3):before{background:#54414f}`;
      if (node.tagName === "SAKUGA-SLIDER")
        style.textContent += `.sld{height:28px}.trk{top:13px;height:2px;border:0;border-radius:2px;background:var(--sk-track)}.trk i{background:var(--sk-pri)}.val{display:none}.th{width:11px;height:11px;top:8.5px;border:0;background:var(--sk-pri);box-shadow:none}input{inset:0;height:100%}`;
      if (node.tagName === "SAKUGA-CHECKBOX")
        style.textContent += `svg{width:10px;height:10px;stroke-width:2.8}`;
      if (node.tagName === "SAKUGA-TOAST")
        style.textContent += `.msg{white-space:normal}.ic{width:22px;height:22px}.x{font-size:14px}`;
      if (node.tagName === "SAKUGA-PROGRESS")
        style.textContent += `:host{margin:0!important;height:2px!important}.prog{margin:0!important;padding:0!important;height:2px!important}.pct,.label,.txt,.ground,.check,.done,canvas{display:none!important}.bar{height:2px!important;border:0!important;box-shadow:none!important;border-radius:2px!important;background:var(--sk-track)!important}.bar i{background:var(--sk-fill)!important}.bar i::before,.bar i::after{display:none!important}`;
      shadow.append(style);
    });
}
export function pressed(host: HTMLElement, value: boolean) {
  host.setAttribute("aria-pressed", String(value));
  host.shadowRoot
    ?.querySelector("button")
    ?.setAttribute("aria-pressed", String(value));
}
