import React, { createContext, useContext, useEffect, useState } from 'react';
import type { SiteContent } from '../types';

const ContentContext = createContext<SiteContent | null>(null);

async function loadContent(): Promise<SiteContent> {
  try {
    const response = await fetch('/api/content', { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn('Could not load content from the database, using the built-in copy.', error);
    return (await import('../data/fallbackContent')).FALLBACK_CONTENT;
  }
}

export const ContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [content, setContent] = useState<SiteContent | null>(null);

  useEffect(() => {
    let active = true;
    loadContent().then((loaded) => active && setContent(loaded));
    return () => {
      active = false;
    };
  }, []);

  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
};

/** The site's content, or null while it is loading. */
export const useContent = () => useContext(ContentContext);
