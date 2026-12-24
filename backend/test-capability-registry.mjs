import test from 'node:test';
import assert from 'node:assert/strict';
import { capabilityInventory, classifyCapabilityTask, routeCapabilityTask } from './capability-registry.mjs';

const providers = {
  openai: { configured: true, model: 'test-openai' },
  anthropic: { configured: true, model: 'test-claude' },
  gemini: { configured: true, model: 'test-gemini' },
  deepseek: { configured: true, model: 'test-deepseek' },
  mistral: { configured: false },
  xai: { configured: false },
};

test('task classification separates music, image, voice, code and planning', () => {
  assert.equal(classifyCapabilityTask('عايز أعمل أغنية'), 'music');
  assert.equal(classifyCapabilityTask('صمم صورة إعلانية'), 'image');
  assert.equal(classifyCapabilityTask('استمع للتسجيل واكتب الكلام'), 'speech_input');
  assert.equal(classifyCapabilityTask('ابني تطبيق أندرويد'), 'coding');
  assert.equal(classifyCapabilityTask('اعمل خطة للمشروع'), 'reasoning');
});

test('routing chooses a configured specialist without claiming unsupported engines', () => {
  assert.equal(routeCapabilityTask('حلل المشكلة وخطط', { providers }).route, 'deepseek');
  assert.equal(routeCapabilityTask('راجع الكود', { providers }).route, 'anthropic');
  assert.equal(routeCapabilityTask('اعمل أغنية', { providers }).status, 'not_integrated');
  assert.equal(routeCapabilityTask('اعمل مجسم 3D', { providers }).status, 'not_integrated');
});

test('media routes reflect actual credentials and endpoint availability', () => {
  const inventory = capabilityInventory({ providers, env: { OPENAI_API_KEY: 'x', GEMINI_API_KEY: 'y' } });
  assert.equal(inventory.tasks.image.status, 'configured_route');
  assert.equal(inventory.tasks.image_edit.status, 'configured_route');
  assert.equal(inventory.tasks.video.status, 'configured_route');
  assert.equal(inventory.tasks.music.status, 'not_integrated');
  assert.equal(inventory.tasks.three_d.status, 'not_integrated');
});

test('missing credentials fail closed', () => {
  const route = routeCapabilityTask('صمم صورة', { providers: {}, env: {} });
  assert.equal(route.status, 'not_configured');
  assert.equal(route.route, null);
});
