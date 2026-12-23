import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useContent } from '../lib/content';
import { highlightToVsCodeLines } from '../lib/highlightVsCode';
import { STACK_KEYS } from '../lib/stacks';
import { FLOW_TOPICS, STACK_CONFIG } from './Header';
import { AccountButton } from './AccountButton';
import { Logo } from './Logo';
import { SiteFooter } from './SiteFooter';
import { ThemeToggle } from './ThemeToggle';

const SAMPLE_CODE = `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}`;
const SAMPLE_OPTIONS = ['0, 1, 2', '3, 3, 3', 'undefined, three times'];
const SAMPLE_ANSWER = 1;

function SampleQuestion() {
  const [choice, setChoice] = useState<number | null>(null);
  const lines = useMemo(() => highlightToVsCodeLines(SAMPLE_CODE, 'javascript'), []);

  return (
    <section aria-label="Sample question" className="min-w-0 rounded-lg border border-rule bg-surface p-5 sm:p-6">
      <h2 className="text-lg font-semibold">What does this print?</h2>
      <pre className="vscode-editor mt-4 overflow-x-auto rounded-md p-4 text-[13px] leading-relaxed">
        {lines.map((line) => (
          <div key={line.lineNumber} dangerouslySetInnerHTML={{ __html: line.html || '&nbsp;' }} />
        ))}
      </pre>
      <div className="mt-4 space-y-2">
        {SAMPLE_OPTIONS.map((option, i) => {
          const isAnswer = i === SAMPLE_ANSWER;
          let state = 'border-rule bg-paper enabled:hover:border-ink';
          if (choice !== null && isAnswer) state = 'border-ok bg-paper text-ok';
          else if (choice === i) state = 'border-bad bg-paper text-bad';
          return (
            <button
              key={option}
              type="button"
              disabled={choice !== null}
              onClick={() => setChoice(i)}
              className={`flex min-h-11 w-full items-center justify-between rounded-md border px-3.5 text-left font-mono text-sm ${state}`}
            >
              {option}
              {choice !== null && isAnswer && <span className="font-sans font-medium">Correct answer</span>}
              {choice === i && !isAnswer && <span className="font-sans font-medium">Your answer</span>}
            </button>
          );
        })}
      </div>
      {choice === null ? (
        <p className="mt-4 text-sm text-muted">Pick an answer to see the explanation.</p>
      ) : (
        <p role="status" className="mt-4 text-sm leading-relaxed">
          <code className="font-mono">var</code> creates one <code className="font-mono">i</code> for the whole loop. The callbacks run after
          the loop ends, when it is already 3. With <code className="font-mono">let</code>, each turn gets its own{' '}
          <code className="font-mono">i</code>.
        </p>
      )}
    </section>
  );
}

const rowClass =
  'group flex min-h-12 items-center justify-between gap-3 border-b border-rule py-2.5 font-medium transition-colors hover:border-ink';

export const LandingPage: React.FC = () => {
  const content = useContent();
  const questionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    content?.questions.forEach((q) => counts.set(q.stack, (counts.get(q.stack) ?? 0) + 1));
    return counts;
  }, [content]);

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="border-b border-rule">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center px-4 sm:px-6">
          <Logo />
          <div className="flex-1" />
          <nav aria-label="Main" className="mr-4 hidden gap-6 text-sm font-medium text-muted sm:flex">
            <Link to="/flows/mvc" className="hover:text-ink">Flows</Link>
            <Link to="/questions/all" className="hover:text-ink">Questions</Link>
            <Link to="/practice" className="hover:text-ink">Practice</Link>
          </nav>
          <ThemeToggle />
          <AccountButton />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 sm:px-6">
        <div className="grid items-center gap-10 py-12 md:grid-cols-2 md:gap-16 md:py-20">
          <div>
            <h1 className="text-[38px] font-semibold leading-[1.08] tracking-[-0.025em] sm:text-5xl lg:text-[56px]">
              Prepare for your next developer interview
            </h1>
            <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted">
              Questions with worked answers, coding exercises, and step-by-step notes on how backend systems fit together. Covers
              JavaScript, React, Node.js, Java, Python and more.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/questions/all"
                className="inline-flex h-12 items-center justify-center rounded-md bg-ink px-6 font-medium text-paper transition-opacity hover:opacity-85"
              >
                Browse questions
              </Link>
              <Link
                to="/flows/mvc"
                className="inline-flex h-12 items-center justify-center rounded-md border border-rule px-6 font-medium transition-colors hover:border-ink"
              >
                Read the flows
              </Link>
            </div>
          </div>
          <SampleQuestion />
        </div>

        <section aria-labelledby="questions-heading" className="border-t border-ink py-10 md:grid md:grid-cols-4 md:gap-10 md:py-14">
          <div className="mb-6">
            <h2 id="questions-heading" className="text-2xl font-semibold tracking-tight">Interview questions</h2>
            <p className="mt-2 text-muted">
              {content ? `${content.questions.length} questions` : 'Questions'} by subject, each with an explanation and code.
            </p>
          </div>
          <div className="grid gap-x-10 sm:grid-cols-2 md:col-span-3 lg:grid-cols-3">
            {STACK_KEYS.map((stack) => (
              <Link key={stack} to={`/questions/${stack}`} className={rowClass}>
                {STACK_CONFIG[stack].label}
                <span className="text-sm font-normal tabular-nums text-muted">{questionCounts.get(stack)}</span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="flows-heading" className="border-t border-ink py-10 md:grid md:grid-cols-4 md:gap-10 md:py-14">
          <div className="mb-6">
            <h2 id="flows-heading" className="text-2xl font-semibold tracking-tight">Flows</h2>
            <p className="mt-2 text-muted">Longer notes that follow one topic from start to finish, with diagrams and quizzes.</p>
          </div>
          <div className="grid gap-x-10 sm:grid-cols-2 md:col-span-3 lg:grid-cols-3">
            {FLOW_TOPICS.map((topic) => (
              <Link key={topic.id} to={`/flows/${topic.id}`} className={rowClass}>
                {topic.label}
                <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="practice-heading" className="border-t border-ink py-10 md:grid md:grid-cols-4 md:gap-10 md:py-14">
          <h2 id="practice-heading" className="text-2xl font-semibold tracking-tight">Practice</h2>
          <div className="mt-2 md:col-span-3 md:mt-0">
            <p className="max-w-[60ch] text-lg leading-relaxed">
              Coding exercises that start at console basics and build up. Try each one yourself, then check it against the solution.
            </p>
            <Link
              to="/practice"
              className="mt-4 inline-flex min-h-11 items-center gap-2 font-medium text-accent underline underline-offset-4 hover:no-underline"
            >
              Start practising <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
};
