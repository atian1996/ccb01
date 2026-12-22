import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Search,
  RotateCcw,
  Download,
  Eye,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  X,
  Lock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  AuditBehaviorType,
  AuditLogEntry,
  AuditOperatorRole,
} from './AuthAndUserCenter';
import type { PlatformDirectoryUser } from './TeamRegistrationSystem';
import type { BackendAdminRoleType } from './AdminRegistrationManagement';
import {
  AUDIT_BEHAVIOR_TYPE_OPTIONS,
  AUDIT_LOG_DEFAULT_END,
  AUDIT_LOG_DEFAULT_START,
  AUDIT_LOG_MAX_SPAN_DAYS,
  AUDIT_OPERATOR_ROLE_OPTIONS,
  AUDIT_RESULT_OPTIONS,
  normalizeAuditLogRecord,
  type AuditResultStandard,
  type NormalizedAuditLogRecord,
} from '../data/auditLogData';

interface AdminAuditLogsManagementProps {
  auditLogs: AuditLogEntry[];
  platformUsers: PlatformDirectoryUser[];
  adminRole: BackendAdminRoleType;
  adminName: string;
  adminUsername: string;
  onAddAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

interface AuditFilterCriteria {
  startTime: string;
  endTime: string;
  operatorKeyword: string;
  operatorRole: '全部' | AuditOperatorRole;
  behaviorType: '全部' | AuditBehaviorType;
  businessObjectKeyword: string;
  result: '全部' | AuditResultStandard;
}

const DEFAULT_FILTERS: AuditFilterCriteria = {
  startTime: AUDIT_LOG_DEFAULT_START,
  endTime: AUDIT_LOG_DEFAULT_END,
  operatorKeyword: '',
  operatorRole: '全部',
  behaviorType: '全部',
  businessObjectKeyword: '',
  result: '全部',
};

const EXPORT_MAX_ROWS = 10000;

function toDateTimeLocalInput(val: string): string {
  if (!val) return '';
  return val.replace(' ', 'T').slice(0, 19);
}

function fromDateTimeLocalInput(val: string, fallbackSeconds: '00' | '59'): string {
  if (!val) return '';
  const normalized = val.replace('T', ' ');
  if (normalized.length === 16) return `${normalized}:${fallbackSeconds}`;
  return normalized.slice(0, 19);
}

function parseTimestampMs(ts: string): number {
  if (!ts) return NaN;
  const iso = ts.includes('T') ? ts : ts.replace(' ', 'T');
  return Date.parse(iso);
}

function getBehaviorBadgeClass(type: AuditBehaviorType): string {
  switch (type) {
    case '用户登录':
      return 'bg-sky-50 text-[#0369A1] border-sky-200';
    case '密码变更':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case '用户报名':
      return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    case '团队审核':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case '作品提交':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case '作品审核':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case '评分':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case '权限与配置变更':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case '数据导入导出':
      return 'bg-slate-100 text-slate-700 border-slate-300';
    case '系统异常':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getResultBadgeMeta(result: AuditResultStandard): {
  badgeClass: string;
  label: string;
} {
  if (result === '成功') {
    return {
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      label: '成功',
    };
  }
  if (result === '异常') {
    return {
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
      label: '异常',
    };
  }
  return {
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    label: '失败',
  };
}

export const AdminAuditLogsManagement: React.FC<AdminAuditLogsManagementProps> = ({
  auditLogs,
  platformUsers,
  adminRole,
  adminName,
  adminUsername,
  onAddAuditLog,
  onToast,
}) => {
  const [draftFilters, setDraftFilters] = useState<AuditFilterCriteria>({
    ...DEFAULT_FILTERS,
  });
  const [appliedFilters, setAppliedFilters] = useState<AuditFilterCriteria>({
    ...DEFAULT_FILTERS,
  });
  const [filterError, setFilterError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewingLog, setViewingLog] = useState<NormalizedAuditLogRecord | null>(null);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    if (onToast) onToast(msg, type);
  };

  // 规范化并按操作时间严格倒序排列（最新在前）
  const normalizedLogs = useMemo(() => {
    const total = auditLogs.length;
    const mapped = auditLogs.map((entry, idx) =>
      normalizeAuditLogRecord(entry, total - 1 - idx, platformUsers)
    );
    return mapped.sort((a, b) => b.time.localeCompare(a.time));
  }, [auditLogs, platformUsers]);

  // 按当前已应用条件过滤
  const filteredLogs = useMemo(() => {
    const opKw = appliedFilters.operatorKeyword.trim().toLowerCase();
    const objKw = appliedFilters.businessObjectKeyword.trim().toLowerCase();
    const startTs = appliedFilters.startTime;
    const endTs = appliedFilters.endTime;

    return normalizedLogs.filter((item) => {
      if (startTs && item.time < startTs) return false;
      if (endTs && item.time > endTs) return false;

      if (opKw) {
        const hitOp =
          item.operatorName.toLowerCase().includes(opKw) ||
          item.operatorAccount.toLowerCase().includes(opKw) ||
          item.operatorDisplay.toLowerCase().includes(opKw) ||
          item.operatorPhoneMasked.toLowerCase().includes(opKw) ||
          item.operatorPhoneRawForSearch.toLowerCase().includes(opKw);
        if (!hitOp) return false;
      }

      if (
        appliedFilters.operatorRole !== '全部' &&
        item.operatorRole !== appliedFilters.operatorRole
      ) {
        return false;
      }

      if (
        appliedFilters.behaviorType !== '全部' &&
        item.behaviorType !== appliedFilters.behaviorType
      ) {
        return false;
      }

      if (objKw) {
        const hitObj =
          item.businessObject.toLowerCase().includes(objKw) ||
          item.actionSummary.toLowerCase().includes(objKw) ||
          (item.relatedCompetition || '').toLowerCase().includes(objKw) ||
          (item.relatedTeam || '').toLowerCase().includes(objKw) ||
          (item.relatedWork || '').toLowerCase().includes(objKw) ||
          (item.relatedUser || '').toLowerCase().includes(objKw) ||
          (item.configModule || '').toLowerCase().includes(objKw) ||
          item.detailText.toLowerCase().includes(objKw);
        if (!hitObj) return false;
      }

      if (
        appliedFilters.result !== '全部' &&
        item.standardResult !== appliedFilters.result
      ) {
        return false;
      }

      return true;
    });
  }, [normalizedLogs, appliedFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedLogs = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize;
    return filteredLogs.slice(startIdx, startIdx + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  const selectedFilteredLogs = useMemo(() => {
    if (selectedIds.length === 0) return [];
    const set = new Set(selectedIds);
    return filteredLogs.filter((item) => set.has(item.id));
  }, [filteredLogs, selectedIds]);

  const isAllPageSelected =
    pagedLogs.length > 0 && pagedLogs.every((log) => selectedIds.includes(log.id));

  const toggleSelectAllPage = () => {
    const pageIds = pagedLogs.map((log) => log.id);
    if (isAllPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // 权限边界守卫：仅超级管理员与秘书处管理员可见与操作
  if (adminRole !== 'super_admin' && adminRole !== 'secretariat_admin') {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-10 max-w-xl mx-auto mt-10 text-center space-y-4 shadow-2xs">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-base font-extrabold text-slate-900">
          无权访问【系统管理 · 日志审计】
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          安全审计台账包含全站关键行为留痕，当前仅向<strong>超级管理员</strong>与<strong>秘书处管理员</strong>开放只读查询与导出权限。
        </p>
      </div>
    );
  }

  const handleApplyQuery = (e: React.FormEvent) => {
    e.preventDefault();
    setFilterError(null);

    if (!draftFilters.startTime || !draftFilters.endTime) {
      setFilterError('请选择完整的时间查询范围（开始时间与结束时间）');
      return;
    }

    const startMs = parseTimestampMs(draftFilters.startTime);
    const endMs = parseTimestampMs(draftFilters.endTime);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
      setFilterError('时间格式不合法，请重新选择操作时间范围');
      return;
    }
    if (endMs < startMs) {
      setFilterError('结束时间不能早于开始时间');
      return;
    }
    const maxSpanMs = AUDIT_LOG_MAX_SPAN_DAYS * 24 * 60 * 60 * 1000;
    if (endMs - startMs > maxSpanMs) {
      setFilterError(
        `单次查询时间跨度不得超过 1 年（${AUDIT_LOG_MAX_SPAN_DAYS} 天），请缩小查询范围以保障系统检索性能`
      );
      return;
    }

    setAppliedFilters({ ...draftFilters });
    setSelectedIds([]);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilterError(null);
    setDraftFilters({ ...DEFAULT_FILTERS });
    setAppliedFilters({ ...DEFAULT_FILTERS });
    setSelectedIds([]);
    setCurrentPage(1);
  };

  const handleExportExcel = (scope: 'filtered' | 'selected') => {
    const targets = scope === 'selected' ? selectedFilteredLogs : filteredLogs;
    if (targets.length === 0) {
      notify(
        scope === 'selected'
          ? '请先勾选需要导出的审计日志'
          : '当前筛选条件下暂无可导出的审计日志',
        'error'
      );
      return;
    }
    if (targets.length > EXPORT_MAX_ROWS) {
      notify(
        `单次同步导出上限为 ${EXPORT_MAX_ROWS} 条，请缩小筛选时间范围或勾选范围后导出`,
        'error'
      );
      return;
    }

    const scopeTag = scope === 'selected' ? `已选${targets.length}条` : '筛选结果';
    const fileName = `长城杯系统审计日志_${scopeTag}_${appliedFilters.startTime.slice(0, 10)}至${appliedFilters.endTime.slice(0, 10)}.xlsx`;
    const headers = [
      '日志编号',
      '操作时间',
      '操作者',
      '操作者角色',
      '操作IP',
      '行为类型',
      '操作描述',
      '业务对象',
      '处理结果',
      '失败/异常原因',
    ];

    const rows = targets.map((log) => [
      log.logNo,
      log.time,
      log.operatorDisplay,
      log.operatorRole,
      log.ip || '-',
      log.behaviorType,
      log.actionSummary,
      log.businessObject,
      log.standardResult,
      log.standardResult !== '成功' ? log.failureReason || '-' : '-',
    ]);

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws['!cols'] = headers.map((h, idx) => ({
      wch: idx === 6 || idx === 7 || idx === 9 ? 36 : Math.max(15, h.length * 2 + 4),
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '系统审计日志');
    XLSX.writeFile(wb, fileName);

    const filterSummaryParts = [
      `范围=${scope === 'selected' ? `手动勾选(${targets.length}条)` : '当前筛选结果'}`,
      `时间=${appliedFilters.startTime}~${appliedFilters.endTime}`,
      `角色=${appliedFilters.operatorRole}`,
      `行为=${appliedFilters.behaviorType}`,
      `结果=${appliedFilters.result}`,
    ];
    if (appliedFilters.operatorKeyword.trim()) {
      filterSummaryParts.push(`操作者=${appliedFilters.operatorKeyword.trim()}`);
    }
    if (appliedFilters.businessObjectKeyword.trim()) {
      filterSummaryParts.push(`业务对象=${appliedFilters.businessObjectKeyword.trim()}`);
    }
    const filterSummary = filterSummaryParts.join('；');

    // 导出动作本身写入一条“数据导入导出”审计日志
    onAddAuditLog({
      operator: `${adminName.replace(/（.*?）/g, '')} (${adminUsername})`,
      operatorName: adminName.replace(/（.*?）/g, ''),
      operatorAccount: adminUsername,
      operatorRole: '超级管理员',
      ip: '10.28.104.22',
      location: '北京市海淀区（管理后台）',
      device: 'Web 管理端 / Excel Exporter',
      behaviorType: '数据导入导出',
      action:
        scope === 'selected'
          ? `按勾选范围导出系统审计日志 Excel（${targets.length} 条）`
          : '按筛选条件导出系统审计日志 Excel',
      businessObject: `系统审计日志（${targets.length} 条）`,
      result: '成功',
      detail: `导出文件《${fileName}》，共 ${targets.length} 条审计记录，已严格执行敏感字段脱敏。${filterSummary}`,
    });

    notify(
      scope === 'selected'
        ? `已导出勾选的 ${targets.length} 条审计日志，并记录导出审计留痕！`
        : `已按当前筛选条件脱敏导出 ${targets.length} 条审计日志，并记录导出审计留痕！`
    );
  };

  return (
    <div className="space-y-5">
      {/* 只读安全合规说明栏 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200 text-[#0284C7] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              全站关键行为安全审计日志（只读不可篡改）
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              覆盖登录、改密、报名、审核、作品提交、评分、权限配置、导入导出与系统异常 10 类行为；保留期不少于 6 个月，口令/证件/手机/邮箱均已脱敏。
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-600">
          <Lock className="w-3.5 h-3.5 text-slate-500" />
          <span>仅追加写入 · 禁止删改清空</span>
        </span>
      </div>

      {/* 1. 顶部筛选查询区 */}
      <form
        onSubmit={handleApplyQuery}
        className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3.5">
          {/* 操作时间范围（精确到时分秒，默认近7天，限制最大跨度1年） */}
          <div className="xl:col-span-5 space-y-1">
            <label className="block text-[11px] font-bold text-slate-600">
              操作时间范围（默认近 7 天 · 最大跨度 1 年）
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-1.5">
              <input
                type="datetime-local"
                step={1}
                value={toDateTimeLocalInput(draftFilters.startTime)}
                onChange={(e) =>
                  setDraftFilters((prev) => ({
                    ...prev,
                    startTime: fromDateTimeLocalInput(e.target.value, '00'),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
              <span className="text-xs text-slate-400 text-center">至</span>
              <input
                type="datetime-local"
                step={1}
                value={toDateTimeLocalInput(draftFilters.endTime)}
                onChange={(e) =>
                  setDraftFilters((prev) => ({
                    ...prev,
                    endTime: fromDateTimeLocalInput(e.target.value, '59'),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>

          {/* 操作者 */}
          <div className="xl:col-span-3 space-y-1">
            <label className="block text-[11px] font-bold text-slate-600">操作者</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={draftFilters.operatorKeyword}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, operatorKeyword: e.target.value }))
                }
                placeholder="用户名 / 真实姓名 / 手机号"
                className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>

          {/* 操作者角色 */}
          <div className="xl:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold text-slate-600">操作者角色</label>
            <select
              value={draftFilters.operatorRole}
              onChange={(e) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  operatorRole: e.target.value as AuditFilterCriteria['operatorRole'],
                }))
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-700 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              {AUDIT_OPERATOR_ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role === '全部' ? '全部角色' : role}
                </option>
              ))}
            </select>
          </div>

          {/* 行为类型 */}
          <div className="xl:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold text-slate-600">行为类型</label>
            <select
              value={draftFilters.behaviorType}
              onChange={(e) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  behaviorType: e.target.value as AuditFilterCriteria['behaviorType'],
                }))
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-700 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              {AUDIT_BEHAVIOR_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {type === '全部' ? '全部行为' : type}
                </option>
              ))}
            </select>
          </div>

          {/* 业务对象 */}
          <div className="xl:col-span-5 space-y-1">
            <label className="block text-[11px] font-bold text-slate-600">业务对象</label>
            <input
              type="text"
              value={draftFilters.businessObjectKeyword}
              onChange={(e) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  businessObjectKeyword: e.target.value,
                }))
              }
              placeholder="按赛事名称 / 队伍名称 / 作品名称 / 用户姓名 / 配置项关键词检索"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#0284C7] focus:outline-none"
            />
          </div>

          {/* 处理结果 */}
          <div className="xl:col-span-3 space-y-1">
            <label className="block text-[11px] font-bold text-slate-600">处理结果</label>
            <select
              value={draftFilters.result}
              onChange={(e) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  result: e.target.value as AuditFilterCriteria['result'],
                }))
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-700 focus:bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
            >
              {AUDIT_RESULT_OPTIONS.map((res) => (
                <option key={res} value={res}>
                  {res === '全部' ? '全部结果' : res}
                </option>
              ))}
            </select>
          </div>

          {/* 查询 / 重置 */}
          <div className="xl:col-span-4 flex items-end justify-end gap-2">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置</span>
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>查询</span>
            </button>
          </div>
        </div>

        {filterError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{filterError}</span>
          </div>
        )}
      </form>

      {/* 2. 列表区（含列表顶部操作栏） */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-extrabold text-slate-900">
              审计日志列表（共 <span className="font-mono-num text-[#0284C7]">{filteredLogs.length}</span> 条）
            </span>
            {selectedFilteredLogs.length > 0 && (
              <>
                <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[11px] font-bold text-[#0369A1]">
                  已选择 {selectedFilteredLogs.length} 条
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer underline"
                >
                  清空选择
                </button>
              </>
            )}
            <span className="text-slate-300">|</span>
            <span className="text-[11px] text-slate-500 font-mono-num">
              统计窗口：{appliedFilters.startTime} ~ {appliedFilters.endTime}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedFilteredLogs.length > 0 && (
              <button
                type="button"
                onClick={() => handleExportExcel('selected')}
                className="px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>导出已选（{selectedFilteredLogs.length}）</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleExportExcel('filtered')}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{selectedFilteredLogs.length > 0 ? '导出筛选结果' : '导出'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1220px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllPageSelected}
                    onChange={toggleSelectAllPage}
                    aria-label="全选当前页日志"
                    className="rounded border-slate-300 text-[#0284C7] focus:ring-[#0284C7] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 whitespace-nowrap">日志编号</th>
                <th className="py-3 px-3 whitespace-nowrap">操作时间</th>
                <th className="py-3 px-3 whitespace-nowrap">操作者</th>
                <th className="py-3 px-3 whitespace-nowrap">操作者角色</th>
                <th className="py-3 px-3 whitespace-nowrap">操作IP</th>
                <th className="py-3 px-3 whitespace-nowrap">行为类型</th>
                <th className="py-3 px-3">操作描述</th>
                <th className="py-3 px-3">业务对象</th>
                <th className="py-3 px-3 whitespace-nowrap">处理结果</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pagedLogs.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-14 text-center text-slate-400">
                    当前筛选条件下未命中任何审计日志，请调整时间范围或筛选条件后点击【查询】
                  </td>
                </tr>
              ) : (
                pagedLogs.map((log) => {
                  const resMeta = getResultBadgeMeta(log.standardResult);
                  const isChecked = selectedIds.includes(log.id);
                  return (
                    <tr
                      key={log.id}
                      className={`transition-colors align-top ${
                        isChecked ? 'bg-sky-50/55 hover:bg-sky-50/80' : 'hover:bg-sky-50/30'
                      }`}
                    >
                      <td className="py-3.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(log.id)}
                          aria-label={`选择日志 ${log.logNo}`}
                          className="rounded border-slate-300 text-[#0284C7] focus:ring-[#0284C7] cursor-pointer mt-0.5"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono-num font-bold text-slate-700 whitespace-nowrap">
                        {log.logNo}
                      </td>
                      <td className="py-3.5 px-3 font-mono-num text-slate-600 whitespace-nowrap">
                        {log.time}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{log.operatorDisplay}</div>
                        {log.operatorPhoneMasked && (
                          <div className="text-[11px] font-mono-num text-slate-400">
                            {log.operatorPhoneMasked}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700">
                          {log.operatorRole}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono-num text-slate-500 whitespace-nowrap">
                        {log.ip || '-'}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-bold ${getBehaviorBadgeClass(
                            log.behaviorType
                          )}`}
                        >
                          {log.behaviorType}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 max-w-[260px]">
                        <div className="font-semibold text-slate-800 leading-snug">
                          {log.actionSummary}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 max-w-[220px]">
                        <div className="text-slate-700 leading-snug break-words">
                          {log.businessObject}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 max-w-[210px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${resMeta.badgeClass}`}
                        >
                          {log.standardResult === '成功' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : log.standardResult === '异常' ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          <span>{resMeta.label}</span>
                        </span>
                        {log.standardResult !== '成功' && log.failureReason && (
                          <div
                            className="text-[11px] text-red-600/90 mt-1 line-clamp-2 leading-snug"
                            title={log.failureReason}
                          >
                            {log.failureReason}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewingLog(log)}
                          className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>查看详情</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 3. 分页区 */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-500">
            <span>
              第 <strong className="font-mono-num text-slate-800">{safePage}</strong> /{' '}
              <strong className="font-mono-num text-slate-800">{totalPages}</strong> 页 · 按操作时间倒序
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none"
            >
              <option value={10}>10 条/页</option>
              <option value={20}>20 条/页</option>
              <option value={50}>50 条/页</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>上一页</span>
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .slice(Math.max(0, safePage - 3), Math.min(totalPages, safePage + 2))
              .map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCurrentPage(p)}
                  className={`w-8 h-8 rounded-lg font-mono-num font-bold text-xs cursor-pointer ${
                    p === safePage
                      ? 'bg-[#0284C7] text-white shadow-2xs'
                      : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  {p}
                </button>
              ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>下一页</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 三、只读日志详情弹窗 */}
      {viewingLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* 头部 */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-[#0284C7] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    审计日志只读详情
                  </h3>
                  <div className="text-[11px] font-mono-num text-slate-500">
                    流水号：{viewingLog.logNo} · 操作时间：{viewingLog.time}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingLog(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 精简主体：仅保留列表中展示的基础字段 */}
            <div className="flex-1 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">日志编号</div>
                  <div className="font-mono-num font-bold text-slate-800 mt-1">
                    {viewingLog.logNo}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">操作时间</div>
                  <div className="font-mono-num font-bold text-slate-800 mt-1">
                    {viewingLog.time}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">操作者</div>
                  <div className="font-bold text-slate-800 mt-1">
                    {viewingLog.operatorDisplay}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">操作者角色</div>
                  <div className="mt-1">
                    <span className="inline-flex px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">
                      {viewingLog.operatorRole}
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">操作IP</div>
                  <div className="font-mono-num font-semibold text-slate-800 mt-1">
                    {viewingLog.ip || '-'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">行为类型</div>
                  <div className="mt-1">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-bold ${getBehaviorBadgeClass(
                        viewingLog.behaviorType
                      )}`}
                    >
                      {viewingLog.behaviorType}
                    </span>
                  </div>
                </div>
                <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">操作描述</div>
                  <div className="font-semibold text-slate-800 mt-1 leading-relaxed">
                    {viewingLog.actionSummary}
                  </div>
                </div>
                <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">业务对象</div>
                  <div className="font-semibold text-slate-800 mt-1 break-words leading-relaxed">
                    {viewingLog.businessObject}
                  </div>
                </div>
                <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">处理结果</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${
                        getResultBadgeMeta(viewingLog.standardResult).badgeClass
                      }`}
                    >
                      {viewingLog.standardResult === '成功' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : viewingLog.standardResult === '异常' ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <XCircle className="w-3 h-3" />
                      )}
                      <span>{viewingLog.standardResult}</span>
                    </span>
                    {viewingLog.standardResult !== '成功' && viewingLog.failureReason && (
                      <span className="text-red-700 leading-relaxed">
                        {viewingLog.failureReason}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 底部提示与关闭按钮 */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] text-slate-400">
                合规提示：审计日志仅追加写入且不可篡改，不提供修改或删除操作。
              </span>
              <button
                type="button"
                onClick={() => setViewingLog(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
