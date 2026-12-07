import React from 'react';

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'navy';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  navy: 'bg-[#172B4D] text-white border-[#172B4D]',
};

export function Badge({
  variant = 'neutral',
  className = '',
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function statusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case 'APPROVED':
    case 'COMPLETED':
    case 'ACTIVE':
    case 'CAPTURED':
    case 'RESOLVED':
      return 'success';
    case 'PENDING':
    case 'INFO_REQUESTED':
    case 'IN_PROGRESS':
    case 'UNDER_REVIEW':
    case 'PAST_DUE':
    case 'RESTRICTED':
      return 'warning';
    case 'REJECTED':
    case 'CANCELLED':
    case 'EXPIRED':
    case 'FAILED':
    case 'SUSPENDED':
    case 'DEACTIVATED':
      return 'danger';
    case 'ACCEPTED':
    case 'CONFIRMED':
    case 'OPEN':
      return 'info';
    default:
      return 'neutral';
  }
}
