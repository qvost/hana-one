import source from "./art/speaker.svg?raw";
import type { AppState, Edition } from "./state";
import { editions } from "./state";
import { element, pressed } from "./sakuga";
import type { SakugaFX } from "./sakuga";
export function productMarkup(id: string) {
  return source.replaceAll("hana-", `${id}-`);
}
export function finishStyle(edition: Edition) {
  const finish = editions[edition];
  return `--ceramic-light:${finish.light};--ceramic-body:${finish.body};--ceramic-shade:${finish.shade};--ceramic-grille:${finish.grille};--ceramic-led:${finish.led}`;
}
export function createProduct(state: AppState, fx: SakugaFX) {
  const hero = element("hero-product"),
    detail = element("detail-product"),
    region = element("hero-art"),
    hit = element("turn-product");
  hero.innerHTML = productMarkup("hero");
  detail.innerHTML = productMarkup("detail");
  const inspection = createInspection(state, fx);
  const x = new fx.Spring(0, 145, 22),
    y = new fx.Spring(0, 145, 22),
    squash = new fx.Spring(1, 350, 24),
    hover = new fx.Spring(0, 190, 23),
    turn = new fx.Spring(0, 155, 20);
  const petals = [...hero.querySelectorAll<SVGGElement>(".grille-petal")].map(
    (node, i) => ({
      node,
      angle: i * 72,
      spring: new fx.Spring(1, 220 + i * 12, 17 + i),
      last: "",
    }),
  );
  const abort = new AbortController(),
    options = { signal: abort.signal };
  let bounds = region.getBoundingClientRect(),
    visible = true,
    lastTransform = "",
    activeTurn = false;
  const measure = () => {
    bounds = region.getBoundingClientRect();
  };
  const resize = new ResizeObserver(measure);
  resize.observe(region);
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (!visible) {
        x.to = y.to = 0;
        squash.to = 1;
        hover.to = 0;
      }
    },
    { threshold: 0 },
  );
  observer.observe(region);
  addEventListener("scroll", measure, { ...options, passive: true });
  addEventListener("resize", measure, options);
  region.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse" || state.reduced) return;
      const nx = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
        ny = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      x.to = nx * 8;
      y.to = ny * -6;
      hover.to = 1;
      for (const p of petals)
        p.spring.to =
          1 +
          (nx * Math.sin((p.angle * Math.PI) / 180) -
            ny * Math.cos((p.angle * Math.PI) / 180)) *
            0.018;
    },
    options,
  );
  const resetHover = () => {
    x.to = y.to = hover.to = 0;
    squash.to = 1;
    for (const p of petals) p.spring.to = 1;
  };
  region.addEventListener("pointerleave", resetHover, options);
  region.addEventListener("pointercancel", resetHover, options);
  addEventListener("blur", resetHover, options);
  document.addEventListener("keydown", resetHover, options);
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "mouse") resetHover();
    },
    options,
  );
  hit.addEventListener(
    "pointerdown",
    () => {
      if (!state.reduced) squash.to = 0.965;
    },
    options,
  );
  const release = () => {
    squash.to = 1;
  };
  for (const event of ["pointerup", "pointercancel", "blur"])
    addEventListener(event, release, options);
  function bloom() {
    if (state.reduced) return;
    squash.x = 0.97;
    squash.v = 1.2;
    for (const p of petals) {
      p.spring.x = 0.94;
      p.spring.v = 1.5;
    }
    fx.requestRender();
  }
  function rotate() {
    activeTurn = !activeTurn;
    turn.to = activeTurn ? 20 : 0;
    bloom();
    const p = fx.at(region);
    if (!state.reduced)
      fx.ring(p.x, p.y + 30, { rx: 120, ry: 32, w: 1, life: 0.65 });
  }
  hit.addEventListener("click", rotate, options);
  hit.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        turn.to = Math.max(
          -18,
          Math.min(24, turn.to + (event.key === "ArrowRight" ? 8 : -8)),
        );
        fx.requestRender();
      }
    },
    options,
  );
  function frame(dt: number) {
    inspection.frame(dt);
    if (!visible && !state.reduced) return;
    if (state.reduced) {
      x.to = y.to = hover.to = 0;
      squash.to = 1;
      for (const p of petals) p.spring.to = 1;
    }
    const rx = y.step(dt),
      ry = x.step(dt),
      scale = squash.step(dt) * (1 + hover.step(dt) * 0.015),
      rotation = turn.step(dt);
    const transform = `rotateX(${rx.toFixed(4)}deg) rotateY(${ry.toFixed(4)}deg) rotate(${rotation.toFixed(4)}deg) scale(${(1 + (1 - scale) * 0.65).toFixed(5)},${scale.toFixed(5)})`;
    if (transform !== lastTransform) {
      hero.style.transform = transform;
      lastTransform = transform;
    }
    for (const p of petals) {
      const scale = p.spring.step(dt);
      const transform = `rotate(${p.angle} 330 325) translate(330 325) scale(${scale.toFixed(5)}) translate(-330 -325)`;
      if (transform !== p.last) {
        p.node.setAttribute("transform", transform);
        p.last = transform;
      }
    }
  }
  return {
    frame,
    bloom,
    dispose() {
      abort.abort();
      resize.disconnect();
      observer.disconnect();
      inspection.dispose();
    },
  };
}

function createInspection(state: AppState, fx: SakugaFX) {
  const region = element("material-art"),
    image = element("detail-product"),
    hit = element("inspect-material"),
    label = element("inspect-label");
  const x = new fx.Spring(0, 150, 23),
    y = new fx.Spring(0, 150, 23),
    hover = new fx.Spring(0, 190, 24),
    zoom = new fx.Spring(1, 150, 23);
  const abort = new AbortController(),
    options = { signal: abort.signal };
  let bounds = region.getBoundingClientRect(),
    visible = false,
    inspected = false,
    last = "";
  const measure = () => {
    bounds = region.getBoundingClientRect();
  };
  const resize = new ResizeObserver(measure);
  resize.observe(region);
  function leave() {
    x.to = y.to = hover.to = 0;
    zoom.to = inspected ? 1.2 : 1;
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) leave();
  });
  observer.observe(region);
  addEventListener("resize", measure, options);
  addEventListener(
    "scroll",
    () => {
      measure();
      leave();
    },
    { ...options, passive: true },
  );
  addEventListener("blur", leave, options);
  region.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse" || state.reduced) return;
      x.to = Math.max(
        -1,
        Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2),
      );
      y.to = Math.max(
        -1,
        Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2),
      );
      hover.to = 1;
      zoom.to = inspected ? 1.2 : 1.045;
    },
    options,
  );
  region.addEventListener("pointerleave", leave, options);
  region.addEventListener("pointercancel", leave, options);
  region.addEventListener(
    "focusin",
    () => {
      if (!state.reduced) {
        hover.to = 1;
        zoom.to = inspected ? 1.2 : 1.045;
      }
    },
    options,
  );
  region.addEventListener("focusout", leave, options);
  hit.addEventListener(
    "click",
    () => {
      inspected = !inspected;
      region.dataset.inspected = String(inspected);
      pressed(hit, inspected);
      label.textContent = inspected ? "Step back" : "Look closer";
      const description = inspected
        ? "Step back from the ceramic finish"
        : "Look closer at the ceramic finish";
      hit.setAttribute("aria-label", description);
      hit.shadowRoot
        ?.querySelector("button")
        ?.setAttribute("aria-label", description);
      zoom.to = inspected ? 1.2 : 1;
      if (!state.reduced) {
        const px = bounds.left + scrollX + bounds.width * 0.5,
          py = bounds.top + scrollY + bounds.height * 0.45;
        fx.ring(px, py, { rx: 90, ry: 90, w: 1, life: 0.55 });
        fx.shards(px + 60, py - 55, {
          n: 3,
          size: 3,
          speed: 45,
          grav: 50,
          life: 0.6,
        });
        fx.sfx(
          "kachi",
          bounds.right + scrollX - 65,
          bounds.top + scrollY + 80,
          { size: 55, life: 0.65, rot: -0.1 },
        );
      }
      fx.requestRender();
    },
    options,
  );
  return {
    frame(dt: number) {
      if (!visible && !state.reduced) return;
      if (state.reduced) leave();
      const px = x.step(dt),
        py = y.step(dt),
        light = hover.step(dt),
        scale = zoom.step(dt),
        transform = `translate3d(${(-px * 12).toFixed(3)}px,${(-py * 9).toFixed(3)}px,0) rotate(${(13 + px * 1.5).toFixed(3)}deg) scale(${scale.toFixed(4)})`;
      const next = `${transform},${light.toFixed(4)},${px.toFixed(3)},${py.toFixed(3)}`;
      if (next === last) return;
      last = next;
      image.style.transform = transform;
      region.style.setProperty("--material-hover", light.toFixed(4));
      region.style.setProperty("--light-x", `${(50 + px * 36).toFixed(2)}%`);
      region.style.setProperty("--light-y", `${(50 + py * 36).toFixed(2)}%`);
      region.style.setProperty("--light-shift", `${(px * 20).toFixed(3)}px`);
    },
    dispose() {
      abort.abort();
      resize.disconnect();
      observer.disconnect();
    },
  };
}
