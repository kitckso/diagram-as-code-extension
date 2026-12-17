import { encodePlantUml } from './plantuml-encode';

export type DiagramType = 'plantuml' | 'mermaid' | 'graphviz';

export interface ParsedDiagramUrl {
  type: DiagramType;
  code: string;
  originalUrl: string;
  encoding?: 'plantuml' | 'pako' | 'base64' | 'kroki' | 'plain';
}

const PLANTUML_FORMATS = new Set([
  'uml',
  'png',
  'svg',
  'txt',
  'pdf',
  'eps',
  'latex',
  'map',
  'check',
  'braille',
  'xmi',
  'scxml',
]);

function parseUrl(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function base64UrlToBytes(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binaryStr = atob(padded);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlToText(input: string): string {
  return new TextDecoder().decode(base64UrlToBytes(input));
}

async function inflateBase64Url(input: string): Promise<string> {
  const bytes = base64UrlToBytes(input);
  const ds = new DecompressionStream('deflate');
  const writer = ds.writable.getWriter();
  await writer.write(bytes as unknown as BufferSource);
  await writer.close();

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let totalLength = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    totalLength += value.length;
  }

  const decompressed = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    decompressed.set(chunk, offset);
    offset += chunk.length;
  }

  return new TextDecoder().decode(decompressed);
}

function decodeHexUtf8(hex: string): string | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}

function isGraphvizSource(text: string): boolean {
  return /^\s*(?:strict\s+)?(?:di)?graph\b/i.test(text) || /^\s*subgraph\b/i.test(text);
}

function isPlantUmlSource(text: string): boolean {
  return /^\s*@start/i.test(text) || /@enduml\s*$/i.test(text);
}

function makePlantUmlParsed(code: string, originalUrl: string): ParsedDiagramUrl | null {
  if (!code) return null;
  if (code.startsWith('~h')) {
    const decoded = decodeHexUtf8(code.slice(2));
    if (decoded !== null) {
      return { type: 'plantuml', code: decoded, originalUrl, encoding: 'plain' };
    }
  }
  return { type: 'plantuml', code, originalUrl, encoding: 'plantuml' };
}

function parseGravizoUrl(url: URL): ParsedDiagramUrl | null {
  if (url.hostname.toLowerCase() !== 'g.gravizo.com') return null;
  const segment = url.pathname.split('/').filter(Boolean)[0]?.toLowerCase();
  if (segment !== 'svg' && segment !== 'g') return null;
  if (!url.search) return null;
  const source = safeDecodeURIComponent(url.search.slice(1));
  if (isPlantUmlSource(source)) {
    return {
      type: 'plantuml',
      code: source.replace(/;/g, '\n'),
      originalUrl: url.href,
      encoding: 'plain',
    };
  }
  if (isGraphvizSource(source)) {
    return {
      type: 'graphviz',
      code: source,
      originalUrl: url.href,
      encoding: 'plain',
    };
  }
  return null;
}

function parsePlantUmlUrl(url: string): ParsedDiagramUrl | null {
  const u = parseUrl(url);
  if (!u) return null;
  const host = u.hostname.toLowerCase();

  if (host === 'g.gravizo.com') return parseGravizoUrl(u);

  if (host === 'planttext.com' || host === 'www.planttext.com') {
    const text = u.searchParams.get('text');
    if (text) return makePlantUmlParsed(text, url);

    const segments = u.pathname.split('/').filter(Boolean);
    let i = 0;
    if (segments[0]?.toLowerCase() === 'api') i = 1;
    if (segments[i]?.toLowerCase() !== 'plantuml') return null;
    const format = segments[i + 1]?.toLowerCase();
    const rawCode = segments[i + 2];
    const code = rawCode ? safeDecodeURIComponent(rawCode) : undefined;
    if (!format || !PLANTUML_FORMATS.has(format) || !code) return null;
    return makePlantUmlParsed(code, url);
  }

  if (host !== 'plantuml.com' && !host.endsWith('.plantuml.com')) return null;

  const segments = u.pathname.split('/').filter(Boolean);
  const formatIndex = segments[0]?.toLowerCase() === 'plantuml' ? 1 : 0;
  const format = segments[formatIndex]?.toLowerCase();
  const rawCode = segments[formatIndex + 1];
  const code = rawCode ? safeDecodeURIComponent(rawCode) : undefined;
  if (!format || !PLANTUML_FORMATS.has(format) || !code) return null;
  return makePlantUmlParsed(code, url);
}

function parseMermaidPayload(payload: string, originalUrl: string): ParsedDiagramUrl | null {
  if (!payload) return null;
  if (payload.startsWith('pako:')) {
    return { type: 'mermaid', code: payload.slice(5), originalUrl, encoding: 'pako' };
  }
  if (payload.startsWith('base64:')) {
    return { type: 'mermaid', code: payload.slice(7), originalUrl, encoding: 'base64' };
  }
  return null;
}

function parseMermaidHash(hash: string, originalUrl: string): ParsedDiagramUrl | null {
  const withPrefix = parseMermaidPayload(hash.slice(1), originalUrl);
  if (withPrefix) return withPrefix;
  const legacy = hash.match(/^#\/(?:edit|view)\/(.+)/);
  if (legacy?.[1]) {
    const code = safeDecodeURIComponent(legacy[1]);
    if (code) {
      return { type: 'mermaid', code, originalUrl, encoding: 'base64' };
    }
  }
  return null;
}

function parseMermaidUrl(url: string): ParsedDiagramUrl | null {
  const u = parseUrl(url);
  if (!u) return null;
  const host = u.hostname.toLowerCase();

  const liveHosts = [
    'mermaid.live',
    'www.mermaid.live',
    'mermaid.ai',
    'www.mermaid.ai',
    'mermaidchart.com',
    'www.mermaidchart.com',
  ];
  if (liveHosts.includes(host)) {
    return parseMermaidHash(u.hash, url);
  }

  if (host === 'mermaid-js.github.io' && u.pathname.startsWith('/mermaid-live-editor')) {
    return parseMermaidHash(u.hash, url);
  }

  if (host === 'mermaid.ink' || host === 'www.mermaid.ink') {
    const segments = u.pathname.split('/').filter(Boolean);
    const format = segments[0]?.toLowerCase();
    if (!format || !['svg', 'img', 'png'].includes(format)) return null;
    const payload = safeDecodeURIComponent(segments.slice(1).join('/'));
    if (!payload) return null;
    const prefixed = parseMermaidPayload(payload, url);
    if (prefixed) return prefixed;
    return { type: 'mermaid', code: payload, originalUrl: url, encoding: 'base64' };
  }

  return null;
}

function hasGraphvizSegment(value: string): boolean {
  return value
    .toLowerCase()
    .split(/[./-]/)
    .some((label) => label.includes('graphviz'));
}

function hasGvChartType(value: string): boolean {
  return value === 'gv' || value.startsWith('gv:');
}

function parseGraphvizUrl(url: string): ParsedDiagramUrl | null {
  const u = parseUrl(url);
  if (!u) return null;
  const host = u.hostname.toLowerCase();
  const path = u.pathname;

  const plain = (code: string | null): ParsedDiagramUrl | null =>
    code ? { type: 'graphviz', code, originalUrl: url, encoding: 'plain' } : null;

  if (host === 'g.gravizo.com') return parseGravizoUrl(u);

  if (host === 'edotor.net') {
    return plain(safeDecodeURIComponent(u.hash.slice(1)));
  }

  if (host === 'magjac.com' && path.startsWith('/graphviz-visual-editor')) {
    return plain(u.searchParams.get('dot'));
  }

  if (host === 'viz-js.com') {
    const dot = u.searchParams.get('dot');
    return dot ? { type: 'graphviz', code: dot, originalUrl: url, encoding: 'base64' } : null;
  }

  if (host === 'quickchart.io' || host === 'www.quickchart.io') {
    if (path.startsWith('/graphviz')) {
      return plain(u.searchParams.get('graph'));
    }
    if (path.startsWith('/chart')) {
      const cht = u.searchParams.get('cht') ?? '';
      if (hasGvChartType(cht)) return plain(u.searchParams.get('chl'));
    }
    return null;
  }

  if (host === 'image-charts.com' || host === 'www.image-charts.com') {
    const cht = u.searchParams.get('cht') ?? '';
    if (hasGvChartType(cht)) return plain(u.searchParams.get('chl'));
    return null;
  }

  if (hasGraphvizSegment(host) || hasGraphvizSegment(path)) {
    const code = u.hash.slice(1);
    if (!code) return null;
    return {
      type: 'graphviz',
      code: safeDecodeURIComponent(code),
      originalUrl: url,
      encoding: 'plain',
    };
  }

  return null;
}

function parseKrokiUrl(url: string): ParsedDiagramUrl | null {
  const u = parseUrl(url);
  if (!u || u.hostname.toLowerCase() !== 'kroki.io') return null;
  const segments = u.pathname.split('/').filter(Boolean);
  const type = segments[0]?.toLowerCase();
  if (type !== 'mermaid' && type !== 'plantuml' && type !== 'graphviz') {
    return null;
  }
  if (segments.length < 3) return null;
  const payload = segments.slice(2).join('/');
  if (!payload) return null;
  return { type, code: payload, originalUrl: url, encoding: 'kroki' };
}

export function parseDiagramUrl(url: string): ParsedDiagramUrl | null {
  return (
    parseKrokiUrl(url) ?? parsePlantUmlUrl(url) ?? parseMermaidUrl(url) ?? parseGraphvizUrl(url)
  );
}

export type EditorType = DiagramType | 'auto';

export function buildEditorUrl(type: EditorType, code: string): string {
  return `https://www.vpascode.com/editor/#${type}:${code}`;
}

function extractMermaidSource(payload: string): string {
  try {
    const parsed = JSON.parse(payload);
    if (parsed && typeof parsed.code === 'string') return parsed.code;
  } catch {
    // Not JSON state, payload is the source itself.
  }
  return payload;
}

export async function toEditorCode(parsed: ParsedDiagramUrl): Promise<string> {
  if (parsed.encoding === 'kroki') {
    const source = await inflateBase64Url(parsed.code);
    return encodePlantUml(source);
  }

  if (parsed.type === 'plantuml') {
    if (parsed.encoding === 'plain') return encodePlantUml(parsed.code);
    return parsed.code;
  }

  if (parsed.type === 'mermaid') {
    let payload = parsed.code;
    if (parsed.encoding === 'pako') {
      payload = await inflateBase64Url(parsed.code);
    } else if (parsed.encoding === 'base64') {
      payload = decodeBase64UrlToText(parsed.code);
    }
    return encodePlantUml(extractMermaidSource(payload));
  }

  if (parsed.encoding === 'base64') {
    return encodePlantUml(decodeBase64UrlToText(parsed.code));
  }
  return encodePlantUml(parsed.code);
}
