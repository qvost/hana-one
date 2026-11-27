import type { AppState } from "./state";
import { element } from "./sakuga";
import type { SakugaFX } from "./sakuga";
import "./styles/footer.css";

export function createFooter(state: AppState, fx: SakugaFX) {
  const footer = element("footer"),
    overlay = element("footer-blur"),
    dialog = document.querySelector("dialog"),
    blur = new fx.Spring(0, 320, 32);
  const abort = new AbortController(),
    options = { signal: abort.signal };
  let top = 0,
    lastY = scrollY,
    lastTime = performance.now(),
    lastScroll = -Infinity,
    strength = 0,
    lastValue = "";
  function measure() {
    top = footer.getBoundingClientRect().top + scrollY;
  }
  const resize = new ResizeObserver(measure);
  resize.observe(footer);
  measure();
  void document.fonts.ready.then(() => {
    if (!abort.signal.aborted) measure();
  });
  addEventListener("resize", measure, options);
  addEventListener(
    "scroll",
    () => {
      const now = performance.now(),
        distance = Math.abs(scrollY - lastY),
        elapsed = Math.max(8, now - lastTime);
      if (distance > 0) {
        strength = Math.min(1, 0.3 + (distance / elapsed) * 0.45);
        lastScroll = now;
      }
      lastY = scrollY;
      lastTime = now;
    },
    { ...options, passive: true },
  );
  return {
    frame(dt: number) {
      const active =
        !state.reduced &&
        !dialog?.open &&
        !footer.matches(":focus-within") &&
        scrollY + innerHeight > top - 180 &&
        performance.now() - lastScroll < 120;
      blur.to = active ? strength : 0;
      const value = Math.max(0, Math.min(1, blur.step(dt))),
        next = value < 0.001 ? "0" : value.toFixed(3);
      if (next === lastValue) return;
      lastValue = next;
      overlay.hidden = next === "0";
      overlay.style.setProperty("--footer-blur", next);
    },
    dispose() {
      abort.abort();
      resize.disconnect();
      overlay.hidden = true;
    },
  };
}
