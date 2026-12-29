interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

export function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-ivory">{label}</div>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-silver-dim">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
          checked
            ? 'bg-gold border-gold'
            : 'bg-surface-high border-stroke'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full transition-transform duration-150 ${
            checked ? 'translate-x-6 bg-gold-on' : 'translate-x-1 bg-silver-dim'
          }`}
        />
      </button>
    </div>
  );
}
