# Privacy Policy

**Diagram as Code** is a browser extension that opens PlantUML, Mermaid, and Graphviz diagram links in the VPasCode online editor.

## Data collection

- No accounts, analytics, telemetry, or tracking.
- No personal data is collected, stored, or sold by the extension.
- No remote code is loaded, and the extension makes no background network requests.

## Data stored

- The only stored setting is the **Replace links on click** toggle, saved in browser sync storage (`storage.sync`). If browser sync is enabled, the browser may sync that setting across your devices; it is not sent to the developer.

## Page access

- The content script runs on all websites (`*://*/*`) solely to detect links to supported diagram services and intercept clicks on them when the toggle is enabled. It only inspects links and acts when you click a supported diagram link.
- When you use the **Open diagram in editor** right-click action on selected text, the extension reads the selected text from the active tab. This processing happens locally in your browser.
- When you choose to open a diagram, its source code is placed in the URL fragment of the editor link (`https://www.vpascode.com/editor/#...`) and opened in a browser tab. VPasCode is a third-party website with its own privacy policy. No diagram data is sent anywhere else.

## Permissions

| Permission              | Why it is used                                                                  |
| ----------------------- | ------------------------------------------------------------------------------- |
| `activeTab`             | Read the active tab URL so the popup can detect a diagram on the current page.  |
| `contextMenus`          | Add **Open diagram in editor** right-click actions for links and selected code. |
| `scripting`             | Read selected text from the page when using the right-click action.             |
| `storage`               | Store the link-intercept toggle in browser sync storage.                        |
| Host access (`*://*/*`) | Run the content script that detects and intercepts supported diagram links.     |

## Contact

Questions about privacy can be raised via [GitHub Issues](https://github.com/kitckso/diagram-as-code-extension/issues).
