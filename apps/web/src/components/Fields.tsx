import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface NumProps {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  prefix?: string;
  suffix?: string;
  hint?: ReactNode;
  placeholder?: string;
  /** Empty input yields null (use default) instead of 0. */
  nullable?: boolean;
  full?: boolean;
  step?: number;
}

export function NumberField({ label, value, onChange, prefix, suffix, hint, placeholder, nullable, full }: NumProps) {
  const id = useId();
  const [text, setText] = useState(value == null ? '' : String(value));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setText(value == null ? '' : String(value)); }, [value]);
  return (
    <div className={`field${full ? ' full' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="input">
        {prefix && <span className="affix">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          onFocus={() => { focused.current = true; }}
          onBlur={() => { focused.current = false; setText(value == null ? '' : String(value)); }}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^0-9.]/g, '');
            setText(cleaned);
            if (cleaned === '' || cleaned === '.') onChange(nullable ? null : 0);
            else if (!Number.isNaN(Number(cleaned))) onChange(Number(cleaned));
          }}
        />
        {suffix && <span className="affix r">{suffix}</span>}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, value, onChange, options, hint, full }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; hint?: ReactNode; full?: boolean;
}) {
  const id = useId();
  return (
    <div className={`field${full ? ' full' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="input">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Chips<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="field full">
      <label>{label}</label>
      <div className="chips" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} className="chip" onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TextField({ label, value, onChange, hint, placeholder, maxLength, inputMode }: {
  label: string; value: string; onChange: (v: string) => void; hint?: ReactNode; placeholder?: string; maxLength?: number; inputMode?: 'numeric' | 'text';
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input">
        <input id={id} type="text" inputMode={inputMode} autoComplete="postal-code" maxLength={maxLength} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
