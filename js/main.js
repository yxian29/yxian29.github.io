(function () {
  'use strict';

  var heroNavBtns = document.querySelectorAll('.hero-nav-btn');
  var hero = document.getElementById('hero');
  var canvasEl = document.getElementById('particle-canvas');
  var topBar = document.getElementById('top-bar');
  var themeToggle = document.getElementById('theme-toggle');
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var galleryGrid = document.getElementById('gallery-grid');

  // Load config from data.json and populate the page
  fetch('data.json')
    .then(function (res) { return res.json(); })
    .then(function (cfg) {
      // Meta / head
      document.getElementById('page-title').textContent = cfg.name + ' — Portfolio';
      document.getElementById('meta-description').setAttribute('content', cfg.name + ' — ' + cfg.tagline);
      document.getElementById('og-title').setAttribute('content', cfg.name + ' — Portfolio');
      document.getElementById('og-description').setAttribute('content', cfg.tagline);

      // Top bar
      document.getElementById('top-bar-initials').textContent = cfg.initials;

      // Hero
      document.getElementById('hero-name').textContent = cfg.name;
      document.getElementById('hero-tagline').textContent = cfg.tagline;
      if (cfg.prompt) {
        document.getElementById('hero-prompt').textContent = cfg.prompt;
      }

      // About
      var photo = document.getElementById('profile-photo');
      photo.src = 'https://github.com/' + cfg.github + '.png';
      photo.alt = cfg.name;

      document.getElementById('bio').textContent = cfg.bio;

      var socialLinks = document.getElementById('social-links');
      socialLinks.innerHTML = '';
      if (cfg.github) {
        socialLinks.innerHTML += '<a href="https://github.com/' + cfg.github + '" target="_blank" rel="noopener">GitHub</a>';
      }
      if (cfg.linkedin) {
        socialLinks.innerHTML += '<a href="' + cfg.linkedin + '" target="_blank" rel="noopener">LinkedIn</a>';
      }
      if (cfg.email) {
        socialLinks.innerHTML += '<a href="mailto:' + cfg.email + '">Email</a>';
      }

      // Footer
      var footerLinks = document.getElementById('footer-links');
      footerLinks.innerHTML = socialLinks.innerHTML;
      var year = new Date().getFullYear();
      document.getElementById('footer-copy').textContent = '© ' + year + ' ' + cfg.copyright + '. All rights reserved.';

      // Store config for use by other loaders
      window._cfg = cfg;
      document.dispatchEvent(new CustomEvent('cfg-loaded', { detail: cfg }));
      loadProjects(cfg.github);
      loadProfilePhoto(cfg.flickrUserId);
      loadGallery(cfg.flickrUserId);
    });


  // Theme: detect system preference, respect saved choice
  function getSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')
      .setAttribute('content', theme === 'light' ? '#f6f5f0' : '#0d1117');
  }

  var savedTheme = localStorage.getItem('theme');
  applyTheme(savedTheme || 'dark');

  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function () {
    if (!localStorage.getItem('theme')) {
      applyTheme(getSystemTheme());
    }
  });

  themeToggle.addEventListener('click', function () {
    var current = document.documentElement.getAttribute('data-theme') || 'dark';
    var next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('theme', next);
  });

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

  // Scroll: fade canvas + show top bar background
  window.addEventListener('scroll', function () {
    var scrollY = window.scrollY;
    var heroH = hero.offsetHeight;
    var ratio = Math.max(0, 1 - scrollY / (heroH * 0.6));
    canvasEl.style.opacity = ratio;
    topBar.classList.toggle('scrolled', scrollY > 50);
  }, { passive: true });

  var projectsGrid = document.getElementById('projects-grid');

  function loadProjects(githubUser) {
    fetch('https://api.github.com/users/' + githubUser + '/repos?sort=updated&per_page=100', {
      headers: { 'Accept': 'application/vnd.github.mercy-preview+json' }
    })
      .then(function (res) { return res.json(); })
      .then(function (repos) {
        var featured = repos.filter(function (r) {
          return Array.isArray(r.topics) && r.topics.includes('featured');
        });
        if (featured.length === 0) {
          featured = repos
            .filter(function (r) { return !r.fork; })
            .sort(function (a, b) { return b.stargazers_count - a.stargazers_count; })
            .slice(0, 4);
        }
        projectsGrid.innerHTML = '';
        featured.forEach(function (repo) {
          var langs = repo.language ? '<span>' + repo.language + '</span>' : '';
          var stars = repo.stargazers_count > 0 ? '<span>★ ' + repo.stargazers_count + '</span>' : '';
          var card = document.createElement('a');
          card.className = 'project-card';
          card.href = repo.html_url;
          card.target = '_blank';
          card.rel = 'noopener';
          card.innerHTML = '<h3>' + repo.name + '</h3>' +
            '<p>' + (repo.description || 'No description provided.') + '</p>' +
            '<div class="project-tags">' + langs + stars + '</div>';
          projectsGrid.appendChild(card);
        });
        if (featured.length === 0) {
          projectsGrid.innerHTML = '<p class="projects-loading">No projects found.</p>';
        }
      })
      .catch(function () {
        projectsGrid.innerHTML = '<p class="projects-loading">Could not load projects. ' +
          '<a href="https://github.com/' + githubUser + '" target="_blank" rel="noopener">View on GitHub →</a></p>';
      });
  }

  function setProfilePhoto(item) {
    var img = document.getElementById('about-photo');
    if (!img || !item) return;
    var base = item.media.m.replace('_m.jpg', '');
    img.src = base + '_b.jpg';
    img.alt = item.title || 'Profile photo';
    img.onerror = function () { this.src = base + '_z.jpg'; };
  }

  function loadProfilePhoto(flickrUserId) {
    window.flickrProfileCallback = function (data) {
      var item = data.items && data.items[0];
      if (item) {
        setProfilePhoto(item);
      } else {
        // fallback: use first photo from gallery feed
        window.flickrProfileFallbackCallback = function (d) {
          setProfilePhoto(d.items && d.items[0]);
        };
        var fb = document.createElement('script');
        fb.src = 'https://www.flickr.com/services/feeds/photos_public.gne?id='
          + flickrUserId + '&format=json&jsoncallback=flickrProfileFallbackCallback';
        document.head.appendChild(fb);
      }
    };
    var script = document.createElement('script');
    script.src = 'https://www.flickr.com/services/feeds/photos_public.gne?id='
      + flickrUserId + '&tags=profile&format=json&jsoncallback=flickrProfileCallback';
    document.head.appendChild(script);
  }

  function loadGallery(flickrUserId) {
    window.flickrCallback = function (data) {
      galleryGrid.innerHTML = '';
      (data.items || []).forEach(function (item) {
        var base = item.media.m.replace('_m.jpg', '');
        var div = document.createElement('div');
        div.className = 'gallery-item';
        div.setAttribute('data-full', base + '_b.jpg');
        var img = document.createElement('img');
        img.alt = item.title || 'Photo';
        img.loading = 'lazy';
        img.src = base + '_z.jpg';
        img.onerror = function () { this.src = base + '_m.jpg'; };
        div.appendChild(img);
        galleryGrid.appendChild(div);
      });
      if (!data.items || data.items.length === 0) {
        galleryGrid.innerHTML = '<p style="color:var(--text-muted);font-size:.85rem">No photos found.</p>';
      }
    };
    var script = document.createElement('script');
    script.src = 'https://www.flickr.com/services/feeds/photos_public.gne?id='
      + flickrUserId + '&format=json&jsoncallback=flickrCallback';
    script.onerror = function () {
      galleryGrid.innerHTML = '<p style="color:var(--text-muted);font-size:.85rem">Could not load gallery. ' +
        '<a href="https://www.flickr.com/photos/' + flickrUserId + '" target="_blank" rel="noopener">View on Flickr →</a></p>';
    };
    document.head.appendChild(script);
  }

  // Idle tornado — triggers after 30s idle in hero view
  var idleTimer;
  var tornadoActive = false;
  var IDLE_DELAY = 10000;

  var IDLE_EFFECTS = ['flock', 'tornado', 'gravity', 'meteor', 'milky'];

  function getIdleEffects() {
    var cfg = window._cfg;
    var isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    if (isDark) {
      return (cfg && Array.isArray(cfg.darkIdleEffects) && cfg.darkIdleEffects.length > 0)
        ? cfg.darkIdleEffects : ['milky', 'meteor'];
    } else {
      return (cfg && Array.isArray(cfg.lightIdleEffects) && cfg.lightIdleEffects.length > 0)
        ? cfg.lightIdleEffects : ['flock', 'tornado'];
    }
  }

  function getIdleDelay() {
    var cfg = window._cfg;
    if (cfg && typeof cfg.idleDelay === 'number' && cfg.idleDelay > 0) {
      return cfg.idleDelay * 1000;
    }
    return IDLE_DELAY;
  }

  var proverbEl = document.getElementById('idle-proverb');

  function showProverb(effectName) {
    var cfg = window._cfg;
    var proverbs = cfg && cfg.idleProverbs && cfg.idleProverbs[effectName];
    if (!proverbs || !proverbEl) return;
    proverbEl.querySelector('.proverb-zh').textContent = proverbs.zh;
    proverbEl.querySelector('.proverb-en').textContent = proverbs.en;
    proverbEl.hidden = false;
    requestAnimationFrame(function () { proverbEl.classList.add('show'); });
  }

  function hideProverb() {
    if (!proverbEl) return;
    proverbEl.classList.remove('show');
    setTimeout(function () { proverbEl.hidden = true; }, 1200);
  }

  function resetIdle() {
    if (tornadoActive) {
      tornadoActive = false;
      window.clearIdleEffect();
      hideProverb();
    }
    clearTimeout(idleTimer);
    if (typeof cGame !== 'undefined' && cGame.active) return;
    if (window.scrollY < window.innerHeight * 0.3) {
      idleTimer = setTimeout(function () {
        var effects = getIdleEffects();
        tornadoActive = true;
        var effect = effects[Math.floor(Math.random() * effects.length)];
        window.setIdleEffect(effect);
        showProverb(effect);
      }, getIdleDelay());
    }
  }

  window.addEventListener('scroll', function () {
    resetIdle();
  }, { passive: true });

  ['mousemove', 'mousedown', 'keydown', 'touchstart'].forEach(function (evt) {
    window.addEventListener(evt, resetIdle, { passive: true });
  });

  resetIdle();

  // Constellation Draw mini-game
  var cGame = { active: false, stars: [], drawn: [], target: [], step: 0, selected: -1, name: '' };

  var FALLBACK_CONSTELLATIONS = [
    { name: "Orion's Belt", stars: [[0.32,0.50],[0.50,0.47],[0.68,0.50]], connections: [[0,1],[1,2]] },
    { name: "Southern Cross", stars: [[0.50,0.28],[0.50,0.68],[0.32,0.48],[0.68,0.48]], connections: [[0,1],[2,3]] }
  ];

  function getVisibleStars() {
    var visible = [];
    for (var i = 0; i < cGame.stars.length; i++) visible.push(false);
    for (var s = 0; s <= cGame.step && s < cGame.target.length; s++) {
      visible[cGame.target[s][0]] = true;
      visible[cGame.target[s][1]] = true;
    }
    return visible;
  }

  function refreshConstellation() {
    var visible = getVisibleStars();
    window.setConstellationStars(cGame.stars, visible);
    window.updateConstellation(cGame.drawn, cGame.selected);
  }

  function startConstellationGame() {
    var cfgConst = (window._cfg && window._cfg.constellations) || FALLBACK_CONSTELLATIONS;
    var pick = cfgConst[Math.floor(Math.random() * cfgConst.length)];

    cGame.name = pick.name;
    cGame.figure = pick.figure || null;
    cGame.target = pick.connections;
    cGame.drawn = [];
    cGame.step = 0;
    cGame.selected = -1;
    cGame.active = true;

    // Center stars on screen with padding
    var vw = window.innerWidth, vh = window.innerHeight;
    cGame.stars = pick.stars.map(function (s) {
      return { x: vw * 0.15 + s[0] * vw * 0.7, y: vh * 0.1 + s[1] * vh * 0.8 };
    });

    // Disable idle effects during game
    if (tornadoActive) { tornadoActive = false; window.clearIdleEffect(); }
    clearTimeout(idleTimer);

    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(function () {
      refreshConstellation();
      canvasEl.style.pointerEvents = 'auto';
      canvasEl.style.cursor = 'crosshair';
      canvasEl.style.zIndex = '10';
      hero.style.pointerEvents = 'none';
      hero.querySelector('.hero-content').style.opacity = '0';
      hero.querySelector('.hero-nav').style.opacity = '0';
      hero.querySelector('.scroll-cue').style.opacity = '0';
      document.getElementById('game-hint').hidden = false;
    }, 400);
  }

  function stopConstellationGame() {
    cGame.active = false;
    cGame.stars = [];
    cGame.drawn = [];
    cGame.step = 0;
    cGame.selected = -1;
    window.clearConstellation();
    canvasEl.style.pointerEvents = 'none';
    canvasEl.style.cursor = '';
    canvasEl.style.zIndex = '0';
    hero.style.pointerEvents = '';
    hero.querySelector('.hero-content').style.opacity = '';
    hero.querySelector('.hero-nav').style.opacity = '';
    hero.querySelector('.scroll-cue').style.opacity = '';
    document.getElementById('game-hint').hidden = true;
    resetIdle();
  }

  function constellationClick(e) {
    if (!cGame.active) return;
    var rect = canvasEl.getBoundingClientRect();
    var mx = e.clientX - rect.left, my = e.clientY - rect.top;
    var visible = getVisibleStars();

    // Find nearest VISIBLE star within 35px
    var nearest = -1, nearDist = 35;
    for (var si = 0; si < cGame.stars.length; si++) {
      if (!visible[si]) continue;
      var dx = cGame.stars[si].x - mx, dy = cGame.stars[si].y - my;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < nearDist) { nearDist = d; nearest = si; }
    }

    if (nearest === -1) { cGame.selected = -1; refreshConstellation(); return; }

    if (cGame.selected === -1) {
      cGame.selected = nearest;
    } else if (cGame.selected !== nearest) {
      var a = Math.min(cGame.selected, nearest), b = Math.max(cGame.selected, nearest);
      // Check if this is the current target connection
      var target = cGame.target[cGame.step];
      var ta = Math.min(target[0], target[1]), tb = Math.max(target[0], target[1]);
      if (a === ta && b === tb) {
        cGame.drawn.push({ a: a, b: b });
        cGame.selected = -1;
        cGame.step++;

        // Check completion
        if (cGame.step >= cGame.target.length) {
          refreshConstellation();
          // Morph particles to the constellation figure
          if (cGame.figure) {
            setTimeout(function () { window.triggerMorph(cGame.figure); }, 600);
          }
          setTimeout(function () {
            window.showToast('✦ ' + cGame.name + ' — well done!');
          }, 1500);
          setTimeout(function () {
            window.releaseMorph();
            stopConstellationGame();
          }, 5000);
          return;
        }
      } else {
        cGame.selected = -1;
      }
    } else {
      cGame.selected = -1;
    }

    refreshConstellation();
  }

  canvasEl.addEventListener('click', constellationClick);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cGame.active) stopConstellationGame();
  });


  // Easter eggs
  (function () {
    var toast = document.getElementById('fun-toast');
    var funFact = (window._cfg && window._cfg.funFact) || '';
    var toastTimer;

    window.showToast = function (msg) {
      if (!toast) return;
      toast.hidden = false;
      toast.innerHTML = '<span class="fun-toast-label">// secret</span>' + msg;
      requestAnimationFrame(function () { toast.classList.add('show'); });
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toast.classList.remove('show');
        setTimeout(function () { toast.hidden = true; }, 300);
      }, 5000);
    };
    var showToast = window.showToast;

    // Konami code → particle explosion
    var KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    var konamiIdx = 0;
    document.addEventListener('keydown', function (e) {
      if (e.key === KONAMI[konamiIdx]) {
        konamiIdx++;
        if (konamiIdx === KONAMI.length) {
          konamiIdx = 0;
          window.triggerCountdownExplosion();
        }
      } else {
        konamiIdx = 0;
      }
    });

    // Triple-click name → fun fact toast
    var clickCount = 0;
    var clickTimer;
    var heroName = document.getElementById('hero-name');
    if (heroName) {
      heroName.addEventListener('mousedown', function (e) { e.preventDefault(); });
      heroName.addEventListener('click', function () {
        clickCount++;
        clearTimeout(clickTimer);
        clickTimer = setTimeout(function () { clickCount = 0; }, 500);
        if (clickCount >= 3) {
          clickCount = 0;
          var fact = (window._cfg && window._cfg.funFact) || funFact;
          if (fact) showToast(fact);
        }
      });
    }
  }());

  // Command palette
  var cmdPalette = document.getElementById('cmd-palette');
  var cmdInput = document.getElementById('cmd-input');
  var cmdList = document.getElementById('cmd-list');
  var activeIdx = 0;

  var COMMANDS = [
    { label: 'Home',           hint: 'section', icon: 'home',     action: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); } },
    { label: 'Go to About',    hint: 'section', icon: 'person',   action: function () { scrollTo('about'); } },
    { label: 'Go to Projects', hint: 'section', icon: 'code',     action: function () { scrollTo('projects'); } },
    { label: 'Go to Gallery',  hint: 'section', icon: 'grid',     action: function () { scrollTo('gallery'); } },
    { label: 'Toggle Theme',   hint: 'dark / light', icon: 'theme', action: function () { themeToggle.click(); } },
    { label: 'Open GitHub',    hint: 'external', icon: 'link',    action: function () { window.open('https://github.com/' + (window._cfg && window._cfg.github || ''), '_blank'); } },
    { label: 'Open LinkedIn',  hint: 'external', icon: 'link',    action: function () { window.open((window._cfg && window._cfg.linkedin || ''), '_blank'); } },
    { label: '✦ Constellation Draw', hint: 'mini game', icon: 'secret', action: function () { startConstellationGame(); } },
    { label: '🎮 ???',         hint: 'try me',   icon: 'secret',  action: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(function () { window.triggerCountdownExplosion(); }, 400); setTimeout(function () { window.showToast('↑↑↓↓←→←→BA — now you know the real way.'); }, 4000); } },
  ];

  var ICONS = {
    home:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z"/><polyline points="9 21 9 12 15 12 15 21"/></svg>',
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
    code:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    grid:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
    theme:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2"/></svg>',
    link:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    secret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  };

  function scrollTo(id) {
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openPalette() {
    cmdPalette.hidden = false;
    cmdInput.value = '';
    renderCommands(COMMANDS);
    cmdInput.focus();
    document.body.style.overflow = 'hidden';
  }

  function closePalette() {
    cmdPalette.hidden = true;
    document.body.style.overflow = '';
  }

  function renderCommands(cmds) {
    activeIdx = 0;
    cmdList.innerHTML = '';
    if (cmds.length === 0) {
      cmdList.innerHTML = '<li class="cmd-empty">No commands found</li>';
      return;
    }
    cmds.forEach(function (cmd, i) {
      var li = document.createElement('li');
      li.className = 'cmd-item' + (i === 0 ? ' active' : '');
      li.innerHTML = '<span class="cmd-item-icon">' + (ICONS[cmd.icon] || '') + '</span>' +
        '<span class="cmd-item-label">' + cmd.label + '</span>' +
        '<span class="cmd-item-hint">' + cmd.hint + '</span>';
      li.addEventListener('click', function () { cmd.action(); closePalette(); });
      li.addEventListener('mouseenter', function () { setActive(i); });
      cmdList.appendChild(li);
    });
  }

  function setActive(idx) {
    var items = cmdList.querySelectorAll('.cmd-item');
    items.forEach(function (el) { el.classList.remove('active'); });
    if (items[idx]) items[idx].classList.add('active');
    activeIdx = idx;
  }

  cmdInput.addEventListener('input', function () {
    var q = cmdInput.value.toLowerCase();
    var filtered = COMMANDS.filter(function (c) { return c.label.toLowerCase().includes(q); });
    renderCommands(filtered);
  });

  cmdInput.addEventListener('keydown', function (e) {
    var items = cmdList.querySelectorAll('.cmd-item');
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(Math.min(activeIdx + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(Math.max(activeIdx - 1, 0));
    } else if (e.key === 'Enter') {
      var filtered = COMMANDS.filter(function (c) {
        return c.label.toLowerCase().includes(cmdInput.value.toLowerCase());
      });
      if (filtered[activeIdx]) { filtered[activeIdx].action(); closePalette(); }
    } else if (e.key === 'Escape') {
      closePalette();
    }
  });

  cmdPalette.querySelector('.cmd-backdrop').addEventListener('click', closePalette);

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      cmdPalette.hidden ? openPalette() : closePalette();
    }
  });

  // Lightbox
  galleryGrid.addEventListener('click', function (e) {
    var item = e.target.closest('.gallery-item');
    if (!item) return;
    var img = item.querySelector('img');
    if (!img) return;
    lightboxImg.src = item.getAttribute('data-full') || img.src;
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
