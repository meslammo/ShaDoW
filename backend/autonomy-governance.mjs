/**
 * SHADOW autonomy capability and governance contract.
 * This module reports real integrations and classifies proposed actions.
 * It does not claim that unavailable browser/desktop/background workers exist.
 */
const CONNECTORS = Object.freeze({
  cloud_browser: ['SHADOW_BROWSER_URL', 'SHADOW_BROWSER_TOKEN'],
  cloud_computer: ['SHADOW_COMPUTER_URL', 'SHADOW_COMPUTER_TOKEN'],
  background_worker: ['SHADOW_WORKER_URL', 'SHADOW_WORKER_TOKEN'],
  notifications: ['SHADOW_NOTIFICATION_URL', 'SHADOW_NOTIFICATION_TOKEN'],
  calendar: ['SHADOW_CALENDAR_CLIENT_ID', 'SHADOW_CALENDAR_CLIENT_SECRET'],
  email: ['SHADOW_EMAIL_CLIENT_ID', 'SHADOW_EMAIL_CLIENT_SECRET'],
});

const AUTOMATIC = new Set(['chat', 'web_search', 'web_fetch', 'research', 'plan', 'read_file', 'memory_search', 'creative_plan']);
const APPROVAL = new Set(['send_message', 'email_send', 'calendar_write', 'file_write', 'file_delete', 'device_action', 'publish', 'deploy', 'git_push', 'git_merge', 'purchase', 'payment', 'transfer']);
const BLOCKED = new Set(['credential_extraction', 'secret_disclosure', 'security_bypass', 'unapproved_surveillance']);

export function autonomyStatus(env = process.env) {
  const integrations = Object.fromEntries(Object.entries(CONNECTORS).map(([name, keys]) => [
    name, { configured: keys.every(key => Boolean(String(env[key] || '').trim())), required_env: keys }
  ]));
  return {
    mode: 'online_first_governed_autonomy',
    architecture: '12-Core -> Unified150Orchestrator',
    autonomous_actions: [...AUTOMATIC],
    approval_required_actions: [...APPROVAL],
    blocked_actions: [...BLOCKED],
    integrations,
    limitations: [
      'A configured URL and token do not prove the remote integration is healthy; each connector requires a live health check.',
      'Cloud browser, computer-use, background workers, email and calendar are unavailable until their adapters are implemented and configured.',
      'Planning output is not execution evidence or user authorization.'
    ]
  };
}

export function classifyAutonomyAction(action) {
  const name = String(action || '').trim().toLowerCase();
  if (BLOCKED.has(name)) return { action: name, decision: 'blocked', approval_required: false, reason: 'policy_blocked' };
  if (APPROVAL.has(name)) return { action: name, decision: 'approval_required', approval_required: true, reason: 'external_or_high_impact_side_effect' };
  if (AUTOMATIC.has(name)) return { action: name, decision: 'allow', approval_required: false, reason: 'bounded_read_or_planning_action' };
  return { action: name || null, decision: 'deny_unknown', approval_required: true, reason: 'capability_not_registered' };
}
