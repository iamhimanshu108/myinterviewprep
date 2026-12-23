/** Google Identity Services. https://developers.google.com/identity/gsi/web/reference/js-reference */
interface GoogleId {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let loading: Promise<GoogleId> | undefined;

/** Loaded only when someone opens the sign-in dialog. */
export function loadGoogleSignIn(): Promise<GoogleId> {
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error('Google did not load.')));
    script.onerror = () => reject(new Error('Google did not load.'));
    document.head.append(script);
  }).catch((error) => {
    loading = undefined; // Lets the next open try again.
    throw error;
  });
  return loading;
}
