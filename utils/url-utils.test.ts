import { describe, it, expect } from 'vitest';
import { deflateSync } from 'node:zlib';
import { decode as plantumlDecode } from 'plantuml-encoder';
import { parseDiagramUrl, toEditorCode, buildEditorUrl } from './url-utils';

describe('parseDiagramUrl', () => {
  it('ignores non-diagram URLs that only mention diagram hosts or keywords', () => {
    expect(parseDiagramUrl('https://www.google.com/search?q=graphviz#foo')).toBeNull();
    expect(
      parseDiagramUrl(
        'https://example.com/?next=https://www.plantuml.com/plantuml/uml/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9DpBYSaZDIm5A0m00',
      ),
    ).toBeNull();
    expect(parseDiagramUrl('https://notmermaid.live/edit#pako:abc')).toBeNull();
  });

  it('does not throw on malformed percent-encoding in a graphviz fragment', () => {
    const parsed = parseDiagramUrl('https://example.com/graphviz#%E0%A4%A');
    expect(parsed?.type).toBe('graphviz');
    expect(parsed?.code).toBe('%E0%A4%A');
  });

  it('detects PlantUML URLs across hosts and formats', () => {
    const cases = [
      ['https://www.plantuml.com/plantuml/uml/SoWkIImgAStDuNBA', 'SoWkIImgAStDuNBA'],
      ['https://www.plantuml.com/plantuml/svg/SoWkIImgAStDuNBA', 'SoWkIImgAStDuNBA'],
      ['https://plantuml.com/plantuml/png/SoWkIImgAStDuNBA', 'SoWkIImgAStDuNBA'],
      [
        'https://editor.plantuml.com/uml/SoWkIImgAStDuNBCoKnELT2rKt3AJrAmKiX8pSd9vt98pKi1IG80',
        'SoWkIImgAStDuNBCoKnELT2rKt3AJrAmKiX8pSd9vt98pKi1IG80',
      ],
    ] as const;
    for (const [url, code] of cases) {
      expect(parseDiagramUrl(url)).toMatchObject({ type: 'plantuml', code });
    }
  });

  it('detects Mermaid URLs on mermaid.live and mermaid.ai', () => {
    expect(parseDiagramUrl('https://mermaid.live/edit#pako:eNpabc')).toMatchObject({
      type: 'mermaid',
      code: 'eNpabc',
    });
    expect(parseDiagramUrl('https://mermaid.ai/live/edit#pako:eNpdef')).toMatchObject({
      type: 'mermaid',
      code: 'eNpdef',
    });
  });

  it('detects GraphvizOnline URLs and decodes the fragment', () => {
    expect(
      parseDiagramUrl(
        'https://dreampuf.github.io/GraphvizOnline/?engine=dot#digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
      ),
    ).toMatchObject({ type: 'graphviz', code: 'digraph G {\n  A -> B\n}' });
  });
});

describe('buildEditorUrl', () => {
  it('points at the editor endpoint with the given diagram type', () => {
    expect(buildEditorUrl('plantuml', 'SoWkIImg')).toBe(
      'https://www.vpascode.com/editor/#plantuml:SoWkIImg',
    );
    expect(buildEditorUrl('mermaid', 'NP9DJz')).toBe(
      'https://www.vpascode.com/editor/#mermaid:NP9DJz',
    );
    expect(buildEditorUrl('graphviz', 'IybCBq')).toBe(
      'https://www.vpascode.com/editor/#graphviz:IybCBq',
    );
  });

  it('supports auto type for unknown diagram source', () => {
    expect(buildEditorUrl('auto', 'graph TD')).toBe(
      'https://www.vpascode.com/editor/#auto:graph TD',
    );
  });
});

describe('toEditorCode', () => {
  it('passes PlantUML codes through unchanged', async () => {
    const parsed = parseDiagramUrl('https://editor.plantuml.com/uml/SoWkIImgAStDuNBC')!;
    expect(await toEditorCode(parsed)).toBe('SoWkIImgAStDuNBC');
  });

  it('decodes Mermaid pako data and re-encodes it as PlantUML', async () => {
    const source = 'graph TD\n  A --> B';
    const pako = deflateSync(Buffer.from(source)).toString('base64url');
    const parsed = parseDiagramUrl(`https://mermaid.live/edit#pako:${pako}`)!;
    const code = await toEditorCode(parsed);
    expect(plantumlDecode(code)).toBe(source);
  });

  it('encodes Graphviz source as PlantUML', async () => {
    const source = 'digraph G {\n  A -> B\n}';
    const parsed = parseDiagramUrl(
      `https://dreampuf.github.io/GraphvizOnline/#${encodeURIComponent(source)}`,
    )!;
    const code = await toEditorCode(parsed);
    expect(plantumlDecode(code)).toBe(source);
  });

  it('rejects malformed compressed Mermaid payloads', async () => {
    const invalidBase64 = parseDiagramUrl('https://mermaid.live/edit#pako:!!!not-base64!!!')!;
    await expect(toEditorCode(invalidBase64)).rejects.toThrow();

    const invalidDeflate = parseDiagramUrl(
      `https://mermaid.live/edit#pako:${Buffer.from('not deflate data').toString('base64url')}`,
    )!;
    await expect(toEditorCode(invalidDeflate)).rejects.toThrow();
  });

  it('rejects malformed base64 and Kroki payloads', async () => {
    const badMermaidBase64 = parseDiagramUrl('https://mermaid.live/edit#base64:!!!not-base64!!!')!;
    await expect(toEditorCode(badMermaidBase64)).rejects.toThrow();

    const badKroki = parseDiagramUrl('https://kroki.io/mermaid/svg/!!!not-base64!!!')!;
    await expect(toEditorCode(badKroki)).rejects.toThrow();
  });
});
