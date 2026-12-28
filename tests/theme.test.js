'use strict';

// Run from the project folder with: node --test tests/theme.test.js
// Uses only Node.js built-ins. It runs the inline script from index.html and script.js
// against a fake page. It does not check layout, colours or a real browser.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const source = fs.readFileSync(path.join(root, 'script.js'), 'utf8');

const inline = html.match(/<script>([\s\S]*?)<\/script>/);

const KEY = 'alex-sample-portfolio-theme';

function denied() {
  throw new Error('SecurityError');
}

function fakeStorage(initial) {
  const data = new Map(initial === undefined ? [] : [[KEY, initial]]);
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

function makeButton() {
  const listeners = [];
  return {
    hidden: true,
    textContent: 'Dark mode',
    addEventListener(type, fn) {
      if (type === 'click') listeners.push(fn);
    },
    click() {
      listeners.forEach((fn) => fn({ type: 'click' }));
    },
  };
}

// Opens the page: the head script runs first, then the deferred script.js.
function openPage({ storage = fakeStorage(), blocked = false, hasButton = true } = {}) {
  const attrs = {};
  const button = hasButton ? makeButton() : null;
  const sandbox = {
    document: {
      documentElement: {
        getAttribute: (name) => (name in attrs ? attrs[name] : null),
        setAttribute: (name, value) => {
          attrs[name] = String(value);
        },
      },
      getElementById: (id) => (id === 'theme-toggle' ? button : null),
    },
    // A device set to dark: the page must not follow it.
    matchMedia: () => ({ matches: true }),
  };
  Object.defineProperty(sandbox, 'localStorage', { get: blocked ? denied : () => storage });
  vm.createContext(sandbox);
  vm.runInContext(inline[1], sandbox);
  const restored = attrs['data-theme'];
  vm.runInContext(source, sandbox);
  return {
    button,
    storage,
    restored,
    isDark: () => attrs['data-theme'] === 'dark',
  };
}

function assertLook(page, dark) {
  assert.equal(page.isDark(), dark);
  assert.equal(page.button.textContent, dark ? 'Light mode' : 'Dark mode');
}

test('the restore script is in the head, before the stylesheet', () => {
  assert.ok(inline);
  assert.ok(inline.index < html.indexOf('<link rel="stylesheet"'));
  assert.ok(inline.index < html.indexOf('</head>'));
});

test('the button is hidden in the HTML', () => {
  assert.match(html, /<button type="button"[^>]*id="theme-toggle" hidden>/);
});

test('a first visit is light and the button is revealed', () => {
  const page = openPage();
  assert.equal(page.button.hidden, false);
  assertLook(page, false);
  assert.equal(page.storage.data.size, 0);
});

test('a saved dark choice is restored before script.js runs, with the matching label', () => {
  const page = openPage({ storage: fakeStorage('dark') });
  assert.equal(page.restored, 'dark');
  assertLook(page, true);
});

test('a saved light choice opens light', () => {
  assertLook(openPage({ storage: fakeStorage('light') }), false);
});

test('any saved value other than exactly dark opens light', () => {
  for (const value of ['Dark', ' dark', 'blue', '']) {
    assertLook(openPage({ storage: fakeStorage(value) }), false);
  }
});

test('a press switches to dark and remembers it for the next visit', () => {
  const page = openPage();
  page.button.click();
  assertLook(page, true);
  assert.equal(page.storage.data.get(KEY), 'dark');
  assertLook(openPage({ storage: page.storage }), true);
});

test('a rapid double press ends light, with the label and saved value in step', () => {
  const page = openPage();
  page.button.click();
  page.button.click();
  assertLook(page, false);
  assert.equal(page.storage.data.get(KEY), 'light');
});

test('light chosen after dark is what the next visit shows', () => {
  const storage = fakeStorage('dark');
  openPage({ storage }).button.click();
  assert.equal(storage.data.get(KEY), 'light');
  assertLook(openPage({ storage }), false);
});

function assertSwitchesForThisVisit(page) {
  assert.equal(page.button.hidden, false);
  assertLook(page, false);
  page.button.click();
  assertLook(page, true);
  page.button.click();
  assertLook(page, false);
}

test('storage that throws on access still allows switching', () => {
  assertSwitchesForThisVisit(openPage({ blocked: true }));
});

test('storage that throws on read opens light and still allows switching', () => {
  const storage = fakeStorage('dark');
  storage.getItem = denied;
  assertSwitchesForThisVisit(openPage({ storage }));
});

test('storage that throws on write still allows switching', () => {
  const storage = fakeStorage();
  storage.setItem = denied;
  assertSwitchesForThisVisit(openPage({ storage }));
});

test('a missing button raises no error', () => {
  assert.doesNotThrow(() => openPage({ hasButton: false }));
});
