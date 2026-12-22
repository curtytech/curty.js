/**
 * curty.js - Micro-framework sem router para HTML/CDN
 * Recursos: DOM (IDs e classes), Estado reativo (Proxy), Async helper, PageLoad e Componentes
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
    const previousEffect = activeEffect;
    activeEffect = fn;
    try {
      fn();
    } finally {
      activeEffect = previousEffect;
    }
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

  curty.bindTemplate = (target, context) => {
    const container = typeof target === 'string'
      ? document.querySelector(target)
      : target;

    if (!container) {
      throw new Error('curty.bindTemplate: container não encontrado');
    }
    if (!context || typeof context !== 'object') {
      throw new TypeError('curty.bindTemplate espera um contexto de objeto');
    }

    const source = container.innerHTML;
    const interpolate = (value, scope) => value.replace(/{{\s*([^{}]+?)\s*}}/g, (match, expression) => {
      const result = resolveTemplateValue(expression, scope);
      return result == null ? '' : String(result);
    });

    const renderNode = (node, scope) => {
      if (node.nodeType === 3) {
        node.textContent = interpolate(node.textContent, scope);
        return;
      }
      if (node.nodeType !== 1) return;

      const loop = node.getAttribute('data-curty-for');
      if (loop !== null) {
        const match = loop.match(/^\s*([A-Za-z_$][\w$]*)\s+(?:of|in)\s+(.+?)\s*$/);
        if (!match) {
          throw new SyntaxError(`Expressão data-curty-for inválida: ${loop}`);
        }

        const [, name, expression] = match;
        const items = resolveTemplateValue(expression, scope);
        if (!Array.isArray(items)) {
          throw new TypeError(`data-curty-for espera um array: ${expression}`);
        }

        const fragment = document.createDocumentFragment();
        items.forEach((item, index) => {
          const clone = node.cloneNode(true);
          clone.removeAttribute('data-curty-for');
          const itemScope = Object.create(scope);
          itemScope[name] = item;
          itemScope[`${name}Index`] = index;
          renderNode(clone, itemScope);
          fragment.appendChild(clone);
        });
        node.replaceWith(fragment);
        return;
      }

      const condition = node.getAttribute('data-curty-if');
      if (condition !== null) {
        if (!resolveTemplateValue(condition, scope)) {
          node.remove();
          return;
        }
        node.removeAttribute('data-curty-if');
      }

      Array.from(node.attributes).forEach(({ name, value }) => {
        if (value.includes('{{')) {
          const interpolatedValue = interpolate(value, scope);
          const attribute = name.toLowerCase();
          if (attribute.startsWith('on') || attribute === 'srcdoc') {
            throw new TypeError(`Não interpole dados em atributo executável: ${name}`);
          }
          if (['href', 'src', 'action', 'formaction', 'xlink:href', 'poster', 'cite'].includes(attribute)) {
            const protocol = new URL(interpolatedValue, document.baseURI).protocol.toLowerCase();
            if (['javascript:', 'vbscript:', 'data:'].includes(protocol)) {
              throw new TypeError(`Esquema de URL não permitido em template: ${name}`);
            }
          }
          node.setAttribute(name, interpolatedValue);
        }
      });
      Array.from(node.childNodes).forEach(child => renderNode(child, scope));
    };

    curty.effect(() => {
      const template = document.createElement('template');
      template.innerHTML = source;
      Array.from(template.content.childNodes).forEach(node => renderNode(node, context));
      container.innerHTML = template.innerHTML;
    });

    return container;
  };

  const resolveTemplateValue = (expression, scope) => {
    const path = expression.trim();
    const alternatives = path.split(/\s*\|\|\s*/);
    if (alternatives.length > 1) {
      return alternatives.some(part => resolveTemplateValue(part, scope));
    }

    const conditions = path.split(/\s*&&\s*/);
    if (conditions.length > 1) {
      return conditions.every(part => resolveTemplateValue(part, scope));
    }

    const match = path.match(/^(!)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)$/);
    if (!match) {
      throw new SyntaxError(`Expressão de template inválida: ${path}`);
    }

    const [, negate, valuePath] = match;
    const value = valuePath.split('.').reduce((current, key) => {
      if (key === '__proto__' || key === 'prototype' || key === 'constructor') {
        throw new SyntaxError(`Propriedade não permitida em template: ${key}`);
      }
      return current == null ? undefined : current[key];
    }, scope);
    return negate ? !value : value;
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

  // ==========================================
  // 5. COMPONENTES (Estilo React + createRoot)
  // ==========================================
  const registry = new Map();
  const roots = new WeakMap();
  const eventHandlers = new Map();
  let eventSeq = 0;

  // Normaliza retorno de h()/componente em string HTML
  const toHtml = (value) => {
    if (value == null || value === false) return '';
    if (Array.isArray(value)) return value.map(toHtml).join('');
    return String(value);
  };

  curty.escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);

  curty.rootAttributes = (props = {}, defaultClasses = '', defaultStyle = '') => {
    const classes = [defaultClasses, props.className].filter(Boolean).join(' ');
    const style = [defaultStyle, props.style].filter(Boolean).join('; ');
    const id = props.id ? `id="${curty.escapeHtml(props.id)}" ` : '';
    return `${id}class="${curty.escapeHtml(classes)}"${style ? ` style="${curty.escapeHtml(style)}"` : ''}`;
  };

  // Registra um componente reutilizável (opcional; funções puras também funcionam)
  curty.component = (name, renderFn) => {
    if (!name || typeof renderFn !== 'function') {
      throw new TypeError('curty.component espera (nome, funcao)');
    }
    registry.set(String(name).toLowerCase(), renderFn);
    return renderFn;
  };

  // Helper de evento inline seguro para templates HTML
  curty.on = (handler) => {
    if (typeof handler !== 'function') return '';
    const id = `ev_${++eventSeq}`;
    eventHandlers.set(id, handler);
    return `curty.__emit('${id}', event)`;
  };

  curty.__emit = (id, event) => {
    const fn = eventHandlers.get(id);
    if (fn) fn(event);
  };

  // Helper estilo JSX: curty.h(Card, { nome: 'Ana' }) ou curty.h('card', { nome: 'Ana' })
  curty.h = (componentOrName, props = {}, children = []) => {
    const fn =
      typeof componentOrName === 'function'
        ? componentOrName
        : registry.get(String(componentOrName).toLowerCase());

    if (!fn) {
      throw new Error(`Componente não encontrado: ${String(componentOrName)}`);
    }

    const normalizedProps = {
      ...props,
      children: Array.isArray(children) ? children.map(toHtml).join('') : toHtml(children)
    };

    return toHtml(fn(normalizedProps));
  };

  // Delegação de eventos no root para evitar vazamento em re-renders
  const ensureDelegation = (container, rootMeta) => {
    if (rootMeta.delegated) return;
    rootMeta.delegated = true;

    const events = ['click', 'change', 'input', 'submit'];
    events.forEach((evtName) => {
      container.addEventListener(evtName, (event) => {
        const target = event.target?.closest?.(`[data-curty-${evtName}]`);
        if (!target || !container.contains(target)) return;
        const id = target.getAttribute(`data-curty-${evtName}`);
        const fn = eventHandlers.get(id);
        if (fn) fn(event);
      });
    });
  };

  // Montagem estilo ReactDOM.createRoot(el).render(App)
  curty.createRoot = (target) => {
    const container =
      typeof target === 'string' ? document.querySelector(target) : target;

    if (!container) {
      throw new Error('curty.createRoot: container não encontrado');
    }

    let rootMeta = roots.get(container);
    if (!rootMeta) {
      rootMeta = { stopEffect: null, delegated: false, lastElement: null };
      roots.set(container, rootMeta);
    }

    ensureDelegation(container, rootMeta);

    const api = {
      render(componentOrElement) {
        // Re-renderiza automaticamente quando algum curty.state lido dentro do componente mudar
        const runRender = () => {
          eventHandlers.clear();

          let output;
          if (typeof componentOrElement === 'function') {
            output = componentOrElement({});
          } else if (componentOrElement && typeof componentOrElement.__render === 'function') {
            output = componentOrElement.__render();
          } else {
            output = componentOrElement;
          }

          container.innerHTML = toHtml(output);
        };

        // Evita acumular efeitos caso render() seja chamado novamente no mesmo root
        rootMeta.lastElement = componentOrElement;
        curty.effect(runRender);
        return api;
      },
      unmount() {
        eventHandlers.clear();
        container.innerHTML = '';
        rootMeta.lastElement = null;
      }
    };

    return api;
  };

  // Atributo helper para eventos delegados em templates: data-curty-click="${curty.bindEvent('click', fn)}"
  curty.bindEvent = (eventName, handler) => {
    const id = `ev_${++eventSeq}`;
    eventHandlers.set(id, handler);
    return `data-curty-${eventName}="${id}"`;
  };

  // Monta tags HTML registradas e passa seus atributos para a função do componente.
  curty.mountComponents = (target) => {
    const container = typeof target === 'string'
      ? document.querySelector(target)
      : target;

    if (!container) {
      throw new Error('curty.mountComponents: container não encontrado');
    }

    const source = container.innerHTML;
    const renderComponents = (root, depth = 0) => {
      const renderNode = (node, currentDepth) => {
        if (node.nodeType !== 1) return;

        const name = node.localName.toLowerCase();
        const component = registry.get(name);
        if (component) {
          if (currentDepth >= 100) {
            throw new Error(`Componentes aninhados demais ao montar <${name}>`);
          }

          const props = {};
          Array.from(node.attributes).forEach(({ name: attribute, value }) => {
            const propName = attribute === 'class'
              ? 'className'
              : attribute.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
            props[propName] = value;
          });

          const children = document.createElement('div');
          children.append(...Array.from(node.childNodes));
          Array.from(children.children).forEach(child => renderNode(child, currentDepth + 1));
          props.children = children.innerHTML;

          const output = document.createElement('template');
          output.innerHTML = toHtml(component(props));
          Array.from(output.content.children).forEach(child => renderNode(child, currentDepth + 1));
          node.replaceWith(output.content);
          return;
        }

        Array.from(node.children).forEach(child => renderNode(child, currentDepth));
      };

      Array.from(root.children).forEach(child => renderNode(child, depth));
    };

    const root = curty.createRoot(container);
    root.render(() => {
      const template = document.createElement('template');
      template.innerHTML = source;
      renderComponents(template.content);
      return template.innerHTML;
    });
    return root;
  };

  global.curty = curty;
})(window);