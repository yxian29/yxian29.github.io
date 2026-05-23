(function () {
  'use strict';

  var heroNavBtns = document.querySelectorAll('.hero-nav-btn');
  var hero = document.getElementById('hero');
  var canvasEl = document.getElementById('particle-canvas');
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var galleryGrid = document.getElementById('gallery-grid');

  // Hero nav: hover morphs particles, click scrolls to section
  heroNavBtns.forEach(function (btn) {
    var icon = btn.getAttribute('data-icon');
    var section = btn.getAttribute('data-section');

    btn.addEventListener('mouseenter', function () {
      window.triggerMorph(icon);
    });

    btn.addEventListener('mouseleave', function () {
      window.releaseMorph();
    });

    btn.addEventListener('click', function () {
      var target = document.getElementById(section);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Fade canvas as user scrolls past hero
  window.addEventListener('scroll', function () {
    var scrollY = window.scrollY;
    var heroH = hero.offsetHeight;
    var ratio = Math.max(0, 1 - scrollY / (heroH * 0.6));
    canvasEl.style.opacity = ratio;
  }, { passive: true });

  // Gallery: generate placeholder images
  var placeholders = [
    { w: 400, h: 300, hue: 210 },
    { w: 400, h: 500, hue: 340 },
    { w: 400, h: 350, hue: 160 },
    { w: 400, h: 450, hue: 30 },
    { w: 400, h: 280, hue: 270 },
    { w: 400, h: 400, hue: 190 },
    { w: 400, h: 320, hue: 50 },
    { w: 400, h: 480, hue: 120 },
    { w: 400, h: 360, hue: 300 },
  ];

  function generatePlaceholder(width, height, hue) {
    var c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    var cx = c.getContext('2d');
    var grad = cx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, 'hsl(' + hue + ', 30%, 20%)');
    grad.addColorStop(1, 'hsl(' + ((hue + 40) % 360) + ', 25%, 15%)');
    cx.fillStyle = grad;
    cx.fillRect(0, 0, width, height);
    for (var i = 0; i < 5; i++) {
      cx.beginPath();
      cx.arc(Math.random() * width, Math.random() * height, 20 + Math.random() * 60, 0, Math.PI * 2);
      cx.fillStyle = 'hsla(' + ((hue + i * 30) % 360) + ', 20%, 30%, 0.3)';
      cx.fill();
    }
    return c.toDataURL('image/jpeg', 0.8);
  }

  placeholders.forEach(function (p) {
    var div = document.createElement('div');
    div.className = 'gallery-item';
    var img = document.createElement('img');
    img.src = generatePlaceholder(p.w, p.h, p.hue);
    img.alt = 'Gallery photo';
    img.loading = 'lazy';
    div.appendChild(img);
    galleryGrid.appendChild(div);
  });

  // Lightbox
  galleryGrid.addEventListener('click', function (e) {
    var item = e.target.closest('.gallery-item');
    if (!item) return;
    var img = item.querySelector('img');
    if (!img) return;
    lightboxImg.src = img.src;
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  });

  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox || e.target.closest('.lightbox-close')) {
      lightbox.hidden = true;
      document.body.style.overflow = '';
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lightbox.hidden) {
      lightbox.hidden = true;
      document.body.style.overflow = '';
    }
  });
})();
