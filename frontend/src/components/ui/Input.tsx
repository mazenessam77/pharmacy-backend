'use client';

import { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const fieldLabel = 'block text-sm font-medium text-neutral-700 mb-1.5';
export const fieldBase =
  'w-full rounded-lg bg-white border text-sm text-neutral-900 placeholder:text-neutral-400 transition-[border-color,box-shadow] focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-neutral-50 disabled:text-neutral-500';
export const fieldBorder = (error?: string) =>
  error ? 'border-red-500 focus:border-red-500' : 'border-neutral-300 hover:border-neutral-400 focus:border-brand-600';
export const fieldError = 'mt-1.5 text-xs text-red-600';

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', id, name, ...props }, ref) => {
    const fieldId = id ?? name;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={fieldId} className={fieldLabel}>
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={fieldId}
          name={name}
          aria-invalid={!!error}
          className={`${fieldBase} ${fieldBorder(error)} h-10 px-3 ${className}`}
          {...props}
        />
        {error && <p className={fieldError}>{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
