(() => {
  "use strict";
  const contentSelector =
    "[data-home-content],header,footer,nav,a,button,input,select,textarea,label,summary,details,table,pre,code,h1,h2,h3,h4,p,span,li,dt,dd,blockquote,[role=tablist],[role=tabpanel],.card,.cell,.marquee,.term";
  const isBackgroundPointer = (event) =>
    event.pointerType === "mouse" &&
    event.target instanceof Element &&
    !event.target.closest(contentSelector);
  class HomeMotion {
    constructor() {
      var self = this;
      this.mx = 0;
      this.my = 0;
      this.tmx = 0;
      this.tmy = 0;
      this.fc = 0;
      this.onMove = function (e) {
        const inside = self.isOnSphere(e.clientX, e.clientY);
        self.tmx = inside ? (e.clientX / window.innerWidth) * 2 - 1 : 0;
        self.tmy = inside ? (e.clientY / window.innerHeight) * 2 - 1 : 0;
        self.cx0 = e.clientX;
        self.cy0 = e.clientY;
        self.hasPtr = true;
        self.updateCursor();
      };
      this.onLeave = function () {
        self.hasPtr = false;
        self.onUp();
        self.onRipUp();
      };
      this.onArrow = function () {
        var el = document.getElementById("demo");
        if (el)
          el.scrollIntoView({
            behavior: self.reduced ? "auto" : "smooth",
            block: "start",
          });
      };
      this.onResize = function () {
        self.measureHeader();
        self.sizeBg();
        self.sizeSphere();
        if (!document.hidden) self.frame(self.reduced ? 20 : self.tNow, true);
        self.updateCursor();
      };
      this.rotY = 0;
      this.rotX = 0;
      this.velY = 0;
      this.velX = 0;
      this.dragging = false;
      this.dragPointer = null;
      this.touchDrag = false;
      this.ripples = [];
      this.rippling = false;
      this.ripplePoint = null;
      this.tNow = 0;
      this.addRipple = function (e, age = 0) {
        var el = self.bgEl;
        if (!el || self.reduced) return;
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        self.ripples.push({
          x: (e.clientX - r.left) / r.width,
          y: (e.clientY - r.top) / r.height,
          t0: self.tNow - age,
        });
        if (self.ripples.length > 6) self.ripples.shift();
        self.ripplePoint = { x: e.clientX, y: e.clientY };
      };
      this.onRipDown = function (e) {
        self.onRipUp();
        if (
          e.button !== 0 ||
          self.reduced ||
          document.hidden ||
          !isBackgroundPointer(e)
        )
          return;
        self.rippling = true;
        self.addRipple(e);
      };
      this.onRipMove = function (e) {
        if (
          !self.rippling ||
          !(e.buttons & 1) ||
          self.reduced ||
          document.hidden
        ) {
          self.onRipUp();
          return;
        }
        if (!isBackgroundPointer(e)) {
          self.ripplePoint = null;
          return;
        }
        const last = self.ripplePoint;
        if (!last) {
          self.ripplePoint = { x: e.clientX, y: e.clientY };
          return;
        }
        const distance = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        if (distance >= 24) self.addRipple(e, 0.5);
      };
      this.onRipUp = function () {
        self.rippling = false;
        self.ripplePoint = null;
      };
      this.onDown = function (e) {
        if (
          e.button !== 0 ||
          !e.isPrimary ||
          self.dragPointer !== null ||
          e.target.closest("a, button, input, select, textarea, summary")
        )
          return;
        self.dragPointer = e.pointerId;
        self.touchDrag = e.pointerType === "touch";
        self.dragging = !self.touchDrag;
        self.lx = e.clientX;
        self.ly = e.clientY;
        self.velY = 0;
        self.velX = 0;
        self.updateCursor();
        if (!self.touchDrag) e.preventDefault();
      };
      this.onDragMove = function (e) {
        if (e.pointerId !== self.dragPointer) return;
        var dx = e.clientX - self.lx,
          dy = e.clientY - self.ly;
        if (!self.dragging) {
          if (Math.hypot(dx, dy) < 10) return;
          if (Math.abs(dx) <= Math.abs(dy) * 1.2) {
            self.onUp();
            return;
          }
          self.dragging = true;
          self.updateCursor();
        }
        self.lx = e.clientX;
        self.ly = e.clientY;
        self.velY = dx * 0.006;
        self.velX = self.touchDrag ? 0 : -dy * 0.006;
        self.rotY += self.velY;
        self.rotX = Math.max(-1.1, Math.min(1.1, self.rotX + self.velX));
        if (self.reduced && !document.hidden) self.drawSphere(20);
      };
      this.onUp = function (e) {
        if (e && "pointerId" in e && e.pointerId !== self.dragPointer) return;
        if (self.dragPointer === null) return;
        self.dragPointer = null;
        self.touchDrag = false;
        self.dragging = false;
        self.updateCursor();
      };
      this.onAdditionalTouch = function (e) {
        if (e.pointerType === "touch" && !e.isPrimary) self.onUp();
      };
      this.events = new AbortController();
      this.media = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.reduced = this.media.matches;
      this.light = document.documentElement.dataset.theme === "light";
      this.elapsed = this.reduced ? 20000 : 0;
      this.raf = null;
      this.initNoise();
      this.initSphere();
      this.findEls();
      this.measureHeader();
      this.sizeBg();
      this.sizeSphere();
      const passive = { passive: true, signal: this.events.signal };
      const active = { signal: this.events.signal };
      const header = document.querySelector(".home-header");
      this.headerObserver = new ResizeObserver(this.onResize);
      if (header) this.headerObserver.observe(header);
      const hero = this.spEl.closest("section");
      this.hero = hero;
      this.onScroll = () => this.updateCursor();
      document.addEventListener("mouseleave", this.onLeave, passive);
      window.addEventListener("resize", this.onResize, passive);
      window.addEventListener("scroll", this.onScroll, passive);
      window.addEventListener("mousemove", this.onMove, passive);
      window.addEventListener("pointermove", this.onDragMove, passive);
      window.addEventListener("pointermove", this.onRipMove, passive);
      window.addEventListener("pointerup", this.onUp, passive);
      window.addEventListener("pointercancel", this.onUp, passive);
      window.addEventListener("pointerup", this.onRipUp, passive);
      window.addEventListener("pointercancel", this.onRipUp, passive);
      window.addEventListener("blur", this.onUp, passive);
      window.addEventListener("blur", this.onRipUp, passive);
      hero?.addEventListener("pointerdown", this.onDown, active);
      window.addEventListener("pointerdown", this.onAdditionalTouch, passive);
      window.addEventListener("pointerdown", this.onRipDown, passive);
      window.addEventListener(
        "home-theme-change",
        () => {
          this.light = document.documentElement.dataset.theme === "light";
          if (!document.hidden) this.frame(this.reduced ? 20 : this.tNow, true);
        },
        active,
      );
      document
        .querySelector("button.bob")
        ?.addEventListener("click", this.onArrow, active);
      document.addEventListener(
        "visibilitychange",
        () => {
          if (document.hidden) {
            this.stop();
            this.onUp();
            this.onRipUp();
            return;
          }
          if (this.reduced) this.frame(20, true);
          this.start();
        },
        active,
      );
      this.media.addEventListener(
        "change",
        (event) => {
          this.reduced = event.matches;
          this.stop();
          this.ripples = [];
          this.onRipUp();
          if (this.reduced) {
            this.elapsed = 20000;
            if (!document.hidden) this.frame(20, true);
            return;
          }
          this.start();
        },
        active,
      );
      this.tick = (now) => {
        this.raf = null;
        if (document.hidden || this.reduced) return;
        this.elapsed += now - this.previousTick;
        this.previousTick = now;
        if (now - this.lastPaint >= 33) {
          this.lastPaint = now;
          this.frame(this.elapsed / 1000, false);
        }
        this.raf = requestAnimationFrame(this.tick);
      };
      if (!document.hidden) this.frame(this.elapsed / 1000, true);
      this.start();
    }
    start() {
      if (this.raf !== null || this.reduced || document.hidden) return;
      this.previousTick = performance.now();
      this.lastPaint = this.previousTick;
      this.raf = requestAnimationFrame(this.tick);
    }
    stop() {
      if (this.raf !== null) cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    destroy() {
      this.stop();
      this.onUp();
      this.onRipUp();
      this.events.abort();
      this.headerObserver.disconnect();
    }
    measureHeader() {
      const header = document.querySelector(".home-header");
      if (header)
        document.documentElement.style.setProperty(
          "--home-header-height",
          header.getBoundingClientRect().height + "px",
        );
    }
    isOnSphere(x, y) {
      const box = this.spEl.getBoundingClientRect();
      return (
        box.width > 0 &&
        Math.hypot(
          x - box.left - box.width / 2,
          y - box.top - box.height / 2,
        ) <=
          Math.min(box.width, box.height) * 0.45
      );
    }
    updateCursor() {
      if (!this.hero) return;
      this.hero.style.cursor = this.dragging ? "grabbing" : "grab";
    }
    sizeSphere() {
      this.findEls();
      var el = this.spEl;
      if (!el) return;
      var hero = el.closest ? el.closest("section") : null;
      var hh = hero ? hero.clientHeight : 800;
      var S = Math.round(
        Math.max(
          160,
          Math.min(
            1060,
            hh - 96,
            hero ? hero.clientWidth : window.innerWidth - 48,
          ),
        ),
      );
      this.S = S;
      var wrap = el.parentNode;
      wrap.style.width = S + "px";
      wrap.style.height = S + "px";
      wrap.style.left = -S / 2 + "px";
      wrap.style.top = -S / 2 - 22 + "px";
      el.style.width = S + "px";
      el.style.height = S + "px";
    }
    findEls() {
      if (!this.bgEl)
        this.bgEl = document.querySelector('canvas[data-cv="bg"]');
      if (!this.spEl)
        this.spEl = document.querySelector('canvas[data-cv="sphere"]');
    }
    initNoise() {
      var perm = [],
        i,
        s = 1337;
      for (i = 0; i < 256; i++) perm.push(i);
      for (i = 255; i > 0; i--) {
        s = (s * 16807) % 2147483647;
        var j = s % (i + 1),
          tmp = perm[i];
        perm[i] = perm[j];
        perm[j] = tmp;
      }
      this.perm = new Uint8Array(512);
      for (i = 0; i < 512; i++) this.perm[i] = perm[i & 255];
      this.lo = document.createElement("canvas");
    }
    vnoise(x, y) {
      var p = this.perm,
        xi = Math.floor(x),
        yi = Math.floor(y);
      var xf = x - xi,
        yf = y - yi,
        X = xi & 255,
        Y = yi & 255;
      var a = p[p[X] + Y],
        b = p[p[X + 1] + Y],
        c = p[p[X] + Y + 1],
        d = p[p[X + 1] + Y + 1];
      var u = xf * xf * (3 - 2 * xf),
        v = yf * yf * (3 - 2 * yf);
      return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) / 255;
    }
    fbm(x, y) {
      var sum = 0,
        amp = 0.5;
      for (var o = 0; o < 4; o++) {
        sum += amp * this.vnoise(x, y);
        x = x * 2.03 + 17.1;
        y = y * 2.03 + 9.7;
        amp *= 0.5;
      }
      return sum / 0.9375;
    }
    sizeBg() {
      this.findEls();
      var el = this.bgEl;
      if (!el) return;
      var w = el.clientWidth || window.innerWidth,
        h = el.clientHeight || window.innerHeight;
      el.width = Math.max(2, Math.round(w * 0.5));
      el.height = Math.max(2, Math.round(h * 0.5));
      this.lo.width = 150;
      this.lo.height = Math.max(60, Math.round((150 * h) / w));
      this.loImg = this.lo
        .getContext("2d")
        .createImageData(this.lo.width, this.lo.height);
    }
    drawBg(t) {
      var el = this.bgEl;
      if (!el || !this.loImg) return;
      var W = this.lo.width,
        H = this.lo.height,
        d = this.loImg.data,
        k = 0;
      var sc = 3.0 / W,
        tt = t * 0.03;
      const cssScale = W / el.clientWidth;
      const yScale = H / el.clientHeight / cssScale;
      const waveWidth = 60 * cssScale;
      const displacement =
        (0.28 * 3 * el.clientHeight) / (1.7 * el.clientWidth);
      var live = [];
      this.ripples = this.ripples.filter(function (r) {
        return t - r.t0 < 1.8;
      });
      for (var n0 = 0; n0 < this.ripples.length; n0++) {
        var rr = this.ripples[n0],
          age = t - rr.t0;
        live.push({
          x: rr.x * W,
          y: rr.y * H,
          radius: age * 220 * cssScale,
          strength: Math.exp(-age * 2.2),
        });
      }
      var nl = live.length;
      for (var y = 0; y < H; y++) {
        for (var x = 0; x < W; x++) {
          var px = x * sc,
            py = y * sc;
          for (var n = 0; n < nl; n++) {
            var L = live[n],
              ex = x - L.x,
              ey = (y - L.y) / yScale;
            var dist = Math.sqrt(ex * ex + ey * ey);
            const edge = (dist - L.radius) / waveWidth;
            if (Math.abs(edge) > 3) continue;
            const wave = Math.exp(-(edge * edge)) * L.strength * displacement;
            var inv = dist > 0.001 ? 1 / dist : 0;
            px -= ex * inv * wave;
            py -= ey * inv * wave * yScale;
          }
          var qx = this.fbm(px + tt, py - tt * 0.6);
          var qy = this.fbm(px + 5.2 - tt * 0.4, py + 1.3 + tt * 0.5);
          var v = this.fbm(px + 1.8 * qx + tt * 0.5, py + 1.8 * qy);
          var c = Math.max(0, Math.min(1, (v - 0.36) / 0.42));
          c = c * c * (3 - 2 * c);
          var dx = (x / W - 0.5) * 1.4,
            dy = (y / H - 0.45) * 1.4;
          var m = c * Math.max(0.35, 1 - (dx * dx + dy * dy) * 0.9);
          d[k] = this.light ? 248 - m * 24 : 8 + m * 60;
          d[k + 1] = this.light ? 247 - m * 28 : 9 + m * 61;
          d[k + 2] = this.light ? 251 - m * 20 : 12 + m * 76;
          d[k + 3] = 255;
          k += 4;
        }
      }
      this.lo.getContext("2d").putImageData(this.loImg, 0, 0);
      var ctx = el.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(this.lo, 0, 0, el.width, el.height);
    }
    initSphere() {
      var pts = [],
        s = 4242;
      var rnd = function () {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
      for (var index = 0; index < 1500; index++) {
        var y = 1 - (2 * index) / 1499,
          th = index * Math.PI * (3 - Math.sqrt(5)),
          r = Math.sqrt(1 - y * y);
        var k = rnd();
        var type = k < 0.035 ? 2 : k < 0.05 ? 3 : k < 0.62 ? 0 : 1;
        pts.push({
          x: r * Math.cos(th),
          y: y,
          z: r * Math.sin(th),
          type: type,
          tw: rnd() < 0.2 ? rnd() * 6.28 : -1,
          s: 1.6 + rnd() * 1.4,
          delay: rnd() * 0.24,
          spread: 0.2 + rnd() * 0.14,
        });
      }
      this.pts = pts;
      this.rings = [
        { tilt: 1.15, yaw: 0.3, len: 2.4, spd: 0.35 },
        { tilt: -0.85, yaw: 1.4, len: 1.8, spd: -0.25 },
        { tilt: 0.4, yaw: 2.3, len: 1.3, spd: 0.18 },
      ];
    }
    diamond(ctx, x, y, d) {
      ctx.beginPath();
      ctx.moveTo(x, y - d);
      ctx.lineTo(x + d, y);
      ctx.lineTo(x, y + d);
      ctx.lineTo(x - d, y);
      ctx.closePath();
      ctx.fill();
    }
    drawSphere(t) {
      var el = this.spEl;
      if (!el || el.offsetParent === null) return;
      if (!this.S) this.sizeSphere();
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5),
        S = this.S || 800;
      if (el.width !== Math.round(S * dpr)) {
        el.width = Math.round(S * dpr);
        el.height = Math.round(S * dpr);
      }
      var ctx = el.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, S, S);
      var C = S / 2,
        R = S * 0.43;
      const reveal = this.reduced ? 1 : Math.min(1, Math.max(0, t / 0.9));
      const opacity = reveal * reveal * (3 - 2 * reveal);
      const orbitReveal = this.reduced
        ? 1
        : Math.min(1, Math.max(0, (t - 1.6) / 0.8));
      var hx = -9999,
        hy = -9999,
        HR = S * 0.12,
        HR2 = HR * HR;
      if (this.hasPtr) {
        var rc = el.getBoundingClientRect();
        if (rc.width) {
          hx = ((this.cx0 - rc.left) * S) / rc.width;
          hy = ((this.cy0 - rc.top) * S) / rc.height;
        }
      }
      this.mx += (this.tmx - this.mx) * 0.05;
      this.my += (this.tmy - this.my) * 0.05;
      if (!this.dragging) {
        this.rotY += this.velY;
        this.velY *= 0.94;
        this.rotX = Math.max(-1.1, Math.min(1.1, this.rotX + this.velX));
        this.velX *= 0.9;
      }
      var a = t * 0.07 + this.mx * 0.25 + this.rotY,
        b = 0.32 + this.my * 0.12 + this.rotX;
      var ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b);
      ctx.globalAlpha = 0.04 * orbitReveal;
      ctx.strokeStyle = this.light ? "#3c344e" : "#ffffff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(C, C, R + 18, 0, Math.PI * 2);
      ctx.stroke();
      var pts = this.pts;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var x1 = p.x * ca + p.z * sa,
          z1 = -p.x * sa + p.z * ca;
        var y2 = p.y * cb - z1 * sb,
          z2 = p.y * sb + z1 * cb;
        const progress = this.reduced
          ? 1
          : Math.min(1, Math.max(0, (t - p.delay) / 2.2));
        const settling =
          progress === 1
            ? 0
            : Math.exp(-4.5 * progress) *
              (Math.cos(6 * progress) + 0.75 * Math.sin(6 * progress));
        const spread = 1 + p.spread * settling;
        const perspective = 3.6 / (3.6 - z2 * spread);
        var sx = C + R * x1 * spread * perspective,
          sy = C + R * y2 * spread * perspective;
        var f = 1 - Math.abs(z2);
        var al = Math.min(
          1,
          (0.1 + 0.9 * f * f) * (0.8 + 0.5 * Math.max(0, -y2)),
        );
        if (z2 < 0) al *= 0.5;
        if (p.tw >= 0) al *= 0.55 + 0.45 * Math.sin(t * 2.2 + p.tw);
        const radius = Math.hypot((sx - C) / (R * 1.05), (sy - C) / (R * 1.1));
        al *= Math.min(1, 0.12 + 0.88 * radius ** 4);
        const waveAge = t - 1.05;
        const waveDistance =
          Math.acos(Math.max(-1, Math.min(1, z2))) - waveAge * 1.8;
        const wave =
          this.reduced || waveAge < 0 || waveAge > 3
            ? 0
            : Math.exp(-(waveDistance ** 2) / 0.06 - waveAge * 0.65);
        al = Math.min(1, al + wave * 0.6);
        var bo = 0,
          ddx = sx - hx,
          ddy = sy - hy,
          dd = ddx * ddx + ddy * ddy;
        if (dd < HR2) {
          bo = 1 - Math.sqrt(dd) / HR;
          bo = bo * bo * (3 - 2 * bo);
          al = Math.min(1, al + bo * 0.95);
        }
        if (al < 0.03) continue;
        var ps = p.s * (1 + bo * 0.9 + wave * 0.25),
          pc =
            wave > 0.2
              ? this.light
                ? "#7654cb"
                : "#b4a5ff"
              : this.light
                ? bo > 0.12
                  ? "#16131f"
                  : "#35303f"
                : bo > 0.12
                  ? "#ffffff"
                  : "#d8d8de";
        if (p.type === 0) {
          ctx.globalAlpha = al * opacity;
          ctx.fillStyle = pc;
          ctx.fillRect(sx - ps, sy - 0.5 - bo * 0.25, 2 * ps, 1 + bo * 0.5);
          ctx.fillRect(sx - 0.5 - bo * 0.25, sy - ps, 1 + bo * 0.5, 2 * ps);
        } else if (p.type === 1) {
          var dsz = 1.5 * (1 + bo + wave * 0.3);
          ctx.globalAlpha = al * opacity;
          ctx.fillStyle = pc;
          if (z2 > 0.25) {
            ctx.lineWidth = 0.8;
            ctx.strokeStyle = pc;
            ctx.beginPath();
            for (let arm = 0; arm < 3; arm++) {
              const angle = (arm * Math.PI) / 3;
              const dx = Math.cos(angle) * ps;
              const dy = Math.sin(angle) * ps;
              ctx.moveTo(sx - dx, sy - dy);
              ctx.lineTo(sx + dx, sy + dy);
            }
            ctx.stroke();
          } else ctx.fillRect(sx - dsz / 2, sy - dsz / 2, dsz, dsz);
        } else {
          ctx.globalAlpha = Math.min(1, al * 1.4 + 0.2) * opacity;
          ctx.fillStyle = this.light
            ? p.type === 2
              ? bo > 0.12
                ? "#4f2b97"
                : "#7654cb"
              : "#302a3c"
            : p.type === 2
              ? bo > 0.12
                ? "#d6ccff"
                : "#b4a5ff"
              : "#f0f0f0";
          this.diamond(ctx, sx, sy, (p.type === 2 ? 3.2 : 4) * (1 + bo * 0.6));
        }
      }
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = this.light ? "#7654cb" : "#b4a5ff";
      ctx.fillStyle = this.light ? "#7654cb" : "#b4a5ff";
      for (var r = 0; r < this.rings.length; r++) {
        var g = this.rings[r];
        var ct = Math.cos(g.tilt),
          st = Math.sin(g.tilt),
          cy = Math.cos(g.yaw),
          sy0 = Math.sin(g.yaw);
        var head = t * g.spd,
          N = 90,
          RR = R * 1.08,
          prev = null;
        for (var j = 0; j <= N; j++) {
          var u = head - g.len * (1 - j / N);
          var px = Math.cos(u) * RR * 0.9,
            pz = Math.sin(u) * RR * 0.9,
            ph = RR * 0.45;
          var py1 = ph * ct - pz * st,
            pz1 = ph * st + pz * ct;
          var px2 = px * cy + pz1 * sy0,
            pz2 = -px * sy0 + pz1 * cy;
          var rx = px2 * ca + pz2 * sa,
            rz = -px2 * sa + pz2 * ca;
          var ry = py1 * cb - rz * sb,
            rz2 = py1 * sb + rz * cb;
          const perspective = 3.6 / (3.6 - rz2 / R);
          var qx = C + rx * perspective,
            qy = C + ry * perspective;
          if (prev) {
            ctx.globalAlpha =
              0.42 * (j / N) * (rz2 < 0 ? 0.35 : 1) * orbitReveal;
            ctx.beginPath();
            ctx.moveTo(prev[0], prev[1]);
            ctx.lineTo(qx, qy);
            ctx.stroke();
          }
          prev = [qx, qy, rz2];
        }
        ctx.globalAlpha = (prev[2] < 0 ? 0.4 : 1) * orbitReveal;
        this.diamond(ctx, prev[0], prev[1], 3.5);
      }
      ctx.globalAlpha = 1;
    }
    frame(t, force) {
      this.findEls();
      this.fc++;
      this.tNow = t;
      if (force || this.ripples.length || this.fc % 2 === 1) this.drawBg(t);
      this.drawSphere(t);
    }
  }
  let animation = null;
  const mount = () => {
    if (animation) return;
    const background = document.querySelector('canvas[data-cv="bg"]');
    const sphere = document.querySelector('canvas[data-cv="sphere"]');
    if (!background?.getContext("2d") || !sphere?.getContext("2d")) return;
    animation = new HomeMotion();
  };
  window.addEventListener("pagehide", () => {
    animation?.destroy();
    animation = null;
  });
  window.addEventListener("pageshow", mount);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();
