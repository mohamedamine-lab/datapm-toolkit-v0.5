'use client';

import { useState } from 'react';
import Link from 'next/link';

const FEATURES = [
  { title: '7 Artifact Types', desc: 'Charters, KPIs, data specs, decks, dictionaries, migration plans, requirements docs.', icon: '📋' },
  { title: 'Domain-Specific AI', desc: 'Prompts built by data PMs, not generic AI. Structured, actionable, stakeholder-ready.', icon: '🎯' },
  { title: 'Pro DOCX Export', desc: 'Formatted Word docs with headings, bullets, tables. No cleanup, just send.', icon: '📄' },
  { title: 'Markdown Preview', desc: 'Beautiful rendered preview with tables, headings, and code. Copy or export.', icon: '✨' },
  { title: 'Zero Friction', desc: 'No account, no setup, no credit card. Open → Describe → Generate.', icon: '🚀' },
  { title: 'Generation History', desc: 'Your artifacts are saved locally. Revisit and re-export anytime.', icon: '🕐' },
];

const COMPARISON = [
  { feature: 'Data PM-specific output', us: true, chatgpt: false, notion: false },
  { feature: 'Structured document templates', us: true, chatgpt: false, notion: true },
  { feature: 'One-click DOCX export', us: true, chatgpt: false, notion: false },
  { feature: 'No prompt engineering needed', us: true, chatgpt: false, notion: true },
  { feature: 'RACI, KPI tables included', us: true, chatgpt: false, notion: false },
  { feature: 'No account required', us: true, chatgpt: false, notion: false },
];

export default function LandingPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      setSubmitted(true);
    } catch { alert('Something went wrong.'); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-950">
      {/* Nav */}
      <nav className="border-b border-gray-800 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto w-full">
        <span className="text-xl font-bold tracking-tight"><span className="text-indigo-400">Data</span>PM</span>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded">Free during beta</span>
          <Link href="/app" className="bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
            Open Tool →
          </Link>
        </div>
      </nav>

      <main className="flex-1">
        {/* Hero */}
        <section className="flex flex-col items-center justify-center px-6 text-center max-w-4xl mx-auto pt-20 pb-16">
          <div className="inline-block px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-medium mb-6 border border-indigo-500/20">
            7 artifact types • Instant DOCX export • No account needed
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
            Your data project docs,<br />
            <span className="text-indigo-400">written in 30 seconds</span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-400 mb-10 max-w-2xl leading-relaxed">
            Stop spending hours on project charters, KPI frameworks, and data specs. 
            DataPM generates stakeholder-ready documents with one click — 
            tailored to your specific project, not generic AI filler.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <Link href="/app" className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold px-8 py-3.5 rounded-lg transition text-lg">
              Generate Your First Artifact →
            </Link>
          </div>
          <p className="text-xs text-gray-500 mb-16">Free during beta • No account needed • Try it in 30 seconds</p>

          {/* How it works */}
          <div className="grid sm:grid-cols-3 gap-8 text-center w-full max-w-3xl">
            {[
              { step: '1', title: 'Describe Your Project', desc: 'Enter your project name and context — stakeholders, goals, data sources' },
              { step: '2', title: 'Pick an Artifact', desc: 'Choose from 7 document types: charters, KPIs, specs, decks, and more' },
              { step: '3', title: 'Generate & Export', desc: 'Get a structured, professional document. Copy, download as DOCX or Markdown' },
            ].map((s) => (
              <div key={s.step}>
                <div className="w-10 h-10 rounded-full bg-indigo-500/20 text-indigo-400 font-bold flex items-center justify-center mx-auto mb-3">
                  {s.step}
                </div>
                <h3 className="font-semibold mb-1">{s.title}</h3>
                <p className="text-sm text-gray-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="max-w-5xl mx-auto px-6 pb-20">
          <h2 className="text-3xl font-bold text-center mb-4">Built for data teams, not everyone</h2>
          <p className="text-gray-400 text-center mb-12 max-w-2xl mx-auto">Every prompt is engineered for data project management. No generic AI — just the documents you actually need.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-gray-700 transition">
                <div className="text-2xl mb-3">{f.icon}</div>
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Comparison */}
        <section className="max-w-3xl mx-auto px-6 pb-20">
          <h2 className="text-2xl font-bold text-center mb-8">Why not just use ChatGPT?</h2>
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left px-4 py-3 text-gray-400 font-medium">Feature</th>
                  <th className="px-4 py-3 text-center text-indigo-400 font-semibold">DataPM</th>
                  <th className="px-4 py-3 text-center text-gray-400 font-medium">ChatGPT</th>
                  <th className="px-4 py-3 text-center text-gray-400 font-medium">Notion AI</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.feature} className="border-b border-gray-800/50">
                    <td className="px-4 py-2.5 text-gray-300">{row.feature}</td>
                    <td className="px-4 py-2.5 text-center">{row.us ? '✅' : '❌'}</td>
                    <td className="px-4 py-2.5 text-center">{row.chatgpt ? '✅' : '❌'}</td>
                    <td className="px-4 py-2.5 text-center">{row.notion ? '✅' : '❌'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Testimonial placeholder */}
        <section className="max-w-3xl mx-auto px-6 pb-20 text-center">
          <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-8">
            <p className="text-lg text-gray-300 italic mb-4">
              &ldquo;I used to spend 2-3 hours writing project charters. DataPM gets me 80% there in 30 seconds. 
              The output is structured exactly how my stakeholders expect it.&rdquo;
            </p>
            <p className="text-sm text-gray-500">— Senior Data PM, Series B SaaS Company</p>
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-lg mx-auto px-6 pb-20 text-center">
          <h2 className="text-2xl font-bold mb-2">Get updates on new features</h2>
          <p className="text-gray-400 text-sm mb-6">New artifact types, team features, and integrations coming soon.</p>
          {submitted ? (
            <p className="text-green-400 font-medium">✓ You&apos;re on the list!</p>
          ) : (
            <form onSubmit={handleWaitlist} className="flex gap-2">
              <input type="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-lg bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500" />
              <button type="submit" disabled={loading}
                className="bg-indigo-500 hover:bg-indigo-600 text-white font-medium px-5 py-2.5 rounded-lg transition disabled:opacity-50">
                {loading ? '...' : 'Join Waitlist'}
              </button>
            </form>
          )}
        </section>
      </main>

      <footer className="border-t border-gray-800 px-6 py-6 text-center text-sm text-gray-500">
        © 2026 DataPM Toolkit. Built with Next.js & Gemini AI.
      </footer>
    </div>
  );
}
