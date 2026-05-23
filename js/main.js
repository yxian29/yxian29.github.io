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
      loadProjects(cfg.github);
      loadGallery(cfg.flickrUserId);
    });


  // Theme: detect system preference, respect saved choice
  function getSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')
      .setAttribute('content', theme === 'light' ? '#fafafa' : '#0a0a0a');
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

  function loadGallery(flickrUserId) {
    window.flickrCallback = function (data) {
      galleryGrid.innerHTML = '';
      (data.items || []).forEach(function (item) {
        var base = item.media.m.replace('_m.jpg', '');
        var div = document.createElement('div');
        div.className = 'gallery-item';
        div.setAttribute('data-full', base + '-b.jpg');
        var img = document.createElement('img');
        img.alt = item.title || 'Photo';
        img.loading = 'lazy';
        img.src = base + '-z.jpg';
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
