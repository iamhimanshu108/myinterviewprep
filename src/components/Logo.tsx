import React from 'react';
import { Link } from 'react-router-dom';

export const Logo: React.FC = () => (
  <Link to="/" className="inline-flex shrink-0 items-center gap-2.5 text-ink">
    <span aria-hidden="true" className="font-mono text-base font-semibold tracking-tight">
      <span className="text-accent">{'{'}</span>IM<span className="text-accent">{'}'}</span>
    </span>
    <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight">Interview Master</span>
  </Link>
);
