import React, { useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, ChevronDown, ChevronUp, RotateCcw, XCircle } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import type { InterviewQA, QuizQuestion } from '../../types';

export const LearningCenter: React.FC = () => {
  const { prefs, refreshPreferences } = useApp();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{
    score: number;
    correct_count: number;
    total_questions: number;
    results: Array<{
      id: string;
      topic: string;
      question: string;
      chosen_index: number;
      correct_index: number;
      is_correct: boolean;
      explanation: string;
    }>;
  } | null>(null);

  const [interviewItems, setInterviewItems] = useState<InterviewQA[]>([]);
  const [expandedQa, setExpandedQa] = useState<string | null>('iq1');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');

  useEffect(() => {
    api.getQuiz().then((res) => setQuestions(res.questions)).catch(() => {});
    api.getInterviewQa().then((res) => setInterviewItems(res.items)).catch(() => {});
  }, []);

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.submitQuiz(answers);
    setQuizResult(res);
    await refreshPreferences();
  };

  const resetQuiz = () => {
    setAnswers({});
    setQuizResult(null);
  };

  const filteredQa =
    difficultyFilter === 'All'
      ? interviewItems
      : interviewItems.filter((item) => item.difficulty === difficultyFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Networking Quizzes & Practical Interview Q&A
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Test your networking mastery, track your best score in SQLite, and prepare for technical interviews.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
          <Award className="h-4 w-4 text-amber-500" />
          <span>
            Best Score: <strong>{prefs.quiz_best_score}%</strong> ({prefs.quiz_attempts} attempts)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Quiz Panel */}
        <form
          onSubmit={handleSubmitQuiz}
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 xl:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Interactive Knowledge Quiz</h2>
            {quizResult && (
              <button
                type="button"
                onClick={resetQuiz}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold hover:bg-slate-200 dark:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retake Quiz
              </button>
            )}
          </div>

          {quizResult && (
            <div className="mt-4 rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-4 text-sm font-bold text-cyan-700 dark:text-cyan-300">
              You scored {quizResult.correct_count} / {quizResult.total_questions} ({quizResult.score}%)!
            </div>
          )}

          <div className="mt-4 space-y-4">
            {questions.map((q, idx) => {
              const graded = quizResult?.results.find((r) => r.id === q.id);
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                    Q{idx + 1} • {q.topic}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{q.question}</div>

                  <div className="mt-3 space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const chosen = answers[q.id] === optIdx;
                      let optionStyle = 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900';
                      if (graded) {
                        if (optIdx === graded.correct_index) {
                          optionStyle = 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300';
                        } else if (chosen && !graded.is_correct) {
                          optionStyle = 'border-rose-500 bg-rose-500/15 text-rose-500';
                        }
                      } else if (chosen) {
                        optionStyle = 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300';
                      }

                      return (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${optionStyle}`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={chosen}
                            disabled={Boolean(quizResult)}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className="accent-cyan-500"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>

                  {graded && (
                    <div className="mt-2.5 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                      {graded.is_correct ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      )}
                      <span>{graded.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!quizResult && (
            <button
              type="submit"
              className="mt-5 w-full rounded-xl bg-cyan-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400"
            >
              Submit & Grade Quiz
            </button>
          )}
        </form>

        {/* Interview Q&A */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-cyan-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Interview Q&A</h2>
            </div>
            <div className="flex gap-1">
              {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficultyFilter(lvl)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                    difficultyFilter === lvl
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {filteredQa.map((item) => {
              const open = expandedQa === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedQa(open ? null : item.id)}
                    className="flex w-full items-center justify-between gap-2 p-3.5 text-left"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                        <span className="text-cyan-600 dark:text-cyan-400">{item.category}</span>
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          {item.difficulty}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white">{item.question}</div>
                    </div>
                    {open ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>
                  {open && (
                    <div className="border-t border-slate-200 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:text-slate-300">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
