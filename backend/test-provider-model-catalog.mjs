import test from 'node:test';
import assert from 'node:assert/strict';
import { discoverProviderModels } from './provider-model-catalog.mjs';

test('catalog reports missing credentials without network calls', async () => {
  let calls = 0;
  const result = await discoverProviderModels({ env: {}, fetchImpl: async () => { calls++; throw new Error('unexpected'); } });
  assert.equal(calls, 0);
  assert.equal(result.providers.openai.status, 'not_configured');
  assert.equal(result.mode, 'read_only_discovery');
});

test('catalog discovers and normalizes provider model identifiers', async () => {
  const result = await discoverProviderModels({
    env: { OPENAI_API_KEY: 'test', GEMINI_API_KEY: 'test' },
    fetchImpl: async url => ({
      ok: true,
      json: async () => url.includes('generativelanguage')
        ? { models: [{ name: 'models/gemini-test' }] }
        : { data: [{ id: 'gpt-test' }] },
    }),
  });
  assert.deepEqual(result.providers.openai.models, ['gpt-test']);
  assert.deepEqual(result.providers.gemini.models, ['gemini-test']);
  assert.equal(result.providers.deepseek.status, 'not_configured');
});

test('catalog sanitizes provider failures and never exposes credentials', async () => {
  const result = await discoverProviderModels({
    env: { ANTHROPIC_API_KEY: 'do-not-leak' },
    fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'secret detail' } }) }),
  });
  assert.equal(result.providers.anthropic.status, 'upstream_error');
  assert.equal(JSON.stringify(result).includes('do-not-leak'), false);
  assert.equal(JSON.stringify(result).includes('secret detail'), false);
});
