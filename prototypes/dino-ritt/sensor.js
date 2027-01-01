/* One opt-in session per ride. Measurements stay in memory until stop(). */
(() => {
  'use strict';
  const radians = Math.PI / 180;
  const angle = () => window.screen?.orientation?.angle ?? window.orientation ?? 0;
  const clamp = x => Math.max(-1, Math.min(1, x));

  // Resolve gravity in screen coordinates first. Raw beta and gamma swap
  // roles on rotation and can jump together when crossing upright.
  function axes(beta, gamma, rotation) {
    const b = beta * radians, g = gamma * radians, a = rotation * radians;
    const x = Math.sin(g) * Math.cos(b), y = -Math.sin(b), z = Math.cos(g) * Math.cos(b);
    const right = x * Math.cos(a) - y * Math.sin(a);
    const top = x * Math.sin(a) + y * Math.cos(a);
    return {
      roll: Math.asin(clamp(right)) / radians,
      // Positive when the top of the display moves away from the player.
      // Pitch is indeterminate when gravity is parallel to the short edge.
      pitch: Math.hypot(top,z) < .1 ? null : Math.atan2(top,z) / radians
    };
  }
  const delta = (value,reference) => (value - reference + 540) % 360 - 180;
  // A two-degree dead zone absorbs hand tremor. Full input at 17°.
  const response = offset => Math.sign(offset) * Math.min(1, Math.max(0, Math.abs(offset) - 2) / 15);

  window.RideSensor = class RideSensor {
    constructor(onState) {
      this.onState = onState;
      this.session = 0;
      this.active = false;
      this.sample = event => this.read(event);
      this.rotate = () => { if (this.rotation !== angle()) this.zero(); };
    }

    async start() {
      this.stop();
      const session = this.session;
      const api = window.DeviceOrientationEvent;
      if (!window.isSecureContext || !api) return this.onState('missing');
      this.onState('asking');
      if (session !== this.session) return;
      let permission;
      try {
        // First async operation, inside the original iOS tap handler.
        permission = typeof api.requestPermission === 'function'
          ? await api.requestPermission() : 'granted';
      } catch {
        permission = 'denied';
      }
      if (session !== this.session) return;
      if (permission !== 'granted') return this.onState('denied');
      if (document.hidden) return this.onState('lost');
      this.active = true;
      window.addEventListener('deviceorientation', this.sample, {passive:true});
      window.addEventListener('orientationchange', this.rotate);
      window.screen?.orientation?.addEventListener?.('change', this.rotate);
      this.zero();
    }

    stop() {
      ++this.session;
      this.active = this.ready = this.received = false;
      clearTimeout(this.deadline);
      clearTimeout(this.settle);
      window.removeEventListener('deviceorientation', this.sample);
      window.removeEventListener('orientationchange', this.rotate);
      window.screen?.orientation?.removeEventListener?.('change', this.rotate);
      this.neutral = this.anchor = this.rotation = null;
      this.from = this.target = this.when = 0;
      this.pitchFrom = this.pitchTarget = 0;
    }

    watch(ms) {
      clearTimeout(this.deadline);
      this.deadline = setTimeout(() => {
        const state = this.received ? 'lost' : 'missing';
        this.stop();
        this.onState(state);
      }, ms);
    }

    zero() {
      if (!this.active) return;
      clearTimeout(this.settle);
      this.rotation = angle();
      this.anchor = this.neutral = null;
      this.ready = false;
      this.from = this.target = 0;
      this.pitchFrom = this.pitchTarget = 0;
      this.watch(5500);
      this.onState('calibrate');
    }

    read({beta, gamma}) {
      if (!this.active || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
      if (this.rotation !== angle()) this.zero();
      if (!this.active) return;
      this.received = true;
      const {roll,pitch} = axes(beta, gamma, this.rotation);
      if (!this.ready) {
        if (pitch === null) {
          clearTimeout(this.settle);
          this.anchor = this.neutral = null;
          return;
        }
        if (!this.anchor || Math.abs(roll - this.anchor.roll) > 4 ||
            Math.abs(delta(pitch,this.anchor.pitch)) > 4) {
          this.anchor = {roll,pitch};
          this.neutral = {roll,pitch};
          clearTimeout(this.settle);
          // Some devices send only one sample when held completely still.
          this.settle = setTimeout(() => {
            if (this.rotation !== angle()) return this.zero();
            this.ready = true;
            this.watch(12000);
            this.onState('ready');
          }, 450);
        } else {
          this.neutral.roll += (roll - this.neutral.roll) * 0.15;
          this.neutral.pitch += delta(pitch,this.neutral.pitch) * 0.15;
        }
        return;
      }
      this.watch(12000);
      this.from = this.value;
      this.pitchFrom = this.pitch;
      this.when = performance.now();
      this.target = response(roll - this.neutral.roll);
      this.pitchTarget = pitch === null ? 0 : response(delta(pitch,this.neutral.pitch));
    }

    smooth(from,target) {
      if (!this.ready) return 0;
      // Time-based smoothing also reaches the target between sparse events.
      const age = Math.max(0, performance.now() - this.when);
      return clamp(target + (from - target) * Math.exp(-age / 62));
    }

    get value() { return this.smooth(this.from,this.target); }
    get pitch() { return this.smooth(this.pitchFrom,this.pitchTarget); }
  };
})();
