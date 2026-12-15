import type { AppState } from "./state";
import { tracks } from "./state";
const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export function createAudio(state: AppState, melodyNotes: () => number[]) {
  let context: AudioContext | undefined,
    master: GainNode | undefined,
    demo: GainNode | undefined;
  let tempo = tracks[state.track].tempo,
    nextNote = 0,
    step = 0,
    started = 0,
    offset = 0;
  const active = new Map<OscillatorNode, GainNode>();
  async function enable() {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.7;
      master.connect(context.destination);
      demo = context.createGain();
      demo.gain.value = state.volume / 100;
      demo.connect(master);
    }
    if (context.state === "suspended") await context.resume();
  }
  function note(
    midi: number,
    at: number,
    length: number,
    gainValue: number,
    type: OscillatorType = "sine",
    destination = demo,
  ) {
    if (!context || !destination) return;
    const oscillator = context.createOscillator(),
      gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency(midi);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(gainValue, at + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(destination);
    active.set(oscillator, gain);
    oscillator.onended = () => {
      active.delete(oscillator);
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  }
  function clear() {
    for (const [oscillator, gain] of active) {
      oscillator.onended = null;
      try {
        oscillator.stop();
      } catch {}
      oscillator.disconnect();
      gain.disconnect();
    }
    active.clear();
  }
  function play() {
    if (!context) return;
    state.playing = true;
    started = context.currentTime - offset;
    scheduleFrom(offset);
  }
  function scheduleFrom(position: number) {
    if (!context) return;
    const interval = 30 / tempo;
    step = Math.ceil(position / interval);
    nextNote = context.currentTime + (step * interval - position);
  }
  function pause() {
    if (context && state.playing)
      offset = (context.currentTime - started) % duration();
    state.playing = false;
    clear();
  }
  function reset() {
    pause();
    offset = 0;
    step = 0;
  }
  function duration() {
    return (32 * 60) / tempo / 2;
  }
  function position() {
    return state.playing && context
      ? (context.currentTime - started) % duration()
      : offset;
  }
  function setTempo(value: number) {
    const phase = position() / duration();
    const remaining = context ? (nextNote - context.currentTime) * tempo : 0;
    tempo = value;
    offset = phase * duration();
    if (state.playing && context) {
      started = context.currentTime - offset;
      nextNote = context.currentTime + remaining / tempo;
    }
  }
  function chime(indices: number[]) {
    const scale =
      state.track === "afterhours"
        ? [74, 77, 79, 81, 84]
        : [72, 74, 76, 79, 81];
    return audition(indices.map((i) => scale[i]));
  }
  async function audition(pitches: number[]) {
    await enable();
    if (!context || document.hidden) return;
    const now = context.currentTime;
    pitches.forEach((midi, i) => {
      const at = now + i * 0.07;
      note(midi, at, 2.3, 0.15);
      note(midi + 12, at + 0.003, 0.95, 0.043);
      note(midi + 31, at, 0.32, 0.018);
    });
  }
  function volume() {
    if (context && demo)
      demo.gain.setTargetAtTime(state.volume / 100, context.currentTime, 0.04);
  }
  function frame() {
    if (!context || !state.playing) return;
    const track = tracks[state.track],
      interval = 60 / tempo / 2;
    if (nextNote < context.currentTime - 0.1) {
      scheduleFrom(position());
    }
    while (nextNote < context.currentTime + 0.16) {
      const i = step % 32,
        melody = melodyNotes()[i % track.notes.length];
      note(melody, nextNote, interval * 2, 0.052, "sine");
      note(melody + 12, nextNote + 0.006, interval * 1.4, 0.009, "sine");
      if (i % 4 === 0) {
        const bass = track.bass[Math.floor(i / 8) % track.bass.length];
        note(bass, nextNote, interval * 3.7, 0.075, "triangle");
        note(bass + 19, nextNote, interval * 3.5, 0.015, "sine");
      }
      nextNote += interval;
      step++;
    }
  }
  function sfx(kind: "click" | "finish" | "bag" | "turn") {
    if (!state.sound || !context || !master) return;
    const now = context.currentTime;
    if (kind === "bag") {
      note(76, now, 0.28, 0.045, "sine", master);
      note(83, now + 0.09, 0.5, 0.04, "sine", master);
    } else
      note(
        kind === "finish" ? 81 : kind === "turn" ? 72 : 68,
        now,
        0.15,
        0.035,
        "sine",
        master,
      );
  }
  return {
    enable,
    chime,
    audition,
    setTempo,
    play,
    pause,
    reset,
    frame,
    volume,
    position,
    duration,
    sfx,
    dispose() {
      state.playing = false;
      clear();
      void context?.close();
    },
  };
}
