/**
 * curty.js - Micro-framework sem router para HTML/CDN
 * Recursos: DOM (IDs e classes), Estado reativo (Proxy) e Async helper
 */
(function (global) {
  const curty = {};

  // ==========================================
  // 1. MANIPULAÇÃO DE DOM (IDs e Classes)
  // ==========================================
  curty.$ = (selector, parent = document) => {
    const els =
      typeof selector === 'string'
        ? Array.from(parent.querySelectorAll(selector))
        : selector instanceof NodeList
        ? Array.from(selector)
        : [selector].filter(Boolean);

    const api = {
      els,
      get first() { return els[0] || null; },
      text(val) {
        if (val === undefined) return els[0]?.textContent;
        els.forEach(el => (el.textContent = val));
        return api;
      },
      html(val) {
        if (val === undefined) return els[0]?.innerHTML;
        els.forEach(el => (el.innerHTML = val));
        return api;
      },
      addClass(...cls) {
        els.forEach(el => el.classList.add(...cls));
        return api;
      },
      removeClass(...cls) {
        els.forEach(el => el.classList.remove(...cls));
        return api;
      },
      toggleClass(cls) {
        els.forEach(el => el.classList.toggle(cls));
        return api;
      },
      on(event, handler) {
        els.forEach(el => el.addEventListener(event, handler));
        return api;
      },
      attr(name, val) {
        if (val === undefined) return els[0]?.getAttribute(name);
        els.forEach(el => el.setAttribute(name, val));
        return api;
      },
      show() {
        els.forEach(el => (el.style.display = ''));
        return api;
      },
      hide() {
        els.forEach(el => (el.style.display = 'none'));
        return api;
      }
    };
    return api;
  };

  // ==========================================
  // 2. REATIVIDADE (Proxy + Efeitos)
  // ==========================================
  const listeners = new Map();
  let activeEffect = null;

  curty.effect = (fn) => {
    activeEffect = fn;
    fn();
    activeEffect = null;
  };

  curty.state = (initialObj) => {
    return new Proxy(initialObj, {
      get(target, key) {
        if (activeEffect) {
          if (!listeners.has(key)) listeners.set(key, new Set());
          listeners.get(key).add(activeEffect);
        }
        return target[key];
      },
      set(target, key, value) {
        if (target[key] === value) return true;
        target[key] = value;
        if (listeners.has(key)) {
          listeners.get(key).forEach(fn => fn());
        }
        return true;
      }
    });
  };

  curty.bind = (selector, renderFn) => {
    curty.effect(() => {
      curty.$(selector).html(renderFn());
    });
  };

  // ==========================================
  // 3. CHAMADAS ASSÍNCRONAS (Async / Fetch)
  // ==========================================
  curty.async = async (task, options = {}) => {
    const {
      method = 'GET',
      headers,
      body,
      onStart,
      onSuccess,
      onError,
      onFinally
    } = options;

    try {
      if (onStart) onStart();
      let result;

      if (typeof task === 'string') {
        const response = await fetch(task, { method, headers, body });
        if (!response.ok) {
          throw new Error(`Erro HTTP ${response.status}: ${response.statusText}`);
        }

        if (response.status === 204) {
          result = null;
        } else if ((response.headers.get('content-type') || '').includes('json')) {
          result = await response.json();
        } else {
          result = await response.text();
        }
      } else if (typeof task === 'function') {
        result = await task();
      } else {
        throw new TypeError('runAsync espera uma URL ou uma função');
      }

      if (onSuccess) onSuccess(result);
      return { data: result, error: null };
    } catch (err) {
      if (onError) onError(err);
      return { data: null, error: err };
    } finally {
      if (onFinally) onFinally();
    }
  };

  // ==========================================
  // 4. EVENTOS DE CARREGAMENTO DA PÁGINA
  // ==========================================
  curty.onPageLoad = (handler, type = 'Load') => {
    if (typeof handler === 'object' && handler !== null) {
      if (typeof handler.contentLoad === 'function') {
        curty.onPageLoad(handler.contentLoad, 'contentLoad');
      }
      if (typeof handler.Load === 'function') {
        curty.onPageLoad(handler.Load, 'Load');
      }
      return curty;
    }

    if (typeof handler !== 'function') {
      throw new TypeError('onPageLoad espera uma função');
    }

    const normalizedType = String(type).toLowerCase();

    if (normalizedType === 'contentload' || normalizedType === 'DOMContentLoaded'.toLowerCase()) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', handler, { once: true });
      } else {
        handler();
      }
      return curty;
    }

    if (normalizedType === 'load') {
      if (document.readyState === 'complete') {
        handler();
      } else {
        window.addEventListener('load', handler, { once: true });
      }
      return curty;
    }

    throw new Error("onPageLoad: use 'contentLoad' ou 'Load'");
  };

  global.curty = curty;
})(window);