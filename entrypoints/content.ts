import { parseDiagramUrl, buildEditorUrl, toEditorCode } from '../utils/url-utils';
import { features } from '../utils/storage';
import { sendMessage } from '../utils/messaging';

export default defineContentScript({
  matches: ['*://*/*'],
  runAt: 'document_idle',
  main() {
    const handled = new WeakSet<HTMLAnchorElement>();
    const addClickHandler = (link: HTMLAnchorElement) => {
      if (handled.has(link)) return;
      const parsed = parseDiagramUrl(link.href);
      if (!parsed) return;
      handled.add(link);

      link.addEventListener(
        'click',
        async (e) => {
          if (e.defaultPrevented) return;
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          if (link.hasAttribute('download')) return;
          e.preventDefault();
          try {
            const toggles = await features.getValue();
            if (!toggles.replaceOnClick) {
              if (link.target && link.target !== '_self') {
                window.open(link.href, link.target, 'noopener,noreferrer');
              } else {
                window.location.href = link.href;
              }
              return;
            }
            const code = await toEditorCode(parsed);
            await sendMessage('navigateToEditor', {
              url: buildEditorUrl(parsed.type, code),
            });
          } catch (error) {
            console.error('Failed to open diagram in editor', error);
            window.location.href = link.href;
          }
        },
        true,
      );
    };

    document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(addClickHandler);

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLAnchorElement && node.href) {
            addClickHandler(node);
          }
          if (node instanceof Element) {
            node.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(addClickHandler);
          }
        });
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
  },
});
