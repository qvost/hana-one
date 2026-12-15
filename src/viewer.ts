import { OrthographicCamera, WebGLRenderer, Vector3 } from "three";
import { buildSpeaker } from "./sculpture";
import type { Edition } from "./state";

export type Pose = {
  yaw: number;
  pitch: number;
  spin: number;
  zoom: number;
  open: number;
  volume: number;
  edition: Edition;
};
export type Key = { node: SVGGElement; strength: number };
const rad = Math.PI / 180;
export function createViewer(
  host: HTMLElement,
  keys: Key[],
  redraw: () => void,
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
) {
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const speaker = buildSpeaker(),
    camera = new OrthographicCamera(-320, 320, 320, -320, 10, 3000);
  camera.position.z = 1500;
  canvas.setAttribute("aria-hidden", "true");
  const hero = keys.length > 0;
  keys.forEach(({ node }, i) =>
    node.setAttribute(
      "transform",
      "rotate(" +
        i * 72 +
        " 330 325) translate(330 0) scale(.89 1) translate(-330 0)",
    ),
  );
  const svg = host.querySelector("svg")!,
    grille = svg.querySelector<SVGGElement>(".speaker-grille")!;
  const object = svg.querySelector(".speaker-object")!;
  const focus = () => {
    previous = undefined;
    redraw();
  };
  canvas.addEventListener("webglcontextrestored", focus);
  let width = 0,
    height = 0,
    previous: Pose | undefined;
  const lastKeys = keys.map(() => 0);
  const resize = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(
      devicePixelRatio,
      1.5,
      1080 / Math.max(width, height),
    );
    renderer.setSize(
      Math.round(width * ratio),
      Math.round(height * ratio),
      false,
    );
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const unit = hero
      ? Math.max(598 / height, 527 / width)
      : Math.max(624 / height, 605 / width);
    camera.top = (height * unit) / 2;
    camera.bottom = -camera.top;
    camera.right = (width * unit) / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    focus();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  host.prepend(canvas);
  host.classList.add("modeled");
  svg.style.removeProperty("transform");
  object.removeAttribute("transform");
  resize();
  // Project the same three points as the mesh. The SVG remains the touch and keyboard surface.
  function projectKeys() {
    const map = (x: number, y: number) => {
      const p = new Vector3(x - 330, 325 - y, 110.2)
        .applyMatrix4(speaker.cover.matrixWorld)
        .project(camera);
      return { x: ((p.x + 1) * width) / 2, y: ((1 - p.y) * height) / 2 };
    };
    const o = map(0, 0),
      a = map(1, 0),
      b = map(0, 1);
    const facing =
      (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x) > 0.025;
    if (!facing && svg.contains(document.activeElement))
      document.getElementById("turn-product")?.focus({ preventScroll: true });
    grille.style.visibility = facing ? "visible" : "hidden";
    grille.setAttribute(
      "transform",
      `matrix(${a.x - o.x} ${a.y - o.y} ${b.x - o.x} ${b.y - o.y} ${o.x} ${o.y})`,
    );
  }
  function draw(p: Pose) {
    if (!height || !width || renderer.getContext().isContextLost()) return;
    const moved =
      !previous ||
      Math.abs(p.yaw - previous.yaw) > 0.008 ||
      Math.abs(p.pitch - previous.pitch) > 0.008 ||
      Math.abs(p.open - previous.open) > 0.0001 ||
      Math.abs(p.zoom - previous.zoom) > 0.0001;
    if (
      !moved &&
      p.edition === previous?.edition &&
      p.volume === previous.volume &&
      keys.every((k, i) => k.strength === lastKeys[i])
    )
      return;
    if (previous?.edition !== p.edition) speaker.finish(p.edition);
    previous = p;
    speaker.dial.rotation.y = (p.volume / 100 - 0.5) * 4.7;
    speaker.root.rotation.set(p.pitch * rad, p.yaw * rad, p.spin * rad, "ZXY");
    speaker.root.scale.setScalar(p.zoom);
    speaker.root.position.y = hero ? 5 : 0;
    speaker.expand(p.open);
    speaker.petals.forEach(({ grille, piece }, i) => {
      const value = keys[i]?.strength ?? 0;
      lastKeys[i] = value;
      grille.emissive.setRGB(value * 0.79, value * 0.18, value * 0.09);
      piece.position.z = value * 7;
    });
    renderer.render(speaker.scene, camera);
    if (hero && moved) projectKeys();
  }
  return {
    draw,
    dispose() {
      observer.disconnect();
      canvas.removeEventListener("webglcontextrestored", focus);
      speaker.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
