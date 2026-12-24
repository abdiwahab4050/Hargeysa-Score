'use client';

import React, { useId, useState } from 'react';

const labelClass = 'block text-xs font-medium text-[#334155] mb-1';
const controlClass =
  'w-full px-3 py-2 text-sm bg-white border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/15 disabled:bg-[#F8FAFC] disabled:text-[#5B6B80]';

type Common = { label: string; hint?: React.ReactNode; className?: string };

const Field: React.FC<Common & { children: React.ReactElement<React.AriaAttributes> }> = ({ label, hint, className, children }) => {
  const hintId = useId();
  return (
    <div className={className}>
      <label className="block">
        <span className={labelClass}>{label}</span>
        {hint ? React.cloneElement(children, { 'aria-describedby': hintId }) : children}
      </label>
      {hint && (
        <p id={hintId} className="mt-1 text-[11px] leading-relaxed text-[#5B6B80]">
          {hint}
        </p>
      )}
    </div>
  );
};

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'className'>;

export const TextField: React.FC<Common & InputProps & { value: string; onChange: (value: string) => void }> = ({
  label, hint, className, onChange, ...input
}) => (
  <Field label={label} hint={hint} className={className}>
    <input {...input} onChange={(e) => onChange(e.target.value)} className={`${controlClass} ${input.type === 'color' ? 'h-9.5 !p-1 cursor-pointer' : ''}`} />
  </Field>
);

/** Keeps what the person types, so a field can be emptied while editing. Reports NaN when it is empty. */
export const NumberField: React.FC<Common & InputProps & { value: number; onChange: (value: number) => void }> = ({
  label, hint, className, value, onChange, ...input
}) => {
  const [text, setText] = useState(Number.isNaN(value) ? '' : String(value));
  const shown = (text === '' && Number.isNaN(value)) || Number(text) === value ? text : String(value);
  return (
    <Field label={label} hint={hint} className={className}>
      <input
        required
        {...input}
        type="number"
        value={shown}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.valueAsNumber);
        }}
        className={`${controlClass} font-mono-num`}
      />
    </Field>
  );
};

type Option = string | { value: string; label: string };

export function SelectField<T extends string>({
  label, hint, className, value, onChange, options, ...select
}: Common &
  Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value' | 'className'> & {
    value: T;
    onChange: (value: T) => void;
    options: readonly Option[];
  }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <select {...select} value={value} onChange={(e) => onChange(e.target.value as T)} className={controlClass}>
        {options.map((o) => {
          const option = typeof o === 'string' ? { value: o, label: o } : o;
          return (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          );
        })}
      </select>
    </Field>
  );
}

export const TextAreaField: React.FC<
  Common &
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value' | 'className'> & {
      value: string;
      onChange: (value: string) => void;
    }
> = ({ label, hint, className, onChange, ...area }) => (
  <Field label={label} hint={hint} className={className}>
    <textarea {...area} onChange={(e) => onChange(e.target.value)} className={`${controlClass} resize-y`} />
  </Field>
);

export const CheckField: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void }> = ({
  label, checked, onChange,
}) => (
  <label className="flex items-center gap-2 py-0.5 text-xs text-[#334155] cursor-pointer">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-[#0F5132]" />
    {label}
  </label>
);

export const CheckList: React.FC<{
  label: string;
  items: { id: string; label: string }[];
  selected: string[];
  onChange: (selected: string[]) => void;
  empty?: string;
}> = ({ label, items, selected, onChange, empty = 'Nothing to choose from yet.' }) => (
  <fieldset>
    <legend className="text-xs font-semibold text-[#0B192C] mb-2">{label}</legend>
    <div className="space-y-1 max-h-48 overflow-y-auto">
      {items.length === 0 && <p className="text-xs text-[#5B6B80]">{empty}</p>}
      {items.map((item) => (
        <CheckField
          key={item.id}
          label={item.label}
          checked={selected.includes(item.id)}
          onChange={(on) => onChange(on ? [...selected, item.id] : selected.filter((id) => id !== item.id))}
        />
      ))}
    </div>
  </fieldset>
);

export const FormError: React.FC<{ message: string }> = ({ message }) =>
  message ? (
    <div role="alert" className="p-3 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] text-xs text-[#991B1B]">
      {message}
    </div>
  ) : null;

export const primaryButton =
  'px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg';
export const secondaryButton =
  'px-4 py-2 text-xs font-medium text-[#334155] border border-[#DCE3EB] rounded-lg hover:bg-[#F8FAFC] disabled:opacity-50';

export const FormActions: React.FC<{
  onCancel: () => void;
  submitLabel: string;
  pending: boolean;
  blocked?: boolean;
  error?: string;
}> = ({ onCancel, submitLabel, pending, blocked, error = '' }) => (
  <div className="space-y-3 pt-4 border-t border-[#DCE3EB]">
    <FormError message={error} />
    <div className="flex justify-end gap-3">
      <button type="button" onClick={onCancel} className={secondaryButton}>
        Cancel
      </button>
      <button type="submit" disabled={pending || blocked} className={primaryButton}>
        {pending ? 'Saving…' : submitLabel}
      </button>
    </div>
  </div>
);

/** Runs a save, blocks double submits, and shows the server's explanation when it fails. */
export function useForm(onDone: () => void) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const submit = async (save: () => Promise<string | null>) => {
    if (pending) return;
    setPending(true);
    setError('');
    const problem = await save();
    setPending(false);
    if (problem) setError(problem);
    else onDone();
  };
  return { pending, error, setError, submit };
}
