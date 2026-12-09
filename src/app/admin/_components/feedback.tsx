"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import { Button } from "./ui";

// Toast messages and an in-page confirmation dialog, shared by every CMS page.

type Toast = { id: number; message: string; tone: "default" | "error" };
type ConfirmOptions = { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean };

const FeedbackContext = createContext<{
  toast: (message: string, tone?: Toast["tone"]) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
} | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pending, setPending] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nextId = useRef(1);

  const toast = useCallback((message: string, tone: Toast["tone"] = "default") => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), tone === "error" ? 6000 : 3500);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    setPending(options);
    // Open after React has rendered the dialog's content.
    requestAnimationFrame(() => dialogRef.current?.showModal());
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (value: boolean) => {
    dialogRef.current?.close();
    resolver.current?.(value);
    resolver.current = null;
    setPending(null);
  };

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}

      <dialog
        ref={dialogRef}
        className="adm-dialog"
        aria-labelledby="adm-confirm-title"
        onCancel={(e) => {
          e.preventDefault();
          settle(false);
        }}
      >
        {pending ? (
          <>
            <div className="adm-dialog-body">
              <h2 id="adm-confirm-title" className="adm-dialog-title">
                {pending.title}
              </h2>
              <div style={{ color: "var(--ink-2)" }}>{pending.message}</div>
            </div>
            <div className="adm-dialog-foot">
              <Button onClick={() => settle(false)} autoFocus>
                Cancel
              </Button>
              <Button variant={pending.danger ? "danger" : "primary"} onClick={() => settle(true)}>
                {pending.confirmLabel ?? "Confirm"}
              </Button>
            </div>
          </>
        ) : null}
      </dialog>

      <div className="adm-toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`adm-toast ${t.tone === "error" ? "adm-toast-error" : ""}`}>
            {t.message}
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used inside <FeedbackProvider>.");
  return ctx;
}
