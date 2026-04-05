'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ConversationDraft,
  ConversationFilters,
  ConversationResponse,
} from '@/types/conversation';
import {
  createConversation,
  getConversation,
  updateConversation,
} from '@/services/conversation-api';

const DRAFT_KEY_PREFIX = 'conversation-draft-';
const AUTOSAVE_DEBOUNCE_MS = 2000;

function getDraftKey(conversationId: string): string {
  return `${DRAFT_KEY_PREFIX}${conversationId}`;
}

function loadDraft(conversationId: string): ConversationDraft | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = localStorage.getItem(getDraftKey(conversationId));
    return raw ? (JSON.parse(raw) as ConversationDraft) : null;
  } catch {
    return null;
  }
}

function saveDraft(conversationId: string, draft: ConversationDraft): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(getDraftKey(conversationId), JSON.stringify(draft));
  } catch {
    // localStorage may be full or unavailable
  }
}

function clearDraft(conversationId: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.removeItem(getDraftKey(conversationId));
  } catch {
    // ignore
  }
}

interface UseConversationDraftOptions {
  conversationId?: string | null;
}

interface UseConversationDraftResult {
  conversationId: string | null;
  prompt: string;
  filters: ConversationFilters;
  status: string;
  resultSnapshot: unknown | null;
  isLoading: boolean;
  isSaving: boolean;
  setPrompt: (prompt: string) => void;
  setFilters: (filters: ConversationFilters) => void;
  initializeConversation: () => Promise<string>;
  clearLocalDraft: () => void;
}

export function useConversationDraft(
  options: UseConversationDraftOptions = {},
): UseConversationDraftResult {
  const [conversationId, setConversationId] = useState<string | null>(
    options.conversationId ?? null,
  );
  const [prompt, setPromptState] = useState('');
  const [filters, setFiltersState] = useState<ConversationFilters>({});
  const [status, setStatus] = useState('draft');
  const [resultSnapshot, setResultSnapshot] = useState<unknown | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const conversationIdRef = useRef<string | null>(conversationId);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  const scheduleAutosave = useCallback(
    (nextPrompt: string, nextFilters: ConversationFilters) => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }

      autosaveTimerRef.current = setTimeout(async () => {
        const currentId = conversationIdRef.current;
        if (!currentId) {
          return;
        }

        setIsSaving(true);
        try {
          await updateConversation(currentId, {
            prompt: nextPrompt,
            filters: nextFilters,
          });
        } catch {
          // autosave failure is non-critical; draft is still in localStorage
        } finally {
          setIsSaving(false);
        }
      }, AUTOSAVE_DEBOUNCE_MS);
    },
    [],
  );

  const setPrompt = useCallback(
    (nextPrompt: string) => {
      setPromptState(nextPrompt);

      const currentId = conversationIdRef.current;
      if (currentId) {
        const draft: ConversationDraft = {
          prompt: nextPrompt,
          filters,
          lastSavedAt: Date.now(),
        };
        saveDraft(currentId, draft);
        scheduleAutosave(nextPrompt, filters);
      }
    },
    [filters, scheduleAutosave],
  );

  const setFilters = useCallback(
    (nextFilters: ConversationFilters) => {
      setFiltersState(nextFilters);

      const currentId = conversationIdRef.current;
      if (currentId) {
        const draft: ConversationDraft = {
          prompt,
          filters: nextFilters,
          lastSavedAt: Date.now(),
        };
        saveDraft(currentId, draft);
        scheduleAutosave(prompt, nextFilters);
      }
    },
    [prompt, scheduleAutosave],
  );

  const initializeConversation = useCallback(async (): Promise<string> => {
    setIsLoading(true);

    try {
      const response = await createConversation();
      setConversationId(response.id);
      setStatus(response.status);
      return response.id;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearLocalDraft = useCallback(() => {
    const currentId = conversationIdRef.current;
    if (currentId) {
      clearDraft(currentId);
    }
  }, []);

  useEffect(() => {
    if (!options.conversationId) {
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    (async () => {
      try {
        const serverState = await getConversation(options.conversationId!);
        if (cancelled) return;

        const localDraft = loadDraft(options.conversationId!);

        const serverUpdatedAt = new Date(serverState.updatedAt).getTime();
        const localSavedAt = localDraft?.lastSavedAt ?? 0;

        if (localDraft && localSavedAt > serverUpdatedAt) {
          setPromptState(localDraft.prompt);
          setFiltersState(localDraft.filters);
        } else {
          setPromptState(serverState.prompt ?? '');
          setFiltersState(
            (serverState.filters as ConversationFilters) ?? {},
          );
        }

        setConversationId(serverState.id);
        setStatus(serverState.status);
        setResultSnapshot(serverState.resultSnapshot);
      } catch {
        const localDraft = loadDraft(options.conversationId!);
        if (!cancelled && localDraft) {
          setPromptState(localDraft.prompt);
          setFiltersState(localDraft.filters);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [options.conversationId]);

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  return {
    conversationId,
    prompt,
    filters,
    status,
    resultSnapshot,
    isLoading,
    isSaving,
    setPrompt,
    setFilters,
    initializeConversation,
    clearLocalDraft,
  };
}
