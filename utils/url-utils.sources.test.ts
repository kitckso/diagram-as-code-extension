import { describe, it, expect } from 'vitest';
import { decode as plantumlDecode } from 'plantuml-encoder';
import { parseDiagramUrl, toEditorCode, buildEditorUrl } from './url-utils';

const MERMAID_SOURCE = 'graph TD\n  A --> B';
const PLANTUML_SOURCE = '@startuml\nBob -> Alice : hello\n@enduml';
const PLANTUML_BARE_SOURCE = 'Bob -> Alice : hello';
const GRAPHVIZ_SOURCE = 'digraph G {\n  A -> B\n}';

const mermaidLinks = [
  'https://mermaid.live/edit#pako:eNoljDsKgDAQBa-yvFovkEJQvIGW2yxm_YCJEjaFiHc3Yje8ecyN6fAKhyXJudLYcyRqqa4b6lAhaAqy-eLvTzBs1aAMV9DrLHk3BsenXCXbMVxxgrOUtUI-vZj2m5Ry-MfnBVLCI8o',
  'https://mermaid.live/view#pako:eNoljDsKgDAQBa-yvFovkEJQvIGW2yxm_YCJEjaFiHc3Yje8ecyN6fAKhyXJudLYcyRqqa4b6lAhaAqy-eLvTzBs1aAMV9DrLHk3BsenXCXbMVxxgrOUtUI-vZj2m5Ry-MfnBVLCI8o',
  'https://mermaid.live/edit#base64:eyJjb2RlIjoiZ3JhcGggVERcbiAgQSAtLT4gQiIsIm1lcm1haWQiOiJ7XG4gIFwidGhlbWVcIjogXCJkZWZhdWx0XCJcbn0iLCJhdXRvU3luYyI6dHJ1ZSwidXBkYXRlRGlhZ3JhbSI6dHJ1ZX0',
  'https://mermaid.live/view#base64:eyJjb2RlIjoiZ3JhcGggVERcbiAgQSAtLT4gQiIsIm1lcm1haWQiOiJ7XG4gIFwidGhlbWVcIjogXCJkZWZhdWx0XCJcbn0iLCJhdXRvU3luYyI6dHJ1ZSwidXBkYXRlRGlhZ3JhbSI6dHJ1ZX0',
  'https://www.mermaidchart.com/play#pako:eNqrVkrOT0lVslJKL0osyFAIcYnJU1BwVNDVtVNwUqoFAI9_CIU',
  'https://mermaid-js.github.io/mermaid-live-editor/#/edit/eyJjb2RlIjoiZ3JhcGggVERcbiAgQSAtLT4gQiIsIm1lcm1haWQiOiJ7XG4gIFwidGhlbWVcIjogXCJkZWZhdWx0XCJcbn0iLCJhdXRvU3luYyI6dHJ1ZSwidXBkYXRlRGlhZ3JhbSI6dHJ1ZX0',
  'https://mermaid-js.github.io/mermaid-live-editor/#/view/eyJjb2RlIjoiZ3JhcGggVERcbiAgQSAtLT4gQiIsIm1lcm1haWQiOiJ7XG4gIFwidGhlbWVcIjogXCJkZWZhdWx0XCJcbn0iLCJhdXRvU3luYyI6dHJ1ZSwidXBkYXRlRGlhZ3JhbSI6dHJ1ZX0',
  'https://mermaid.ink/svg/pako:eNoljDsKgDAQBa-yvFovkEJQvIGW2yxm_YCJEjaFiHc3Yje8ecyN6fAKhyXJudLYcyRqqa4b6lAhaAqy-eLvTzBs1aAMV9DrLHk3BsenXCXbMVxxgrOUtUI-vZj2m5Ry-MfnBVLCI8o',
  'https://mermaid.ink/svg/base64:eyJjb2RlIjoiZ3JhcGggVERcbiAgQSAtLT4gQiJ9',
  'https://mermaid.ink/svg/eyJjb2RlIjoiZ3JhcGggVERcbiAgQSAtLT4gQiJ9',
  'https://mermaid.ink/svg/Z3JhcGggVEQKICBBIC0tPiBC',
  'https://mermaid.ink/img/pako:eNoljDsKgDAQBa-yvFovkEJQvIGW2yxm_YCJEjaFiHc3Yje8ecyN6fAKhyXJudLYcyRqqa4b6lAhaAqy-eLvTzBs1aAMV9DrLHk3BsenXCXbMVxxgrOUtUI-vZj2m5Ry-MfnBVLCI8o?type=png',
  'https://kroki.io/mermaid/svg/eNpLL0osyFAIceFSUHBU0NW1U3ACADGKBHA',
  'https://kroki.io/mermaid/png/eNpLL0osyFAIceFSUHBU0NW1U3ACADGKBHA',
  'https://kroki.io/mermaid/source/eNpLL0osyFAIceFSUHBU0NW1U3ACADGKBHA',
] as const;

const plantumlLinks = [
  'https://www.plantuml.com/plantuml/uml/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.plantuml.com/plantuml/uml/SyfFKj2rKt3CoKnELR1Io4ZDoSa70000',
  'https://editor.plantuml.com/uml/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.planttext.com/?text=SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.plantuml.com/plantuml/png/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.plantuml.com/plantuml/svg/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.plantuml.com/plantuml/txt/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.plantuml.com/plantuml/map/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.planttext.com/api/plantuml/png/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.planttext.com/api/plantuml/svg/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.planttext.com/plantuml/png/SoWkIImgAStDuNBAJrBGjLDmpCbCJbMmKiX8pSd9vt98pKi1IW80',
  'https://www.plantuml.com/plantuml/uml/~h407374617274756d6c0a426f62202d3e20416c696365203a2068656c6c6f0a40656e64756d6c',
  'https://www.plantuml.com/plantuml/svg/~h407374617274756d6c0a426f62202d3e20416c696365203a2068656c6c6f0a40656e64756d6c',
  'https://kroki.io/plantuml/svg/eNpzKC5JLCopzc3hcspPUtC1U3DMyUxOVbBSyEjNycnnckjNSwFKAgD4CQzA',
  'https://kroki.io/plantuml/png/eNpzKC5JLCopzc3hcspPUtC1U3DMyUxOVbBSyEjNycnnckjNSwFKAgD4CQzA',
  'https://kroki.io/plantuml/source/eNpzKC5JLCopzc3hcspPUtC1U3DMyUxOVbBSyEjNycnnckjNSwFKAgD4CQzA',
  'https://g.gravizo.com/svg?%40startuml%3BBob%20-%3E%20Alice%20%3A%20hello%3B%40enduml',
] as const;

const graphvizLinks = [
  'https://edotor.net/?engine=dot#digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://edotor.net/?engine=neato#digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://dreampuf.github.io/GraphvizOnline/#digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://dreampuf.github.io/GraphvizOnline/?engine=neato#digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://dreampuf.github.io/GraphvizOnline/?presentation#digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://magjac.com/graphviz-visual-editor/?dot=digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://viz-js.com/?dot=ZGlncmFwaCBHIHsKICBBIC0-IEIKfQ',
  'https://quickchart.io/graphviz?graph=digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D&format=svg&engine=dot',
  'https://quickchart.io/graphviz?graph=digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D&format=png&engine=neato',
  'https://quickchart.io/chart?cht=gv&chl=digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://quickchart.io/chart?cht=gv:neato&chl=digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://image-charts.com/chart?cht=gv&chl=digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://image-charts.com/chart?cht=gv:circo&chl=digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://g.gravizo.com/svg?digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://g.gravizo.com/g?digraph%20G%20%7B%0A%20%20A%20-%3E%20B%0A%7D',
  'https://kroki.io/graphviz/svg/eNpLyUwvSizIUHBXqOZSUHBU0LVTcOKqBQBNhgXh',
  'https://kroki.io/graphviz/png/eNpLyUwvSizIUHBXqOZSUHBU0LVTcOKqBQBNhgXh',
  'https://kroki.io/graphviz/source/eNpLyUwvSizIUHBXqOZSUHBU0LVTcOKqBQBNhgXh',
] as const;

async function expectLink(url: string, type: string, expectedSource: string) {
  const parsed = parseDiagramUrl(url);
  expect(parsed, url).not.toBeNull();
  expect(parsed!.type, url).toBe(type);
  const code = await toEditorCode(parsed!);
  expect(plantumlDecode(code), url).toBe(expectedSource);
  expect(buildEditorUrl(parsed!.type, code), url).toBe(
    `https://www.vpascode.com/editor/#${type}:${code}`,
  );
}

describe('sample diagram links from all source families', () => {
  it.each(mermaidLinks)('Mermaid: %s', async (url) => {
    await expectLink(url, 'mermaid', MERMAID_SOURCE);
  });

  it.each(plantumlLinks)('PlantUML: %s', async (url) => {
    const expected = url.includes('SyfFKj2rKt3CoKnELR1Io4ZDoSa70000')
      ? PLANTUML_BARE_SOURCE
      : PLANTUML_SOURCE;
    await expectLink(url, 'plantuml', expected);
  });

  it.each(graphvizLinks)('Graphviz: %s', async (url) => {
    await expectLink(url, 'graphviz', GRAPHVIZ_SOURCE);
  });
});
