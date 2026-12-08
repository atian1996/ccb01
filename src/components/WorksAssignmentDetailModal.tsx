import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  FileCheck2,
  History,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { AuditLogEntry } from './AuthAndUserCenter';
import type { ExpertCertApplicationRecord } from '../data/expertAndReviewData';
import {
  computeExpertReviewSummary,
  getLatestWorksVersion,
  type WorksExpertScoreRecord,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
} from '../data/worksCompetitionData';
import {
  buildUnifiedExpertPool,
  calcWorksExpertMatchDetail,
  type UnifiedPoolExpert,
} from './WorksExpertAssignDrawer';

interface WorksAssignmentDetailModalProps {
  isOpen: boolean;
  stage: 'school' | 'prelim';
  team: WorksTeamRecord | null;
  allEventTeams: WorksTeamRecord[];
  activeConfig: WorksRegistrationConfig;
  expertCertRecords: ExpertCertApplicationRecord[];
  isFinalistListPublished: boolean;
  adminName: string;
  adminInstitutionName: string;
  onClose: () => void;
  onUpdateTeamExperts: (
    teamId: string,
    stage: 'school' | 'prelim',
    nextRecords: WorksExpertScoreRecord[],
    toastMessage: string
  ) => void;
  onSimulateScore?: (teamId: string, stage: 'school' | 'prelim') => void;
  onAddAuditLog?: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onSendSystemNotification?: (title: string, desc: string) => void;
}

type SubActionState =
  | null
  | { type: 'replace'; targetRecord: WorksExpertScoreRecord; fromVoid?: boolean; presetReason?: string }
  | { type: 'void'; targetRecord: WorksExpertScoreRecord }
  | { type: 'add' }
  | { type: 'remove'; targetRecord: WorksExpertScoreRecord };

export const WorksAssignmentDetailModal: React.FC<WorksAssignmentDetailModalProps> = ({
  isOpen,
  stage,
  team,
  allEventTeams,
  activeConfig,
  expertCertRecords,
  isFinalistListPublished,
  adminName,
  onClose,
  onUpdateTeamExperts,
  onSimulateScore,
  onAddAuditLog,
  onSendSystemNotification,
}) => {
  const [expandedCommentExpertId, setExpandedCommentExpertId] = useState<string | null>(null);
  const [subAction, setSubAction] = useState<SubActionState>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [selectedNewExpertId, setSelectedNewExpertId] = useState<string>('');
  const [actionReason, setActionReason] = useState('');
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  const allPoolExperts = useMemo(
    () => buildUnifiedExpertPool(expertCertRecords, allEventTeams, stage),
    [expertCertRecords, allEventTeams, stage]
  );

  if (!isOpen || !team) return null;

  const latestVersion = getLatestWorksVersion(team);
  const records =
    stage === 'school' ? team.schoolAssignedExperts : team.prelimAssignedExperts;
  const summary = computeExpertReviewSummary(records);
  const threshold = activeConfig.scoreDiffThreshold || 3;
  const isScoreDiffWarn = summary.scoredCount >= 2 && summary.scoreDiff > threshold;
  const assignedIdSet = new Set(records.map((r) => r.expertId));
  const isFrozen = isFinalistListPublished;

  // 构建可选候选专家列表（自动过滤已分配给该作品的专家；校赛严格限定本校专家）
  const candidateExperts = allPoolExperts
    .filter((exp) => {
      if (assignedIdSet.has(exp.id)) return false;
      if (stage === 'school' && exp.university !== team.university) {
        return false;
      }
      if (!pickerSearch.trim()) return true;
      const q = pickerSearch.trim().toLowerCase();
      return (
        exp.name.toLowerCase().includes(q) ||
        exp.university.toLowerCase().includes(q) ||
        exp.organization.toLowerCase().includes(q) ||
        exp.keywords.some((k) => k.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      // 校赛优先本校专家；初赛把同校冲突排在最后并禁用
      if (stage === 'school') {
        const aSame = a.university === team.university ? 1 : 0;
        const bSame = b.university === team.university ? 1 : 0;
        if (bSame !== aSame) return bSame - aSame;
      } else {
        const aConflict = a.university === team.university ? 1 : 0;
        const bConflict = b.university === team.university ? 1 : 0;
        if (aConflict !== bConflict) return aConflict - bConflict;
      }
      const matchA = calcWorksExpertMatchDetail(a, team, activeConfig).score;
      const matchB = calcWorksExpertMatchDetail(b, team, activeConfig).score;
      if (matchB !== matchA) return matchB - matchA;
      return a.existingTaskCount - b.existingTaskCount;
    });

  const openReplaceModal = (
    targetRecord: WorksExpertScoreRecord,
    fromVoid = false,
    presetReason = ''
  ) => {
    if (isFrozen) return;
    setPickerSearch('');
    setSelectedNewExpertId('');
    setActionReason(
      presetReason ||
        (fromVoid
          ? `作废原专家(${targetRecord.expertName})评分并更换新专家重评`
          : `更换原专家(${targetRecord.expertName})`)
    );
    setPickerError(null);
    setSubAction({ type: 'replace', targetRecord, fromVoid, presetReason });
  };

  const openAddModal = (isArbitration = false) => {
    if (isFrozen) return;
    setPickerSearch('');
    setSelectedNewExpertId('');
    setActionReason(
      isArbitration
        ? `当前专家评分分差过大（极差 ${summary.scoreDiff} 分 > 阈值 ${threshold} 分），增派仲裁专家复核`
        : '管理员手动增派评审专家'
    );
    setPickerError(null);
    setSubAction({ type: 'add' });
  };

  const openVoidModal = (targetRecord: WorksExpertScoreRecord) => {
    if (isFrozen) return;
    setActionReason('专家评分存在异常偏差，申请作废评分');
    setSubAction({ type: 'void', targetRecord });
  };

  const openRemoveModal = (targetRecord: WorksExpertScoreRecord) => {
    if (isFrozen) return;
    setActionReason('调整评审任务负荷，移除该待评专家');
    setSubAction({ type: 'remove', targetRecord });
  };

  const writeAudit = (actionLabel: string, detail: string) => {
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.28.104.22',
      location: '评审管理工作台',
      device: 'Web 管理端',
      action: actionLabel,
      result: '成功',
      detail,
    });
  };

  // 确认更换专家（支持普通更换 & 作废并更换）
  const handleConfirmReplace = () => {
    if (!subAction || subAction.type !== 'replace') return;
    const chosen: UnifiedPoolExpert | undefined = allPoolExperts.find(
      (e) => e.id === selectedNewExpertId
    );
    if (!chosen) {
      setPickerError('请先从推荐列表中选择一位新专家。');
      return;
    }
    if (stage === 'school' && chosen.university !== team.university) {
      setPickerError(
        `校赛范围拦截：专家【${chosen.name}（${chosen.university}）】不属于队伍所属高校「${team.university}」，校内评审仅可选本校专家！`
      );
      return;
    }
    if (stage === 'prelim' && chosen.university === team.university) {
      setPickerError(
        `冲突拦截：专家【${chosen.name}（${chosen.university}）】与参赛队伍同校，初赛强制回避，禁止选择！`
      );
      return;
    }
    const reason = actionReason.trim() || '管理员手动更换评审专家';
    const oldRec = subAction.targetRecord;
    const replacement: WorksExpertScoreRecord = {
      expertId: chosen.id,
      expertName: chosen.name,
      expertUniversity: chosen.university,
      expertTitle: chosen.title,
      status: 'pending',
      scoresByDimension: {},
    };
    const nextRecords = records.map((r) =>
      r.expertId === oldRec.expertId ? replacement : r
    );

    const stageLabel = stage === 'school' ? '校内评审' : '初赛评审';
    onUpdateTeamExperts(
      team.id,
      stage,
      nextRecords,
      subAction.fromVoid
        ? `已作废【${oldRec.expertName}】原评分并更换为新专家【${chosen.name}】，已向新专家发送评审通知。`
        : `已将原专家【${oldRec.expertName}】更换为【${chosen.name}】，旧专家任务已移除并已通知新专家！`
    );

    onSendSystemNotification?.(
      '您有新的作品评审任务，请及时处理',
      `管理员【${adminName}】已将作品《${team.workTitle}》（${team.teamName}）的${stageLabel}任务指派给专家【${chosen.name}】，请及时登录后台【作品评审】处理。`
    );

    writeAudit(
      subAction.fromVoid ? '作品评审-作废评分并更换专家' : '作品评审-更换专家',
      `赛事阶段：${stageLabel}｜作品：${team.teamName}《${team.workTitle}》｜原专家ID：${oldRec.expertId}(${oldRec.expertName})｜新专家ID：${chosen.id}(${chosen.name})｜操作原因：${reason}`
    );

    setSubAction(null);
  };

  // 确认仅作废评分（保留原专家重评）
  const handleConfirmVoidKeepExpert = () => {
    if (!subAction || subAction.type !== 'void') return;
    const oldRec = subAction.targetRecord;
    const reason = actionReason.trim() || '管理员作废评分并退回原专家重评';
    const nextRecords: WorksExpertScoreRecord[] = records.map((r) =>
      r.expertId === oldRec.expertId
        ? {
            expertId: r.expertId,
            expertName: r.expertName,
            expertUniversity: r.expertUniversity,
            expertTitle: r.expertTitle,
            status: 'pending',
            scoresByDimension: {},
          }
        : r
    );
    const stageLabel = stage === 'school' ? '校内评审' : '初赛评审';
    onUpdateTeamExperts(
      team.id,
      stage,
      nextRecords,
      `已作废【${oldRec.expertName}】的评分与评语，该专家状态已重置为「待评」，可重新进入【作品评审】打分。`
    );
    onSendSystemNotification?.(
      '作品评审评分已作废，请重新评审',
      `管理员【${adminName}】作废了您对作品《${team.workTitle}》（${team.teamName}）的${stageLabel}评分（原因：${reason}），请前往【作品评审】重新打分。`
    );
    writeAudit(
      '作品评审-作废评分（保留原专家重评）',
      `赛事阶段：${stageLabel}｜作品：${team.teamName}《${team.workTitle}》｜原专家ID：${oldRec.expertId}(${oldRec.expertName})｜新专家ID：${oldRec.expertId}(保留重评)｜原总分：${oldRec.totalScore ?? '-'}｜操作原因：${reason}`
    );
    setSubAction(null);
  };

  // 确认增派 / 添加专家
  const handleConfirmAddExtra = () => {
    if (!subAction || subAction.type !== 'add') return;
    const chosen = allPoolExperts.find((e) => e.id === selectedNewExpertId);
    if (!chosen) {
      setPickerError('请先选择一位要增派的专家。');
      return;
    }
    if (stage === 'school' && chosen.university !== team.university) {
      setPickerError(
        `校赛范围拦截：专家【${chosen.name}（${chosen.university}）】不属于队伍所属高校「${team.university}」，校内评审仅可增派本校专家！`
      );
      return;
    }
    if (stage === 'prelim' && chosen.university === team.university) {
      setPickerError(
        `冲突拦截：专家【${chosen.name}（${chosen.university}）】与参赛队伍同校，初赛强制回避，禁止增派！`
      );
      return;
    }
    const reason = actionReason.trim() || '管理员增派评审专家';
    const newRec: WorksExpertScoreRecord = {
      expertId: chosen.id,
      expertName: chosen.name,
      expertUniversity: chosen.university,
      expertTitle: chosen.title,
      status: 'pending',
      scoresByDimension: {},
    };
    const nextRecords = [...records, newRec];
    const stageLabel = stage === 'school' ? '校内评审' : '初赛评审';

    onUpdateTeamExperts(
      team.id,
      stage,
      nextRecords,
      `已成功增派专家【${chosen.name}】（当前共 ${nextRecords.length} 位专家），待其打分后系统将自动按规则重算最终总分！`
    );
    onSendSystemNotification?.(
      '您有新的作品评审任务（增派复核），请及时处理',
      `管理员【${adminName}】已将作品《${team.workTitle}》（${team.teamName}）增派给专家【${chosen.name}】进行${stageLabel}复核，请及时处理。`
    );
    writeAudit(
      '作品评审-增派专家',
      `赛事阶段：${stageLabel}｜作品：${team.teamName}《${team.workTitle}》｜原专家ID：无（新增增派）｜新专家ID：${chosen.id}(${chosen.name})｜操作原因：${reason}`
    );
    setSubAction(null);
  };

  // 确认移除待评专家
  const handleConfirmRemovePending = () => {
    if (!subAction || subAction.type !== 'remove') return;
    const oldRec = subAction.targetRecord;
    const reason = actionReason.trim() || '管理员移除待评专家';
    const nextRecords = records.filter((r) => r.expertId !== oldRec.expertId);
    const stageLabel = stage === 'school' ? '校内评审' : '初赛评审';

    onUpdateTeamExperts(
      team.id,
      stage,
      nextRecords,
      `已移除待评专家【${oldRec.expertName}】，该作品已从其待评任务清单中消失，进度已实时重算。`
    );
    writeAudit(
      '作品评审-移除待评专家',
      `赛事阶段：${stageLabel}｜作品：${team.teamName}《${team.workTitle}》｜原专家ID：${oldRec.expertId}(${oldRec.expertName})｜新专家ID：无（已移除）｜操作原因：${reason}`
    );
    setSubAction(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* 弹窗头部 */}
        <div
          className={`px-6 py-4 text-white flex items-center justify-between shrink-0 ${
            isFrozen
              ? 'bg-gradient-to-r from-slate-700 to-slate-800'
              : isScoreDiffWarn
              ? 'bg-gradient-to-r from-red-600 to-rose-600'
              : 'bg-gradient-to-r from-[#0369A1] to-[#0284C7]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/90 font-semibold">
              <span className="px-2 py-0.5 rounded bg-white/15 border border-white/25">
                {stage === 'school' ? '校赛评审分配详情' : '初赛评审分配详情'}
              </span>
              <span>{team.university}</span>
              {isFrozen && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-amber-100 font-bold">
                  <Lock className="w-3 h-3" />
                  <span>决赛名单已发布 · 已冻结锁定</span>
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-extrabold mt-1 truncate">
              作品评审分配详情 — {team.teamName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 主体滚动区 */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          {/* 名单冻结锁死提示条 */}
          {isFrozen && (
            <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 text-slate-700 flex items-start gap-3">
              <Lock className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-slate-900">
                  名单冻结机制已生效（该赛事决赛名单已正式发布）
                </div>
                <p className="mt-0.5 text-slate-600 leading-relaxed">
                  为确保晋级结果公正且不可篡改，当前作品的所有专家更换、评分作废、移除及增派专家功能均已彻底锁定禁用，仅支持只读查阅。
                </p>
              </div>
            </div>
          )}

          {/* ==================== 第一部分：顶部概况与预警区 ==================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 基本信息卡片 */}
            <div className="lg:col-span-7 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  作品与队伍基本信息
                </div>
                <button
                  type="button"
                  onClick={() => setShowVersionHistory(true)}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-[#0284C7] border border-sky-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>修改记录（{team.versions.length}）</span>
                </button>
              </div>
              <div className="text-sm font-extrabold text-slate-900">{team.workTitle}</div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 pt-1">
                <span>
                  队伍名称：<strong className="text-slate-900">{team.teamName}</strong>
                </span>
                <span>
                  所属高校：<strong className="text-[#0369A1]">{team.university}</strong>
                </span>
                <span>
                  命题方向：
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                    {team.propositionDirection || '自由作品赛'}
                  </span>
                </span>
              </div>
              <div className="pt-2 mt-1 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-600">
                <span>
                  当前版本：
                  <strong className="font-mono-num text-[#0369A1]">
                    {latestVersion?.version || 'V1.0'}
                  </strong>
                </span>
                <span>
                  提交时间戳：
                  <strong className="font-mono-num text-slate-800">
                    {latestVersion?.submittedAt || team.submittedAt || '—'}
                  </strong>
                </span>
                <span className="truncate">
                  提交编号：
                  <strong className="font-mono-num text-slate-800">
                    {latestVersion?.submissionCode || '—'}
                  </strong>
                </span>
                <span className="truncate">
                  电子回执：
                  <strong className="font-mono-num text-emerald-700">
                    {latestVersion?.receiptNo || '—'}
                  </strong>
                </span>
              </div>
            </div>

            {/* 评分概览卡片 */}
            <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-slate-500">当前总分</span>
                <div className="mt-1">
                  <div className="text-xl font-extrabold font-mono-num text-[#0369A1]">
                    {summary.currentScore !== null ? `${summary.currentScore}` : '-'}
                    {summary.currentScore !== null && (
                      <span className="text-xs font-bold ml-0.5">分</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                    {summary.usedTrimmedMean
                      ? '去最高/最低分均分'
                      : summary.scoredCount > 0
                      ? summary.isAllScored
                        ? '已全部评完'
                        : '已评专家均分'
                      : '等待打分'}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-slate-500">评审状态</span>
                <div className="mt-1">
                  <div
                    className={`text-lg font-extrabold font-mono-num ${
                      summary.isAllScored
                        ? 'text-emerald-700'
                        : summary.assignedCount > 0
                        ? 'text-amber-600'
                        : 'text-slate-400'
                    }`}
                  >
                    已评 {summary.scoredCount}/{summary.assignedCount}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {summary.assignedCount === 0
                      ? '尚未分配'
                      : summary.isAllScored
                      ? '评审已完成'
                      : `剩余 ${summary.assignedCount - summary.scoredCount} 人待评`}
                  </div>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-2xl border flex flex-col justify-between ${
                  isScoreDiffWarn
                    ? 'bg-red-50 border-red-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                <span className="text-[11px] font-bold text-slate-500">评分极差</span>
                <div className="mt-1">
                  <div
                    className={`text-lg font-extrabold font-mono-num ${
                      isScoreDiffWarn ? 'text-red-600' : 'text-slate-800'
                    }`}
                  >
                    {summary.scoredCount >= 2 ? `${summary.scoreDiff} 分` : '-'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    预警阈值 &gt; {threshold} 分
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 分差预警条（如触发分差预警则展示） */}
          {isScoreDiffWarn && (
            <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-red-800">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-red-700 text-xs sm:text-sm">
                    ⚠️ 当前专家评分分差过大（最高分 {summary.maxScore} 分，最低分{' '}
                    {summary.minScore} 分），建议增派专家进行仲裁或复核。
                  </div>
                  <div className="text-[11px] text-red-700/90 mt-0.5">
                    当前极差 {summary.scoreDiff} 分（超出预警阈值 {threshold} 分）。当增派专家达到 4 人及以上已评时，系统将自动去掉 1 个最高分和 1 个最低分重新计算最终得分。
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={isFrozen}
                onClick={() => openAddModal(true)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer disabled:cursor-not-allowed"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ 增派专家</span>
              </button>
            </div>
          )}

          {/* ==================== 第二部分：当前已分配专家列表 ==================== */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900">
                  当前已分配专家列表（{records.length} 人）
                </span>
                <span className="text-[11px] text-slate-500">
                  计分说明：{summary.calcRuleLabel}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {!isFrozen &&
                  onSimulateScore &&
                  records.some((r) => r.status === 'pending') && (
                    <button
                      type="button"
                      onClick={() => onSimulateScore(team.id, stage)}
                      className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>[演示] 模拟未评专家打分</span>
                    </button>
                  )}
                <button
                  type="button"
                  disabled={isFrozen}
                  onClick={() => openAddModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ 添加专家</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-3 px-4 whitespace-nowrap">专家信息</th>
                    <th className="py-3 px-4 whitespace-nowrap">评分状态</th>
                    <th className="py-3 px-4 min-w-[280px]">评分详情</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        当前作品尚未分配评审专家，请点击右上角【+ 添加专家】或返回列表点击【分配评审专家】。
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => {
                      const isScored = rec.status === 'scored';
                      const commentOpen = expandedCommentExpertId === rec.expertId;
                      return (
                        <React.Fragment key={rec.expertId}>
                          <tr className="hover:bg-sky-50/30 align-top">
                            {/* 专家信息 */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-extrabold text-slate-900">
                                {rec.expertName}
                              </div>
                              <div className="text-[11px] font-bold text-[#0369A1] mt-0.5">
                                {rec.expertUniversity}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {rec.expertTitle} · ID:{' '}
                                <span className="font-mono-num">{rec.expertId}</span>
                              </div>
                            </td>

                            {/* 评分状态 */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {isScored ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>已评</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-bold">
                                  <Clock className="w-3 h-3" />
                                  <span>待评</span>
                                </span>
                              )}
                            </td>

                            {/* 评分详情 */}
                            <td className="py-3.5 px-4">
                              {isScored ? (
                                <div className="space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-600">
                                    {activeConfig.scoringDimensions.map((dim) => (
                                      <span
                                        key={dim.id}
                                        className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200/80 font-mono-num"
                                      >
                                        {dim.name}:{' '}
                                        <strong className="text-slate-900">
                                          {rec.scoresByDimension[dim.id] ?? '-'}分
                                        </strong>
                                      </span>
                                    ))}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                                    <span className="font-mono-num font-extrabold text-sm text-[#0369A1]">
                                      总分：{rec.totalScore ?? '-'} 分
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedCommentExpertId((prev) =>
                                          prev === rec.expertId ? null : rec.expertId
                                        )
                                      }
                                      className="inline-flex items-center gap-1 text-[#0284C7] hover:text-[#0369A1] font-bold hover:underline cursor-pointer"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                      <span>
                                        {commentOpen ? '(收起评语)' : '(点击查看评语)'}
                                      </span>
                                    </button>
                                    {rec.scoredAt && (
                                      <span className="text-[11px] text-slate-400 font-mono-num">
                                        {rec.scoredAt}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-slate-400 font-medium">
                                  尚未提交评分
                                  {rec.draftSavedAt && (
                                    <span className="ml-2 px-1.5 py-0.5 rounded bg-sky-50 text-[#0284C7] border border-sky-200 text-[10px] font-bold">
                                      已暂存草稿 ({rec.draftSavedAt})
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* 操作列 */}
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isFrozen}
                                  onClick={() => openReplaceModal(rec, false)}
                                  className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>更换专家</span>
                                </button>

                                {isScored ? (
                                  <button
                                    type="button"
                                    disabled={isFrozen}
                                    onClick={() => openVoidModal(rec)}
                                    className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <Ban className="w-3 h-3" />
                                    <span>作废评分</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isFrozen}
                                    onClick={() => openRemoveModal(rec)}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-700 hover:text-red-600 disabled:bg-slate-100 disabled:text-slate-400 font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>移除</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>

                          {/* 展开的专家评语行 */}
                          {isScored && commentOpen && (
                            <tr className="bg-sky-50/40">
                              <td colSpan={4} className="px-5 py-3 border-t border-sky-100">
                                <div className="flex items-start gap-2 text-xs text-slate-700">
                                  <MessageSquare className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-extrabold text-slate-900">
                                      {rec.expertName} 评审评语：
                                    </span>
                                    <span className="leading-relaxed">
                                      {rec.comment || '该专家未填写文字评语。'}
                                    </span>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 px-1">
            <span>
              数据实时同步：更换、作废、移除或增派专家将实时同步至专家端【作品评审】任务清单，并自动重新计算当前作品总分与评审进度。
            </span>
            <span className="font-semibold text-slate-600">
              审计留痕：每次变更均记录操作人、时间、原/新专家 ID 及原因至【操作审计日志】
            </span>
          </div>
        </div>

        {/* 底部关闭栏 */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            关闭窗口
          </button>
        </div>
      </div>

      {/* ========================================================================
          子弹窗 A：更换专家 / 增派添加专家（带搜索 + 自动过滤已分配 + 同校回避 + 原因备注）
         ======================================================================== */}
      {subAction && (subAction.type === 'replace' || subAction.type === 'add') && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[86vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-[#0284C7] text-white flex items-center justify-between shrink-0">
              <div>
                <div className="text-[11px] text-sky-100">
                  {subAction.type === 'replace'
                    ? subAction.fromVoid
                      ? '作废评分并更换新专家'
                      : '更换评审专家（原专家任务将自动移除）'
                    : '增派 / 添加评审专家（新专家初始状态为待评）'}
                </div>
                <h4 className="text-sm font-extrabold mt-0.5">
                  {subAction.type === 'replace'
                    ? `替换原专家：${subAction.targetRecord.expertName}（${subAction.targetRecord.expertUniversity}）`
                    : `为作品【${team.teamName}】选择新专家`}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSubAction(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              {subAction.type === 'replace' && subAction.targetRecord.status === 'scored' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    注意：原专家【{subAction.targetRecord.expertName}】已有打分（
                    {subAction.targetRecord.totalScore} 分），更换新专家后原评分将被移除，新专家将重新从「待评」开始评分并实时重算总分。
                  </span>
                </div>
              )}

              {pickerError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-700 font-bold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{pickerError}</span>
                </div>
              )}

              {/* 搜索框 */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => {
                    setPickerSearch(e.target.value);
                    setPickerError(null);
                  }}
                  placeholder="搜索专家姓名、所属单位/高校或擅长方向关键词..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:border-[#0284C7] focus:outline-none"
                />
              </div>

              <div className="text-[11px] text-slate-500 flex items-center justify-between">
                <span>
                  系统已自动过滤当前作品已分配的 {assignedIdSet.size} 位专家
                  {stage === 'prelim' ? '，并自动标识同校回避冲突' : ''}
                </span>
                <span className="font-mono-num">候选专家：{candidateExperts.length} 位</span>
              </div>

              {/* 推荐专家列表 */}
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {candidateExperts.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    暂无符合条件的候选专家
                  </div>
                ) : (
                  candidateExperts.map((exp) => {
                    const isSameSchoolConflict =
                      stage === 'prelim' && exp.university === team.university;
                    const isSelected = selectedNewExpertId === exp.id;
                    const matchDetail = calcWorksExpertMatchDetail(exp, team, activeConfig);

                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => {
                          if (isSameSchoolConflict) {
                            setPickerError(
                              `冲突拦截：专家【${exp.name}（${exp.university}）】与参赛队伍同校，初赛强制回避，禁止选择！`
                            );
                            return;
                          }
                          setPickerError(null);
                          setSelectedNewExpertId(exp.id);
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                          isSameSchoolConflict
                            ? 'bg-red-50/40 border-red-200 opacity-70'
                            : isSelected
                            ? 'bg-sky-50 border-[#0284C7] ring-1 ring-[#0284C7]'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-slate-900">{exp.name}</span>
                            <span className="text-[#0369A1] font-bold">
                              （{exp.university}）
                            </span>
                            {matchDetail.score > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                {matchDetail.label || '关键词匹配'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {exp.title} · 擅长：{exp.keywords.slice(0, 3).join(' / ')}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-[10px] font-mono-num text-slate-500">
                            已有 {exp.existingTaskCount} 项任务
                          </span>
                          {isSameSchoolConflict ? (
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 border border-red-200 text-[10px] font-extrabold">
                              同校回避（禁选）
                            </span>
                          ) : isSelected ? (
                            <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white text-[10px] font-bold">
                              已选中
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* 操作原因（用于审计日志） */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <label className="font-bold text-slate-700">
                  操作原因备注 <span className="text-slate-400 font-normal">（将写入操作审计日志）</span>
                </label>
                <input
                  type="text"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="请输入更换/增派原因..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setSubAction(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                disabled={!selectedNewExpertId}
                onClick={
                  subAction.type === 'replace' ? handleConfirmReplace : handleConfirmAddExtra
                }
                className="px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed"
              >
                {subAction.type === 'replace' ? '确认更换并通知新专家' : '确认增派并通知专家'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          子弹窗 B：作废评分（二次确认：是否同时更换新专家 vs 保留原专家重评）
         ======================================================================== */}
      {subAction && subAction.type === 'void' && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-red-600 text-white font-bold text-sm flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Ban className="w-4 h-4" />
                <span>作废专家评分确认</span>
              </span>
              <button
                type="button"
                onClick={() => setSubAction(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 leading-relaxed">
                <p className="font-extrabold text-red-700 text-sm mb-1">
                  作废后，该专家的打分和评语将被清空且不可恢复。
                </p>
                <p>
                  目标专家：<strong>{subAction.targetRecord.expertName}</strong>（
                  {subAction.targetRecord.expertUniversity}）· 原总分：
                  <strong className="font-mono-num">
                    {subAction.targetRecord.totalScore} 分
                  </strong>
                </p>
                <p className="mt-2 font-bold text-slate-800">
                  作废后是否需要为您重新分配一位新专家？
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">
                  作废原因备注（写入操作审计日志）
                </label>
                <input
                  type="text"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="请填写作废原因..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubAction(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmVoidKeepExpert}
                  className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-extrabold cursor-pointer"
                >
                  否（仅作废，保留原专家重评）
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openReplaceModal(
                      subAction.targetRecord,
                      true,
                      actionReason.trim() || '作废评分并更换新专家'
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold cursor-pointer"
                >
                  是（作废并更换新专家）
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          子弹窗 C：移除待评专家确认
         ======================================================================== */}
      {subAction && subAction.type === 'remove' && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-slate-800 text-white font-bold text-sm flex items-center justify-between">
              <span>移除待评专家确认</span>
              <button
                type="button"
                onClick={() => setSubAction(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-700 leading-relaxed">
                确定移除待评专家{' '}
                <strong className="text-slate-900">{subAction.targetRecord.expertName}</strong>
                （{subAction.targetRecord.expertUniversity}）？移除后，该作品将立即从其后台【作品评审】待评列表中消失。
              </p>
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">移除原因备注（写入审计日志）</label>
                <input
                  type="text"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-[#0284C7] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubAction(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRemovePending}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold cursor-pointer"
                >
                  确认移除
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          子弹窗 D：作品版本回执与修改记录弹窗
         ======================================================================== */}
      {showVersionHistory && (
        <div className="fixed inset-0 z-[65] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-900 text-white font-bold text-sm flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FileCheck2 className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="truncate">
                  作品版本回执与修改记录（{team.versions.length} 次）
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowVersionHistory(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3 text-xs">
              {team.versions.length === 0 ? (
                <div className="py-10 text-center text-slate-400">暂无正式提交或修改记录</div>
              ) : (
                [...team.versions].reverse().map((v, idx) => (
                  <div
                    key={`${v.version}-${v.submittedAt}-${idx}`}
                    className={`rounded-xl border p-4 space-y-2 ${
                      idx === 0
                        ? 'bg-sky-50/70 border-sky-200'
                        : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white font-mono-num font-bold text-[11px]">
                          {v.version}
                        </span>
                        {idx === 0 && (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                            最新版本
                          </span>
                        )}
                        <span className="font-bold text-slate-900">
                          {v.actionLabel || '作品提交'}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-slate-500">
                        {v.submittedAt}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] bg-white rounded-lg border border-slate-200/80 px-3 py-2">
                      <div>
                        <span className="text-slate-400">提交编号：</span>
                        <span className="font-mono-num font-bold text-slate-800 break-all">
                          {v.submissionCode || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">电子回执：</span>
                        <span className="font-mono-num font-bold text-emerald-700 break-all">
                          {v.receiptNo || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">操作人：</span>
                        <span className="font-semibold text-slate-800">
                          {v.operatorName || team.captainName}
                        </span>
                      </div>
                    </div>

                    {v.workTitle && (
                      <div className="text-[11px] text-slate-700">
                        <span className="text-slate-400">版本作品名称：</span>
                        <span className="font-semibold text-slate-900">{v.workTitle}</span>
                      </div>
                    )}

                    <div className="text-[11px] text-slate-600 leading-relaxed">
                      <span className="text-slate-400">变更说明：</span>
                      {v.changeDetails && v.changeDetails.length > 0
                        ? v.changeDetails.join('；')
                        : v.summary}
                    </div>

                    {v.attachmentNames && v.attachmentNames.length > 0 && (
                      <div className="text-[11px] text-slate-500 flex flex-wrap gap-1.5 pt-0.5">
                        <span className="text-slate-400">版本附件：</span>
                        {v.attachmentNames.map((name, aIdx) => (
                          <span
                            key={aIdx}
                            className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-medium"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowVersionHistory(false)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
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
