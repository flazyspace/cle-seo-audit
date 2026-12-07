// Bing Webmaster Tools API (read-only), API key from Bing Webmaster > Settings > API access.
// Responses are saved raw; field names differ between methods, so summaries are best-effort.
export function bingClient(apiKey, siteUrl) {
  const base = (process.env.BING_API_BASE || 'https://ssl.bing.com/webmaster/api.svc/json').replace(/\/$/, '');
  return async function call(method, params = {}) {
    const q = new URLSearchParams({ siteUrl, ...params, apikey: apiKey });
    const res = await fetch(`${base}/${method}?${q}`, { headers: { accept: 'application/json' } });
    const text = await res.text(); let j; try { j = JSON.parse(text); } catch { j = { raw: text.slice(0, 500) }; }
    if (!res.ok) throw new Error(`${res.status} ${method}: ${(j.Message || j.raw || '').toString().slice(0, 200)}`);
    return j.d !== undefined ? j.d : j;
  };
}
