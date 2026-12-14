// Adapted from Sakuga VFX's Power-Charge Hold Button, MIT. See LICENSE.
(() => {
  const { Base, Spring, clamp, define, esc, at, kira, requestRender } = window.SakugaFX;
  class SakugaHoldButton extends Base {
    static delegates = true;
    static css = `
      :host {display:inline-block}
      button {display:flex;align-items:center;justify-content:center;position:relative;isolation:isolate;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none;cursor:pointer;background:color-mix(in srgb,var(--stage) 45%,var(--bg));color:var(--ink);border:0;font:inherit;padding:0}
      :host-context(html[data-cursor=true]) button {cursor:none}
      button:focus-visible {outline:2px solid var(--accent);outline-offset:5px}
      .fill {position:absolute;inset:0;z-index:-1;background:var(--stage);transform-origin:left;transform:scaleX(0)}
      svg {width:22px;fill:var(--accent)}
      button.done {background:var(--accent);color:var(--bg)}
      .done .fill{display:none}
      .done svg {fill:currentColor}
    `;
    render() {
      const petals = Array.from({length:5},(_,i)=>`<path transform="rotate(${72*i} 12 12)" d="M12 11Q5 5 10 1L12 3 14 1Q19 5 12 11"/>`).join('');
      return `<button type="button" part="button">
        <span class="fill" aria-hidden="true"></span>
        <svg aria-hidden="true" viewBox="0 0 24 24">${petals}</svg>
        <span class="txt" aria-live="polite">${esc(this.getAttribute('label'))}</span>
      </button>`;
    }
    setup() {
      this.btn = this.$('button');
      this.fill = this.$('.fill');
      this.txt = this.$('.txt');
      this.flower = this.$('svg');
      this.baseLabel = this.getAttribute('label');
      this.sy = new Spring(1, 520, 14);
      this.pop = new Spring(1, 340, 12);
      this.reset();
      this.btn.addEventListener('pointerdown', e => {
        if (e.button || !e.isPrimary || this.holding) return;
        this.btn.setPointerCapture(e.pointerId);
        this.startHold(e.pointerId);
      });
      for (const name of ['pointerup','pointercancel','lostpointercapture']) {
        this.btn.addEventListener(name, e => {
          if (this.holding && this.pointer === e.pointerId) this.reset();
        });
      }
      this.btn.addEventListener('click', e => {
        if (e.detail === 0 && !this.holding) this.startHold();
      });
      this.btn.addEventListener('keydown', e => {
        if (e.key === 'Escape') this.reset();
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (!e.repeat && !this.holding) this.startHold();
        }
      });
      this.btn.addEventListener('blur', () => { if (this.holding) this.reset(); });
      this.btn.addEventListener('contextmenu', e => e.preventDefault());
    }
    startHold(pointer) {
      this.reset();
      this.holding = true;
      if (window.SakugaFX.calm) this.txt.textContent = "Hold…";
      this.pointer = pointer;
      this.started = performance.now();
      this.emit('gather');
      this.timer = setTimeout(() => this.triggerRelease(), 880);
      requestRender();
    }
    reset() {
      clearTimeout(this.timer);
      if (this.holding) this.emit('charge', 0);
      this.holding = false;
      this.btn.classList.remove('done');
      this.fill.style.transform = 'scaleX(0)';
      this.flower.style.transform = '';
      this.txt.textContent = this.baseLabel;
      this.sy.to = this.pop.to = 1;
      requestRender();
    }
    triggerRelease() {
      this.holding = false;
      this.btn.classList.add('done');
      this.txt.textContent = this.getAttribute('done-label');
      this.sy.x = .68; this.sy.to = 1;
      this.pop.x = 1.24; this.pop.to = 1;
      if (!window.SakugaFX.calm) {
        const c = at(this.btn);
        kira(c.x + c.w*.43, c.y-19, {r:14,life:.45});
        kira(c.x - c.w*.43, c.y+16, {r:10,life:.35});
      }
      this.emit('confirm');
      this.timer = setTimeout(() => this.reset(), 920);
    }
    frame(dt) {
      if (this.holding && !window.SakugaFX.calm) {
        const charge = clamp((performance.now()-this.started)/880);
        this.fill.style.transform = `scaleX(${charge})`;
        this.flower.style.transform = `rotate(${charge*215}deg)`;
        this.sy.to = 1 - charge*.18;
        this.emit('charge',charge);
      }
      const s = this.sy.step(dt), pop = this.pop.step(dt);
      const value = Math.abs(1-s) + Math.abs(1-pop) < .001 ? '' : `scale(${pop*(1+(1-s)*.35)},${s*pop})`;
      if (value !== this.previous) this.btn.style.transform = this.previous = value;
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      this.reset();
    }
  }
  define('sakuga-hold-button', SakugaHoldButton);
})();
