'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const ARTIFACT_TYPES = [
  { id: 'project-charter', name: 'Project Charter', icon: '📋', desc: 'Full project charter with scope, RACI, risks', time: '~20s' },
  { id: 'kpi-framework', name: 'KPI Framework', icon: '📊', desc: 'Strategic & operational KPIs with targets', time: '~20s' },
  { id: 'data-specification', name: 'Data Specification', icon: '🗄️', desc: 'Data model, field specs, quality rules', time: '~25s' },
  { id: 'stakeholder-deck', name: 'Stakeholder Deck Outline', icon: '📽️', desc: 'Slide-by-slide deck with talking points', time: '~20s' },
  { id: 'data-dictionary', name: 'Data Dictionary', icon: '📖', desc: 'Comprehensive field definitions & metadata', time: '~25s' },
  { id: 'migration-plan', name: 'Migration Plan', icon: '🔄', desc: 'Step-by-step data migration strategy', time: '~25s' },
  { id: 'requirements-doc', name: 'Requirements Document', icon: '📝', desc: 'Functional & non-functional requirements', time: '~20s' },
];

const EXAMPLE_PROJECTS = [
  {
    name: 'Customer 360 Data Platform',
    context: 'Building a unified customer data platform consolidating data from Salesforce CRM, Shopify e-commerce, Zendesk support tickets, and Google Analytics. Goal: single source of truth for customer interactions across 50K+ customers. Stakeholders: VP Marketing (Sarah Chen), Head of Sales (Tom Rivera), CTO (Alex Kim), Data Engineering Lead (Priya Patel). Timeline: 6 months starting Q2 2026. Tech stack: Snowflake data warehouse, dbt for transformations, Fivetran for ingestion, Looker for BI. Budget: $200K. Team: 2 data engineers, 1 analytics engineer, 1 PM. Key challenge: Salesforce and Shopify use different customer IDs. Must comply with GDPR for EU customers.',
    artifact: 'Project Charter',
  },
  {
    name: 'E-Commerce Analytics Dashboard',
    context: 'Creating a comprehensive analytics dashboard for RetailCo, an online retail company doing $50M ARR with 200K monthly active customers. Data sources: Shopify (orders, products, customers), Google Ads ($500K/month spend), Facebook Ads ($200K/month), Stripe (payments, subscriptions). Key stakeholders: CEO (wants weekly P&L view), Head of Growth (needs CAC and ROAS by channel), Finance Director (needs cash flow and forecasting). Target: reduce time-to-insight from 3 days to real-time. Using Looker on BigQuery. Team: 1 analytics engineer, 1 BI developer. Budget: $80K.',
    artifact: 'KPI Framework',
  },
  {
    name: 'Legacy ERP to Cloud Migration',
    context: 'Migrating from on-premise SAP ERP (ECC 6.0) to Oracle Cloud ERP. 15 years of transactional data (~500GB across 400 tables). 200 active users across finance (80), procurement (60), and operations (60). Zero tolerance for data loss on financial records (SOX compliance). Maximum cutover window: 72 hours. Parallel run required for 2 pay cycles. Source: SQL Server 2016. Target: Oracle Autonomous Database. Budget: $500K for data migration component. Project sponsor: CFO (Maria Lopez). Technical lead: James Wright (15 years SAP experience). Go-live target: January 2027.',
    artifact: 'Migration Plan',
  },
];

interface HistoryEntry {
  id: string;
  projectName: string;
  artifactType: string;
  content: string;
  context: string;
  timestamp: string;
  wordCount: number;
}

export default function ToolPage() {
  const [projectName, setProjectName] = useState('');
  const [context, setContext] = useState('');
  const [artifactType, setArtifactType] = useState(ARTIFACT_TYPES[0].name);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState('');
  const [generationTime, setGenerationTime] = useState(0);
  const [feedbackGiven, setFeedbackGiven] = useState<'up' | 'down' | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('datapm-history-v2');
    if (saved) {
      try { setHistory(JSON.parse(saved)); } catch {}
    }
  }, []);

  // Keyboard shortcut: Cmd/Ctrl + Enter to generate
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const saveToHistory = (entry: HistoryEntry) => {
    const updated = [entry, ...history].slice(0, 50);
    setHistory(updated);
    localStorage.setItem('datapm-history-v2', JSON.stringify(updated));
  };

  const loadExample = (ex: typeof EXAMPLE_PROJECTS[0]) => {
    setProjectName(ex.name);
    setContext(ex.context);
    setArtifactType(ex.artifact);
    setResult('');
    setError('');
    setFeedbackGiven(null);
  };

  const handleGenerate = useCallback(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!projectName || !context) return;
    if (context.length < 50) {
      setError('Please provide at least 50 characters of context for meaningful output.');
      return;
    }
    setLoading(true);
    setResult('');
    setError('');
    setFeedbackGiven(null);
    const startTime = Date.now();
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectName, context, artifactType }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult(data.content);
      const genTime = Math.round((Date.now() - startTime) / 1000);
      setGenerationTime(genTime);
      const wc = data.content.split(/\s+/).length;
      saveToHistory({
        id: Date.now().toString(),
        projectName,
        artifactType,
        content: data.content,
        context,
        timestamp: new Date().toISOString(),
        wordCount: wc,
      });
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Generation failed';
      setError(message);
    }
    setLoading(false);
  }, [projectName, context, artifactType]);

  const handleRefine = async () => {
    if (!result) return;
    setLoading(true);
    setError('');
    const startTime = Date.now();
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          projectName, 
          context: `${context}\n\nPREVIOUS OUTPUT TO IMPROVE:\n${result.substring(0, 2000)}\n\nINSTRUCTIONS: Improve the previous output. Make it more specific, more actionable, and more detailed. Add concrete numbers, dates, and names where possible. Ensure all tables have at least 5 rows of real content.`, 
          artifactType 
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult(data.content);
      setGenerationTime(Math.round((Date.now() - startTime) / 1000));
      setFeedbackGiven(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Refinement failed');
    }
    setLoading(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadDocx = async () => {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = await import('docx');
    
    const lines = result.split('\n');
    const children: InstanceType<typeof Paragraph>[] = [];
    
    // Professional cover page
    children.push(new Paragraph({ text: '', spacing: { before: 1200 } }));
    children.push(new Paragraph({
      children: [new TextRun({ text: projectName, font: 'Calibri', size: 52, bold: true, color: '1a1a2e' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    }));
    children.push(new Paragraph({
      children: [new TextRun({ text: artifactType, font: 'Calibri', size: 32, color: '4f46e5' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
    }));
    children.push(new Paragraph({
      children: [
        new TextRun({ text: '━'.repeat(40), font: 'Calibri', size: 20, color: 'cccccc' }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
    }));
    children.push(new Paragraph({
      children: [new TextRun({ text: `Generated by DataPM Toolkit`, font: 'Calibri', size: 20, color: '666666' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
    }));
    children.push(new Paragraph({
      children: [new TextRun({ text: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), font: 'Calibri', size: 20, color: '666666' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
    }));
    children.push(new Paragraph({
      children: [new TextRun({ text: `${result.split(/\s+/).length} words`, font: 'Calibri', size: 18, color: '999999', italics: true })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 800 },
    }));
    
    // Page break after cover
    children.push(new Paragraph({ text: '', pageBreakBefore: true }));
    
    for (const line of lines) {
      if (line.startsWith('# ')) {
        children.push(new Paragraph({
          text: line.replace('# ', ''),
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 360, after: 160 },
        }));
      } else if (line.startsWith('## ')) {
        children.push(new Paragraph({
          text: line.replace('## ', ''),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 280, after: 120 },
        }));
      } else if (line.startsWith('### ')) {
        children.push(new Paragraph({
          text: line.replace('### ', ''),
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 200, after: 80 },
        }));
      } else if (line.startsWith('- [ ] ') || line.startsWith('- [x] ')) {
        const checked = line.startsWith('- [x] ');
        const text = line.replace(/^- \[.\] /, '');
        children.push(new Paragraph({
          children: [new TextRun({ text: `${checked ? '☑' : '☐'} ${text}`, font: 'Calibri', size: 22 })],
          spacing: { after: 40 },
          indent: { left: 400 },
        }));
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        children.push(new Paragraph({
          children: [new TextRun({ text: line.replace(/^[-*] /, ''), font: 'Calibri', size: 22 })],
          bullet: { level: 0 },
          spacing: { after: 60 },
        }));
      } else if (line.startsWith('  - ') || line.startsWith('  * ')) {
        children.push(new Paragraph({
          children: [new TextRun({ text: line.replace(/^\s+[-*] /, ''), font: 'Calibri', size: 22 })],
          bullet: { level: 1 },
          spacing: { after: 40 },
        }));
      } else if (line.startsWith('|') && !line.match(/^[\s|:-]+$/)) {
        const cells = line.split('|').filter(c => c.trim());
        if (cells.length > 0) {
          children.push(new Paragraph({
            children: [new TextRun({ text: cells.map(c => c.trim()).join('  │  '), font: 'Consolas', size: 18 })],
            spacing: { after: 20 },
            indent: { left: 200 },
          }));
        }
      } else if (line.trim() === '') {
        children.push(new Paragraph({ text: '', spacing: { after: 60 } }));
      } else {
        const parts = line.split(/(\*\*[^*]+\*\*)/);
        const runs = parts.map(part => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return new TextRun({ text: part.replace(/\*\*/g, ''), bold: true, font: 'Calibri', size: 22 });
          }
          return new TextRun({ text: part, font: 'Calibri', size: 22 });
        });
        children.push(new Paragraph({ children: runs, spacing: { after: 80 } }));
      }
    }

    const doc = new Document({
      sections: [{
        properties: {
          page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
        },
        children,
      }],
    });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/\s+/g, '_')}_${artifactType.replace(/\s+/g, '_')}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdown = () => {
    const header = `---\ntitle: "${projectName}"\ntype: "${artifactType}"\ngenerated: "${new Date().toISOString()}"\ntool: DataPM Toolkit v0.5\n---\n\n`;
    const blob = new Blob([header + result], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/\s+/g, '_')}_${artifactType.replace(/\s+/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadFromHistory = (entry: HistoryEntry) => {
    setProjectName(entry.projectName);
    setArtifactType(entry.artifactType);
    setContext(entry.context || '');
    setResult(entry.content);
    setShowHistory(false);
    setError('');
    setFeedbackGiven(null);
  };

  const deleteFromHistory = (id: string) => {
    const updated = history.filter(h => h.id !== id);
    setHistory(updated);
    localStorage.setItem('datapm-history-v2', JSON.stringify(updated));
  };

  const selectedArtifact = ARTIFACT_TYPES.find(a => a.name === artifactType);
  const wordCount = result ? result.split(/\s+/).length : 0;
  const contextQuality = context.length < 50 ? 'low' : context.length < 200 ? 'medium' : 'high';

  return (
    <div className="min-h-screen flex flex-col bg-gray-950">
      <nav className="border-b border-gray-800 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto w-full">
        <Link href="/" className="text-xl font-bold tracking-tight">
          <span className="text-indigo-400">Data</span>PM
        </Link>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-sm text-gray-400 hover:text-white transition flex items-center gap-1"
          >
            🕐 History ({history.length})
          </button>
          <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded">v0.5 beta</span>
        </div>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-10">
        {/* History Panel */}
        {showHistory && (
          <div className="mb-8 bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-sm text-gray-300">Recent Generations</h3>
              {history.length > 0 && (
                <button onClick={() => { setHistory([]); localStorage.removeItem('datapm-history-v2'); }} className="text-xs text-red-400 hover:text-red-300">Clear all</button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="text-sm text-gray-500">No history yet.</p>
            ) : (
              <div className="space-y-1 max-h-60 overflow-y-auto">
                {history.map((h) => (
                  <div key={h.id} className="flex items-center gap-2">
                    <button
                      onClick={() => loadFromHistory(h)}
                      className="flex-1 text-left px-3 py-2 rounded-lg hover:bg-gray-800 transition text-sm"
                    >
                      <span className="text-white">{h.projectName}</span>
                      <span className="text-gray-500 ml-2">— {h.artifactType}</span>
                      <span className="text-gray-600 ml-2 text-xs">{h.wordCount}w • {new Date(h.timestamp).toLocaleString()}</span>
                    </button>
                    <button onClick={() => deleteFromHistory(h.id)} className="text-gray-600 hover:text-red-400 px-1">×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold">Generate an Artifact</h1>
          <span className="text-xs text-gray-500">⌘+Enter to generate</span>
        </div>
        <p className="text-gray-400 text-sm mb-6">Choose an artifact type, describe your project, get a professional document.</p>

        {/* Examples */}
        <div className="mb-8">
          <p className="text-xs text-gray-500 mb-2">Try an example:</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROJECTS.map((ex) => (
              <button
                key={ex.name}
                onClick={() => loadExample(ex)}
                className="text-xs px-3 py-1.5 rounded-lg border border-gray-800 bg-gray-900 text-gray-400 hover:text-white hover:border-gray-700 transition"
              >
                {ex.name}
              </button>
            ))}
          </div>
        </div>

        {/* Artifact Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-8">
          {ARTIFACT_TYPES.map((a) => (
            <button
              key={a.id}
              onClick={() => setArtifactType(a.name)}
              className={`text-left p-3 rounded-xl border transition ${
                artifactType === a.name 
                  ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                  : 'border-gray-800 bg-gray-900 text-gray-400 hover:border-gray-700'
              }`}
            >
              <div className="text-xl mb-1">{a.icon}</div>
              <div className="text-sm font-medium">{a.name}</div>
              <div className="text-xs text-gray-500 mt-0.5">{a.time}</div>
            </button>
          ))}
        </div>

        <form ref={formRef} onSubmit={handleGenerate} className="space-y-5 mb-10">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Project Name</label>
            <input
              type="text" required value={projectName} onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Customer 360 Data Platform"
              className="w-full px-4 py-2.5 rounded-lg bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Project Context</label>
            <textarea
              required rows={7} value={context} onChange={(e) => setContext(e.target.value)}
              placeholder={"Describe your project in detail. The more specific you are, the better:\n\n• Goals and business objectives\n• Key stakeholders (names + roles)\n• Data sources and systems\n• Tech stack and infrastructure\n• Timeline and budget\n• Team composition\n• Key challenges or constraints"}
              className="w-full px-4 py-2.5 rounded-lg bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 resize-y transition"
            />
            <div className="flex justify-between mt-1.5">
              <div className="flex items-center gap-2">
                <div className={`h-1.5 rounded-full transition-all ${
                  contextQuality === 'high' ? 'w-16 bg-green-500' : 
                  contextQuality === 'medium' ? 'w-10 bg-yellow-500' : 
                  context.length > 0 ? 'w-5 bg-red-400' : 'w-5 bg-gray-700'
                }`}></div>
                <p className="text-xs text-gray-500">
                  {contextQuality === 'high' ? 'Great detail!' : 
                   contextQuality === 'medium' ? 'Good — more detail = better output' : 
                   context.length > 0 ? 'Need more context (50+ chars)' : 'Context quality indicator'}
                </p>
              </div>
              <p className={`text-xs ${context.length > 4500 ? 'text-red-400' : 'text-gray-500'}`}>
                {context.length}/5000
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || context.length < 50}
            className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold px-8 py-3.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed w-full text-lg"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                Generating {selectedArtifact?.name}...
              </span>
            ) : (
              `Generate ${selectedArtifact?.name || 'Artifact'}`
            )}
          </button>
        </form>

        {/* Error */}
        {error && !loading && (
          <div className="mb-8 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <span className="text-red-400 text-lg">⚠️</span>
              <div>
                <p className="text-red-400 font-medium text-sm">Generation failed</p>
                <p className="text-red-300/70 text-sm mt-1">{error}</p>
                <button onClick={() => handleGenerate()} className="text-sm text-red-400 hover:text-red-300 underline mt-2">Retry</button>
              </div>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="mb-8 bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="animate-spin h-5 w-5 border-2 border-indigo-500 border-t-transparent rounded-full"></span>
              <span className="text-indigo-400 font-medium">Generating your {artifactType}...</span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-1.5 mb-3">
              <div className="bg-indigo-500 h-1.5 rounded-full animate-pulse" style={{ width: '60%' }}></div>
            </div>
            <p className="text-xs text-gray-500">Typically takes {selectedArtifact?.time || '~20s'}. Creating structured, project-specific content...</p>
          </div>
        )}

        {/* Result */}
        {result && !loading && (
          <div ref={resultRef}>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs text-gray-500">Generated in {generationTime}s • {wordCount} words • {artifactType}</span>
              {/* Feedback */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Quality?</span>
                <button 
                  onClick={() => setFeedbackGiven('up')}
                  className={`text-sm px-1.5 py-0.5 rounded ${feedbackGiven === 'up' ? 'bg-green-500/20 text-green-400' : 'text-gray-500 hover:text-green-400'}`}
                >👍</button>
                <button 
                  onClick={() => setFeedbackGiven('down')}
                  className={`text-sm px-1.5 py-0.5 rounded ${feedbackGiven === 'down' ? 'bg-red-500/20 text-red-400' : 'text-gray-500 hover:text-red-400'}`}
                >👎</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 mb-4">
              <button onClick={handleCopy} className="text-sm px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 transition">
                {copied ? '✓ Copied' : '📋 Copy'}
              </button>
              <button onClick={handleDownloadDocx} className="text-sm px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition">
                📄 Download DOCX
              </button>
              <button onClick={handleDownloadMarkdown} className="text-sm px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 transition">
                📝 Download .md
              </button>
              <div className="flex gap-2 ml-auto">
                <button onClick={handleRefine} className="text-sm px-4 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 border border-amber-600/30 transition">
                  ✨ Refine
                </button>
                <button onClick={() => handleGenerate()} className="text-sm px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 transition">
                  🔄 Regenerate
                </button>
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 md:p-8 prose prose-invert prose-sm max-w-none
              prose-headings:text-white prose-headings:font-bold
              prose-h1:text-2xl prose-h1:border-b prose-h1:border-gray-800 prose-h1:pb-2 prose-h1:mb-4
              prose-h2:text-xl prose-h2:mt-6 prose-h2:mb-3
              prose-h3:text-lg prose-h3:mt-4 prose-h3:mb-2
              prose-p:text-gray-300 prose-p:leading-relaxed
              prose-li:text-gray-300 prose-li:leading-relaxed
              prose-strong:text-white
              prose-table:border-collapse
              prose-th:bg-indigo-500/10 prose-th:px-3 prose-th:py-2 prose-th:text-left prose-th:text-sm prose-th:border prose-th:border-gray-700 prose-th:font-semibold
              prose-td:px-3 prose-td:py-2 prose-td:text-sm prose-td:border prose-td:border-gray-700
              prose-code:text-indigo-300 prose-code:bg-gray-800 prose-code:px-1 prose-code:rounded">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{result}</ReactMarkdown>
            </div>

            {feedbackGiven === 'down' && (
              <div className="mt-4 bg-gray-900 border border-gray-800 rounded-xl p-4">
                <p className="text-sm text-gray-400 mb-2">Not great? Try these:</p>
                <ul className="text-sm text-gray-500 space-y-1">
                  <li>• Click <strong className="text-amber-400">✨ Refine</strong> to improve this output</li>
                  <li>• Add more detail to your project context (stakeholder names, specific systems, timelines)</li>
                  <li>• Click <strong className="text-white">🔄 Regenerate</strong> for a fresh take</li>
                </ul>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-gray-800 px-6 py-4 text-center text-xs text-gray-500">
        DataPM Toolkit v0.5 — Powered by Gemini AI • <Link href="/" className="text-indigo-400 hover:text-indigo-300">Home</Link>
      </footer>
    </div>
  );
}
