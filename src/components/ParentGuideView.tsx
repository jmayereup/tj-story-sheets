import React from 'react';
import { ArrowRight } from 'lucide-react';
import { DIFFICULTY_LEVELS, type DifficultyLevel } from '../types/worksheet';

interface ParentGuideViewProps {
  onStartWithLevel: (level: DifficultyLevel) => void;
}

export const ParentGuideView: React.FC<ParentGuideViewProps> = ({ onStartWithLevel }) => {
  return (
    <main className="max-w-5xl mx-auto px-6 py-10 space-y-12">
      <section className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
          Choosing the Right Reading Level
        </h1>
        <p className="mt-3 text-base text-slate-600 leading-relaxed">
          A good five-minute reading assignment should feel approachable rather than frustrating.
          Aim for a level where your child recognizes about nine out of ten words on their own.
        </p>
      </section>

      {/* Five-level progression table */}
      <section aria-label="Reading difficulty levels" className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="divide-y divide-slate-200">
          {DIFFICULTY_LEVELS.map((tier) => (
            <div
              key={tier.level}
              className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <span className="font-semibold text-teal-800">Level {tier.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tier.ageRange}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tier.gradeBand}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tier.wordCountRange}</span>
                </div>
                <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                  {tier.label}
                </h2>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">{tier.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => onStartWithLevel(tier.level)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
              >
                <span>Use Level {tier.level}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Practical Tips for Parents */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            01. Practicing a Second Language
          </h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Start one level below your child’s native reading level. Turn on English vocabulary
            hints and try setting questions in English first so they can celebrate understanding
            the story before writing in the new language.
          </p>
        </div>

        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            02. Editing Before You Print
          </h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Click Edit Text above any worksheet to swap in your child’s name, a pet’s name, or
            school spelling words. Small personal touches turn a five-minute exercise into a story
            they ask to read twice.
          </p>
        </div>

        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            03. Clean Home Printing
          </h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Every sheet uses black ink line illustrations designed for home black-and-white
            printers. Choose US Letter or A4 before printing, and turn off browser headers and
            footers in the print dialog for the cleanest page.
          </p>
        </div>
      </section>
    </main>
  );
};
