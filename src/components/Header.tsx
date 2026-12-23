import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import { TechStack, ViewMode, BackendWorkflowTopic } from '../types';
import { AccountButton } from './AccountButton';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  selectedStack: TechStack;
  onSelectStack: (stack: TechStack) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  backendWorkflowTopic: BackendWorkflowTopic;
  onSelectBackendWorkflowTopic: (topic: BackendWorkflowTopic) => void;
  bookmarkedOnly: boolean;
  onToggleBookmarkedOnly: () => void;
  bookmarkedCount: number;
}

export const STACK_CONFIG: Record<TechStack, { label: string }> = {
  all: { label: 'All' },
  html: { label: 'HTML' },
  javascript: { label: 'JavaScript' },
  python: { label: 'Python' },
  react: { label: 'React' },
  java: { label: 'Java' },
  node: { label: 'Node.js' },
  express: { label: 'Express' },
  typescript: { label: 'TypeScript' },
  api: { label: 'REST API' },
  auth: { label: 'Auth (JWT)' },
  database: { label: 'Database' },
  middleware: { label: 'Middleware' },
  reactnative: { label: 'React Native' },
  devops: { label: 'DevOps' }
};

export const FLOW_TOPICS: { id: BackendWorkflowTopic; label: string; tags: string }[] = [
  { id: 'mvc', label: 'Layered MVC', tags: 'mvc architecture design pattern models views controllers routes' },
  { id: 'api', label: 'REST API', tags: 'http methods verbs status codes stateless json api endpoints post get' },
  { id: 'auth', label: 'Auth (JWT)', tags: 'jwt tokens bcrypt hashing password security login register authentication authorization' },
  { id: 'crud', label: 'CRUD & DB', tags: 'sql nosql orm create read update delete postgres mongodb database persistence' },
  { id: 'middleware', label: 'Middleware', tags: 'express next logger cors error handling request response' },
  { id: 'typescript', label: 'TypeScript', tags: 'typescript types interfaces generics static typed' },
  { id: 'react', label: 'React', tags: 'react web frontend spa components props state hooks' },
  { id: 'os-memory', label: 'OS & Memory', tags: 'os memory heap stack processes threads' },
  { id: 'networking', label: 'Networking', tags: 'networking tcp ip udp dns http sockets routing' },
  { id: 'devops', label: 'DevOps', tags: 'devops deployment ci cd docker containers cloud aws linux' }
];

const MODES: { mode: ViewMode; id: string; label: string }[] = [
  { mode: 'workflow', id: 'btn-nav-flow', label: 'Flows' },
  { mode: 'questions', id: 'btn-nav-question', label: 'Questions' },
  { mode: 'practice', id: 'btn-nav-practice', label: 'Practice' }
];

const STACKS = Object.keys(STACK_CONFIG) as TechStack[];

export const Header: React.FC<HeaderProps> = ({
  selectedStack,
  onSelectStack,
  searchQuery,
  onSearchChange,
  viewMode,
  onChangeViewMode,
  backendWorkflowTopic,
  onSelectBackendWorkflowTopic,
  bookmarkedOnly,
  onToggleBookmarkedOnly,
  bookmarkedCount
}) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const canSearch = viewMode !== 'practice';
  const query = searchQuery.trim().toLowerCase();

  const tabs =
    viewMode === 'workflow'
      ? FLOW_TOPICS.filter((t) => t.label.toLowerCase().includes(query) || t.tags.includes(query)).map((t) => ({
          key: t.id as string,
          id: `tab-flow-${t.id}`,
          label: t.label,
          isSelected: t.id === backendWorkflowTopic,
          onSelect: () => onSelectBackendWorkflowTopic(t.id)
        }))
      : STACKS.map((stack) => ({
          key: stack as string,
          id: `filter-stack-${stack}`,
          label: STACK_CONFIG[stack].label,
          isSelected: stack === selectedStack,
          onSelect: () => onSelectStack(stack)
        }));
  const selectedKey = tabs.find((t) => t.isSelected)?.key;

  // Keep the selected tab in view on narrow screens
  useEffect(() => {
    const strip = stripRef.current;
    const tab = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (strip && tab) strip.scrollLeft = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
  }, [viewMode, selectedKey]);

  const renderSearch = (id: string, autoFocus = false) => (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        id={id}
        type="text"
        autoFocus={autoFocus}
        aria-label={viewMode === 'questions' ? 'Search questions' : 'Search flows'}
        placeholder={viewMode === 'questions' ? 'Search questions' : 'Search flows'}
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        className="h-10 w-full rounded-md border border-rule bg-paper pl-9 pr-9 text-base text-ink placeholder:text-muted focus:border-ink focus:outline-none md:h-9 md:text-sm"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => onSearchChange('')}
          className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-muted hover:text-ink"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );

  return (
    // On phones the logo row scrolls away and the two navigation rows stay.
    <header className="sticky -top-14 z-40 border-b border-rule bg-paper md:top-0">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="flex h-14 items-center gap-1 md:gap-8">
          <Logo />
          <div className="hidden h-full md:block">
            <ModeTabs viewMode={viewMode} onChange={onChangeViewMode} idSuffix="" />
          </div>
          <div className="flex-1" />
          {canSearch && (
            <>
              <div className="hidden w-64 md:block">{renderSearch('search-input')}</div>
              <button
                type="button"
                onClick={() => {
                  if (isSearchOpen) onSearchChange('');
                  setIsSearchOpen(!isSearchOpen);
                }}
                aria-expanded={isSearchOpen}
                aria-label={isSearchOpen ? 'Close search' : 'Open search'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink md:hidden"
              >
                {isSearchOpen ? <X className="h-[18px] w-[18px]" /> : <Search className="h-[18px] w-[18px]" />}
              </button>
            </>
          )}
          <ThemeToggle />
          <AccountButton />
        </div>

        <div className="h-11 md:hidden">
          <ModeTabs viewMode={viewMode} onChange={onChangeViewMode} idSuffix="-mobile" fill />
        </div>
        {canSearch && isSearchOpen && <div className="py-2 md:hidden">{renderSearch('search-input-mobile', true)}</div>}
      </div>

      <div className="border-t border-rule">
        <div className="mx-auto flex max-w-[1280px] items-center sm:px-6">
          <nav
            ref={stripRef}
            aria-label={viewMode === 'workflow' ? 'Flow topics' : 'Subjects'}
            className="no-scrollbar relative flex min-w-0 flex-1 gap-1 overflow-x-auto px-2 py-1.5 sm:px-0"
          >
            {tabs.map((tab) => (
              <button
                key={tab.key}
                id={tab.id}
                type="button"
                onClick={tab.onSelect}
                aria-current={tab.isSelected ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                  tab.isSelected ? 'bg-ink font-medium text-paper' : 'text-muted hover:bg-surface hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
            {!tabs.length && <span className="px-2.5 py-1.5 text-sm text-muted">No flows match your search</span>}
          </nav>

          {viewMode === 'questions' && (
            <button
              id="filter-bookmarked-btn"
              type="button"
              onClick={onToggleBookmarkedOnly}
              aria-pressed={bookmarkedOnly}
              aria-label={`Show saved questions only (${bookmarkedCount} saved)`}
              className={`ml-1 flex h-11 shrink-0 items-center gap-1.5 border-l border-rule px-4 text-sm md:pr-0 ${
                bookmarkedOnly ? 'font-medium text-accent' : 'text-muted hover:text-ink'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${bookmarkedOnly ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">Saved</span>
              <span className="tabular-nums">{bookmarkedCount}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

interface ModeTabsProps {
  viewMode: ViewMode;
  onChange: (mode: ViewMode) => void;
  /** The tabs are rendered once for phones and once for wider screens. */
  idSuffix: string;
  fill?: boolean;
}

function ModeTabs({ viewMode, onChange, idSuffix, fill }: ModeTabsProps) {
  return (
    <nav aria-label="Main" className={`flex h-full ${fill ? '' : 'gap-6'}`}>
      {MODES.map(({ mode, id, label }) => (
        <button
          key={mode}
          id={`${id}${idSuffix}`}
          type="button"
          onClick={() => onChange(mode)}
          aria-current={viewMode === mode ? 'page' : undefined}
          className={`h-full border-b-2 text-sm font-medium transition-colors ${fill ? 'flex-1' : ''} ${
            viewMode === mode ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
