(function () {
  'use strict';

  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');

  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const PARTICLE_COUNT = isMobile ? 1000 : 2500;
  const ICON_SAMPLE_SIZE = 128;
  const ICON_DISPLAY_SIZE_RATIO = 0.35;

  let particles = [];
  let iconTargets = {};
  let currentMorph = null;
  let animId = null;
  let w, h;

  class Particle {
    constructor() {
      this.x = 0;
      this.y = 0;
      this.baseX = 0;
      this.baseY = 0;
      this.targetX = 0;
      this.targetY = 0;
      this.vx = 0;
      this.vy = 0;
      this.size = 1 + Math.random() * 1.2;
      this.alpha = 0.3 + Math.random() * 0.4;
      this.morphProgress = 0;
      this.isMorphing = false;
      this.phase = Math.random() * Math.PI * 2;
    }
  }

  const ICON_DRAWERS = {
    profile: function (ctx, s) {
      ctx.beginPath();
      ctx.arc(s / 2, s * 0.32, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(s / 2, s * 0.85, s * 0.35, s * 0.28, 0, Math.PI, 0, true);
      ctx.fill();
    },
    projects: function (ctx, s) {
      ctx.font = 'bold ' + (s * 0.55) + 'px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('</>', s / 2, s / 2);
    },
    papers: function (ctx, s) {
      var m = s * 0.15;
      var w = s * 0.6;
      var h = s * 0.75;
      var fold = s * 0.18;
      ctx.beginPath();
      ctx.moveTo(m, m);
      ctx.lineTo(m + w - fold, m);
      ctx.lineTo(m + w, m + fold);
      ctx.lineTo(m + w, m + h);
      ctx.lineTo(m, m + h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(m + w - fold, m);
      ctx.lineTo(m + w - fold, m + fold);
      ctx.lineTo(m + w, m + fold);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fill();
      ctx.fillStyle = '#fff';
      var lineY = m + h * 0.4;
      for (var i = 0; i < 3; i++) {
        ctx.fillRect(m + s * 0.08, lineY + i * (s * 0.1), w * 0.65, s * 0.03);
      }
    },
    gallery: function (ctx, s) {
      var bx = s * 0.12, by = s * 0.22;
      var bw = s * 0.76, bh = s * 0.56;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, s * 0.06);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx + bw * 0.32, by + bh * 0.4, s * 0.1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(bx + bw, by + bh);
      ctx.lineTo(bx + bw * 0.5, by + bh * 0.5);
      ctx.lineTo(bx, by + bh);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fill();
      ctx.fillStyle = '#fff';
    }
  };

  function computeTargets(iconKey) {
    var offscreen = document.createElement('canvas');
    offscreen.width = offscreen.height = ICON_SAMPLE_SIZE;
    var octx = offscreen.getContext('2d');
    octx.clearRect(0, 0, ICON_SAMPLE_SIZE, ICON_SAMPLE_SIZE);
    octx.fillStyle = '#fff';
    ICON_DRAWERS[iconKey](octx, ICON_SAMPLE_SIZE);

    var data = octx.getImageData(0, 0, ICON_SAMPLE_SIZE, ICON_SAMPLE_SIZE).data;
    var filledPoints = [];
    for (var y = 0; y < ICON_SAMPLE_SIZE; y++) {
      for (var x = 0; x < ICON_SAMPLE_SIZE; x++) {
        if (data[(y * ICON_SAMPLE_SIZE + x) * 4 + 3] > 50) {
          filledPoints.push({ x: x, y: y });
        }
      }
    }

    if (filledPoints.length === 0) return [];

    var displaySize = Math.min(400, Math.min(w, h) * ICON_DISPLAY_SIZE_RATIO);
    var scale = displaySize / ICON_SAMPLE_SIZE;
    var offsetX = (w - displaySize) / 2;
    var offsetY = (h - displaySize) / 2;

    var targets = [];
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      var src = filledPoints[i % filledPoints.length];
      targets.push({
        x: src.x * scale + offsetX + (Math.random() - 0.5) * 3,
        y: src.y * scale + offsetY + (Math.random() - 0.5) * 3
      });
    }
    return targets;
  }

  function buildAllTargets() {
    var keys = Object.keys(ICON_DRAWERS);
    for (var i = 0; i < keys.length; i++) {
      iconTargets[keys[i]] = computeTargets(keys[i]);
    }
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildAllTargets();

    if (currentMorph && iconTargets[currentMorph]) {
      var targets = iconTargets[currentMorph];
      for (var i = 0; i < particles.length; i++) {
        if (i < targets.length) {
          particles[i].targetX = targets[i].x;
          particles[i].targetY = targets[i].y;
        }
      }
    }
  }

  function initParticles() {
    particles = [];
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      var p = new Particle();
      p.x = p.baseX = Math.random() * w;
      p.y = p.baseY = Math.random() * h;
      particles.push(p);
    }
  }

  function update() {
    var time = performance.now() * 0.0008;

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];

      if (p.isMorphing) {
        var dx = p.targetX - p.x;
        var dy = p.targetY - p.y;
        p.x += dx * 0.06;
        p.y += dy * 0.06;
        p.morphProgress = Math.min(1, p.morphProgress + 0.025);
      } else {
        var driftX = Math.sin(time + p.phase) * 0.4;
        var driftY = Math.cos(time * 0.7 + p.phase * 1.3) * 0.4;

        p.x += (p.baseX - p.x) * 0.015 + driftX;
        p.y += (p.baseY - p.y) * 0.015 + driftY;
        p.morphProgress = Math.max(0, p.morphProgress - 0.03);
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var alpha = p.alpha * (0.5 + p.morphProgress * 0.5);
      ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - p.morphProgress * 0.3), 0, 6.2832);
      ctx.fill();
    }
  }

  function loop() {
    update();
    render();
    animId = requestAnimationFrame(loop);
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 200);
  });

  window.triggerMorph = function (sectionId) {
    var targets = iconTargets[sectionId];
    if (!targets || targets.length === 0) return;
    currentMorph = sectionId;

    for (var i = 0; i < particles.length; i++) {
      if (i < targets.length) {
        particles[i].targetX = targets[i].x;
        particles[i].targetY = targets[i].y;
      } else {
        var cx = w / 2, cy = h / 2;
        particles[i].targetX = cx + (Math.random() - 0.5) * 150;
        particles[i].targetY = cy + (Math.random() - 0.5) * 150;
      }
      particles[i].isMorphing = true;
    }
  };

  window.releaseMorph = function () {
    currentMorph = null;
    for (var i = 0; i < particles.length; i++) {
      particles[i].isMorphing = false;
      particles[i].baseX = Math.random() * w;
      particles[i].baseY = Math.random() * h;
    }
  };

  resize();
  initParticles();
  loop();
})();
