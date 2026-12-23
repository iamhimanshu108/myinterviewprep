import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Difficulty, Question } from '../types';
import { AnimatedCodeBlock } from './AnimatedCodeBlock';
import { Bookmark, Check, ChevronDown } from 'lucide-react';

interface QuestionCardProps {
  question: Question;
  questionNumber?: number;
  isCompleted: boolean;
  isBookmarked: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onToggleComplete: () => void;
  onToggleBookmark: () => void;
}

const LEVEL: Record<Difficulty, number> = { Beginner: 1, Intermediate: 2, Advanced: 3 };

/** One to three filled bars, with the level in words beside them. */
const DifficultyLabel: React.FC<{ difficulty: Difficulty }> = ({ difficulty }) => (
  <span className="inline-flex items-center gap-1.5 text-sm text-muted">
    <span aria-hidden="true" className="flex items-end gap-0.5">
      {[1, 2, 3].map((bar) => (
        <span key={bar} className={`w-1 rounded-[1px] ${bar <= LEVEL[difficulty] ? 'bg-muted' : 'bg-rule'}`} style={{ height: 3 + bar * 3 }} />
      ))}
    </span>
    {difficulty}
  </span>
);

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  questionNumber,
  isCompleted,
  isBookmarked,
  isOpen,
  onToggleOpen,
  onToggleComplete,
  onToggleBookmark
}) => {
  return (
    <article id={`question-card-${question.id}`} className="border-b border-rule transition-colors duration-500">
      <div className="flex items-start gap-1 py-2">
        <button
          type="button"
          id={`check-btn-${question.id}`}
          onClick={onToggleComplete}
          aria-pressed={isCompleted}
          aria-label={isCompleted ? 'Mark as not done' : 'Mark as done'}
          title={isCompleted ? 'Mark as not done' : 'Mark as done'}
          className="-ml-2.5 flex h-11 w-10 shrink-0 items-center justify-center"
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
              isCompleted ? 'border-ok bg-ok text-paper' : 'border-muted text-transparent hover:border-ink'
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </span>
        </button>

        <h3 className="min-w-0 flex-1">
          <button type="button" onClick={onToggleOpen} aria-expanded={isOpen} className="group flex w-full items-start gap-3 py-2 text-left">
            <span className="min-w-0 flex-1">
              <span className={`block text-[17px] font-medium leading-snug group-hover:text-accent ${isCompleted ? 'text-muted' : ''}`}>
                {questionNumber !== undefined && <span className="mr-2 font-normal tabular-nums text-muted">{questionNumber}.</span>}
                {question.title}
              </span>
              <span className="mt-1.5 block font-normal">
                <DifficultyLabel difficulty={question.difficulty} />
              </span>
            </span>
            <ChevronDown className={`mt-0.5 h-5 w-5 shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </h3>

        <button
          type="button"
          id={`bookmark-btn-${question.id}`}
          onClick={onToggleBookmark}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? 'Remove from saved' : 'Save question'}
          title={isBookmarked ? 'Remove from saved' : 'Save question'}
          className={`-mr-2 flex h-11 w-10 shrink-0 items-center justify-center ${isBookmarked ? 'text-accent' : 'text-muted hover:text-ink'}`}
        >
          <Bookmark className={`h-[18px] w-[18px] ${isBookmarked ? 'fill-current' : ''}`} />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="space-y-6 pb-8 pt-2 leading-relaxed sm:pl-[34px]">
              <p className="max-w-[70ch] text-[17px]">{question.summary}</p>

              <div>
                <h4 className="mb-2 font-semibold">Explanation</h4>
                <div className="max-w-[70ch] space-y-3">
                  {question.explanation.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>

              {question.codeExample && <AnimatedCodeBlock codeExample={question.codeExample} />}

              {question.keyPoints && question.keyPoints.length > 0 && (
                <div>
                  <h4 className="mb-2 font-semibold">Key points</h4>
                  <ul className="max-w-[70ch] list-disc space-y-1.5 pl-5 marker:text-muted">
                    {question.keyPoints.map((point, idx) => (
                      <li key={idx}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}

              {question.interviewTip && (
                <div className="rounded-md bg-surface px-4 py-3.5">
                  <h4 className="font-semibold">In the interview</h4>
                  <p className="mt-0.5 max-w-[70ch]">{question.interviewTip}</p>
                </div>
              )}

              {question.tags.length > 0 && <p className="text-sm text-muted">Tags: {question.tags.join(', ')}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
};
