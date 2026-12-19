export class VFX {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.texts.length = 0;
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.flashAlpha = 0;
  }

  shake(mag = 7, dur = 0.18) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  flash(color = '#ffffff', alpha = 0.22) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  burst(x, y, color = '#ffffff', count = 16, speed = 220, size = 4) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: size * (0.6 + Math.random() * 0.9),
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        drag: 0.92,
      });
    }
  }

  confetti(w, h, count = 48) {
    const palette = ['#ff4d6d', '#2f80ff', '#fbbf24', '#22c55e', '#a855f7', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: w * 0.5 + (Math.random() - 0.5) * w * 0.55,
        y: h * 0.45 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 420,
        vy: -140 - Math.random() * 320,
        size: 5 + Math.random() * 5,
        color: palette[i % palette.length],
        life: 0.9 + Math.random() * 0.8,
        maxLife: 1.7,
        gravity: 520,
        drag: 0.985,
        square: true,
        rot: Math.random() * 6.28,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  ring(x, y, color = '#ffffff', maxR = 64, dur = 0.34) {
    this.rings.push({ x, y, color, maxR, r: 8, life: dur, maxLife: dur });
  }

  text(x, y, str, color = '#ffffff', size = 24, dur = 0.75) {
    this.texts.push({ x, y, str, color, size, life: dur, maxLife: dur });
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMag = 0;
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag || 0.94, dt * 60);
      p.vy *= Math.pow(p.drag || 0.94, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vrot) p.rot += p.vrot * dt;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.r = 8 + (r.maxR - 8) * (1 - Math.pow(1 - t, 3));
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 42 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  applyShake(g) {
    if (this.shakeTime > 0 && this.shakeMag > 0) {
      const sx = (Math.random() - 0.5) * 2 * this.shakeMag;
      const sy = (Math.random() - 0.5) * 2 * this.shakeMag;
      g.translate(sx, sy);
    }
  }

  render(g, w, h) {
    for (const r of this.rings) {
      const a = Math.max(0, r.life / r.maxLife);
      g.save();
      g.globalAlpha = a * 0.85;
      g.strokeStyle = r.color;
      g.lineWidth = 3 + a * 3;
      g.beginPath();
      g.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.55)));
      g.save();
      g.globalAlpha = a;
      g.fillStyle = p.color;
      if (p.square) {
        g.translate(p.x, p.y);
        g.rotate(p.rot || 0);
        g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      } else {
        g.beginPath();
        g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
    for (const t of this.texts) {
      const a = Math.max(0, Math.min(1, t.life / (t.maxLife * 0.45)));
      g.save();
      g.globalAlpha = a;
      g.font = `900 ${t.size}px system-ui, -apple-system, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(8, 13, 26, 0.85)';
      g.strokeText(t.str, t.x, t.y);
      g.fillStyle = t.color;
      g.fillText(t.str, t.x, t.y);
      g.restore();
    }
    if (this.flashAlpha > 0) {
      g.save();
      g.globalAlpha = this.flashAlpha;
      g.fillStyle = this.flashColor;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
  }
}
