import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  Ban,
  Calendar,
  Eye,
  FileSpreadsheet,
  Layers,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react';
import type { CompetitionCatalogItem } from '../data/competitionData';
import type {
  CaptainTeamRecord,
  PlatformDirectoryUser,
} from './TeamRegistrationSystem';
import type { WorksTeamRecord } from '../data/worksCompetitionData';
import {
  CERT_STATUS_META,
  getNowDateTimeStr,
  getTodayIsoDate,
  maskIdCardSafe,
  type CertCompetitionCategory,
  type CertificateMainStatus,
  type CertificateTemplate,
  type CertQueryAuditLog,
  type CertRecipientType,
  type ManagedCertificateRecord,
} from '../data/certificateData';
import { AdminCertificateTemplateManager } from './AdminCertificateTemplateManager';
import { AdminCertificateWizard } from './AdminCertificateWizard';
import {
  UniversalCertificatePreviewModal,
  type UniversalCertificatePreviewData,
} from './UniversalCertificateModal';
import type { AuditLogEntry } from './AuthAndUserCenter';

export interface AdminCertificateManagementProps {
  certificates: ManagedCertificateRecord[];
  onUpdateCertificates: React.Dispatch<React.SetStateAction<ManagedCertificateRecord[]>>;
  templates: CertificateTemplate[];
  onUpdateTemplates: React.Dispatch<React.SetStateAction<CertificateTemplate[]>>;
  certQueryLogs?: CertQueryAuditLog[];
  competitions: CompetitionCatalogItem[];
  captainTeams: CaptainTeamRecord[];
  worksTeams: WorksTeamRecord[];
  platformUsers: PlatformDirectoryUser[];
  adminName: string;
  onAddAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onSendSystemNotification: (title: string, desc: string) => void;
  onSimulateQrVerify?: (cert: ManagedCertificateRecord) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
  onBreadcrumbSubChange?: (sub: 'list' | 'templates' | 'wizard') => void;
}

export const AdminCertificateManagement: React.FC<AdminCertificateManagementProps> = ({
  certificates,
  onUpdateCertificates,
  templates,
  onUpdateTemplates,
  competitions,
  captainTeams,
  worksTeams,
  platformUsers,
  adminName,
  onAddAuditLog,
  onSendSystemNotification,
  onToast,
  onBreadcrumbSubChange,
}) => {
  const [subView, setSubView] = useState<'list' | 'templates' | 'wizard'>('list');

  const changeSubView = (next: 'list' | 'templates' | 'wizard') => {
    setSubView(next);
    onBreadcrumbSubChange?.(next);
  };

  // 列表筛选条件
  const [filterKeyword, setFilterKeyword] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | CertCompetitionCategory>('all');
  const [filterCompId, setFilterCompId] = useState<string>('all');
  const [filterAwardName, setFilterAwardName] = useState<string>('all');
  const [filterRecipientType, setFilterRecipientType] = useState<'all' | CertRecipientType>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | CertificateMainStatus>('all');
  const [filterCreateStart, setFilterCreateStart] = useState('');
  const [filterCreateEnd, setFilterCreateEnd] = useState('');
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const dateRangeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dateRangeRef.current && !dateRangeRef.current.contains(e.target as Node)) {
        setDateRangeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 多选与分页
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // 弹窗状态
  const [detailCert, setDetailCert] = useState<ManagedCertificateRecord | null>(null);
  const [previewCertData, setPreviewCertData] =
    useState<UniversalCertificatePreviewData | null>(null);

  // 发送 / 批量发送二次确认弹窗
  const [sendModalCerts, setSendModalCerts] = useState<ManagedCertificateRecord[] | null>(null);

  // 作废 / 批量作废弹窗
  const [voidModalCerts, setVoidModalCerts] = useState<ManagedCertificateRecord[] | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidReissueNewNo, setVoidReissueNewNo] = useState('');
  const [voidDoubleConfirmed, setVoidDoubleConfirmed] = useState(false);

  const awardNameOptions = useMemo(() => {
    const set = new Set<string>();
    templates.forEach((t) => {
      if (t.awardName) set.add(t.awardName);
    });
    certificates.forEach((c) => {
      if (c.awardName) set.add(c.awardName);
    });
    return Array.from(set);
  }, [certificates, templates]);

  const filteredCerts = useMemo(() => {
    const kw = filterKeyword.trim().toLowerCase();
    return certificates.filter((c) => {
      if (filterCategory !== 'all' && c.competitionCategory !== filterCategory) return false;
      if (filterCompId === '__external__' && c.competitionId) return false;
      if (
        filterCompId !== 'all' &&
        filterCompId !== '__external__' &&
        c.competitionId !== filterCompId
      ) {
        return false;
      }
      if (filterAwardName !== 'all' && c.awardName !== filterAwardName) {
        return false;
      }
      if (filterRecipientType !== 'all' && c.recipientType !== filterRecipientType) {
        return false;
      }
      if (filterStatus !== 'all' && c.status !== filterStatus) return false;

      const createdDate = c.createdAt.slice(0, 10);
      if (filterCreateStart && createdDate < filterCreateStart) return false;
      if (filterCreateEnd && createdDate > filterCreateEnd) return false;

      if (kw) {
        const haystack = [
          c.certNo,
          c.recipientName,
          c.teamName || '',
          c.university,
          c.phone || '',
          c.idCard || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      return true;
    });
  }, [
    certificates,
    filterKeyword,
    filterCategory,
    filterCompId,
    filterAwardName,
    filterRecipientType,
    filterStatus,
    filterCreateStart,
    filterCreateEnd,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCerts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedCerts = useMemo(
    () => filteredCerts.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredCerts, safePage]
  );

  const isAllPageSelected =
    pagedCerts.length > 0 && pagedCerts.every((c) => selectedIds.includes(c.id));

  const toggleSelectAllPage = () => {
    const ids = pagedCerts.map((c) => c.id);
    if (isAllPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  // 打开单张/批量发送弹窗
  const handleOpenSendModal = (targets: ManagedCertificateRecord[]) => {
    const nonVoided = targets.filter((c) => c.status !== 'voided');
    const voidedCount = targets.length - nonVoided.length;
    if (nonVoided.length === 0) {
      onToast(
        targets.length === 0
          ? '请先勾选需要发送或重发的证书'
          : '已作废证书不可发送，请取消勾选已作废证书后重试',
        'error'
      );
      return;
    }
    if (voidedCount > 0) {
      onToast(`已自动跳过 ${voidedCount} 张已作废证书，将为其余 ${nonVoided.length} 张执行发送`);
    }
    setSendModalCerts(nonVoided);
  };

  const handleConfirmSend = () => {
    if (!sendModalCerts || sendModalCerts.length === 0) return;
    const nowTs = getNowDateTimeStr();
    const targetIdSet = new Set(sendModalCerts.map((c) => c.id));
    onUpdateCertificates((prev) =>
      prev.map((c) =>
        targetIdSet.has(c.id) && c.status !== 'voided'
          ? {
              ...c,
              status: 'sent',
              sentAt: nowTs,
              sendChannel: '站内信+邮件',
              sentBy: adminName,
            }
          : c
      )
    );

    const isBatch = sendModalCerts.length > 1;
    const sample = sendModalCerts[0];
    onSendSystemNotification(
      isBatch
        ? `【获奖证书发放通知】共 ${sendModalCerts.length} 份荣誉证书已签发`
        : `【获奖证书发放通知】${sample.recipientName}《${sample.awardName}》证书已发放`,
      isBatch
        ? `组委会已发放 ${sendModalCerts.length} 张荣誉证书（含 ${sample.certNo} 等），获奖者可凭证书编号与获奖对象名称在平台首页【获奖证书查询】专区核验。`
        : `您的证书（编号：${sample.certNo}，奖项：${sample.awardName}）已发放，请前往首页【获奖证书查询】专区输入证书编号与获奖对象名称查验。`
    );

    onAddAuditLog({
      operator: adminName,
      ip: '10.28.104.22',
      location: '证书管理',
      device: 'Web 管理端',
      action: isBatch ? '批量发送/重发证书' : '发送/重发证书',
      result: '成功',
      detail: `确认发送 ${sendModalCerts.length} 张证书（示例编号：${sample.certNo}）`,
    });

    onToast(`已成功发送 ${sendModalCerts.length} 张证书！`);
    setSendModalCerts(null);
    setSelectedIds([]);
  };

  // 打开单张/批量作废弹窗
  const handleOpenVoidModal = (targets: ManagedCertificateRecord[]) => {
    const validTargets = targets.filter((c) => c.status !== 'voided');
    if (validTargets.length === 0) {
      onToast(
        targets.length === 0
          ? '请先勾选需要作废的证书'
          : '所选证书均已处于【已作废】状态，无需重复操作',
        'error'
      );
      return;
    }
    setVoidReason('');
    setVoidReissueNewNo('');
    setVoidDoubleConfirmed(false);
    setVoidModalCerts(validTargets);
  };

  const handleConfirmVoid = () => {
    if (!voidModalCerts || voidModalCerts.length === 0) return;
    if (!voidReason.trim()) {
      onToast('请填写作废原因（必填）', 'error');
      return;
    }
    if (!voidDoubleConfirmed) {
      onToast('请勾选确认“作废不可恢复”二次确认框', 'error');
      return;
    }

    const nowTs = getNowDateTimeStr();
    const idSet = new Set(voidModalCerts.map((c) => c.id));
    const trimmedReason = voidReason.trim();
    const trimmedNewNo = voidReissueNewNo.trim();

    onUpdateCertificates((prev) =>
      prev.map((c) =>
        idSet.has(c.id) && c.status !== 'voided'
          ? {
              ...c,
              status: 'voided',
              voidedAt: nowTs,
              voidedBy: adminName,
              voidReason: trimmedReason,
              reissueNewCertNo: trimmedNewNo || c.reissueNewCertNo,
            }
          : c
      )
    );

    onAddAuditLog({
      operator: adminName,
      ip: '10.28.104.22',
      location: '证书管理',
      device: 'Web 管理端',
      action: voidModalCerts.length > 1 ? '批量作废证书' : '作废证书',
      result: '成功',
      detail: `作废 ${voidModalCerts.length} 张证书（首张 ${voidModalCerts[0].certNo}），原因：${trimmedReason}${
        trimmedNewNo ? `，关联新证编号：${trimmedNewNo}` : ''
      }`,
    });

    onToast(
      `已作废 ${voidModalCerts.length} 张证书，前台首页【获奖证书查询】将立即展示“已作废/已失效”。`
    );
    setVoidModalCerts(null);
    setSelectedIds([]);
  };

  // 导出台账 Excel
  const handleExportLedger = () => {
    const targets =
      selectedIds.length > 0
        ? filteredCerts.filter((c) => selectedIds.includes(c.id))
        : filteredCerts;
    if (targets.length === 0) {
      onToast('当前没有可导出的证书台账数据', 'error');
      return;
    }
    const headers = [
      '证书编号',
      '证书状态',
      '获奖对象类型',
      '获奖对象名称',
      '所属院校',
      '所属队伍',
      '赛事类别',
      '关联赛事',
      '奖项名称',
      '发证日期',
      '模板名称',
      '生成时间',
      '发送时间',
      '发送方式',
      '作废时间',
      '作废原因',
      '关联补办新证书编号',
    ];
    const rows = targets.map((c) => [
      c.certNo,
      CERT_STATUS_META[c.status].label,
      c.recipientType,
      c.recipientName,
      c.university,
      c.teamName || '-',
      c.competitionCategory,
      c.competitionTitle,
      c.awardName,
      c.issueDate,
      c.templateName,
      c.createdAt,
      c.sentAt || '-',
      c.sendChannel || '-',
      c.voidedAt || '-',
      c.voidReason || '-',
      c.reissueNewCertNo || '-',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws['!cols'] = headers.map((h) => ({ wch: Math.max(14, h.length * 2 + 4) }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '证书发放台账');
    XLSX.writeFile(wb, `长城杯电子证书台账_${getTodayIsoDate()}.xlsx`);
    onToast(`已导出 ${targets.length} 条证书台账记录！`);
  };

  // 路由切换：二级页面【证书模板管理】或【新增证书】
  if (subView === 'templates') {
    return (
      <AdminCertificateTemplateManager
        templates={templates}
        onUpdateTemplates={onUpdateTemplates}
        certificates={certificates}
        onBackToCertList={() => changeSubView('list')}
        onAddAuditLog={onAddAuditLog}
        onToast={onToast}
        adminName={adminName}
      />
    );
  }

  if (subView === 'wizard') {
    return (
      <AdminCertificateWizard
        templates={templates}
        certificates={certificates}
        competitions={competitions}
        captainTeams={captainTeams}
        worksTeams={worksTeams}
        platformUsers={platformUsers}
        adminName={adminName}
        onCancel={() => changeSubView('list')}
        onConfirmIssue={(newCerts) => {
          onUpdateCertificates((prev) => [...newCerts, ...prev]);
          onToast(
            `已成功生成 ${newCerts.length} 张正式证书（状态：待发放），并同步写入前台查询数据源！`
          );
          changeSubView('list');
        }}
        onAddAuditLog={onAddAuditLog}
        onToast={onToast}
      />
    );
  }

  // ============================================================================
  // 一级页面：证书列表页
  // ============================================================================
  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-12">
      {/* 顶部标题与操作栏 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">证书管理</h2>
            <p className="text-xs text-slate-500 mt-1">
              统筹管理全国获奖证书模板、生成签发、发送通知与作废核销；本台账为前台首页【获奖证书查询】的唯一数据源
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => changeSubView('wizard')}
              className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>新增证书</span>
            </button>
            <button
              type="button"
              onClick={() => changeSubView('templates')}
              className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0369A1] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-4 h-4" />
              <span>证书模板管理</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleOpenSendModal(
                  selectedIds.length > 0
                    ? filteredCerts.filter((c) => selectedIds.includes(c.id))
                    : []
                )
              }
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                批量发送{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleOpenVoidModal(
                  selectedIds.length > 0
                    ? filteredCerts.filter((c) => selectedIds.includes(c.id))
                    : []
                )
              }
              className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>
                批量作废{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={handleExportLedger}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>导出{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 多维筛选栏 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              关键字（证书编号 / 姓名 / 队伍 / 院校 / 手机号 / 证件号）
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterKeyword}
                onChange={(e) => {
                  setFilterKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="输入证书编号、获奖对象姓名、队伍或院校..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              赛事类别
            </label>
            <select
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value as 'all' | CertCompetitionCategory);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部类别</option>
              <option value="防护赛">防护赛</option>
              <option value="作品赛">作品赛</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              关联赛事
            </label>
            <select
              value={filterCompId}
              onChange={(e) => {
                setFilterCompId(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部关联赛事</option>
              <option value="__external__">未关联赛事（外部证书）</option>
              {competitions.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              证书状态
            </label>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value as 'all' | CertificateMainStatus);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部状态</option>
              <option value="pending_send">待发放</option>
              <option value="sent">已发送</option>
              <option value="voided">已作废</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              奖项名称
            </label>
            <select
              value={filterAwardName}
              onChange={(e) => {
                setFilterAwardName(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部奖项</option>
              {awardNameOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              获奖对象类型
            </label>
            <select
              value={filterRecipientType}
              onChange={(e) => {
                setFilterRecipientType(e.target.value as 'all' | CertRecipientType);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部对象类型</option>
              <option value="参赛队伍">参赛队伍</option>
              <option value="参赛院校">参赛院校</option>
              <option value="指导教师">指导教师</option>
              <option value="参赛学生">参赛学生</option>
            </select>
          </div>
          <div className="lg:col-span-2 relative" ref={dateRangeRef}>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              生成时间（起止日期）
            </label>
            <button
              type="button"
              onClick={() => setDateRangeOpen((v) => !v)}
              className={`w-full px-3 py-2 text-xs rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                dateRangeOpen
                  ? 'bg-white border-[#0284C7] ring-2 ring-sky-100'
                  : 'bg-slate-50 border-slate-200 hover:bg-white'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span
                  className={`font-mono-num truncate ${
                    filterCreateStart || filterCreateEnd
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-400'
                  }`}
                >
                  {filterCreateStart || filterCreateEnd
                    ? `${filterCreateStart || '不限'} 至 ${filterCreateEnd || '不限'}`
                    : '选择开始日期 至 结束日期'}
                </span>
              </span>
              {(filterCreateStart || filterCreateEnd) && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFilterCreateStart('');
                    setFilterCreateEnd('');
                    setPage(1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      setFilterCreateStart('');
                      setFilterCreateEnd('');
                      setPage(1);
                    }
                  }}
                  className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700 shrink-0"
                  title="清空日期范围"
                >
                  <X className="w-3.5 h-3.5" />
                </span>
              )}
            </button>

            {dateRangeOpen && (
              <div className="absolute left-0 top-full mt-1.5 z-30 w-full min-w-[300px] bg-white rounded-xl border border-slate-200 shadow-xl p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 mb-1">开始日期</div>
                    <input
                      type="date"
                      value={filterCreateStart}
                      max={filterCreateEnd || undefined}
                      onChange={(e) => {
                        setFilterCreateStart(e.target.value);
                        setPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 mb-1">结束日期</div>
                    <input
                      type="date"
                      value={filterCreateEnd}
                      min={filterCreateStart || undefined}
                      onChange={(e) => {
                        setFilterCreateEnd(e.target.value);
                        setPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: '近7天', start: '2026-10-22', end: '2026-10-28' },
                      { label: '本月', start: '2026-10-01', end: '2026-10-31' },
                      { label: '全年', start: '2026-01-01', end: '2026-12-31' },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setFilterCreateStart(preset.start);
                          setFilterCreateEnd(preset.end);
                          setPage(1);
                        }}
                        className="px-2 py-1 rounded bg-slate-100 hover:bg-sky-50 hover:text-[#0369A1] text-[11px] font-semibold text-slate-600 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDateRangeOpen(false)}
                    className="px-3 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-bold cursor-pointer"
                  >
                    确定
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setFilterKeyword('');
                setFilterCategory('all');
                setFilterCompId('all');
                setFilterAwardName('all');
                setFilterRecipientType('all');
                setFilterStatus('all');
                setFilterCreateStart('');
                setFilterCreateEnd('');
                setDateRangeOpen(false);
                setSelectedIds([]);
                setPage(1);
              }}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer shrink-0"
            >
              重置
            </button>
          </div>
        </div>
      </div>

      {/* 证书台账表格 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1180px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                <th className="py-3.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllPageSelected}
                    onChange={toggleSelectAllPage}
                  />
                </th>
                <th className="py-3.5 px-3">证书编号</th>
                <th className="py-3.5 px-2.5">对象类型</th>
                <th className="py-3.5 px-2.5">获奖对象名称</th>
                <th className="py-3.5 px-2.5">关联院校 / 队伍</th>
                <th className="py-3.5 px-2.5">关联赛事与类别</th>
                <th className="py-3.5 px-2.5">奖项名称</th>
                <th className="py-3.5 px-2.5">生成日期</th>
                <th className="py-3.5 px-2.5">证书状态</th>
                <th className="py-3.5 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pagedCerts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    暂无符合当前筛选条件的证书记录
                  </td>
                </tr>
              ) : (
                pagedCerts.map((cert) => {
                  const statusMeta = CERT_STATUS_META[cert.status];
                  const isChecked = selectedIds.includes(cert.id);
                  return (
                    <tr
                      key={cert.id}
                      className={`transition-colors ${
                        cert.status === 'voided'
                          ? 'bg-red-50/25 hover:bg-red-50/40'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              isChecked
                                ? prev.filter((id) => id !== cert.id)
                                : [...prev, cert.id]
                            )
                          }
                        />
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-mono-num font-bold text-slate-900">
                          {cert.certNo}
                        </div>
                      </td>
                      <td className="py-3.5 px-2.5 text-slate-600 font-semibold whitespace-nowrap">
                        {cert.recipientType}
                      </td>
                      <td className="py-3.5 px-2.5">
                        <div className="font-bold text-slate-900">{cert.recipientName}</div>
                        {cert.phone && (
                          <div className="font-mono-num text-[10px] text-slate-400 mt-0.5">
                            {cert.phone}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-2.5">
                        <div className="text-slate-800 font-semibold">{cert.university}</div>
                        {cert.teamName && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{cert.teamName}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-2.5 max-w-[210px]">
                        <div className="text-slate-800 font-medium line-clamp-1" title={cert.competitionTitle}>
                          {cert.competitionTitle}
                        </div>
                        <div className="text-[11px] text-[#0284C7] font-semibold mt-0.5">
                          {cert.competitionCategory}
                          {!cert.competitionId ? ' · 外部证书' : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-2.5 font-bold text-[#0369A1] whitespace-nowrap">
                        {cert.awardName}
                      </td>
                      <td className="py-3.5 px-2.5 font-mono-num text-slate-600 whitespace-nowrap">
                        {cert.createdAt.slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewCertData({
                                certNo: cert.certNo,
                                competitionTitle: cert.competitionTitle,
                                competitionCategory: cert.competitionCategory,
                                awardName: cert.awardName,
                                recipientType: cert.recipientType,
                                recipientName: cert.recipientName,
                                university: cert.university,
                                teamName: cert.teamName,
                                captainName: cert.captainName,
                                membersSummary: cert.membersSummary,
                                issueDate: cert.issueDate,
                                status: cert.status,
                                voidReason: cert.voidReason,
                                voidedAt: cert.voidedAt,
                                reissueNewCertNo: cert.reissueNewCertNo,
                              })
                            }
                            className="px-2 py-1 rounded-md text-[#0284C7] hover:bg-sky-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>预览</span>
                          </button>
                          <button
                            type="button"
                            disabled={cert.status === 'voided'}
                            onClick={() => handleOpenSendModal([cert])}
                            className={`px-2 py-1 rounded-md font-semibold ${
                              cert.status === 'voided'
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-emerald-700 hover:bg-emerald-50 cursor-pointer'
                            }`}
                          >
                            {cert.status === 'sent' ? '重发' : '发送'}
                          </button>
                          {cert.status !== 'voided' && (
                            <button
                              type="button"
                              onClick={() => handleOpenVoidModal([cert])}
                              className="px-2 py-1 rounded-md text-red-600 hover:bg-red-50 font-semibold cursor-pointer"
                            >
                              作废
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailCert(cert)}
                            className="px-2 py-1 rounded-md text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                          >
                            查看详情
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 分页 */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            共 <strong className="font-mono-num text-slate-900">{filteredCerts.length}</strong> 条记录，第{' '}
            <strong className="font-mono-num">{safePage}</strong> /{' '}
            <strong className="font-mono-num">{totalPages}</strong> 页
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer"
            >
              上一页
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer"
            >
              下一页
            </button>
          </div>
        </div>
      </div>

      {/* 1. 证书详情弹窗 */}
      {detailCert && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl my-8">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  证书台账详情 · {detailCert.certNo}
                </h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  当前状态：{CERT_STATUS_META[detailCert.status].label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailCert(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-slate-500">获奖对象类型：</span>
                  <strong className="text-slate-900">{detailCert.recipientType}</strong>
                </div>
                <div>
                  <span className="text-slate-500">获奖对象名称：</span>
                  <strong className="text-slate-900">{detailCert.recipientName}</strong>
                </div>
                <div>
                  <span className="text-slate-500">所属院校：</span>
                  <strong className="text-slate-900">{detailCert.university}</strong>
                </div>
                <div>
                  <span className="text-slate-500">所属队伍：</span>
                  <strong className="text-slate-900">{detailCert.teamName || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-500">关联赛事：</span>
                  <strong className="text-slate-900">{detailCert.competitionTitle}</strong>
                </div>
                <div>
                  <span className="text-slate-500">奖项名称：</span>
                  <strong className="text-[#0369A1]">{detailCert.awardName}</strong>
                </div>
                <div>
                  <span className="text-slate-500">手机号 / 证件号：</span>
                  <span className="font-mono-num text-slate-800">
                    {detailCert.phone || '-'} / {maskIdCardSafe(detailCert.idCard)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">发证日期：</span>
                  <span className="font-mono-num text-slate-800">{detailCert.issueDate}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-white border border-slate-200 font-mono-num text-slate-600">
                <div>
                  <span className="text-slate-500">生成时间：</span>
                  <strong className="text-slate-900">{detailCert.createdAt}</strong>
                </div>
                <div>
                  <span className="text-slate-500">发送时间：</span>
                  <strong className="text-slate-900">{detailCert.sentAt || '未发送'}</strong>
                </div>
              </div>

              {detailCert.status === 'voided' && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-1 text-red-900">
                  <div className="font-extrabold">作废记录（不可恢复）</div>
                  <div className="font-mono-num">
                    作废时间：{detailCert.voidedAt} · 操作人：{detailCert.voidedBy}
                  </div>
                  <div>作废原因：{detailCert.voidReason}</div>
                  {detailCert.reissueNewCertNo && (
                    <div className="font-mono-num">
                      关联补办新证书编号：<strong>{detailCert.reissueNewCertNo}</strong>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. 发送 / 批量发送二次确认弹窗 */}
      {sendModalCerts && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              {sendModalCerts.length > 1
                ? `确认批量发送证书（共 ${sendModalCerts.length} 张）？`
                : `确认发送电子证书（${sendModalCerts[0].certNo}）？`}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              确认后将向获奖对象推送领取通知，【待发放】状态将流转为【已发送】并记录发送时间；对【已发送】证书执行操作将触发重发通知。
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSendModalCerts(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmSend}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                确认发送
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. 作废 / 批量作废二次确认弹窗 */}
      {voidModalCerts && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-extrabold">
                {voidModalCerts.length > 1
                  ? `批量作废证书（共 ${voidModalCerts.length} 张）`
                  : `作废证书（${voidModalCerts[0].certNo}）`}
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              作废操作不可恢复！作废后该证书立即失效，不可发送或作为有效证书下载，前台【获奖证书查询】将明确提示“该证书已作废/已失效”。
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                作废原因 <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {['遗失补办', '信息更正重发', '赛事资格取消', '模板错发收回'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setVoidReason(preset)}
                    className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="请填写作废原因（必填）..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-red-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                关联补办新证书编号（选填，便于台账核对）
              </label>
              <input
                type="text"
                value={voidReissueNewNo}
                onChange={(e) => setVoidReissueNewNo(e.target.value)}
                placeholder="如：XXCUP-2026-DEF-00999"
                className="w-full px-3 py-2 text-xs font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-red-700 cursor-pointer">
              <input
                type="checkbox"
                checked={voidDoubleConfirmed}
                onChange={(e) => setVoidDoubleConfirmed(e.target.checked)}
              />
              <span>我已知晓作废后不可恢复，确认执行作废操作</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVoidModalCerts(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmVoid}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                确认作废
              </button>
            </div>
          </div>
        </div>
      )}

      <UniversalCertificatePreviewModal
        data={previewCertData}
        onClose={() => setPreviewCertData(null)}
      />
    </div>
  );
};
