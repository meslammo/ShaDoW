// Read-only provider model discovery. It never changes configured production models.
const PROVIDERS = Object.freeze({
  openai: { key: 'OPENAI_API_KEY', url: 'https://api.openai.com/v1/models', headers: key => ({ Authorization: 'Bearer ' + key }) },
  deepseek: { key: 'DEEPSEEK_API_KEY', url: 'https://api.deepseek.com/models', headers: key => ({ Authorization: 'Bearer ' + key }) },
  anthropic: { key: 'ANTHROPIC_API_KEY', url: 'https://api.anthropic.com/v1/models', headers: key => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01' }) },
  gemini: { key: 'GEMINI_API_KEY', url: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', headers: key => ({ 'x-goog-api-key': key }) },
});

function modelIds(provider, payload) {
  const items = Array.isArray(payload?.data) ? payload.data
    : Array.isArray(payload?.models) ? payload.models : [];
  return items.map(item => {
    const raw = String(item?.id || item?.name || '').trim();
    return provider === 'gemini' ? raw.replace(/^models\//, '') : raw;
  }).filter(Boolean).slice(0, 250);
}

export async function discoverProviderModels({ env = process.env, fetchImpl = fetch, timeoutMs = 12000 } = {}) {
  const results = {};
  await Promise.all(Object.entries(PROVIDERS).map(async ([name, config]) => {
    const key = String(env[config.key] || '').trim();
    if (!key) {
      results[name] = { status: 'not_configured', models: [] };
      return;
    }
    try {
      const response = await fetchImpl(config.url, {
        headers: config.headers(key),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        results[name] = { status: 'upstream_error', http_status: response.status, models: [] };
        return;
      }
      results[name] = { status: 'discovered', count: modelIds(name, payload).length, models: modelIds(name, payload) };
    } catch (error) {
      results[name] = {
        status: 'unreachable',
        error: String(error?.name || 'provider_unreachable').slice(0, 80),
        models: [],
      };
    }
  }));
  return {
    schema: 'shadow.provider-model-catalog.v1',
    mode: 'read_only_discovery',
    discovered_at: new Date().toISOString(),
    providers: results,
    safety: 'Discovery is informational. Model selection changes require compatibility tests and an approved release.',
  };
}
