import type { AppState } from "./state";
import type { SakugaFX } from "./sakuga";
import "./styles/interactions.css";

export function createHovers(state: AppState, fx: SakugaFX) {
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const controls = [
    ...document.querySelectorAll<HTMLElement>(
      ".primary-button,.text-button,.bag-button,.play-button",
    ),
  ].map((node) => ({
    node,
    bounds: node.getBoundingClientRect(),
    x: new fx.Spring(0, 340, 26),
    y: new fx.Spring(0, 340, 26),
    hover: new fx.Spring(0, 360, 24),
    over: false,
    focused: false,
    last: "",
  }));
  const flowers = [
    ...document.querySelectorAll<HTMLElement>(
      ".brand,.footer-wordmark,.creator-name",
    ),
  ].flatMap((node) => {
    const flower = node.querySelector<SVGElement | HTMLElement>(
      "svg,span:last-child",
    );
    return flower
      ? [{ node, flower, spring: new fx.Spring(0, 230, 19), last: "" }]
      : [];
  });
  const measure = () => {
    for (const control of controls)
      control.bounds = control.node.getBoundingClientRect();
  };
  const resize = new ResizeObserver(measure);
  for (const item of controls) {
    resize.observe(item.node);
    function reset() {
      item.over = false;
      item.x.to = item.y.to = 0;
      item.hover.to = item.focused && !state.reduced ? 1 : 0;
    }
    item.node.addEventListener(
      "pointerenter",
      (event) => {
        if (event.pointerType !== "mouse" || state.reduced) return;
        item.over = true;
        item.hover.to = 1;
      },
      options,
    );
    item.node.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse" || state.reduced) return;
        item.over = true;
        item.hover.to = 1;
        const { left, top, width, height } = item.bounds;
        item.x.to =
          Math.max(
            -1,
            Math.min(1, ((event.clientX - left) / width - 0.5) * 2),
          ) * 5;
        item.y.to =
          Math.max(
            -1,
            Math.min(1, ((event.clientY - top) / height - 0.5) * 2),
          ) * 3;
      },
      options,
    );
    item.node.addEventListener("pointerleave", reset, options);
    item.node.addEventListener("pointercancel", reset, options);
    item.node.addEventListener(
      "focusin",
      () => {
        item.focused =
          item.node.matches(":focus-visible") ||
          (item.node.shadowRoot?.activeElement?.matches(":focus-visible") ??
            false);
        if (item.focused && !state.reduced) item.hover.to = 1;
      },
      options,
    );
    item.node.addEventListener(
      "focusout",
      () => {
        item.focused = false;
        if (!item.over) reset();
      },
      options,
    );
  }
  for (const item of flowers) {
    item.node.addEventListener(
      "pointerenter",
      (event) => {
        if (event.pointerType === "mouse" && !state.reduced) item.spring.to = 1;
      },
      options,
    );
    item.node.addEventListener(
      "pointerleave",
      () => {
        item.spring.to = 0;
      },
      options,
    );
    item.node.addEventListener(
      "focusin",
      () => {
        if (!state.reduced) item.spring.to = 1;
      },
      options,
    );
    item.node.addEventListener(
      "focusout",
      () => {
        item.spring.to = 0;
      },
      options,
    );
  }
  function resetAll() {
    for (const item of controls) {
      item.over = item.focused = false;
      item.x.to = item.y.to = item.hover.to = 0;
    }
    for (const item of flowers) item.spring.to = 0;
  }
  addEventListener("resize", measure, options);
  addEventListener(
    "scroll",
    () => {
      measure();
      resetAll();
    },
    { ...options, passive: true },
  );
  addEventListener("blur", resetAll, options);
  document.addEventListener("visibilitychange", resetAll, options);
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "mouse") resetAll();
    },
    options,
  );
  return {
    frame(dt: number) {
      if (state.reduced) resetAll();
      for (const item of controls) {
        const hover = item.hover.step(dt),
          x = item.x.step(dt).toFixed(3),
          y = (item.y.step(dt) - hover * 2).toFixed(3),
          scale = (
            1 +
            hover * (item.node.id === "play" ? 0.07 : 0.025)
          ).toFixed(4);
        const next = `${x},${y},${scale}`;
        if (item.last === next) continue;
        item.last = next;
        item.node.style.setProperty("--hover-x", `${x}px`);
        item.node.style.setProperty("--hover-y", `${y}px`);
        item.node.style.setProperty("--hover-scale", scale);
      }
      for (const item of flowers) {
        const value = item.spring.step(dt),
          next = `rotate(${(value * 72).toFixed(3)}deg) scale(${(1 + value * 0.09).toFixed(4)})`;
        if (item.last === next) continue;
        item.last = next;
        item.flower.style.transform = next;
      }
    },
    dispose() {
      abort.abort();
      resize.disconnect();
      for (const item of controls)
        for (const property of ["--hover-x", "--hover-y", "--hover-scale"])
          item.node.style.removeProperty(property);
      for (const item of flowers) item.flower.style.removeProperty("transform");
    },
  };
}
