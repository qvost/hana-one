import { tracks, type AppState, type Track } from "./state";
import { element } from "./sakuga";

const pitches = {
  morning: [67, 69, 71, 72, 74, 76, 79, 81, 83, 84],
  afternoon: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81],
  afterhours: [60, 62, 65, 67, 69, 72, 74, 77, 79, 81],
} satisfies Record<Track, number[]>;
const names = [
  "C",
  "C sharp",
  "D",
  "E flat",
  "E",
  "F",
  "F sharp",
  "G",
  "A flat",
  "A",
  "B flat",
  "B",
];
const flower = Array.from(
  { length: 5 },
  (_, i) =>
    `<path transform="rotate(${72 * i})" d="M0 0 Q-9 -9 -3 -15 L0 -12 L3 -15 Q9 -9 0 0"/>`,
).join("");

export function createMelody(
  state: AppState,
  hear: (midi: number) => void,
  signal: AbortSignal,
) {
  const box = element("melody");
  const reset = element("reset-notes");
  const arrangements = new Map<Track, number[]>();
  const current = () =>
    arrangements.get(state.track) ?? tracks[state.track].notes;
  const notes = current().map((_, i) => {
    const cell = document.createElement("div");
    cell.className = "flower-note";
    cell.innerHTML = `<input type="range" min="0" max="9" aria-label="Note ${i + 1}" aria-orientation="vertical"/>
      <svg viewBox="-16 -16 32 32" aria-hidden="true" style="rotate:${i * 31}deg">${flower}<circle r="2.7"/></svg>`;
    box.append(cell);
    const input = cell.querySelector("input")!;
    input.addEventListener(
      "input",
      () => {
        const midi = pitches[state.track][input.valueAsNumber];
        const next = current().slice();
        next[i] = midi;
        arrangements.set(state.track, next);
        paint();
        hear(midi);
      },
      { signal },
    );
    return { cell, input };
  });
  const branch = box.querySelector("path")!;
  function paint() {
    const sequence = current(),
      scale = pitches[state.track];
    let path = "";
    let last = 0;
    notes.forEach(({ cell, input }, i) => {
      const midi = sequence[i],
        position = scale.indexOf(midi),
        y = 100 - (position / 9) * 100;
      cell.style.setProperty("--pitch", y + "%");
      input.value = String(position);
      input.setAttribute(
        "aria-valuetext",
        names[midi % 12] + (Math.floor(midi / 12) - 1),
      );
      const x = i * 100 + 50;
      path += i
        ? ` C ${x - 54} ${last} ${x - 46} ${y} ${x} ${y}`
        : `M ${x} ${y}`;
      last = y;
    });
    branch.setAttribute("d", path);
    reset.hidden = sequence.every(
      (note, i) => note === tracks[state.track].notes[i],
    );
  }
  reset.addEventListener(
    "click",
    () => {
      arrangements.delete(state.track);
      paint();
      notes[0].input.focus({ preventScroll: true });
    },
    { signal },
  );
  paint();
  let last = -1;
  function beat(step: number) {
    const next = step % notes.length;
    if (last === next) return;
    if (last >= 0) notes[last].cell.removeAttribute("data-beat");
    if (next >= 0) notes[next].cell.setAttribute("data-beat", "");
    last = next;
  }
  return { paint, current, beat };
}
