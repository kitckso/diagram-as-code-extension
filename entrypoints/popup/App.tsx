import { useState, useEffect, useRef } from 'react';
import { ArrowRight, Info, Loader2 } from 'lucide-react';
import { features } from '../../utils/storage';
import { encodePlantUml } from '../../utils/plantuml-encode';
import { parseDiagramUrl, toEditorCode, buildEditorUrl } from '../../utils/url-utils';
import type { ParsedDiagramUrl } from '../../utils/url-utils';
import AboutView from '../../components/AboutView';
import ToggleSwitch from '../../components/ToggleSwitch';

type View = 'main' | 'about';
type Tab = 'page' | 'paste';

function App() {
  const [view, setView] = useState<View>('main');
  const [tab, setTab] = useState<Tab>('page');
  const [replaceOnClick, setReplaceOnClick] = useState(true);
  const [diagramCode, setDiagramCode] = useState('');
  const [pageDiagram, setPageDiagram] = useState<ParsedDiagramUrl | null>(null);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState('');
  const iconUrl = browser.runtime.getURL('/icon/128.png');
  const aboutButtonRef = useRef<HTMLButtonElement>(null);
  const aboutHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousViewRef = useRef<View>('main');

  useEffect(() => {
    features.getValue().then((t) => setReplaceOnClick(t.replaceOnClick));
    detectCurrentPageDiagram();
    setVersion(browser.runtime.getManifest().version);
  }, []);

  useEffect(() => {
    if (view === 'about') {
      aboutHeadingRef.current?.focus({ preventScroll: true });
    } else if (previousViewRef.current === 'about') {
      aboutButtonRef.current?.focus({ preventScroll: true });
    }
    previousViewRef.current = view;
  }, [view]);

  async function detectCurrentPageDiagram() {
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
      if (!tab?.url) return;
      const parsed = parseDiagramUrl(tab.url);
      if (parsed) {
        setPageDiagram(parsed);
      }
    } catch {
      // popup may not have tab access on some pages
    }
  }

  async function openCurrentPageInEditor() {
    if (!pageDiagram) return;
    setConverting(true);
    setError(null);
    try {
      const code = await toEditorCode(pageDiagram);
      await browser.tabs.create({ url: buildEditorUrl(pageDiagram.type, code) });
    } catch (err) {
      console.error('Failed to open detected diagram', err);
      setError('Could not open this diagram.');
    } finally {
      setConverting(false);
    }
  }

  async function updateToggle(value: boolean) {
    setReplaceOnClick(value);
    await features.setValue({ replaceOnClick: value });
  }

  async function openDiagram() {
    if (!diagramCode.trim()) return;
    setError(null);
    try {
      const encoded = encodePlantUml(diagramCode);
      await browser.tabs.create({ url: buildEditorUrl('auto', encoded) });
    } catch (err) {
      console.error('Failed to open pasted diagram', err);
      setError('Could not open this diagram.');
    }
  }

  return (
    <div className="w-80 overflow-hidden">
      <div
        className={`flex w-[640px] transition-transform duration-300 ease-out motion-reduce:transition-none ${
          view === 'about' ? '-translate-x-80' : 'translate-x-0'
        }`}
      >
        <div className="w-80 shrink-0" inert={view !== 'main'} aria-hidden={view !== 'main'}>
          <div className="flex min-h-[430px] w-80 flex-col bg-orange-50/60 font-sans text-slate-800">
            <header className="flex items-center gap-3 px-4 pt-4 pb-3">
              <img src={iconUrl} alt="" className="h-9 w-9" aria-hidden="true" />
              <div className="flex-1">
                <h1 className="text-sm font-semibold text-slate-900">Diagram as Code</h1>
                <p className="text-[11px] text-slate-500">PlantUML · Mermaid · Graphviz</p>
              </div>
              <button
                ref={aboutButtonRef}
                type="button"
                onClick={() => setView('about')}
                aria-label="About"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-orange-200 bg-white text-slate-500 transition-colors duration-150 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-1 motion-reduce:transition-none"
              >
                <Info className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="mx-3 grid grid-cols-2 gap-1 rounded-2xl bg-orange-100/70 p-1">
              <button
                type="button"
                onClick={() => setTab('page')}
                className={`rounded-xl py-1.5 text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  tab === 'page'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                From page
              </button>
              <button
                type="button"
                onClick={() => setTab('paste')}
                className={`rounded-xl py-1.5 text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  tab === 'paste'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Paste code
              </button>
            </div>

            <div className="flex flex-1 flex-col p-3">
              {tab === 'page' ? (
                pageDiagram ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-orange-200 bg-white p-4 text-center">
                    <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-700">
                      {pageDiagram.type}
                    </span>
                    <div className="mt-3 line-clamp-2 max-w-full break-all font-mono text-[10px] text-slate-400">
                      {pageDiagram.originalUrl}
                    </div>
                    {error && (
                      <p role="alert" className="mt-2 text-[11px] text-red-600">
                        {error}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={openCurrentPageInEditor}
                      disabled={converting}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 motion-reduce:transition-none"
                    >
                      {converting ? (
                        <Loader2
                          className="h-4 w-4 animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : (
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      )}
                      {converting ? 'Opening…' : 'Open diagram'}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-orange-200 p-6 text-center text-xs text-slate-400">
                    <p>No diagram found on this page.</p>
                    <button
                      type="button"
                      onClick={() => setTab('paste')}
                      className="mt-2 font-medium text-orange-600 hover:text-orange-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                    >
                      Paste code instead
                    </button>
                  </div>
                )
              ) : (
                <div className="flex flex-1 flex-col gap-2">
                  <label htmlFor="code-input" className="sr-only">
                    Paste diagram code
                  </label>
                  <textarea
                    id="code-input"
                    rows={6}
                    spellCheck={false}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    value={diagramCode}
                    onChange={(e) => setDiagramCode(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                        e.preventDefault();
                        void openDiagram();
                      }
                    }}
                    placeholder={'graph TD\n  A --> B'}
                    className="w-full flex-1 resize-none rounded-2xl border border-orange-200 bg-white px-3 py-2 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 motion-reduce:transition-none"
                  />
                  {error && (
                    <p role="alert" className="text-[11px] text-red-600">
                      {error}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={!diagramCode.trim()}
                    onClick={openDiagram}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 motion-reduce:transition-none"
                  >
                    Open diagram
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="mx-3 mb-3 flex items-center justify-between rounded-2xl border border-orange-200 bg-white px-3 py-2">
              <span className="text-xs text-slate-600">Replace links on click</span>
              <ToggleSwitch
                checked={replaceOnClick}
                onChange={updateToggle}
                label="Replace links on click"
              />
            </div>
          </div>
        </div>
        <div className="w-80 shrink-0" inert={view !== 'about'} aria-hidden={view !== 'about'}>
          <AboutView
            version={version}
            onBack={() => setView('main')}
            headingRef={aboutHeadingRef}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
