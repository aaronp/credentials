import { useCallback, useEffect, useRef, useState } from 'react';
import type { BadgeStudioDoc } from './badge-studio-model.js';

const HISTORY_LIMIT = 100;

function cloneDoc(doc: BadgeStudioDoc): BadgeStudioDoc {
  return JSON.parse(JSON.stringify(doc)) as BadgeStudioDoc;
}

function sameDoc(a: BadgeStudioDoc, b: BadgeStudioDoc): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Undo/redo for badge studio docs. Pushes prior snapshots when `doc` changes
 * (debounced except when `commitNow` is called, e.g. after pointer-up).
 */
export function useBadgeStudioHistory(
  doc: BadgeStudioDoc,
  setDoc: (next: BadgeStudioDoc) => void,
): {
  readonly undo: () => void;
  readonly redo: () => void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly commitNow: () => void;
} {
  const histRef = useRef<BadgeStudioDoc[]>([]);
  const futRef = useRef<BadgeStudioDoc[]>([]);
  const prevRef = useRef(doc);
  const skipRef = useRef<BadgeStudioDoc | null>(null);
  const lastPushRef = useRef(0);
  const [, bump] = useState(0);

  useEffect(() => {
    if (skipRef.current && sameDoc(doc, skipRef.current)) {
      skipRef.current = null;
      prevRef.current = doc;
      return;
    }
    if (sameDoc(doc, prevRef.current)) return;

    const now = Date.now();
    const shouldPush = now - lastPushRef.current > 600;
    if (shouldPush) {
      histRef.current.push(cloneDoc(prevRef.current));
      if (histRef.current.length > HISTORY_LIMIT) histRef.current.shift();
      futRef.current = [];
      lastPushRef.current = now;
      bump((n) => n + 1);
    }
    prevRef.current = doc;
  }, [doc]);

  const commitNow = useCallback(() => {
    lastPushRef.current = 0;
  }, []);

  const undo = useCallback(() => {
    const prev = histRef.current.pop();
    if (!prev) return;
    futRef.current.push(cloneDoc(prevRef.current));
    skipRef.current = prev;
    prevRef.current = prev;
    setDoc(prev);
    bump((n) => n + 1);
  }, [setDoc]);

  const redo = useCallback(() => {
    const next = futRef.current.pop();
    if (!next) return;
    histRef.current.push(cloneDoc(prevRef.current));
    skipRef.current = next;
    prevRef.current = next;
    setDoc(next);
    bump((n) => n + 1);
  }, [setDoc]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const ae = document.activeElement;
      const typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
      const textish = typing && !/^(range|checkbox|color|file)$/.test((ae as HTMLInputElement).type || '');
      const mod = event.metaKey || event.ctrlKey;
      const k = (event.key || '').toLowerCase();
      if (!mod || (k !== 'z' && k !== 'y')) return;
      if (textish) return;
      event.preventDefault();
      if (k === 'y' || event.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [redo, undo]);

  return {
    undo,
    redo,
    canUndo: histRef.current.length > 0,
    canRedo: futRef.current.length > 0,
    commitNow,
  };
}
