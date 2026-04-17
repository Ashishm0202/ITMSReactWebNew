import React from "react";

interface PageHeaderProps {
  title?: string;
  desc?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, desc, icon, actions, children }) => {
  return (
    <div className="min-h-screen bg-bg p-6">
      <div className="w-full bg-surface rounded-2xl shadow-sm border border-border overflow-hidden animate-fade-in">

        {/* Top gradient accent bar */}
        <div
          className="h-[3px] w-full"
          style={{
            background:
              "linear-gradient(90deg, var(--color-primary), var(--color-primary-muted), #7C3AED)",
          }}
        />

        {/* Header row */}
        <div className="flex items-center justify-between px-6 py-5">
          <div className="flex items-center gap-4">

            {/* Icon with gradient background */}
            {icon && (
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl shrink-0 shadow-sm"
                style={{
                  background:
                    "linear-gradient(135deg, var(--color-primary) 0%, #7C3AED 100%)",
                }}
              >
                {icon}
              </div>
            )}

            <div>
              {title && (
                <h1 className="text-lg font-bold text-text leading-tight tracking-tight">
                  {title}
                </h1>
              )}
              {desc && (
                <p className="text-xs text-muted mt-0.5 font-medium">{desc}</p>
              )}
            </div>
          </div>

          {/* Actions */}
          {actions && (
            <div className="flex items-center gap-2">{actions}</div>
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Page content */}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export default PageHeader;
