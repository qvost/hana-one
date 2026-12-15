import * as T from "three";
import type { SakugaFX } from "./sakuga";

const tau = 2 * Math.PI;
// Parameterize each petal from the throat to a split tip, curving up at the sides.
function silk() {
  const pos: number[] = [],
    colors: number[] = [],
    triangles: number[] = [];
  const across = 32,
    along = 24;
  for (let i = 0; i <= along; i++)
    for (let j = 0; j <= across; j++) {
      const t = i / along,
        s = (j / across) * 2 - 1;
      const tip = 0.13 * Math.exp(-Math.abs(s) * 11) + s * s * 0.27;
      const width = 0.48 * Math.sin(Math.pow(t, 0.84) * 2.46) ** 0.72;
      const x = s * width,
        y = t * (1 - tip * t ** 3) + 0.036,
        z =
          0.22 * t * t +
          0.104 * s * s * t +
          0.018 * Math.cos(13 * s + t * 3) * t * t +
          0.105 * t * s;
      pos.push(x, y, z);
      const vein = 0.09 * Math.cos(s * 32 + t * 2) * t * (1 - t);
      colors.push(0.96, 0.12 + 0.82 * t + vein, 0.23 + 0.8 * t + vein);
      const n = i * (across + 1) + j;
      if (i && j)
        triangles.push(
          n - across - 2,
          n - across - 1,
          n,
          n - across - 2,
          n,
          n - 1,
        );
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  return geo;
}
export function createBlossom(
  host: HTMLElement,
  fx: SakugaFX,
  signal: AbortSignal,
) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  const renderer = context
    ? new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
    : null;
  const flat = renderer ? null : canvas.getContext("2d");
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, 0.1, 20),
    flower = new T.Group();
  camera.position.z = 6;
  scene.add(flower);
  const light = new T.DirectionalLight(0xfffefa, 2.05);
  light.position.set(-4, 6, 4);
  scene.add(light, new T.HemisphereLight(0xfff4ec, 0xff9aaf, 1.85));
  const petal = silk();
  const mats = Array.from(
    { length: 3 },
    () =>
      new T.MeshPhongMaterial({
        side: T.DoubleSide,
        shininess: 19,
        specular: 0x251e24,
        vertexColors: true,
      }),
  );
  const gold = new T.MeshPhongMaterial({ color: 0xf1a048, specular: 0xffdf94 });
  const thread = new T.MeshLambertMaterial({ color: 0xffdfc5 });
  const stem = new T.CylinderGeometry(0.003, 0.007, 1, 6),
    pollen = new T.SphereGeometry(0.021, 10, 7);
  const filaments = new T.InstancedMesh(stem, thread, 53),
    anthers = new T.InstancedMesh(pollen, gold, 53);
  const temp = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  for (let i = 0; i < 53; i++) {
    const a = i * 2.39996,
      r = 0.032 + 0.205 * Math.sqrt(i / 53);
    const v = new T.Vector3(
      Math.cos(a) * r,
      Math.sin(a) * r,
      0.33 - 0.48 * r + 0.061 * Math.sin(i * 51),
    );
    temp.position.copy(v).multiplyScalar(0.5);
    temp.scale.set(1, v.length(), 1);
    temp.quaternion.setFromUnitVectors(up, v.clone().normalize());
    temp.updateMatrix();
    filaments.setMatrixAt(i, temp.matrix);
    temp.position.copy(v);
    temp.scale.setScalar(0.78 + 0.22 * Math.cos(i * 11));
    temp.updateMatrix();
    anthers.setMatrixAt(i, temp.matrix);
  }
  flower.add(filaments, anthers);
  const layers = mats.map((mat) => new T.InstancedMesh(petal, mat, 9));
  flower.add(...layers);
  // Only rebuild petal transforms when the flower changes shape.
  function shape(openness: number) {
    for (const [l, layer] of layers.entries()) {
      layer.visible = l < rings;
      layer.count = petals;
      temp.position.set(0, 0, l * 0.042);
      temp.scale.setScalar(1 - l * 0.23);
      for (let i = 0; i < petals; i++) {
        const a =
          (i * tau) / petals + (l * Math.PI) / petals + Number(seed[l]) * 0.042;
        temp.rotation.set(
          (1 - openness) * 1.07 + l * 0.19,
          0.14 * Math.cos(i * 2 + l + Number(seed[3])),
          a,
          "ZXY",
        );
        temp.updateMatrix();
        layer.setMatrixAt(i, temp.matrix);
      }
      layer.instanceMatrix.needsUpdate = true;
    }
  }
  let seed = "4720",
    hue = 342,
    order = [0, 1, 2],
    rings = 3,
    petals = 5,
    speed = 0.4,
    auto = true;
  const spread = new fx.Spring(1, 95, 15),
    roll = new fx.Spring(0.16, 110, 16),
    tilt = new fx.Spring(-0.32, 120, 17);
  let previousOpenness = 0,
    spin = 0,
    visible = false,
    changed = true,
    drag: { x: number; angle: number } | undefined,
    dragged = false;
  function paint() {
    for (const [l, mat] of mats.entries()) {
      mat.color.setHSL(
        ((hue + order[l] * 8) % 360) / 360,
        0.91,
        [0.87, 0.77, 0.64][order[l]],
        T.SRGBColorSpace,
      );
    }
    host.style.setProperty("--hue", String(hue));
    changed = true;
    fx.requestRender();
  }
  function recolor(v: number) {
    hue = (v + 360) % 360;
    paint();
  }
  function plant(code: string) {
    seed = code;
    petals = 5 + ((Number(seed[1]) + 3) % 5);
    rings = 1 + (Number(seed[2]) % 3);
    hue = (Number(seed) + 302) % 360;
    order = [0, 1, 2];
    spread.to = 1;
    roll.to += 0.8;
    if (!fx.calm) spread.x = 0.18;
    paint();
  }
  function reset() {
    seed = "4720";
    hue = 342;
    order = [0, 1, 2];
    rings = 3;
    petals = 5;
    speed = 0.4;
    auto = true;
    spread.to = 1;
    roll.to = 0.16;
    tilt.to = -0.32;
    spin = 0;
    paint();
  }
  function turn(angle: number) {
    roll.to += angle;
    fx.requestRender();
  }
  const options = { signal };
  host.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
      dragged = false;
      drag = { x: e.clientX, angle: roll.x };
      host.setPointerCapture(e.pointerId);
    },
    options,
  );
  host.addEventListener(
    "pointermove",
    (e) => {
      const r = host.getBoundingClientRect();
      if (drag) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 4) dragged = true;
        roll.to = drag.angle + (dx / r.width) * tau;
        fx.requestRender();
      } else if (!fx.calm)
        tilt.to = ((e.clientY - r.top - r.height * 0.5) / r.height) * 1.4;
    },
    options,
  );
  host.addEventListener(
    "lostpointercapture",
    () => {
      drag = undefined;
    },
    options,
  );
  host.addEventListener(
    "pointerleave",
    () => {
      tilt.to = -0.32;
    },
    options,
  );
  host.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        turn(e.key === "ArrowLeft" ? -0.6 : 0.6);
      }
    },
    options,
  );
  host.addEventListener(
    "click",
    (e) => {
      if (e.detail && dragged) return;
      spread.to = spread.to > 0.65 ? 0.12 : 1;
      fx.requestRender();
    },
    options,
  );
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    changed = true;
    fx.requestRender();
  });
  observer.observe(host);
  const resize = new ResizeObserver(() => {
    const w = Math.min(820, host.clientWidth * Math.min(devicePixelRatio, 1.5));
    if (renderer) renderer.setSize(w, w, false);
    else canvas.width = canvas.height = w;
    changed = true;
    fx.requestRender();
  });
  resize.observe(host);
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      changed = true;
      fx.requestRender();
    },
    options,
  );
  // Use the same seed and petal controls when hardware rendering is unavailable.
  function illustrate(c: CanvasRenderingContext2D, openness: number) {
    const w = canvas.width;
    c.resetTransform();
    c.clearRect(0, 0, w, w);
    c.translate(w / 2, w / 2);
    c.scale(w * 0.39, w * 0.39);
    for (let l = 0; l < rings; l++) {
      const size = (1 - 0.22 * l) * (0.46 + 0.54 * openness);
      const tint = hue + 8 * order[l];
      c.save();
      c.scale(size, size);
      c.rotate((l * Math.PI) / petals + Number(seed[l]) * 0.042);
      const glaze = c.createLinearGradient(0, 0, 0, -1);
      glaze.addColorStop(0, `hsl(${tint} 64% 34%)`);
      glaze.addColorStop(1, `hsl(${tint} 94% ${91 - order[l] * 9}%)`);
      c.fillStyle = glaze;
      for (let i = 0; i < petals; i++) {
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(-0.38, -0.29, -0.48, -0.94, -0.06, -1);
        c.lineTo(0, -0.89);
        c.lineTo(0.08, -1);
        c.bezierCurveTo(0.5, -0.88, 0.35, -0.18, 0, 0);
        c.fill();
        c.rotate(tau / petals);
      }
      c.restore();
    }
    c.fillStyle = "#ffc562";
    for (let i = 1; i < 42; i++) {
      const r = 0.024 * Math.sqrt(i);
      c.beginPath();
      c.arc(r * Math.cos(i * 2.4), r * Math.sin(i * 2.4), 0.021, 0, tau);
      c.fill();
    }
  }
  const stop = fx.scene(
    (_p, _t, dt) => {
      if (!visible) return;
      if (auto && !fx.calm && !drag) spin += dt * speed * 0.45;
      const openness = spread.step(dt),
        angle = roll.step(dt) + spin,
        pitch = tilt.step(dt);
      if (
        !changed &&
        Math.abs(angle - flower.rotation.z) < 0.0002 &&
        Math.abs(pitch - flower.rotation.x) < 0.0002 &&
        Math.abs(openness - previousOpenness) < 0.0002
      )
        return;
      flower.rotation.set(pitch, 0.26 * Math.sin(angle), angle, "XYZ");
      if (changed || Math.abs(openness - previousOpenness) > 0.00001) {
        if (flat) illustrate(flat, openness);
        else shape(openness);
      }
      flower.scale.setScalar(0.85 + 0.15 * openness);
      if (renderer) renderer.render(scene, camera);
      else
        canvas.style.transform = `rotate(${angle}rad) scaleY(${Math.cos(pitch)})`;
      previousOpenness = openness;
      changed = false;
    },
    () => false,
  );
  signal.addEventListener("abort", () => {
    stop();
    observer.disconnect();
    resize.disconnect();
    for (const disposable of [
      filaments,
      anthers,
      ...layers,
      ...mats,
      petal,
      gold,
      thread,
      stem,
      pollen,
      renderer,
    ])
      disposable?.dispose();
  });
  reset();
  return {
    reset,
    plant,
    recolor,
    turn,
    get order() {
      return order;
    },
    get count() {
      return petals;
    },
    get rings() {
      return rings;
    },
    get seed() {
      return seed;
    },
    get hue() {
      return hue;
    },
    get auto() {
      return auto;
    },
    get speed() {
      return speed;
    },
    wind(v: number) {
      speed = v;
      auto = true;
      turn(v * 0.12);
    },
    motion(v: boolean) {
      auto = v;
      changed = true;
      fx.requestRender();
    },
    layers(v: number) {
      rings = v;
      paint();
    },
    petals(v: number) {
      petals = v;
      paint();
    },
    arrange(v: number[]) {
      order = v;
      paint();
    },
    grow(v: number) {
      spread.to = v;
      changed = true;
      fx.requestRender();
    },
    front() {
      spin = roll.to = tilt.to = 0;
      fx.requestRender();
    },
  };
}
