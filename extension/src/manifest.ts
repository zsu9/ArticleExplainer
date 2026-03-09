import { defineManifest } from '@crxjs/vite-plugin';

export default defineManifest({
  manifest_version: 3,
  name: 'Article Explainer',
  description: 'Summarize articles in Chinese and explain highlighted text in simple Chinese.',
  version: '0.1.0',
  action: {
    default_title: 'Article Explainer',
    default_popup: 'src/popup.html'
  },
  permissions: ['activeTab', 'scripting'],
  host_permissions: ['http://localhost:3001/*'],
  background: {
    service_worker: 'src/background.ts',
    type: 'module'
  },
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['src/content.ts'],
      run_at: 'document_idle'
    }
  ]
});
