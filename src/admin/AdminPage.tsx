import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Loader2, LogOut, Plus, Search, Trash2 } from 'lucide-react';
import { STACK_CONFIG } from '../components/Header';
import { STACK_KEYS, type StackKey } from '../lib/stacks';
import type { SiteContent } from '../types';
import { adminApi, ApiError } from './api';
import { CONTENT_TYPES, emptyValue, SCHEMAS, type ContentType } from './schema';
import { iconButtonClass, inputClass, move, SchemaField } from './SchemaForm';

const TABS: Record<ContentType, { label: string; item: string }> = {
  questions: { label: 'Interview questions', item: 'question' },
  practice: { label: 'Practice', item: 'section' },
  flows: { label: 'Flow topics', item: 'topic' },
};

const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50';

interface Item {
  id: string;
  title: string;
  /** The heading the site lists this item under. */
  group: string;
  note: string;
  value: Record<string, unknown>;
}

function listItems(content: SiteContent, type: ContentType, stack: StackKey): Item[] {
  if (type === 'questions') {
    return content.questions
      .filter((q) => q.stack === stack)
      .map((q) => ({ id: q.id, title: q.title, group: q.topic, note: q.difficulty, value: { ...q } }));
  }
  if (type === 'practice') {
    return (content.practice[stack] ?? []).flatMap(({ group, sections }) =>
      sections.map((s) => ({
        id: s.id,
        title: s.title,
        group,
        note: `${s.questions.length} exercises`,
        value: { group, title: s.title, questions: s.questions },
      })),
    );
  }
  return Object.entries(content.flows).map(([id, topic]) => ({ id, title: topic.title, group: '', note: `/flows/${id}`, value: { ...topic } }));
}

/** Groups items the way the site does: by heading, in order of first appearance. */
function groupItems(items: Item[]): Item[][] {
  const groups = new Map<string, Item[]>();
  for (const item of items) groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  return [...groups.values()];
}

const viewLink = (type: ContentType, stack: StackKey, id?: string) =>
  type === 'flows' ? `/flows/${id}` : `/${type}/${stack}`;

function SignIn({ message, onSignedIn }: { message: string; onSignedIn: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(message);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await adminApi.signIn(password);
      onSignedIn();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 font-sans text-slate-100">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-lg font-bold">Interview Master admin</h1>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-300">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-rose-400">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
        </button>
      </form>
    </main>
  );
}

interface EditorProps {
  type: ContentType;
  item?: Item;
  initial: Record<string, unknown>;
  onSave: (value: unknown) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}

function Editor({ type, item, initial, onSave, onDelete, onClose }: EditorProps) {
  const [value, setValue] = useState<unknown>(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const changed = value !== initial;

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const close = () => {
    if (!changed || window.confirm('Leave without saving your changes?')) onClose();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => onSave(value));
      }}
    >
      <button type="button" onClick={close} className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-100">
        <ArrowLeft className="h-4 w-4" /> Back to list
      </button>
      <h2 className="mb-5 text-xl font-bold">{item ? item.title : `New ${TABS[type].item}`}</h2>

      <SchemaField field={SCHEMAS[type]} value={value} onChange={setValue} hideLabel />

      <div className="sticky bottom-0 -mx-4 mt-8 border-t border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur">
        {error && (
          <p role="alert" className="mb-2 text-sm text-rose-400">
            {error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={busy || !changed} className={primaryButton}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
          </button>
          <button type="button" onClick={close} className="px-2 py-2 text-sm text-slate-300 hover:text-white">
            Cancel
          </button>
          {onDelete && (
            <button
              type="button"
              disabled={busy}
              className="ml-auto inline-flex items-center gap-1.5 px-2 py-2 text-sm text-rose-400 hover:text-rose-300"
              onClick={() => window.confirm(`Delete "${item?.title}"? This can't be undone.`) && run(onDelete)}
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

interface ItemListProps {
  type: ContentType;
  items: Item[];
  busy: boolean;
  onOpen: (id: string) => void;
  onReorder: (ids: string[]) => void;
}

function ItemList({ type, items, busy, onOpen, onReorder }: ItemListProps) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const groups = groupItems(items);
  const canReorder = type !== 'flows' && !query;

  const reorder = (next: Item[][]) => onReorder(next.flat().map((item) => item.id));
  const arrows = (name: string, index: number, count: number, onMove: (to: number) => void) =>
    canReorder && (
      <>
        <button type="button" className={iconButtonClass} disabled={busy || index === 0} aria-label={`Move ${name} up`} onClick={() => onMove(index - 1)}>
          <ArrowUp className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={iconButtonClass}
          disabled={busy || index === count - 1}
          aria-label={`Move ${name} down`}
          onClick={() => onMove(index + 1)}
        >
          <ArrowDown className="h-4 w-4" />
        </button>
      </>
    );

  return (
    <div className="space-y-5">
      {items.length > 5 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            aria-label="Search this section"
            placeholder="Search this section"
            className={`${inputClass} pl-9`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}

      {!items.length && <p className="py-10 text-center text-sm text-slate-400">Nothing in this section yet.</p>}

      {groups.map((group, g) => {
        const visible = group.filter((item) => `${item.title} ${item.group}`.toLowerCase().includes(query));
        if (!visible.length) return null;
        const name = group[0].group;
        return (
          <section key={name}>
            {name && (
              <div className="mb-1.5 flex items-center">
                <h2 className="min-w-0 flex-1 text-sm font-semibold text-slate-300">{name}</h2>
                {arrows(name, g, groups.length, (to) => reorder(move(groups, g, to)))}
              </div>
            )}
            <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60">
              {visible.map((item, i) => (
                <li key={item.id} className="flex items-center pr-1">
                  <button type="button" onClick={() => onOpen(item.id)} className="min-w-0 flex-1 px-4 py-3 text-left hover:text-sky-300">
                    <span className="block text-sm">{item.title}</span>
                    <span className="block text-xs text-slate-500">{item.note}</span>
                  </button>
                  {arrows(item.title, i, group.length, (to) => reorder(groups.map((other) => (other === group ? move(group, i, to) : other))))}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export default function AdminPage() {
  const [params, setParams] = useSearchParams();
  const [content, setContent] = useState<SiteContent | null>(null);
  const [signInMessage, setSignInMessage] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const type = CONTENT_TYPES.find((t) => t === params.get('type')) ?? 'questions';
  const stack = STACK_KEYS.find((s) => s === params.get('section')) ?? (type === 'practice' ? 'javascript' : 'html');
  const openId = params.get('item');

  const load = useCallback(async () => {
    setError('');
    try {
      setContent(await adminApi.load());
      setSignInMessage(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setSignInMessage('');
      else if (e instanceof ApiError && e.status === 503) setSignInMessage(e.message);
      else setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    document.title = 'Admin · Interview Master';
    load();
  }, [load]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [type, stack, openId]);

  const go = (next: { type?: ContentType; section?: string; item?: string }) => {
    setNotice('');
    setParams({ type, ...((next.type ?? type) === type ? { section: stack } : {}), ...next });
  };

  if (signInMessage !== null) return <SignIn message={signInMessage} onSignedIn={load} />;

  if (!content) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-4 font-sans text-slate-300">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button type="button" className={primaryButton} onClick={load}>
              Try again
            </button>
          </>
        ) : (
          <Loader2 className="h-8 w-8 animate-spin text-sky-500" aria-label="Loading" />
        )}
      </main>
    );
  }

  const items = listItems(content, type, stack);
  const openItem = items.find((item) => item.id === openId);
  const isNew = openId === 'new' && type !== 'flows';

  const reorder = async (ids: string[]) => {
    setBusy(true);
    setError('');
    try {
      await adminApi.reorder(type, stack, ids);
    } catch (e) {
      setError((e as Error).message);
    }
    await load();
    setBusy(false);
  };

  const finish = async (message: string, section: string = stack) => {
    await load();
    go({ section });
    setNotice(message);
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto max-w-4xl px-4 pt-3">
          <div className="flex items-center gap-4">
            <h1 className="flex-1 font-bold">Interview Master admin</h1>
            <Link to="/" className="text-sm text-slate-400 hover:text-slate-100">
              View site
            </Link>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-100"
              onClick={async () => {
                await adminApi.signOut();
                setContent(null);
                setSignInMessage('');
              }}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
          <nav aria-label="Content" className="mt-3 flex gap-5 overflow-x-auto">
            {CONTENT_TYPES.map((tab) => (
              <button
                key={tab}
                type="button"
                aria-current={tab === type ? 'page' : undefined}
                onClick={() => go({ type: tab })}
                className={`whitespace-nowrap border-b-2 pb-2.5 text-sm font-medium ${
                  tab === type ? 'border-sky-400 text-sky-300' : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {TABS[tab].label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        {openItem || isNew ? (
          <Editor
            key={`${type}-${stack}-${openId}`}
            type={type}
            item={openItem}
            initial={
              openItem?.value ?? { ...(emptyValue(SCHEMAS[type]) as Record<string, unknown>), ...(type === 'questions' ? { stack } : {}) }
            }
            onClose={() => go({})}
            onSave={async (value) => {
              await adminApi.save(type, openItem?.id, stack, value);
              await finish('Saved. It shows on the site within a minute.', type === 'questions' ? (value as { stack: string }).stack : stack);
            }}
            onDelete={
              openItem && type !== 'flows'
                ? async () => {
                    await adminApi.remove(type, openItem.id, stack);
                    await finish('Deleted. It leaves the site within a minute.');
                  }
                : undefined
            }
          />
        ) : (
          <>
            {type === 'flows' ? (
              <p className="mb-5 text-sm text-slate-400">
                DevOps is the only topic here that the site's menu links to. The others open at the address shown. Layered MVC,
                REST API, Auth, CRUD, Middleware, TypeScript, React, OS &amp; Memory and Networking are hand-built pages that can
                only be changed in the code.
              </p>
            ) : (
              <div className="mb-5 flex flex-wrap items-end gap-3">
                <div className="min-w-48 flex-1">
                  <label htmlFor="section" className="mb-1.5 block text-sm font-medium text-slate-300">
                    Section
                  </label>
                  <select id="section" className={inputClass} value={stack} onChange={(e) => go({ section: e.target.value })}>
                    {STACK_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {STACK_CONFIG[key].label} ({listItems(content, type, key).length})
                      </option>
                    ))}
                  </select>
                </div>
                <Link
                  to={viewLink(type, stack)}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-1 py-2 text-sm text-slate-400 hover:text-slate-100"
                >
                  <ExternalLink className="h-4 w-4" /> View
                </Link>
                <button type="button" className={primaryButton} onClick={() => go({ item: 'new' })}>
                  <Plus className="h-4 w-4" /> Add {TABS[type].item}
                </button>
              </div>
            )}

            {notice && (
              <p role="status" className="mb-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" className="mb-5 text-sm text-rose-400">
                {error}
              </p>
            )}

            <ItemList key={`${type}-${stack}`} type={type} items={items} busy={busy} onOpen={(item) => go({ item })} onReorder={reorder} />
          </>
        )}
      </main>
    </div>
  );
}
