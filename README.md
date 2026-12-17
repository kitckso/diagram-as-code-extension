# Diagram as Code

A browser extension that opens PlantUML, Mermaid, and Graphviz diagram links in one unified online editor.

Click a diagram link on any page, open a diagram editor page, or paste diagram code into the popup — the extension routes it to a single editor instead of bouncing between separate PlantUML, Mermaid, and Graphviz sites.

![Popup demo: detected diagram, paste code, and About](assets/popup-demo.gif)

## Where diagrams open

Links are routed to [VPasCode](https://www.vpascode.com/editor/), a unified editor that supports PlantUML, Mermaid, and Graphviz. Routing all diagram types to one place is a deliberate choice: one consistent interface instead of bouncing between separate tools.

### Why VPasCode?

- **All diagram types in one editor** — PlantUML, Mermaid, and Graphviz, plus ECharts and Markmap.
- **More than a renderer** — it is Visual Paradigm's diagram-as-code editor, with built-in AI to generate diagrams from a prompt, modify existing ones with text instructions, translate labels, and fix syntax errors.
- **Free core, premium AI** — core editing and export to SVG, PNG, or PDF are free; the advanced AI features are in premium editions.
- **Edit, not just view** — the extension doesn't just send links to another renderer; it lands you in an editor where AI can help you change the diagram.

## Features

- **Link interception**: clicking a supported diagram link opens it in the editor instead. Toggle on/off from the popup.
- **Page detection**: visiting a diagram editor page (e.g. mermaid.live, mermaid.ai) shows a button in the popup to open that diagram in the editor.
- **Context menu on links**: right-click a supported diagram link and choose **Open diagram in editor**.
- **Selected code**: select PlantUML, Mermaid, or Graphviz source text on any page, right-click, and choose **Open diagram in editor** (the diagram type is auto-detected).
- **Popup paste**: paste diagram code directly into the extension popup and open it in the editor.
- **Supported sources** below, including PlantUML, Mermaid, Graphviz, Kroki, and Gravizo links.

## Supported sources

| Source                             | URL patterns                                                                                                                                                                      |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [PlantUML](https://plantuml.com/)  | `plantuml.com/plantuml/{uml,png,svg,txt,map,...}/<code>`, `editor.plantuml.com/...`, `planttext.com/?text=<code>`, `planttext.com/api/plantuml/...`, `~h<hex>` payloads           |
| [Mermaid](https://mermaid.js.org/) | `mermaid.live` and `mermaid.ai` (`#pako:` / `#base64:`), `mermaidchart.com/play#pako:`, legacy `mermaid-js.github.io/mermaid-live-editor/#/edit/...`, `mermaid.ink/{svg,img}/...` |
| [Graphviz](https://graphviz.org/)  | GraphvizOnline, Edotor, magjac Graphviz Visual Editor, Viz.js, QuickChart, Image-Charts, `graphviz.org`, and other `*graphviz*` hosts/paths                                       |
| [Kroki](https://kroki.io/)         | `kroki.io/{mermaid,plantuml,graphviz}/{svg,png,source}/<payload>`                                                                                                                 |
| [Gravizo](https://g.gravizo.com/)  | `g.gravizo.com/{svg,g}?<source>` (PlantUML and Graphviz)                                                                                                                          |

Links that require fetching external source (PlantUML `proxy?src=`, GraphvizOnline `?url=`) are not intercepted.

Mermaid links store pako/deflate-compressed editor state in the URL fragment; the extension decodes it and re-encodes the source with PlantUML's URL encoding so the editor can load it.

## Privacy

- No accounts, analytics, telemetry, or data collection.
- No remote code or background network requests.
- The only stored setting is the link-intercept toggle, kept in browser sync storage.
- The extension reads diagram links and code locally in order to open the editor when you act on them. Diagram code is passed to VPasCode in the editor URL fragment only when you choose to open a diagram.

The content script runs on all websites (`*://*/*`) to detect and intercept diagram links, so the browser will ask for permission to read and change data on all sites. It only inspects links and acts when you click a supported diagram link. The extension also requests `activeTab`, `contextMenus`, `scripting`, and `storage` permissions for its right-click and popup features. See [PRIVACY.md](PRIVACY.md) for the full privacy policy.

## Install

### From a release (pre-built)

1. Download the zip from the [Releases](https://github.com/kitckso/diagram-as-code-extension/releases) page:
   - `diagram-as-code-extension-<version>-chrome.zip` for Chrome/Chromium/Edge
   - `diagram-as-code-extension-<version>-firefox.zip` for Firefox
2. Unzip the downloaded file.
3. Load it in your browser:
   - **Chrome/Chromium/Edge**: open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, choose **Load unpacked**, and select the unzipped folder.
   - **Firefox**: open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…**, and select `manifest.json` inside the unzipped folder.

### From source

Build the extension with [Development](#development) / [Build](#build) commands, then load `.output/chrome-mv3` (or `.output/firefox-mv2`) the same way.

## Tech

Built with [WXT](https://wxt.dev), React, and Tailwind CSS. Manifest v3, cross-browser (Chrome and Firefox).

## Development

Prerequisites: Node.js 22+ (required by WXT 0.21) and pnpm.

```bash
pnpm install
pnpm dev          # Chrome with hot reload (writes to .output/chrome-mv3-dev)
pnpm dev:firefox  # Firefox with hot reload
```

`pnpm dev` launches WXT in watch mode and opens Chrome automatically with the extension loaded (press `o` + Enter in the terminal to reopen it). `.output/chrome-mv3-dev` can also be loaded manually via `chrome://extensions` → Developer mode → "Load unpacked".

## Build

```bash
pnpm build          # Production build to .output/chrome-mv3
pnpm build:firefox  # Firefox production build
pnpm zip            # Packaged .zip for the Chrome Web Store
pnpm zip:firefox    # Packaged .zip for Firefox add-ons
```

## Project layout

```
entrypoints/        Background script, content script, popup UI (WXT entrypoints)
utils/              URL parsing and tests, PlantUML encoding, storage, messaging
components/         Popup About view and shared UI components
public/             Static assets bundled into the extension
```

## Type checking, formatting, and tests

```bash
pnpm compile       # tsc --noEmit
pnpm format        # prettier --write .
pnpm format:check  # prettier --check .
pnpm test          # vitest run
```

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## Disclaimer

This is an independent project and is not affiliated with or endorsed by VPasCode, PlantUML, Mermaid, Graphviz, Kroki, or the other linked services. All names and trademarks belong to their respective owners.
