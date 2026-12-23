/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { TechStack, ViewMode, Question, Difficulty, BackendWorkflowTopic } from '../types';
import { useContent } from '../lib/content';
import { Header, STACK_CONFIG } from './Header';
import { QuestionCard } from './QuestionCard';
import { BackendWorkflowViewer } from './BackendWorkflowViewer';
import { AuthCohortNotesViewer } from './AuthCohortNotesViewer';
import { ApiCohortNotesViewer } from './ApiCohortNotesViewer';
import { CrudCohortNotesViewer } from './CrudCohortNotesViewer';
import { MiddlewareCohortNotesViewer } from './MiddlewareCohortNotesViewer';
import { LayeredMvcCohortNotesViewer } from './LayeredMvcCohortNotesViewer';
import { ReactCohortNotesViewer } from './ReactCohortNotesViewer';
import { OsMemoryCohortNotesViewer } from './OsMemoryCohortNotesViewer';
import { NetworkingCohortNotesViewer } from './NetworkingCohortNotesViewer';
import { TypescriptCohortNotesViewer } from './TypescriptCohortNotesViewer';
import { PracticeViewer } from './PracticeViewer';
import { RightTopicNavbar } from './RightTopicNavbar';
import { SiteFooter } from './SiteFooter';
import { PanelLeftOpen } from 'lucide-react';

const STORAGE_KEY_COMPLETED = 'interview_prep_completed_v3';
const STORAGE_KEY_BOOKMARKS = 'interview_prep_bookmarks_v3';

export function DashboardLayout() {
  const { topicId, stackId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const content = useContent();
  // Navigation & Filtering
  const [selectedStack, setSelectedStack] = useState<TechStack>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | Difficulty>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('workflow');
  const [backendWorkflowTopic, setBackendWorkflowTopic] = useState<BackendWorkflowTopic>('mvc');
  const [bookmarkedOnly, setBookmarkedOnly] = useState<boolean>(false);
  const [animatedCodeOnly, setAnimatedCodeOnly] = useState<boolean>(false);
  const [activeNavId, setActiveNavId] = useState<string | null>(null);
  const [isSidebarVisible, setIsSidebarVisible] = useState<boolean>(true);

  // Each page starts at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Sync Router URL params to internal state on mount or URL change
  useEffect(() => {
    if (location.pathname.startsWith('/practice')) {
      setViewMode('practice');
      if (stackId) {
        setSelectedStack(stackId as TechStack);
      } else {
        setSelectedStack('javascript');
      }
    } else if (topicId) {
      setViewMode('workflow');
      setBackendWorkflowTopic(topicId as BackendWorkflowTopic);
    } else if (stackId) {
      setViewMode('questions');
      setSelectedStack(stackId as TechStack);
    }
  }, [topicId, stackId, location.pathname]);

  // Persistence States
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_COMPLETED);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BOOKMARKS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Accordion open/close state
  const [openCardIds, setOpenCardIds] = useState<Set<string>>(() => 
    new Set(['react-1', 'java-1', 'js-1', 'node-1', 'exp-1'])
  );

  // Sync with LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_COMPLETED, JSON.stringify(completedIds));
    } catch (e) {
      console.warn('Could not save completedIds to localStorage', e);
    }
  }, [completedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BOOKMARKS, JSON.stringify(bookmarkedIds));
    } catch (e) {
      console.warn('Could not save bookmarkedIds to localStorage', e);
    }
  }, [bookmarkedIds]);

  // Handlers for toggles
  const handleToggleComplete = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleCardOpen = (id: string) => {
    setOpenCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Reset topic & difficulty when stack changes
  const handleSelectStack = (stack: TechStack) => {
    if (viewMode === 'practice') {
      navigate(`/practice/${stack}`);
    } else {
      navigate(`/questions/${stack}`);
    }
  };

  // Filtered questions
  const filteredQuestions = useMemo(() => {
    return (content?.questions ?? []).filter((q) => {
      // Stack filter
      if (selectedStack !== 'all' && q.stack !== selectedStack) {
        return false;
      }
      // Topic filter
      if (selectedTopic !== 'all' && q.topic !== selectedTopic) {
        return false;
      }
      // Difficulty filter
      if (selectedDifficulty !== 'all' && q.difficulty !== selectedDifficulty) {
        return false;
      }
      // Bookmark filter
      if (bookmarkedOnly && !bookmarkedIds.includes(q.id)) {
        return false;
      }
      // Animated code only filter
      if (animatedCodeOnly && (!q.codeExample?.executionSteps || q.codeExample.executionSteps.length === 0)) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const inTitle = q.title.toLowerCase().includes(query);
        const inSummary = q.summary.toLowerCase().includes(query);
        const inTopic = q.topic.toLowerCase().includes(query);
        const inTags = q.tags.some((t) => t.toLowerCase().includes(query));
        const inCode = q.codeExample?.code.toLowerCase().includes(query) || false;
        if (!inTitle && !inSummary && !inTopic && !inTags && !inCode) {
          return false;
        }
      }
      return true;
    });
  }, [content, selectedStack, selectedTopic, selectedDifficulty, bookmarkedOnly, bookmarkedIds, animatedCodeOnly, searchQuery]);

  // Group filtered questions by stack and topic, sorted Beginner to Advanced
  const { groupedByStackAndTopic, questionNumberMap } = useMemo(() => {
    const DIFFICULTY_ORDER: Record<Difficulty, number> = {
      Beginner: 1,
      Intermediate: 2,
      Advanced: 3
    };

    const stackKeys: Exclude<TechStack, 'all'>[] = [
      'html',
      'javascript',
      'python',
      'react',
      'java',
      'node',
      'express',
      'typescript',
      'api',
      'auth',
      'database',
      'middleware',
      'reactnative',
      'devops'
    ];

    const result: Record<Exclude<TechStack, 'all'>, { topic: string; questions: Question[] }[]> = {
      html: [],
      javascript: [],
      python: [],
      react: [],
      java: [],
      node: [],
      express: [],
      typescript: [],
      api: [],
      auth: [],
      database: [],
      middleware: [],
      reactnative: [],
      devops: []
    };

    const numberMap = new Map<string, number>();
    let counter = 1;

    stackKeys.forEach((stackKey) => {
      const questionsInStack = filteredQuestions.filter((q) => q.stack === stackKey);
      if (questionsInStack.length === 0) return;

      // Group by topic preserving the natural curriculum order
      const topicMap = new Map<string, Question[]>();
      questionsInStack.forEach((q) => {
        if (!topicMap.has(q.topic)) {
          topicMap.set(q.topic, []);
        }
        topicMap.get(q.topic)!.push(q);
      });

      const topicGroups = Array.from(topicMap.entries()).map(([topic, questions]) => ({
        topic,
        questions
      }));

      // Assign sequential question numbers
      topicGroups.forEach((group) => {
        group.questions.forEach((q) => {
          numberMap.set(q.id, counter++);
        });
      });

      result[stackKey] = topicGroups;
    });

    return { groupedByStackAndTopic: result, questionNumberMap: numberMap };
  }, [filteredQuestions]);

  // Scrollspy observer for active topic and questions
  useEffect(() => {
    if (viewMode !== 'questions') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNavId(entry.target.id);
          }
        });
      },
      { rootMargin: '-10% 0px -70% 0px' }
    );

    const questionElements = document.querySelectorAll('[id^="question-card-"]');
    questionElements.forEach((el) => observer.observe(el));

    const topicElements = document.querySelectorAll('[id^="topic-section-"]');
    topicElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [viewMode, filteredQuestions, groupedByStackAndTopic]);

  const handleSelectQuestion = (questionId: string) => {
    setOpenCardIds((prev) => new Set(prev).add(questionId));
    setActiveNavId(`question-card-${questionId}`);
    const el = document.getElementById(`question-card-${questionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('bg-surface');
      setTimeout(() => {
        el.classList.remove('bg-surface');
      }, 1600);
    }
  };

  const handleSelectTopic = (topicSlug: string) => {
    setActiveNavId(`topic-section-${topicSlug}`);
    const el = document.getElementById(`topic-section-${topicSlug}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      {/* Global Header */}
      <Header
        selectedStack={selectedStack}
        onSelectStack={handleSelectStack}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        viewMode={viewMode}
        onChangeViewMode={(mode) => {
          if (mode === 'workflow') navigate(`/flows/${backendWorkflowTopic}`);
          else if (mode === 'practice') navigate(`/practice`);
          else navigate(`/questions/${selectedStack}`);
        }}
        backendWorkflowTopic={backendWorkflowTopic}
        onSelectBackendWorkflowTopic={(topic) => navigate(`/flows/${topic}`)}
        bookmarkedOnly={bookmarkedOnly}
        onToggleBookmarkedOnly={() => setBookmarkedOnly((prev) => !prev)}
        bookmarkedCount={bookmarkedIds.length}
      />

      {/* Main Content Area */}
      {!content ? (
        <p role="status" className="flex-1 px-4 py-24 text-center text-muted">
          Loading…
        </p>
      ) : viewMode === 'workflow' ? (
        <div className="flex-1">
          {backendWorkflowTopic === 'auth' ? (
            <AuthCohortNotesViewer />
          ) : backendWorkflowTopic === 'api' ? (
            <ApiCohortNotesViewer />
          ) : backendWorkflowTopic === 'crud' ? (
            <CrudCohortNotesViewer />
          ) : backendWorkflowTopic === 'middleware' ? (
            <MiddlewareCohortNotesViewer />
          ) : backendWorkflowTopic === 'mvc' ? (
            <LayeredMvcCohortNotesViewer />
          ) : backendWorkflowTopic === 'typescript' ? (
            <TypescriptCohortNotesViewer />
          ) : backendWorkflowTopic === 'react' ? (
            <ReactCohortNotesViewer />
          ) : backendWorkflowTopic === 'os-memory' ? (
            <OsMemoryCohortNotesViewer />
          ) : backendWorkflowTopic === 'networking' ? (
            <NetworkingCohortNotesViewer />
          ) : (
            <BackendWorkflowViewer 
              selectedTopic={backendWorkflowTopic} 
            />
          )}
        </div>
      ) : viewMode === 'practice' ? (
        <div className="flex-1">
          <PracticeViewer key={selectedStack} selectedStack={selectedStack} />
        </div>
      ) : (
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 sm:px-6">
          <div className="flex items-start gap-10 xl:gap-14">
            {isSidebarVisible && (
              <aside className="sticky top-[var(--header-height)] hidden w-72 shrink-0 lg:block">
                <RightTopicNavbar
                  groupedByStackAndTopic={groupedByStackAndTopic}
                  questionNumberMap={questionNumberMap}
                  completedIds={completedIds}
                  activeId={activeNavId}
                  onSelectQuestion={handleSelectQuestion}
                  onSelectTopic={handleSelectTopic}
                  onToggleHide={() => setIsSidebarVisible(false)}
                />
              </aside>
            )}

            <div className="min-w-0 flex-1 py-8 sm:py-10">
              {!isSidebarVisible && (
                <button
                  type="button"
                  onClick={() => setIsSidebarVisible(true)}
                  className="mb-6 hidden items-center gap-2 text-sm font-medium text-muted hover:text-ink lg:inline-flex"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                  Show contents
                </button>
              )}

              {filteredQuestions.length === 0 ? (
                <div className="py-20 text-center">
                  <h2 className="text-xl font-semibold">
                    {bookmarkedOnly && !searchQuery ? 'No saved questions here yet' : 'No questions match'}
                  </h2>
                  <p className="mx-auto mt-2 max-w-sm text-muted">
                    {bookmarkedOnly && !searchQuery
                      ? 'Use the bookmark beside a question to save it.'
                      : 'Try a different search, or go back to the full list.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStack('all');
                      setSelectedTopic('all');
                      setSelectedDifficulty('all');
                      setAnimatedCodeOnly(false);
                      setSearchQuery('');
                      setBookmarkedOnly(false);
                    }}
                    className="mt-6 h-11 rounded-md bg-ink px-5 font-medium text-paper transition-opacity hover:opacity-85"
                  >
                    Show all questions
                  </button>
                </div>
              ) : (
                <div className="space-y-16">
                  {(Object.keys(groupedByStackAndTopic) as (keyof typeof groupedByStackAndTopic)[]).map((stackKey) => {
                    const topicGroups = groupedByStackAndTopic[stackKey];
                    if (topicGroups.length === 0) return null;

                    const stackQuestions = topicGroups.flatMap((t) => t.questions);
                    const completedCount = stackQuestions.filter((q) => completedIds.includes(q.id)).length;

                    return (
                      <section key={stackKey} id={`section-${stackKey}`}>
                        <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.02em] sm:text-4xl">
                          {STACK_CONFIG[stackKey].label}
                        </h1>
                        <p className="mt-1 text-muted">
                          {stackQuestions.length} {stackQuestions.length === 1 ? 'question' : 'questions'}, {completedCount} done
                        </p>

                        {topicGroups.map((group) => (
                          <div
                            key={group.topic}
                            id={`topic-section-${group.topic.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                            className="mt-10"
                          >
                            <h2 className="border-b border-ink pb-3 text-xl font-semibold tracking-tight">{group.topic}</h2>
                            {group.questions.map((q) => (
                              <QuestionCard
                                key={q.id}
                                question={q}
                                questionNumber={questionNumberMap.get(q.id)}
                                isCompleted={completedIds.includes(q.id)}
                                isBookmarked={bookmarkedIds.includes(q.id)}
                                isOpen={openCardIds.has(q.id)}
                                onToggleOpen={() => handleToggleCardOpen(q.id)}
                                onToggleComplete={() => handleToggleComplete(q.id)}
                                onToggleBookmark={() => handleToggleBookmark(q.id)}
                              />
                            ))}
                          </div>
                        ))}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      <SiteFooter />
    </div>
  );
}
