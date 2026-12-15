/**
 * main.js —— 全站通用交互
 * 1. 深浅色主题（记忆在 localStorage，首屏由 head 内联脚本提前应用）
 * 2. 移动端导航（点击遮罩 / Esc / 点击链接关闭）
 * 3. 滚动进度条与页头状态
 * 4. 元素进入视口时淡入
 * 5. 技能条填充动画
 * 6. 回到顶部、页脚年份
 * 所有动效都会尊重 prefers-reduced-motion。
 */
(function () {
  'use strict';

  var doc = document.documentElement;
  var body = document.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var THEME_KEY = 'ykj-theme';

  /* ------------------------------------------------------------------
     1. 主题切换
     ------------------------------------------------------------------ */
  var themeToggle = document.querySelector('[data-theme-toggle]');
  var themeMeta = document.querySelector('[data-theme-color]');
  var THEME_COLORS = { light: '#f3f1eb', dark: '#0f1412' };

  function syncThemeButton(theme) {
    if (!themeToggle) return;
    var isDark = theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeToggle.setAttribute('aria-label', isDark ? '切换到浅色模式' : '切换到深色模式');
    themeToggle.setAttribute('title', isDark ? '切换到浅色模式' : '切换到深色模式');
    if (themeMeta) themeMeta.setAttribute('content', isDark ? THEME_COLORS.dark : THEME_COLORS.light);
  }

  function applyTheme(theme) {
    doc.setAttribute('data-theme', theme);
    syncThemeButton(theme);
  }

  syncThemeButton(doc.getAttribute('data-theme') || 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (error) {
        /* 隐私模式禁用存储时静默忽略 */
      }
    });
  }

  /* 用户没有手动选择过时，跟随系统主题变化 */
  var mediaDark = window.matchMedia('(prefers-color-scheme: dark)');
  var onSystemThemeChange = function (event) {
    var saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch (error) { /* ignore */ }
    if (!saved) applyTheme(event.matches ? 'dark' : 'light');
  };
  if (typeof mediaDark.addEventListener === 'function') {
    mediaDark.addEventListener('change', onSystemThemeChange);
  } else if (typeof mediaDark.addListener === 'function') {
    mediaDark.addListener(onSystemThemeChange);
  }

  /* ------------------------------------------------------------------
     2. 移动端导航
     ------------------------------------------------------------------ */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var nav = document.querySelector('[data-nav]');
  var navScrim = document.querySelector('[data-nav-scrim]');

  function navOpen() {
    return body.classList.contains('nav-open');
  }

  function setNav(open, returnFocus) {
    if (!navToggle || !nav) return;
    body.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    if (navScrim) navScrim.hidden = !open;

    if (open) {
      var firstLink = nav.querySelector('a');
      if (firstLink) firstLink.focus({ preventScroll: true });
    } else if (returnFocus) {
      navToggle.focus({ preventScroll: true });
    }
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      setNav(!navOpen(), false);
    });
  }

  if (navScrim) {
    navScrim.addEventListener('click', function () {
      setNav(false, true);
    });
  }

  if (nav) {
    nav.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (link && navOpen()) setNav(false, false);
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && navOpen()) {
      setNav(false, true);
    }
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 900 && navOpen()) setNav(false, false);
  });

  /* ------------------------------------------------------------------
     3. 页头状态与滚动进度
     ------------------------------------------------------------------ */
  var header = document.querySelector('[data-header]');
  var progressBar = document.querySelector('[data-progress]');
  var scrollTicking = false;

  function updateScrollUI() {
    var scrollTop = window.pageYOffset || doc.scrollTop;

    if (header) header.classList.toggle('is-scrolled', scrollTop > 8);

    if (progressBar) {
      var max = doc.scrollHeight - window.innerHeight;
      var percent = max > 0 ? Math.min(100, (scrollTop / max) * 100) : 0;
      progressBar.style.width = percent + '%';
    }

    scrollTicking = false;
  }

  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });

  updateScrollUI();

  /* ------------------------------------------------------------------
     4. 滚动淡入
     ------------------------------------------------------------------ */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealItems.forEach(function (item) {
      revealObserver.observe(item);
    });
  }

  /* ------------------------------------------------------------------
     5. 技能条填充
     ------------------------------------------------------------------ */
  var skills = Array.prototype.slice.call(document.querySelectorAll('[data-skill]'));

  function fillSkill(skill) {
    skill.classList.add('is-filled');
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    skills.forEach(fillSkill);
  } else if (skills.length) {
    var skillObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          fillSkill(entry.target);
          skillObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    skills.forEach(function (skill) {
      skillObserver.observe(skill);
    });
  }

  /* ------------------------------------------------------------------
     6. 回到顶部与年份
     ------------------------------------------------------------------ */
  var toTop = document.querySelector('[data-to-top]');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  var yearEls = document.querySelectorAll('[data-year]');
  var year = String(new Date().getFullYear());
  yearEls.forEach(function (el) {
    el.textContent = year;
  });
})();