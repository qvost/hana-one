import source from "./art/speaker.svg?raw";
import { editions, type AppState, type Edition } from "./state";
import { element, pressed, type SakugaFX } from "./sakuga";
import type { createViewer, Key } from "./viewer";
export function productMarkup(id: string) {
  return source.replaceAll("hana-", `${id}-`);
}
export function finishStyle(edition: Edition) {
  const f = editions[edition];
  return `--ceramic-light:${f.light};--ceramic-body:${f.body};--ceramic-shade:${f.shade};--ceramic-grille:${f.grille};--ceramic-led:${f.led}`;
}

function turntable(
  mode: "hero" | "detail",
  state: AppState,
  fx: SakugaFX,
  signal: AbortSignal,
) {
  const hero = mode === "hero";
  const host = element(mode + "-product"),
    region = element(hero ? "hero-art" : "material-art"),
    hit = element(hero ? "turn-product" : "inspect-material");
  host.innerHTML = productMarkup(mode);
  const svg = host.querySelector("svg")!;
  if (hero) svg.setAttribute("role", "group");
  else svg.setAttribute("aria-hidden", "true");
  const keys: Key[] = hero
    ? [...svg.querySelectorAll<SVGGElement>(".grille-petal")].map((node) => ({
        node,
        strength: 0,
      }))
    : [];
  const start = hero ? -23 : -37,
    yaw = new fx.Spring(start, 190, 24),
    tilt = new fx.Spring(0, 190, 24),
    lean = new fx.Spring(0, 180, 25),
    zoom = new fx.Spring(1, 250, 20),
    open = new fx.Spring(0, 108, 19);
  const options = { signal };
  let visible = hero,
    loading = false,
    viewer: ReturnType<typeof createViewer> | undefined;
  let lastTransform = "";
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !loading) {
      loading = true;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
      });
      if (!context) {
        host.dataset.fallback = "true";
        fx.requestRender();
        return;
      }
      void import("./viewer")
        .then(({ createViewer }) => {
          if (signal.aborted) return;
          viewer = createViewer(host, keys, fx.requestRender, canvas, context);
          if (!hero) {
            element("design-hint").textContent =
              "Tap the speaker to separate the ceramic face, driver, copper coil and shell. Drag to see how they fit together.";
            syncInspection();
          }
          fx.requestRender();
        })
        .catch(() => {
          host.dataset.fallback = "true";
        });
    }
    if (visible) fx.requestRender();
  });
  observer.observe(region);
  signal.addEventListener("abort", () => {
    observer.disconnect();
    viewer?.dispose();
  });
  let drag: { id: number; x: number; angle: number; width: number } | undefined,
    moved = false;
  hit.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || drag) return;
      moved = false;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        angle: yaw.x,
        width: region.clientWidth,
      };
      hit.setPointerCapture(e.pointerId);
    },
    options,
  );
  region.addEventListener(
    "pointermove",
    (e) => {
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 4 || moved) {
          moved = true;
          yaw.to = drag.angle + (dx * 320) / drag.width;
          yaw.x = yaw.to;
          yaw.v = 0;
          fx.requestRender();
        }
      } else if (e.pointerType === "mouse" && !state.reduced) {
        const rect = region.getBoundingClientRect();
        tilt.to = 14 * ((e.clientX - rect.left) / rect.width - 0.5);
        lean.to = 17 * ((e.clientY - rect.top) / rect.height - 0.5);
      }
    },
    options,
  );
  const reset = () => {
    tilt.to = lean.to = 0;
  };
  hit.addEventListener(
    "lostpointercapture",
    () => {
      drag = undefined;
    },
    options,
  );
  region.addEventListener("pointerleave", reset, options);
  addEventListener(
    "blur",
    () => {
      reset();
      drag = undefined;
    },
    options,
  );
  function bloom() {
    if (state.reduced) return;
    zoom.x = 0.947;
    zoom.v = 1.45;
    fx.requestRender();
  }
  function showFront() {
    yaw.to = start + 360 * Math.round((yaw.to - start) / 360);
    fx.requestRender();
  }
  function syncInspection() {
    const text = viewer
      ? open.to
        ? "Put it back"
        : "Take it apart"
      : open.to
        ? "Step back"
        : "Look closer";
    element("inspect-label").textContent = text;
    pressed(hit, !!open.to);
    hit.setAttribute("aria-label", text);
    hit.shadowRoot?.querySelector("button")?.setAttribute("aria-label", text);
  }
  hit.addEventListener(
    "click",
    (e) => {
      if (e.detail && moved) return;
      if (hero) {
        if (Math.cos((yaw.to * Math.PI) / 180) < 0.85) showFront();
        else yaw.to += 180;
        bloom();
      } else {
        open.to = open.to ? 0 : 1;
        syncInspection();
        yaw.to =
          (open.to ? -58 : start) + 360 * Math.round((yaw.to - start) / 360);
      }
      fx.requestRender();
    },
    options,
  );
  hit.addEventListener(
    "keydown",
    (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
      e.preventDefault();
      if (e.key === "Home") showFront();
      else yaw.to += e.key === "ArrowRight" ? 20 : -20;
      fx.requestRender();
    },
    options,
  );
  function frame(dt: number) {
    if (!visible) return;
    if (state.reduced) reset();
    const yawAngle = yaw.step(dt) + tilt.step(dt),
      pitch = lean.step(dt) + 10,
      expanded = open.step(dt),
      size = zoom.step(dt);
    if (viewer) {
      viewer.draw({
        yaw: yawAngle,
        pitch,
        spin: hero ? 11 : -7,
        open: expanded,
        zoom: size * (1 - expanded * 0.26),
        edition: state.edition,
        volume: state.volume,
      });
    } else {
      const angle = Math.sin(((yawAngle - start) * Math.PI) / 360) * 22;
      const transform = `rotate(${angle.toFixed(2)}deg) scale(${(size + expanded * 0.33).toFixed(3)})`;
      if (lastTransform !== transform) {
        svg.style.transform = transform;
        lastTransform = transform;
      }
    }
  }
  return {
    frame,
    bloom,
    keys,
    showFront,
    get visible() {
      return visible;
    },
  };
}

export function createProduct(
  state: AppState,
  fx: SakugaFX,
  onNote: (index: number, node: SVGGElement) => void,
) {
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const hero = turntable("hero", state, fx, abort.signal),
    detail = turntable("detail", state, fx, abort.signal);
  const contacts = new Map<number, number>(),
    timers = new Map<number, number>();
  let previousBeat = -1;
  function light(i: number, manual = false) {
    const key = hero.keys[i];
    key.strength = manual ? 1 : 0.32;
    key.node.dataset.struck = manual ? "note" : "beat";
    clearTimeout(timers.get(i));
    timers.set(
      i,
      window.setTimeout(
        () => {
          delete key.node.dataset.struck;
          key.strength = 0;
          fx.requestRender();
        },
        manual ? 270 : 145,
      ),
    );
    fx.requestRender();
  }
  function strike(i: number) {
    light(i, true);
    onNote(i, hero.keys[i].node);
  }
  hero.keys.forEach(({ node }, i) => {
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-label", "Play petal " + (i + 1));
    node.setAttribute("aria-keyshortcuts", String(i + 1));
    node.addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!e.repeat) strike(i);
      },
      options,
    );
    node.addEventListener(
      "click",
      (e) => {
        if (!e.detail) strike(i);
      },
      options,
    );
    node.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        contacts.set(e.pointerId, i);
        node.setPointerCapture(e.pointerId);
        strike(i);
      },
      options,
    );
    node.addEventListener(
      "lostpointercapture",
      (e) => contacts.delete(e.pointerId),
      options,
    );
    node.addEventListener(
      "pointermove",
      (e) => {
        if (!contacts.has(e.pointerId)) return;
        const over = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest(".grille-petal");
        const key = hero.keys.findIndex((p) => p.node === over);
        if (key < 0 || key === contacts.get(e.pointerId)) return;
        contacts.set(e.pointerId, key);
        strike(key);
      },
      options,
    );
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (
        !hero.visible ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat ||
        !/^[1-5]$/.test(e.key) ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        e
          .composedPath()
          .some(
            (n) =>
              n instanceof HTMLElement &&
              (n.isContentEditable ||
                n.matches("input,textarea,select,[role=spinbutton]")),
          )
      )
        return;
      if (
        hero.keys[0].node.closest<SVGGElement>(".speaker-grille")?.style
          .visibility === "hidden"
      )
        hero.showFront();
      strike(Number(e.key) - 1);
    },
    options,
  );
  return {
    frame(dt: number) {
      hero.frame(dt);
      detail.frame(dt);
    },
    bloom: hero.bloom,
    beat(step: number) {
      if (step === previousBeat || !hero.visible) return;
      previousBeat = step;
      light([0, 2, 4, 1, 3, 1, 4, 2][step % 8]);
    },
    strum() {
      hero.showFront();
      hero.keys.forEach((_, i) => fx.later(70 * i, () => light(i, true)));
    },
    dispose() {
      for (const timer of timers.values()) clearTimeout(timer);
      abort.abort();
    },
  };
}
