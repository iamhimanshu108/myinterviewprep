import React from 'react';
import { ChevronDown } from 'lucide-react';

interface MobileContentsToggleProps {
  isOpen: boolean;
  onToggle: () => void;
}

/** Opens the page's contents list on phones, where the sidebar is hidden. */
export const MobileContentsToggle: React.FC<MobileContentsToggleProps> = ({ isOpen, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-expanded={isOpen}
    className="flex w-full items-center justify-between border-b border-rule bg-surface px-4 py-3 text-sm font-medium text-ink md:hidden"
  >
    On this page
    <ChevronDown className={`h-4 w-4 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
  </button>
);
