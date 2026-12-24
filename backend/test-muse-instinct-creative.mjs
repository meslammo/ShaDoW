import test from 'node:test';
import assert from 'node:assert/strict';
import { autonomyStatus, classifyAutonomyAction } from './autonomy-governance.mjs';
import { creativeStudioStatus, planCreativeJob } from './creative-studio.mjs';

test('autonomy reports integrations as unavailable until every required secret exists', () => {
  const status = autonomyStatus({});
  assert.equal(status.mode, 'online_first_governed_autonomy');
  assert.equal(status.integrations.cloud_browser.configured, false);
  assert.equal(status.integrations.calendar.configured, false);
});

test('autonomy permits bounded read/planning and gates side effects', () => {
  assert.equal(classifyAutonomyAction('research').decision, 'allow');
  assert.equal(classifyAutonomyAction('email_send').decision, 'approval_required');
  assert.equal(classifyAutonomyAction('git_merge').approval_required, true);
  assert.equal(classifyAutonomyAction('credential_extraction').decision, 'blocked');
  assert.equal(classifyAutonomyAction('unknown_tool').decision, 'deny_unknown');
});

test('creative studio reports provider readiness honestly', () => {
  const status = creativeStudioStatus({ OPENAI_API_KEY: 'test-key' });
  assert.equal(status.providers.openai.configured, true);
  assert.equal(status.engine_status['3d_concept_direction'], 'prompt_and_art_direction_only_no_native_3d_renderer_wired');
});

test('creative brief creates a bounded structured plan without claiming generation', () => {
  const plan = planCreativeJob({ brief: 'Create a modern Arabic brand poster', style: 'brand', format: 'svg', constraints: ['RTL'] });
  assert.equal(plan.schema, 'shadow.creative-job.v1');
  assert.equal(plan.status, 'planned_not_generated');
  assert.match(plan.prompt, /Arabic text/);
  assert.equal(plan.output.format, 'svg');
  assert.throws(() => planCreativeJob({ brief: '' }), /creative_brief_required/);
});
