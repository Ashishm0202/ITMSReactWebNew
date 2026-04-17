import React, { useEffect } from "react";

interface ADialogProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Tailwind max-width class — defaults to "max-w-lg" */
  width?: string;
}

const ADialog: React.FC<ADialogProps> = ({
  isOpen,
  title,
  onClose,
  children,
  width = "max-w-lg",
}) => {
  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    /* Portal overlay */
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">

      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-text/40 backdrop-blur-[4px] animate-backdrop-in"
        onClick={onClose}
      />

      {/* Modal card */}
      <div
        className={`relative w-full ${width} bg-surface rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-in`}
        style={{ maxHeight: "90vh" }}
      >
        {/* Top accent bar */}
        <div
          className="h-[3px] w-full shrink-0"
          style={{
            background:
              "linear-gradient(90deg, var(--color-primary), var(--color-primary-muted), #7C3AED)",
          }}
        />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            {/* Icon badge */}
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background:
                  "linear-gradient(135deg, var(--color-primary-light), var(--color-primary-muted))",
              }}
            >
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ background: "var(--color-primary)" }}
              />
            </div>
            <h2 className="text-sm font-bold text-text tracking-tight">{title}</h2>
          </div>

          {/* Close */}
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:bg-border hover:text-text transition-colors text-base leading-none"
          >
            ✕
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto p-6 flex-1">{children}</div>
      </div>
    </div>
  );
};

export default ADialog;
