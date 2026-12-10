import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

interface SearchableSchoolSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  allLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}

export const SearchableSchoolSelect: React.FC<SearchableSchoolSelectProps> = ({
  value,
  onChange,
  options,
  allLabel = '全部所属院校',
  placeholder = '搜索院校名称...',
  disabled = false,
  compact = false,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filteredOptions = useMemo(() => {
    const unique = Array.from(new Set(options.filter(Boolean)));
    const q = query.trim().toLowerCase();
    if (!q) return unique;
    return unique.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, query]);

  const displayLabel =
    value === 'all' ? allLabel || placeholder : !value ? placeholder : value;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 text-left text-xs font-semibold rounded-lg border transition-colors ${
          compact ? 'h-8 px-2.5' : 'px-3 py-2'
        } ${
          disabled
            ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed opacity-75'
            : open
            ? 'bg-white border-[#0284C7] text-slate-900 cursor-pointer ring-2 ring-[#0284C7]/15'
            : 'bg-slate-50 hover:bg-white border-slate-200 text-slate-800 cursor-pointer'
        }`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#0284C7]' : ''
          }`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute left-0 top-full mt-1.5 z-[80] w-full min-w-[230px] bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="w-full h-7 pl-7 pr-7 text-xs bg-white border border-slate-200 rounded-md focus:border-[#0284C7] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto py-1 text-xs">
            {allLabel && (!query.trim() || allLabel.toLowerCase().includes(query.trim().toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  onChange('all');
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-sky-50/70 cursor-pointer ${
                  value === 'all' ? 'bg-sky-50 text-[#0284C7] font-bold' : 'text-slate-700 font-medium'
                }`}
              >
                <span className="truncate">{allLabel}</span>
                {value === 'all' && <Check className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-[11px] text-slate-400">
                暂无匹配的院校
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const selected = value === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-sky-50/70 cursor-pointer ${
                      selected ? 'bg-sky-50 text-[#0284C7] font-bold' : 'text-slate-700 font-medium'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
