import React, { useState, useRef } from 'react';
import {
  ArrowLeft,
  Award,
  FileText,
  Video,
  FileArchive,
  Paperclip,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Trash2,
  Edit3,
  History,
  Sparkles,
  Users,
  Clock,
  ShieldCheck,
  X,
  FileCheck2,
  CalendarClock,
  Eye,
  ExternalLink,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import type { CompetitionCatalogItem } from '../data/competitionData';
import type { UserProfileData } from './AuthAndUserCenter';
import {
  AuditStageBadgeWithTooltip,
  TeamLogoAvatar,
  maskPhone,
  maskEmail,
} from './TeamRegistrationSystem';
import {
  WORKS_ATTACHMENT_SLOTS_META,
  resolveWorksAttachmentConfig,
  matchesAllowedAttachmentExts,
  buildAcceptAttrFromExts,
  formatAllowedExtsSummary,
  formatWorksTrackLabel,
  formatBytesReadable,
  resolveWorksAuditStages,
  getWorksCurrentDateTimeString,
  resolveFinalistModifyDeadline,
  isBeforeFinalistModifyDeadline,
  createWorksSubmissionVersionRecord,
  getLatestWorksVersion,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
  type WorksAttachmentItem,
  type WorksAttachmentSlot,
} from '../data/worksCompetitionData';
import {
  buildMockPreviewImageDataUrl,
  getAttachmentPreviewCategory,
  openDocumentPreviewInNewWindow,
  resolveAttachmentExt,
  type PreviewableAttachmentMeta,
} from '../utils/attachmentPreview';
import { WorksVersionHistoryView } from './WorksVersionHistoryView';
import {
  AttachmentSecurityStatusStrip,
  AttachmentVerificationSummaryBanner,
  ChunkedUploadQueuePanel,
  MAX_SINGLE_LARGE_FILE_BYTES,
  resolveAttachmentSecurityState,
  runAttachmentSecurityVerification,
  summarizeAttachmentsSecurity,
  useChunkedUploadEngine,
} from './ChunkedAttachmentUploader';

interface WorksMyRegistrationsPanelProps {
  currentUser: UserProfileData;
  worksTeams: WorksTeamRecord[];
  onUpdateWorksTeams: (next: WorksTeamRecord[]) => void;
  onEditWorksTeam: (team: WorksTeamRecord) => void;
  onDisbandWorksTeamNotify?: (team: WorksTeamRecord) => void;
  competitions?: CompetitionCatalogItem[];
  worksConfigs?: WorksRegistrationConfig[];
  initialSelectedTeamId?: string | null;
  onBackFromDetail?: () => void;
  detailBackLabel?: string;
}

export const WorksMyRegistrationsPanel: React.FC<WorksMyRegistrationsPanelProps> = ({
  currentUser,
  worksTeams,
  onUpdateWorksTeams,
  onEditWorksTeam,
  onDisbandWorksTeamNotify,
  competitions = [],
  worksConfigs = [],
  initialSelectedTeamId = null,
  onBackFromDetail,
  detailBackLabel,
}) => {
  // 二级 Tab：我发起的 | 我参与的（与防护赛报名保持完全一致）
  const [subTab, setSubTab] = useState<'created' | 'participated'>('created');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(initialSelectedTeamId);

  React.useEffect(() => {
    if (initialSelectedTeamId !== undefined) {
      setSelectedTeamId(initialSelectedTeamId);
    }
  }, [initialSelectedTeamId]);
  const [disbandConfirmTeam, setDisbandConfirmTeam] = useState<WorksTeamRecord | null>(null);
  const [finalSupplementModalTeam, setFinalSupplementModalTeam] =
    useState<WorksTeamRecord | null>(null);
  const [suppAttachments, setSuppAttachments] = useState<WorksAttachmentItem[]>([]);
  const [suppWorkTitle, setSuppWorkTitle] = useState('');
  const [suppWorkSummary, setSuppWorkSummary] = useState('');
  const [suppWorkInnovation, setSuppWorkInnovation] = useState('');
  const [suppError, setSuppError] = useState<string | null>(null);
  const [suppConfirmOpen, setSuppConfirmOpen] = useState(false);
  const [historyModalTeam, setHistoryModalTeam] = useState<WorksTeamRecord | null>(null);

  const patchSuppAttachmentSecurity = (
    itemId: string,
    patch: Partial<WorksAttachmentItem>
  ) => {
    setSuppAttachments((prev) =>
      prev.map((a) => (a.id === itemId ? { ...a, ...patch } : a))
    );
  };

  const suppChunkUpload = useChunkedUploadEngine({
    scopeKey: `finalist_${finalSupplementModalTeam?.id || 'none'}`,
    onTaskCompleted: (item, _task, rawFile) => {
      setSuppAttachments((prev) => [...prev, item]);
      setSuppError(null);
      triggerToast(`大附件【${item.name}】（${item.sizeLabel}）分片上传完成，正在执行完整性校验与病毒扫描。`);
      runAttachmentSecurityVerification({
        itemId: item.id,
        name: item.name,
        sizeBytes: item.sizeBytes,
        file: rawFile,
        onPatch: patchSuppAttachmentSecurity,
      });
    },
  });
  const [declineModalTeam, setDeclineModalTeam] = useState<WorksTeamRecord | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [previewModalState, setPreviewModalState] = useState<{
    kind: 'image' | 'video';
    mediaUrl?: string;
    meta: PreviewableAttachmentMeta;
  } | null>(null);
  const [previewZoom, setPreviewZoom] = useState<75 | 100 | 125 | 150>(100);
  const suppSlotInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handlePreviewAttachment = (meta: PreviewableAttachmentMeta) => {
    const category = getAttachmentPreviewCategory(meta.name, meta.ext);
    if (category === 'image') {
      setPreviewZoom(100);
      setPreviewModalState({
        kind: 'image',
        mediaUrl: meta.fileUrl || buildMockPreviewImageDataUrl(meta),
        meta,
      });
      return;
    }
    if (category === 'document') {
      openDocumentPreviewInNewWindow(meta);
      return;
    }
    if (category === 'video') {
      setPreviewModalState({
        kind: 'video',
        mediaUrl: meta.fileUrl,
        meta,
      });
      return;
    }
    triggerToast('当前附件格式（压缩包）暂不支持在线预览，支持常见文档、图片和视频格式预览。');
  };

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 4200);
  };

  const getTeamWorksConfig = (competitionId: string) =>
    worksConfigs.find((c) => c.eventId === competitionId) || null;

  // 严格校验仅展示【作品赛】赛事记录，防止与防护赛数据混杂
  const isWorksCompetition = (competitionId: string) => {
    const matched = competitions.find((c) => c.id === competitionId);
    if (matched?.competitionType) return matched.competitionType === '作品赛';
    return true;
  };

  const resolveRegEndTime = (competitionId: string, university?: string): string => {
    const cfg = worksConfigs.find((c) => c.eventId === competitionId);
    const schoolOverride =
      university && cfg?.schoolRegDeadlinesByUni?.[university]
        ? cfg.schoolRegDeadlinesByUni[university]
        : '';
    if (schoolOverride) {
      return schoolOverride.replace('T', ' ');
    }
    if (cfg?.regEndTime) {
      return cfg.regEndTime.replace('T', ' ');
    }
    const comp = competitions.find((c) => c.id === competitionId);
    if (comp?.endDate) {
      return `${comp.endDate} 23:59:59`;
    }
    return '2026-11-20 18:00:00';
  };

  const computeConfirmProgress = (team: WorksTeamRecord): string => {
    const invited = team.members || [];
    if (invited.length === 0) return '仅队长1人';
    const accepted = invited.filter((m) => m.confirmStatus === 'accepted').length;
    const declined = invited.filter((m) => m.confirmStatus === 'declined').length;
    return `已邀${invited.length}人（${accepted}同意 / ${declined}拒绝）`;
  };

  const isCaptainOf = (team: WorksTeamRecord) =>
    team.captainUsername.toLowerCase() === (currentUser.username || '').toLowerCase() ||
    team.captainName === currentUser.name ||
    (Boolean(currentUser.phone) && team.captainPhone === currentUser.phone);

  const findMyMembership = (team: WorksTeamRecord) =>
    team.members.find(
      (m) =>
        m.name === currentUser.name ||
        (Boolean(currentUser.phone) && m.phone === currentUser.phone)
    );

  const getWorksRegistrationSortOrder = (team: WorksTeamRecord): number => {
    switch (team.status) {
      case 'draft':
        return 10; // 1. 组建中
      case 'inviting':
        return 20; // 2. 邀请中
      case 'pending_review':
        return 30; // 3. 已提交
      case 'rejected':
        return 40; // 4. 已驳回
      case 'school_reviewing':
        return 50; // 5. 校内评审中
      case 'not_promoted_prelim':
        return 60; // 6. 未晋级初赛
      case 'pending_promotion':
        // 7. 待秘书处初审：待初审在前，初审驳回在后
        return team.secretariatAuditStatus === 'rejected' ? 71 : 70;
      case 'prelim_reviewing':
        return 80; // 8. 初赛评审中
      case 'eliminated':
        return 90; // 9. 止步初赛
      case 'finalist':
        return 100; // 10. 已晋级决赛
      default:
        return 999;
    }
  };

  const myCreatedTeams = worksTeams
    .filter(
      (t) => t.status !== 'disbanded' && isWorksCompetition(t.competitionId) && isCaptainOf(t)
    )
    .sort((a, b) => getWorksRegistrationSortOrder(a) - getWorksRegistrationSortOrder(b));
  const myParticipatedTeams = worksTeams
    .filter(
      (t) =>
        t.status !== 'disbanded' &&
        t.status !== 'draft' &&
        isWorksCompetition(t.competitionId) &&
        !isCaptainOf(t) &&
        Boolean(findMyMembership(t))
    )
    .sort((a, b) => getWorksRegistrationSortOrder(a) - getWorksRegistrationSortOrder(b));

  const activeDetailTeam = selectedTeamId
    ? worksTeams.find(
        (t) =>
          t.id === selectedTeamId &&
          t.status !== 'disbanded' &&
          isWorksCompetition(t.competitionId)
      ) || null
    : null;

  // 解散队伍（与防护赛一致：删除当前报名记录并通知已邀请成员）
  const handleConfirmDisband = () => {
    if (!disbandConfirmTeam) return;
    const dissolvedTeam = disbandConfirmTeam;
    onUpdateWorksTeams(worksTeams.filter((t) => t.id !== dissolvedTeam.id));
    onDisbandWorksTeamNotify?.(dissolvedTeam);
    setSelectedTeamId((prev) => (prev === dissolvedTeam.id ? null : prev));
    triggerToast(
      `队伍【${dissolvedTeam.teamName}】已解散，对应报名记录已从【我的报名】中删除，并已向受邀成员发送通知。`
    );
    setDisbandConfirmTeam(null);
  };

  // 打开晋级决赛【补充修改】弹窗（校验作品修改截止时间，并默认加载最新版作品信息与 4 类附件）
  const handleOpenFinalSupplementModal = (team: WorksTeamRecord) => {
    const cfg = getTeamWorksConfig(team.competitionId);
    const deadline = resolveFinalistModifyDeadline(cfg);
    if (!isBeforeFinalistModifyDeadline(cfg)) {
      triggerToast(`已超过作品修改截止时间（${deadline}），当前不可再修改作品附件。`);
      return;
    }
    setSuppWorkTitle(team.workTitle || '');
    setSuppWorkSummary(team.workSummary || '');
    setSuppWorkInnovation(team.workInnovation || '');
    setSuppAttachments((team.attachments || []).map((a) => ({ ...a })));
    setSuppError(null);
    setSuppConfirmOpen(false);
    setFinalSupplementModalTeam(team);
  };

  const handleSuppSlotFileChange = (
    slot: Exclude<WorksAttachmentSlot, 'finalSupplement'>,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setSuppError(null);

    const slotMeta = WORKS_ATTACHMENT_SLOTS_META.find((m) => m.slot === slot)!;
    const cfg = finalSupplementModalTeam
      ? getTeamWorksConfig(finalSupplementModalTeam.competitionId)
      : null;
    const attCfg = resolveWorksAttachmentConfig(cfg);
    const slotRule = attCfg.slots[slot];
    const maxTotalBytes = Math.round(attCfg.maxTotalSizeGb * 1024 * 1024 * 1024);

    let slotCount =
      suppAttachments.filter((a) => a.slot === slot).length +
      suppChunkUpload.tasks.filter((t) => t.slot === slot).length;
    let pendingBytes =
      suppAttachments.reduce((acc, a) => acc + a.sizeBytes, 0) +
      suppChunkUpload.pendingBytes;

    for (const file of Array.from(files)) {
      if (slotCount >= slotRule.maxCount) {
        setSuppError(
          `数量超限：【${slotMeta.label}】最多允许上传 ${slotRule.maxCount} 个附件。`
        );
        continue;
      }
      const { matched, ext } = matchesAllowedAttachmentExts(
        file.name,
        slotRule.allowedExts
      );
      if (!matched) {
        setSuppError(
          `格式校验失败：【${slotMeta.label}】仅支持 ${formatAllowedExtsSummary(
            slotRule.allowedExts
          )} 格式，文件「${file.name}」不被允许。`
        );
        continue;
      }
      if (file.size > MAX_SINGLE_LARGE_FILE_BYTES) {
        setSuppError(
          `文件过大：「${file.name}」超出 12GB 分片断点续传单文件极限，无法上传。`
        );
        continue;
      }
      const sizeBytes = Math.max(file.size, 1024 * 64);
      if (pendingBytes + sizeBytes > maxTotalBytes) {
        setSuppError(
          `总容量超限：当前作品附件总大小不可超过 ${attCfg.maxTotalSizeGb} GB，添加「${file.name}」后将超出配额。`
        );
        continue;
      }
      slotCount += 1;
      pendingBytes += sizeBytes;
      suppChunkUpload.enqueueFile(slot, file, ext);
    }
    e.target.value = '';
  };

  const handleDemoReplaceSuppSlot = (slot: Exclude<WorksAttachmentSlot, 'finalSupplement'>) => {
    const ts = getWorksCurrentDateTimeString();
    const baseTitle = (finalSupplementModalTeam?.workTitle?.trim() || '决赛作品').slice(0, 20);
    const verNext = (finalSupplementModalTeam?.versions?.length || 0) + 1;
    const demoMap: Record<
      Exclude<WorksAttachmentSlot, 'finalSupplement'>,
      { name: string; sizeBytes: number; ext: string }
    > = {
      techDoc: {
        name: `${baseTitle}_决赛更新版技术方案_V${verNext}.pdf`,
        sizeBytes: 16400000,
        ext: 'pdf',
      },
      demoVideo: {
        name: `${baseTitle}_决赛实机演示录像_V${verNext}.mp4`,
        sizeBytes: 245000000,
        ext: 'mp4',
      },
      codePackage: {
        name: `${baseTitle}_final_v${verNext}.zip`,
        sizeBytes: 98000000,
        ext: 'zip',
      },
      supplement: {
        name: `${baseTitle}_决赛答辩PPT及佐证材料_V${verNext}.pptx`,
        sizeBytes: 22600000,
        ext: 'pptx',
      },
    };
    const spec = demoMap[slot];
    const newFile: WorksAttachmentItem = {
      id: `watt-fin-demo-${Date.now()}-${slot}`,
      slot,
      name: spec.name,
      sizeBytes: spec.sizeBytes,
      sizeLabel: formatBytesReadable(spec.sizeBytes),
      ext: spec.ext,
      uploadedAt: ts,
      integrityStatus: 'checking',
      integrityMessage: '正在校验分片完整性...',
      virusScanStatus: 'pending',
      virusScanMessage: '等待完整性校验完成后扫描',
    };
    setSuppAttachments((prev) => [...prev.filter((f) => f.slot !== slot), newFile]);
    setSuppError(null);
    runAttachmentSecurityVerification({
      itemId: newFile.id,
      name: newFile.name,
      sizeBytes: newFile.sizeBytes,
      onPatch: patchSuppAttachmentSecurity,
    });
  };

  const handleRequestSubmitFinalModify = () => {
    if (!finalSupplementModalTeam) return;
    const cfg = getTeamWorksConfig(finalSupplementModalTeam.competitionId);
    const deadline = resolveFinalistModifyDeadline(cfg);
    if (!isBeforeFinalistModifyDeadline(cfg)) {
      setSuppError(`已超过作品修改截止时间（${deadline}），无法继续提交修改。`);
      return;
    }
    if (!suppWorkTitle.trim()) {
      setSuppError('作品名称不能为空。');
      return;
    }
    if (!suppWorkSummary.trim()) {
      setSuppError('作品简介不能为空。');
      return;
    }
    if (!suppWorkInnovation.trim()) {
      setSuppError('核心创新点不能为空。');
      return;
    }
    if (suppChunkUpload.tasks.length > 0) {
      setSuppError('当前仍有分片上传中的附件任务，请等待传输完成或取消后再提交。');
      return;
    }
    const secSummary = summarizeAttachmentsSecurity(suppAttachments);
    if (secSummary.busyCount > 0) {
      setSuppError('仍有附件正在进行完整性校验或病毒扫描，请等待检测完成后再提交。');
      return;
    }
    if (secSummary.failedIntegrityCount > 0) {
      setSuppError('存在完整性校验未通过的附件，请删除异常附件并重新上传后再提交。');
      return;
    }
    if (secSummary.infectedCount > 0) {
      setSuppError('存在病毒扫描发现风险的附件，请删除风险附件并重新上传后再提交。');
      return;
    }
    const missingRequired = WORKS_ATTACHMENT_SLOTS_META.filter(
      (m) => m.required && !suppAttachments.some((a) => a.slot === m.slot)
    );
    if (missingRequired.length > 0) {
      setSuppError(
        `以下必传作品附件槽位不能为空：${missingRequired.map((m) => m.label).join('、')}。`
      );
      return;
    }
    const attCfg = resolveWorksAttachmentConfig(cfg);
    const totalSuppBytes = suppAttachments.reduce((acc, a) => acc + a.sizeBytes, 0);
    if (totalSuppBytes > Math.round(attCfg.maxTotalSizeGb * 1024 * 1024 * 1024)) {
      setSuppError(
        `作品附件总大小超出配置上限（${attCfg.maxTotalSizeGb} GB），请删除部分附件后再提交。`
      );
      return;
    }
    for (const slotMeta of WORKS_ATTACHMENT_SLOTS_META) {
      const rule = attCfg.slots[slotMeta.slot];
      const count = suppAttachments.filter((a) => a.slot === slotMeta.slot).length;
      if (count > rule.maxCount) {
        setSuppError(
          `【${slotMeta.label}】当前共有 ${count} 个附件，超出配置上限（${rule.maxCount} 个）。`
        );
        return;
      }
    }
    setSuppError(null);
    setSuppConfirmOpen(true);
  };

  const handleConfirmFinalModifySubmit = () => {
    if (!finalSupplementModalTeam) return;
    const currentTeam =
      worksTeams.find((t) => t.id === finalSupplementModalTeam.id) || finalSupplementModalTeam;
    const cfg = getTeamWorksConfig(currentTeam.competitionId);
    const deadline = resolveFinalistModifyDeadline(cfg);
    if (!isBeforeFinalistModifyDeadline(cfg)) {
      setSuppConfirmOpen(false);
      setSuppError(`已超过作品修改截止时间（${deadline}），无法提交修改。`);
      return;
    }
    const secCheck = summarizeAttachmentsSecurity(suppAttachments);
    if (!secCheck.canSubmit) {
      setSuppConfirmOpen(false);
      if (secCheck.busyCount > 0) {
        setSuppError('仍有附件正在进行完整性校验或病毒扫描，请等待检测完成后再提交。');
      } else if (secCheck.failedIntegrityCount > 0 && secCheck.infectedCount > 0) {
        setSuppError('存在完整性校验失败及病毒扫描发现风险的附件，请删除异常附件并重新上传后再提交。');
      } else if (secCheck.failedIntegrityCount > 0) {
        setSuppError('存在完整性校验未通过的附件，请删除异常附件并重新上传后再提交。');
      } else {
        setSuppError('存在病毒扫描发现风险的附件，请删除风险附件并重新上传后再提交。');
      }
      return;
    }

    const ts = getWorksCurrentDateTimeString();
    const trackLabel = formatWorksTrackLabel(currentTeam);
    const nextTitle = suppWorkTitle.trim();
    const nextSummary = suppWorkSummary.trim();
    const nextInnovation = suppWorkInnovation.trim();
    const newVersion = createWorksSubmissionVersionRecord({
      teamId: currentTeam.id,
      prevVersions: currentTeam.versions || [],
      submittedAt: ts,
      actionType: 'finalist_modify',
      operatorName: currentUser.name || currentTeam.captainName,
      workTitle: nextTitle,
      workSummary: nextSummary,
      workInnovation: nextInnovation,
      trackLabel,
      attachments: suppAttachments,
      previousSnapshot: {
        workTitle: currentTeam.workTitle,
        workSummary: currentTeam.workSummary,
        workInnovation: currentTeam.workInnovation,
        trackLabel,
        attachments: currentTeam.attachments,
      },
    });

    onUpdateWorksTeams(
      worksTeams.map((t) =>
        t.id === currentTeam.id
          ? {
              ...t,
              workTitle: nextTitle,
              workSummary: nextSummary,
              workInnovation: nextInnovation,
              attachments: suppAttachments.map((a) => ({ ...a })),
              versions: [...(t.versions || []), newVersion],
              submittedAt: ts,
              updatedAt: ts,
            }
          : t
      )
    );

    setSuppConfirmOpen(false);
    setFinalSupplementModalTeam(null);
    triggerToast(
      `补充修改已提交！生成 ${newVersion.version}｜提交编号：${newVersion.submissionCode}｜电子回执：${newVersion.receiptNo}（${ts}）`
    );
  };

  // 我参与的：同意 / 拒绝邀请
  const handleRespondInvite = (
    team: WorksTeamRecord,
    decision: 'accepted' | 'declined',
    reason?: string
  ) => {
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (t.id !== team.id) return t;
        return {
          ...t,
          members: t.members.map((m) =>
            m.name === currentUser.name ||
            (Boolean(currentUser.phone) && m.phone === currentUser.phone)
              ? {
                  ...m,
                  confirmStatus: decision,
                  declineReason: decision === 'declined' ? reason || '时间冲突' : undefined,
                }
              : m
          ),
        };
      })
    );
    triggerToast(
      decision === 'accepted'
        ? `您已同意加入作品赛队伍【${team.teamName}】！`
        : `您已拒绝队伍【${team.teamName}】的入队邀请。`
    );
  };

  // 共用弹窗渲染（详情页 & 列表页均可直接唤起“补充修改”/“解散队伍”/“拒绝邀请”）
  const renderSharedModals = () => {
    const activeSuppTeam = finalSupplementModalTeam
      ? worksTeams.find((t) => t.id === finalSupplementModalTeam.id) || finalSupplementModalTeam
      : null;

    return (
      <>
        {/* 解散队伍二次确认弹窗 */}
        {disbandConfirmTeam && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-red-600 text-white font-extrabold text-sm flex items-center justify-between">
                <span>确认解散作品赛队伍</span>
                <button
                  type="button"
                  onClick={() => setDisbandConfirmTeam(null)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs text-slate-600">
                <p className="text-sm font-bold text-slate-900">
                  确定解散队伍【{disbandConfirmTeam.teamName}】吗？
                </p>
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-1 leading-relaxed">
                  <div>1. 解散后，该队伍的报名记录将从“我的报名”中直接删除；</div>
                  <div>2. 系统将同步通知所有拟邀请队员与指导教师队伍已解散。</div>
                </div>
                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setDisbandConfirmTeam(null)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDisband}
                    className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  >
                    确认解散
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 决赛补充修改弹窗（作品名称、作品简介、核心创新点 + 4个作品附件槽位 + 查看修改记录 + 生成新回执） */}
        {activeSuppTeam && (() => {
          const suppCfg = getTeamWorksConfig(activeSuppTeam.competitionId);
          const suppDeadline = resolveFinalistModifyDeadline(suppCfg);
          const latestVer = getLatestWorksVersion(activeSuppTeam);
          const nextVerNumber = (activeSuppTeam.versions?.length || 0) + 1;
          return (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
                <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-emerald-600 text-white flex items-center justify-between shrink-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-sky-100">
                      <span className="px-2 py-0.5 rounded bg-white/15 border border-white/25 font-bold">
                        当前版本：{latestVer?.version || 'V1.0'}
                      </span>
                      {latestVer?.submissionCode && (
                        <span className="font-mono-num">
                          最新提交编号：{latestVer.submissionCode}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-emerald-100 font-bold">
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>修改截止时间：{suppDeadline}</span>
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold mt-0.5 truncate">
                      补充修改作品信息 —— {activeSuppTeam.teamName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHistoryModalTeam(activeSuppTeam)}
                      className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>修改记录（{activeSuppTeam.versions.length}）</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFinalSupplementModalTeam(null);
                        setSuppConfirmOpen(false);
                      }}
                      className="p-1 text-white/80 hover:text-white cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                    <div className="leading-relaxed">
                      <strong>决赛补充修改说明：</strong>
                      当前支持修改最新一版（{latestVer?.version || 'V1.0'}）的 <strong>作品名称、作品简介、核心创新点</strong> 以及 <strong>4 类作品附件</strong>（支持 10GB+ 大附件分片断点续传）；确认提交后将生成新的{' '}
                      <strong className="font-mono-num">V{nextVerNumber}.0</strong> 提交编号、时间戳与电子回执，并在修改记录中留存结构化字段变化与附件替换明细。
                    </div>
                  </div>

                  {suppError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{suppError}</span>
                    </div>
                  )}

                  {/* 1. 作品名称（支持修改） */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold text-slate-700 inline-flex items-center gap-1.5">
                        <span>
                          作品名称 <span className="text-red-500">*</span>
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-[10px] font-semibold text-[#0369A1]">
                          支持修改
                        </span>
                      </label>
                      <span className="text-[11px] font-mono-num text-slate-400">
                        {suppWorkTitle.length}/80
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={80}
                      value={suppWorkTitle}
                      onChange={(e) => setSuppWorkTitle(e.target.value)}
                      placeholder="请输入作品名称"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  {/* 2. 作品简介 & 核心创新点（支持修改） */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="font-bold text-slate-700 inline-flex items-center gap-1.5">
                          <span>
                            作品简介 <span className="text-red-500">*</span>
                          </span>
                        </label>
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {suppWorkSummary.length}/500
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        maxLength={500}
                        value={suppWorkSummary}
                        onChange={(e) => setSuppWorkSummary(e.target.value)}
                        placeholder="请输入作品核心背景、方案框架与落地效果"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs leading-relaxed text-slate-800 focus:border-[#0284C7] focus:outline-none resize-none"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="font-bold text-slate-700 inline-flex items-center gap-1.5">
                          <span>
                            核心创新点 <span className="text-red-500">*</span>
                          </span>
                        </label>
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {suppWorkInnovation.length}/500
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        maxLength={500}
                        value={suppWorkInnovation}
                        onChange={(e) => setSuppWorkInnovation(e.target.value)}
                        placeholder="请分点阐述核心技术创新点与优势"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs leading-relaxed text-slate-800 focus:border-[#0284C7] focus:outline-none resize-none"
                      />
                    </div>
                  </div>

                  {/* 3. 作品附件上传（4个槽位，与报名填写页完全一致） */}
                  {(() => {
                    const modalAttCfg = resolveWorksAttachmentConfig(
                      getTeamWorksConfig(activeSuppTeam.competitionId)
                    );
                    const totalSuppBytes = suppAttachments.reduce(
                      (acc, a) => acc + a.sizeBytes,
                      0
                    );
                    return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">
                        作品附件上传（4 类槽位 · 总上限 {modalAttCfg.maxTotalSizeGb} GB，可删除替换或新增）
                      </span>
                      <span className="text-[11px] text-slate-600 font-mono-num font-semibold">
                        当前共 {suppAttachments.length} 份附件 · 已用{' '}
                        {formatBytesReadable(totalSuppBytes)} /{' '}
                        {modalAttCfg.maxTotalSizeGb.toFixed(2)} GB
                      </span>
                    </div>

                    <ChunkedUploadQueuePanel
                      tasks={suppChunkUpload.tasks}
                      resumableDrafts={suppChunkUpload.resumableDrafts}
                      maxTotalGb={modalAttCfg.maxTotalSizeGb}
                      onTogglePause={suppChunkUpload.togglePause}
                      onRetry={suppChunkUpload.retryTask}
                      onCancel={suppChunkUpload.cancelTask}
                      onResumeDraft={suppChunkUpload.resumeDraft}
                      onDiscardDraft={suppChunkUpload.discardDraft}
                      onTriggerDemo10Gb={() => {
                        const maxTotalBytes = Math.round(
                          modalAttCfg.maxTotalSizeGb * 1024 * 1024 * 1024
                        );
                        const demoBytes = Math.round(10.5 * 1024 * 1024 * 1024);
                        if (totalSuppBytes + suppChunkUpload.pendingBytes + demoBytes > maxTotalBytes) {
                          setSuppError(
                            `总容量超限：当前剩余可用容量不足 10.5GB（总上限 ${modalAttCfg.maxTotalSizeGb} GB）。`
                          );
                          return;
                        }
                        setSuppError(null);
                        suppChunkUpload.enqueueSimulated10Gb('codePackage', 10.5);
                      }}
                    />

                    <AttachmentVerificationSummaryBanner attachments={suppAttachments} />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {WORKS_ATTACHMENT_SLOTS_META.map((slotMeta) => {
                        const slotFiles = suppAttachments.filter((a) => a.slot === slotMeta.slot);
                        const slotRule = modalAttCfg.slots[slotMeta.slot];
                        const acceptAttr = buildAcceptAttrFromExts(slotRule.allowedExts);
                        const allowedSummary = formatAllowedExtsSummary(slotRule.allowedExts);
                        const SlotIcon =
                          slotMeta.slot === 'techDoc'
                            ? FileText
                            : slotMeta.slot === 'demoVideo'
                            ? Video
                            : slotMeta.slot === 'codePackage'
                            ? FileArchive
                            : Paperclip;
                        return (
                          <div
                            key={slotMeta.slot}
                            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-2.5"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 font-bold text-slate-900 min-w-0">
                                  <SlotIcon className="w-4 h-4 text-[#0284C7] shrink-0" />
                                  <span className="truncate">{slotMeta.label}</span>
                                  <span
                                    className={`text-[11px] font-semibold shrink-0 ${
                                      slotMeta.required ? 'text-red-600' : 'text-slate-400'
                                    }`}
                                  >
                                    {slotMeta.required ? '必传' : '选传'}
                                  </span>
                                  <span className="text-[11px] font-mono tabular-nums font-semibold text-[#0369A1] shrink-0">
                                    · {slotFiles.length}/{slotRule.maxCount}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleDemoReplaceSuppSlot(slotMeta.slot)}
                                    className="px-2 py-1 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700 cursor-pointer whitespace-nowrap transition-colors"
                                    title="演示快捷替换该槽位文件"
                                  >
                                    演示更新
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => suppSlotInputRefs.current[slotMeta.slot]?.click()}
                                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 border border-slate-300 hover:border-[#0284C7] text-[11px] font-semibold text-[#0284C7] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                                  >
                                    <Upload className="w-3 h-3" />
                                    <span>选择文件</span>
                                  </button>
                                </div>
                                <input
                                  ref={(el) => {
                                    suppSlotInputRefs.current[slotMeta.slot] = el;
                                  }}
                                  type="file"
                                  multiple
                                  accept={acceptAttr}
                                  onChange={(e) => handleSuppSlotFileChange(slotMeta.slot, e)}
                                  className="hidden"
                                />
                              </div>
                              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                                允许格式：{allowedSummary} · 最多{' '}
                                <span className="font-mono tabular-nums font-semibold text-slate-700">
                                  {slotRule.maxCount}
                                </span>{' '}
                                个附件（{slotMeta.hint}）
                              </p>
                            </div>

                            {slotFiles.length === 0 ? (
                              <div className="py-3 text-center rounded-lg border border-dashed border-slate-300 bg-white/80 text-[11px] text-slate-400">
                                暂未上传{slotMeta.label}
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                {slotFiles.map((f) => {
                                  const previewCategory = getAttachmentPreviewCategory(
                                    f.name,
                                    f.ext
                                  );
                                  const canPreview = previewCategory !== 'unsupported';
                                  const isDocNewWin = previewCategory === 'document';
                                  const previewMeta: PreviewableAttachmentMeta = {
                                    name: f.name,
                                    ext: f.ext,
                                    sizeLabel: f.sizeLabel,
                                    uploadedAt: f.uploadedAt,
                                    fileUrl: f.fileUrl,
                                    slotLabel: slotMeta.label,
                                    teamName: activeSuppTeam.teamName,
                                    university: activeSuppTeam.university,
                                    workTitle: activeSuppTeam.workTitle,
                                    workSummary: activeSuppTeam.workSummary,
                                    workInnovation: activeSuppTeam.workInnovation,
                                    propositionDirection: activeSuppTeam.propositionDirection,
                                    kind: 'work_attachment',
                                  };
                                  const secState = resolveAttachmentSecurityState(f);
                                  return (
                                    <div
                                      key={f.id}
                                      className={`px-2.5 py-2 rounded-lg bg-white border flex items-center justify-between gap-2 text-xs ${
                                        secState.isBlocked
                                          ? 'border-red-300 bg-red-50/30'
                                          : secState.isBusy
                                          ? 'border-sky-200'
                                          : 'border-slate-200'
                                      }`}
                                    >
                                      <div className="min-w-0 flex items-center gap-1.5">
                                        <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        {canPreview && !secState.isBlocked ? (
                                          <button
                                            type="button"
                                            onClick={() => handlePreviewAttachment(previewMeta)}
                                            title={
                                              isDocNewWin ? '点击在新窗口预览文档' : '点击打开弹窗预览'
                                            }
                                            className="font-medium text-slate-800 hover:text-[#0284C7] hover:underline truncate text-left cursor-pointer"
                                          >
                                            {f.name}
                                          </button>
                                        ) : (
                                          <span
                                            className="font-medium text-slate-800 truncate"
                                            title={f.name}
                                          >
                                            {f.name}
                                          </span>
                                        )}
                                        <span className="text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                                          {f.sizeLabel}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <AttachmentSecurityStatusStrip
                                          item={f}
                                          onRetryVerify={(target) =>
                                            runAttachmentSecurityVerification({
                                              itemId: target.id,
                                              name: target.name,
                                              sizeBytes: target.sizeBytes,
                                              onPatch: patchSuppAttachmentSecurity,
                                            })
                                          }
                                        />
                                        {canPreview && !secState.isBlocked && (
                                          <button
                                            type="button"
                                            onClick={() => handlePreviewAttachment(previewMeta)}
                                            title={isDocNewWin ? '新窗口打开预览' : '打开弹窗预览'}
                                            className="px-2 py-1 rounded-md bg-slate-100 hover:bg-[#0284C7] text-slate-700 hover:text-white border border-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                          >
                                            {isDocNewWin ? (
                                              <ExternalLink className="w-3 h-3" />
                                            ) : (
                                              <Eye className="w-3 h-3" />
                                            )}
                                            <span>预览</span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSuppAttachments((prev) =>
                                              prev.filter((item) => item.id !== f.id)
                                            )
                                          }
                                          className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0 transition-colors"
                                          title="删除附件"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                    );
                  })()}
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <span className="text-[11px] text-slate-500">
                    修改截止时间：<strong className="font-mono-num text-slate-700">{suppDeadline}</strong>
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setFinalSupplementModalTeam(null);
                        setSuppConfirmOpen(false);
                      }}
                      className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      取消
                    </button>
                    {(() => {
                      const suppSec = summarizeAttachmentsSecurity(suppAttachments);
                      const suppBlocked = !suppSec.canSubmit;
                      return (
                        <button
                          type="button"
                          disabled={suppBlocked}
                          onClick={handleRequestSubmitFinalModify}
                          title={
                            suppBlocked
                              ? suppSec.busyCount > 0
                                ? '附件正在执行完整性校验或病毒扫描，请稍候'
                                : '存在完整性校验失败或病毒扫描发现风险的附件，不允许提交'
                              : undefined
                          }
                          className={`px-5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                            suppBlocked
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>确认修改并提交</span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* 决赛补充修改二次确认弹窗 */}
        {suppConfirmOpen && activeSuppTeam && (
          <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-emerald-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <FileCheck2 className="w-4 h-4" />
                  <span>确认提交补充修改</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSuppConfirmOpen(false)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs text-slate-700">
                <p className="text-sm font-bold text-slate-900">
                  确认提交本次决赛作品补充修改并生成新版提交凭证？
                </p>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div>
                    作品名称：<strong className="text-slate-900">{activeSuppTeam.workTitle}</strong>
                  </div>
                  <div>
                    即将生成版本：
                    <strong className="font-mono-num text-[#0284C7]">
                      V{(activeSuppTeam.versions?.length || 0) + 1}.0
                    </strong>
                    （共 {suppAttachments.length} 份附件）
                  </div>
                  <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/80">
                    提交后将更新最新版作品展示，并自动生成一组新的<strong>作品提交编号、提交时间戳与电子回执</strong>。
                  </div>
                </div>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSuppConfirmOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    返回修改
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmFinalModifySubmit}
                    className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    确认提交生成回执
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 作品提交回执与修改记录弹窗（我发起的 / 我参与的成员均可在查看详情中查阅） */}
        {historyModalTeam && (() => {
          const liveTeam =
            worksTeams.find((t) => t.id === historyModalTeam.id) || historyModalTeam;
          const orderedVersions = [...(liveTeam.versions || [])].reverse();
          return (
            <div className="fixed inset-0 z-[65] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden my-auto">
                <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
                  <div className="min-w-0">
                    <div className="text-[11px] text-sky-100">
                      {liveTeam.competitionTitle} · {liveTeam.teamName}
                    </div>
                    <h3 className="text-base font-extrabold mt-0.5 flex items-center gap-2">
                      <History className="w-4 h-4 shrink-0" />
                      <span>作品提交回执与修改记录（共 {orderedVersions.length} 条）</span>
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistoryModalTeam(null)}
                    className="p-1 text-white/80 hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-slate-700 leading-relaxed">
                    系统默认保留并展示最新版作品信息与附件；每次正式提交或合规修改提交均会自动签发独立的
                    <strong>作品提交编号、提交时间戳与电子回执</strong>，全队成员均可在此追溯历次提交记录。
                  </div>

                  <WorksVersionHistoryView
                    versions={liveTeam.versions || []}
                    fallbackRejectReason={liveTeam.rejectReason || liveTeam.secretariatRejectReason}
                    emptyText="当前队伍尚未正式提交作品审核，首次提交后将生成第 1 组提交编号、时间戳与电子回执。"
                  />
                </div>

                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
                  <button
                    type="button"
                    onClick={() => setHistoryModalTeam(null)}
                    className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    关闭
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* 拒绝邀请弹窗 */}
        {declineModalTeam && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-900 text-white font-bold text-sm flex items-center justify-between">
                <span>确认拒绝作品赛入队邀请</span>
                <button
                  type="button"
                  onClick={() => setDeclineModalTeam(null)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <label className="block text-xs font-bold text-slate-700">
                  拒绝原因（选填）：
                </label>
                <input
                  type="text"
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="例如：本学期科研时间冲突"
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                />
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setDeclineModalTeam(null)}
                    className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleRespondInvite(declineModalTeam, 'declined', declineReason);
                      setDeclineModalTeam(null);
                    }}
                    className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg cursor-pointer"
                  >
                    确认拒绝
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 常见格式附件在线预览弹窗（图片 / 视频） */}
        {previewModalState && (() => {
          const { kind, mediaUrl, meta } = previewModalState;
          const extUpper = (resolveAttachmentExt(meta.name, meta.ext) || 'FILE').toUpperCase();
          const imageSizeClass =
            previewZoom === 75
              ? 'max-w-[70%] max-h-[54vh]'
              : previewZoom === 125
              ? 'w-[115%] max-w-none max-h-none'
              : previewZoom === 150
              ? 'w-[140%] max-w-none max-h-none'
              : 'max-w-full max-h-[70vh]';
          return (
            <div
              onClick={() => setPreviewModalState(null)}
              className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
              >
                <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {kind === 'image' ? (
                      <ImageIcon className="w-4 h-4 text-sky-400 shrink-0" />
                    ) : (
                      <Video className="w-4 h-4 text-sky-400 shrink-0" />
                    )}
                    <span className="px-2 py-0.5 rounded bg-[#0284C7] text-[10px] font-extrabold tracking-wide shrink-0">
                      {extUpper}
                    </span>
                    <span className="text-xs sm:text-sm font-bold truncate">{meta.name}</span>
                    {meta.sizeLabel && (
                      <span className="text-[11px] text-slate-400 font-mono-num shrink-0">
                        ({meta.sizeLabel})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {kind === 'image' && (
                      <div className="inline-flex items-center gap-1 bg-slate-800 rounded-lg p-1 border border-slate-700">
                        <button
                          type="button"
                          disabled={previewZoom <= 75}
                          onClick={() =>
                            setPreviewZoom((z) =>
                              z === 150 ? 125 : z === 125 ? 100 : 75
                            )
                          }
                          className="p-1 rounded hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
                          title="缩小"
                        >
                          <ZoomOut className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-1.5 text-[11px] font-mono-num font-bold text-slate-200">
                          {previewZoom}%
                        </span>
                        <button
                          type="button"
                          disabled={previewZoom >= 150}
                          onClick={() =>
                            setPreviewZoom((z) =>
                              z === 75 ? 100 : z === 100 ? 125 : 150
                            )
                          }
                          className="p-1 rounded hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
                          title="放大"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewZoom(100)}
                          className="p-1 rounded hover:bg-slate-700 text-slate-200 cursor-pointer"
                          title="重置比例"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreviewModalState(null)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 flex items-center justify-center min-h-[340px]">
                  {kind === 'image' ? (
                    <img
                      src={mediaUrl}
                      alt={meta.name}
                      className={`${imageSizeClass} object-contain rounded-xl shadow-lg bg-white border border-slate-200 transition-all`}
                    />
                  ) : mediaUrl ? (
                    <video
                      src={mediaUrl}
                      controls
                      autoPlay
                      className="w-full max-h-[68vh] rounded-xl bg-black shadow-lg"
                    />
                  ) : (
                    <div className="w-full max-w-2xl rounded-2xl bg-slate-900 text-white p-8 text-center space-y-4 border border-slate-700 shadow-xl">
                      <div className="w-14 h-14 rounded-full bg-sky-500/20 border border-sky-400/40 flex items-center justify-center mx-auto">
                        <Video className="w-7 h-7 text-sky-400" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm font-extrabold">{meta.name}</div>
                        <div className="text-xs text-slate-400">
                          {meta.teamName ? `${meta.teamName} · ` : ''}
                          {meta.workTitle || '作品演示视频'}
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-lg mx-auto">
                        当前为平台示例视频条目（{meta.sizeLabel || '—'}），上传本地 MP4 / MOV / WebM 视频文件后即可在此直接在线播放预览。
                      </p>
                    </div>
                  )}
                </div>

                <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 shrink-0">
                  <span>
                    {meta.university ? `所属院校：${meta.university} · ` : ''}
                    {meta.teamName ? `队伍：${meta.teamName}` : '附件预览弹窗'}
                  </span>
                  <span className="font-mono-num">
                    {meta.uploadedAt ? `上传时间：${meta.uploadedAt}` : '支持点击空白处或右上角关闭'}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}
      </>
    );
  };

  // ============================================================================
  // 详情页视图（排版、横幅与双列审核流转状态区与防护赛详情页保持高度一致）
  // ============================================================================
  if (activeDetailTeam) {
    const team = activeDetailTeam;
    const isCaptain = isCaptainOf(team);
    const myMembership = findMyMembership(team);
    const auditStages = resolveWorksAuditStages(team);
    const studentMembers = team.members.filter((m) => m.role === 'member');
    const advisorMembers = team.members.filter((m) => m.role === 'advisor');

    const latestVerRec = getLatestWorksVersion(team);
    const latestVersion = latestVerRec?.version || null;
    const teamConfig = getTeamWorksConfig(team.competitionId);
    const finalistDeadline = resolveFinalistModifyDeadline(teamConfig);
    const canModifyFinalistNow = isBeforeFinalistModifyDeadline(teamConfig);

    return (
      <div className="space-y-5">
        {toastMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{toastMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMsg(null)}
              className="text-emerald-700 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 顶部操作返回栏（与防护赛详情页一致） */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (onBackFromDetail) {
                onBackFromDetail();
                return;
              }
              setSelectedTeamId(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-[#0284C7] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{detailBackLabel || '返回【我的报名】列表'}</span>
          </button>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${auditStages.regBadgeClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${auditStages.regDotClass}`} />
            <span>当前报名状态：{auditStages.regStatusLabel}</span>
          </span>
        </div>

        {/* 阶段 3~11 状态指引横幅（与防护赛详情页状态横幅体系完全一致） */}
        {auditStages.stageNumber === 3 && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-amber-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>队伍与作品已正式提交 · 当前处于「高校待审核」阶段</span>
              </div>
              <p className="text-xs text-amber-700">
                作品文件已生成锁定版本（{latestVersion || 'V1.0'}），正在等待 {team.university} 管理员完成资格与作品审核，期间不可修改。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-amber-200 text-xs font-bold text-amber-700 shrink-0">
              等待高校审核
            </span>
          </div>
        )}

        {auditStages.stageNumber === 4 && (
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-[#0369A1] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0" />
                <span>高校资格审核已通过 · 当前处于「校内评审中」阶段</span>
              </div>
              <p className="text-xs text-slate-600">
                队伍与作品信息已锁定（只能查看，不可修改）。高校管理员可根据赛制配置分配校内评审专家打分，或在评审后申报本校推荐晋级初赛名单。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-sky-200 text-xs font-bold text-[#0369A1] shrink-0">
              只能查看，不可修改
            </span>
          </div>
        )}

        {auditStages.stageNumber === 5 && (
          <div className="p-5 rounded-xl bg-red-50 border-2 border-red-300 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-red-800 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                <span>高校审核已驳回 · 请修改队伍或作品信息后点击底部【修改并重新提交】</span>
              </div>
              <span className="text-xs font-bold text-red-600">可修改并重新提交</span>
            </div>
            <p className="text-xs sm:text-sm text-red-700 leading-relaxed">
              <strong>高校审核驳回原因：</strong>
              {team.rejectReason || '作品材料或团队信息不符合高校审核要求，请修改完善后重新提交审核。'}
            </p>
          </div>
        )}

        {auditStages.stageNumber === 6 && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-indigo-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  高校已申报晋级名单{team.schoolRank ? `（校内排名：第 ${team.schoolRank} 名）` : ''} · 等待大赛秘书处初审
                </span>
              </div>
              <p className="text-xs text-indigo-700">
                {team.university} 管理员已将您的队伍列入推荐晋级初赛名单并提交至大赛秘书处，秘书处初审通过后即正式进入全国初赛评审。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-indigo-700 shrink-0">
              待秘书处初审
            </span>
          </div>
        )}

        {auditStages.stageNumber === 7 && (
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>未晋级初赛 · 本次参赛流程已终止</span>
              </div>
              <p className="text-xs text-slate-600">
                {team.university} 管理员已完成本校晋级初赛名单申报，本队伍未在本次校内推荐晋级名单中，后续晋级与评审流程已终止。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-600 shrink-0">
              只能查看，流程终止
            </span>
          </div>
        )}

        {auditStages.stageNumber === 8 && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-indigo-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>秘书处初审已通过 · 当前处于「初赛评审中」阶段</span>
              </div>
              <p className="text-xs text-indigo-700">
                您的作品已通过秘书处初审并进入全国初赛专家评审池，正由评审专家进行多维度评审打分，请静候总决赛晋级名单公布。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-indigo-700 shrink-0">
              初赛评审中
            </span>
          </div>
        )}

        {auditStages.stageNumber === 9 && (
          <div className="p-5 rounded-xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-sm font-extrabold text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>
                  待秘书处初审 · 秘书处初审驳回（待高校重报）
                </span>
              </div>
              <p className="text-xs text-amber-800">
                当前所属高校晋级申报批次正在等待 {team.university} 管理员重新修改晋级名单并再次报送，选手端无需且不可修改作品信息。
              </p>
            </div>
            <span className="text-xs font-bold text-amber-800 bg-white px-3 py-1 rounded-lg border border-amber-300 inline-flex items-center gap-1 shrink-0">
              <Lock className="w-3.5 h-3.5" />
              <span>等待高校重报，队长不可修改</span>
            </span>
          </div>
        )}

        {auditStages.stageNumber === 10 && (
          <div className="p-5 rounded-xl bg-emerald-50 border-2 border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm sm:text-base font-extrabold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  {canModifyFinalistNow
                    ? '已晋级全国总决赛 · 作品补充修改通道开放中'
                    : '已晋级全国总决赛 · 作品补充修改已截止锁定'}
                </span>
              </div>
              <p className="text-xs text-emerald-800">
                {canModifyFinalistNow
                  ? `恭喜晋级全国总决赛！队长可在作品修改截止时间（${finalistDeadline}）前点击【补充修改】更新 4 类作品附件（作品名称、简介与核心创新点保持不变），提交后将生成新的提交编号与电子回执。`
                  : `恭喜晋级全国总决赛！当前已超过作品修改截止时间（${finalistDeadline}），作品信息与附件已最终锁定。`}
              </p>
            </div>
            {isCaptain && (
              canModifyFinalistNow ? (
                <button
                  type="button"
                  onClick={() => handleOpenFinalSupplementModal(team)}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>补充修改</span>
                </button>
              ) : (
                <span className="px-3.5 py-2 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                  <span>已截止修改</span>
                </span>
              )
            )}
          </div>
        )}

        {auditStages.stageNumber === 11 && (
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>止步初赛 · 本次参赛流程已结束</span>
              </div>
              <p className="text-xs text-slate-600">
                大赛秘书处已完成全国初赛评审与决赛晋级名单公布，本作品未入选全国总决赛，当前记录已归档为只读状态。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-600 shrink-0">
              只能查看，流程结束
            </span>
          </div>
        )}

        {/* 队员/指导教师待处理邀请操作条 */}
        {!isCaptain &&
          myMembership?.confirmStatus === 'pending' &&
          team.status === 'inviting' && (
            <div className="bg-amber-50/80 rounded-xl border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-amber-900">
                队长【{team.captainName}】邀请您作为「
                {myMembership.role === 'advisor' ? '指导教师' : '参赛队员'}
                」加入本作品赛队伍，请确认响应：
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDeclineReason('');
                    setDeclineModalTeam(team);
                  }}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold cursor-pointer"
                >
                  拒绝邀请
                </button>
                <button
                  type="button"
                  onClick={() => handleRespondInvite(team, 'accepted')}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  同意加入队伍
                </button>
              </div>
            </div>
          )}

        {/* 主体详情卡片（与防护赛统一外层卡片 + 三段式状态摘要头部） */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="bg-slate-50/70 border-b border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <TeamLogoAvatar logo={team.teamLogo} teamName={team.teamName} size="lg" />
              <div className="space-y-1.5">
                {/* 报名状态 + 高校审核 + 秘书处审核 三列对齐条（与防护赛一致） */}
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${auditStages.regDotClass}`} />
                    <span className={auditStages.regColorClass}>
                      报名状态：{auditStages.regStatusLabel}
                    </span>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span>高校审核：</span>
                    <AuditStageBadgeWithTooltip
                      status={auditStages.schoolStatus}
                      customLabel={auditStages.schoolBadgeLabel}
                      rejectReason={auditStages.schoolRejectReason}
                      stageLabel="高校审核"
                    />
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span>秘书处审核：</span>
                    <AuditStageBadgeWithTooltip
                      status={auditStages.secretariatStatus}
                      customLabel={auditStages.secretariatBadgeLabel}
                      stageLabel="秘书处审核"
                      hideRejectReason
                    />
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {team.teamName}
                </h3>

                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span>赛事：</span>
                    <strong className="text-slate-700">{team.competitionTitle}</strong>
                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                      作品赛
                    </span>
                  </span>
                  <span>·</span>
                  <span>
                    所属院校：<strong className="text-[#0369A1]">{team.university}</strong>
                  </span>
                  <span>·</span>
                  <span>
                    报名截止：
                    <strong className="font-mono-num text-slate-700">
                      {resolveRegEndTime(team.competitionId, team.university)}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    赛道方向：
                    <strong className="text-[#0284C7]">{formatWorksTrackLabel(team)}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <span className="text-[11px] text-slate-400 block">我的角色</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-extrabold text-slate-800 mt-0.5">
                {isCaptain
                  ? '队长（发起人）'
                  : myMembership?.role === 'advisor'
                  ? '指导教师'
                  : '参赛队员'}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-7">
            {/* 一、赛事与队伍基本信息 */}
            <section className="space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                <Award className="w-4 h-4 text-[#0284C7]" />
                <span>一、赛事与队伍基本信息</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs">
                <div>
                  <span className="text-slate-400 block mb-1">赛事名称</span>
                  <span className="font-bold text-slate-900">{team.competitionTitle}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">队伍名称</span>
                  <span className="font-bold text-slate-900">{team.teamName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">所属院校</span>
                  <span className="font-bold text-[#0369A1]">{team.university}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">发起队长</span>
                  <span className="font-bold text-slate-800">{team.captainName}</span>
                </div>
                <div className="sm:col-span-2 lg:col-span-3 pt-1 border-t border-slate-200/70">
                  <span className="text-slate-400 block mb-1">队伍简介</span>
                  <span className="text-slate-700 leading-relaxed">
                    {team.teamIntro || '暂未填写队伍简介'}
                  </span>
                </div>
              </div>
            </section>

            {/* 二、团队成员名单与证书打印顺序 */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0284C7]" />
                  <span>
                    二、团队成员名单与证书打印顺序（含队长共 {1 + team.members.length} 人）
                  </span>
                </h4>
                <span className="text-xs text-slate-500">{computeConfirmProgress(team)}</span>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/90 flex items-start gap-2 text-xs text-amber-900">
                <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>证书打印顺序说明：</strong>
                  队长固定排在第 1 位，其余参赛队员按 2~{1 + studentMembers.length}{' '}
                  依次排列；指导教师单独展示，不参与参赛队员排序。
                </span>
              </div>

              {/* 1. 参赛队员（队长排在第 1 位） */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-700">
                  1. 参赛队员（含队长共 {1 + studentMembers.length} 人）
                </div>

                {/* 队长卡片 */}
                <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/90 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col items-center gap-1 shrink-0 mt-0.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#0284C7] text-white text-[11px] font-mono-num font-bold">
                          1
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-100 text-[#0369A1] text-[10px] font-bold">
                          队长
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
                          <span>{team.captainName}</span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs font-semibold text-[#0369A1]">
                            {team.university}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 font-mono-num">
                          手机：{maskPhone(team.captainPhone)} | 邮箱：{maskEmail(team.captainEmail)}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 shrink-0">
                      已确认（发起人）
                    </span>
                  </div>
                  <div className="pt-2 border-t border-sky-200/70 text-xs text-slate-700 flex items-start gap-1.5">
                    <span className="text-slate-500 font-bold shrink-0">分工说明：</span>
                    <span>{team.captainDivisionDesc || '暂未填写'}</span>
                  </div>
                </div>

                {/* 队员卡片 */}
                {studentMembers.map((m, idx) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex flex-col items-center gap-1 shrink-0 mt-0.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[11px] font-mono-num font-bold">
                            {idx + 2}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                            队员
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
                            <span>{m.name}</span>
                            <span className="text-xs text-slate-400">·</span>
                            <span className="text-xs font-semibold text-slate-700">
                              {m.university}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 font-mono-num">
                            手机：{maskPhone(m.phone)} | 邮箱：{maskEmail(m.email)}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          m.confirmStatus === 'accepted'
                            ? 'text-emerald-700'
                            : m.confirmStatus === 'declined'
                            ? 'text-red-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {m.confirmStatus === 'accepted'
                          ? '已同意'
                          : m.confirmStatus === 'declined'
                          ? `已拒绝${m.declineReason ? `（${m.declineReason}）` : ''}`
                          : team.status === 'draft'
                          ? '拟邀请（待发通知）'
                          : '待确认'}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200/80 text-xs text-slate-700 flex items-start gap-1.5">
                      <span className="text-slate-500 font-bold shrink-0">分工说明：</span>
                      <span>{m.divisionDesc || '暂未填写'}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* 2. 指导教师（不参与成员排序） */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">
                  2. 指导教师（共 {advisorMembers.length} 人，不参与参赛队员排序）
                </div>
                {advisorMembers.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-400 text-center">
                    当前队伍暂未添加指导教师
                  </div>
                ) : (
                  <div className="space-y-2">
                    {advisorMembers.map((adv) => (
                      <div
                        key={adv.id}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="px-2 py-0.5 rounded bg-sky-100 text-[#0369A1] text-xs font-bold shrink-0">
                            指导教师
                          </span>
                          <div>
                            <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                              <span>{adv.name}</span>
                              <span className="text-xs text-slate-400">·</span>
                              <span className="text-xs font-semibold text-slate-700">
                                {adv.university}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 font-mono-num mt-0.5">
                              手机：{maskPhone(adv.phone)} | 邮箱：{maskEmail(adv.email)}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            adv.confirmStatus === 'accepted'
                              ? 'text-emerald-700'
                              : adv.confirmStatus === 'declined'
                              ? 'text-red-600'
                              : 'text-amber-600'
                          }`}
                        >
                          {adv.confirmStatus === 'accepted'
                            ? '已同意'
                            : adv.confirmStatus === 'declined'
                            ? `已拒绝${adv.declineReason ? `（${adv.declineReason}）` : ''}`
                            : team.status === 'draft'
                            ? '拟邀请（待发通知）'
                            : '待确认'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 三、赛道选择与作品核心信息 */}
            <section className="space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0284C7]" />
                <span>三、赛道选择与作品核心信息</span>
              </h4>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#0284C7] font-bold mb-0.5">作品名称</div>
                    <div className="text-sm sm:text-base font-extrabold text-slate-900">
                      {team.workTitle || '暂未填写作品名称'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-xs font-bold text-[#0369A1]">
                      {formatWorksTrackLabel(team)}
                    </span>
                    {team.trackType === '自由作品赛' && team.freeTrackKeyword?.primary && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
                        {team.freeTrackKeyword.primary} / {team.freeTrackKeyword.secondary || '—'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500">作品简介</div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                      {team.workSummary || '暂未填写作品简介'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500">核心创新点</div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                      {team.workInnovation || '暂未填写创新点'}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 四、作品文件与最新提交回执区 */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <FileArchive className="w-4 h-4 text-[#0284C7]" />
                  <span>四、作品文件与最新提交凭证（默认展示最新版本）</span>
                </h4>
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="text-slate-500">
                    当前版本：
                    <strong className="font-mono-num text-[#0284C7]">
                      {latestVersion || '草稿未发版'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setHistoryModalTeam(team)}
                    className="px-3 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0369A1] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>修改记录（{team.versions.length}）</span>
                  </button>
                </div>
              </div>

              {/* 最新版本提交编号、时间戳与电子回执卡片（队长与团队成员均可查看） */}
              {latestVerRec ? (
                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                    <div>
                      <span className="text-[11px] text-slate-500 block">最新作品提交编号</span>
                      <strong className="font-mono-num text-slate-900 text-xs sm:text-sm">
                        {latestVerRec.submissionCode || '—'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">最新提交时间戳</span>
                      <strong className="font-mono-num text-slate-900 text-xs sm:text-sm">
                        {latestVerRec.submittedAt}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">电子回执编号</span>
                      <strong className="font-mono-num text-[#0369A1] text-xs sm:text-sm">
                        {latestVerRec.receiptNo || '—'}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistoryModalTeam(team)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-sky-200 text-[#0284C7] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start lg:self-center"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>查看全部回执与修改记录</span>
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                  尚未正式提交审核，队长正式提交后将生成第 1 组作品提交编号、时间戳与电子回执。
                </div>
              )}

              {/* 4个附件槽位 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {WORKS_ATTACHMENT_SLOTS_META.map((slotMeta) => {
                  const slotFiles = team.attachments.filter((a) => a.slot === slotMeta.slot);
                  const SlotIcon =
                    slotMeta.slot === 'techDoc'
                      ? FileText
                      : slotMeta.slot === 'demoVideo'
                      ? Video
                      : slotMeta.slot === 'codePackage'
                      ? FileArchive
                      : Paperclip;
                  return (
                    <div
                      key={slotMeta.slot}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span className="flex items-center gap-1.5">
                          <SlotIcon className="w-3.5 h-3.5 text-[#0284C7]" />
                          <span>{slotMeta.label}</span>
                        </span>
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {slotFiles.length} 个文件
                        </span>
                      </div>
                      {slotFiles.length === 0 ? (
                        <div className="text-[11px] text-slate-400 py-2">暂未上传该类附件</div>
                      ) : (
                        <div className="space-y-1.5">
                          {slotFiles.map((f) => {
                            const previewCategory = getAttachmentPreviewCategory(f.name, f.ext);
                            const canPreview = previewCategory !== 'unsupported';
                            const isDocNewWin = previewCategory === 'document';
                            const previewMeta: PreviewableAttachmentMeta = {
                              name: f.name,
                              ext: f.ext,
                              sizeLabel: f.sizeLabel,
                              uploadedAt: f.uploadedAt,
                              fileUrl: f.fileUrl,
                              slotLabel: slotMeta.label,
                              teamName: team.teamName,
                              university: team.university,
                              workTitle: team.workTitle,
                              workSummary: team.workSummary,
                              workInnovation: team.workInnovation,
                              propositionDirection: team.propositionDirection,
                              kind: 'work_attachment',
                            };
                            return (
                              <div
                                key={f.id}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs"
                              >
                                {canPreview ? (
                                  <button
                                    type="button"
                                    onClick={() => handlePreviewAttachment(previewMeta)}
                                    title={isDocNewWin ? '点击在新窗口预览文档' : '点击打开弹窗预览'}
                                    className="truncate font-semibold text-slate-800 hover:text-[#0284C7] hover:underline text-left cursor-pointer"
                                  >
                                    {f.name}
                                  </button>
                                ) : (
                                  <span
                                    className="truncate font-semibold text-slate-800"
                                    title={f.name}
                                  >
                                    {f.name}
                                  </span>
                                )}
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[11px] font-mono-num text-slate-400">
                                    {f.sizeLabel}
                                  </span>
                                  {canPreview && (
                                    <button
                                      type="button"
                                      onClick={() => handlePreviewAttachment(previewMeta)}
                                      title={isDocNewWin ? '新窗口打开预览' : '打开弹窗预览'}
                                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-[#0284C7] text-slate-700 hover:text-white border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                    >
                                      {isDocNewWin ? (
                                        <ExternalLink className="w-3 h-3" />
                                      ) : (
                                        <Eye className="w-3 h-3" />
                                      )}
                                      <span>预览</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        {/* 底部动态操作区（严格对齐 11 阶段按钮策略与防护赛布局） */}
        {isCaptain && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            {auditStages.stageNumber === 1 && (
              <>
                <span className="text-xs text-slate-500">
                  当前队伍处于「组建中（草稿）」状态，可解散队伍或继续编辑后发出邀请。
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDisbandConfirmTeam(team)}
                    className="px-4 py-2 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>解散队伍</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditWorksTeam(team)}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>继续编辑</span>
                  </button>
                </div>
              </>
            )}

            {auditStages.stageNumber === 2 && (
              <>
                <span className="text-xs text-slate-500">
                  当前队伍处于「邀请中」状态，可解散队伍或前往编辑页面调整成员/作品后正式提交高校审核。
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDisbandConfirmTeam(team)}
                    className="px-4 py-2 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>解散队伍</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditWorksTeam(team)}
                    className="px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>编辑</span>
                  </button>
                </div>
              </>
            )}

            {auditStages.stageNumber === 5 && (
              <>
                <span className="text-xs text-red-600 font-semibold">
                  当前队伍已被高校审核驳回，可解散队伍或点击【修改并重新提交】完善材料后再次提交审核。
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDisbandConfirmTeam(team)}
                    className="px-4 py-2 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>解散队伍</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditWorksTeam(team)}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>修改并重新提交</span>
                  </button>
                </div>
              </>
            )}

            {auditStages.stageNumber === 10 && (
              <>
                <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>
                    {canModifyFinalistNow
                      ? `恭喜晋级全国总决赛！可在 ${finalistDeadline} 前点击【补充修改】更新作品附件。`
                      : `已超过作品修改截止时间（${finalistDeadline}），作品已最终锁定。`}
                  </span>
                </span>
                {canModifyFinalistNow ? (
                  <button
                    type="button"
                    onClick={() => handleOpenFinalSupplementModal(team)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>补充修改</span>
                  </button>
                ) : (
                  <span className="px-3.5 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 text-xs font-bold inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>已截止修改</span>
                  </span>
                )}
              </>
            )}

            {(auditStages.stageNumber === 3 ||
              auditStages.stageNumber === 4 ||
              auditStages.stageNumber === 6 ||
              auditStages.stageNumber === 8 ||
              auditStages.stageNumber === 9) && (
              <span className="text-xs font-bold text-amber-700 inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-amber-600" />
                <span>
                  {auditStages.stageNumber === 9
                    ? '当前批次正等待所属高校重新申报晋级名单，队伍与作品信息处于锁定状态（不可修改）。'
                    : '作品当前处于审核/评审流转中，页面仅提供查看，不可修改或解散队伍。'}
                </span>
              </span>
            )}

            {(auditStages.stageNumber === 7 || auditStages.stageNumber === 11) && (
              <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-slate-400" />
                <span>
                  当前队伍处于「{auditStages.regStatusLabel}」状态，参赛流程已终止，记录已归档为只读模式。
                </span>
              </span>
            )}
          </div>
        )}

        {renderSharedModals()}
      </div>
    );
  }

  // ============================================================================
  // 列表视图（二级 Tab：我发起的 | 我参与的 —— 与防护赛报名列表完全一致的 8 列表格排版）
  // ============================================================================
  const pendingParticipatedWorksCount = myParticipatedTeams.filter(
    (t) => findMyMembership(t)?.confirmStatus === 'pending' && t.status === 'inviting'
  ).length;

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-emerald-600 hover:text-emerald-900 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 二级 Tab：我发起的 | 我参与的（与防护赛报名保持完全一致的交互与样式） */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('created')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'created'
                ? 'bg-[#0284C7] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            我发起的（{myCreatedTeams.length}）
          </button>
          <button
            type="button"
            onClick={() => setSubTab('participated')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
              subTab === 'participated'
                ? 'bg-[#0284C7] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>我参与的（{myParticipatedTeams.length}）</span>
            {pendingParticipatedWorksCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-num ${
                  subTab === 'participated'
                    ? 'bg-white text-[#0284C7]'
                    : 'bg-red-500 text-white'
                }`}
              >
                {pendingParticipatedWorksCount}待处理
              </span>
            )}
          </button>
        </div>

        <span className="text-xs text-slate-400">当前展示：作品赛报名记录</span>
      </div>

      {subTab === 'created' ? (
        /* ------------------------------------------------------------------
           我发起的（队长视角 —— 已删除“赛道及作品”列，报名状态后新增“高校审核”与“秘书处审核”两列，8列与防护赛完全对齐）
           ------------------------------------------------------------------ */
        myCreatedTeams.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            您尚未作为队长发起任何作品赛报名，请前往「赛事目录 → 赛事详情页」点击【立即报名】创建队伍。
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3.5 px-4">赛事名称</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">报名截止时间</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">成员确认进度</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">报名状态</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">高校审核</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">秘书处审核</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm bg-white">
                {myCreatedTeams.map((team) => {
                  const auditStages = resolveWorksAuditStages(team);

                  return (
                    <tr key={team.id} className="hover:bg-sky-50/40 transition-colors">
                      {/* 1. 赛事名称 */}
                      <td className="py-3.5 px-4 align-middle max-w-xs xl:max-w-md 2xl:max-w-lg">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {team.competitionTitle}
                        </div>
                        <div className="mt-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border bg-indigo-50 text-indigo-700 border-indigo-200">
                            作品赛
                          </span>
                        </div>
                      </td>

                      {/* 2. 队伍名称 + LOGO + 简介 */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="flex items-center gap-2.5">
                          <TeamLogoAvatar
                            logo={team.teamLogo}
                            teamName={team.teamName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-extrabold text-slate-900 whitespace-nowrap">
                              {team.teamName}
                            </div>
                            {team.teamIntro ? (
                              <div
                                className="text-[11px] text-slate-500 max-w-[180px] xl:max-w-[260px] truncate mt-0.5"
                                title={team.teamIntro}
                              >
                                {team.teamIntro}
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                                更新于 {team.updatedAt}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 3. 报名截止时间 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap font-mono-num text-xs text-slate-600">
                        {resolveRegEndTime(team.competitionId, team.university)}
                      </td>

                      {/* 4. 成员确认进度 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <span className="font-mono-num text-xs font-bold text-slate-800">
                          {computeConfirmProgress(team)}
                        </span>
                      </td>

                      {/* 5. 报名状态 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 text-xs">
                          <span className={`w-2 h-2 rounded-full ${auditStages.regDotClass}`} />
                          <span className={auditStages.regColorClass}>
                            {auditStages.regStatusLabel}
                          </span>
                        </div>
                      </td>

                      {/* 6. 高校审核 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <AuditStageBadgeWithTooltip
                          status={auditStages.schoolStatus}
                          customLabel={auditStages.schoolBadgeLabel}
                          rejectReason={auditStages.schoolRejectReason}
                          stageLabel="高校审核"
                        />
                      </td>

                      {/* 7. 秘书处审核（前台列表不展示驳回说明小图标） */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <AuditStageBadgeWithTooltip
                          status={auditStages.secretariatStatus}
                          customLabel={auditStages.secretariatBadgeLabel}
                          stageLabel="秘书处审核"
                          hideRejectReason
                        />
                      </td>

                      {/* 8. 操作（严格对应 11 阶段按钮规范） */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        {team.status === 'draft' && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditWorksTeam(team)}
                              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                            >
                              继续编辑
                            </button>
                          </div>
                        )}

                        {team.status === 'inviting' && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditWorksTeam(team)}
                              className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer"
                            >
                              编辑
                            </button>
                          </div>
                        )}

                        {team.status === 'rejected' && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditWorksTeam(team)}
                              className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                            >
                              修改并重新提交
                            </button>
                          </div>
                        )}

                        {team.status === 'finalist' && (() => {
                          const rowCfg = getTeamWorksConfig(team.competitionId);
                          const rowDeadline = resolveFinalistModifyDeadline(rowCfg);
                          const rowCanModify = isBeforeFinalistModifyDeadline(rowCfg);
                          return (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedTeamId(team.id)}
                                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                              >
                                查看详情
                              </button>
                              {rowCanModify ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenFinalSupplementModal(team)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                                >
                                  补充修改
                                </button>
                              ) : (
                                <span
                                  title={`已超过作品修改截止时间（${rowDeadline}）`}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-400 text-xs font-bold inline-flex items-center gap-1 cursor-not-allowed"
                                >
                                  <Lock className="w-3 h-3" />
                                  <span>已截止修改</span>
                                </span>
                              )}
                            </div>
                          );
                        })()}

                        {team.status !== 'draft' &&
                          team.status !== 'inviting' &&
                          team.status !== 'rejected' &&
                          team.status !== 'finalist' && (
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* ------------------------------------------------------------------
           我参与的（队员/指导教师视角 —— 与防护赛“我参与的”表格列完全一致）
           ------------------------------------------------------------------ */
        myParticipatedTeams.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            暂无作为队员或指导教师受邀参与的作品赛队伍记录。
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3.5 px-4">赛事名称</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">报名截止时间</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">发起队长 / 所属院校</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">受邀角色</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">当前状态</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm bg-white">
                {myParticipatedTeams.map((team) => {
                  const auditStages = resolveWorksAuditStages(team);
                  const myMem = findMyMembership(team);
                  const isPendingInvite =
                    myMem?.confirmStatus === 'pending' && team.status === 'inviting';

                  return (
                    <tr
                      key={team.id}
                      onClick={() => setSelectedTeamId(team.id)}
                      className={`transition-colors cursor-pointer ${
                        isPendingInvite
                          ? 'bg-amber-50/40 hover:bg-amber-50/80'
                          : 'hover:bg-sky-50/40'
                      }`}
                    >
                      {/* 1. 赛事名称 */}
                      <td className="py-3.5 px-4 align-middle max-w-xs xl:max-w-sm">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {team.competitionTitle}
                        </div>
                        <div className="mt-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border bg-indigo-50 text-indigo-700 border-indigo-200">
                            作品赛
                          </span>
                        </div>
                      </td>

                      {/* 2. 队伍名称 */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="flex items-center gap-2.5">
                          <TeamLogoAvatar
                            logo={team.teamLogo}
                            teamName={team.teamName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-extrabold text-slate-900 whitespace-nowrap">
                              {team.teamName}
                            </div>
                            <div
                              className="text-[11px] text-slate-500 max-w-[200px] xl:max-w-[260px] truncate mt-0.5"
                              title={team.workTitle || team.teamIntro}
                            >
                              {team.workTitle || team.teamIntro || `更新于 ${team.updatedAt}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 3. 报名截止时间 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap font-mono-num text-xs text-slate-600">
                        {resolveRegEndTime(team.competitionId, team.university)}
                      </td>

                      {/* 4. 发起队长 / 所属院校 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <div className="text-xs font-bold text-slate-800">
                          {team.captainName}（{maskPhone(team.captainPhone)}）
                        </div>
                        <div className="text-xs text-[#0369A1] font-semibold mt-0.5">
                          {team.university}
                        </div>
                      </td>

                      {/* 5. 受邀角色 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap text-xs font-semibold text-slate-700">
                        {myMem?.role === 'advisor' ? '指导教师' : '参赛队员'}
                      </td>

                      {/* 6. 当前状态 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap text-xs">
                        {isPendingInvite ? (
                          <span className="font-extrabold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded">
                            ● 待处理邀请
                          </span>
                        ) : myMem?.confirmStatus === 'declined' ? (
                          <span className="font-bold text-red-600">● 已拒绝邀请</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${auditStages.regDotClass}`} />
                            <span className={auditStages.regColorClass}>
                              {auditStages.regStatusLabel}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* 7. 操作 */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTeamId(team.id);
                          }}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            isPendingInvite
                              ? 'bg-amber-500 hover:bg-amber-600 text-white'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {isPendingInvite ? '处理邀请' : '查看详情'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {renderSharedModals()}
    </div>
  );
};
