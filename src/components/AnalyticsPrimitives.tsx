import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Search,
  X,
  Check,
  MapPin,
} from 'lucide-react';
import type {
  RegionHierarchyDivision,
  RegionSelection,
} from '../utils/analyticsEngine';

// ============================================================================
// 1. 赛区 / 省 / 市 三级联动多选下拉器
// ============================================================================

export const RegionCascadeMultiSelect: React.FC<{
  hierarchy: RegionHierarchyDivision[];
  value: RegionSelection;
  onChange: (next: RegionSelection) => void;
}> = ({ hierarchy, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [activeDivision, setActiveDivision] = useState<string>(
    hierarchy[0]?.divisionName || '华北赛区'
  );
  const [activeProvince, setActiveProvince] = useState<string>(
    hierarchy[0]?.provinces[0]?.province || '北京市'
  );
  const [kw, setKw] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const currentDivObj =
    hierarchy.find((d) => d.divisionName === activeDivision) || hierarchy[0];
  const currentProvList = currentDivObj?.provinces || [];
  const currentProvObj =
    currentProvList.find((p) => p.province === activeProvince) || currentProvList[0];

  const totalSelected =
    value.divisions.length + value.provinces.length + value.cities.length;

  const summaryText = (() => {
    if (totalSelected === 0) return '全部赛区 / 省 / 市';
    const parts: string[] = [];
    if (value.divisions.length > 0) parts.push(`${value.divisions.length}赛区`);
    if (value.provinces.length > 0) parts.push(`${value.provinces.length}省`);
    if (value.cities.length > 0) parts.push(`${value.cities.length}市`);
    return `已选 ${parts.join(' · ')}`;
  })();

  const toggleDivision = (divName: string) => {
    const exists = value.divisions.includes(divName);
    onChange({
      ...value,
      divisions: exists
        ? value.divisions.filter((d) => d !== divName)
        : [...value.divisions, divName],
    });
  };

  const toggleProvince = (prov: string) => {
    const exists = value.provinces.includes(prov);
    onChange({
      ...value,
      provinces: exists
        ? value.provinces.filter((p) => p !== prov)
        : [...value.provinces, prov],
    });
  };

  const toggleCity = (city: string) => {
    const exists = value.cities.includes(city);
    onChange({
      ...value,
      cities: exists
        ? value.cities.filter((c) => c !== city)
        : [...value.cities, city],
    });
  };

  const q = kw.trim().toLowerCase();

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 text-xs bg-slate-50 hover:bg-white border border-slate-200 rounded-lg text-left flex items-center justify-between gap-2 focus:border-[#0284C7] focus:outline-none cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 truncate font-semibold text-slate-800">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">{summaryText}</span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          {totalSelected > 0 && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange({ divisions: [], provinces: [], cities: [] });
              }}
              className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700"
              title="清空地区筛选"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-[min(92vw,540px)] bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden">
          <div className="p-2.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={kw}
                onChange={(e) => setKw(e.target.value)}
                placeholder="检索赛区、省份或城市..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-[#0284C7] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => onChange({ divisions: [], provinces: [], cities: [] })}
              className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg cursor-pointer shrink-0"
            >
              清空已选
            </button>
          </div>

          <div className="grid grid-cols-3 divide-x divide-slate-100 h-60 text-xs">
            {/* 第一级：赛区 */}
            <div className="overflow-y-auto p-1.5 space-y-0.5">
              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase">
                一级 · 赛区
              </div>
              {hierarchy
                .filter(
                  (d) =>
                    !q ||
                    d.divisionName.toLowerCase().includes(q) ||
                    d.provinces.some(
                      (p) =>
                        p.province.toLowerCase().includes(q) ||
                        p.cities.some((c) => c.toLowerCase().includes(q))
                    )
                )
                .map((div) => {
                  const checked = value.divisions.includes(div.divisionName);
                  const isActive = currentDivObj?.divisionName === div.divisionName;
                  return (
                    <div
                      key={div.divisionName}
                      onClick={() => {
                        setActiveDivision(div.divisionName);
                        if (div.provinces[0]) setActiveProvince(div.provinces[0].province);
                      }}
                      className={`px-2 py-1.5 rounded-lg flex items-center gap-2 cursor-pointer ${
                        isActive
                          ? 'bg-sky-50 text-[#0284C7] font-bold'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleDivision(div.divisionName);
                        }}
                        className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#0284C7] border-[#0284C7] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" />}
                      </button>
                      <span className="truncate">{div.divisionName}</span>
                    </div>
                  );
                })}
            </div>

            {/* 第二级：省 */}
            <div className="overflow-y-auto p-1.5 space-y-0.5">
              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase">
                二级 · 省份
              </div>
              {currentProvList
                .filter(
                  (p) =>
                    !q ||
                    p.province.toLowerCase().includes(q) ||
                    p.cities.some((c) => c.toLowerCase().includes(q))
                )
                .map((prov) => {
                  const checked = value.provinces.includes(prov.province);
                  const isActive = currentProvObj?.province === prov.province;
                  return (
                    <div
                      key={prov.province}
                      onClick={() => setActiveProvince(prov.province)}
                      className={`px-2 py-1.5 rounded-lg flex items-center gap-2 cursor-pointer ${
                        isActive
                          ? 'bg-sky-50 text-[#0284C7] font-bold'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleProvince(prov.province);
                        }}
                        className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#0284C7] border-[#0284C7] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" />}
                      </button>
                      <span className="truncate">{prov.province}</span>
                    </div>
                  );
                })}
            </div>

            {/* 第三级：市 */}
            <div className="overflow-y-auto p-1.5 space-y-0.5">
              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase">
                三级 · 城市
              </div>
              {(currentProvObj?.cities || [])
                .filter((c) => !q || c.toLowerCase().includes(q))
                .map((city) => {
                  const checked = value.cities.includes(city);
                  return (
                    <label
                      key={city}
                      className="px-2 py-1.5 rounded-lg flex items-center gap-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCity(city)}
                        className="w-3.5 h-3.5 rounded accent-[#0284C7] cursor-pointer"
                      />
                      <span className="truncate">{city}</span>
                    </label>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. 通用带搜索的多选下拉器（用于具体赛事多选）
// ============================================================================

export const SearchableMultiSelect: React.FC<{
  options: { value: string; label: string; badge?: string }[];
  selectedValues: string[];
  onChange: (next: string[]) => void;
  allLabel?: string;
  searchPlaceholder?: string;
}> = ({
  options,
  selectedValues,
  onChange,
  allLabel = '全部赛事',
  searchPlaceholder = '输入关键字筛选...',
}) => {
  const [open, setOpen] = useState(false);
  const [kw, setKw] = useState('');
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = options.filter(
    (opt) => !kw.trim() || opt.label.toLowerCase().includes(kw.trim().toLowerCase())
  );

  const labelText =
    selectedValues.length === 0
      ? allLabel
      : selectedValues.length === 1
      ? options.find((o) => o.value === selectedValues[0])?.label || '已选 1 项'
      : `已选 ${selectedValues.length} 项`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 text-xs bg-slate-50 hover:bg-white border border-slate-200 rounded-lg text-left flex items-center justify-between gap-2 focus:border-[#0284C7] focus:outline-none cursor-pointer"
      >
        <span className="truncate font-semibold text-slate-800">{labelText}</span>
        <span className="inline-flex items-center gap-1 shrink-0">
          {selectedValues.length > 0 && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange([]);
              }}
              className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700"
              title="重置为全部"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-[min(90vw,360px)] bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden">
          <div className="p-2 border-b border-slate-100 bg-slate-50/70 space-y-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={kw}
                onChange={(e) => setKw(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-[#0284C7] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] px-1">
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[#0284C7] font-bold hover:underline cursor-pointer"
              >
                全选 / 全部（{options.length}）
              </button>
              <span className="text-slate-400 font-mono-num">
                当前勾选 {selectedValues.length || options.length}
              </span>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                无匹配选项
              </div>
            ) : (
              filtered.map((opt) => {
                const checked = selectedValues.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-xs cursor-pointer ${
                      checked
                        ? 'bg-sky-50 text-[#0369A1] font-semibold'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          if (checked) {
                            onChange(selectedValues.filter((v) => v !== opt.value));
                          } else {
                            onChange([...selectedValues, opt.value]);
                          }
                        }}
                        className="w-3.5 h-3.5 rounded accent-[#0284C7] shrink-0 cursor-pointer"
                      />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {opt.badge && (
                      <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                        {opt.badge}
                      </span>
                    )}
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2b. 通用带搜索的单选下拉器（用于所属院校筛选）
// ============================================================================

export const SearchableSingleSelect: React.FC<{
  options: string[];
  value: string;
  onChange: (next: string) => void;
  allLabel?: string;
  searchPlaceholder?: string;
}> = ({
  options,
  value,
  onChange,
  allLabel = '全部院校',
  searchPlaceholder = '输入院校名称关键字...',
}) => {
  const [open, setOpen] = useState(false);
  const [kw, setKw] = useState('');
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = options.filter(
    (opt) => !kw.trim() || opt.toLowerCase().includes(kw.trim().toLowerCase())
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 text-xs bg-slate-50 hover:bg-white border border-slate-200 rounded-lg text-left flex items-center justify-between gap-2 focus:border-[#0284C7] focus:outline-none cursor-pointer"
      >
        <span className={`truncate font-semibold ${value ? 'text-slate-800' : 'text-slate-700'}`}>
          {value || allLabel}
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          {value && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700"
              title="清空并恢复全部"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-[min(90vw,320px)] bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden">
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={kw}
                onChange={(e) => setKw(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-[#0284C7] focus:outline-none"
                autoFocus
              />
              {kw && (
                <button
                  type="button"
                  onClick={() => setKw('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onChange('');
                setKw('');
                setOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer flex items-center justify-between ${
                !value
                  ? 'bg-sky-50 text-[#0369A1] font-bold'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span>{allLabel}</span>
              <span className="text-[10px] text-slate-400 font-mono-num">{options.length} 所</span>
            </button>
            {filtered.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-400">
                无匹配院校
              </div>
            ) : (
              filtered.map((opt) => {
                const selected = value === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setKw('');
                      setOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer truncate ${
                      selected
                        ? 'bg-sky-50 text-[#0369A1] font-bold'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {opt}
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

// ============================================================================
// 3. 所属高校带搜索下拉 / 模糊输入组合框
// ============================================================================

export const SearchableSchoolCombo: React.FC<{
  options: string[];
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}> = ({ options, value, onChange, placeholder = '输入高校名称或下拉选择...' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = options.filter(
    (s) => !value.trim() || s.toLowerCase().includes(value.trim().toLowerCase())
  );

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full pl-8 pr-7 py-2 text-xs bg-slate-50 focus:bg-white border border-slate-200 rounded-lg focus:border-[#0284C7] focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-40 max-h-52 overflow-y-auto p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg cursor-pointer ${
              value === ''
                ? 'bg-sky-50 text-[#0284C7] font-bold'
                : 'hover:bg-slate-50 text-slate-700'
            }`}
          >
            全部高校（{options.length} 所）
          </button>
          {filtered.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                onChange(s);
                setOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg cursor-pointer truncate ${
                value === s
                  ? 'bg-sky-50 text-[#0284C7] font-bold'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. 折线 + 柱状组合图（按日累计报名提交 vs 最终入围趋势）
// ============================================================================

export const ComboTrendChart: React.FC<{
  data: {
    date: string;
    dailySubmitted: number;
    dailyFinalist: number;
    cumSubmitted: number;
    cumFinalist: number;
  }[];
  finalistLabel?: string;
}> = ({ data, finalistLabel = '最终入围队伍数' }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(640);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 240) setContainerWidth(next);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
        当前筛选条件下暂无报名时间序列数据
      </div>
    );
  }

  const W = Math.max(420, containerWidth);
  const H = 228;
  const padL = 40;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxCum = Math.max(1, ...data.map((d) => d.cumSubmitted));
  const maxDaily = Math.max(1, ...data.map((d) => d.dailySubmitted));
  const slotW = innerW / Math.max(1, data.length);
  const barW = Math.max(6, Math.min(20, slotW * 0.42));

  const getX = (i: number) => padL + slotW * i + slotW / 2;
  const getCumY = (val: number) => padT + innerH - (val / maxCum) * innerH;
  const getDailyH = (val: number) => (val / maxDaily) * (innerH * 0.62);

  const lineSubPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getCumY(d.cumSubmitted).toFixed(1)}`)
    .join(' ');
  const lineFinPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getCumY(d.cumFinalist).toFixed(1)}`)
    .join(' ');

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div ref={containerRef} className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-sky-200 border border-sky-400" />
            <span>当日提交（柱）</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-[#0284C7]" />
            <span>累计提交趋势</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-[#16A34A]" />
            <span>累计{finalistLabel}</span>
          </span>
        </div>
        {hovered ? (
          <div className="font-mono-num text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
            {hovered.date} · 累计提交 {hovered.cumSubmitted} / 累计入围 {hovered.cumFinalist}
          </div>
        ) : (
          <div className="text-[11px] text-slate-400">悬停数据点查看单日明细</div>
        )}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full block overflow-visible" style={{ height: H }}>
        {[0, 0.25, 0.5, 0.75, 1].map((r, idx) => {
          const y = padT + innerH * (1 - r);
          const tickVal = Math.round(maxCum * r);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={r === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 6}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono-num"
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = getX(i);
          const bh = getDailyH(d.dailySubmitted);
          const isHov = hoverIdx === i;
          return (
            <g
              key={d.date}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={cx - slotW / 2}
                y={padT}
                width={slotW}
                height={innerH}
                fill={isHov ? 'rgba(2, 132, 199, 0.05)' : 'transparent'}
              />
              <rect
                x={cx - barW / 2}
                y={padT + innerH - bh}
                width={barW}
                height={Math.max(2, bh)}
                rx={2}
                fill={isHov ? '#38BDF8' : '#BAE6FD'}
              />
              {(data.length <= 10 || i % Math.ceil(data.length / 7) === 0 || i === data.length - 1) && (
                <text
                  x={cx}
                  y={H - 10}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono-num"
                >
                  {d.date.slice(5)}
                </text>
              )}
            </g>
          );
        })}

        <path d={lineSubPath} fill="none" stroke="#0284C7" strokeWidth={2.25} />
        <path d={lineFinPath} fill="none" stroke="#16A34A" strokeWidth={2.25} />

        {data.map((d, i) => (
          <g key={`dots-${d.date}`} pointerEvents="none">
            <circle
              cx={getX(i)}
              cy={getCumY(d.cumSubmitted)}
              r={hoverIdx === i ? 4.5 : 3}
              fill="#FFFFFF"
              stroke="#0284C7"
              strokeWidth={2}
            />
            <circle
              cx={getX(i)}
              cy={getCumY(d.cumFinalist)}
              r={hoverIdx === i ? 4.5 : 3}
              fill="#FFFFFF"
              stroke="#16A34A"
              strokeWidth={2}
            />
          </g>
        ))}
      </svg>
    </div>
  );
};

// ============================================================================
// 5. 折线趋势图（支持双折线报名趋势，或单折线访问量趋势）
// ============================================================================

export const DualLineChart: React.FC<{
  points: { label: string; tooltipLabel?: string; seriesA: number; seriesB?: number }[];
  seriesALabel: string;
  seriesBLabel?: string;
  colorA?: string;
  colorB?: string;
  unitA?: string;
  unitB?: string;
}> = ({
  points,
  seriesALabel,
  seriesBLabel,
  colorA = '#0284C7',
  colorB = '#16A34A',
  unitA = '',
  unitB = '',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(1020);
  const hasSeriesB = Boolean(seriesBLabel);
  const denseMode = points.length > 45;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 240) setContainerWidth(next);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  if (points.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
        当前筛选条件下暂无趋势数据
      </div>
    );
  }

  const W = Math.max(460, containerWidth);
  const H = 260;
  const padL = 54;
  const padR = 32;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxVal = Math.max(
    1,
    ...points.map((p) =>
      hasSeriesB ? Math.max(p.seriesA, p.seriesB ?? 0) : p.seriesA
    )
  );
  const getX = (i: number) =>
    points.length > 1
      ? padL + (i / (points.length - 1)) * innerW
      : padL + innerW / 2;
  const getY = (val: number) => padT + innerH - (val / maxVal) * innerH;

  const pathA = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.seriesA).toFixed(1)}`)
    .join(' ');
  const pathB = hasSeriesB
    ? points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.seriesB ?? 0).toFixed(1)}`)
        .join(' ')
    : '';

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const tickStep = Math.max(1, Math.ceil(points.length / 7));

  return (
    <div ref={containerRef} className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-3.5 h-0.5" style={{ backgroundColor: colorA }} />
            <span>{seriesALabel}</span>
          </span>
          {hasSeriesB && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-3.5 h-0.5" style={{ backgroundColor: colorB }} />
              <span>{seriesBLabel}</span>
            </span>
          )}
        </div>
        {hovered ? (
          <div className="font-mono-num text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded">
            {hovered.tooltipLabel || hovered.label} · {seriesALabel} {hovered.seriesA.toLocaleString()}
            {unitA}
            {hasSeriesB && (
              <>
                {' '}
                · {seriesBLabel} {(hovered.seriesB ?? 0).toLocaleString()}
                {unitB}
              </>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-slate-400">悬停节点查看具体数值</div>
        )}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full block overflow-visible" style={{ height: H }}>
        {[0, 0.25, 0.5, 0.75, 1].map((r, idx) => {
          const y = padT + innerH * (1 - r);
          const v = Math.round(maxVal * r);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={r === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono-num"
              >
                {v.toLocaleString()}
              </text>
            </g>
          );
        })}

        <path d={pathA} fill="none" stroke={colorA} strokeWidth={denseMode ? 1.8 : 2.5} />
        {hasSeriesB && (
          <path d={pathB} fill="none" stroke={colorB} strokeWidth={denseMode ? 1.8 : 2.5} />
        )}

        {points.map((p, i) => {
          const cx = getX(i);
          const slotW = Math.max(2, points.length > 1 ? innerW / (points.length - 1) : innerW);
          const isLast = i === points.length - 1;
          const showLabel =
            points.length <= 12 ||
            isLast ||
            (i % tickStep === 0 && points.length - 1 - i >= Math.ceil(tickStep * 0.55));
          const showDot = !denseMode || hoverIdx === i;
          return (
            <g
              key={`${p.label}-${i}`}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={cx - slotW / 2}
                y={padT}
                width={slotW}
                height={innerH}
                fill="transparent"
              />
              {hoverIdx === i && (
                <line
                  x1={cx}
                  y1={padT}
                  x2={cx}
                  y2={padT + innerH}
                  stroke="#CBD5E1"
                  strokeDasharray="3 3"
                />
              )}
              {showDot && (
                <circle
                  cx={cx}
                  cy={getY(p.seriesA)}
                  r={hoverIdx === i ? 5 : 3}
                  fill="#FFFFFF"
                  stroke={colorA}
                  strokeWidth={2}
                />
              )}
              {hasSeriesB && showDot && (
                <circle
                  cx={cx}
                  cy={getY(p.seriesB ?? 0)}
                  r={hoverIdx === i ? 5 : 3}
                  fill="#FFFFFF"
                  stroke={colorB}
                  strokeWidth={2}
                />
              )}
              {showLabel && (
                <text
                  x={cx}
                  y={H - 10}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono-num"
                >
                  {p.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ============================================================================
// 6. 横向排行柱状图（高校 TOP10 / TOP20、技术方向、省份排行）
// ============================================================================

export const HorizontalBarChart: React.FC<{
  items: {
    label: string;
    value: number;
    secondaryText?: string;
    color?: string;
  }[];
  unit?: string;
  emptyText?: string;
}> = ({ items, unit = '', emptyText = '暂无排行数据' }) => {
  if (items.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
        {emptyText}
      </div>
    );
  }
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  const totalVal = items.reduce((acc, i) => acc + i.value, 0);

  return (
    <div className="space-y-2.5">
      {items.map((item, idx) => {
        const widthPct = Math.max(4, (item.value / maxVal) * 100);
        const sharePct =
          totalVal > 0 ? ((item.value / totalVal) * 100).toFixed(1) : '0.0';
        return (
          <div key={`${item.label}-${idx}`} className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-5 h-5 rounded text-[11px] font-mono-num font-bold inline-flex items-center justify-center shrink-0 ${
                    idx < 3
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="font-semibold text-slate-800 truncate">
                  {item.label}
                </span>
              </div>
              <div className="font-mono-num text-slate-700 font-bold shrink-0">
                {item.value.toLocaleString()}
                {unit}{' '}
                <span className="text-[11px] font-normal text-slate-500">
                  {item.secondaryText || `(${sharePct}%)`}
                </span>
              </div>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: item.color || (idx < 3 ? '#0284C7' : '#38BDF8'),
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// 7. 环形占比图（学历层级、身份角色、赛道分布）
// ============================================================================

export const DonutBreakdownCard: React.FC<{
  segments: { label: string; value: number; color: string }[];
  centerValue: string;
  centerLabel: string;
}> = ({ segments, centerValue, centerLabel }) => {
  const total = segments.reduce((acc, s) => acc + s.value, 0);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="w-full flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth="18"
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.value <= 0) return null;
              const segLen = (seg.value / total) * circumference;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += segLen;
              return (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${segLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <div className="text-lg font-extrabold font-mono-num text-slate-900">
            {centerValue}
          </div>
          <div className="text-[11px] text-slate-500">{centerLabel}</div>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? ((seg.value / total) * 100).toFixed(1) : '0.0';
          return (
            <div
              key={seg.label}
              className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 last:border-b-0"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span>{seg.label}</span>
              </span>
              <span className="font-mono-num font-bold text-slate-900">
                {seg.value.toLocaleString()}{' '}
                <span className="text-slate-400 font-normal">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 8. 漏斗转化图（报名提交 → 校审/初审通过 → 最终入围）
// ============================================================================

export const ConversionFunnelChart: React.FC<{
  stages: {
    label: string;
    description: string;
    count: number;
    color: string;
  }[];
}> = ({ stages }) => {
  const topCount = Math.max(1, stages[0]?.count || 1);

  return (
    <div className="w-full space-y-5">
      {stages.map((st, idx) => {
        const pctFromTop = ((st.count / topCount) * 100).toFixed(1);
        const prevCount = idx > 0 ? Math.max(1, stages[idx - 1].count) : st.count;
        const stepRate =
          idx > 0 && stages[idx - 1].count > 0
            ? ((st.count / prevCount) * 100).toFixed(1)
            : '100.0';
        const barWidthPct = Math.max(16, (st.count / topCount) * 100);

        return (
          <div key={st.label} className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-extrabold text-slate-900">{st.label}</span>
                <span className="ml-2 text-slate-500">{st.description}</span>
              </div>
              <div className="font-mono-num flex items-center gap-3">
                {idx > 0 && (
                  <span className="text-[11px] text-slate-500">
                    环节转化率 <strong className="text-slate-800">{stepRate}%</strong>
                  </span>
                )}
                <span className="font-extrabold text-slate-900">
                  {st.count} 支（{pctFromTop}%）
                </span>
              </div>
            </div>
            <div className="w-full h-10 rounded-lg bg-slate-100 flex items-center px-1.5 overflow-hidden">
              <div
                className="h-7 rounded-md flex items-center justify-end pr-3 text-white text-[11px] font-mono-num font-bold transition-all duration-300"
                style={{
                  width: `${barWidthPct}%`,
                  backgroundColor: st.color,
                }}
              >
                {st.count} 支
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
