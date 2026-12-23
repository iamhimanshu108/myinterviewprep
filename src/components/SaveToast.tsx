import React, { useEffect } from 'react';
import { AlertCircle, CloudCheck, LogOut, Smartphone, X } from 'lucide-react';

export type Toast =
  | { place: 'google' }
  | { place: 'local'; reason?: 'unreachable' | 'signed-out' }
  | { place: 'none' }
  | { place: 'signed-out' };

const VISIBLE_MS = 5000;

function describe(toast: Toast, email?: string) {
  switch (toast.place) {
    case 'google':
      return { Icon: CloudCheck, title: 'Google save', text: `Saved to ${email ?? 'your Google account'}.` };
    case 'local':
      return {
        Icon: Smartphone,
        title: 'Local save',
        text:
          toast.reason === 'unreachable'
            ? 'Saved on this device. It goes to your Google account when you are back online.'
            : toast.reason === 'signed-out'
              ? 'Saved on this device. You have been signed out of Google.'
              : 'Saved on this device only.',
      };
    case 'none':
      return { Icon: AlertCircle, title: 'Not saved', text: 'This browser is blocking storage, so it will be lost when you leave.' };
    case 'signed-out':
      return { Icon: LogOut, title: 'Signed out', text: 'Your progress is safe in your Google account.' };
  }
}

interface SaveToastProps {
  toast: Toast | null;
  email?: string;
  onSignIn?: () => void;
  onClose: () => void;
}

export const SaveToast: React.FC<SaveToastProps> = ({ toast, email, onSignIn, onClose }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  const content = toast && describe(toast, email);
  return (
    // Always in the page, so screen readers announce what appears in it.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-end sm:p-6"
    >
      {content && (
        <div className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg bg-ink py-3 pl-4 pr-2 text-paper shadow-lg">
          <content.Icon className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="min-w-0 flex-1 text-sm leading-snug">
            <p className="font-semibold">{content.title}</p>
            <p className="mt-0.5 break-words">{content.text}</p>
            {onSignIn && toast.place === 'local' && (
              <button type="button" onClick={onSignIn} className="mt-1 py-1.5 font-medium underline underline-offset-4">
                Continue with Google
              </button>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="shrink-0 rounded-md p-2 opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
