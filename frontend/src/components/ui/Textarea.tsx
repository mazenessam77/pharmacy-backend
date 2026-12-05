'use client';

import { TextareaHTMLAttributes, forwardRef } from 'react';
import { fieldBase, fieldBorder, fieldError, fieldLabel } from './Input';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className = '', id, name, ...props }, ref) => {
    const fieldId = id ?? name;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={fieldId} className={fieldLabel}>
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={fieldId}
          name={name}
          aria-invalid={!!error}
          className={`${fieldBase} ${fieldBorder(error)} px-3 py-2.5 resize-none ${className}`}
          {...props}
        />
        {error && <p className={fieldError}>{error}</p>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
export default Textarea;
