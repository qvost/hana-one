import type { AppState } from "./state";
import type { SakugaFX } from "./sakuga";
import { element } from "./sakuga";

const petal = new Path2D(
  "M0 8C-8 3 -7 -7 -2 -8Q-1 -8 0 -5Q1 -8 2 -8C8 -7 6 4 0 8",
);
const fold = new Path2D("M0 8Q3 -1 1 -6C7 -10 8 3 0 8");
const colors = ["#fc6c8a", "#ffa3ac", "#ed6280", "#ffc4bc", "#f896ab"];
const tau = 2 * Math.PI;
const rand = Math.random;
function seed(i: number) {
  return {
    x: (i * 0.618 + 0.03) % 1,
    y: (i * 0.4142 + 0.107) % 1,
    vx: 0,
    vy: 0,
    phase: rand() * tau,
    size: 0.44 + rand() ** 2 * 1.1,
    color: colors[i % colors.length],
    age: 0,
    life: 0,
  };
}
export function createGarden(
  state: AppState,
  fx: SakugaFX,
  signal: AbortSignal,
) {
  const field = document.querySelector<HTMLElement>(".garden")!,
    hero = element("hero-art");
  const canopy = field.querySelector<HTMLElement>(".canopy")!,
    sprig = field.querySelector<HTMLElement>(".sprig")!;
  const mobile = matchMedia("(max-width:800px)");
  const fieldPetals = Array.from({ length: 58 }, (_, i) => seed(i));
  const sparks: ReturnType<typeof seed>[] = [];
  let width = 0,
    height = 0,
    cx = 0,
    cy = 0,
    time = 0,
    charge = 0,
    wind = 0,
    mx = -300,
    my = -300;
  function measure() {
    width = field.clientWidth;
    height = field.clientHeight;
    const c = fx.at(hero, 0.49, 0.48);
    cx = c.x;
    cy = c.y;
  }
  const resize = new ResizeObserver(measure);
  resize.observe(field);
  resize.observe(hero);
  measure();
  document.addEventListener(
    "pointermove",
    (e) => {
      mx = e.pageX;
      my = e.pageY;
    },
    { signal, passive: true },
  );
  document.addEventListener(
    "pointerleave",
    () => {
      mx = my = -300;
    },
    { signal },
  );
  signal.addEventListener("abort", () => resize.disconnect());
  function scatter(x: number, y: number, n: number) {
    if (state.reduced) return;
    const big = n > 20;
    if (big) wind = 1;
    const count = mobile.matches ? Math.ceil(n * 0.66) : n;
    for (let i = 0; i < count; i++) {
      const p = seed(i),
        a = (tau * (i + rand())) / count;
      const speed = big
        ? (mobile.matches ? 540 : 900) * (0.3 + rand())
        : 90 + rand() * 235;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * speed;
      p.vy = Math.sin(a) * speed - (big ? 160 : 100);
      p.life = big ? 1.8 + rand() * 2.2 : 0.55 + rand() * 0.55;
      sparks.push(p);
    }
    if (sparks.length > 210) sparks.splice(0, sparks.length - 210);
    fx.requestRender();
  }
  function draw(
    p: ReturnType<typeof seed>,
    x: number,
    y: number,
    alpha: number,
    spin: number,
  ) {
    const ctx = fx.g,
      angle = p.phase + time * (0.9 + p.size * 0.3) + spin;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + 0.55 * Math.sin(2 * angle));
    ctx.scale(p.size * (0.13 + 0.85 * Math.abs(Math.cos(angle * 1.6))), p.size);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fill(petal);
    ctx.globalAlpha = alpha * 0.57;
    ctx.fillStyle = "#fff3de";
    ctx.fill(fold);
    ctx.restore();
  }
  function paints() {
    return !state.reduced && scrollY < height;
  }
  function frame(dt: number) {
    if (!paints()) {
      sparks.length = 0;
      if (canopy.style.rotate) canopy.style.rotate = sprig.style.rotate = "";
      return;
    }
    time += dt;
    wind *= Math.exp(-dt * 2.25);
    const sway =
      Math.sin(time * 0.82) * 0.62 + wind * Math.sin(time * 14) * 2.4;
    canopy.style.rotate = `${sway.toFixed(2)}deg`;
    sprig.style.rotate = `${(-sway * 0.87).toFixed(2)}deg`;
    const total = mobile.matches ? 29 : fieldPetals.length,
      drag = Math.exp(-dt * 3.4);
    for (let i = 0; i < total; i++) {
      const p = fieldPetals[i],
        px = p.x * width,
        py = p.y * height;
      const dx = px - mx,
        dy = py - my,
        distance = Math.hypot(dx, dy);
      if (distance < 125 && distance > 0) {
        const f = ((1 - distance / 125) * dt * 950) / distance;
        p.vx += dx * f;
        p.vy += dy * f;
      }

      p.vx *= drag;
      p.vy *= drag;
      p.x +=
        (dt * (Math.sin(time + p.phase) * 25 - 18 + p.vx - 110 * wind)) / width;
      p.y += (dt * (14 + 18 * p.size + p.vy)) / height;
      if (p.x < -0.03) p.x = 1.03;
      if (p.x > 1.04) p.x = -0.025;
      if (p.y > 1.02 || p.y < -0.04) p.y = -0.02;
      const t = charge * charge,
        a = i * 2.4 + time * 2 + charge * 4;
      const r =
        Math.min(230, width * 0.24) * (1.6 - charge) * (0.5 + 0.5 * p.size);
      const overCopy = mobile.matches
        ? py < height * 0.43
        : px < width * 0.46 && py > height * 0.18 && py < height * 0.67;
      const alpha = overCopy ? 0.09 : 0.83;
      draw(
        p,
        px * (1 - t) + (cx + Math.cos(a) * r) * t,
        py * (1 - t) + (cy + Math.sin(a) * r) * t,
        Math.min(1, alpha + t) * Math.min(1, Math.max(0, (height - py) / 135)),
        charge * 7,
      );
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.age += dt;
      if (p.age > p.life) {
        sparks.splice(i, 1);
        continue;
      }
      const drag = Math.exp(-dt * 1.65);
      p.vx *= drag;
      p.vy = p.vy * drag + dt * 198;
      p.x += dt * (p.vx + Math.sin(time * 3 + p.phase) * 38);
      p.y += dt * p.vy;
      draw(p, p.x, p.y, Math.min(1, (p.life - p.age) * 2.4), p.age * 3);
    }
  }
  return {
    frame,
    paints,
    scatter,
    gather(value: number) {
      charge = value;
    },
    gust() {
      wind = 1;
    },
  };
}
