'use strict';

// Run from the project folder with: node --test tests/copy-email.test.js
// Uses only Node.js built-ins. It checks the logic of script.js with a fake page and fake timers.
// It does not check layout or a real browser.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');

const COPIED = 'Email address copied';
const FAILED = 'Could not copy. Please select the address and copy it.';

function makeElement(attrs) {
  return {
    attrs,
    hidden: attrs.hidden === true,
    textContent: '',
    listeners: {},
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null;
    },
    addEventListener(type, fn) {
      (this.listeners[type] = this.listeners[type] || []).push(fn);
    },
    click() {
      (this.listeners.click || []).forEach((fn) => fn({ type: 'click' }));
    },
  };
}

function fakeTimers() {
  let nextId = 1;
  const pending = new Map();
  return {
    setTimeout(fn) {
      const id = nextId++;
      pending.set(id, fn);
      return id;
    },
    clearTimeout(id) {
      pending.delete(id);
    },
    // Lets the visitor wait long enough for every pending message timer to run.
    runAll() {
      for (const [id, fn] of [...pending]) {
        if (pending.has(id)) {
          pending.delete(id);
          fn();
        }
      }
    },
    count() {
      return pending.size;
    },
  };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function flush() {
  return new Promise((resolve) => setImmediate(resolve));
}

// Builds the page parts that script.js uses, then runs the script in a separate context.
function loadPage({ clipboard, hasClipboard = true, linkHref = 'mailto:hello@example.com' } = {}) {
  const elements = {
    'contact-email': makeElement({ href: linkHref }),
    'copy-email': makeElement({ hidden: true }),
    'copy-status': makeElement({}),
  };
  const timers = fakeTimers();
  const calls = [];
  const navigatorObj = {};
  if (hasClipboard) {
    navigatorObj.clipboard = clipboard || {
      writeText(text) {
        calls.push(text);
        return Promise.resolve();
      },
    };
  }
  const sandbox = {
    document: { getElementById: (id) => elements[id] || null },
    navigator: navigatorObj,
    setTimeout: timers.setTimeout,
    clearTimeout: timers.clearTimeout,
  };
  vm.runInNewContext(source, sandbox);
  return {
    link: elements['contact-email'],
    button: elements['copy-email'],
    status: elements['copy-status'],
    timers,
    calls,
  };
}

test('reveals the button and leaves the message empty at load', () => {
  const page = loadPage();
  assert.equal(page.button.hidden, false);
  assert.equal(page.status.textContent, '');
});

test('copies the address from the mailto link without the label', async () => {
  const page = loadPage();
  page.button.click();
  await flush();
  assert.deepEqual(page.calls, ['hello@example.com']);
});

test('shows the copied message only after the write resolves, then clears it after the timer', async () => {
  const write = deferred();
  const page = loadPage({ clipboard: { writeText: () => write.promise } });
  page.button.click();
  assert.equal(page.status.textContent, '');
  write.resolve();
  await flush();
  assert.equal(page.status.textContent, COPIED);
  page.timers.runAll();
  assert.equal(page.status.textContent, '');
});

test('a rejected write shows the failure message and it stays until the next press', async () => {
  const page = loadPage({
    clipboard: { writeText: () => Promise.reject(new Error('denied')) },
  });
  page.button.click();
  await flush();
  assert.equal(page.status.textContent, FAILED);
  assert.equal(page.timers.count(), 0);
  page.timers.runAll();
  assert.equal(page.status.textContent, FAILED);
});

test('a missing navigator.clipboard shows the failure message, never the success message', () => {
  const page = loadPage({ hasClipboard: false });
  page.button.click();
  assert.equal(page.status.textContent, FAILED);
});

test('a write that throws synchronously shows the failure message', () => {
  const page = loadPage({
    clipboard: {
      writeText() {
        throw new Error('boom');
      },
    },
  });
  page.button.click();
  assert.equal(page.status.textContent, FAILED);
});

test('a write that does not return a promise never shows the success message', () => {
  const page = loadPage({ clipboard: { writeText: () => undefined } });
  page.button.click();
  assert.equal(page.status.textContent, FAILED);
});

test('a new press empties the old message before the new write finishes', async () => {
  const second = deferred();
  const queue = [Promise.resolve(), second.promise];
  const page = loadPage({ clipboard: { writeText: () => queue.shift() } });

  page.button.click();
  await flush();
  assert.equal(page.status.textContent, COPIED);

  page.button.click();
  assert.equal(page.status.textContent, '');

  second.resolve();
  await flush();
  assert.equal(page.status.textContent, COPIED);
});

test('an older press cancels the old timer and a late older result cannot change a newer message', async () => {
  const d1 = deferred();
  const d2 = deferred();
  const queue = [d1, d2];
  const page = loadPage({ clipboard: { writeText: () => queue.shift().promise } });

  // Press 1 succeeds and schedules a clear.
  page.button.click();
  d1.resolve();
  await flush();
  assert.equal(page.status.textContent, COPIED);
  assert.equal(page.timers.count(), 1);

  // Press 2 starts: the old timer is cancelled and the message is emptied.
  page.button.click();
  assert.equal(page.status.textContent, '');
  assert.equal(page.timers.count(), 0);

  // Press 2 succeeds: a new timer is set.
  d2.resolve();
  await flush();
  assert.equal(page.status.textContent, COPIED);
  assert.equal(page.timers.count(), 1);
});

test('a late failure from an older press does not replace a newer success', async () => {
  const d1 = deferred();
  const d2 = deferred();
  const queue = [d1, d2];
  const page = loadPage({ clipboard: { writeText: () => queue.shift().promise } });

  page.button.click(); // press 1, still pending
  page.button.click(); // press 2, still pending
  d2.resolve();
  await flush();
  assert.equal(page.status.textContent, COPIED);

  d1.reject(new Error('late'));
  await flush();
  assert.equal(page.status.textContent, COPIED);
});

test('a late success from an older press does not replace a newer failure', async () => {
  const d1 = deferred();
  const d2 = deferred();
  const queue = [d1, d2];
  const page = loadPage({ clipboard: { writeText: () => queue.shift().promise } });

  page.button.click();
  page.button.click();
  d2.reject(new Error('denied'));
  await flush();
  assert.equal(page.status.textContent, FAILED);

  d1.resolve();
  await flush();
  assert.equal(page.status.textContent, FAILED);
});

test('does nothing when the expected elements are missing', () => {
  const sandbox = {
    document: { getElementById: () => null },
    navigator: {},
    setTimeout,
    clearTimeout,
  };
  assert.doesNotThrow(() => vm.runInNewContext(source, sandbox));
});
