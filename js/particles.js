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
  let idleEffect = null;
  let idleEffectStart = 0;
  const IDLE_CYCLE = 6000;
  let rainDrops = [];
  let lastRainDrop = 0;
  let constellationStars = [];
  let constellationConnections = [];
  let constellationSelected = -1;
  let meteors = [];
  let lastMeteorSpawn = 0;
  let sparks = [];
  let milkyWayTargets = [];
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
      this.vx = (Math.random() - 0.5) * 2;
      this.vy = (Math.random() - 0.5) * 2;
      this.twinkleFactor = 1;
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
    },
    n3: function (ctx, s) {
      ctx.font = 'bold ' + Math.round(s * 0.88) + 'px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('3', s / 2, s / 2);
    },
    n2: function (ctx, s) {
      ctx.font = 'bold ' + Math.round(s * 0.88) + 'px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('2', s / 2, s / 2);
    },
    n1: function (ctx, s) {
      ctx.font = 'bold ' + Math.round(s * 0.88) + 'px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('1', s / 2, s / 2);
    },
    fig_orion: function (ctx, s) {
      ctx.font = Math.round(s * 0.75) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🏹', s / 2, s / 2);
    },
    fig_ursamajor: function (ctx, s) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      // Big bear walking right — smooth silhouette
      ctx.moveTo(s * 0.18, s * 0.52);
      // Snout
      ctx.quadraticCurveTo(s * 0.12, s * 0.50, s * 0.12, s * 0.45);
      // Head top
      ctx.quadraticCurveTo(s * 0.12, s * 0.38, s * 0.16, s * 0.35);
      // Ear left
      ctx.quadraticCurveTo(s * 0.17, s * 0.30, s * 0.20, s * 0.31);
      // Between ears
      ctx.quadraticCurveTo(s * 0.22, s * 0.33, s * 0.24, s * 0.31);
      // Ear right
      ctx.quadraticCurveTo(s * 0.27, s * 0.30, s * 0.28, s * 0.34);
      // Neck to shoulder hump
      ctx.quadraticCurveTo(s * 0.32, s * 0.32, s * 0.40, s * 0.28);
      // Back (characteristic bear hump)
      ctx.quadraticCurveTo(s * 0.50, s * 0.24, s * 0.60, s * 0.28);
      // Spine to rump
      ctx.quadraticCurveTo(s * 0.72, s * 0.30, s * 0.78, s * 0.35);
      // Tail
      ctx.quadraticCurveTo(s * 0.82, s * 0.33, s * 0.83, s * 0.36);
      // Rump down to back leg
      ctx.quadraticCurveTo(s * 0.82, s * 0.42, s * 0.80, s * 0.55);
      // Back foot
      ctx.quadraticCurveTo(s * 0.80, s * 0.68, s * 0.76, s * 0.72);
      ctx.quadraticCurveTo(s * 0.73, s * 0.74, s * 0.70, s * 0.72);
      // Back leg inner
      ctx.quadraticCurveTo(s * 0.68, s * 0.65, s * 0.65, s * 0.60);
      // Belly to second back leg
      ctx.quadraticCurveTo(s * 0.62, s * 0.62, s * 0.60, s * 0.68);
      ctx.quadraticCurveTo(s * 0.58, s * 0.74, s * 0.55, s * 0.72);
      ctx.quadraticCurveTo(s * 0.53, s * 0.68, s * 0.52, s * 0.60);
      // Belly
      ctx.quadraticCurveTo(s * 0.45, s * 0.58, s * 0.40, s * 0.60);
      // Front leg
      ctx.quadraticCurveTo(s * 0.38, s * 0.65, s * 0.37, s * 0.72);
      ctx.quadraticCurveTo(s * 0.35, s * 0.74, s * 0.32, s * 0.72);
      ctx.quadraticCurveTo(s * 0.30, s * 0.68, s * 0.30, s * 0.60);
      // Second front leg
      ctx.quadraticCurveTo(s * 0.27, s * 0.62, s * 0.25, s * 0.68);
      ctx.quadraticCurveTo(s * 0.23, s * 0.74, s * 0.20, s * 0.72);
      ctx.quadraticCurveTo(s * 0.18, s * 0.68, s * 0.18, s * 0.60);
      ctx.closePath();
      ctx.fill();
    },
    fig_ursaminor: function (ctx, s) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      // Little bear walking left — mirrored, smaller, centered
      var ox = s * 0.25, oy = s * 0.15, sc = 0.55;
      ctx.moveTo(ox + (1 - 0.18) * s * sc, oy + s * sc * 0.52);
      ctx.quadraticCurveTo(ox + (1 - 0.12) * s * sc, oy + s * sc * 0.50, ox + (1 - 0.12) * s * sc, oy + s * sc * 0.45);
      ctx.quadraticCurveTo(ox + (1 - 0.12) * s * sc, oy + s * sc * 0.38, ox + (1 - 0.16) * s * sc, oy + s * sc * 0.35);
      ctx.quadraticCurveTo(ox + (1 - 0.17) * s * sc, oy + s * sc * 0.30, ox + (1 - 0.20) * s * sc, oy + s * sc * 0.31);
      ctx.quadraticCurveTo(ox + (1 - 0.22) * s * sc, oy + s * sc * 0.33, ox + (1 - 0.24) * s * sc, oy + s * sc * 0.31);
      ctx.quadraticCurveTo(ox + (1 - 0.27) * s * sc, oy + s * sc * 0.30, ox + (1 - 0.28) * s * sc, oy + s * sc * 0.34);
      ctx.quadraticCurveTo(ox + (1 - 0.32) * s * sc, oy + s * sc * 0.32, ox + (1 - 0.40) * s * sc, oy + s * sc * 0.28);
      ctx.quadraticCurveTo(ox + (1 - 0.50) * s * sc, oy + s * sc * 0.24, ox + (1 - 0.60) * s * sc, oy + s * sc * 0.28);
      ctx.quadraticCurveTo(ox + (1 - 0.72) * s * sc, oy + s * sc * 0.30, ox + (1 - 0.78) * s * sc, oy + s * sc * 0.35);
      ctx.quadraticCurveTo(ox + (1 - 0.82) * s * sc, oy + s * sc * 0.33, ox + (1 - 0.83) * s * sc, oy + s * sc * 0.36);
      ctx.quadraticCurveTo(ox + (1 - 0.82) * s * sc, oy + s * sc * 0.42, ox + (1 - 0.80) * s * sc, oy + s * sc * 0.55);
      ctx.quadraticCurveTo(ox + (1 - 0.80) * s * sc, oy + s * sc * 0.68, ox + (1 - 0.76) * s * sc, oy + s * sc * 0.72);
      ctx.quadraticCurveTo(ox + (1 - 0.73) * s * sc, oy + s * sc * 0.74, ox + (1 - 0.70) * s * sc, oy + s * sc * 0.72);
      ctx.quadraticCurveTo(ox + (1 - 0.68) * s * sc, oy + s * sc * 0.65, ox + (1 - 0.65) * s * sc, oy + s * sc * 0.60);
      ctx.quadraticCurveTo(ox + (1 - 0.62) * s * sc, oy + s * sc * 0.62, ox + (1 - 0.60) * s * sc, oy + s * sc * 0.68);
      ctx.quadraticCurveTo(ox + (1 - 0.58) * s * sc, oy + s * sc * 0.74, ox + (1 - 0.55) * s * sc, oy + s * sc * 0.72);
      ctx.quadraticCurveTo(ox + (1 - 0.53) * s * sc, oy + s * sc * 0.68, ox + (1 - 0.52) * s * sc, oy + s * sc * 0.60);
      ctx.quadraticCurveTo(ox + (1 - 0.45) * s * sc, oy + s * sc * 0.58, ox + (1 - 0.40) * s * sc, oy + s * sc * 0.60);
      ctx.quadraticCurveTo(ox + (1 - 0.38) * s * sc, oy + s * sc * 0.65, ox + (1 - 0.37) * s * sc, oy + s * sc * 0.72);
      ctx.quadraticCurveTo(ox + (1 - 0.35) * s * sc, oy + s * sc * 0.74, ox + (1 - 0.32) * s * sc, oy + s * sc * 0.72);
      ctx.quadraticCurveTo(ox + (1 - 0.30) * s * sc, oy + s * sc * 0.68, ox + (1 - 0.30) * s * sc, oy + s * sc * 0.60);
      ctx.quadraticCurveTo(ox + (1 - 0.27) * s * sc, oy + s * sc * 0.62, ox + (1 - 0.25) * s * sc, oy + s * sc * 0.68);
      ctx.quadraticCurveTo(ox + (1 - 0.23) * s * sc, oy + s * sc * 0.74, ox + (1 - 0.20) * s * sc, oy + s * sc * 0.72);
      ctx.quadraticCurveTo(ox + (1 - 0.18) * s * sc, oy + s * sc * 0.68, ox + (1 - 0.18) * s * sc, oy + s * sc * 0.60);
      ctx.closePath();
      ctx.fill();
    },
    fig_leo: function (ctx, s) {
      ctx.fillStyle = '#fff';
      // Mane (large circle)
      ctx.beginPath(); ctx.arc(s * 0.3, s * 0.38, s * 0.17, 0, Math.PI * 2); ctx.fill();
      // Face (inner)
      ctx.beginPath(); ctx.arc(s * 0.3, s * 0.4, s * 0.09, 0, Math.PI * 2); ctx.fill();
      // Body (elongated oval)
      ctx.beginPath(); ctx.ellipse(s * 0.55, s * 0.48, s * 0.22, s * 0.11, 0, 0, Math.PI * 2); ctx.fill();
      // Tail (curve upward)
      ctx.lineWidth = s * 0.035; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(s * 0.75, s * 0.44); ctx.quadraticCurveTo(s * 0.88, s * 0.28, s * 0.82, s * 0.18); ctx.stroke();
      // Tail tuft
      ctx.beginPath(); ctx.arc(s * 0.82, s * 0.16, s * 0.03, 0, Math.PI * 2); ctx.fill();
      // Front legs
      ctx.fillRect(s * 0.28, s * 0.55, s * 0.05, s * 0.2);
      ctx.fillRect(s * 0.36, s * 0.55, s * 0.05, s * 0.2);
      // Back legs
      ctx.fillRect(s * 0.60, s * 0.55, s * 0.05, s * 0.2);
      ctx.fillRect(s * 0.68, s * 0.55, s * 0.05, s * 0.2);
    },
    fig_scorpius: function (ctx, s) {
      ctx.fillStyle = '#fff';
      // Body segments
      ctx.beginPath(); ctx.ellipse(s * 0.3, s * 0.45, s * 0.12, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      // Tail (curved segments going right and up)
      ctx.lineWidth = s * 0.06; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s * 0.42, s * 0.45);
      ctx.quadraticCurveTo(s * 0.55, s * 0.55, s * 0.65, s * 0.45);
      ctx.quadraticCurveTo(s * 0.75, s * 0.35, s * 0.80, s * 0.2);
      ctx.stroke();
      // Stinger
      ctx.beginPath(); ctx.moveTo(s * 0.80, s * 0.2); ctx.lineTo(s * 0.84, s * 0.15); ctx.lineTo(s * 0.78, s * 0.18); ctx.closePath(); ctx.fill();
      // Claws
      ctx.lineWidth = s * 0.03;
      ctx.beginPath(); ctx.moveTo(s * 0.18, s * 0.45); ctx.lineTo(s * 0.08, s * 0.3); ctx.lineTo(s * 0.12, s * 0.25); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.18, s * 0.45); ctx.lineTo(s * 0.10, s * 0.5); ctx.lineTo(s * 0.06, s * 0.45); ctx.stroke();
    },
    fig_cassiopeia: function (ctx, s) {
      ctx.fillStyle = '#fff';
      // Crown with 5 points
      ctx.beginPath();
      ctx.moveTo(s * 0.15, s * 0.68);
      ctx.lineTo(s * 0.20, s * 0.35);
      ctx.lineTo(s * 0.32, s * 0.55);
      ctx.lineTo(s * 0.42, s * 0.22);
      ctx.lineTo(s * 0.50, s * 0.50);
      ctx.lineTo(s * 0.58, s * 0.22);
      ctx.lineTo(s * 0.68, s * 0.55);
      ctx.lineTo(s * 0.80, s * 0.35);
      ctx.lineTo(s * 0.85, s * 0.68);
      ctx.closePath();
      ctx.fill();
      // Jewels on crown points
      ctx.beginPath(); ctx.arc(s * 0.42, s * 0.20, s * 0.025, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.50, s * 0.47, s * 0.025, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.58, s * 0.20, s * 0.025, 0, Math.PI * 2); ctx.fill();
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

    // Redistribute particle base positions to fill new dimensions
    for (var ri = 0; ri < particles.length; ri++) {
      particles[ri].baseX = Math.random() * w;
      particles[ri].baseY = Math.random() * h;
    }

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

    // Spawn meteors and sparks
    if (idleEffect === 'meteor') {
      for (var mi = meteors.length - 1; mi >= 0; mi--) {
        meteors[mi].x += meteors[mi].vx;
        meteors[mi].y += meteors[mi].vy;
        if (Math.random() < 0.5) {
          sparks.push({ x: meteors[mi].x + (Math.random() - 0.5) * 3, y: meteors[mi].y + (Math.random() - 0.5) * 3, born: now, lifetime: 350 + Math.random() * 350 });
        }
        if (now - meteors[mi].born > meteors[mi].lifetime) meteors.splice(mi, 1);
      }
      for (var si = sparks.length - 1; si >= 0; si--) {
        if (now - sparks[si].born > sparks[si].lifetime) sparks.splice(si, 1);
      }
      if (now - lastMeteorSpawn > 3000 + Math.random() * 3000 && meteors.length < 3) {
        var spd = 5 + Math.random() * 3;
        var sx, sy;
        if (Math.random() < 0.6) { sx = Math.random() * w; sy = -20; }
        else { sx = -20; sy = Math.random() * h * 0.6; }
        var lifetime = Math.random() < 0.4
          ? 1000 + Math.random() * 1500
          : 3000 + Math.random() * 2500;
        meteors.push({ x: sx, y: sy, vx: spd, vy: spd * 0.58, born: now, lifetime: lifetime });
        lastMeteorSpawn = now;
      }
    } else {
      meteors = [];
      sparks = [];
    }

    // Spawn rain drops
    if (idleEffect === 'rain' && now - lastRainDrop > 300 + Math.random() * 400) {
      rainDrops.push({ x: Math.random() * w, y: Math.random() * h, t: now });
      lastRainDrop = now;
      for (var rd = rainDrops.length - 1; rd >= 0; rd--) {
        if (now - rainDrops[rd].t > 1500) rainDrops.splice(rd, 1);
      }
    }

    var cy0 = Math.cos(rotYaw), sy = Math.sin(rotYaw);
    var cp = Math.cos(rotPitch), sp = Math.sin(rotPitch);
    var m00 = cy0, m02 = sy;
    var m10 = sp * sy, m11 = cp, m12 = -sp * cy0;
    var m20 = -cp * sy, m21 = sp, m22 = cp * cy0;

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];

      if (idleEffect && !p.isMorphing) {
        var elapsed = (now - idleEffectStart) % IDLE_CYCLE;
        var cyclePct = elapsed / IDLE_CYCLE;

        if (idleEffect === 'pulse') {
          var breathForce = Math.sin(cyclePct * Math.PI * 2) * 1.5;
          var pdx = p.x - cx, pdy = p.y - cy;
          var pdist = Math.sqrt(pdx * pdx + pdy * pdy) + 1;
          p.x += (pdx / pdist) * breathForce;
          p.y += (pdy / pdist) * breathForce;
          p.x += (p.baseX - p.x) * 0.01;
          p.y += (p.baseY - p.y) * 0.01;
          p.morphProgress = Math.min(0.5, p.morphProgress + 0.01);

        } else if (idleEffect === 'wave') {
          var s1x = w * 0.25, s1y = cy, s2x = w * 0.75, s2y = cy;
          var wt = (now - idleEffectStart) * 0.0015;
          var wd1 = Math.sqrt((p.x - s1x) * (p.x - s1x) + (p.y - s1y) * (p.y - s1y));
          var wd2 = Math.sqrt((p.x - s2x) * (p.x - s2x) + (p.y - s2y) * (p.y - s2y));
          var wave = (Math.sin(wd1 / 150 - wt) + Math.sin(wd2 / 150 - wt)) * 1.2;
          p.y += wave;
          p.x += (p.baseX - p.x) * 0.008;
          p.y += (p.baseY - p.y) * 0.004;
          p.morphProgress = Math.min(0.4, p.morphProgress + 0.01);

        } else if (idleEffect === 'flock') {
          var sepX = 0, sepY = 0, cohX = 0, cohY = 0, neighbors = 0;
          for (var fi = 0; fi < particles.length; fi++) {
            if (fi === i) continue;
            var fdx = p.x - particles[fi].x;
            var fdy = p.y - particles[fi].y;
            var fd = Math.sqrt(fdx * fdx + fdy * fdy) + 0.01;
            if (fd < 60) { sepX += (fdx / fd) * (60 - fd); sepY += (fdy / fd) * (60 - fd); }
            if (fd < 150) { cohX += particles[fi].x; cohY += particles[fi].y; neighbors++; }
          }
          if (neighbors > 0) { cohX = cohX / neighbors - p.x; cohY = cohY / neighbors - p.y; }
          p.vx = (p.vx + sepX * 0.004 + cohX * 0.001) * 0.92;
          p.vy = (p.vy + sepY * 0.004 + cohY * 0.001) * 0.92;
          var spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
          if (spd > 3) { p.vx *= 3 / spd; p.vy *= 3 / spd; }
          p.x += p.vx; p.y += p.vy;
          if (p.x < 50) p.vx += 0.5; if (p.x > w - 50) p.vx -= 0.5;
          if (p.y < 50) p.vy += 0.5; if (p.y > h - 50) p.vy -= 0.5;
          p.morphProgress = Math.min(0.6, p.morphProgress + 0.01);

        } else if (idleEffect === 'rain') {
          for (var rdi = 0; rdi < rainDrops.length; rdi++) {
            var drop = rainDrops[rdi];
            var age = (now - drop.t) / 1000;
            var rdx = p.x - drop.x, rdy = p.y - drop.y;
            var rdist = Math.sqrt(rdx * rdx + rdy * rdy) + 0.01;
            var maxR = REPEL_RADIUS * (1 + age * 2);
            if (rdist < maxR) {
              var force = (1 - rdist / maxR) * REPEL_FORCE * (1 - age / 1.5);
              p.x += (rdx / rdist) * force;
              p.y += (rdy / rdist) * force;
            }
          }
          p.x += (p.baseX - p.x) * 0.015;
          p.y += (p.baseY - p.y) * 0.015;
          p.morphProgress = Math.min(0.4, p.morphProgress + 0.01);

        } else if (idleEffect === 'milky') {
          if (i < milkyWayTargets.length) {
            var mwt = milkyWayTargets[i];
            if (mwt.bg) {
              // Background star: stay in place, slow dim twinkle
              p.x += (mwt.x - p.x) * 0.003;
              p.y += (mwt.y - p.y) * 0.003;
              p.z = 0;
              var bgTwinkle = 0.04 + 0.08 * ((Math.sin(now * 0.0004 + p.phase * 5) + 1) / 2);
              p.morphProgress += (bgTwinkle - p.morphProgress) * 0.02;
            } else {
              // Band star: drift + rotation + brightness by core distance
              var rotAngle = (now - idleEffectStart) * 0.00001;
              var mwdx = mwt.x - cx, mwdy = mwt.y - cy;
              var mwrx = cx + mwdx * Math.cos(rotAngle) - mwdy * Math.sin(rotAngle);
              var mwry = cy + mwdx * Math.sin(rotAngle) + mwdy * Math.cos(rotAngle);
              var driftAmt = Math.sin((now - idleEffectStart) * 0.00008) * w * 0.04;
              mwrx += Math.cos(0.32) * driftAmt;
              mwry += Math.sin(0.32) * driftAmt;
              p.x += (mwrx - p.x) * 0.005;
              p.y += (mwry - p.y) * 0.005;
              p.z = Math.sin(now * 0.0004 + p.phase) * 80;
              var twinkle = 0.5 + 0.5 * Math.sin(now * 0.0015 * (0.4 + mwt.norm * 0.3) + p.phase * 11);
              var coreFactor = Math.pow(1 - mwt.norm, 2.5);
              var targetMorph = coreFactor * 0.95 + twinkle * 0.05;
              p.morphProgress += (targetMorph - p.morphProgress) * 0.04;
            }
          }
          p.mouseDist = 9999;

        } else if (idleEffect === 'meteor') {
          // Stars settle quickly then have a tiny atmospheric shimmer
          var meteorAge = Math.min(1, (now - idleEffectStart) / 1500);
          var settleFactor = 0.08 * (1 - meteorAge) + 0.001;
          p.x += (p.baseX - p.x) * settleFactor + Math.sin(now * 0.0003 + p.phase) * 0.08;
          p.y += (p.baseY - p.y) * settleFactor + Math.cos(now * 0.0002 + p.phase * 1.3) * 0.08;
          p.z = 0;
          // Only ~12% of particles are visible stars, rest stay dark
          var twinkle;
          if (p.phase > Math.PI * 0.38) {
            twinkle = -0.15;
          } else {
            var twinkleRate = 0.0008 + (p.phase / (Math.PI * 2)) * 0.001;
            twinkle = 0.4 + 0.4 * Math.sin(now * twinkleRate + p.phase * 7);
          }
          var illum = 0;
          for (var mk = 0; mk < meteors.length; mk++) {
            var met = meteors[mk];
            var mdx = met.x - p.x, mdy = met.y - p.y;
            var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
            if (mdist < 80) illum += (1 - mdist / 80) * 1.0;
          }
          p.morphProgress = Math.max(0, Math.min(1, twinkle + illum));
          p.mouseDist = 9999;

        } else if (idleEffect === 'gravity') {
          var gt = (now - idleEffectStart) * 0.0004;
          var wellX = cx + Math.sin(gt * 1.3) * w * 0.35;
          var wellY = cy + Math.sin(gt * 0.9) * h * 0.3;
          var gdx = wellX - p.x, gdy = wellY - p.y;
          var gdist = Math.sqrt(gdx * gdx + gdy * gdy) + 1;
          var wellRadius = 250;
          if (gdist < wellRadius) {
            var pull = (1 - gdist / wellRadius) * 2.5;
            p.x += (gdx / gdist) * pull;
            p.y += (gdy / gdist) * pull;
          } else {
            p.x += (p.baseX - p.x) * 0.01;
            p.y += (p.baseY - p.y) * 0.01;
          }
          p.morphProgress = Math.min(0.5, p.morphProgress + 0.01);

        } else if (idleEffect === 'tornado') {
          var tdx = p.x - cx, tdy = p.y - cy;
          var tdist = Math.sqrt(tdx * tdx + tdy * tdy) + 1;
          p.x += (-tdy / tdist) * 2.5; p.y += (tdx / tdist) * 2.5;
          if (cyclePct < 0.5) { p.x += (cx - p.x) * 0.01; p.y += (cy - p.y) * 0.01; }
          else { p.x += (tdx / tdist) * 3.5; p.y += (tdy / tdist) * 3.5; }
          p.z = Math.sin(now * 0.001 + p.phase) * 200;
          p.morphProgress = Math.min(1, p.morphProgress + 0.02);
        }

        p.mouseDist = 9999;
      } else if (p.isMorphing) {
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
  var cachedIsLight = false;
  function updateBaseLightness() {
    cachedBaseLit = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--particle-lightness')) || 70;
    cachedIsLight = document.documentElement.getAttribute('data-theme') === 'light';
  }
  updateBaseLightness();
  var litObserver = new MutationObserver(updateBaseLightness);
  litObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  function render() {
    ctx.clearRect(0, 0, w, h);

    // Draw meteors and sparks
    if (idleEffect === 'meteor') {
      var rNow = performance.now();

      // Sparks (fading debris trail)
      for (var sr = 0; sr < sparks.length; sr++) {
        var spark = sparks[sr];
        var sage = (rNow - spark.born) / spark.lifetime;
        if (sage >= 1) continue;
        var salpha = (1 - sage) * 0.6;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, 0.8, 0, 6.2832);
        ctx.fillStyle = 'rgba(255,230,160,' + salpha.toFixed(3) + ')';
        ctx.fill();
      }

      // Meteors
      for (var mr = 0; mr < meteors.length; mr++) {
        var met = meteors[mr];
        var mage = (rNow - met.born) / met.lifetime;
        if (mage >= 1) continue;
        var malpha = (mage < 0.08 ? mage / 0.08 : mage > 0.85 ? (1 - mage) / 0.15 : 1) * 0.98;
        var mspd = Math.sqrt(met.vx * met.vx + met.vy * met.vy);
        var ux = met.vx / mspd, uy = met.vy / mspd;

        // Outer glow trail
        var trailLen = 160;
        var tx = met.x - ux * trailLen, ty = met.y - uy * trailLen;
        var grad = ctx.createLinearGradient(tx, ty, met.x, met.y);
        grad.addColorStop(0, 'rgba(240,165,0,0)');
        grad.addColorStop(0.5, 'rgba(240,165,0,' + (malpha * 0.15).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(255,220,120,' + (malpha * 0.5).toFixed(3) + ')');
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(met.x, met.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 4;
        ctx.stroke();

        // Core trail
        var coreLen = 80;
        var cx2 = met.x - ux * coreLen, cy2 = met.y - uy * coreLen;
        var coreGrad = ctx.createLinearGradient(cx2, cy2, met.x, met.y);
        coreGrad.addColorStop(0, 'rgba(255,240,180,0)');
        coreGrad.addColorStop(1, 'rgba(255,255,230,' + malpha.toFixed(3) + ')');
        ctx.beginPath();
        ctx.moveTo(cx2, cy2);
        ctx.lineTo(met.x, met.y);
        ctx.strokeStyle = coreGrad;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Bright head
        ctx.beginPath();
        ctx.arc(met.x, met.y, 2.5, 0, 6.2832);
        ctx.fillStyle = 'rgba(255,252,240,' + malpha.toFixed(3) + ')';
        ctx.fill();

        // Head glow
        var headGlow = ctx.createRadialGradient(met.x, met.y, 0, met.x, met.y, 3);
        headGlow.addColorStop(0, 'rgba(255,240,180,' + (malpha * 0.6).toFixed(3) + ')');
        headGlow.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.beginPath();
        ctx.arc(met.x, met.y, 3, 0, 6.2832);
        ctx.fillStyle = headGlow;
        ctx.fill();
      }
    }

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var persp = p._perspective;
      var mouseGlow = p.mouseDist < REPEL_RADIUS ? (1 - p.mouseDist / REPEL_RADIUS) * 0.6 : 0;
      var alpha = p.alpha * (0.15 + p.morphProgress * 0.75 + mouseGlow) * Math.min(persp, 1.2);
      if (alpha < 0.03) continue;
      var sz = p.size * persp * (1 - p.morphProgress * 0.15);
      if (idleEffect === 'milky' && i < milkyWayTargets.length && !milkyWayTargets[i].bg) {
        var sizeBoost = 0.9 + (1 - milkyWayTargets[i].norm) * 0.3;
        sz *= sizeBoost;
      }
      if (sz < 0.4) continue;

      var lit = (cachedBaseLit + p.lightnessOffset) * (1 - p.morphProgress * 0.3) + mouseGlow * 15;
      if (idleEffect === 'milky' && i < milkyWayTargets.length) {
        var mwEntry = milkyWayTargets[i];
        if (mwEntry.bg) {
          // Background star: plain white
          ctx.fillStyle = 'hsla(0,0%,' + Math.min(lit, 100) + '%,' + alpha.toFixed(3) + ')';
        } else {
          var mwnorm = mwEntry.norm;
          var mwhue, mwsat;
          if (mwnorm < 0.25) {
            mwhue = 40;
            mwsat = Math.round(75 - (mwnorm / 0.25) * 30);
          } else if (mwnorm < 0.55) {
            mwhue = 355;
            mwsat = Math.round(20 + ((mwnorm - 0.25) / 0.30) * 55);
          } else {
            mwhue = 225;
            mwsat = Math.round(20 + ((mwnorm - 0.55) / 0.45) * 55);
          }
          ctx.fillStyle = 'hsla(' + mwhue + ',' + mwsat + '%,' + Math.min(lit, 100) + '%,' + alpha.toFixed(3) + ')';
        }
      } else {
        ctx.fillStyle = 'hsla(0,0%,' + Math.min(lit, 100) + '%,' + alpha.toFixed(3) + ')';
      }
      ctx.beginPath();
      ctx.arc(p.projX, p.projY, sz, 0, 6.2832);
      ctx.fill();
    }

    // Draw constellation overlay
    if (constellationStars.length > 0) {
      var cNow = performance.now();

      // Connection lines
      for (var ci = 0; ci < constellationConnections.length; ci++) {
        var cc = constellationConnections[ci];
        var csa = constellationStars[cc.a], csb = constellationStars[cc.b];
        ctx.beginPath();
        ctx.moveTo(csa.x, csa.y);
        ctx.lineTo(csb.x, csb.y);
        ctx.strokeStyle = cachedIsLight ? 'rgba(179,120,0,0.8)' : 'rgba(240,165,0,0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Stars — large pulsing glows (only visible ones)
      for (var csi = 0; csi < constellationStars.length; csi++) {
        var cstar = constellationStars[csi];
        if (!cstar.visible) continue;
        var isSelected = csi === constellationSelected;
        var pulse = 0.6 + 0.4 * Math.sin(cNow * 0.003 + csi * 1.7);
        var glowR = isSelected ? 25 : 16;
        var accentColor = cachedIsLight ? '179,120,0' : '240,165,0';

        // Outer glow
        var cGlow = ctx.createRadialGradient(cstar.x, cstar.y, 0, cstar.x, cstar.y, glowR);
        cGlow.addColorStop(0, 'rgba(' + accentColor + ',' + (pulse * 0.8).toFixed(2) + ')');
        cGlow.addColorStop(0.5, 'rgba(' + accentColor + ',' + (pulse * 0.3).toFixed(2) + ')');
        cGlow.addColorStop(1, 'rgba(' + accentColor + ',0)');
        ctx.beginPath();
        ctx.arc(cstar.x, cstar.y, glowR, 0, 6.2832);
        ctx.fillStyle = cGlow;
        ctx.fill();

        // Bright core
        ctx.beginPath();
        ctx.arc(cstar.x, cstar.y, isSelected ? 6 : 4, 0, 6.2832);
        ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(255,240,180,' + Math.max(pulse, 0.8).toFixed(2) + ')';
        ctx.fill();
      }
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

  function initMilkyWay() {
    milkyWayTargets = [];
    var cx = w / 2, cy = h / 2;
    var bandAngle = Math.PI * 0.35;
    var sigmaT = Math.sqrt(w * w + h * h) * 0.38;
    var bgCount = Math.floor(particles.length * 0.28);

    for (var i = 0; i < particles.length; i++) {
      if (i < bgCount) {
        milkyWayTargets.push({ x: Math.random() * w, y: Math.random() * h, norm: 1.0, bg: true });
      } else {
        // Gaussian along band axis — dense center, sparse ends
        var u1 = Math.max(Math.random(), 0.001);
        var u2 = Math.max(Math.random(), 0.001);
        var gaussT = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        var t = gaussT * sigmaT;
        var tNorm = Math.min(1, Math.abs(t) / (sigmaT * 2));
        // Core wide, tapers toward ends
        var sigmaPerp = h * (0.015 + 0.09 * Math.exp(-tNorm * tNorm * 3));
        var u3 = Math.max(Math.random(), 0.001);
        var gaussP = Math.sqrt(-2 * Math.log(u3)) * Math.cos(2 * Math.PI * Math.random());
        // Gentle arc — bows slightly upward like a real milky way sweep
        var arc = h * 0.1 * Math.sin(t / sigmaT * 0.9);
        var perp = gaussP * sigmaPerp + arc;
        milkyWayTargets.push({
          x: cx + Math.cos(bandAngle) * t - Math.sin(bandAngle) * perp,
          y: cy + Math.sin(bandAngle) * t + Math.cos(bandAngle) * perp,
          norm: Math.min(1, Math.abs(gaussP) / 2.0),
          bg: false
        });
      }
    }
  }

  window.setIdleEffect = function (name) {
    idleEffect = name;
    idleEffectStart = performance.now();
    currentMorph = null;
    if (name === 'milky') initMilkyWay();
    for (var i = 0; i < particles.length; i++) {
      particles[i].isMorphing = false;
      particles[i].baseX = Math.random() * w;
      particles[i].baseY = Math.random() * h;
    }
  };

  window.clearIdleEffect = function () {
    idleEffect = null;
    for (var i = 0; i < particles.length; i++) {
      particles[i].isMorphing = false;
      particles[i].baseX = Math.random() * w;
      particles[i].baseY = Math.random() * h;
    }
  };

  // Keep backward compat
  window.triggerTornado = function () { window.setIdleEffect('tornado'); };
  window.releaseTornado = window.clearIdleEffect;

  window.setConstellationStars = function (stars, visible) {
    constellationStars = stars.map(function (s, i) {
      return { x: s.x, y: s.y, visible: visible ? visible[i] : true };
    });
    constellationConnections = [];
    constellationSelected = -1;
  };

  window.updateConstellation = function (connections, selected) {
    constellationConnections = connections;
    constellationSelected = selected;
  };

  window.clearConstellation = function () {
    constellationStars = [];
    constellationConnections = [];
    constellationSelected = -1;
  };

  window.triggerCountdownExplosion = function () {
    var heroEl = document.getElementById('hero');
    if (heroEl) {
      heroEl.querySelector('.hero-content').style.opacity = '0';
      heroEl.querySelector('.hero-nav').style.opacity = '0';
      heroEl.querySelector('.scroll-cue').style.opacity = '0';
    }
    window.triggerMorph('n3');
    setTimeout(function () { window.triggerMorph('n2'); }, 1000);
    setTimeout(function () { window.triggerMorph('n1'); }, 2000);
    setTimeout(function () { window.triggerExplosion(); }, 3000);
    setTimeout(function () {
      if (heroEl) {
        heroEl.querySelector('.hero-content').style.opacity = '';
        heroEl.querySelector('.hero-nav').style.opacity = '';
        heroEl.querySelector('.scroll-cue').style.opacity = '';
      }
    }, 4500);
  };

  window.triggerExplosion = function () {
    currentMorph = null;
    var cx = w / 2, cy = h / 2;
    for (var i = 0; i < particles.length; i++) {
      var angle = Math.random() * Math.PI * 2;
      var radius = 600 + Math.random() * 600;
      particles[i].targetX = cx + Math.cos(angle) * radius;
      particles[i].targetY = cy + Math.sin(angle) * radius;
      particles[i].targetZ = (Math.random() - 0.5) * 400;
      particles[i].isMorphing = true;
    }
    setTimeout(function () { window.releaseMorph(); }, 1200);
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
