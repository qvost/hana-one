// Adapted from Sakuga VFX Kinetic Stepper, MIT. See LICENSE.
(() => {
function component(fx) {
const { Spring, clamp, at, esc, puff } = fx;

class SakugaStepper extends fx.Base {
  static delegates = true;
  static formAssociated = true;
  static observedAttributes = ['value', 'min', 'max'];
  static css = `
    :host { display: inline-block; }
    .pill {display:flex;align-items:center;gap:8px}
    .cap {width:44px;height:44px;border:0;border-radius:50%;background:color-mix(in srgb,currentColor 8%,transparent);color:var(--sk-ink);font:500 22px "DM Sans";cursor:pointer}
    .cap:hover,.cap.hit {background:var(--sk-pri);color:var(--sk-card)}
    .cap:disabled {opacity:.35;cursor:not-allowed}
    .num {min-width:38px;display:inline-block;text-align:center;font-variant-numeric:tabular-nums}
    .readout {display:inline-flex;align-items:center;color:var(--sk-ink);font:500 16px "DM Sans"}
    .readout:focus-visible,.cap:focus-visible {outline:2px solid var(--sk-pri);outline-offset:3px}
    :host-context(html[data-cursor=true]) button {cursor:none}
  `;

  get min() { return +(this.getAttribute('min') ?? 0); }
  get max() { return +(this.getAttribute('max') ?? 99); }
  get value() { return this._v ?? +(this.getAttribute('value') ?? 4); }
  set value(v) { this._v = clamp(Math.round(+v || 0), this.min, this.max); this.sync(); }

  render() {
    const v = String(this.value).padStart(2, '0');
    return `<div class="pill" part="stepper" role="group" aria-label="Tempo">
      <button type="button" class="cap dec" aria-label="Decrease tempo">−</button>
      <div class="readout" role="spinbutton" aria-label="Tempo in beats per minute" tabindex="0" aria-valuemin="${this.min}" aria-valuemax="${this.max}"><span class="num">${esc(v)}</span> bpm</div>
      <button type="button" class="cap inc" aria-label="Increase tempo">+</button>
    </div>`;
  }

  setup() {
    this.pill = this.$('.pill');
    this.bDec = this.$('.dec');
    this.bInc = this.$('.inc');
    this.numEl = this.$('.num');
    this._v = +(this.getAttribute('value') ?? 4);
    this.ps = new Spring(1, 480, 16);
    this.ptilt = new Spring(0, 300, 12);
    this.ny = new Spring(0, 520, 18);
    this.sync();

    this.bDec.addEventListener('click', () => this.step(-2));
    this.bInc.addEventListener('click', () => this.step(2));
    this.pill.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); this.step(2); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); this.step(-2); }
    });
  }

  sync() {
    if (!this.numEl) return;
    const s = String(this._v).padStart(2, '0');
    this.numEl.textContent = s;
    this.$('.readout').setAttribute('aria-valuenow', String(this._v));
    this.bDec.disabled = this._v <= this.min;
    this.bInc.disabled = this._v >= this.max;
    this.internals?.setFormValue(String(this._v));
  }

  step(delta) {
    const prev = this._v;
    const next = clamp(prev + delta, this.min, this.max);
    if (next === prev) {
      this.ptilt.x = delta * 5; this.ptilt.to = 0;
      return;
    }
    this._v = next;
    this.sync();

    const btn = delta > 0 ? this.bInc : this.bDec;
    btn.classList.add('hit');
    setTimeout(() => btn.classList.remove('hit'), 160);

    // Pill squash & tilt kick
    this.ps.x = 0.84; this.ps.to = 1;
    this.ptilt.x = delta * 1.9; this.ptilt.to = 0;
    this.ny.x = delta > 0 ? 14 : -14; this.ny.to = 0;

    if (!fx.calm) {
      const bc = at(btn);
      puff(bc.x + delta * 12, bc.y + 12, {size: 5, n: 3, vx: delta * 9, vy: 8, life: 0.36});
    }
    fx.requestRender();
    this.emit('change', { value: next, prev });
  }

  frame(dt) {
    const s = this.ps.step(dt), r = this.ptilt.step(dt), ny = this.ny.step(dt);
    const still = Math.abs(s - 1) < 0.001 && Math.abs(this.ps.v) < 0.01 && Math.abs(r) < 0.02;
    this.pill.style.transform = still ? '' : `rotate(${r.toFixed(2)}deg) scale(${(1 + (1 - s) * 0.24).toFixed(3)}, ${s.toFixed(3)})`;
    this.numEl.style.transform = Math.abs(ny) < 0.2 && Math.abs(this.ny.v) < 1 ? '' : `translateY(${ny.toFixed(1)}px)`;
  }
}
fx.define('sakuga-stepper', SakugaStepper);
}
component(window.SakugaFX);
})();
