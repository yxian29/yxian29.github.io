(function () {
  'use strict';

  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');

  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const PARTICLE_COUNT = isMobile ? 2000 : 5500;
  const ICON_SAMPLE_SIZE = 200;
  const ICON_DISPLAY_SIZE_RATIO = 0.9;

  let particles = [];
  let iconTargets = {};
  let currentMorph = null;
  let w, h;
  let mouseX = -9999, mouseY = -9999;
  let lastMouseMove = 0;
  const IDLE_TIMEOUT = 1500;
  const REPEL_RADIUS = 150;
  const REPEL_FORCE = 8;

  let rotYaw = 0, rotPitch = 0;
  let targetYaw = 0, targetPitch = 0;
  let autoYaw = 0;
  const AUTO_ROTATE_SPEED = 0.005;
  const MOUSE_SENSITIVITY = 0.8;

  class Particle {
    constructor() {
      this.x = 0;
      this.y = 0;
      this.z = 0;
      this.baseX = 0;
      this.baseY = 0;
      this.targetX = 0;
      this.targetY = 0;
      this.targetZ = 0;
      this.projX = 0;
      this.projY = 0;
      var r = Math.random();
      this.size = r < 0.4 ? 0.8 + Math.random() * 0.6
                 : r < 0.8 ? 1.5 + Math.random() * 0.8
                 : 2.5 + Math.random() * 1.0;
      this.alpha = 0.5 + Math.random() * 0.5;
      this.lightnessOffset = Math.random() * 25;
      this.morphProgress = 0;
      this.isMorphing = false;
      this.phase = Math.random() * Math.PI * 2;
      this._perspective = 1;
      this.mouseDist = 9999;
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
      ctx.strokeStyle = '#fff';
      ctx.fillStyle = '#fff';
      ctx.lineWidth = s * 0.015;
      var cx = s / 2, cy = s / 2, rx = s * 0.35, ry = s * 0.12;
      for (var i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(i * Math.PI / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
      var angles = [0.3, 2.4, 4.5];
      for (var j = 0; j < 3; j++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(j * Math.PI / 3);
        var ex = Math.cos(angles[j]) * rx;
        var ey = Math.sin(angles[j]) * ry;
        ctx.beginPath();
        ctx.arc(ex, ey, s * 0.025, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    gallery: function (ctx, s) {
      ctx.fillStyle = '#fff';
      var gap = s * 0.04;
      var m = s * 0.12;
      var w = (s - m * 2 - gap * 2) / 3;
      var rad = s * 0.02;
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          ctx.beginPath();
          ctx.roundRect(m + c * (w + gap), m + r * (w + gap), w, w, rad);
          ctx.fill();
        }
      }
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

    // Shuffle for even spatial distribution
    for (var s = filledPoints.length - 1; s > 0; s--) {
      var j = Math.floor(Math.random() * (s + 1));
      var tmp = filledPoints[s];
      filledPoints[s] = filledPoints[j];
      filledPoints[j] = tmp;
    }

    var displaySize = Math.min(w, h) * ICON_DISPLAY_SIZE_RATIO;
    var scale = displaySize / ICON_SAMPLE_SIZE;
    var offsetX = (w - displaySize) / 2;
    var offsetY = (h - displaySize) / 2;

    var targets = [];
    var stride = Math.max(1, Math.floor(filledPoints.length / PARTICLE_COUNT));
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      var idx = (i * stride) % filledPoints.length;
      var src = filledPoints[idx];
      targets.push({
        x: src.x * scale + offsetX + (Math.random() - 0.5) * 6,
        y: src.y * scale + offsetY + (Math.random() - 0.5) * 6,
        z: (Math.random() - 0.5) * displaySize * 0.2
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
          particles[i].targetZ = targets[i].z;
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
      p.z = (Math.random() - 0.5) * 200;
      particles.push(p);
    }
  }

  function update() {
    var time = performance.now() * 0.0008;
    var now = performance.now();
    var cx = w / 2;
    var cy = h / 2;

    // 3D rotation — only when morphing (nav hover active)
    if (currentMorph) {
      var isIdle = (now - lastMouseMove) > IDLE_TIMEOUT;
      if (isIdle) {
        autoYaw += AUTO_ROTATE_SPEED;
        targetYaw = autoYaw;
        targetPitch = Math.sin(now * 0.0003) * 0.15;
      } else if (mouseX > -9000) {
        var mx = (mouseX - cx) / cx;
        var my = (mouseY - cy) / cy;
        targetYaw = mx * MOUSE_SENSITIVITY;
        targetPitch = -my * MOUSE_SENSITIVITY;
        autoYaw = rotYaw;
      }
      var rotEase = isIdle ? 0.03 : 0.1;
      rotYaw += (targetYaw - rotYaw) * rotEase;
      rotPitch += (targetPitch - rotPitch) * rotEase;
    } else {
      // Not morphing — ease rotation back to zero
      targetYaw = 0;
      targetPitch = 0;
      autoYaw = 0;
      rotYaw += (0 - rotYaw) * 0.08;
      rotPitch += (0 - rotPitch) * 0.08;
    }

    var cy0 = Math.cos(rotYaw), sy = Math.sin(rotYaw);
    var cp = Math.cos(rotPitch), sp = Math.sin(rotPitch);
    var m00 = cy0, m02 = sy;
    var m10 = sp * sy, m11 = cp, m12 = -sp * cy0;
    var m20 = -cp * sy, m21 = sp, m22 = cp * cy0;

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];

      if (p.isMorphing) {
        p.x += (p.targetX - p.x) * 0.08;
        p.y += (p.targetY - p.y) * 0.08;
        p.z += (p.targetZ - p.z) * 0.08;
        p.morphProgress = Math.min(1, p.morphProgress + 0.025);
        p.mouseDist = 9999;
      } else {
        var driftX = Math.sin(time + p.phase) * 0.4;
        var driftY = Math.cos(time * 0.7 + p.phase * 1.3) * 0.4;

        var mdx = p.x - mouseX;
        var mdy = p.y - mouseY;
        var mDist = Math.sqrt(mdx * mdx + mdy * mdy);
        p.mouseDist = mDist;

        if (mDist < REPEL_RADIUS && mDist > 0) {
          var force = (1 - mDist / REPEL_RADIUS) * REPEL_FORCE;
          driftX += (mdx / mDist) * force;
          driftY += (mdy / mDist) * force;
        }

        p.x += (p.baseX - p.x) * 0.015 + driftX;
        p.y += (p.baseY - p.y) * 0.015 + driftY;
        p.z += (0 - p.z) * 0.02;
        p.morphProgress = Math.max(0, p.morphProgress - 0.03);
      }

      var lx = p.x - cx;
      var ly = p.y - cy;
      var lz = p.z;
      var rx = m00 * lx + m02 * lz;
      var ry = m10 * lx + m11 * ly + m12 * lz;
      var rz = m20 * lx + m21 * ly + m22 * lz;

      var perspective = 900 / (900 + rz);
      p.projX = rx * perspective + cx;
      p.projY = ry * perspective + cy;
      p._perspective = perspective;
    }
  }

  var cachedBaseLit = 70;
  function updateBaseLightness() {
    cachedBaseLit = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--particle-lightness')) || 70;
  }
  updateBaseLightness();
  var litObserver = new MutationObserver(updateBaseLightness);
  litObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  function render() {
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var persp = p._perspective;
      var mouseGlow = p.mouseDist < REPEL_RADIUS ? (1 - p.mouseDist / REPEL_RADIUS) * 0.6 : 0;
      var alpha = p.alpha * (0.15 + p.morphProgress * 0.75 + mouseGlow) * Math.min(persp, 1.2);
      if (alpha < 0.03) continue;
      var sz = p.size * persp * (1 - p.morphProgress * 0.15);
      if (sz < 0.4) continue;

      var lit = (cachedBaseLit + p.lightnessOffset) * (1 - p.morphProgress * 0.3) + mouseGlow * 15;
      ctx.fillStyle = 'hsla(0,0%,' + Math.min(lit, 100) + '%,' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.projX, p.projY, sz, 0, 6.2832);
      ctx.fill();
    }
  }

  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener('mousemove', function (e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (currentMorph) {
      lastMouseMove = performance.now();
    }
  });

  window.addEventListener('mouseleave', function () {
    mouseX = -9999;
    mouseY = -9999;
  });

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 200);
  });

  window.triggerMorph = function (sectionId) {
    var targets = iconTargets[sectionId];
    if (!targets || targets.length === 0) return;
    currentMorph = sectionId;

    rotYaw = 0;
    rotPitch = 0;
    targetYaw = 0;
    targetPitch = 0;
    autoYaw = 0;

    for (var i = 0; i < particles.length; i++) {
      if (i < targets.length) {
        particles[i].targetX = targets[i].x;
        particles[i].targetY = targets[i].y;
        particles[i].targetZ = targets[i].z;
      } else {
        particles[i].targetX = w / 2 + (Math.random() - 0.5) * 150;
        particles[i].targetY = h / 2 + (Math.random() - 0.5) * 150;
        particles[i].targetZ = (Math.random() - 0.5) * 100;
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
