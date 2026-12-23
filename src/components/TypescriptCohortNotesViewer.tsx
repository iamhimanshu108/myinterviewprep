import React, { useEffect, useMemo, useState } from 'react';
import { highlightToVsCodeLines } from '../lib/highlightVsCode';
import { MobileContentsToggle } from './MobileContentsToggle';

const SECTIONS = [
  { id: 'ts-types', label: 'Type system and safety' },
  { id: 'ts-interfaces', label: 'Interfaces vs types' },
  { id: 'ts-advanced', label: 'Generics and utility types' }
];

const Code: React.FC<{ children: string }> = ({ children }) => {
  const lines = useMemo(() => highlightToVsCodeLines(children, 'typescript'), [children]);
  return (
    <div className="ref-code-block">
      <pre className="ref-code-pre vscode-editor">
        {lines.map((line) => (
          <div key={line.lineNumber} dangerouslySetInnerHTML={{ __html: line.html || '&nbsp;' }} />
        ))}
      </pre>
    </div>
  );
};

const Section: React.FC<{ index: number; children: React.ReactNode }> = ({ index, children }) => (
  <section className="ref-section-block" id={SECTIONS[index].id}>
    <div className="ref-section-header">
      <div className="ref-section-num-big">0{index + 1}</div>
      <h2 className="ref-section-title">{SECTIONS[index].label}</h2>
    </div>
    {children}
  </section>
);

export const TypescriptCohortNotesViewer: React.FC = () => {
  const [activeSectionId, setActiveSectionId] = useState(SECTIONS[0].id);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActiveSectionId(entry.target.id)),
      { rootMargin: '-10% 0px -70% 0px' }
    );
    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    setIsSidebarOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="ref-theme ref-layout-container">
      <MobileContentsToggle isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />

      <nav className={`ref-sidebar ${isSidebarOpen ? 'block' : 'hidden'} md:block`}>
        <div className="ref-nav-brand">
          <div className="logo">TypeScript 101</div>
        </div>
        {SECTIONS.map(({ id, label }, i) => (
          <button key={id} onClick={() => scrollToSection(id)} className={`ref-nav-link ${activeSectionId === id ? 'active' : ''}`}>
            <span className="ref-nav-num">{i + 1}</span> {label}
          </button>
        ))}
      </nav>

      <main className="ref-main-content">
        <header className="ref-hero">
          <h1>TypeScript fundamentals</h1>
          <p className="ref-hero-desc">
            TypeScript is a typed superset of JavaScript that compiles to plain JavaScript. It adds static types, interfaces, generics,
            and powerful tooling (like autocomplete and refactoring) to help catch errors at compile time rather than runtime.
          </p>
        </header>

        <Section index={0}>
          <h3>Static typing vs dynamic</h3>
          <p>
            JavaScript is dynamic: types are checked at runtime. TypeScript checks types at compile time (<code>tsc</code>), catching
            typos, missing arguments, and undefined properties before the code even runs.
          </p>
          <Code>{`// TS catches this immediately
let name: string = "Alice";
name = 42; // Error!`}</Code>

          <h3>Type inference</h3>
          <p>
            TypeScript is smart enough to guess your types most of the time without you explicitly writing them. This is called type
            inference, and it keeps code clean.
          </p>
          <Code>{`const age = 25;
// TS knows 'age' is a number!
age.toUpperCase(); // Error!`}</Code>
        </Section>

        <Section index={1}>
          <p>
            Both <code>interface</code> and <code>type</code> can describe the shape of an object. However, they have different use cases
            and capabilities.
          </p>
          <h3>Interfaces</h3>
          <ul>
            <li>Best for defining object shapes (OOP style).</li>
            <li>
              Supports <b>declaration merging</b> (re-declaring an interface merges them).
            </li>
            <li>Used heavily in public APIs and library definitions.</li>
          </ul>
          <h3>Type aliases</h3>
          <ul>
            <li>
              Can define unions (<code>A | B</code>), intersections (<code>A &amp; B</code>), and primitives.
            </li>
            <li>Cannot be merged; trying to re-declare throws an error.</li>
            <li>Best for complex functional type transformations and mapped types.</li>
          </ul>
        </Section>

        <Section index={2}>
          <h3>Generics</h3>
          <p>
            Generics allow you to write reusable code that works with a variety of types rather than a single one, acting like variables
            for types.
          </p>
          <Code>{`// Function that returns whatever type you give it
function identity<T>(arg: T): T {
  return arg;
}
const num = identity<number>(42);`}</Code>

          <h3>Utility types</h3>
          <p>TypeScript provides built-in transformations for your types.</p>
          <ul>
            <li>
              <code>Partial&lt;T&gt;</code> makes all properties optional.
            </li>
            <li>
              <code>Pick&lt;T, Keys&gt;</code> creates a new type picking only specific keys.
            </li>
            <li>
              <code>Omit&lt;T, Keys&gt;</code> creates a new type excluding specific keys.
            </li>
          </ul>
        </Section>
      </main>
    </div>
  );
};
