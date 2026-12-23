import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { TechStack } from '../types';
import { useContent } from '../lib/content';
import { STACK_CONFIG } from './Header';
import { MobileContentsToggle } from './MobileContentsToggle';

interface PracticeViewerProps {
  selectedStack: TechStack;
}

export const PracticeViewer: React.FC<PracticeViewerProps> = ({ selectedStack }) => {
  const currentData = useContent()?.practice[selectedStack] || [];
  
  const [activeSectionId, setActiveSectionId] = useState<string>(currentData[0]?.sections[0]?.id || '');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [collapsedTopics, setCollapsedTopics] = useState<Set<string>>(new Set());
  const [revealedSolutions, setRevealedSolutions] = useState<Set<string>>(new Set());

  const toggleTopicCollapse = (topicName: string) => {
    setCollapsedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topicName)) next.delete(topicName);
      else next.add(topicName);
      return next;
    });
  };

  // Flatten all sections to easily navigate between them
  const ALL_SECTIONS = currentData.flatMap((group) => 
    group.sections.map(section => ({ ...section, groupTitle: group.group }))
  );

  const activeSectionIndex = ALL_SECTIONS.findIndex(s => s.id === activeSectionId);
  const activeSection = ALL_SECTIONS[activeSectionIndex !== -1 ? activeSectionIndex : 0];

  const handleNext = () => {
    if (activeSectionIndex < ALL_SECTIONS.length - 1) {
      setActiveSectionId(ALL_SECTIONS[activeSectionIndex + 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    if (activeSectionIndex > 0) {
      setActiveSectionId(ALL_SECTIONS[activeSectionIndex - 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    setIsSidebarOpen(false);
    setRevealedSolutions(new Set()); // Reset solutions when changing topics
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSolution = (qId: string) => {
    setRevealedSolutions(prev => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const renderCodeText = (text: string) => {
    // Replace markdown backticks with styled code tags
    return text.split(/(`[^`]+`)/).map((part, index) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={index} className="whitespace-pre-wrap rounded bg-surface px-1.5 py-0.5">
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  let globalSectionIdx = 0;

  if (currentData.length === 0) {
    return (
      <div className="px-4 py-24 text-center">
        <h2 className="text-xl font-semibold">No {STACK_CONFIG[selectedStack].label} exercises yet</h2>
        <p className="mx-auto mt-2 max-w-sm text-muted">Pick another subject above. JavaScript has the full set.</p>
      </div>
    );
  }

  const pageButton =
    'min-h-11 rounded-md border border-rule px-4 text-sm font-medium transition-colors enabled:hover:border-ink disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="ref-theme ref-layout-container">
      <MobileContentsToggle isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />

      <nav aria-label="Practice topics" className={`ref-sidebar ${isSidebarOpen ? 'block' : 'hidden'} md:block`}>
        {currentData.map((group) => {
          const isExpanded = !collapsedTopics.has(group.group);
          return (
            <div key={group.group} className="mb-4">
              <button
                type="button"
                onClick={() => toggleTopicCollapse(group.group)}
                aria-expanded={isExpanded}
                className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-sm font-semibold"
              >
                {group.group}
                {isExpanded ? <ChevronDown className="h-3.5 w-3.5 text-muted" /> : <ChevronRight className="h-3.5 w-3.5 text-muted" />}
              </button>
              {group.sections.map((section) => {
                globalSectionIdx++;
                if (!isExpanded) return null;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    className={`ref-nav-link ${activeSection.id === section.id ? 'active' : ''}`}
                  >
                    <span className="ref-nav-num">{globalSectionIdx}</span>
                    <span>{section.title}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <main className="ref-main-content">
        {activeSectionIndex <= 0 && (
          <header className="ref-hero">
            <h1>{STACK_CONFIG[selectedStack].label} practice</h1>
            <p className="ref-hero-desc">
              The more you practice on your own, the faster your {STACK_CONFIG[selectedStack].label} skills will improve.
            </p>
            <h3>Before you start</h3>
            <ul>
              <li>Try to solve all questions by yourself first.</li>
              <li>Do not use ChatGPT or AI tools for the coding part.</li>
              <li>You can take help only for understanding concepts or explanations, not for getting the code directly.</li>
              <li>Focus on logic building because that is the most important skill in programming.</li>
              <li>Even if your code is not perfect, try your best before asking for help.</li>
            </ul>
          </header>
        )}

        <section key={activeSection.id}>
          <p className="text-muted">{activeSection.groupTitle}</p>
          <h2 className="text-[26px] font-semibold leading-tight tracking-tight">{activeSection.title}</h2>

          <ol className="!mt-6 !max-w-none !list-none border-t border-ink !pl-0">
            {activeSection.questions.map((qObj, qIdx) => {
              const qId = `${activeSection.id}-${qIdx}`;
              const isRevealed = revealedSolutions.has(qId);
              return (
                <li key={qIdx} className="!mb-0 flex gap-3 border-b border-rule py-5">
                  <span className="w-6 shrink-0 tabular-nums text-muted">{qIdx + 1}.</span>
                  <div className="min-w-0 flex-1">
                    <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{renderCodeText(qObj.q)}</p>
                    <button
                      type="button"
                      onClick={() => toggleSolution(qId)}
                      aria-expanded={isRevealed}
                      className="min-h-10 text-sm font-medium text-accent underline underline-offset-4 hover:no-underline"
                    >
                      {isRevealed ? 'Hide solution' : 'Show solution'}
                    </button>
                    {isRevealed && (
                      <div className="ref-code-block !mb-1 !mt-2">
                        <pre className="ref-code-pre">{qObj.a}</pre>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="mt-10 flex items-center justify-between gap-3">
          <button type="button" onClick={handlePrev} disabled={activeSectionIndex <= 0} className={pageButton}>
            Previous
          </button>
          <span className="text-sm tabular-nums text-muted">
            {Math.max(activeSectionIndex, 0) + 1} of {ALL_SECTIONS.length}
          </span>
          <button type="button" onClick={handleNext} disabled={activeSectionIndex === ALL_SECTIONS.length - 1} className={pageButton}>
            Next
          </button>
        </div>
      </main>
    </div>
  );
};
