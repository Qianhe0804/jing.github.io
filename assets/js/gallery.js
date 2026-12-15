/**
 * gallery.js —— 风采展示页
 * 1. 照片分类筛选（带 aria-pressed 状态与数量提示）
 * 2. 灯箱：点击放大、前后切换、Esc 关闭、方向键浏览、焦点回收、触摸滑动
 */
(function () {
  'use strict';

  var gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;

  var shots = Array.prototype.slice.call(gallery.querySelectorAll('[data-shot]'));
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var countLabel = document.querySelector('[data-gallery-count]');
  var lightbox = document.querySelector('[data-lightbox]');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var visibleShots = shots.slice();

  /* ------------------------------------------------------------------
     筛选
     ------------------------------------------------------------------ */
  function applyFilter(category) {
    shots.forEach(function (shot) {
      var match = category === 'all' || shot.dataset.category === category;
      shot.hidden = !match;
    });

    visibleShots = shots.filter(function (shot) {
      return !shot.hidden;
    });

    filterButtons.forEach(function (button) {
      var active = button.dataset.filter === category;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    if (countLabel) {
      countLabel.textContent = '共 ' + visibleShots.length + ' 张';
    }
  }

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      applyFilter(button.dataset.filter || 'all');
    });
  });

  /* ------------------------------------------------------------------
     灯箱
     ------------------------------------------------------------------ */
  var lbImage = lightbox && lightbox.querySelector('[data-lightbox-img]');
  var lbTitle = lightbox && lightbox.querySelector('[data-lightbox-title]');
  var lbCaption = lightbox && lightbox.querySelector('[data-lightbox-caption]');
  var lbMeta = lightbox && lightbox.querySelector('[data-lightbox-meta]');
  var lbCounter = lightbox && lightbox.querySelector('[data-lightbox-counter]');
  var closeButton = lightbox && lightbox.querySelector('.lightbox__close');
  var prevButton = lightbox && lightbox.querySelector('[data-lightbox-prev]');
  var nextButton = lightbox && lightbox.querySelector('[data-lightbox-next]');

  var activeIndex = 0;
  var lastFocus = null;
  var isOpen = false;
  var closeTimer = null;

  function currentShot() {
    return visibleShots[activeIndex];
  }

  function render() {
    var shot = currentShot();
    if (!shot || !lbImage) return;

    lbImage.src = shot.dataset.src || '';
    lbImage.alt = shot.dataset.alt || '';
    if (lbTitle) lbTitle.textContent = shot.dataset.title || '';
    if (lbCaption) lbCaption.textContent = shot.dataset.caption || '';
    if (lbMeta) {
      lbMeta.textContent = [shot.dataset.meta, shot.dataset.categoryLabel]
        .filter(Boolean)
        .join(' · ');
    }
    if (lbCounter) {
      lbCounter.textContent = (activeIndex + 1) + ' / ' + visibleShots.length;
    }
  }

  function preloadNeighbors() {
    [activeIndex + 1, activeIndex - 1].forEach(function (index) {
      if (!visibleShots.length) return;
      var target = visibleShots[(index + visibleShots.length) % visibleShots.length];
      if (!target) return;
      var image = new Image();
      image.src = target.dataset.src;
    });
  }

  function openLightbox(shot) {
    if (!lightbox) return;
    var index = visibleShots.indexOf(shot);
    if (index === -1) return;

    window.clearTimeout(closeTimer);
    activeIndex = index;
    lastFocus = document.activeElement;
    render();
    preloadNeighbors();

    lightbox.hidden = false;
    document.body.classList.add('no-scroll');
    isOpen = true;

    if (reduceMotion) {
      lightbox.classList.add('is-open');
    } else {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          lightbox.classList.add('is-open');
        });
      });
    }

    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeLightbox(restoreFocus) {
    if (!lightbox || !isOpen) return;
    isOpen = false;
    lightbox.classList.remove('is-open');
    document.body.classList.remove('no-scroll');

    var finish = function () {
      lightbox.hidden = true;
    };

    if (reduceMotion) {
      finish();
    } else {
      closeTimer = window.setTimeout(finish, 220);
    }

    if (restoreFocus !== false && lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus({ preventScroll: true });
    }
  }

  function step(delta) {
    if (!visibleShots.length) return;
    activeIndex = (activeIndex + delta + visibleShots.length) % visibleShots.length;
    render();
    preloadNeighbors();
  }

  shots.forEach(function (shot) {
    var trigger = shot.querySelector('[data-open]');
    if (trigger) {
      trigger.addEventListener('click', function () {
        openLightbox(shot);
      });
    }
  });

  if (lightbox) {
    lightbox.querySelectorAll('[data-lightbox-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        closeLightbox(true);
      });
    });

    if (prevButton) {
      prevButton.addEventListener('click', function () {
        step(-1);
      });
    }

    if (nextButton) {
      nextButton.addEventListener('click', function () {
        step(1);
      });
    }

    /* 触摸滑动切换（移动端） */
    var touchStartX = null;
    lightbox.addEventListener('touchstart', function (event) {
      if (event.touches.length === 1) touchStartX = event.touches[0].clientX;
    }, { passive: true });

    lightbox.addEventListener('touchend', function (event) {
      if (touchStartX === null) return;
      var delta = event.changedTouches[0].clientX - touchStartX;
      if (Math.abs(delta) > 50) step(delta < 0 ? 1 : -1);
      touchStartX = null;
    }, { passive: true });
  }

  document.addEventListener('keydown', function (event) {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox(true);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
      return;
    }

    if (event.key === 'Tab') {
      var focusables = [closeButton, prevButton, nextButton].filter(Boolean);
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* 初始化：确保筛选按钮与数量文案一致 */
  applyFilter('all');
})();