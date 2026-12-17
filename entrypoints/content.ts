import { parseDiagramUrl, buildEditorUrl, toEditorCode } from '../utils/url-utils';
import { defaultToggles, features } from '../utils/storage';
import { sendMessage } from '../utils/messaging';

export default defineContentScript({
  matches: ['*://*/*'],
  runAt: 'document_idle',
  main() {
    let replaceOnClick = defaultToggles.replaceOnClick;

    features
      .getValue()
      .then((toggles) => {
        replaceOnClick = toggles.replaceOnClick;
      })
      .catch(() => {
        // Keep the default toggle if storage is unavailable.
      });

    features.watch((toggles) => {
      replaceOnClick = toggles.replaceOnClick;
    });

    document.addEventListener(
      'click',
      async (e) => {
        if (!replaceOnClick) return;
        if (e.defaultPrevented) return;
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

        const link = e
          .composedPath()
          .find(
            (node): node is HTMLAnchorElement =>
              node instanceof HTMLAnchorElement && node.hasAttribute('href'),
          );
        if (!link || link.hasAttribute('download')) return;

        const parsed = parseDiagramUrl(link.href);
        if (!parsed) return;

        e.preventDefault();
        try {
          const code = await toEditorCode(parsed);
          await sendMessage('navigateToEditor', {
            url: buildEditorUrl(parsed.type, code),
          });
        } catch (error) {
          console.error('Failed to open diagram in editor', error);
          if (link.target && link.target !== '_self') {
            window.open(link.href, link.target, 'noopener,noreferrer');
          } else {
            window.location.href = link.href;
          }
        }
      },
      true,
    );
  },
});
