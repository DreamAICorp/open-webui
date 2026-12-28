'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../static/harness/harness-ui.js'), 'utf8');

function storage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    get length() { return map.size; },
    key: i => Array.from(map.keys())[i] ?? null,
  };
}

class FakeStyle {
  constructor() {
    this._map = new Map();
  }
  set cssText(val) {
    this._map.clear();
    for (const part of String(val || '').split(';')) {
      const idx = part.indexOf(':');
      if (idx < 0) continue;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) this._map.set(k, v);
    }
  }
  get cssText() {
    return Array.from(this._map.entries()).map(([k, v]) => `${k}:${v}`).join(';');
  }
  setProperty(k, v) { this._map.set(k, String(v)); }
  getPropertyValue(k) { return this._map.get(k) || ''; }
}

function makeStyleProxy() {
  const target = new FakeStyle();
  const toKebab = s => String(s).replace(/[A-Z]/g, m => '-' + m.toLowerCase());
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return typeof t[prop] === 'function' ? t[prop].bind(t) : t[prop];
      return t._map.get(toKebab(prop)) || '';
    },
    set(t, prop, val) {
      if (prop === 'cssText') { t.cssText = val; return true; }
      t._map.set(toKebab(prop), String(val));
      return true;
    },
  });
}

class FakeEl {
  constructor(tag, doc) {
    this.tagName = String(tag).toUpperCase();
    this.ownerDocument = doc;
    this.children = [];
    this.parentElement = null;
    this.style = makeStyleProxy();
    this.dataset = {};
    this.attributes = new Map();
    this.listeners = new Map();
    this._classes = new Set();
    this.classList = {
      add: (...cs) => cs.forEach(c => this._classes.add(c)),
      remove: (...cs) => cs.forEach(c => this._classes.delete(c)),
      contains: c => this._classes.has(c),
    };
    this.id = '';
    this.type = '';
    this.value = '';
    this.title = '';
    this.hidden = false;
    this.focused = 0;
    this._textContent = '';
    this.offsetWidth = 320;
    this.offsetHeight = 360;
  }
  get isConnected() { return !!this.parentElement || this === this.ownerDocument.body || this === this.ownerDocument.head; }
  set className(v) { this._classes = new Set(String(v || '').split(/\s+/).filter(Boolean)); }
  get className() { return Array.from(this._classes).join(' '); }
  set textContent(v) { this._textContent = String(v ?? ''); this.children = []; }
  get textContent() { return this.children.length ? this.children.map(c => c.textContent).join('') : this._textContent; }
  set innerHTML(v) { this._innerHTML = String(v ?? ''); }
  get innerHTML() { return this._innerHTML || ''; }
  setAttribute(k, v) { this.attributes.set(k, String(v)); if (k === 'id') this.id = String(v); if (k === 'style') this.style.cssText = String(v); }
  getAttribute(k) { if (k === 'style') return this.style.cssText || null; return this.attributes.has(k) ? this.attributes.get(k) : null; }
  removeAttribute(k) { this.attributes.delete(k); if (k === 'style') this.style.cssText = ''; }
  append(...nodes) {
    for (const n of nodes) {
      if (typeof n === 'string') { this._textContent += n; continue; }
      if (!n) continue;
      n.parentElement = this;
      this.children.push(n);
    }
  }
  insertBefore(node, ref) {
    node.parentElement = this;
    const idx = this.children.indexOf(ref);
    if (idx < 0) this.children.push(node); else this.children.splice(idx, 0, node);
    return node;
  }
  after(node) {
    if (!this.parentElement) return;
    node.parentElement = this.parentElement;
    const idx = this.parentElement.children.indexOf(this);
    this.parentElement.children.splice(idx + 1, 0, node);
  }
  replaceChildren(...nodes) {
    this.children = [];
    this._textContent = '';
    this.append(...nodes);
  }
  remove() {
    if (!this.parentElement) return;
    const idx = this.parentElement.children.indexOf(this);
    if (idx >= 0) this.parentElement.children.splice(idx, 1);
    this.parentElement = null;
  }
  cloneNode() {
    const c = new FakeEl(this.tagName, this.ownerDocument);
    c.className = this.className;
    const span = new FakeEl('span', this.ownerDocument);
    span.className = 'min-w-0';
    span.textContent = this.textContent || 'Auto';
    c.append(span);
    return c;
  }
  contains(node) {
    if (node === this) return true;
    return this.children.some(c => c.contains(node));
  }
  closest(sel) {
    let cur = this;
    while (cur) {
      if (sel === '[data-chat-selector-bar]' && cur.attributes.has('data-chat-selector-bar')) return cur;
      if (sel === '[data-owv-composer-controls]' && cur.attributes.has('data-owv-composer-controls')) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelector(sel) {
    if (sel === 'span.min-w-0') return this.children.find(c => c.tagName === 'SPAN' && c.classList.contains('min-w-0')) || null;
    if (sel === '.inline-flex') return this.children.find(c => c.classList.contains('inline-flex')) || null;
    for (const c of this.children) { const r = c.querySelector(sel); if (r) return r; }
    return null;
  }
  querySelectorAll() { return []; }
  getBoundingClientRect() { return { left: 16, top: 680, right: 374, bottom: 720, width: 358, height: 40 }; }
  getClientRects() { return [{ width: 32, height: 32 }]; }
  focus() { this.focused++; this.ownerDocument.activeElement = this; }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  dispatch(type, extra = {}) {
    const ev = { type, target: this, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...extra };
    if (type === 'click' && typeof this.onclick === 'function') this.onclick(ev);
    for (const fn of this.listeners.get(type) || []) fn(ev);
  }
}

function setup({ innerWidth = 390, innerHeight = 844, initialStorage = {}, defaultsResponse = null, modelsResponse = null } = {}) {
  const winListeners = new Map();
  const docListeners = new Map();
  const win = {
    innerWidth,
    innerHeight,
    getComputedStyle: () => ({ backgroundColor: 'rgb(23, 23, 23)' }),
    addEventListener(type, fn) { if (!winListeners.has(type)) winListeners.set(type, []); winListeners.get(type).push(fn); },
    dispatch(type) { for (const fn of winListeners.get(type) || []) fn({ type }); },
    MutationObserver: class { observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
  };
  const doc = {
    defaultView: win,
    activeElement: null,
    head: null,
    body: null,
    createElement(tag) { return new FakeEl(tag, doc); },
    getElementById(id) {
      const find = el => {
        if (!el) return null;
        if (el.id === id) return el;
        for (const c of el.children) { const r = find(c); if (r) return r; }
        return null;
      };
      return find(doc.head) || find(doc.body);
    },
    querySelector(sel) {
      if (sel === '#model-selector-model-button') return doc.getElementById('model-selector-model-button');
      return null;
    },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { if (!docListeners.has(type)) docListeners.set(type, []); docListeners.get(type).push(fn); },
  };
  doc.head = new FakeEl('head', doc);
  doc.body = new FakeEl('body', doc);

  const panelWrap = new FakeEl('div', doc);
  panelWrap.setAttribute('data-owv-composer-controls', '1');
  const host = new FakeEl('div', doc);
  host.setAttribute('data-chat-selector-bar', '1');
  const nativeBtn = new FakeEl('button', doc);
  nativeBtn.id = 'model-selector-model-button';
  const nativeSpan = new FakeEl('span', doc);
  nativeSpan.className = 'min-w-0';
  nativeSpan.textContent = 'Auto';
  nativeBtn.append(nativeSpan);
  host.append(nativeBtn);
  panelWrap.append(host);
  doc.body.append(panelWrap);

  const store = storage({ token: 'tok', ...initialStorage });
  const frame = {
    src: 'https://open-webui-dev.dev.4u-corp.com/c/new-abc',
    contentDocument: doc,
    contentWindow: { owvHarnessChat: { version: 1, resume: async () => {}, resumeLatest: async () => {} } },
  };
  const toasts = [];
  const runtime = { frame, controls: null, disposed: false, notify: m => toasts.push(m) };
  doc.currentScript = { __owvNativeRuntime: runtime };

  const fetchCalls = [];
  async function fetch(url) {
    const u = String(url);
    fetchCalls.push(u);
    if (u.includes('/v1/defaults')) {
      return { ok: true, json: async () => defaultsResponse || { harness: null, models: {} } };
    }
    if (u.includes('/v1/models')) {
      return { ok: true, json: async () => modelsResponse || { harness: 'opencode', models: [] } };
    }
    if (u.includes('/v1/catalog')) {
      return { ok: true, json: async () => ({ models: [] }) };
    }
    if (u.includes('/v1/connections')) {
      return { ok: true, json: async () => ({ items: [] }) };
    }
    return { ok: true, json: async () => ({}) };
  }

  const sandbox = {
    window: null,
    document: doc,
    location: { href: 'https://open-webui-dev.dev.4u-corp.com/?cockpitHost=dev', origin: 'https://open-webui-dev.dev.4u-corp.com', hostname: 'open-webui-dev.dev.4u-corp.com', search: '?cockpitHost=dev', port: '' },
    localStorage: store,
    sessionStorage: storage(),
    fetch,
    AbortController,
    MutationObserver: class { observe() {} disconnect() {} },
    TextEncoder,
    TextDecoder,
    URL,
    URLSearchParams,
    console,
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    clearInterval() {},
    CustomEvent: class { constructor(type, detail) { this.type = type; this.detail = detail; } },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  sandbox.owvNativeHarness = runtime;
  const dispatchedEvents = [];
  sandbox.dispatchEvent = ev => dispatchedEvents.push(ev.type);
  sandbox.addEventListener = () => {};
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);

  const floats = doc.body.children.filter(el => el.classList.contains('owv-float'));
  return { doc, win, panelWrap, nativeBtn, runtime, store, floats, fetchCalls, toasts, dispatchedEvents };
}

const flush = () => new Promise(r => setTimeout(r, 20));

test('mobile: floating menus sit above panelWrap and vertical resize does not close modelMenu', async () => {
  const manyModels = Array.from({ length: 50 }, (_, i) => ({
    id: `opencode-go/model-${i}`,
    label: `OpenCode Go · model-${i}`,
    description: 'OpenCode Go',
    source: 'plan',
  }));
  const env = setup({
    innerWidth: 390,
    innerHeight: 844,
    initialStorage: { 'owv:harness:dev:new-abc': 'opencode' },
    modelsResponse: { harness: 'opencode', models: manyModels },
  });
  await flush();

  const [menu, connectionMenu, modelMenu] = env.floats;
  assert.ok(modelMenu, 'modelMenu must exist');

  // Z-index: all floating menus must be strictly above panelWrap (10001)
  assert.ok(Number(menu.style.zIndex) > 10001, `menu z-index (${menu.style.zIndex}) must exceed panelWrap (10001)`);
  assert.ok(Number(connectionMenu.style.zIndex) > 10001, `connectionMenu z-index (${connectionMenu.style.zIndex}) must exceed panelWrap (10001)`);
  assert.ok(Number(modelMenu.style.zIndex) > 10001, `modelMenu z-index (${modelMenu.style.zIndex}) must exceed panelWrap (10001)`);

  // Open modelMenu on mobile
  env.nativeBtn.dispatch('click');
  await flush();

  assert.notEqual(modelMenu.style.display, 'none', 'modelMenu should be open');
  assert.equal(modelMenu.style.display, 'flex', 'modelMenu should use flex column layout so list scrolls cleanly');

  const searchInput = modelMenu.children[0].children[0];
  assert.equal(searchInput.focused, 0, 'mobile must not auto-focus search input and trigger keyboard');

  // Simulate mobile virtual keyboard / URL bar height resize (width unchanged)
  env.win.innerHeight = 520;
  env.win.dispatch('resize');
  assert.notEqual(modelMenu.style.display, 'none', 'vertical resize on mobile must not close modelMenu');

  // All 50 models rendered and selectable
  const list = modelMenu.children[1];
  assert.equal(list.children.length, 50);
  list.children[49].dispatch('click');
  assert.equal(env.store.getItem('owv:model:dev:new-abc:opencode'), 'opencode-go/model-49');
  assert.equal(modelMenu.style.display, 'none', 'selecting a model closes modelMenu');
});

test('new conversation uses server-configured default harness and model without hardcoding', async () => {
  const env = setup({
    initialStorage: {
      'owv:harness:dev:last': 'owv',
    },
    defaultsResponse: {
      harness: 'opencode',
      models: {
        opencode: {
          id: 'opencode-go/deepseek-v4.1-flash',
          label: 'OpenCode Go · deepseek-v4.1-flash',
          source: 'plan',
        },
      },
    },
  });
  await flush();

  assert.equal(env.runtime.controls.selected('new-abc'), 'opencode');
  assert.deepEqual({ ...env.runtime.controls.selection('new-abc') }, {
    harness: 'opencode',
    model: 'opencode-go/deepseek-v4.1-flash',
    source: 'plan',
  });
  assert.ok(env.dispatchedEvents.includes('owv:cli-selection'), 'resolving serverDefaults must dispatch owv:cli-selection');
  env.runtime.controls.promoteDraft('saved-chat-1');
  assert.equal(env.store.getItem('owv:harness:dev:saved-chat-1'), 'opencode', 'promoteDraft must pin resolved default harness');
  assert.equal(env.store.getItem('owv:model:dev:saved-chat-1:opencode'), 'opencode-go/deepseek-v4.1-flash', 'promoteDraft must pin resolved default model');
  assert.equal(env.store.getItem('owv:model-source:dev:saved-chat-1:opencode'), 'plan', 'promoteDraft must pin resolved default source');
  // Explicit per-chat selection still overrides defaults
  env.store.setItem('owv:harness:dev:existing-chat', 'claude');
  assert.equal(env.runtime.controls.selected('existing-chat'), 'claude');
});
