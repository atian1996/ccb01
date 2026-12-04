import React, { useState, useMemo } from 'react';
import {
  Search,
  RotateCcw,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Award,
  FileText,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  X,
  History,
  ShieldCheck,
  Tag,
  RefreshCw,
} from 'lucide-react';
import {
  formatExpertAffiliation,
  type ExpertCertApplicationRecord,
  type AdminExpertCertTabStatus,
  type ExpertActiveReviewTask,
} from '../data/expertAndReviewData';
import type { WorksTeamRecord } from '../data/worksCompetitionData';

interface AdminExpertCertificationManagementProps {
  records: ExpertCertApplicationRecord[];
  onChangeRecords: React.Dispatch<React.SetStateAction<ExpertCertApplicationRecord[]>>;
  worksTeams?: WorksTeamRecord[];
  reviewerName: string;
  onApproveSyncExpert?: (record: ExpertCertApplicationRecord, isChangeApproval: boolean) => void;
  onRejectSyncExpert?: (
    record: ExpertCertApplicationRecord,
    reason: string,
    isChangeReject: boolean
  ) => void;
  onToast?: (msg: string) => void;
}

const STATUS_TABS: { key: AdminExpertCertTabStatus; label: string }[] = [
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已通过（专家库）' },
  { key: 'rejected', label: '已驳回' },
  { key: 'change_pending', label: '资料变更审核' },
];

export const AdminExpertCertificationManagement: React.FC<
  AdminExpertCertificationManagementProps
> = ({
  records,
  onChangeRecords,
  worksTeams = [],
  reviewerName,
  onApproveSyncExpert,
  onRejectSyncExpert,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<AdminExpertCertTabStatus>('pending');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterOrg, setFilterOrg] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');

  // 查看详情 / 审核弹窗状态
  const [inspectingRecord, setInspectingRecord] = useState<ExpertCertApplicationRecord | null>(
    null
  );
  const [modalMode, setModalMode] = useState<'detail' | 'review'>('detail');
  const [activeAttachmentIdx, setActiveAttachmentIdx] = useState(0);
  const [snapshotExpanded, setSnapshotExpanded] = useState(false);
  const [reviewOpinion, setReviewOpinion] = useState('');
  const [opinionError, setOpinionError] = useState<string | null>(null);

  const [localToast, setLocalToast] = useState<string | null>(null);
  const notify = (msg: string) => {
    setLocalToast(msg);
    setTimeout(() => setLocalToast((prev) => (prev === msg ? null : prev)), 3800);
    if (onToast) onToast(msg);
  };

  // 自动统计各 Tab 数量
  const tabCounts = useMemo(() => {
    return {
      pending: records.filter((r) => r.status === 'pending').length,
      approved: records.filter((r) => r.status === 'approved').length,
      rejected: records.filter((r) => r.status === 'rejected').length,
      change_pending: records.filter((r) => r.status === 'change_pending').length,
    };
  }, [records]);

  // 自动关联查询该专家当前未完成的评审任务（联合 record.activeTasks + 作品赛待评任务）
  const resolveActiveTasksForExpert = (
    rec: ExpertCertApplicationRecord
  ): ExpertActiveReviewTask[] => {
    const taskMap = new Map<string, ExpertActiveReviewTask>();
    (rec.activeTasks || []).forEach((t) => {
      taskMap.set(`${t.competitionId}-${t.reviewRound}`, { ...t });
    });

    // 从实时 worksTeams 中统计该专家尚未提交评分的任务
    const cleanExpertName = rec.realName.trim();
    const pendingSchoolByComp = new Map<string, { compName: string; count: number }>();
    const pendingPrelimByComp = new Map<string, { compName: string; count: number }>();

    worksTeams.forEach((team) => {
      if (team.status === 'school_reviewing') {
        const hit = team.schoolAssignedExperts.some(
          (e) => e.status === 'pending' && e.expertName.includes(cleanExpertName)
        );
        if (hit) {
          const prev = pendingSchoolByComp.get(team.competitionId) || {
            compName: team.competitionTitle,
            count: 0,
          };
          pendingSchoolByComp.set(team.competitionId, {
            compName: prev.compName,
            count: prev.count + 1,
          });
        }
      }
      if (team.status === 'prelim_reviewing') {
        const hit = team.prelimAssignedExperts.some(
          (e) => e.status === 'pending' && e.expertName.includes(cleanExpertName)
        );
        if (hit) {
          const prev = pendingPrelimByComp.get(team.competitionId) || {
            compName: team.competitionTitle,
            count: 0,
          };
          pendingPrelimByComp.set(team.competitionId, {
            compName: prev.compName,
            count: prev.count + 1,
          });
        }
      }
    });

    pendingSchoolByComp.forEach((val, compId) => {
      const key = `${compId}-校内评审`;
      if (!taskMap.has(key)) {
        taskMap.set(key, {
          id: `live-${key}`,
          competitionId: compId,
          competitionName: val.compName,
          reviewRound: '校内评审',
          remainingCount: val.count,
          deadline: '2026-12-10 23:59:59',
        });
      }
    });
    pendingPrelimByComp.forEach((val, compId) => {
      const key = `${compId}-初赛评审`;
      if (!taskMap.has(key)) {
        taskMap.set(key, {
          id: `live-${key}`,
          competitionId: compId,
          competitionName: val.compName,
          reviewRound: '初赛评审',
          remainingCount: val.count,
          deadline: '2026-12-25 23:59:59',
        });
      }
    });

    return Array.from(taskMap.values());
  };

  // 组合筛选
  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (item.status !== activeTab) return false;

      if (searchKeyword.trim()) {
        const kw = searchKeyword.trim().toLowerCase();
        const matchName = item.realName.toLowerCase().includes(kw);
        const matchPhone = item.phone.toLowerCase().includes(kw);
        const matchUser = item.username.toLowerCase().includes(kw);
        if (!matchName && !matchPhone && !matchUser) return false;
      }

      if (filterOrg.trim()) {
        const orgKw = filterOrg.trim().toLowerCase();
        const aff = formatExpertAffiliation(item.schoolOption, item.organization).toLowerCase();
        const pendingAff = item.pendingChangeData
          ? formatExpertAffiliation(
              item.pendingChangeData.schoolOption,
              item.pendingChangeData.organization
            ).toLowerCase()
          : '';
        if (!aff.includes(orgKw) && !pendingAff.includes(orgKw)) return false;
      }

      const submitDate = item.submittedAt.slice(0, 10);
      if (dateStart && submitDate < dateStart) return false;
      if (dateEnd && submitDate > dateEnd) return false;

      return true;
    });
  }, [records, activeTab, searchKeyword, filterOrg, dateStart, dateEnd]);

  const handleResetFilters = () => {
    setSearchKeyword('');
    setFilterOrg('');
    setDateStart('');
    setDateEnd('');
  };

  const handleOpenModal = (rec: ExpertCertApplicationRecord, mode: 'detail' | 'review') => {
    setInspectingRecord(rec);
    setModalMode(mode);
    setActiveAttachmentIdx(0);
    setSnapshotExpanded(false);
    setReviewOpinion(rec.reviewComment || '');
    setOpinionError(null);
  };

  // 审核通过并生效
  const handleApprove = () => {
    if (!inspectingRecord) return;
    const nowTime = '2026-10-28 16:00:00';
    const isChangeApproval = inspectingRecord.status === 'change_pending';

    let updatedRecord: ExpertCertApplicationRecord;
    if (isChangeApproval && inspectingRecord.pendingChangeData) {
      const nextData = inspectingRecord.pendingChangeData;
      const oldSnapshotEntry = {
        id: `snap-auto-${Date.now()}`,
        competitionName: '变更前专家库留档快照（资料复核生效）',
        reviewRound: '初赛评审' as const,
        snapshotOrg: formatExpertAffiliation(
          inspectingRecord.schoolOption,
          inspectingRecord.organization
        ),
        snapshotSpecialty: inspectingRecord.specialty,
        usedAt: '2026-10-28',
      };
      updatedRecord = {
        ...inspectingRecord,
        status: 'approved',
        schoolOption: nextData.schoolOption,
        organization: nextData.organization,
        position: nextData.position,
        specialty: nextData.specialty,
        bio: nextData.bio,
        attachments:
          nextData.attachments && nextData.attachments.length > 0
            ? nextData.attachments
            : inspectingRecord.attachments,
        pendingChangeData: undefined,
        reviewedAt: nowTime,
        reviewer: reviewerName,
        reviewComment: reviewOpinion.trim() || '资料变更复核通过并正式生效',
        historicalSnapshots: [oldSnapshotEntry, ...(inspectingRecord.historicalSnapshots || [])],
      };
    } else {
      updatedRecord = {
        ...inspectingRecord,
        status: 'approved',
        reviewedAt: nowTime,
        reviewer: reviewerName,
        reviewComment: reviewOpinion.trim() || '资质核验通过，纳入评审专家库',
      };
    }

    onChangeRecords((prev) =>
      prev.map((item) => (item.id === inspectingRecord.id ? updatedRecord : item))
    );
    if (onApproveSyncExpert) {
      onApproveSyncExpert(updatedRecord, isChangeApproval);
    }
    setInspectingRecord(null);
    notify(
      isChangeApproval
        ? `已审核通过【${updatedRecord.realName}】的专家资料变更并生效，旧单位快照已留档溯源！`
        : `已审核通过【${updatedRecord.realName}】的专家认证申请，正式纳入评审专家库！`
    );
  };

  // 驳回
  const handleReject = () => {
    if (!inspectingRecord) return;
    if (!reviewOpinion.trim()) {
      setOpinionError('驳回时必须填写具体的审核意见 / 驳回原因，该原因将同步反馈给申请人。');
      return;
    }

    const nowTime = '2026-10-28 16:05:00';
    const reason = reviewOpinion.trim();
    const isChangeReject = inspectingRecord.status === 'change_pending';

    const updatedRecord: ExpertCertApplicationRecord = isChangeReject
      ? {
          // 资料变更驳回：保留已通过的原专家资料状态回专家库，或标记驳回意见供查看；这里保留为已驳回便于在已驳回 Tab 复查，同时可由前台恢复
          ...inspectingRecord,
          status: 'rejected',
          reviewedAt: nowTime,
          reviewer: reviewerName,
          reviewComment: `【资料变更驳回】${reason}`,
        }
      : {
          ...inspectingRecord,
          status: 'rejected',
          reviewedAt: nowTime,
          reviewer: reviewerName,
          reviewComment: reason,
        };

    onChangeRecords((prev) =>
      prev.map((item) => (item.id === inspectingRecord.id ? updatedRecord : item))
    );
    if (onRejectSyncExpert) {
      onRejectSyncExpert(updatedRecord, reason, isChangeReject);
    }
    setInspectingRecord(null);
    notify(`已驳回【${updatedRecord.realName}】的${isChangeReject ? '资料变更' : '专家认证'}申请。`);
  };

  const renderStatusBadge = (status: AdminExpertCertTabStatus) => {
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3" />
          待审核
        </span>
      );
    }
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          已通过
        </span>
      );
    }
    if (status === 'change_pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200">
          <RefreshCw className="w-3 h-3" />
          资料变更审核
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-red-50 text-red-700 border border-red-200">
        <XCircle className="w-3 h-3" />
        已驳回
      </span>
    );
  };

  const inspectingActiveTasks = useMemo(
    () => (inspectingRecord ? resolveActiveTasksForExpert(inspectingRecord) : []),
    [inspectingRecord, worksTeams]
  );

  // 详情弹窗展示的附件列表（若是变更审核且提交了新附件，可切换查看）
  const inspectingAttachments = useMemo(() => {
    if (!inspectingRecord) return [];
    if (
      inspectingRecord.status === 'change_pending' &&
      inspectingRecord.pendingChangeData?.attachments &&
      inspectingRecord.pendingChangeData.attachments.length > 0
    ) {
      return inspectingRecord.pendingChangeData.attachments;
    }
    return inspectingRecord.attachments || [];
  }, [inspectingRecord]);

  return (
    <div className="space-y-5">
      {/* 顶部标题卡片 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-100 text-[#0284C7] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">专家认证管理</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              审核全国评审专家入库申请及已入库专家的资料变更复核，自动执行未完成评审任务与回避规则预警校验
            </p>
          </div>
        </div>

        {/* 概览计数 */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold">
            待审核：<span className="font-mono">{tabCounts.pending}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-800 font-bold">
            资料变更待审：<span className="font-mono">{tabCounts.change_pending}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
            专家库总数：<span className="font-mono">{tabCounts.approved}</span>
          </div>
        </div>
      </div>

      {localToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{localToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setLocalToast(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 顶部 Tabs + 筛选栏 + 数据列表主卡片 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {/* 1. 顶部 4 大状态 Tabs */}
        <div className="px-5 pt-4 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            const count = tabCounts[tab.key];
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer -mb-px ${
                  isActive
                    ? 'border-[#0284C7] text-[#0284C7] bg-sky-50/40 rounded-t-lg'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-lg'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono ${
                    isActive
                      ? 'bg-[#0284C7] text-white'
                      : tab.key === 'pending' || tab.key === 'change_pending'
                      ? count > 0
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-500'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2. 筛选区：姓名/手机号搜索、所在学校/单位、提交时间 */}
        <div className="p-5 bg-slate-50/70 border-b border-slate-200/80">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                姓名 / 手机号
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="输入专家姓名或手机号"
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                所在学校 / 单位
              </label>
              <input
                type="text"
                value={filterOrg}
                onChange={(e) => setFilterOrg(e.target.value)}
                placeholder="输入高校、企业或科研院所名称"
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">提交时间</label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dateStart}
                  onChange={(e) => setDateStart(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none"
                />
                <span className="text-xs text-slate-400">至</span>
                <input
                  type="date"
                  value={dateEnd}
                  onChange={(e) => setDateEnd(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重置</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. 数据表格 */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[980px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">姓名</th>
                <th className="py-3.5 px-4">手机号</th>
                <th className="py-3.5 px-4">所在学校 / 单位</th>
                <th className="py-3.5 px-4">专业领域</th>
                <th className="py-3.5 px-4">提交时间</th>
                <th className="py-3.5 px-4">审核时间</th>
                <th className="py-3.5 px-4">审核人</th>
                <th className="py-3.5 px-4">状态</th>
                <th className="py-3.5 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center text-slate-400">
                    当前状态与筛选条件下暂无专家认证记录
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => {
                  const activeTasks = resolveActiveTasksForExpert(rec);
                  const canReview = rec.status === 'pending' || rec.status === 'change_pending';
                  return (
                    <tr key={rec.id} className="hover:bg-sky-50/35 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{rec.realName}</span>
                          {rec.status === 'change_pending' && activeTasks.length > 0 && (
                            <span
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold"
                              title="该专家当前存在未完成的评审任务，审核变更时请注意回避校验"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              有待评任务
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{rec.position}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">{rec.phone}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 max-w-[240px] truncate">
                          {formatExpertAffiliation(rec.schoolOption, rec.organization)}
                        </div>
                        {rec.status === 'change_pending' && rec.pendingChangeData && (
                          <div className="text-[11px] text-orange-700 font-semibold mt-0.5 truncate max-w-[240px]">
                            拟变更 →{' '}
                            {formatExpertAffiliation(
                              rec.pendingChangeData.schoolOption,
                              rec.pendingChangeData.organization
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-block px-2 py-0.5 rounded bg-sky-50 text-[#0369A1] border border-sky-200/80 font-semibold">
                          {rec.specialty}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {rec.submittedAt}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {rec.reviewedAt || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {rec.reviewer || '—'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderStatusBadge(rec.status)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenModal(rec, 'detail')}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>查看详情</span>
                          </button>
                          {canReview && (
                            <button
                              type="button"
                              onClick={() => handleOpenModal(rec, 'review')}
                              className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer shadow-2xs"
                            >
                              审核
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =====================================================================
          核心弹窗：查看详情与审核页（三大信息区块 + 历史快照折叠面板 + 底部审核操作区）
         ===================================================================== */}
      {inspectingRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl my-6 overflow-hidden flex flex-col max-h-[90vh]">
            {/* 弹窗顶部标题栏 */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-100 text-[#0284C7] flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {modalMode === 'review' ? '专家认证审核' : '专家认证档案详情'} —{' '}
                      {inspectingRecord.realName}
                    </h3>
                    {renderStatusBadge(inspectingRecord.status)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    账号：{inspectingRecord.username} · 提交时间：{inspectingRecord.submittedAt}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingRecord(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 弹窗内容滚动区 */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* -------------------------------------------------------------
                  区块三（优先置顶醒目展示或固定区块）：关联轮次提示（正偏离）
                  若存在未完成的评审任务，红字高亮警告！
                 ------------------------------------------------------------- */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <span className="w-1.5 h-4 rounded-full bg-[#0284C7]" />
                  <span>关联评审轮次与回避校验监测</span>
                </div>

                {inspectingActiveTasks.length > 0 ? (
                  <div className="p-4 rounded-xl bg-red-50 border-2 border-red-300 space-y-2">
                    {inspectingActiveTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-start gap-2 text-xs sm:text-sm font-bold text-red-700 leading-relaxed"
                      >
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>
                          ⚠️ 注意：该专家在【{task.competitionName}】（{task.reviewRound}
                          ）中尚有未完成的评审任务（剩余 {task.remainingCount} 份，截止{' '}
                          {task.deadline}）。变更其单位将影响后续回避校验，请确认是否放行。
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      系统自动校验通过：该专家当前无未完成的在办评审任务，放行审核不影响正在进行的回避校验。
                    </span>
                  </div>
                )}
              </div>

              {/* -------------------------------------------------------------
                  区块二：变更差异对比（仅针对“资料变更审核”显示）
                 ------------------------------------------------------------- */}
              {inspectingRecord.status === 'change_pending' &&
                inspectingRecord.pendingChangeData && (
                  <div className="space-y-3">
                    <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <span className="w-1.5 h-4 rounded-full bg-orange-500" />
                      <span>资料变更差异对比（旧资料 → 新申请资料）</span>
                    </div>

                    <div className="rounded-xl border border-orange-200 bg-orange-50/35 overflow-hidden">
                      <div className="grid grid-cols-12 bg-orange-100/70 px-4 py-2 text-[11px] font-bold text-orange-900 border-b border-orange-200">
                        <div className="col-span-2">变更字段</div>
                        <div className="col-span-5">变更前（当前生效）</div>
                        <div className="col-span-5">变更后（本次申请）</div>
                      </div>
                      <div className="divide-y divide-orange-200/60 text-xs">
                        {[
                          {
                            label: '所属院校',
                            oldVal: inspectingRecord.schoolOption,
                            newVal: inspectingRecord.pendingChangeData.schoolOption,
                          },
                          {
                            label: '所在单位',
                            oldVal: inspectingRecord.organization,
                            newVal: inspectingRecord.pendingChangeData.organization,
                          },
                          {
                            label: '职位 / 职称',
                            oldVal: inspectingRecord.position,
                            newVal: inspectingRecord.pendingChangeData.position,
                          },
                          {
                            label: '专业领域',
                            oldVal: inspectingRecord.specialty,
                            newVal: inspectingRecord.pendingChangeData.specialty,
                          },
                          {
                            label: '专家简介',
                            oldVal: inspectingRecord.bio,
                            newVal: inspectingRecord.pendingChangeData.bio,
                          },
                        ].map((row) => {
                          const isChanged = row.oldVal.trim() !== row.newVal.trim();
                          return (
                            <div
                              key={row.label}
                              className={`grid grid-cols-12 px-4 py-3 gap-3 items-start ${
                                isChanged ? 'bg-amber-50/70' : 'bg-white/70'
                              }`}
                            >
                              <div className="col-span-2 font-bold text-slate-700 flex items-center gap-1.5">
                                <span>{row.label}</span>
                                {isChanged && (
                                  <span className="px-1.5 py-0.5 rounded bg-orange-500 text-white text-[10px]">
                                    变更
                                  </span>
                                )}
                              </div>
                              <div
                                className={`col-span-5 leading-relaxed ${
                                  isChanged
                                    ? 'text-slate-500 line-through decoration-red-400'
                                    : 'text-slate-600'
                                }`}
                              >
                                {row.oldVal || '—'}
                              </div>
                              <div className="col-span-5 flex items-start gap-1.5 leading-relaxed">
                                {isChanged && (
                                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                )}
                                <span
                                  className={
                                    isChanged
                                      ? 'font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200'
                                      : 'text-slate-600'
                                  }
                                >
                                  {row.newVal || '—'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

              {/* -------------------------------------------------------------
                  区块一：基础认证信息（键值对 + 赛事关键词 + 证明材料在线预览）
                 ------------------------------------------------------------- */}
              <div className="space-y-3">
                <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <span className="w-1.5 h-4 rounded-full bg-[#0284C7]" />
                  <span>基础认证信息</span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">专家姓名：</span>
                    <span className="font-bold text-slate-900">{inspectingRecord.realName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">联系手机：</span>
                    <span className="font-mono font-bold text-slate-900">
                      {inspectingRecord.phone}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">联系邮箱：</span>
                    <span className="font-mono font-bold text-slate-900">
                      {inspectingRecord.email}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">所属院校：</span>
                    <span className="font-bold text-slate-900">
                      {inspectingRecord.schoolOption === '其他'
                        ? '其他（企业/科研院所）'
                        : inspectingRecord.schoolOption}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">所在单位：</span>
                    <span className="font-bold text-slate-900">
                      {inspectingRecord.organization || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">职位 / 职称：</span>
                    <span className="font-bold text-slate-900">{inspectingRecord.position}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">专业领域：</span>
                    <span className="font-bold text-[#0284C7]">{inspectingRecord.specialty}</span>
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <div className="text-slate-500">专家简介：</div>
                    <div className="p-3 rounded-lg bg-white border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-line">
                      {inspectingRecord.bio}
                    </div>
                  </div>

                  {/* 已配置的赛事关键词 */}
                  <div className="sm:col-span-2 space-y-1.5">
                    <div className="text-slate-500 flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-slate-400" />
                      <span>已配置赛事关键词：</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {inspectingRecord.keywordRows
                        .filter((r) => r.primary && r.secondary)
                        .map((r, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-md bg-white border border-sky-200 text-[#0369A1] font-semibold"
                          >
                            {r.primary} / {r.secondary}
                          </span>
                        ))}
                      {(inspectingRecord.customKeywords || []).map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-[#0284C7] font-bold"
                        >
                          # {tag}
                        </span>
                      ))}
                      {inspectingRecord.keywordRows.filter((r) => r.primary && r.secondary)
                        .length === 0 &&
                        (!inspectingRecord.customKeywords ||
                          inspectingRecord.customKeywords.length === 0) && (
                          <span className="text-slate-400">尚未配置赛事关键词</span>
                        )}
                    </div>
                  </div>
                </div>

                {/* 证明材料附件预览区 */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      证明材料附件（共 {inspectingAttachments.length} 份）
                      {inspectingRecord.status === 'change_pending' && (
                        <span className="ml-2 text-orange-600 font-semibold">
                          （展示本次变更提交的最新证明材料）
                        </span>
                      )}
                    </span>
                  </div>

                  {inspectingAttachments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-5 space-y-2">
                        {inspectingAttachments.map((att, idx) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() => setActiveAttachmentIdx(idx)}
                            className={`w-full p-2.5 rounded-lg border text-left text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                              activeAttachmentIdx === idx
                                ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <FileText className="w-4 h-4 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="font-bold truncate">{att.name}</div>
                              <div className="text-[11px] opacity-75">
                                {att.fileType === 'pdf' ? 'PDF文档' : '图片'} · {att.size}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="md:col-span-7 bg-slate-100 rounded-xl border border-slate-200 p-3 flex flex-col items-center justify-center min-h-[220px]">
                        <img
                          src={
                            inspectingAttachments[activeAttachmentIdx]?.url ||
                            inspectingAttachments[0]?.url
                          }
                          alt="证明材料预览"
                          className="max-h-[240px] rounded-lg object-contain bg-white shadow-xs"
                        />
                        <div className="text-[11px] text-slate-500 mt-2">
                          当前预览：{inspectingAttachments[activeAttachmentIdx]?.name}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400">暂无附件</div>
                  )}
                </div>

                {/* 若已审核/已驳回，展示审核结论 */}
                {(inspectingRecord.status === 'approved' ||
                  inspectingRecord.status === 'rejected') && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                      inspectingRecord.status === 'rejected'
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    <div className="font-bold">
                      审核记录：{inspectingRecord.reviewer || '—'} ·{' '}
                      {inspectingRecord.reviewedAt || '—'}
                    </div>
                    {inspectingRecord.reviewComment && (
                      <div>审核意见：{inspectingRecord.reviewComment}</div>
                    )}
                  </div>
                )}
              </div>

              {/* -------------------------------------------------------------
                  历史快照溯源（正偏离）：底部折叠面板“历史评审使用快照”
                 ------------------------------------------------------------- */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSnapshotExpanded((v) => !v)}
                  className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-xs font-bold text-slate-800 cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <History className="w-4 h-4 text-[#0284C7]" />
                    <span>历史评审使用快照（共 {inspectingRecord.historicalSnapshots.length} 条）</span>
                  </span>
                  {snapshotExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  )}
                </button>

                {snapshotExpanded && (
                  <div className="p-4 bg-white border-t border-slate-200 overflow-x-auto">
                    {inspectingRecord.historicalSnapshots.length > 0 ? (
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                            <th className="py-2.5 px-3">赛事名称</th>
                            <th className="py-2.5 px-3">评审轮次</th>
                            <th className="py-2.5 px-3">使用的学校 / 单位（快照）</th>
                            <th className="py-2.5 px-3">使用的专业领域（快照）</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inspectingRecord.historicalSnapshots.map((snap) => (
                            <tr key={snap.id}>
                              <td className="py-2.5 px-3 font-semibold text-slate-800">
                                {snap.competitionName}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0284C7] font-bold">
                                  {snap.reviewRound}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-700">{snap.snapshotOrg}</td>
                              <td className="py-2.5 px-3 text-slate-700">
                                {snap.snapshotSpecialty}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="py-6 text-center text-xs text-slate-400">
                        该专家暂无历史评审使用快照记录
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 弹窗底部审核操作区 */}
            {(inspectingRecord.status === 'pending' ||
              inspectingRecord.status === 'change_pending') ? (
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 space-y-3 shrink-0">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    审核意见
                    <span className="font-normal text-slate-400 ml-1.5">
                      （驳回时必填；通过时选填）
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    value={reviewOpinion}
                    onChange={(e) => {
                      setReviewOpinion(e.target.value);
                      setOpinionError(null);
                    }}
                    placeholder="请填写审核意见或驳回原因（例如：证明材料模糊请重新上传 / 已确认回避无冲突准予变更）"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none resize-none"
                  />
                  {opinionError && (
                    <p className="text-xs text-red-600 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{opinionError}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setInspectingRecord(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleReject}
                    className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer shadow-2xs"
                  >
                    驳回
                  </button>
                  <button
                    type="button"
                    onClick={handleApprove}
                    className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-2xs"
                  >
                    审核通过并生效
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setInspectingRecord(null)}
                  className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  关闭
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
