import React from 'react';
import { useProgress } from '../lib/progress';

export const AccountButton: React.FC = () => {
  const { user, canSignIn, openAccount } = useProgress();
  if (user) {
    return (
      <button
        type="button"
        onClick={openAccount}
        aria-label={`Account: ${user.email}`}
        title={user.email}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md hover:bg-surface"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-sm font-semibold uppercase text-paper">
          {Array.from(user.name)[0]}
        </span>
      </button>
    );
  }
  if (!canSignIn) return null;
  return (
    <button
      type="button"
      onClick={openAccount}
      className="ml-1 h-9 shrink-0 whitespace-nowrap rounded-md border border-rule px-3 text-sm font-medium transition-colors hover:border-ink"
    >
      Sign in
    </button>
  );
};
