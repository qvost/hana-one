import "./styles/main.css";
import "./styles/bloom.css";
import "./styles/studio.css";
import { control, element, pressed, styleControls } from "./sakuga";
import {
  createState,
  editions,
  isEdition,
  isTrack,
  price,
  readBag,
  tracks,
} from "./state";
import type { Edition } from "./state";
import { createTheme } from "./theme";
import { createAudio } from "./audio";
import { createProduct, productMarkup, finishStyle } from "./product";
import { createGarden } from "./garden";
import { createMelody } from "./melody";
import { createCursor } from "./cursor";
import { createHovers } from "./hover";
import { createFooter } from "./footer";

async function start() {
  await Promise.all(
    [
      "button",
      "tabs",
      "slider",
      "checkbox",
      "progress",
      "toast",
      "hold-button",
      "stepper",
    ].map((name) => customElements.whenDefined(`sakuga-${name}`)),
  );
  const state = createState(),
    fx = window.SakugaFX;
  state.bag = readBag();
  styleControls();
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const theme = createTheme(state, fx);
  const melody = createMelody(state, previewNote, abort.signal);
  const audio = createAudio(state, melody.current),
    atmosphere = createGarden(state, fx, abort.signal),
    product = createProduct(state, fx, (key, node) => {
      void audio.chime([key]).catch(soundError);
      const point = fx.at(node);
      atmosphere.scatter(point.x, point.y, 12);
    }),
    cursor = createCursor(state, fx),
    hovers = createHovers(state, fx),
    footer = createFooter(state, fx);
  const toast = control("notification"),
    finishTabs = control("finish-tabs"),
    trackTabs = control("track-tabs"),
    progress = control("play-progress"),
    playButton = element("play");
  const bag = element("bag-dialog");
  if (!(bag instanceof HTMLDialogElement))
    throw new Error("Missing bag dialog");
  let audioTimer: ReturnType<typeof setInterval> | undefined,
    playGeneration = 0,
    playPending = false,
    lastPlayback = -1;
  const money = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  const time = (value: number) =>
    `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
  function notify(message: string) {
    toast.show(message);
  }
  function previewNote(midi: number) {
    void audio.audition([midi]).catch(soundError);
  }
  function soundError() {
    notify("Audio could not start. Tap a petal to try again.");
  }
  const bloom = element("bloom");
  bloom.addEventListener(
    "gather",
    () => void audio.enable().catch(soundError),
    options,
  );
  bloom.addEventListener(
    "charge",
    (e) => {
      if (e instanceof CustomEvent) atmosphere.gather(Number(e.detail));
    },
    options,
  );
  bloom.addEventListener(
    "confirm",
    () => {
      product.bloom();
      atmosphere.gather(0);
      const center = fx.at(element("hero-art"), 0.49, 0.48);
      atmosphere.scatter(center.x, center.y, 145);
      void audio.chime([0, 1, 2, 3, 4]).catch(soundError);
      product.strum();
    },
    options,
  );
  function setMotion(value: boolean) {
    state.reduced = value;
    if (value) melody.beat(-1);
    document.body.dataset.reduced = String(value);
    control("reduced").checked = value;
    cursor.hide();
    fx.setReducedMotion(value);
  }
  setMotion(state.reduced);
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  preference.addEventListener(
    "change",
    (event) => setMotion(event.matches),
    options,
  );
  control("reduced").addEventListener(
    "change",
    () => setMotion(control("reduced").checked),
    options,
  );
  control("sound").addEventListener(
    "change",
    async () => {
      state.sound = control("sound").checked;
      if (state.sound) {
        try {
          await audio.enable();
          audio.sfx("finish");
        } catch {
          state.sound = false;
          control("sound").checked = false;
          notify("Sound could not start. Try enabling it again.");
        }
      }
    },
    options,
  );
  finishTabs.addEventListener(
    "change",
    () => {
      const edition = finishTabs.value;
      if (!isEdition(edition)) return;
      state.edition = edition;
      const finish = editions[edition];
      element("finish-description").textContent =
        `${finish.name}. ${finish.description}.`;
      element("closing-finish").textContent = `in ${finish.name}`;
      product.bloom();
      atmosphere.gust();
      audio.sfx("finish");
      if (!state.reduced) {
        const at = fx.at(element("hero-product"));
        fx.slash(at.x, at.y + 20, {
          len: 200,
          ang: -0.55,
          thick: 4,
          life: 0.32,
        });
        fx.shards(at.x + 70, at.y - 20, {
          n: 4,
          size: 3,
          speed: 70,
          grav: 90,
          life: 0.6,
        });
      }
      fx.requestRender();
    },
    options,
  );
  element("turn-product").addEventListener(
    "click",
    () => audio.sfx("turn"),
    options,
  );
  element("inspect-material").addEventListener(
    "click",
    () => audio.sfx("turn"),
    options,
  );
  function updatePlayButton() {
    const track = tracks[state.track];
    const active = state.playing || playPending;
    pressed(playButton, active);
    pressed(element("hear-hero"), active);
    element("hero-play-label").textContent = active
      ? "Pause music"
      : "Play music";
    playButton.setAttribute(
      "aria-label",
      `${active ? "Pause" : "Play"} ${track.name}`,
    );
    playButton.shadowRoot
      ?.querySelector("button")
      ?.setAttribute(
        "aria-label",
        playButton.getAttribute("aria-label") ?? "Play",
      );
    element("hero-symbol").innerHTML = element("play-symbol").innerHTML = active
      ? '<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>'
      : '<path d="m8 4 12 8-12 8V4Z"/>';
  }
  function syncPlayback() {
    const position = audio.position(),
      tick = Math.floor(position * 5);
    if (tick === lastPlayback) return;
    lastPlayback = tick;
    progress.set(position / audio.duration(), true);
    element("elapsed").textContent = time(position);
    element("duration").textContent = time(audio.duration());
    if (state.reduced) fx.requestRender();
  }
  function pause() {
    playGeneration++;
    playPending = false;
    audio.pause();
    melody.beat(-1);
    clearInterval(audioTimer);
    audioTimer = undefined;
    updatePlayButton();
    syncPlayback();
  }
  async function play() {
    const generation = ++playGeneration;
    playPending = true;
    updatePlayButton();
    try {
      await audio.enable();
      if (generation !== playGeneration) return;
      playPending = false;
      audio.play();
      clearInterval(audioTimer);
      audioTimer = setInterval(() => {
        audio.frame();
        if (state.reduced) syncPlayback();
      }, 50);
      audio.frame();
      updatePlayButton();
      fx.requestRender();
    } catch {
      if (generation !== playGeneration) return;
      playPending = false;
      state.playing = false;
      updatePlayButton();
      notify("The listening sketch could not start. Please try again.");
    }
  }
  function toggleMusic() {
    if (state.playing || playPending) pause();
    else void play();
  }
  playButton.addEventListener("click", toggleMusic, options);
  element("hear-hero").addEventListener("click", toggleMusic, options);
  const tempo = document.querySelector<HTMLElement & { value: number }>(
    "#tempo",
  )!;
  tempo.addEventListener(
    "change",
    () => {
      audio.setTempo(tempo.value);
      lastPlayback = -1;
      syncPlayback();
    },
    options,
  );
  trackTabs.addEventListener(
    "change",
    () => {
      const track = trackTabs.value;
      if (!isTrack(track)) return;
      const wasPlaying = state.playing || playPending;
      pause();
      audio.reset();
      state.track = track;
      melody.paint();
      tempo.value = tracks[track].tempo;
      audio.setTempo(tempo.value);
      element("track-title").textContent = tracks[track].name;
      element("track-caption").textContent = tracks[track].caption;
      lastPlayback = -1;
      syncPlayback();
      updatePlayButton();
      audio.sfx("click");
      if (wasPlaying) void play();
    },
    options,
  );
  control("volume").addEventListener(
    "input",
    () => {
      state.volume = control("volume").valueAsNumber;
      element("volume-output").textContent = `${state.volume}%`;
      audio.volume();
    },
    options,
  );
  function syncBag() {
    const count = state.bag.reduce((sum, item) => sum + item.quantity, 0);
    element("bag-count").textContent = String(count);
    element("open-bag").setAttribute(
      "aria-label",
      `Open demo bag, ${count} ${count === 1 ? "item" : "items"}`,
    );
    element("open-bag")
      .shadowRoot?.querySelector("button")
      ?.setAttribute(
        "aria-label",
        `Open demo bag, ${count} ${count === 1 ? "item" : "items"}`,
      );
    element("subtotal").textContent = money(count * price);
    element("bag-total").hidden = count === 0;
    element("bag-items").innerHTML =
      count === 0
        ? '<div class="empty-bag"><span class="empty-flower" aria-hidden="true">✿</span><h3>Your demo bag is empty.</h3><p>Choose a finish, then add Hana One at the bottom of the page.</p></div>'
        : state.bag
            .map(
              (item) =>
                `<article class="bag-item"><div class="bag-item-art" style="${finishStyle(item.edition)}">${productMarkup(`bag-${item.edition}`)}</div><div><h3>Hana One</h3><p>${editions[item.edition].name} ceramic</p><div class="quantity-row"><sakuga-button class="quantity-button" variant="secondary" data-quantity="-1" data-edition="${item.edition}" aria-label="Remove one ${editions[item.edition].name} speaker">−</sakuga-button><span aria-label="Quantity">${item.quantity}</span><sakuga-button class="quantity-button" variant="secondary" data-quantity="1" data-edition="${item.edition}" aria-label="Add one ${editions[item.edition].name} speaker" ${item.quantity === 9 ? "disabled" : ""}>+</sakuga-button><span class="item-price">${money(item.quantity * price)}</span></div></div></article>`,
            )
            .join("");
    styleControls(element("bag-items"));
  }
  function saveBag() {
    try {
      localStorage.setItem("hana-bag", JSON.stringify(state.bag));
    } catch {
      /* The in-memory bag stays usable when browser storage is unavailable. */
    }
  }
  function addToBag() {
    const existing = state.bag.find((item) => item.edition === state.edition);
    if (existing && existing.quantity >= 9) {
      notify("Your demo bag already has 9 speakers in this finish.");
      return;
    }
    if (existing) existing.quantity++;
    else state.bag.push({ edition: state.edition, quantity: 1 });
    saveBag();
    syncBag();
    product.bloom();
    audio.sfx("bag");
    notify(
      `Hana One in ${editions[state.edition].name} added to your demo bag.`,
    );
  }
  element("add-closing").addEventListener("click", addToBag, options);
  element("open-bag").addEventListener(
    "click",
    () => {
      cursor.hide();
      syncBag();
      bag.showModal();
      audio.sfx("click");
    },
    options,
  );
  for (const id of ["close-bag", "continue"])
    element(id).addEventListener("click", () => bag.close(), options);
  bag.addEventListener(
    "click",
    (event) => {
      if (event.target === bag) {
        const bounds = bag.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          bag.close();
      }
    },
    options,
  );
  element("bag-items").addEventListener(
    "click",
    (event) => {
      const target = event
        .composedPath()
        .find(
          (node) =>
            node instanceof HTMLElement && node.hasAttribute("data-quantity"),
        );
      if (
        !(target instanceof HTMLElement) ||
        !isEdition(target.dataset.edition)
      )
        return;
      const edition: Edition = target.dataset.edition,
        delta = Number(target.dataset.quantity),
        item = state.bag.find((row) => row.edition === edition);
      if (!item || (delta !== 1 && delta !== -1)) return;
      const newQuantity = Math.max(0, Math.min(9, item.quantity + delta));
      item.quantity = newQuantity;
      state.bag = state.bag.filter((row) => row.quantity > 0);
      saveBag();
      syncBag();
      const focusTarget =
        newQuantity === 0
          ? element("close-bag")
          : element("bag-items").querySelector<HTMLElement>(
              `[data-edition="${edition}"][data-quantity="${newQuantity === 9 ? -1 : delta}"]`,
            );
      focusTarget?.shadowRoot
        ?.querySelector<HTMLButtonElement>("button")
        ?.focus();
    },
    options,
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        pause();
        cursor.hide();
      }
    },
    options,
  );
  const studio = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      studio.disconnect();
      void import("./studio").then(({ createStudio }) => {
        if (!abort.signal.aborted) createStudio(fx, abort.signal);
      });
    },
    { rootMargin: "400px" },
  );
  studio.observe(element("studio"));
  abort.signal.addEventListener("abort", () => studio.disconnect());
  syncBag();
  syncPlayback();
  updatePlayButton();
  const stop = fx.scene(
    (_progress, _time, dt) => {
      theme.update(dt);
      product.frame(dt);
      if (state.playing && !state.reduced) {
        const step = Math.floor((audio.position() / audio.duration()) * 32);
        product.beat(step);
        melody.beat(step);
      }
      atmosphere.frame(dt);
      hovers.frame(dt);
      footer.frame(dt);
      cursor.frame(dt);
      if (state.playing) syncPlayback();
    },
    () => atmosphere.paints() || cursor.paints(),
  );
  document.body.dataset.ready = "true";
  addEventListener(
    "pagehide",
    (event) => {
      pause();
      if (event.persisted) return;
      stop();
      abort.abort();
      product.dispose();
      cursor.dispose();
      hovers.dispose();
      footer.dispose();
      audio.dispose();
    },
    { once: true },
  );
}
void start();
