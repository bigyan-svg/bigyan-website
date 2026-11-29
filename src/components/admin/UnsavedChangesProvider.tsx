"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
} from "react";

const UNSAVED_CHANGES_MESSAGE = "You have unsaved changes. If you leave this page, your changes will be lost.";

export function isUnmodifiedNavigationClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.defaultPrevented
    && event.button === 0
    && !event.metaKey
    && !event.ctrlKey
    && !event.shiftKey
    && !event.altKey
    && event.currentTarget.target !== "_blank";
}

interface UnsavedChangesContextValue {
  register: (id: string, isDirty: boolean) => void;
  unregister: (id: string) => void;
  confirmNavigation: () => boolean;
  allowNextUnload: () => void;
}

const UnsavedChangesContext = createContext<UnsavedChangesContextValue | null>(null);

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const registrations = useRef(new Map<string, boolean>());
  const allowUnload = useRef(false);
  const [hasDirtyEditors, setHasDirtyEditors] = useState(false);

  const updateRegistration = useCallback((id: string, isDirty: boolean) => {
    registrations.current.set(id, isDirty);
    setHasDirtyEditors(Array.from(registrations.current.values()).some(Boolean));
  }, []);

  const unregister = useCallback((id: string) => {
    registrations.current.delete(id);
    setHasDirtyEditors(Array.from(registrations.current.values()).some(Boolean));
  }, []);

  const confirmNavigation = useCallback(() => {
    if (!Array.from(registrations.current.values()).some(Boolean)) return true;
    return window.confirm(UNSAVED_CHANGES_MESSAGE);
  }, []);

  const allowNextUnload = useCallback(() => {
    allowUnload.current = true;
  }, []);

  useEffect(() => {
    if (!hasDirtyEditors) return;

    function warnBeforeUnload(event: BeforeUnloadEvent) {
      if (allowUnload.current) {
        allowUnload.current = false;
        return;
      }
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hasDirtyEditors]);

  const value = useMemo(
    () => ({ register: updateRegistration, unregister, confirmNavigation, allowNextUnload }),
    [updateRegistration, unregister, confirmNavigation, allowNextUnload]
  );

  return <UnsavedChangesContext.Provider value={value}>{children}</UnsavedChangesContext.Provider>;
}

export function useUnsavedChanges(isDirty: boolean) {
  const context = useContext(UnsavedChangesContext);
  if (!context) {
    throw new Error("useUnsavedChanges must be used within UnsavedChangesProvider.");
  }

  const id = useId();
  useEffect(() => {
    context.register(id, isDirty);
    return () => context.unregister(id);
  }, [context, id, isDirty]);

  return {
    confirmNavigation: context.confirmNavigation,
    allowNextUnload: context.allowNextUnload,
  };
}
