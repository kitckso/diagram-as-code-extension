import { parseDiagramUrl, buildEditorUrl, toEditorCode } from '../utils/url-utils';
import { encodePlantUml } from '../utils/plantuml-encode';
import { onMessage } from '../utils/messaging';

function createContextMenus() {
  browser.contextMenus.removeAll(() => {
    browser.contextMenus.create({
      id: 'open-diagram-link',
      title: 'Open diagram in editor',
      contexts: ['link'],
      targetUrlPatterns: [
        '*://*.plantuml.com/*',
        '*://plantuml.com/*',
        '*://*.planttext.com/*',
        '*://planttext.com/*',
        '*://mermaid.live/*',
        '*://*.mermaid.live/*',
        '*://mermaid.ai/*',
        '*://*.mermaid.ai/*',
        '*://*.mermaidchart.com/*',
        '*://*.mermaid.ink/*',
        '*://mermaid-js.github.io/*',
        '*://kroki.io/*',
        '*://edotor.net/*',
        '*://magjac.com/*',
        '*://viz-js.com/*',
        '*://quickchart.io/*',
        '*://image-charts.com/*',
        '*://g.gravizo.com/*',
        '*://graphviz.org/*',
        '*://*.graphviz.org/*',
        '*://dreampuf.github.io/GraphvizOnline/*',
        '*://*/*graphviz*',
      ],
    });

    browser.contextMenus.create({
      id: 'open-diagram-selection',
      title: 'Open diagram in editor',
      contexts: ['selection'],
    });
  });
}

export default defineBackground(() => {
  onMessage('navigateToEditor', async ({ data }) => {
    if (!data.url.startsWith('https://www.vpascode.com/editor/')) {
      return { success: false };
    }
    await browser.tabs.create({ url: data.url });
    return { success: true };
  });

  browser.runtime.onInstalled.addListener(() => createContextMenus());
  browser.runtime.onStartup.addListener(() => createContextMenus());

  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    try {
      if (!tab?.id) return;

      if (info.menuItemId === 'open-diagram-link') {
        const parsed = parseDiagramUrl(info.linkUrl ?? '');
        if (parsed) {
          const code = await toEditorCode(parsed);
          await browser.tabs.create({ url: buildEditorUrl(parsed.type, code) });
        }
      } else if (info.menuItemId === 'open-diagram-selection') {
        const [result] = await browser.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => window.getSelection()?.toString() || '',
        });
        const text = result?.result;
        if (text) {
          const code = encodePlantUml(text);
          await browser.tabs.create({ url: buildEditorUrl('auto', code) });
        }
      }
    } catch (error) {
      console.error('Failed to open diagram in editor', error);
    }
  });
});
