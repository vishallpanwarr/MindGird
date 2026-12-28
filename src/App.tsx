import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useMindMapStore } from './store/useMindMapStore';
import { TopBar } from './components/TopBar';
import { LeftToolbar } from './components/LeftToolbar';
import { Canvas } from './components/Canvas';
import { InspectorDrawer } from './components/InspectorDrawer';
import { TemplateGalleryModal } from './components/TemplateGalleryModal';
import { CommandPalette } from './components/CommandPalette';
import { PresentationOverlay } from './components/PresentationOverlay';
import { ContributorModal } from './components/ContributorModal';
import { ShortcutsModal } from './components/ShortcutsModal';

export default function App() {
  const toast = useMindMapStore((s) => s.toast);

  // Global keyboard-first controller
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const store = useMindMapStore.getState();
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      const mod = e.metaKey || e.ctrlKey;

      // Always-available modal / global shortcuts
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        store.setCommandPaletteOpen(!store.commandPaletteOpen);
        return;
      }

      if (mod && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        store.setSearchOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        if (store.commandPaletteOpen) return store.setCommandPaletteOpen(false);
        if (store.templatesOpen) return store.setTemplatesOpen(false);
        if (store.contributorOpen) return store.setContributorOpen(false);
        if (store.shortcutsOpen) return store.setShortcutsOpen(false);
        if (store.linkingFromId) return store.setLinkingFrom(null);
        if (store.presenting) return store.stopPresentation();
        if (store.searchOpen) return store.setSearchOpen(false);
        if (store.editingNodeId) return store.stopEditing();
        if (store.focusMode) return store.toggleFocusMode();
        return;
      }

      // Presentation walkthrough navigation
      if (store.presenting) {
        if (e.key === 'ArrowRight' || e.key === ' ') {
          e.preventDefault();
          store.stepPresentation(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          store.stepPresentation(-1);
        }
        return;
      }

      // Undo / Redo when not typing inside a form control
      if (!isTyping && mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if (!isTyping && mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
        return;
      }

      // Do not hijack keys while user is editing text or a modal is open
      const modalOpen =
        store.commandPaletteOpen ||
        store.templatesOpen ||
        store.contributorOpen ||
        store.shortcutsOpen;
      if (isTyping || store.editingNodeId || modalOpen) return;

      if (e.key === '?') {
        e.preventDefault();
        store.setShortcutsOpen(true);
        return;
      }

      if (e.shiftKey && e.key === '!') {
        e.preventDefault();
        store.requestCamera('fit');
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        store.addChildNode();
        return;
      }

      if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault();
        store.addSiblingNode();
        return;
      }

      if (e.key === 'Enter') {
        const selected = store.selectedIds[0];
        if (selected) {
          e.preventDefault();
          store.startEditing(selected);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (store.selectedIds.length > 0) {
          e.preventDefault();
          store.deleteSelectedNodes();
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        store.navigateDirection('right');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        store.navigateDirection('left');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        store.navigateDirection('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        store.navigateDirection('down');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden select-none">
      <TopBar />
      <LeftToolbar />
      <Canvas />
      <InspectorDrawer />

      {/* Modals & Overlays */}
      <TemplateGalleryModal />
      <CommandPalette />
      <PresentationOverlay />
      <ContributorModal />
      <ShortcutsModal />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="glass-panel animate-fade-slide-up fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100"
        >
          {toast.tone === 'success' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
          {toast.tone === 'error' && <AlertCircle className="h-3.5 w-3.5 text-rose-500" />}
          {toast.tone === 'info' && <Info className="h-3.5 w-3.5 text-indigo-500" />}
          <span>{toast.text}</span>
        </div>
      )}
    </main>
  );
}
