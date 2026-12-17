import type { RefObject } from 'react';
import { ArrowLeft } from 'lucide-react';

export interface AboutViewProps {
  version: string;
  onBack: () => void;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

const SOURCES = [
  { name: 'PlantUML', url: 'https://plantuml.com/' },
  { name: 'Mermaid', url: 'https://mermaid.js.org/' },
  { name: 'Graphviz', url: 'https://graphviz.org/' },
  { name: 'Kroki', url: 'https://kroki.io/' },
];

export default function AboutView({ version, onBack, headingRef }: AboutViewProps) {
  const iconUrl = browser.runtime.getURL('/icon/128.png');

  return (
    <div className="flex min-h-[430px] w-80 flex-col bg-white font-sans text-slate-800">
      <div className="flex flex-col items-center gap-1 px-4 pt-5 pb-4">
        <img src={iconUrl} alt="" className="h-12 w-12" aria-hidden="true" />
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-1 text-sm font-semibold text-slate-900 focus:outline-none"
        >
          Diagram as Code
        </h1>
        <p className="max-w-[260px] text-center text-xs leading-snug text-slate-500">
          Open PlantUML, Mermaid, and Graphviz diagrams in a single online editor.
        </p>
        <span className="mt-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
          version {version || '…'}
        </span>
      </div>

      <div className="flex flex-col gap-2 px-3">
        <div className="rounded-2xl bg-slate-50 px-4 py-3">
          <div className="text-sm font-medium text-slate-800">Where diagrams open</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Diagrams open in VPasCode (
            <button
              type="button"
              onClick={() => browser.tabs.create({ url: 'https://www.vpascode.com/editor/' })}
              className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              vpascode.com
            </button>
            ), Visual Paradigm's diagram-as-code editor. It handles PlantUML, Mermaid, and Graphviz
            (plus ECharts and Markmap) in one place, with built-in AI to generate, modify,
            translate, and fix diagrams. Core editing and SVG/PNG/PDF export are free; advanced AI
            features are premium.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 px-4 py-3">
          <div className="text-sm font-medium text-slate-800">Supported sources</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SOURCES.map((source) => (
              <button
                key={source.name}
                type="button"
                onClick={() => browser.tabs.create({ url: source.url })}
                className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200 transition-colors duration-150 hover:text-orange-600 hover:ring-orange-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 motion-reduce:transition-none"
              >
                {source.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="mx-auto mt-auto mb-3 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 motion-reduce:transition-none"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back
      </button>
    </div>
  );
}
