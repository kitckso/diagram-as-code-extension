import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: ({ browser }) => ({
    name: 'Diagram as Code',
    description: 'Open PlantUML, Mermaid, and Graphviz diagrams in a unified online editor',
    permissions: ['activeTab', 'contextMenus', 'scripting', 'storage'],
    action: {},
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'diagram-as-code@kitckso.github.io',
          data_collection_permissions: {
            required: ['none'],
          },
        },
      },
    }),
  }),
});
