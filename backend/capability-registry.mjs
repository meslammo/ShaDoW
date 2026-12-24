// MOD-124: truthful capability inventory and task-to-engine routing.
const TASKS = Object.freeze({
  conversation: { label: 'conversation', candidates: ['openai','anthropic','gemini','deepseek','mistral','xai'], mode: 'unified_chat_agent' },
  reasoning: { label: 'reasoning_and_planning', candidates: ['deepseek','anthropic','openai','gemini','mistral','xai'], mode: 'unified_chat_agent' },
  coding: { label: 'coding_and_app_development', candidates: ['anthropic','deepseek','openai','gemini','xai','mistral'], mode: 'unified_chat_agent_with_registered_tools' },
  website: { label: 'website_design_and_build', candidates: ['anthropic','openai','gemini','deepseek','xai'], mode: 'development_agent_and_workspace' },
  image: { label: 'image_generation_and_design', candidates: [], mode: 'existing_image_generation_routes', endpoint: '/v1/images' },
  image_edit: { label: 'image_editing', candidates: [], mode: 'existing_image_edit_route', endpoint: '/v1/images/edits' },
  video: { label: 'video_generation', candidates: [], mode: 'existing_gemini_video_route', endpoint: '/v1/videos' },
  speech_output: { label: 'speech_synthesis', candidates: [], mode: 'existing_speech_route', endpoint: '/v1/speech' },
  speech_input: { label: 'speech_transcription', candidates: [], mode: 'existing_transcription_route', endpoint: '/v1/transcribe' },
  music: { label: 'music_and_song_generation', candidates: [], mode: 'not_integrated' },
  three_d: { label: 'native_3d_creation', candidates: [], mode: 'not_integrated' },
});

const PATTERNS = [
  ['music', /(اغنية|أغنية|موسيقى|لحن|تلحين|غناء|song|music|soundtrack)/i],
  ['three_d', /(3d|ثلاثي الأبعاد|مجسم|modeling|render)/i],
  ['image_edit', /(عدّل الصورة|تعديل صورة|edit image|image edit|remove background)/i],
  ['image', /(صمم صورة|تصميم صورة|اعمل صورة|توليد صورة|image generation|poster|logo|illustration)/i],
  ['video', /(فيديو|video|animation|تحريك)/i],
  ['speech_input', /(استمع|اسمع|حول الصوت لنص|تفريغ صوت|transcribe|speech to text)/i],
  ['speech_output', /(اتكلم بصوت|انطق|اقرأ بصوت|تحويل النص لصوت|text to speech|speak aloud)/i],
  ['website', /(موقع|website|web app|landing page)/i],
  ['coding', /(تطبيق|app|برمج|كود|code|github|repo|debug|build|apk)/i],
  ['reasoning', /(خطط|خطة|حلل|حلّل|استراتيجية|reason|plan|analy[sz]e)/i],
];
const TEXT_PROVIDERS = new Set(['openai','anthropic','gemini','deepseek','mistral','xai']);

export function classifyCapabilityTask(input = '') {
  const value = String(input || '').trim();
  for (const [task, pattern] of PATTERNS) if (pattern.test(value)) return task;
  return 'conversation';
}

export function capabilityInventory({ providers = {}, env = {} } = {}) {
  const configured = name => Boolean(providers?.[name]?.configured);
  const imageOpenAI = Boolean(String(env.OPENAI_API_KEY || '').trim());
  const imageGemini = Boolean(String(env.GEMINI_API_KEY || '').trim());
  const imagePollinations = Boolean(String(env.POLLINATIONS_API_KEY || '').trim());
  const tasks = {};
  for (const [key, item] of Object.entries(TASKS)) {
    let ready = false;
    let engines = [];
    if (item.candidates.length) {
      engines = item.candidates.filter(configured);
      ready = engines.length > 0;
    } else if (key === 'image') {
      ready = imageOpenAI || imageGemini || imagePollinations;
      engines = [imageOpenAI && 'openai', imageGemini && 'gemini', imagePollinations && 'pollinations'].filter(Boolean);
    } else if (key === 'image_edit') {
      ready = imageOpenAI;
      engines = imageOpenAI ? ['openai'] : [];
    } else if (key === 'video') {
      ready = imageGemini;
      engines = imageGemini ? ['gemini'] : [];
    } else if (key === 'speech_output') {
      ready = imageOpenAI || imageGemini;
      engines = [imageOpenAI && 'openai', imageGemini && 'gemini'].filter(Boolean);
    } else if (key === 'speech_input') {
      ready = imageOpenAI || imageGemini;
      engines = [imageOpenAI && 'openai', imageGemini && 'gemini'].filter(Boolean);
    }
    tasks[key] = {
      label: item.label,
      status: ready ? 'configured_route' : item.mode === 'not_integrated' ? 'not_integrated' : 'not_configured',
      mode: item.mode,
      endpoint: item.endpoint || null,
      configured_engines: engines,
      candidates: item.candidates,
    };
  }
  return {
    schema: 'shadow.capability-inventory.v1',
    architecture: '12-Core -> Unified150Orchestrator',
    providers: Object.fromEntries(['openai','anthropic','gemini','deepseek','mistral','xai'].map(name => [name, {
      configured: configured(name),
      model: providers?.[name]?.model || null,
    }])),
    tasks,
    limitations: [
      'Configured credentials are not proof of a successful live provider call.',
      'Music generation and native 3D authoring have no integrated engine in this backend.',
      'Website/app execution depends on the existing development agent and its configured tools.',
      'Provider model discovery and automatic upgrades require a separate authenticated catalog/check process; this inventory does not silently change deployed models.',
    ],
  };
}

export function routeCapabilityTask(input, { providers = {}, env = {} } = {}) {
  const task = TASKS[classifyCapabilityTask(input)];
  const inventory = capabilityInventory({ providers, env });
  const key = Object.keys(TASKS).find(name => TASKS[name] === task);
  const status = inventory.tasks[key];
  if (status.status !== 'configured_route') {
    return { task: key, status: status.status, route: null, endpoint: status.endpoint, reason: 'no_integrated_configured_engine' };
  }
  if (task.candidates.length) {
    const provider = task.candidates.find(name => providers?.[name]?.configured);
    return { task: key, status: 'routable', route: provider, model: providers[provider]?.model || null, mode: task.mode };
  }
  return { task: key, status: 'routable', route: status.configured_engines[0], endpoint: task.endpoint, mode: task.mode };
}
