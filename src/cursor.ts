import type { AppState } from "./state";
import type { SakugaFX } from "./sakuga";
import "./styles/cursor.css";

type CursorTarget =
  | { kind: "idle" }
  | {
      kind: "action" | "choice" | "product" | "material" | "play" | "volume";
      node: Element;
    };
const petal = new Path2D("M0-4C4-6 6-1 0 5C-5 1-5-5 0-4Z");

function targetFrom(path: EventTarget[]): CursorTarget {
  for (const node of path) {
    if (node instanceof SVGGElement && node.matches(".grille-petal"))
      return { kind: "choice", node };
    if (!(node instanceof HTMLElement)) continue;
    if (node.hasAttribute("disabled")) return { kind: "idle" };
    if (node.id === "turn-product") return { kind: "product", node };
    if (node.id === "inspect-material") return { kind: "material", node };
    if (node.id === "play" || node.id === "hear-hero")
      return { kind: "play", node };
    if (node.id === "volume") return { kind: "volume", node };
    if (node.tagName === "SAKUGA-TABS") return { kind: "choice", node };
    if (
      node.matches(
        "sakuga-button,sakuga-checkbox,sakuga-stepper,sakuga-hold-button,a",
      )
    )
      return { kind: "action", node };
  }
  return { kind: "idle" };
}

export function createCursor(state: AppState, fx: SakugaFX) {
  const root = document.documentElement,
    cursor = document.createElement("div"),
    dialog = document.querySelector("dialog");
  cursor.className = "interactive-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = `<span class="cursor-dot"></span>
    <div class="cursor-follower">
      <span class="cursor-ring"></span>
      <svg class="cursor-blossom" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        ${[0, 72, 144, 216, 288].map((angle) => `<path d="M32 28C22 23 21 13 27 8L32 12L37 8C43 13 42 23 32 28Z" transform="rotate(${angle} 32 32)"/>`).join("")}
      </svg>
      <span class="cursor-glyph"></span>
    </div>
    <span class="cursor-label"></span>`;
  document.body.append(cursor);
  const dot = cursor.querySelector<HTMLElement>(".cursor-dot"),
    follower = cursor.querySelector<HTMLElement>(".cursor-follower"),
    ring = cursor.querySelector<HTMLElement>(".cursor-ring"),
    blossom = cursor.querySelector<SVGElement>(".cursor-blossom"),
    glyph = cursor.querySelector<HTMLElement>(".cursor-glyph"),
    label = cursor.querySelector<HTMLElement>(".cursor-label");
  if (!dot || !follower || !ring || !blossom || !glyph || !label)
    throw new Error("Missing cursor artwork");
  const x = new fx.Spring(0, 470, 36),
    y = new fx.Spring(0, 470, 36),
    size = new fx.Spring(24, 370, 27),
    bloom = new fx.Spring(0, 270, 23),
    rotation = new fx.Spring(0, 190, 22);
  const trail = Array.from({ length: 12 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    age: 1,
    life: 0.65,
  }));
  const abort = new AbortController(),
    options = { signal: abort.signal };
  let px = 0,
    py = 0,
    visible = false,
    down = false,
    target: CursorTarget = { kind: "idle" },
    trailIndex = 0,
    trailX = 0,
    trailY = 0,
    lastLabel = "",
    lastGlyph = "",
    lastDot = "",
    lastFollower = "";
  function hide() {
    visible = down = false;
    target = { kind: "idle" };
    root.dataset.cursor = "false";
    cursor.dataset.visible = "false";
    x.v = y.v = 0;
    for (const p of trail) p.age = p.life;
  }
  function track(event: PointerEvent) {
    if (event.pointerType !== "mouse" || state.reduced || dialog?.open) {
      hide();
      return;
    }
    px = event.clientX;
    py = event.clientY;
    if (!visible) {
      x.x = px;
      y.x = py;
      trailX = px;
      trailY = py;
    }
    x.to = px;
    y.to = py;
    visible = true;
    root.dataset.cursor = "true";
    cursor.dataset.visible = "true";
    const path = event.composedPath(),
      next = targetFrom(path);
    if (next.kind !== target.kind) {
      trailX = px;
      trailY = py;
    }
    target = next;
    cursor.dataset.mode = target.kind;
    cursor.dataset.inverse = String(
      path.some(
        (node) => node instanceof HTMLElement && node.id === "listening",
      ),
    );
  }
  document.addEventListener("pointermove", track, {
    ...options,
    passive: true,
  });
  document.addEventListener("pointerover", track, {
    ...options,
    passive: true,
  });
  document.addEventListener(
    "pointerdown",
    (event) => {
      track(event);
      down = visible;
    },
    options,
  );
  document.addEventListener(
    "pointerup",
    () => {
      down = false;
    },
    options,
  );
  document.addEventListener("pointercancel", hide, options);
  document.addEventListener(
    "pointerout",
    (event) => {
      if (!event.relatedTarget) hide();
    },
    options,
  );
  document.addEventListener("keydown", hide, options);
  addEventListener("blur", hide, options);
  addEventListener("scroll", hide, { ...options, passive: true });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) hide();
    },
    options,
  );

  const frame = (dt: number) => {
    if (state.reduced || dialog?.open) {
      if (visible) hide();
      return;
    }
    if (!visible) return;
    const artwork = target.kind === "product" || target.kind === "material";
    let diameter = 24,
      word = "",
      symbol = "";
    switch (target.kind) {
      case "product":
        diameter = 64;
        word = "Drag";
        symbol = "↻";
        break;
      case "material": {
        const open = target.node.getAttribute("aria-pressed") === "true";
        diameter = 68;
        word = open ? "Rebuild" : "Open";
        symbol = open ? "−" : "+";
        break;
      }
      case "play": {
        const playing = target.node.getAttribute("aria-pressed") === "true";
        diameter = 42;
        word = playing ? "Pause" : "Listen";
        symbol = playing ? "Ⅱ" : "▸";
        break;
      }
      case "volume":
        diameter = 38;
        word = "Volume";
        symbol = "↔";
        break;
      case "choice":
        diameter = 32;
        symbol = "✿";
        break;
      case "action":
        diameter = 34;
        symbol = target.node.classList.contains("primary-button")
          ? "+"
          : target.node.matches("sakuga-checkbox")
            ? "✓"
            : "✿";
        break;
      case "idle":
        break;
    }
    size.to = diameter * (down ? 0.78 : 1);
    bloom.to = artwork ? 1 : 0;
    const dx = px - x.x,
      dy = py - y.x,
      speed = Math.hypot(dx, dy),
      stretch = Math.min(0.25, speed / 220),
      angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    rotation.to = Math.max(-25, Math.min(25, dx * 0.45));
    const cx = x.step(dt),
      cy = y.step(dt),
      width = size.step(dt),
      open = bloom.step(dt),
      rotate = rotation.step(dt);
    const dotTransform = `translate3d(${px}px,${py}px,0)`,
      followerTransform = `translate3d(${cx.toFixed(3)}px,${cy.toFixed(3)}px,0)`;
    if (lastDot !== dotTransform) {
      dot.style.transform = dotTransform;
      lastDot = dotTransform;
    }
    if (lastFollower !== followerTransform) {
      follower.style.transform = followerTransform;
      lastFollower = followerTransform;
    }
    ring.style.transform = `rotate(${angle.toFixed(2)}deg) scale(${((width / 64) * (1 + stretch)).toFixed(4)},${(width / 64 / (1 + stretch)).toFixed(4)})`;
    ring.style.opacity = (0.55 * (1 - open)).toFixed(3);
    blossom.style.transform = `rotate(${rotate.toFixed(3)}deg) scale(${(width / 64).toFixed(4)})`;
    blossom.style.opacity = open.toFixed(3);
    glyph.style.opacity = target.kind === "idle" ? "0" : "1";
    dot.style.opacity = target.kind === "idle" ? "1" : "0";
    if (lastGlyph !== symbol) {
      glyph.textContent = symbol;
      lastGlyph = symbol;
    }
    if (lastLabel !== word) {
      label.textContent = word;
      lastLabel = word;
    }
    label.style.opacity = word ? "1" : "0";
    label.style.transform = `translate3d(${Math.min(innerWidth - word.length * 6 - 34, Math.max(8, cx + 18)).toFixed(3)}px,${Math.min(innerHeight - 34, cy + width / 2 + 9).toFixed(3)}px,0)`;

    if (artwork && Math.hypot(px - trailX, py - trailY) >= 36) {
      const p = trail[trailIndex++ % trail.length];
      p.x = cx;
      p.y = cy;
      p.vx = -dx * 0.2 + (trailIndex % 2 ? 8 : -8);
      p.vy = 10;
      p.angle = trailIndex * 2.4;
      p.age = 0;
      trailX = px;
      trailY = py;
    }
    const ctx = fx.g;
    for (const p of trail) {
      p.age += dt;
      if (p.age >= p.life) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += dt * 18;
      const progress = p.age / p.life;
      ctx.save();
      ctx.translate(p.x + scrollX, p.y + scrollY);
      ctx.rotate(p.angle + progress);
      ctx.scale(0.6 + (1 - progress) * 0.35, 0.65);
      ctx.fillStyle = fx.P.accent;
      ctx.globalAlpha = (1 - progress) * 0.35;
      ctx.fill(petal);
      ctx.restore();
    }
  };
  return {
    frame,
    paints: () =>
      visible &&
      (target.kind === "product" ||
        target.kind === "material" ||
        trail.some((p) => p.age < p.life)),
    hide,
    dispose() {
      hide();
      abort.abort();
      cursor.remove();
    },
  };
}
