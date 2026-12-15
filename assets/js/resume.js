/**
 * resume.js —— 简历页
 * 简历页提供「查看 PDF」与「下载 PDF」两个入口：PDF 由浏览器内置阅读器打开，
 * 不依赖本脚本。这里只在浏览器原生打印（Ctrl/Cmd + P）时优化文档标题，
 * 方便把打印结果另存为文件名更清晰的文件。
 */
(function () {
  'use strict';

  var originalTitle = document.title;

  window.addEventListener('beforeprint', function () {
    document.title = '叶奎靖-网络运维-IT技术支持-简历';
  });

  window.addEventListener('afterprint', function () {
    document.title = originalTitle;
  });
})();