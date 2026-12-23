import React, { useId, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { emptyValue, type Field, type ObjectField } from './schema';

export const inputClass =
  'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none';
export const iconButtonClass =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:pointer-events-none disabled:opacity-30';
const addButtonClass =
  'inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-700 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-sky-500 hover:text-sky-300';

type Dict = Record<string, unknown>;

interface FieldProps<F extends Field = Field> {
  field: F;
  value: unknown;
  onChange: (value: unknown) => void;
  /** The object this field sits in, for fields that depend on a sibling. */
  parent?: Dict;
  hideLabel?: boolean;
}

export const move = <T,>(items: T[], from: number, to: number): T[] => {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

const isSimple = (field: Field) => !['object', 'list', 'map'].includes(field.kind);

/** A short name for a collapsed entry: its first filled-in text field. */
const summarize = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value !== 'object' || value === null) return '';
  return String(Object.values(value).find((v) => typeof v === 'string' && v.trim()) ?? '');
};

function InputField({ field, value, onChange, parent, hideLabel }: FieldProps) {
  const id = useId();
  const text = typeof value === 'string' ? value : '';

  let input: React.ReactNode;
  if (field.kind === 'select') {
    input = (
      <select id={id} className={inputClass} value={text} onChange={(e) => onChange(e.target.value)}>
        {field.options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    );
  } else if (field.kind === 'choice') {
    const options = Array.isArray(parent?.[field.from]) ? (parent[field.from] as string[]) : [];
    input = (
      <select id={id} className={inputClass} value={String(value ?? '')} onChange={(e) => onChange(Number(e.target.value))}>
        {Number(value) >= options.length && <option value={String(value)}>Choose one</option>}
        {options.map((option, i) => (
          <option key={i} value={i}>
            {i + 1}. {option}
          </option>
        ))}
      </select>
    );
  } else if (field.kind === 'number') {
    input = (
      <input
        id={id}
        type="number"
        min={0}
        className={inputClass}
        value={typeof value === 'number' ? value : ''}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      />
    );
  } else if (field.kind === 'text') {
    input = <input id={id} type="text" className={inputClass} value={text} onChange={(e) => onChange(e.target.value)} />;
  } else {
    const code = field.kind === 'code';
    input = (
      <textarea
        id={id}
        spellCheck={!code}
        rows={Math.min(Math.max(text.split('\n').length + 1, 3), 22)}
        className={`${inputClass} ${code ? 'overflow-x-auto whitespace-pre font-mono text-[13px]' : ''}`}
        value={text}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <div>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-medium text-slate-300'}>
        {field.label}
        {field.optional && <span className="font-normal text-slate-500"> (optional)</span>}
      </label>
      {input}
      {!hideLabel && field.hint && <p className="mt-1 text-xs text-slate-500">{field.hint}</p>}
    </div>
  );
}

function Heading({ field, count }: { field: Field; count?: number }) {
  return (
    <div className="mb-2">
      <h3 className="text-sm font-semibold text-slate-200">
        {field.label}
        {count !== undefined && <span className="font-normal text-slate-500"> · {count}</span>}
        {field.optional && <span className="font-normal text-slate-500"> (optional)</span>}
      </h3>
      {field.hint && <p className="text-xs text-slate-500">{field.hint}</p>}
    </div>
  );
}

function ListField({ field, value, onChange }: FieldProps<Extract<Field, { kind: 'list' }>>) {
  const items = Array.isArray(value) ? value : [];
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const simple = isSimple(field.of);

  const reorder = (from: number, to: number) => {
    onChange(move(items, from, to));
    if (openIndex === from) setOpenIndex(to);
    else if (openIndex === to) setOpenIndex(from);
  };

  return (
    <div>
      <Heading field={field} count={items.length} />
      <div className="space-y-2">
        {items.map((item, i) => {
          const isOpen = openIndex === i;
          const editor = (
            <SchemaField
              field={field.of}
              value={item}
              hideLabel
              onChange={(next) => onChange(items.map((old, j) => (j === i ? next : old)))}
            />
          );
          const name = `${field.itemLabel} ${i + 1}`;
          return (
            <div key={i} className={simple ? '' : 'rounded-lg border border-slate-800 bg-slate-900/50'}>
              <div className="flex items-start gap-1">
                {simple ? (
                  <div className="min-w-0 flex-1">{editor}</div>
                ) : (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-sm text-slate-200"
                  >
                    {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                    <span className="shrink-0 text-slate-500">{i + 1}.</span>
                    <span className="truncate">{summarize(item) || `New ${field.itemLabel.toLowerCase()}`}</span>
                  </button>
                )}
                <button type="button" className={iconButtonClass} disabled={i === 0} aria-label={`Move ${name} up`} onClick={() => reorder(i, i - 1)}>
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className={iconButtonClass}
                  disabled={i === items.length - 1}
                  aria-label={`Move ${name} down`}
                  onClick={() => reorder(i, i + 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className={`${iconButtonClass} hover:text-rose-400`}
                  aria-label={`Remove ${name}`}
                  onClick={() => {
                    onChange(items.filter((_, j) => j !== i));
                    setOpenIndex(null);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {!simple && isOpen && <div className="border-t border-slate-800 p-3 sm:p-4">{editor}</div>}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className={`${addButtonClass} ${items.length ? 'mt-2' : ''}`}
        onClick={() => {
          onChange([...items, emptyValue(field.of)]);
          setOpenIndex(items.length);
        }}
      >
        <Plus className="h-4 w-4" /> Add {field.itemLabel.toLowerCase()}
      </button>
    </div>
  );
}

function MapField({ field, value, onChange }: FieldProps<Extract<Field, { kind: 'map' }>>) {
  const entries = Object.entries((value ?? {}) as Dict);
  const [openKey, setOpenKey] = useState<string | null>(null);

  const add = () => {
    let n = entries.length + 1;
    while (entries.some(([key]) => key === `example-${n}`)) n++;
    onChange({ ...(value as Dict), [`example-${n}`]: emptyValue(field.of) });
    setOpenKey(`example-${n}`);
  };

  return (
    <div>
      <Heading field={field} count={entries.length} />
      <div className="space-y-2">
        {entries.map(([key, item]) => {
          const isOpen = openKey === key;
          return (
            <div key={key} className="rounded-lg border border-slate-800 bg-slate-900/50">
              <div className="flex items-start gap-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenKey(isOpen ? null : key)}
                  className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-sm text-slate-200"
                >
                  {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                  <span className="truncate">{String((item as Dict).frameworkName || `New ${field.itemLabel.toLowerCase()}`)}</span>
                </button>
                <button
                  type="button"
                  className={`${iconButtonClass} hover:text-rose-400`}
                  aria-label={`Remove ${field.itemLabel.toLowerCase()} ${key}`}
                  onClick={() => onChange(Object.fromEntries(entries.filter(([other]) => other !== key)))}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {isOpen && (
                <div className="border-t border-slate-800 p-3 sm:p-4">
                  <SchemaField field={field.of} value={item} hideLabel onChange={(next) => onChange({ ...(value as Dict), [key]: next })} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <button type="button" className={`${addButtonClass} ${entries.length ? 'mt-2' : ''}`} onClick={add}>
        <Plus className="h-4 w-4" /> Add {field.itemLabel.toLowerCase()}
      </button>
    </div>
  );
}

function ObjectFields({ field, value, onChange, hideLabel }: FieldProps<ObjectField>) {
  if (field.optional && value === undefined) {
    return (
      <div>
        <Heading field={field} />
        <button type="button" className={addButtonClass} onClick={() => onChange(emptyValue(field))}>
          <Plus className="h-4 w-4" /> Add {field.label.toLowerCase()}
        </button>
      </div>
    );
  }

  const object = (value ?? {}) as Dict;
  const fields = (
    <div className="space-y-5">
      {Object.entries(field.fields).map(([key, child]) => (
        <React.Fragment key={key}>
          <SchemaField
            field={child}
            value={object[key]}
            parent={object}
            onChange={(next) => onChange({ ...object, [key]: next })}
          />
        </React.Fragment>
      ))}
    </div>
  );
  if (hideLabel) return fields;

  return (
    <div>
      <div className="flex items-start justify-between">
        <Heading field={field} />
        {field.optional && (
          <button type="button" className="text-sm text-slate-400 hover:text-rose-400" onClick={() => onChange(undefined)}>
            Remove
          </button>
        )}
      </div>
      <div className="rounded-lg border border-slate-800 p-3 sm:p-4">{fields}</div>
    </div>
  );
}

/** Draws the right input for any schema field, however deeply nested. */
export function SchemaField(props: FieldProps) {
  const { field } = props;
  if (field.kind === 'list') return <ListField {...props} field={field} />;
  if (field.kind === 'map') return <MapField {...props} field={field} />;
  if (field.kind === 'object') return <ObjectFields {...props} field={field} />;
  return <InputField {...props} />;
}
