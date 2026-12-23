import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { loadGoogleSignIn } from '../lib/googleSignIn';
import type { User } from '../lib/progress';

interface AccountDialogProps {
  user: User | null;
  clientId: string | null;
  onSignIn: (credential: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

const LOAD_ERROR = 'Google sign-in did not load. Check your connection or ad blocker, then try again.';

export const AccountDialog: React.FC<AccountDialogProps> = ({ user, clientId, onSignIn, onSignOut, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (user || !clientId) return;
    let isCurrent = true;
    loadGoogleSignIn()
      .then((google) => {
        if (!isCurrent || !buttonRef.current) return;
        google.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            setIsBusy(true);
            setError(null);
            try {
              await onSignIn(credential);
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
              setIsBusy(false);
            }
          },
        });
        google.renderButton(buttonRef.current, {
          type: 'standard',
          text: 'continue_with',
          size: 'large',
          width: 280,
          theme: document.documentElement.dataset.theme === 'dark' ? 'filled_black' : 'outline',
        });
      })
      .catch(() => isCurrent && setError(LOAD_ERROR));
    return () => {
      isCurrent = false;
    };
  }, [user, clientId, onSignIn]);

  const handleSignOut = async () => {
    setIsBusy(true);
    setError(null);
    try {
      await onSignOut();
    } catch {
      setError('Could not reach the server, so you are still signed in. Please try again.');
      setIsBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="account-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-rule bg-paper p-0 text-ink backdrop:bg-black/50"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="account-title" className="text-xl font-semibold tracking-tight">
            {user ? 'Your account' : 'Save your progress'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1.5 rounded-md p-2 text-muted hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        {user ? (
          <>
            <p className="mt-3 break-words font-medium">{user.name}</p>
            <p className="break-words text-sm text-muted">{user.email}</p>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Done and saved questions are kept in this account. Signing out removes them from this device, not from the account.
            </p>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleSignOut}
              className="mt-5 h-11 w-full rounded-md border border-rule font-medium transition-colors enabled:hover:border-ink disabled:opacity-60"
            >
              {isBusy ? 'Signing out…' : 'Sign out'}
            </button>
          </>
        ) : (
          <>
            <p className="mt-2 leading-relaxed text-muted">
              Keep your done and saved questions in your Google account and pick up on any device. What is on this device now comes with
              you.
            </p>
            {/* Google's frame is light only. In a dark page the browser would paint a white box behind it. */}
            <div
              ref={buttonRef}
              className={`mt-5 flex min-h-11 justify-center [color-scheme:light] ${isBusy ? 'pointer-events-none opacity-60' : ''}`}
            />
            <p className="mt-4 text-sm text-muted">We store only your name, email and progress.</p>
          </>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-bad">{error}</p>}
      </div>
    </dialog>
  );
};
