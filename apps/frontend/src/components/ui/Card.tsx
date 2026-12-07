import React from 'react';

export function Card({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border border-[var(--ll-border)] bg-[var(--ll-card)] shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ll-border)] px-5 py-4">
      <div>
        <h3 className="text-base font-semibold text-[var(--ll-text)]">{title}</h3>
        {description && <p className="text-sm text-[var(--ll-text-muted)] mt-0.5">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardBody({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
