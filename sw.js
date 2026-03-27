const CACHE = 'ai-stack-v1';
const PAGES = [
  'index.html',
  'module-01-energy.html','module-02-semiconductors.html','module-03-networking.html',
  'module-04-foundation-models.html','module-05-training-mlops.html','module-06-applications.html',
  'module-07-enterprise-ai.html','module-08-cloud-infrastructure.html',
  'module-09-economics.html','module-10-policy.html',
  'module-1-1-power-hunger.html','module-1-2-power-chain.html','module-1-3-pue.html',
  'module-1-4-cooling.html','module-1-5-nuclear.html','module-1-6-renewables.html','module-1-7-hyperscalers.html',
  'module-2-1-gpu-revolution.html','module-2-2-nvidia-architecture.html','module-2-3-memory-bottleneck.html',
  'module-2-4-competing-chips.html','module-2-5-supply-chain.html','module-2-6-export-controls.html',
  'module-3-1-cluster-architecture.html','module-3-2-infiniband.html','module-3-3-ethernet.html',
  'module-3-4-optical.html','module-3-5-storage.html','module-3-6-networking-investment.html',
  'module-4-1-transformer.html','module-4-2-scaling-laws.html','module-4-3-alignment.html',
  'module-4-4-frontier-labs.html','module-4-5-open-source.html','module-4-6-model-investment.html',
  'module-5-1-distributed-training.html','module-5-2-inference-optimization.html','module-5-3-finetuning.html',
  'module-5-4-mlops.html','module-5-5-evaluation.html','module-5-6-mlops-investment.html',
  'module-6-1-llm-applications.html','module-6-2-agents.html','module-6-3-multimodal.html',
  'module-6-4-coding-ai.html','module-6-5-vertical-ai.html','module-6-6-applications-investment.html',
  'module-7-1-adoption-strategy.html','module-7-2-security-governance.html','module-7-3-platform-landscape.html',
  'module-7-4-build-vs-buy.html','module-7-5-roi-business-case.html','module-7-6-enterprise-investment.html',
  'module-8-1-hyperscaler-race.html','module-8-2-gpu-economics.html','module-8-3-datacenter-architecture.html',
  'module-8-4-cloud-services.html','module-8-5-sovereign-edge.html','module-8-6-infrastructure-investment.html',
  'module-9-1-unit-economics.html','module-9-2-competitive-dynamics.html','module-9-3-business-models.html',
  'module-9-4-hyperscaler-economics.html','module-9-5-startup-financing.html','module-9-6-economics-synthesis.html',
  'module-10-1-regulation.html','module-10-2-geopolitics.html','module-10-3-safety.html',
  'module-10-4-labor.html','module-10-5-scenarios.html','module-10-6-synthesis.html'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PAGES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
