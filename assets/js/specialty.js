/**
 * specialty.js —— 专长与爱好页
 * 技能图谱使用「标签页」组件：
 * - 点击或键盘方向键切换（遵循 WAI-ARIA Tabs 模式）
 * - 切换后重新触发进度条动画
 */
(function () {
  'use strict';

  var tabsRoot = document.querySelector('[data-tabs]');
  if (!tabsRoot) return;

  var tablist = tabsRoot.querySelector('[role="tablist"]');
  var tabs = Array.prototype.slice.call(tabsRoot.querySelectorAll('[data-tab]'));
  var panels = Array.prototype.slice.call(tabsRoot.querySelectorAll('[data-panel]'));
  if (!tabs.length || !panels.length) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showPanel(panel) {
    if (!panel) return;
    panel.hidden = false;
    // 先清空再在下一帧加上类名，让进度条从 0 过渡到目标值
    panel.classList.remove('is-visible');
    if (reduceMotion) {
      panel.classList.add('is-visible');
      return;
    }
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        panel.classList.add('is-visible');
      });
    });
  }

  function activate(index, focusTab) {
    index = (index + tabs.length) % tabs.length;

    tabs.forEach(function (tab, i) {
      var selected = i === index;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    panels.forEach(function (panel, i) {
      var active = i === index;
      if (active) {
        showPanel(panel);
      } else {
        panel.hidden = true;
        panel.classList.remove('is-visible');
      }
    });

    if (focusTab) {
      tabs[index].focus({ preventScroll: true });
    }
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      activate(index, false);
    });
  });

  if (tablist) {
    tablist.addEventListener('keydown', function (event) {
      var current = tabs.indexOf(document.activeElement);
      if (current === -1) return;

      switch (event.key) {
        case 'ArrowRight':
          event.preventDefault();
          activate(current + 1, true);
          break;
        case 'ArrowLeft':
          event.preventDefault();
          activate(current - 1, true);
          break;
        case 'Home':
          event.preventDefault();
          activate(0, true);
          break;
        case 'End':
          event.preventDefault();
          activate(tabs.length - 1, true);
          break;
        default:
          break;
      }
    });
  }

  // 初始化：让当前可见的面板在首屏渲染后开始动画
  var initialIndex = tabs.findIndex(function (tab) {
    return tab.getAttribute('aria-selected') === 'true';
  });
  if (initialIndex < 0) initialIndex = 0;
  showPanel(panels[initialIndex]);
})();