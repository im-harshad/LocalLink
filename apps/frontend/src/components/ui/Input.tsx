import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, id, className = '', ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-[var(--ll-text)]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[var(--ll-text)] placeholder:text-slate-400 transition-colors focus:border-[var(--ll-secondary)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 ${
            error ? 'border-[var(--ll-danger)]' : 'border-[var(--ll-border)]'
          } ${className}`}
          {...props}
        />
        {error && <p className="text-xs text-[var(--ll-danger)]">{error}</p>}
        {!error && hint && <p className="text-xs text-[var(--ll-text-muted)]">{hint}</p>}
      </div>
    );
  },
);
Input.displayName = 'Input';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, id, className = '', children, ...props }, ref) => {
    const selectId = id || props.name;
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label htmlFor={selectId} className="block text-sm font-medium text-[var(--ll-text)]">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[var(--ll-text)] transition-colors focus:border-[var(--ll-secondary)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
            error ? 'border-[var(--ll-danger)]' : 'border-[var(--ll-border)]'
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-[var(--ll-danger)]">{error}</p>}
      </div>
    );
  },
);
Select.displayName = 'Select';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, id, className = '', ...props }, ref) => {
    const textareaId = id || props.name;
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label htmlFor={textareaId} className="block text-sm font-medium text-[var(--ll-text)]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[var(--ll-text)] placeholder:text-slate-400 transition-colors focus:border-[var(--ll-secondary)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
            error ? 'border-[var(--ll-danger)]' : 'border-[var(--ll-border)]'
          } ${className}`}
          {...props}
        />
        {error && <p className="text-xs text-[var(--ll-danger)]">{error}</p>}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
