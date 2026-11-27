import type { AppState } from "./state";
import type { SakugaFX } from "./sakuga";
import { element } from "./sakuga";
const petalShape = new Path2D("M0-4C4-6 6-1 0 5C-5 1-5-5 0-4Z");
export function createAtmosphere(state: AppState, fx: SakugaFX) {
  const hero = element("hero-art"),
    flower = element("sound-flower");
  const particles = Array.from({ length: 12 }, (_, i) => ({
    x: (i * 0.173) % 1,
    y: (i * 0.289) % 1,
    phase: i * 1.7,
    size: 1.5 + (i % 3) * 0.45,
    vx: 0,
    vy: 0,
  }));
  let rect = hero.getBoundingClientRect(),
    flowerRect = flower.getBoundingClientRect(),
    time = 0,
    gust = 0,
    pointerX = 0,
    pointerY = 0,
    pointerInside = false,
    visible = true,
    lastFlower = "";
  const measure = () => {
    rect = hero.getBoundingClientRect();
    flowerRect = flower.getBoundingClientRect();
  };
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const resize = new ResizeObserver(measure);
  resize.observe(hero);
  resize.observe(flower);
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.target === hero) visible = entry.isIntersecting;
  });
  observer.observe(hero);
  addEventListener("resize", measure, options);
  addEventListener("scroll", measure, { ...options, passive: true });
  hero.addEventListener(
    "pointermove",
    (event) => {
      pointerInside = event.pointerType === "mouse" && !state.reduced;
      pointerX = event.clientX - rect.left;
      pointerY = event.clientY - rect.top;
    },
    options,
  );
  hero.addEventListener(
    "pointerleave",
    () => {
      pointerInside = false;
    },
    options,
  );
  addEventListener(
    "scroll",
    () => {
      pointerInside = false;
    },
    { ...options, passive: true },
  );
  addEventListener(
    "blur",
    () => {
      pointerInside = false;
    },
    options,
  );
  function frame(dt: number) {
    if (state.reduced) {
      if (lastFlower !== "none") {
        flower.style.transform = "none";
        lastFlower = "none";
      }
      return;
    }
    time += dt;
    gust *= Math.exp(-dt * 3);
    const ctx = fx.g;
    if (visible) {
      for (const p of particles) {
        if (pointerInside) {
          const dx = p.x * rect.width - pointerX,
            dy = p.y * rect.height - pointerY,
            distance = Math.hypot(dx, dy);
          if (distance > 1 && distance < 115) {
            const force = (1 - distance / 115) * 130;
            p.vx += (dx / distance) * force * dt;
            p.vy += (dy / distance) * force * dt;
          }
        }
        const drag = Math.exp(-dt * 2.2);
        p.vx *= drag;
        p.vy *= drag;
        p.x += dt * (0.012 + gust * 0.04 + p.vx / rect.width);
        p.y += dt * (0.012 + p.vy / rect.height);
        if (p.x > 1.06) p.x = -0.06;
        if (p.y > 1.05) p.y = -0.05;
        if (p.x < -0.07) p.x = 1.05;
        if (p.y < -0.06) p.y = 1.04;
        ctx.save();
        ctx.translate(
          rect.left + scrollX + p.x * rect.width,
          rect.top + scrollY + p.y * rect.height,
        );
        ctx.rotate(p.phase + time * 0.15);
        ctx.scale(p.size, p.size * 0.7);
        ctx.fillStyle = fx.P.accent;
        ctx.globalAlpha = 0.18;
        ctx.fill(petalShape);
        ctx.restore();
      }
    }
    if (flowerRect.bottom > 0 && flowerRect.top < innerHeight) {
      const pulse = state.playing ? 1 + Math.sin(time * 4) * 0.045 : 1,
        rotate = state.playing ? Math.sin(time * 0.5) * 8 : 0;
      const transform = `rotate(${rotate}deg) scale(${pulse})`;
      if (transform !== lastFlower) {
        flower.style.transform = transform;
        lastFlower = transform;
      }
      if (state.playing) {
        ctx.save();
        ctx.strokeStyle = fx.P.accent;
        for (let i = 0; i < 2; i++) {
          const phase = (time * 0.3 + i * 0.5) % 1;
          ctx.globalAlpha = (1 - phase) * 0.16;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.arc(
            flowerRect.left + scrollX + flowerRect.width / 2,
            flowerRect.top + scrollY + flowerRect.height / 2,
            flowerRect.width * (0.6 + phase * 0.7),
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }
  return {
    frame,
    gust() {
      gust = 1;
    },
    dispose() {
      abort.abort();
      resize.disconnect();
      observer.disconnect();
    },
  };
}
