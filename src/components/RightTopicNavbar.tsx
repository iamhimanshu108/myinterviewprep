import React, { useState } from 'react';
import { TechStack, Question } from '../types';
import { STACK_CONFIG } from './Header';
import { Check, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, PanelLeftClose } from 'lucide-react';

interface TopicGroup {
  topic: string;
  questions: Question[];
}

interface RightTopicNavbarProps {
  groupedByStackAndTopic: Record<Exclude<TechStack, 'all'>, TopicGroup[]>;
  questionNumberMap: Map<string, number>;
  completedIds: string[];
  activeId: string | null;
  onSelectQuestion: (questionId: string) => void;
  onSelectTopic: (topicSlug: string) => void;
  onToggleHide?: () => void;
}

export const RightTopicNavbar: React.FC<RightTopicNavbarProps> = ({
  groupedByStackAndTopic,
  questionNumberMap,
  completedIds,
  activeId,
  onSelectQuestion,
  onSelectTopic,
  onToggleHide
}) => {
  // Track collapsed topics (set of topic strings)
  const [collapsedTopics, setCollapsedTopics] = useState<Set<string>>(new Set());

  // Flatten all questions for stats
  const allTopicGroups: TopicGroup[] = (Object.values(groupedByStackAndTopic) as TopicGroup[][]).flat();
  const allQuestions = allTopicGroups.flatMap((tg) => tg.questions);
  const totalQuestions = allQuestions.length;
  const completedCount = allQuestions.filter((q) => completedIds.includes(q.id)).length;
  const progressPercent = totalQuestions > 0 ? Math.round((completedCount / totalQuestions) * 100) : 0;

  const toggleTopicCollapse = (topicName: string) => {
    setCollapsedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topicName)) {
        next.delete(topicName);
      } else {
        next.add(topicName);
      }
      return next;
    });
  };

  const handleToggleAllSubmenus = () => {
    if (collapsedTopics.size > 0) {
      // Expand all
      setCollapsedTopics(new Set());
    } else {
      // Collapse all
      setCollapsedTopics(new Set(allTopicGroups.map((g) => g.topic)));
    }
  };

  if (totalQuestions === 0) return null;

  const iconButton = 'flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink';

  return (
    <nav aria-label="Topics and questions" className="flex h-[calc(100vh-var(--header-height))] flex-col border-r border-rule pt-8">
      <div className="pb-4 pr-4">
        <div className="flex items-center">
          <h2 className="flex-1 font-semibold">Contents</h2>
          <button
            type="button"
            onClick={handleToggleAllSubmenus}
            className={iconButton}
            title={collapsedTopics.size > 0 ? 'Show questions' : 'Show topics only'}
            aria-label={collapsedTopics.size > 0 ? 'Show questions' : 'Show topics only'}
          >
            {collapsedTopics.size > 0 ? <ChevronsUpDown className="h-4 w-4" /> : <ChevronsDownUp className="h-4 w-4" />}
          </button>
          {onToggleHide && (
            <button type="button" onClick={onToggleHide} className={iconButton} title="Hide contents" aria-label="Hide contents">
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-rule">
          <div className="h-full bg-ok transition-all" style={{ width: `${progressPercent}%` }} />
        </div>
        <p className="mt-2 text-sm tabular-nums text-muted">
          {completedCount} of {totalQuestions} done
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto pb-10 pr-4 [scrollbar-width:thin]">
        {(Object.keys(groupedByStackAndTopic) as (keyof typeof groupedByStackAndTopic)[]).map((stackKey) => {
          const topicGroups = groupedByStackAndTopic[stackKey];
          if (!topicGroups || topicGroups.length === 0) return null;

          return (
            <div key={stackKey}>
              <h3 className="mb-1 text-sm text-muted">{STACK_CONFIG[stackKey].label}</h3>
              {topicGroups.map((group) => {
                const topicSlug = group.topic.toLowerCase().replace(/[^a-z0-9]/g, '-');
                const isCollapsed = collapsedTopics.has(group.topic);
                const isTopicActive = activeId === `topic-section-${topicSlug}`;

                return (
                  <div key={group.topic} className="mb-2">
                    <div className="flex items-start">
                      <button
                        type="button"
                        onClick={() => onSelectTopic(topicSlug)}
                        className={`min-w-0 flex-1 py-1.5 text-left text-sm font-medium leading-snug hover:text-accent ${isTopicActive ? 'text-accent' : ''}`}
                      >
                        {group.topic}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleTopicCollapse(group.topic)}
                        aria-expanded={!isCollapsed}
                        aria-label={`${isCollapsed ? 'Show' : 'Hide'} questions in ${group.topic}`}
                        className="p-2 text-muted hover:text-ink"
                      >
                        {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    {!isCollapsed &&
                      group.questions.map((q) => {
                        const isCompleted = completedIds.includes(q.id);
                        const isActive = activeId === `question-card-${q.id}`;
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => onSelectQuestion(q.id)}
                            aria-current={isActive ? 'location' : undefined}
                            title={q.title}
                            className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm ${
                              isActive ? 'bg-surface font-medium text-ink' : 'text-muted hover:text-ink'
                            }`}
                          >
                            <span className="w-6 shrink-0 text-right tabular-nums">
                              {isCompleted ? <Check className="ml-auto h-3.5 w-3.5 text-ok" aria-label="Done" /> : questionNumberMap.get(q.id)}
                            </span>
                            <span className="truncate">{q.title}</span>
                          </button>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </nav>
  );
};
