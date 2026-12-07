/* 粒子圣诞树渲染引擎 v3
   v2 的光效基础（下采样泛光、追光灯带、球形挂饰、星芒、景深雪）保留，新增：
   1) 分层针叶几何：每层底部外扩，树身有裙边层次，不再是光滑圆锥；
   2) 从无到有的生长动画：粒子自树根依次升起成树 → 灯带点亮 → 星星燃起 → 礼物弹出 → 圣诞帽落下；
   3) 树根礼物盒与星星戴的圣诞帽（纯 Canvas 绘制）。
   getAnchor / setDisperseTarget / setPointer / setTheme / _render 等接口保持不变。*/
(function () {
  'use strict';

  const TAU = Math.PI * 2;

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mix(a, b, t) {
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  }
  function hex(h) {
    const n = parseInt(h.replace('#', ''), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

  // 热核心 + 宽光晕
  function sprite(color) {
    const S = 96;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    grd.addColorStop(0.00, rgb(color, 1));
    grd.addColorStop(0.06, rgb(color, 0.96));
    grd.addColorStop(0.16, rgb(color, 0.62));
    grd.addColorStop(0.32, rgb(color, 0.24));
    grd.addColorStop(0.55, rgb(color, 0.07));
    grd.addColorStop(0.80, rgb(color, 0.015));
    grd.addColorStop(1.00, rgb(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, S, S);
    return cv;
  }

  // 十字星芒
  function glintSprite(color) {
    const S = 64, c = S / 2;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    g.globalCompositeOperation = 'lighter';
    const line = g.createLinearGradient(0, 0, S, 0);
    line.addColorStop(0, rgb(color, 0));
    line.addColorStop(0.5, rgb(color, 0.9));
    line.addColorStop(1, rgb(color, 0));
    g.fillStyle = line;
    g.fillRect(0, c - 1, S, 2);
    const line2 = g.createLinearGradient(0, 0, 0, S);
    line2.addColorStop(0, rgb(color, 0));
    line2.addColorStop(0.5, rgb(color, 0.9));
    line2.addColorStop(1, rgb(color, 0));
    g.fillStyle = line2;
    g.fillRect(c - 1, 0, 2, S);
    const grd = g.createRadialGradient(c, c, 0, c, c, c * 0.5);
    grd.addColorStop(0, rgb(color, 1));
    grd.addColorStop(0.4, rgb(color, 0.35));
    grd.addColorStop(1, rgb(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, S, S);
    return cv;
  }

  const PALETTES = {
    pine: {
      bgTop: '#071512', bgBottom: '#01050a',
      aura: 'rgba(46,150,110,0.20)',
      bokeh: 'rgba(255,196,140,0.5)',
      pool: 'rgba(255,190,120,0.20)',
      dots: [[22, 108, 72], [56, 178, 122], [128, 226, 176], [255, 246, 232]],
      cool: [186, 226, 255],
      light: [255, 209, 138], light2: [255, 250, 226],
      orn: [[255, 92, 92], [255, 206, 100], [120, 226, 174], [255, 244, 222]],
      star: [255, 234, 176],
      snow: [255, 255, 255],
      dust: [255, 216, 160],
      gifts: ['#a8322a', '#22684a', '#c2903a', '#6d3c5c']
    },
    ice: {
      bgTop: '#051222', bgBottom: '#01040c',
      aura: 'rgba(70,150,220,0.20)',
      bokeh: 'rgba(150,215,255,0.5)',
      pool: 'rgba(140,220,255,0.18)',
      dots: [[38, 96, 146], [78, 158, 208], [166, 220, 248], [255, 255, 255]],
      cool: [255, 236, 200],
      light: [186, 232, 255], light2: [255, 255, 255],
      orn: [[126, 206, 255], [198, 168, 255], [255, 255, 255], [150, 240, 222]],
      star: [226, 246, 255],
      snow: [255, 255, 255],
      dust: [186, 226, 255],
      gifts: ['#2f5f8c', '#4a3f7a', '#7fa9c9', '#2e6b63']
    },
    gold: {
      bgTop: '#0a1122', bgBottom: '#01020a',
      aura: 'rgba(255,180,100,0.18)',
      bokeh: 'rgba(255,205,140,0.55)',
      pool: 'rgba(255,190,110,0.20)',
      dots: [[126, 92, 46], [214, 172, 104], [255, 224, 164], [255, 252, 244]],
      cool: [176, 214, 255],
      light: [255, 198, 120], light2: [255, 253, 240],
      orn: [[255, 104, 104], [255, 210, 122], [140, 226, 174], [255, 245, 224]],
      star: [255, 238, 196],
      snow: [255, 255, 255],
      dust: [255, 206, 150],
      gifts: ['#a53a2c', '#2a6448', '#c08a34', '#63344f']
    }
  };

  class XmasTree {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = 'gold';
      this.rot = 0;
      this.disperse = 0;
      this.targetDisperse = 0;
      this.pointer = { x: -9999, y: -9999, power: 0 };
      this.time = 0;
      this._t0 = -1;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.bokeh = [];
      this.snow = [];
      this.dust = [];
      this.anchors = [];
      this.anchorPos = [];
      this.rnd = mulberry32(20261225);
      this._reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this._resize = this._resize.bind(this);
      this._loop = this._loop.bind(this);
      window.addEventListener('resize', this._resize);
      this._resize();
      this._last = performance.now();
      this.frames = 0;
      requestAnimationFrame(this._loop);
    }

    setTheme(name) {
      if (!PALETTES[name]) return;
      this.theme = name;
      this._prep();
      this._t0 = this.time; // 换主题时重放一次生长
    }

    setDisperseTarget(v) { this.targetDisperse = Math.max(0, Math.min(1, v)); }

    setPointer(x, y, power) {
      this.pointer.x = x; this.pointer.y = y;
      this.pointer.power = power == null ? 1 : power;
    }

    // 直接跳到"已长成"的状态（预览截图与低功耗场景用）
    finish() { this.time = 30; this._t0 = 0; }

    _resize() {
      const w = window.innerWidth, h = window.innerHeight;
      this.w = w; this.h = h;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';

      const mobile = w < 760;
      this.mobile = mobile;
      this.cx = mobile ? w * 0.5 : w * 0.655;
      this.baseY = h * (mobile ? 0.83 : 0.87);
      const baseR = Math.min(w * (mobile ? 0.36 : 0.30), h * (mobile ? 0.155 : 0.205));
      this.baseR = baseR;
      this.treeH = baseR * 2.6;
      this.f = Math.max(620, this.treeH * 1.9);

      // 泛光用的低分辨率画布
      this._glowScale = mobile ? 0.2 : 0.26;
      this.glow = document.createElement('canvas');
      this.glow.width = Math.max(32, Math.round(w * this._glowScale));
      this.glow.height = Math.max(32, Math.round(h * this._glowScale));
      this.gctx = this.glow.getContext('2d');
      this.blur = document.createElement('canvas');
      this.blur.width = Math.max(16, Math.round(w * this._glowScale * 0.5));
      this.blur.height = Math.max(16, Math.round(h * this._glowScale * 0.5));
      this.bctx = this.blur.getContext('2d');

      this._prep();
    }

    _prep() {
      const p = PALETTES[this.theme];
      this.pal = p;
      this.sprites = p.dots.map(sprite);
      this.coolSprite = sprite(p.cool);
      this.lightSprite = sprite(p.light);
      this.light2Sprite = sprite(p.light2);
      this.ornSprites = p.orn.map(sprite);
      this.starSprite = sprite(p.star);
      this.starGlint = glintSprite(p.star);
      this.snowSprite = sprite(p.snow);
      this.dustSprite = sprite(p.dust);
      this.grad = null;

      const rnd = this.rnd;
      this.bokeh = [];
      const bn = this.mobile ? 14 : 26;
      for (let i = 0; i < bn; i++) {
        this.bokeh.push({
          x: rnd() * this.w, y: rnd() * this.h * 0.95,
          r: 40 + rnd() * 150, a: 0.05 + rnd() * 0.10,
          vy: (rnd() - 0.5) * 5, ph: rnd() * TAU,
          c: rnd() < 0.5 ? p.bokeh : rgb(p.light, 0.5)
        });
      }

      this.snow = [];
      const sn = this.mobile ? 80 : 150;
      for (let i = 0; i < sn; i++) {
        const layer = rnd();
        this.snow.push({
          x: rnd() * this.w, y: rnd() * this.h,
          r: 0.6 + rnd() * (layer > 0.72 ? 3.4 : 1.7),
          a: 0.14 + rnd() * 0.5,
          v: 5 + rnd() * 18 + layer * 10,
          sway: 5 + rnd() * 20, ph: rnd() * TAU, l: layer
        });
      }

      this.dust = [];
      const dn = this.mobile ? 24 : 46;
      for (let i = 0; i < dn; i++) {
        this.dust.push({
          x: this.cx + (rnd() - 0.5) * this.baseR * 3.4,
          y: this.baseY - rnd() * this.treeH * 1.5,
          r: 0.7 + rnd() * 1.8, a: 0.10 + rnd() * 0.32,
          v: 4 + rnd() * 14, ph: rnd() * TAU, sway: 8 + rnd() * 22
        });
      }

      this._buildTree();
    }

    _buildTree() {
      this._order = null;
      const rnd = mulberry32(77);
      const TIERS = 7;
      const N = Math.round(Math.min(6800, 1150 + this.treeH * 10.6));
      const pts = [];
      for (let i = 0; i < N; i++) {
        const u = rnd();
        const t = 1 - Math.sqrt(1 - u);
        const a = rnd() * TAU;
        // 分层裙边：每一层底部外扩，形成针叶的层层叠叠
        const local = (t * TIERS) % 1;
        const flare = 1 + 0.095 * Math.pow(1 - local, 1.7);
        // 越靠下的层越外扩一点，整体是"松塔"轮廓而不是直锥
        const body = 1 + 0.045 * Math.pow(1 - t, 0.8);
        const r = this.baseR * (1 - t) * flare * body * (0.93 + rnd() * 0.14);
        // 少量粒子落进内部，让树看起来有厚度，不是空壳
        const inner = rnd() < 0.16;
        const rr = inner ? r * (0.35 + rnd() * 0.5) : r;
        const off = (rnd() - 0.5) * 7;
        let ci = 0;
        const q = rnd();
        if (q < 0.50) ci = 0; else if (q < 0.78) ci = 1; else if (q < 0.93) ci = 2; else ci = 3;
        pts.push({
          lx: rr * Math.cos(a), lz: rr * Math.sin(a),
          y: this.baseY - t * this.treeH + off,
          t, z: 0,
          size: inner ? 2.0 + rnd() * 1.4 : 2.3 + rnd() * 2.6,
          ci, inner,
          cool: rnd() < 0.10,
          ph: rnd() * TAU, sp: 0.5 + rnd() * 1.3,
          glint: rnd() < 0.04 ? rnd() * TAU : -1,
          dx: Math.cos(a), dz: Math.sin(a), pu: 20 + rnd() * 90,
          // 生长动画：从树根升起，越高的粒子越晚
          delay: 0.06 + t * 1.15 + rnd() * 0.30,
          gx: (rnd() - 0.5) * this.baseR * 0.55,
          gy: 6 + rnd() * 34
        });
      }
      // 树干：一小撮暗色粒子，让底部有落点
      for (let i = 0; i < 70; i++) {
        const t = rnd() * 0.34;
        pts.push({
          lx: (rnd() - 0.5) * 7, lz: (rnd() - 0.5) * 7,
          y: this.baseY - t * this.treeH, t, z: 0,
          size: 1.6 + rnd() * 1.6, ci: 0, inner: true, cool: false,
          ph: rnd() * TAU, sp: 0.4, glint: -1,
          dx: 0, dz: 0, pu: 10,
          delay: 0.04 + rnd() * 0.2, gx: (rnd() - 0.5) * 6, gy: 2 + rnd() * 8
        });
      }
      this.pts = pts;

      const G = Math.round(Math.min(1000, 300 + this.treeH * 1.2));
      const gar = [];
      for (let i = 0; i < G; i++) {
        const t = i / (G - 1);
        const a = t * TAU * 11 + 0.7;
        const local = (t * TIERS) % 1;
        const r = this.baseR * (1 - t) * (1 + 0.075 * Math.pow(1 - local, 1.7)) * 1.04;
        gar.push({
          lx: r * Math.cos(a), lz: r * Math.sin(a),
          y: this.baseY - t * this.treeH, t,
          size: 2.6 + (i % 3) * 0.9
        });
      }
      this.garland = gar;

      const orn = [];
      for (let i = 0; i < 36; i++) {
        const t = 0.05 + rnd() * 0.88;
        const a = rnd() * TAU;
        const local = (t * TIERS) % 1;
        const r = this.baseR * (1 - t) * (1 + 0.075 * Math.pow(1 - local, 1.7)) * (1.02 + rnd() * 0.08);
        orn.push({
          lx: r * Math.cos(a), lz: r * Math.sin(a),
          y: this.baseY - t * this.treeH, t,
          s: 7 + rnd() * 8, ci: Math.floor(rnd() * 4), ph: rnd() * TAU,
          delay: 0.9 + t * 0.7 + rnd() * 0.4
        });
      }
      this.orn = orn;

      // 树根礼物
      const gd = [
        { ox: -0.80, w: 0.34, h: 0.26, ci: 0, rot: -0.05 },
        { ox: -0.30, w: 0.25, h: 0.19, ci: 3, rot: 0.04 },
        { ox: 0.24, w: 0.30, h: 0.23, ci: 1, rot: -0.03 },
        { ox: 0.78, w: 0.22, h: 0.17, ci: 2, rot: 0.06 }
      ];
      this.gifts = gd.map((g, i) => ({
        ox: g.ox, oy: i % 2 ? 2 : 8,
        w: this.baseR * g.w, h: this.baseR * g.h,
        ci: g.ci, rot: g.rot, delay: 2.05 + i * 0.14
      }));

      this.anchors = [
        { t: 0.20, a: 2.3 }, { t: 0.34, a: 4.7 }, { t: 0.47, a: 0.6 },
        { t: 0.60, a: 3.5 }, { t: 0.72, a: 5.5 }, { t: 0.80, a: 1.5 }
      ].map(o => {
        const r = this.baseR * (1 - o.t) * 1.02;
        return { lx: r * Math.cos(o.a), lz: r * Math.sin(o.a), y: this.baseY - o.t * this.treeH, t: o.t };
      });
      this.anchorPos = this.anchors.map(() => ({ x: 0, y: 0, s: 1, z: 0 }));
    }

    _loop(now) {
      const dt = Math.min(0.05, (now - this._last) / 1000) || 0.016;
      this._last = now;
      this.time += dt;
      if (this._t0 < 0 && !this._reduced) this._t0 = this.time;
      if (this._reduced && this._t0 < 0) this._t0 = -1e6;
      this.rot += dt * (0.13 + this.disperse * 0.45);
      this.disperse += (this.targetDisperse - this.disperse) * Math.min(1, dt * 3.2);
      this.pointer.power *= Math.pow(0.06, dt);
      this._render();
      this.frames++;
      document.body.dataset.frames = this.frames;
      requestAnimationFrame(this._loop);
    }

    _render() {
      const ctx = this.ctx, w = this.w, h = this.h, pal = this.pal;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      if (!this.grad || this._gradTheme !== this.theme || this._gradW !== w || this._gradH !== h) {
        const g = ctx.createRadialGradient(this.cx, h * 0.46, 30, this.cx, h * 0.5, Math.max(w, h) * 0.85);
        g.addColorStop(0, pal.bgTop);
        g.addColorStop(1, pal.bgBottom);
        this.grad = g; this._gradTheme = this.theme; this._gradW = w; this._gradH = h;
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = this.grad;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';
      const aura = ctx.createRadialGradient(this.cx, this.baseY - this.treeH * 0.45, 20,
        this.cx, this.baseY - this.treeH * 0.45, this.baseR * 2.6);
      aura.addColorStop(0, pal.aura);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      for (const b of this.bokeh) {
        const y = (b.y + Math.sin(this.time * 0.12 + b.ph) * 16 + 1200) % (h + 220) - 110;
        const g = ctx.createRadialGradient(b.x, y, 0, b.x, y, b.r);
        g.addColorStop(0, b.c); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = b.a;
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, y, b.r, 0, TAU); ctx.fill();
      }

      const cos = Math.cos(this.rot), sin = Math.sin(this.rot);
      const f = this.f, cx = this.cx, by = this.baseY;
      const disp = this.disperse;
      const px = this.pointer.x, py = this.pointer.y, pw = this.pointer.power;
      const T = this.time;
      const e = this._t0 < 0 ? 0 : T - this._t0; // 生长进度（秒）

      ctx.globalCompositeOperation = 'lighter';
      const poolR = this.baseR * (1.9 + disp * 0.8);
      const pool = ctx.createRadialGradient(cx, by + 8, 4, cx, by + 8, poolR);
      pool.addColorStop(0, pal.pool); pool.addColorStop(0.55, 'rgba(0,0,0,0)');
      ctx.globalAlpha = (1 - disp * 0.4) * smooth(e / 1.2);
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(cx, by + 10, poolR, this.baseR * 0.30, 0, 0, TAU);
      ctx.fill();

      const pts = this.pts;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.z = p.lx * sin + p.lz * cos;
        p.sx0 = p.lx * cos - p.lz * sin;
      }
      const idx = this._order || (this._order = pts.map((_, i) => i));
      if (this.frames % 2 === 0) idx.sort((a, b) => pts[b].z - pts[a].z);

      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < idx.length; k++) {
        const p = pts[idx[k]];
        const grow = clamp((e - p.delay) / 0.85, 0, 1);
        if (grow <= 0) continue;
        const gk = easeOut(grow);

        const spread = 1 + disp * 1.7;
        const lx = p.sx0 * spread, lz = p.z * spread;
        const persp = f / (f + lz);
        // 生长：从树根的出生点升到最终位置
        const fx = cx + lx * persp;
        const fy = by + (p.y - disp * p.pu - by) * persp;
        const x = fx + (cx + p.gx - fx) * (1 - gk);
        const y = fy + (by + p.gy - fy) * (1 - gk);
        const depth = clamp((lz + this.baseR) / (this.baseR * 2), 0, 1);

        const breath = 0.5 + 0.5 * Math.sin(T * p.sp * 0.7 + p.ph);
        const flick = 0.85 + 0.15 * Math.sin(T * (2.4 + p.sp) + p.ph * 3.1);
        let a = (0.10 + depth * 0.62) * (0.62 + 0.38 * breath) * flick * gk;
        let size = p.size * persp * (0.55 + depth * 0.62) * (0.35 + 0.65 * gk);
        if (p.inner) a *= 0.55;

        if (pw > 0.02) {
          const dx = x - px, dy = y - py;
          const d2 = dx * dx + dy * dy;
          if (d2 < 26000) {
            const close = 1 - Math.sqrt(d2) / 161;
            a += close * 0.55 * pw;
            size *= 1 + close * 0.8 * pw;
          }
        }
        if (a <= 0.01) continue;
        const spr = p.cool ? this.coolSprite : this.sprites[p.ci];
        ctx.globalAlpha = Math.min(1, a);
        const s2 = size * 2.2;
        ctx.drawImage(spr, x - s2, y - s2, s2 * 2, s2 * 2);

        if (p.glint >= 0) {
          const g = Math.pow(Math.max(0, Math.sin(T * 1.1 + p.glint)), 14);
          if (g > 0.02) {
            const gs = size * (3.4 + g * 3.2) * (0.4 + depth * 0.8);
            ctx.globalAlpha = Math.min(1, g * 0.85 * (0.35 + depth * 0.7) * gk);
            ctx.drawImage(this.starGlint, x - gs, y - gs, gs * 2, gs * 2);
          }
        }
      }

      // 灯带：从下往上被点亮
      for (let i = 0; i < this.garland.length; i++) {
        const g = this.garland[i];
        const lit = clamp((e - 0.45 - g.t * 0.9) / 0.45, 0, 1);
        if (lit <= 0) continue;
        const lx0 = g.lx * cos - g.lz * sin, lz0 = g.lx * sin + g.lz * cos;
        const spread = 1 + disp * 1.55;
        const lx = lx0 * spread, lz = lz0 * spread;
        const persp = f / (f + lz);
        const x = cx + lx * persp;
        const y = by + (g.y - disp * 40 - by) * persp;
        const depth = clamp((lz + this.baseR) / (this.baseR * 2), 0, 1);
        const chase = 0.5 + 0.5 * Math.sin(T * 2.0 - g.t * 12);
        const a = (0.16 + 0.84 * chase * chase) * (0.30 + depth * 0.85) * lit;
        const s = g.size * persp * (0.65 + chase * 0.55);
        const spr = chase > 0.72 ? this.light2Sprite : this.lightSprite;
        ctx.globalAlpha = Math.min(1, a * 0.9);
        ctx.drawImage(spr, x - s * 2.4, y - s * 2.4, s * 4.8, s * 4.8);
        ctx.globalAlpha = Math.min(1, a);
        ctx.drawImage(spr, x - s * 0.8, y - s * 0.8, s * 1.6, s * 1.6);
      }

      for (const o of this.orn) {
        const ko = clamp((e - o.delay) / 0.4, 0, 1);
        if (ko <= 0) continue;
        const lx0 = o.lx * cos - o.lz * sin, lz0 = o.lx * sin + o.lz * cos;
        const spread = 1 + disp * 1.6;
        const lx = lx0 * spread, lz = lz0 * spread;
        const persp = f / (f + lz);
        const x = cx + lx * persp;
        const y = by + (o.y - disp * 55 - by) * persp;
        const depth = clamp((lz + this.baseR) / (this.baseR * 2), 0, 1);
        const s = o.s * persp * (0.55 + depth * 0.62) * (0.5 + 0.5 * ko);
        if (s < 0.6) continue;
        const col = this.pal.orn[o.ci];

        ctx.globalAlpha = 0.30 * (0.35 + depth * 0.75) * ko;
        const halo = s * 3.2;
        ctx.drawImage(this.ornSprites[o.ci], x - halo, y - halo, halo * 2, halo * 2);

        const grd = ctx.createRadialGradient(x - s * 0.34, y - s * 0.40, s * 0.05, x, y, s * 1.06);
        grd.addColorStop(0, 'rgba(255,255,255,0.95)');
        grd.addColorStop(0.30, rgb(col, 0.95));
        grd.addColorStop(0.72, rgb(mix(col, [0, 0, 0], 0.55), 0.92));
        grd.addColorStop(1, rgb(mix(col, [0, 0, 0], 0.82), 0.85));
        ctx.globalAlpha = (0.35 + depth * 0.6) * ko;
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();

        ctx.globalAlpha = (0.5 + depth * 0.5) * ko;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(x - s * 0.34, y - s * 0.40, Math.max(0.5, s * 0.15), 0, TAU); ctx.fill();
      }

      // 树根礼物
      if (e > 1.9) {
        for (const gift of this.gifts) {
          const gk = clamp((e - gift.delay) / 0.5, 0, 1);
          if (gk > 0) this._gift(ctx, gift, gk);
        }
      }

      ctx.globalCompositeOperation = 'lighter';
      for (const s of this.snow) {
        s.y += s.v * 0.022;
        if (s.y > h + 10) { s.y = -10; s.x = Math.random() * w; }
        const x = s.x + Math.sin(this.time * 0.5 + s.ph) * s.sway;
        const near = s.l > 0.72;
        ctx.globalAlpha = s.a * (near ? 0.5 : 0.75) * smooth(e / 1.0);
        const rr = near ? s.r * 3.2 : s.r * 1.9;
        ctx.drawImage(this.snowSprite, x - rr, s.y - rr, rr * 2, rr * 2);
      }

      for (const d of this.dust) {
        d.y -= d.v * 0.022;
        if (d.y < this.baseY - this.treeH * 1.8) {
          d.y = this.baseY + 10;
          d.x = cx + (Math.random() - 0.5) * this.baseR * 3.6;
        }
        const x = d.x + Math.sin(this.time * 0.7 + d.ph) * d.sway;
        const fade = clamp((this.baseY - d.y) / (this.treeH * 1.6), 0, 1);
        ctx.globalAlpha = d.a * fade * (0.5 + 0.5 * Math.sin(this.time * 1.6 + d.ph)) * smooth(e / 1.5);
        const rr = d.r * 2.4;
        ctx.drawImage(this.dustSprite, x - rr, d.y - rr, rr * 2, rr * 2);
      }

      const starY = this.baseY - this.treeH - 26 - disp * 60;
      const starK = clamp((e - 1.55) / 0.55, 0, 1);
      if (starK > 0) this._star(ctx, cx, starY, easeOut(starK));
      const hatK = clamp((e - 2.05) / 0.65, 0, 1);
      if (hatK > 0 && starK > 0.6) this._hat(ctx, cx, starY, starK, easeOut(hatK));

      this._bloom(ctx, w, h);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    // 礼物盒：正面 + 盒盖 + 缎带 + 蝴蝶结
    _gift(ctx, g, k) {
      const x = this.cx + g.ox * this.baseR;
      const y = this.baseY + g.oy;
      const grow = 0.45 + 0.55 * k;
      const w = g.w * grow, h = g.h * grow;
      const bx = x - w / 2, bTop = y - h;
      const col = hex(this.pal.gifts[g.ci % this.pal.gifts.length]);
      const dark = mix(col, [0, 0, 0], 0.55);
      const lite = mix(col, [255, 240, 220], 0.35);

      ctx.globalCompositeOperation = 'source-over';

      // 地面投影
      ctx.globalAlpha = 0.45 * k;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.06, y + 2, w * 0.62, h * 0.13, 0, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(g.rot);

      // 盒身
      const bodyG = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      bodyG.addColorStop(0, rgb(dark, 1));
      bodyG.addColorStop(0.42, rgb(col, 1));
      bodyG.addColorStop(1, rgb(mix(col, [0, 0, 0], 0.32), 1));
      ctx.globalAlpha = k;
      ctx.fillStyle = bodyG;
      ctx.fillRect(-w / 2, -h, w, h - 1);

      // 盒盖（比盒身宽，顶部亮）
      const lidH = h * 0.26;
      const lidG = ctx.createLinearGradient(-w / 2, -h, w / 2, -h + lidH);
      lidG.addColorStop(0, rgb(mix(col, [255, 240, 220], 0.30), 1));
      lidG.addColorStop(0.5, rgb(mix(col, [255, 240, 220], 0.12), 1));
      lidG.addColorStop(1, rgb(mix(col, [0, 0, 0], 0.30), 1));
      ctx.fillStyle = lidG;
      ctx.fillRect(-w / 2 - w * 0.045, -h - lidH * 0.35, w * 1.09, lidH);

      // 顶部高光
      ctx.globalAlpha = 0.22 * k;
      ctx.fillStyle = 'rgba(255,246,228,1)';
      ctx.fillRect(-w / 2 - w * 0.045, -h - lidH * 0.35, w * 1.09, Math.max(1, h * 0.05));

      // 缎带
      ctx.globalAlpha = 0.95 * k;
      const ribbon = this.pal.star;
      const ribG = ctx.createLinearGradient(-w * 0.07, 0, w * 0.07, 0);
      ribG.addColorStop(0, rgb(dark, 1));
      ribG.addColorStop(0.5, rgb(mix(ribbon, [255, 255, 255], 0.35), 1));
      ribG.addColorStop(1, rgb(mix(ribbon, [0, 0, 0], 0.25), 1));
      ctx.fillStyle = ribG;
      ctx.fillRect(-w * 0.075, -h - lidH * 0.35, w * 0.15, h + lidH * 0.35);
      ctx.fillRect(-w / 2 - w * 0.045, -h * 0.62, w * 1.09, Math.max(1.2, h * 0.11));

      // 蝴蝶结
      const bowY = -h - lidH * 0.35;
      const bw = w * 0.20, bh = h * 0.17;
      ctx.fillStyle = rgb(mix(ribbon, [255, 255, 255], 0.25), 1);
      ctx.beginPath();
      ctx.ellipse(-bw * 0.72, bowY - bh * 0.35, bw * 0.72, bh * 0.72, -0.45, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bw * 0.72, bowY - bh * 0.35, bw * 0.72, bh * 0.72, 0.45, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgb(mix(ribbon, [255, 255, 255], 0.55), 1);
      ctx.beginPath();
      ctx.arc(0, bowY - bh * 0.30, Math.max(1.2, bw * 0.22), 0, TAU);
      ctx.fill();

      // 边缘反光
      ctx.globalAlpha = 0.30 * k;
      ctx.strokeStyle = rgb(lite, 1);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h);
      ctx.lineTo(-w / 2, -1);
      ctx.stroke();

      ctx.restore();
      ctx.globalAlpha = 1;

      // 礼物自己在发光，像被树照到
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.16 * k;
      const halo = w * 0.95;
      ctx.drawImage(this.lightSprite, x - halo, y - h * 0.55 - halo, halo * 2, halo * 2);
      ctx.globalAlpha = 1;
    }

    // 星星戴的圣诞帽
    _hat(ctx, cx, starY, starK, k) {
      const R = 13 * starK;
      const S = Math.max(9, R * 1.5);
      const drop = (1 - k) * -S * 3.2; // 从上方落下
      const bounce = k < 1 ? Math.sin(k * Math.PI) * S * 0.25 : 0;
      const sway = Math.sin(this.time * 1.1) * 0.035;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = clamp(k * 1.4, 0, 1);
      ctx.translate(cx, starY - R * 1.35 + drop - bounce);
      ctx.rotate(-0.22 + sway);
      ctx.scale(S / 30, S / 30);

      // 帽体
      const g = ctx.createLinearGradient(-28, 0, 34, -40);
      g.addColorStop(0, '#8f1a22');
      g.addColorStop(0.35, '#d8353c');
      g.addColorStop(0.62, '#f2555a');
      g.addColorStop(1, '#b3222c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.bezierCurveTo(-26, -26, -6, -40, 20, -34);
      ctx.bezierCurveTo(34, -31, 40, -24, 38, -18);
      ctx.bezierCurveTo(34, -22, 20, -26, 6, -22);
      ctx.bezierCurveTo(-14, -17, -22, -8, -30, 0);
      ctx.closePath();
      ctx.fill();

      // 帽檐（白绒）
      ctx.fillStyle = '#fdf6ea';
      ctx.beginPath();
      ctx.ellipse(0, 0, 31, 8.5, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = clamp(k * 1.4, 0, 1) * 0.55;
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.ellipse(-2, -2.5, 27, 5, 0, 0, TAU);
      ctx.fill();

      // 绒球
      ctx.globalAlpha = clamp(k * 1.4, 0, 1);
      ctx.fillStyle = '#fffaf1';
      ctx.beginPath();
      ctx.arc(38, -19, 7.2, 0, TAU);
      ctx.fill();

      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
    }

    _star(ctx, cx, y, k) {
      const t = this.time;
      const pulse = 0.88 + 0.12 * Math.sin(t * 1.6);
      const R = 13 * pulse * (0.35 + 0.65 * k);
      ctx.globalCompositeOperation = 'lighter';

      ctx.globalAlpha = 0.55 * k;
      let gs = 46 * pulse;
      ctx.drawImage(this.starSprite, cx - gs, y - gs, gs * 2, gs * 2);
      ctx.globalAlpha = 0.28 * k;
      gs = 96 * pulse;
      ctx.drawImage(this.starSprite, cx - gs, y - gs, gs * 2, gs * 2);

      ctx.save();
      ctx.translate(cx, y);
      ctx.rotate(t * 0.10);
      for (let i = 0; i < 3; i++) {
        const len = R * (5.6 - i * 1.5) * pulse;
        ctx.globalAlpha = [0.30, 0.20, 0.12][i] * k;
        const lg = ctx.createLinearGradient(-len, 0, len, 0);
        lg.addColorStop(0, 'rgba(255,220,160,0)');
        lg.addColorStop(0.5, 'rgba(255,240,205,0.95)');
        lg.addColorStop(1, 'rgba(255,220,160,0)');
        ctx.fillStyle = lg;
        const th = Math.max(0.8, R * 0.10 * (1 - i * 0.2));
        ctx.fillRect(-len, -th, len * 2, th * 2);
        const lgv = ctx.createLinearGradient(0, -len * 0.75, 0, len * 0.75);
        lgv.addColorStop(0, 'rgba(255,220,160,0)');
        lgv.addColorStop(0.5, 'rgba(255,240,205,0.9)');
        lgv.addColorStop(1, 'rgba(255,220,160,0)');
        ctx.fillStyle = lgv;
        ctx.fillRect(-th, -len * 0.75, th * 2, len * 1.5);
        ctx.rotate(Math.PI / 6);
      }
      ctx.rotate(-t * 0.10 - Math.PI / 2);

      ctx.globalAlpha = k;
      ctx.fillStyle = rgb(this.pal.star, 1);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + i * Math.PI / 5;
        const rr = i % 2 === 0 ? R : R * 0.42;
        ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.9 * k;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // 下采样泛光：缩小两次再叠回来，就是一层雾光
    _bloom(ctx, w, h) {
      const g = this.glow, gctx = this.gctx;
      if (!g || !g.width) return;
      gctx.setTransform(1, 0, 0, 1, 0, 0);
      gctx.globalCompositeOperation = 'source-over';
      gctx.globalAlpha = 1;
      gctx.clearRect(0, 0, g.width, g.height);
      try { gctx.drawImage(this.canvas, 0, 0, g.width, g.height); } catch (e) { return; }

      const b = this.blur, bctx = this.bctx;
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, b.width, b.height);
      try {
        bctx.imageSmoothingEnabled = true;
        bctx.drawImage(g, 0, 0, b.width, b.height);
      } catch (e) { return; }

      gctx.imageSmoothingEnabled = true;
      gctx.globalCompositeOperation = 'lighter';
      gctx.globalAlpha = 0.85;
      gctx.drawImage(b, 0, 0, g.width, g.height);

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(g, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    getAnchor(i) {
      const a = this.anchors[i % this.anchors.length];
      const cos = Math.cos(this.rot), sin = Math.sin(this.rot);
      const lx0 = a.lx * cos - a.lz * sin, lz0 = a.lx * sin + a.lz * cos;
      const persp = this.f / (this.f + lz0);
      const x = this.cx + lx0 * persp;
      const y = this.baseY + (a.y - this.baseY) * persp;
      return { x, y, s: persp };
    }
  }

  window.XmasTree = XmasTree;
  window.XMAS_PALETTES = PALETTES;
  window.XMAS_SPRITE = sprite;
})();