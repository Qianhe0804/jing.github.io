/**
 * register.js —— 雇主注册页
 * - 自定义表单校验（邮箱、手机号、密码强度、确认密码、协议勾选）
 * - 密码显示 / 隐藏、字数统计、错误提示
 * - 提交为纯前端演示：不发送、不保存任何数据，成功面板只显示脱敏后的摘要
 * 安全说明：所有用户输入都通过 textContent 写入页面，避免 XSS；
 *          密码不会出现在摘要中，也不会写入 localStorage / Cookie。
 */
(function () {
  'use strict';

  var form = document.getElementById('registerForm');
  if (!form) return;

  var successPanel = form.parentElement.querySelector('[data-success]');
  var statusEl = form.querySelector('[data-form-status]');
  var submitButton = form.querySelector('[data-submit]');
  var submitHTML = submitButton ? submitButton.innerHTML : '';
  var messageInput = form.elements.message;
  var messageCount = form.querySelector('[data-message-count]');
  var strength = form.querySelector('[data-strength]');
  var strengthText = form.querySelector('[data-strength-text]');
  var touched = {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     校验规则：返回错误文案，空字符串表示通过
     ------------------------------------------------------------------ */
  var rules = {
    company: function (value) {
      var v = value.trim();
      if (!v) return '请填写公司名称。';
      if (v.length < 2) return '公司名称至少 2 个字符。';
      if (v.length > 40) return '公司名称不能超过 40 个字符。';
      return '';
    },
    contact: function (value) {
      var v = value.trim();
      if (!v) return '请填写联系人姓名。';
      if (v.length < 2) return '联系人姓名至少 2 个字符。';
      if (v.length > 20) return '联系人姓名不能超过 20 个字符。';
      return '';
    },
    jobtitle: function (value) {
      if (value.trim().length > 30) return '职位名称不能超过 30 个字符。';
      return '';
    },
    email: function (value) {
      var v = value.trim();
      if (!v) return '请填写工作邮箱。';
      if (v.length > 80) return '邮箱地址过长。';
      if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v)) return '请输入有效的邮箱地址，例如 name@company.com。';
      return '';
    },
    phone: function (value) {
      var v = value.replace(/[\s-]/g, '');
      if (!v) return '请填写手机号。';
      if (!/^1[3-9]\d{9}$/.test(v)) return '请输入 11 位有效手机号。';
      return '';
    },
    position: function (value) {
      if (!value) return '请选择意向岗位。';
      return '';
    },
    password: function (value) {
      if (!value) return '请设置登录密码。';
      if (value.length < 8) return '密码至少需要 8 位。';
      if (value.length > 64) return '密码不能超过 64 位。';
      if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return '密码需同时包含字母和数字。';
      return '';
    },
    confirm: function (value) {
      if (!value) return '请再次输入密码。';
      if (value !== form.elements.password.value) return '两次输入的密码不一致。';
      return '';
    },
    message: function (value) {
      if (value.length > 300) return '补充说明不能超过 300 字。';
      return '';
    },
    agree: function () {
      if (!form.elements.agree.checked) return '请先阅读并同意《信息使用说明》。';
      return '';
    }
  };

  function getField(name) {
    return form.querySelector('[data-field="' + name + '"]');
  }

  /* 为每个错误提示补上 id，并与控件建立 aria-describedby 关系 */
  Array.prototype.forEach.call(form.querySelectorAll('[data-error]'), function (errorEl) {
    var field = errorEl.closest('[data-field]');
    if (!field) return;
    var name = field.dataset.field;
    if (!errorEl.id) errorEl.id = name + '-error';
    Array.prototype.forEach.call(field.querySelectorAll('input, select, textarea'), function (control) {
      var describedBy = control.getAttribute('aria-describedby') || '';
      if (describedBy.indexOf(errorEl.id) === -1) {
        control.setAttribute('aria-describedby', (describedBy + ' ' + errorEl.id).trim());
      }
    });
  });

  function setError(name, message) {
    var field = getField(name);
    if (!field) return;

    field.classList.toggle('has-error', Boolean(message));
    var errorEl = field.querySelector('[data-error]');
    if (errorEl) errorEl.textContent = message || '';

    Array.prototype.forEach.call(field.querySelectorAll('input, select, textarea'), function (control) {
      if (message) {
        control.setAttribute('aria-invalid', 'true');
      } else {
        control.removeAttribute('aria-invalid');
      }
    });
  }

  function validateField(name, force) {
    if (!rules[name]) return true;
    if (!force && !touched[name]) return !getField(name).classList.contains('has-error');

    var control = form.elements[name];
    var value = control && typeof control.value === 'string' ? control.value : '';
    var message = rules[name](value);
    setError(name, message);
    return !message;
  }

  /* ------------------------------------------------------------------
     实时反馈
     ------------------------------------------------------------------ */
  form.addEventListener('blur', function (event) {
    var name = event.target.name;
    if (!rules[name]) return;
    touched[name] = true;
    validateField(name, true);
  }, true);

  form.addEventListener('input', function (event) {
    var name = event.target.name;
    if (!name) return;

    if (name === 'password') {
      updateStrength();
      if (form.elements.confirm.value) validateField('confirm', true);
    }

    if (name === 'message') updateMessageCount();

    if (touched[name] || getField(name).classList.contains('has-error')) {
      validateField(name, true);
    }

    if (statusEl) statusEl.textContent = '';
  });

  form.addEventListener('change', function (event) {
    var name = event.target.name;
    if (!rules[name]) return;
    touched[name] = true;
    validateField(name, true);
  });

  /* ------------------------------------------------------------------
     密码强度与显示切换
     ------------------------------------------------------------------ */
  function updateStrength() {
    if (!strength) return;
    var value = form.elements.password.value;
    var score = 0;

    if (value.length >= 8) score += 1;
    if (value.length >= 12) score += 1;
    if (/[A-Za-z]/.test(value) && /\d/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;

    strength.dataset.level = String(score);
    if (strengthText) {
      strengthText.textContent = ['未输入', '弱', '一般', '较强', '很强'][score];
    }
  }

  Array.prototype.forEach.call(form.querySelectorAll('[data-toggle-pw]'), function (button) {
    button.addEventListener('click', function () {
      var input = document.getElementById(button.dataset.togglePw);
      if (!input) return;
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? '隐藏' : '显示';
      button.setAttribute('aria-pressed', String(show));
      button.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
      input.focus({ preventScroll: true });
    });
  });

  /* ------------------------------------------------------------------
     字数统计
     ------------------------------------------------------------------ */
  function updateMessageCount() {
    if (!messageInput || !messageCount) return;
    messageCount.textContent = String(messageInput.value.length);
  }

  updateMessageCount();
  updateStrength();

  /* ------------------------------------------------------------------
     提交
     ------------------------------------------------------------------ */
  function focusControl(name) {
    var control = form.elements[name];
    if (control && typeof control.focus === 'function') {
      control.focus({ preventScroll: false });
      return;
    }
    var field = getField(name);
    var fallback = field && field.querySelector('input, select, textarea');
    if (fallback) fallback.focus();
  }

  function maskEmail(email) {
    var at = email.indexOf('@');
    if (at < 1) return email;
    return email.slice(0, at).slice(0, 2) + '***@' + email.slice(at + 1);
  }

  function maskPhone(phone) {
    var digits = phone.replace(/\D/g, '');
    if (digits.length !== 11) return phone;
    return digits.slice(0, 3) + '****' + digits.slice(7);
  }

  function buildSummary() {
    var rows = [
      ['公司', form.elements.company.value.trim()],
      ['联系人', form.elements.contact.value.trim()],
      ['工作邮箱', maskEmail(form.elements.email.value.trim())],
      ['手机号', maskPhone(form.elements.phone.value.trim())],
      ['意向岗位', form.elements.position.value],
      ['招聘类型', form.elements.type.value]
    ];

    var list = successPanel && successPanel.querySelector('[data-success-list]');
    if (!list) return;
    list.textContent = '';

    rows.forEach(function (row) {
      var item = document.createElement('div');
      var term = document.createElement('dt');
      var detail = document.createElement('dd');
      term.textContent = row[0];
      detail.textContent = row[1];
      item.appendChild(term);
      item.appendChild(detail);
      list.appendChild(item);
    });
  }

  function showSuccess() {
    if (!successPanel) return;

    buildSummary();
    form.hidden = true;
    successPanel.hidden = false;

    if (submitButton) {
      submitButton.disabled = false;
      submitButton.innerHTML = submitHTML;
    }

    successPanel.focus({ preventScroll: true });
    successPanel.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center'
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var firstInvalid = null;

    Object.keys(rules).forEach(function (name) {
      touched[name] = true;
      var valid = validateField(name, true);
      if (!valid && !firstInvalid) firstInvalid = name;
    });

    if (firstInvalid) {
      if (statusEl) statusEl.textContent = '还有信息需要检查，请查看标红的字段。';
      focusControl(firstInvalid);
      return;
    }

    if (statusEl) statusEl.textContent = '';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = '正在提交…';
    }

    // 演示：用定时器模拟网络请求，但不会发出任何真实请求
    window.setTimeout(showSuccess, 850);
  });

  form.addEventListener('reset', function () {
    window.setTimeout(function () {
      touched = {};
      Object.keys(rules).forEach(function (name) {
        setError(name, '');
      });
      if (statusEl) statusEl.textContent = '';
      updateStrength();
      updateMessageCount();
    }, 0);
  });

  var againButton = successPanel && successPanel.querySelector('[data-again]');
  if (againButton) {
    againButton.addEventListener('click', function () {
      successPanel.hidden = true;
      form.hidden = false;
      form.reset();
      var company = form.elements.company;
      if (company) company.focus({ preventScroll: true });
      window.scrollTo({
        top: form.getBoundingClientRect().top + window.pageYOffset - 120,
        behavior: reduceMotion ? 'auto' : 'smooth'
      });
    });
  }

  /* 点击「信息使用说明」链接时展开详情 */
  var privacy = document.getElementById('privacy');
  var privacyLink = form.querySelector('[data-privacy-link]');
  if (privacy && privacyLink) {
    privacyLink.addEventListener('click', function (event) {
      event.preventDefault();
      privacy.open = true;
      privacy.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'center'
      });
      var summary = privacy.querySelector('summary');
      if (summary) summary.focus({ preventScroll: true });
    });
  }
})();