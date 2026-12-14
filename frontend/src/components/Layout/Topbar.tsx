import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Menu, Moon, Search, Sun, Wifi, WifiOff } from 'lucide-react';
import { API_ORIGIN, api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import type { InterviewQA, ModuleId } from '../../types';

interface TopbarProps {
  onOpenMobile: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobile }) => {
  const { prefs, toggleTheme, setActiveModule, backendConnected } = useApp();
  const [query, setQuery] = useState('');
  const [openResults, setOpenResults] = useState(false);
  const [topicResults, setTopicResults] = useState<Array<{ title: string; module: string; summary: string }>>([]);
  const [qaResults, setQaResults] = useState<InterviewQA[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setTopicResults([]);
      setQaResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .searchTopics(trimmed)
        .then((res) => {
          setTopicResults(res.topics);
          setQaResults(res.interview_matches);
          setOpenResults(true);
        })
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  const navigateTo = (mod: string) => {
    setActiveModule(mod as ModuleId);
    setOpenResults(false);
    setQuery('');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div ref={containerRef} className="relative w-56 sm:w-80 md:w-96">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onFocus={() => query.trim() && setOpenResults(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search OSI, TCP, subnetting, DNS, ping..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />

          {openResults && (topicResults.length > 0 || qaResults.length > 0) && (
            <div className="absolute left-0 right-0 top-12 z-50 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              {topicResults.length > 0 && (
                <div className="mb-2">
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Modules & Topics
                  </div>
                  {topicResults.map((t) => (
                    <button
                      key={t.module}
                      type="button"
                      onClick={() => navigateTo(t.module)}
                      className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.title}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{t.summary}</span>
                    </button>
                  ))}
                </div>
              )}
              {qaResults.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Interview Q&A
                  </div>
                  {qaResults.map((qa) => (
                    <button
                      key={qa.id}
                      type="button"
                      onClick={() => navigateTo('learning')}
                      className="flex w-full flex-col rounded-lg px-2.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">{qa.category}</span>
                      <span className="text-sm text-slate-800 dark:text-slate-200">{qa.question}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div
          className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:flex ${
            backendConnected
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
          }`}
          title="FastAPI Backend Status"
        >
          {backendConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          <span>{backendConnected ? 'API Connected' : 'API Offline'}</span>
        </div>

        <a
          href={API_ORIGIN ? `${API_ORIGIN}/docs` : 'http://127.0.0.1:8000/docs'}
          target="_blank"
          rel="noreferrer"
          className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 md:flex"
        >
          <BookOpen className="h-3.5 w-3.5 text-cyan-500" />
          Swagger API
        </a>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700"
          title={`Switch to ${prefs.theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle theme"
        >
          {prefs.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
};
