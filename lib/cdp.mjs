// Minimal Chrome DevTools Protocol client. Used for the GHL builder: its editor lives in a cross-site
// iframe (page-builder.leadconnectorhq.com) that Playwright does not pick up when it attaches to an
// already-open Chrome, but Chrome lists it as its own debug target, so we talk to it directly.
import { createRequire } from 'node:module';
import path from 'node:path';

function wsClass() {
  if (globalThis.WebSocket) return globalThis.WebSocket; // Node 22+
  const req = createRequire(import.meta.url);
  const dir = path.dirname(req.resolve('playwright-core/package.json'));
  return req(path.join(dir, 'lib', 'utilsBundle.js')).ws; // Node 18/20: the ws copy inside Playwright
}

export async function cdpTargets(port) {
  const res = await fetch(`http://127.0.0.1:${port}/json/list`);
  if (!res.ok) throw new Error('debug port answered ' + res.status);
  return res.json();
}

export function cdpConnect(wsUrl) {
  const WS = wsClass();
  const ws = new WS(wsUrl);
  let id = 0;
  const pending = new Map(), handlers = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { ok, ko } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? ko(new Error(msg.error.message)) : ok(msg.result);
    } else if (msg.method) for (const fn of handlers.get(msg.method) || []) fn(msg.params);
  });
  const closed = new Promise((r) => ws.addEventListener('close', r));
  closed.then(() => { for (const { ko } of pending.values()) ko(new Error('Target page, frame or browser was closed')); pending.clear(); });
  return new Promise((resolve, reject) => {
    ws.addEventListener('error', () => reject(new Error('could not connect to ' + wsUrl)));
    ws.addEventListener('open', () => resolve({
      send: (method, params = {}) => new Promise((ok, ko) => { const i = ++id; pending.set(i, { ok, ko }); ws.send(JSON.stringify({ id: i, method, params })); }),
      on: (method, fn) => { if (!handlers.has(method)) handlers.set(method, []); handlers.get(method).push(fn); },
      close: () => { try { ws.close(); } catch {} },
      closed,
    }));
  });
}

/** Turns a RemoteObject from a console event into a plain value (objects via JSON). */
export async function remoteValue(s, o) {
  if (!o) return undefined;
  if ('value' in o) return o.value;
  if (o.type === 'undefined') return undefined;
  if (o.objectId) {
    try { const r = await s.send('Runtime.callFunctionOn', { objectId: o.objectId, functionDeclaration: 'function(){ try { return JSON.parse(JSON.stringify(this)); } catch { return String(this); } }', returnByValue: true }); return r.result.value; }
    catch {}
  }
  return o.description;
}
