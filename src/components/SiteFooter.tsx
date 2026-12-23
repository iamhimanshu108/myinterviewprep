import React from 'react';

export const SiteFooter: React.FC = () => (
  <footer className="border-t border-rule text-sm text-muted">
    <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-6 sm:px-6">
      <span>Interview Master. All rights reserved.</span>
      <span>
        Created by{' '}
        <a
          href="https://www.iamhimanshu.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-accent"
        >
          Himanshu
        </a>
      </span>
    </div>
  </footer>
);
