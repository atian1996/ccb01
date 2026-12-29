import React, { useState, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Search,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Award,
  FileText,
  FileSpreadsheet,
  ChevronDown,
  ArrowRight,
  X,
  ShieldCheck,
  Tag,
  Plus,
  Edit3,
  Upload,
  UserCheck,
  Building2,
  ExternalLink,
  Trash2,
  Eye,
  Download,
  Image as ImageIcon,
  Video,
  ZoomIn,
  ZoomOut,
  Sparkles,
  CheckSquare,
  Square,
  History,
} from 'lucide-react';
import {
  EXPERT_KEYWORD_TAXONOMY,
  EMPTY_KEYWORD_ROWS,
  formatExpertAffiliation,
  resolveExpertProfileSnapshots,
  resolveExpertAuditRecords,
  type ExpertCertCategory,
  type ExpertCertApplicationRecord,
  type AdminExpertCertTabStatus,
  type ExpertActiveReviewTask,
  type ExpertKeywordRow,
} from '../data/expertAndReviewData';
import type { WorksRegistrationConfig, WorksTeamRecord } from '../data/worksCompetitionData';
import {
  getAttachmentPreviewCategory,
  buildMockPreviewImageDataUrl,
  openDocumentPreviewInNewWindow,
  type PreviewableAttachmentMeta,
} from '../utils/attachmentPreview';
import {
  getEffectiveUserStatus,
  type PlatformDirectoryUser,
} from './TeamRegistrationSystem';
import type {
  InstitutionRecord,
  VerificationAttachmentItem,
} from './InstitutionAndContentManagement';
import {
  STANDARD_UNIVERSITIES,
  type AuditLogEntry,
} from './AuthAndUserCenter';
import {
  validateChineseIdCard18,
  maskIdCardNumber,
} from './AdminUserManagement';

function formatLocalTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

interface ExpertImportErrorItem {
  rowNumber: number;
  username: string;
  realName: string;
  phone: string;
  errorReason: string;
}

interface ExpertImportSummaryResult {
  successAddedCount: number;
  errors: ExpertImportErrorItem[];
  abortedDueToError: boolean;
}

interface AdminExpertCertificationManagementProps {
  expertCategory?: ExpertCertCategory;
  lockedUniversity?: string;
  records: ExpertCertApplicationRecord[];
  onChangeRecords: React.Dispatch<React.SetStateAction<ExpertCertApplicationRecord[]>>;
  worksTeams?: WorksTeamRecord[];
  worksConfigs?: WorksRegistrationConfig[];
  platformUsers?: PlatformDirectoryUser[];
  onUpdatePlatformUsers?: React.Dispatch<React.SetStateAction<PlatformDirectoryUser[]>>;
  institutions?: InstitutionRecord[];
  reviewerName: string;
  onApproveSyncExpert?: (record: ExpertCertApplicationRecord, isChangeApproval: boolean) => void;
  onRejectSyncExpert?: (
    record: ExpertCertApplicationRecord,
    reason: string,
    isChangeReject: boolean
  ) => void;
  onEditSyncExpert?: (record: ExpertCertApplicationRecord) => void;
  onDeleteSyncExpert?: (record: ExpertCertApplicationRecord) => void;
  onAddAuditLog?: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onToast?: (msg: string) => void;
}

const STATUS_TABS: { key: AdminExpertCertTabStatus; label: string }[] = [
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已通过（专家库）' },
  { key: 'rejected', label: '已驳回' },
];

export const AdminExpertCertificationManagement: React.FC<
  AdminExpertCertificationManagementProps
> = ({
  expertCategory = 'competition',
  lockedUniversity,
  records,
  onChangeRecords,
  worksTeams = [],
  worksConfigs = [],
  platformUsers = [],
  onUpdatePlatformUsers,
  institutions = [],
  reviewerName,
  onApproveSyncExpert,
  onRejectSyncExpert,
  onEditSyncExpert,
  onDeleteSyncExpert,
  onAddAuditLog,
  onToast,
}) => {
  const isSchoolExpertMode = expertCategory === 'school';
  const [activeTab, setActiveTab] = useState<AdminExpertCertTabStatus>('pending');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [filterOrg, setFilterOrg] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [selectedApprovedIds, setSelectedApprovedIds] = useState<string[]>([]);
  const [selectedSnapshotVersion, setSelectedSnapshotVersion] = useState<string | null>(null);

  useEffect(() => {
    setSearchKeyword('');
    setFilterSchool('');
    setFilterOrg('');
    setDateStart('');
    setDateEnd('');
    setSelectedApprovedIds([]);
    setInspectingRecord(null);
    setPreviewModalState(null);
    setExpertFormModalOpen(false);
    setRejectingRecord(null);
    setDeletingRecord(null);
    setExpertImportModalOpen(false);
  }, [expertCategory, lockedUniversity]);

  useEffect(() => {
    setSelectedApprovedIds([]);
  }, [activeTab]);

  // 查看详情 / 审核弹窗状态
  const [inspectingRecord, setInspectingRecord] = useState<ExpertCertApplicationRecord | null>(
    null
  );
  const [modalMode, setModalMode] = useState<'detail' | 'review'>('detail');
  const [previewModalState, setPreviewModalState] = useState<{
    kind: 'image' | 'video';
    mediaUrl?: string;
    meta: PreviewableAttachmentMeta;
  } | null>(null);
  const [previewZoom, setPreviewZoom] = useState<75 | 100 | 125 | 150>(100);
  const [reviewOpinion, setReviewOpinion] = useState('');
  const [opinionError, setOpinionError] = useState<string | null>(null);
  const [rejectingRecord, setRejectingRecord] = useState<ExpertCertApplicationRecord | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [rejectModalError, setRejectModalError] = useState<string | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<ExpertCertApplicationRecord | null>(null);

  // 新增专家（从已注册用户选择） / 编辑专家基本信息弹窗状态
  const [expertFormModalOpen, setExpertFormModalOpen] = useState(false);
  const [editingExpertRecord, setEditingExpertRecord] =
    useState<ExpertCertApplicationRecord | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userSearchKw, setUserSearchKw] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const [formSchoolOption, setFormSchoolOption] = useState('');
  const [schoolSearchKw, setSchoolSearchKw] = useState('');
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false);
  const [formOrganization, setFormOrganization] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formSpecialty, setFormSpecialty] = useState('');
  const [formBio, setFormBio] = useState('');
  const [formKeywordRows, setFormKeywordRows] = useState<ExpertKeywordRow[]>(EMPTY_KEYWORD_ROWS);
  const [formCustomKeywords, setFormCustomKeywords] = useState<string[]>([]);
  const [formCustomTagInput, setFormCustomTagInput] = useState('');
  const [formAttachments, setFormAttachments] = useState<VerificationAttachmentItem[]>([]);
  const [expertFormError, setExpertFormError] = useState<string | null>(null);

  // 批量导入专家弹窗状态
  const [expertImportModalOpen, setExpertImportModalOpen] = useState(false);
  const [expertImportFileName, setExpertImportFileName] = useState('');
  const [expertImportResult, setExpertImportResult] =
    useState<ExpertImportSummaryResult | null>(null);

  const [localToast, setLocalToast] = useState<string | null>(null);
  const notify = (msg: string) => {
    setLocalToast(msg);
    setTimeout(() => setLocalToast((prev) => (prev === msg ? null : prev)), 3800);
    if (onToast) onToast(msg);
  };

  // 可选院校池（启用状态的院校 + 标准院校库）
  const schoolOptionList = useMemo(() => {
    const enabledNames = institutions
      .filter((inst) => inst.platformStatus !== 'disabled')
      .map((inst) => inst.name);
    const merged = enabledNames.length > 0 ? [...enabledNames, ...STANDARD_UNIVERSITIES] : STANDARD_UNIVERSITIES;
    return Array.from(new Set(merged));
  }, [institutions]);

  const filteredSchoolOptions = useMemo(() => {
    const kw = schoolSearchKw.trim().toLowerCase();
    if (!kw) return schoolOptionList;
    return schoolOptionList.filter((s) => s.toLowerCase().includes(kw));
  }, [schoolOptionList, schoolSearchKw]);

  // 按当前菜单类别与高校管理员锁定院校进行数据作用域过滤
  const scopedRecords = useMemo(() => {
    return records.filter((r) => {
      if ((r.expertType || 'competition') !== expertCategory) return false;
      if (
        lockedUniversity &&
        r.schoolOption !== lockedUniversity &&
        r.pendingChangeData?.schoolOption !== lockedUniversity
      ) {
        return false;
      }
      return true;
    });
  }, [records, expertCategory, lockedUniversity]);

  // 判断已注册用户当前在对应专家类别中的状态
  const findExistingExpertRecordForUser = (user: PlatformDirectoryUser) => {
    const uname = (user.username || '').toLowerCase();
    return scopedRecords.find(
      (r) =>
        (uname && r.username.toLowerCase() === uname) ||
        (user.phone && r.phone && r.phone === user.phone)
    );
  };

  // 已注册正常状态用户列表（高校管理员仅可选本校用户，优先展示教师与普通用户）
  const selectableRegisteredUsers = useMemo(() => {
    return platformUsers
      .filter((u) => {
        if (u.isDeleted || getEffectiveUserStatus(u) !== '正常') return false;
        if (lockedUniversity && u.university !== lockedUniversity) return false;
        return true;
      })
      .sort((a, b) => {
        const scoreRole = (u: PlatformDirectoryUser) =>
          u.baseRole === '教师' ? 0 : u.baseRole === '普通用户' ? 1 : 2;
        return scoreRole(a) - scoreRole(b);
      });
  }, [platformUsers, lockedUniversity]);

  const filteredRegisteredUsers = useMemo(() => {
    const kw = userSearchKw.trim().toLowerCase();
    if (!kw) return selectableRegisteredUsers;
    return selectableRegisteredUsers.filter(
      (u) =>
        (u.realName || '').toLowerCase().includes(kw) ||
        (u.name || '').toLowerCase().includes(kw) ||
        (u.username || '').toLowerCase().includes(kw) ||
        (u.phone || '').toLowerCase().includes(kw) ||
        (u.email || '').toLowerCase().includes(kw) ||
        (u.university || '').toLowerCase().includes(kw)
    );
  }, [selectableRegisteredUsers, userSearchKw]);

  const selectedRegisteredUser = useMemo(
    () => platformUsers.find((u) => u.id === selectedUserId) || null,
    [platformUsers, selectedUserId]
  );

  // 自动统计各 Tab 数量
  const tabCounts = useMemo(() => {
    return {
      pending: scopedRecords.filter((r) => r.status === 'pending').length,
      approved: scopedRecords.filter((r) => r.status === 'approved').length,
      rejected: scopedRecords.filter((r) => r.status === 'rejected').length,
    };
  }, [scopedRecords]);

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
        const matchedCfg = worksConfigs.find((wc) => wc.eventId === compId);
        taskMap.set(key, {
          id: `live-${key}`,
          competitionId: compId,
          competitionName: val.compName,
          reviewRound: '校内评审',
          remainingCount: val.count,
          deadline: matchedCfg?.schoolReviewDeadline || matchedCfg?.regEndTime || '2026-12-10 23:59:59',
        });
      }
    });
    pendingPrelimByComp.forEach((val, compId) => {
      const key = `${compId}-初赛评审`;
      if (!taskMap.has(key)) {
        const matchedCfg = worksConfigs.find((wc) => wc.eventId === compId);
        taskMap.set(key, {
          id: `live-${key}`,
          competitionId: compId,
          competitionName: val.compName,
          reviewRound: '初赛评审',
          remainingCount: val.count,
          deadline: matchedCfg?.prelimReviewDeadline || matchedCfg?.regEndTime || '2026-12-25 23:59:59',
        });
      }
    });

    return Array.from(taskMap.values());
  };

  // 组合筛选
  const filteredRecords = useMemo(() => {
    return scopedRecords.filter((item) => {
      if (item.status !== activeTab) return false;

      if (searchKeyword.trim()) {
        const kw = searchKeyword.trim().toLowerCase();
        const matchName = item.realName.toLowerCase().includes(kw);
        const matchPhone = item.phone.toLowerCase().includes(kw);
        const matchUser = item.username.toLowerCase().includes(kw);
        if (!matchName && !matchPhone && !matchUser) return false;
      }

      if (filterSchool.trim()) {
        const schoolKw = filterSchool.trim().toLowerCase();
        const curSchool = (item.schoolOption || '').toLowerCase();
        const nextSchool = (item.pendingChangeData?.schoolOption || '').toLowerCase();
        if (!curSchool.includes(schoolKw) && !nextSchool.includes(schoolKw)) return false;
      }

      if (filterOrg.trim()) {
        const orgKw = filterOrg.trim().toLowerCase();
        const curOrg = (item.organization || '').toLowerCase();
        const nextOrg = (item.pendingChangeData?.organization || '').toLowerCase();
        if (!curOrg.includes(orgKw) && !nextOrg.includes(orgKw)) {
          return false;
        }
      }

      const submitDate = item.submittedAt.slice(0, 10);
      if (dateStart && submitDate < dateStart) return false;
      if (dateEnd && submitDate > dateEnd) return false;

      return true;
    });
  }, [
    scopedRecords,
    activeTab,
    searchKeyword,
    filterSchool,
    filterOrg,
    dateStart,
    dateEnd,
  ]);

  const handleResetFilters = () => {
    setSearchKeyword('');
    setFilterSchool('');
    setFilterOrg('');
    setDateStart('');
    setDateEnd('');
  };

  const handleOpenModal = (rec: ExpertCertApplicationRecord, mode: 'detail' | 'review') => {
    setInspectingRecord(rec);
    setModalMode(mode);
    setSelectedSnapshotVersion(null);
    setPreviewModalState(null);
    setReviewOpinion(rec.reviewComment || '');
    setOpinionError(null);
  };

  // 证明材料附件下载（实传文件直下；演示条目导出下载凭证）
  const handleDownloadExpertAttachment = (meta: PreviewableAttachmentMeta) => {
    if (
      meta.fileUrl &&
      (meta.fileUrl.startsWith('blob:') || meta.fileUrl.startsWith('data:'))
    ) {
      const link = document.createElement('a');
      link.href = meta.fileUrl;
      link.download = meta.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notify(`已开始下载附件：${meta.name}`);
      return;
    }
    const content = [
      `专家认证资质证明材料下载凭证`,
      meta.university ? `所属院校/单位：${meta.university}` : '',
      meta.teamName ? `关联专家：${meta.teamName}` : '',
      `文件名称：${meta.name}`,
      `文件大小：${meta.sizeLabel || '—'}`,
      `上传时间：${meta.uploadedAt || '—'}`,
    ]
      .filter(Boolean)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = meta.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`已开始下载附件：${meta.name}`);
  };

  // 统一附件预览入口：图片弹窗预览 / PDF与文档新窗口预览 / 视频弹窗预览
  const handlePreviewAttachment = (
    meta: PreviewableAttachmentMeta,
    rawUrl?: string
  ) => {
    const category = getAttachmentPreviewCategory(meta.name, meta.ext);
    if (category === 'image') {
      setPreviewZoom(100);
      setPreviewModalState({
        kind: 'image',
        mediaUrl: rawUrl || meta.fileUrl || buildMockPreviewImageDataUrl(meta),
        meta,
      });
      return;
    }
    if (category === 'document') {
      openDocumentPreviewInNewWindow(meta);
      notify(`已在新窗口打开预览：${meta.name}`);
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
    notify('当前附件格式暂不支持在线预览，请点击【下载】到本地查看。');
  };

  // 审核通过并生效（支持详情弹窗审核与列表快捷通过）
  const applyApproveRecord = (target: ExpertCertApplicationRecord, opinionText?: string) => {
    const nowTime = formatLocalTimestamp();
    const hasPendingChange = Boolean(target.pendingChangeData);
    const comment =
      (opinionText || '').trim() ||
      (hasPendingChange ? '资料变更核验通过并正式生效' : '资质核验通过，纳入评审专家库');
    const prevSnapshots = resolveExpertProfileSnapshots(target);
    const prevAudits = resolveExpertAuditRecords(target);

    let updatedRecord: ExpertCertApplicationRecord;
    if (hasPendingChange && target.pendingChangeData) {
      const nextData = target.pendingChangeData;
      const pendingSnap = prevSnapshots.find((s) => s.status === 'pending_review');
      const targetVerCode = pendingSnap?.versionCode || `V${prevSnapshots.length + 1}.0`;
      const nextSnapshots = prevSnapshots.map((s) => {
        if (s.status === 'active') {
          return { ...s, status: 'history' as const };
        }
        if (s.status === 'pending_review') {
          return {
            ...s,
            status: 'active' as const,
            reviewedAt: nowTime,
            reviewer: reviewerName,
            reviewComment: comment,
          };
        }
        return s;
      });
      const nextAudits = [
        ...prevAudits,
        {
          id: `${target.id}-aud-app-${Date.now()}`,
          time: nowTime,
          operator: reviewerName,
          action: '资料变更审核通过',
          result: 'approved' as const,
          comment,
          versionCode: targetVerCode,
        },
      ];
      updatedRecord = {
        ...target,
        status: 'approved',
        usageStatus: target.usageStatus || 'active',
        schoolOption: nextData.schoolOption,
        organization: nextData.organization,
        position: nextData.position,
        specialty: nextData.specialty,
        bio: nextData.bio,
        attachments:
          nextData.attachments && nextData.attachments.length > 0
            ? nextData.attachments
            : target.attachments,
        pendingChangeData: undefined,
        reviewedAt: nowTime,
        reviewer: reviewerName,
        reviewComment: comment,
        profileSnapshots: nextSnapshots,
        auditRecords: nextAudits,
      };
    } else {
      const nextSnapshots = prevSnapshots.map((s, idx) =>
        idx === prevSnapshots.length - 1
          ? {
              ...s,
              status: 'active' as const,
              reviewedAt: nowTime,
              reviewer: reviewerName,
              reviewComment: comment,
            }
          : s
      );
      const nextAudits = [
        ...prevAudits,
        {
          id: `${target.id}-aud-app-${Date.now()}`,
          time: nowTime,
          operator: reviewerName,
          action: '专家认证审核通过',
          result: 'approved' as const,
          comment,
          versionCode: nextSnapshots[nextSnapshots.length - 1]?.versionCode || 'V1.0',
        },
      ];
      updatedRecord = {
        ...target,
        status: 'approved',
        usageStatus: target.usageStatus || 'active',
        reviewedAt: nowTime,
        reviewer: reviewerName,
        reviewComment: comment,
        profileSnapshots: nextSnapshots,
        auditRecords: nextAudits,
      };
    }

    onChangeRecords((prev) =>
      prev.map((item) => (item.id === target.id ? updatedRecord : item))
    );
    if (onApproveSyncExpert) {
      onApproveSyncExpert(updatedRecord, hasPendingChange);
    }
    if (inspectingRecord?.id === target.id) {
      setInspectingRecord(null);
    }
    notify(
      hasPendingChange
        ? `已审核通过【${updatedRecord.realName}】的专家资料变更申请并同步生效！`
        : `已审核通过【${updatedRecord.realName}】的专家认证申请，正式纳入评审专家库！`
    );
  };

  const handleApprove = () => {
    if (!inspectingRecord) return;
    applyApproveRecord(inspectingRecord, reviewOpinion);
  };

  // 执行驳回
  const applyRejectRecord = (target: ExpertCertApplicationRecord, reasonText: string) => {
    const nowTime = formatLocalTimestamp();
    const reason = reasonText.trim();
    const hasPendingChange = Boolean(target.pendingChangeData);
    const prevSnapshots = resolveExpertProfileSnapshots(target);
    const prevAudits = resolveExpertAuditRecords(target);
    const pendingSnap = prevSnapshots.find((s) => s.status === 'pending_review');
    const targetVerCode = pendingSnap?.versionCode || prevSnapshots[prevSnapshots.length - 1]?.versionCode || 'V1.0';
    const nextSnapshots = prevSnapshots.map((s) =>
      s.status === 'pending_review' || (!hasPendingChange && s.versionCode === targetVerCode)
        ? {
            ...s,
            status: 'rejected' as const,
            reviewedAt: nowTime,
            reviewer: reviewerName,
            reviewComment: reason,
          }
        : s
    );
    const nextAudits = [
      ...prevAudits,
      {
        id: `${target.id}-aud-rej-${Date.now()}`,
        time: nowTime,
        operator: reviewerName,
        action: hasPendingChange ? '资料变更审核驳回' : '专家认证审核驳回',
        result: 'rejected' as const,
        comment: reason,
        versionCode: targetVerCode,
      },
    ];

    const updatedRecord: ExpertCertApplicationRecord = hasPendingChange
      ? {
          ...target,
          status: 'approved',
          pendingChangeData: undefined,
          reviewedAt: nowTime,
          reviewer: reviewerName,
          reviewComment: `资料变更已驳回：${reason}`,
          profileSnapshots: nextSnapshots,
          auditRecords: nextAudits,
        }
      : {
          ...target,
          status: 'rejected',
          pendingChangeData: undefined,
          reviewedAt: nowTime,
          reviewer: reviewerName,
          reviewComment: reason,
          profileSnapshots: nextSnapshots,
          auditRecords: nextAudits,
        };

    onChangeRecords((prev) =>
      prev.map((item) => (item.id === target.id ? updatedRecord : item))
    );
    if (onRejectSyncExpert) {
      onRejectSyncExpert(updatedRecord, reason, hasPendingChange);
    }
    if (inspectingRecord?.id === target.id) {
      setInspectingRecord(null);
    }
    notify(
      hasPendingChange
        ? `已驳回【${updatedRecord.realName}】的资料变更申请，原已认证专家信息继续保持有效。`
        : `已驳回【${updatedRecord.realName}】的专家认证申请。`
    );
  };

  // 详情/审核弹窗内驳回
  const handleReject = () => {
    if (!inspectingRecord) return;
    if (!reviewOpinion.trim()) {
      setOpinionError('驳回时必须填写具体的审核意见 / 驳回原因，该原因将同步反馈给申请人。');
      return;
    }
    applyRejectRecord(inspectingRecord, reviewOpinion);
  };

  // 列表快捷打开驳回弹窗
  const handleOpenRejectModal = (rec: ExpertCertApplicationRecord) => {
    setRejectingRecord(rec);
    setRejectReasonInput('');
    setRejectModalError(null);
  };

  const handleConfirmRejectModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingRecord) return;
    if (!rejectReasonInput.trim()) {
      setRejectModalError('驳回时必须填写具体的驳回原因，该原因将同步反馈给申请人。');
      return;
    }
    const target = rejectingRecord;
    const reason = rejectReasonInput.trim();
    setRejectingRecord(null);
    setRejectReasonInput('');
    setRejectModalError(null);
    applyRejectRecord(target, reason);
  };

  const handleConfirmDeleteRecord = () => {
    if (!deletingRecord) return;
    const target = deletingRecord;
    onChangeRecords((prev) => prev.filter((item) => item.id !== target.id));
    if (inspectingRecord?.id === target.id) {
      setInspectingRecord(null);
    }
    if (onDeleteSyncExpert) {
      onDeleteSyncExpert(target);
    }
    setDeletingRecord(null);
    notify(`已删除【${target.realName}】的${isSchoolExpertMode ? '高校专家' : '大赛专家'}认证记录！`);
  };

  // 选择已注册用户后自动带入其基础信息到专家基本信息表单
  const handleSelectRegisteredUser = (u: PlatformDirectoryUser) => {
    setSelectedUserId(u.id);
    setUserSearchKw('');
    setUserDropdownOpen(false);
    setExpertFormError(null);

    const rawUniv = (u.university || '').trim();
    const isKnownSchool =
      rawUniv &&
      rawUniv !== '未绑定院校' &&
      rawUniv !== '大赛组委会秘书处' &&
      schoolOptionList.includes(rawUniv);
    if (isKnownSchool) {
      setFormSchoolOption(rawUniv);
      setSchoolSearchKw(rawUniv);
      setFormOrganization(u.majorOrDept || '');
    } else {
      setFormSchoolOption('');
      setSchoolSearchKw('');
      setFormOrganization(rawUniv && rawUniv !== '未绑定院校' ? rawUniv : u.majorOrDept || '');
    }

    if (u.name.includes('副教授')) {
      setFormPosition('副教授');
    } else if (u.name.includes('教授')) {
      setFormPosition('教授');
    } else {
      setFormPosition('');
    }
  };

  // 打开【新增专家】弹窗
  const handleOpenAddExpertModal = () => {
    setEditingExpertRecord(null);
    setSelectedUserId('');
    setUserSearchKw('');
    setUserDropdownOpen(false);
    setFormSchoolOption(lockedUniversity || '');
    setSchoolSearchKw(lockedUniversity || '');
    setSchoolDropdownOpen(false);
    setFormOrganization('');
    setFormPosition('');
    setFormSpecialty('');
    setFormBio('');
    setFormKeywordRows(EMPTY_KEYWORD_ROWS());
    setFormCustomKeywords([]);
    setFormCustomTagInput('');
    setFormAttachments([]);
    setExpertFormError(null);
    setExpertFormModalOpen(true);
  };

  // 打开【编辑专家基本信息】弹窗
  const handleOpenEditExpertModal = (rec: ExpertCertApplicationRecord) => {
    const sourceData =
      rec.status === 'pending' && rec.pendingChangeData ? rec.pendingChangeData : rec;
    setEditingExpertRecord(rec);
    const matchedUser = platformUsers.find(
      (u) =>
        (u.username || '').toLowerCase() === rec.username.toLowerCase() ||
        (rec.phone && u.phone === rec.phone)
    );
    setSelectedUserId(matchedUser?.id || '');
    setUserSearchKw('');
    setUserDropdownOpen(false);
    const normalizedSchool =
      sourceData.schoolOption && sourceData.schoolOption !== '其他'
        ? sourceData.schoolOption
        : '';
    setFormSchoolOption(normalizedSchool);
    setSchoolSearchKw(normalizedSchool);
    setSchoolDropdownOpen(false);
    setFormOrganization(sourceData.organization || '');
    setFormPosition(sourceData.position || '');
    setFormSpecialty(sourceData.specialty || '');
    setFormBio(sourceData.bio || '');
    const paddedRows = [...(rec.keywordRows || [])];
    while (paddedRows.length < 5) paddedRows.push({ primary: '', secondary: '' });
    setFormKeywordRows(paddedRows.slice(0, 5));
    setFormCustomKeywords([...(rec.customKeywords || [])]);
    setFormCustomTagInput('');
    setFormAttachments([...(sourceData.attachments || rec.attachments || [])]);
    setExpertFormError(null);
    setExpertFormModalOpen(true);
  };

  const handleUploadExpertFormFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remain = 10 - formAttachments.length;
    if (remain <= 0) {
      setExpertFormError('证明材料最多支持上传 10 个附件，请先移除部分文件后再上传。');
      e.target.value = '';
      return;
    }
    const added: VerificationAttachmentItem[] = [];
    for (let i = 0; i < Math.min(files.length, remain); i += 1) {
      const f = files[i];
      const ext = f.name.split('.').pop()?.toLowerCase() || 'file';
      const sizeStr =
        f.size >= 1024 * 1024
          ? `${(f.size / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(f.size / 1024))} KB`;
      added.push({
        id: `adm-exp-att-${Date.now()}-${i}`,
        name: f.name,
        url: URL.createObjectURL(f),
        size: sizeStr,
        fileType: ext,
      });
    }
    setFormAttachments((prev) => [...prev, ...added]);
    setExpertFormError(null);
    e.target.value = '';
  };

  const handleAddDemoExpertAttachment = () => {
    if (formAttachments.length >= 10) return;
    const samples = [
      '评审专家资格聘任书.pdf',
      '专业技术职务任职证书扫描件.jpg',
      '单位专家推荐备案表（盖章）.pdf',
    ];
    const name = samples[formAttachments.length % samples.length];
    const ext = name.split('.').pop()?.toLowerCase() || 'pdf';
    setFormAttachments((prev) => [
      ...prev,
      {
        id: `adm-exp-demo-${Date.now()}`,
        name: `${formAttachments.length + 1}_${name}`,
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '1.35 MB',
        fileType: ext,
      },
    ]);
  };

  const handleAddFormCustomKeyword = () => {
    const clean = formCustomTagInput.trim();
    if (!clean) return;
    if (formCustomKeywords.length >= 5) {
      setExpertFormError('自定义研究方向标签最多支持添加 5 个。');
      return;
    }
    if (!formCustomKeywords.includes(clean)) {
      setFormCustomKeywords((prev) => [...prev, clean]);
    }
    setFormCustomTagInput('');
    setExpertFormError(null);
  };

  // 保存新增专家或编辑专家基本信息
  const handleSaveExpertForm = (e: React.FormEvent) => {
    e.preventDefault();
    setExpertFormError(null);

    if (!editingExpertRecord && !selectedRegisteredUser) {
      setExpertFormError('请先从已注册用户列表中搜索并选择要设为专家的用户。');
      return;
    }
    if (!formSchoolOption.trim()) {
      setExpertFormError('请选择所属院校。');
      return;
    }
    if (!formOrganization.trim()) {
      setExpertFormError('请填写所在单位（如院系/实验室/企业/科研院所）。');
      return;
    }
    if (!formPosition.trim()) {
      setExpertFormError('请填写职位信息（如：教授 / 博士生导师 / 首席安全科学家）。');
      return;
    }
    if (!formSpecialty.trim()) {
      setExpertFormError('请填写专业领域（限 20 字以内）。');
      return;
    }
    if (formSpecialty.trim().length > 20) {
      setExpertFormError('专业领域字数不能超过 20 字。');
      return;
    }
    if (!formBio.trim()) {
      setExpertFormError('请填写专家简介（限 500 字以内）。');
      return;
    }
    if (formBio.trim().length > 500) {
      setExpertFormError('专家简介字数不能超过 500 字。');
      return;
    }

    const nowTime = formatLocalTimestamp();
    const normalizedRows: ExpertKeywordRow[] = formKeywordRows.map((r) => ({
      primary: r.primary.trim(),
      secondary: r.primary.trim() ? r.secondary.trim() : '',
    }));

    if (editingExpertRecord) {
      const updatedRecord: ExpertCertApplicationRecord = {
        ...editingExpertRecord,
        schoolOption: formSchoolOption.trim(),
        organization: formOrganization.trim(),
        position: formPosition.trim(),
        specialty: formSpecialty.trim(),
        bio: formBio.trim(),
        attachments: formAttachments,
        keywordRows: normalizedRows,
        customKeywords: formCustomKeywords,
        pendingChangeData:
          editingExpertRecord.status === 'pending' && editingExpertRecord.pendingChangeData
            ? {
                schoolOption: formSchoolOption.trim(),
                organization: formOrganization.trim(),
                position: formPosition.trim(),
                specialty: formSpecialty.trim(),
                bio: formBio.trim(),
                attachments: formAttachments,
              }
            : editingExpertRecord.pendingChangeData,
      };

      onChangeRecords((prev) =>
        prev.map((item) => (item.id === editingExpertRecord.id ? updatedRecord : item))
      );
      if (inspectingRecord?.id === editingExpertRecord.id) {
        setInspectingRecord(updatedRecord);
      }
      if (onEditSyncExpert) {
        onEditSyncExpert(updatedRecord);
      }
      setExpertFormModalOpen(false);
      notify(`已保存专家【${updatedRecord.realName}】的基本信息修改！`);
      return;
    }

    if (selectedRegisteredUser) {
      const existing = findExistingExpertRecordForUser(selectedRegisteredUser);
      if (existing && (existing.status === 'approved' || existing.status === 'pending')) {
        setExpertFormError(
          `用户【${selectedRegisteredUser.realName || selectedRegisteredUser.name}】当前已有${
            existing.status === 'approved' ? '已通过' : '待审核'
          }的专家认证记录，请勿重复添加。`
        );
        return;
      }

      const resolvedUsername = selectedRegisteredUser.username || selectedRegisteredUser.id;
      const cleanRealName =
        selectedRegisteredUser.realName &&
        selectedRegisteredUser.realName.trim() &&
        selectedRegisteredUser.realName !== '-'
          ? selectedRegisteredUser.realName.trim()
          : selectedRegisteredUser.name.replace(/（.*?）/g, '').trim();
      const newRecord: ExpertCertApplicationRecord = {
        id: `exp-cert-${expertCategory}-${Date.now()}`,
        expertType: expertCategory,
        username: resolvedUsername,
        realName: cleanRealName,
        phone: selectedRegisteredUser.phone || '',
        email: selectedRegisteredUser.email || '',
        status: 'approved',
        schoolOption: (lockedUniversity || formSchoolOption).trim(),
        organization: formOrganization.trim(),
        position: formPosition.trim(),
        specialty: formSpecialty.trim(),
        bio: formBio.trim(),
        attachments: formAttachments,
        keywordRows: normalizedRows,
        customKeywords: formCustomKeywords,
        submittedAt: nowTime,
        reviewedAt: nowTime,
        reviewer: reviewerName,
        reviewComment: '后台管理员从已注册用户直接录入并设为认证专家',
        activeTasks: existing?.activeTasks || [],
        historicalSnapshots: [],
      };

      onChangeRecords((prev) => [
        newRecord,
        ...prev.filter((r) => !(existing && r.id === existing.id)),
      ]);
      if (onApproveSyncExpert) {
        onApproveSyncExpert(newRecord, false);
      }
      setActiveTab('approved');
      setExpertFormModalOpen(false);
      notify(
        `已成功将【${newRecord.realName}（@${newRecord.username}）】设为评审专家并保存基本信息，已纳入“已通过（专家库）”！`
      );
    }
  };

  // ============================================================================
  // 下载模板与批量导入专家逻辑
  // ============================================================================

  const EXPERT_TEMPLATE_HEADERS = [
    '*用户名',
    '*密码',
    '真实姓名',
    '身份证号',
    '手机号',
    '邮箱',
    '*所属院校',
    '*所在单位',
    '*职位',
    '*专业领域',
    '*专家简介',
  ];

  const handleDownloadExpertTemplate = () => {
    const wb = XLSX.utils.book_new();
    const defaultSchoolA = lockedUniversity || '北京航空航天大学';
    const defaultSchoolB = lockedUniversity || '清华大学';

    const sampleRows = [
      EXPERT_TEMPLATE_HEADERS,
      [
        'exp_liwei2026',
        'Exp2026Pass',
        '李伟',
        '110108198004152316',
        '13910228801',
        'liwei_exp@buaa.edu.cn',
        defaultSchoolA,
        '网络空间安全学院 · 漏洞分析实验室',
        '教授 / 博士生导师',
        '二进制漏洞与大模型安全',
        '长期从事二进制漏洞挖掘、智能 fuzzing 与大模型安全评测研究，多次担任国家级网安赛事评审专家。',
      ],
      [
        'exp_zhoumin2026',
        'Exp2026Pass',
        '',
        '',
        '',
        '',
        defaultSchoolB,
        '可信网络与系统研究所',
        '首席安全架构师',
        '云原生与零信任安全',
        '专注于云原生安全架构、容器逃逸防护及零信任网关研发，拥有十年以上关键基础设施安全评估经验。',
      ],
    ];

    const wsData = XLSX.utils.aoa_to_sheet(sampleRows);
    wsData['!cols'] = [
      { wch: 18 },
      { wch: 15 },
      { wch: 12 },
      { wch: 22 },
      { wch: 15 },
      { wch: 24 },
      { wch: 22 },
      { wch: 28 },
      { wch: 20 },
      { wch: 22 },
      { wch: 46 },
    ];
    XLSX.utils.book_append_sheet(wb, wsData, '专家导入数据');

    const instructionRows = [
      ['字段名称', '是否必填', '格式规范与重复性校验说明'],
      ['*用户名', '必填', '3-24位字母、数字或下划线；严禁与平台已有用户或表内重复（重复将导致导入失败）'],
      ['*密码', '必填', '6-24位字符，建议包含字母与数字'],
      ['真实姓名', '选填（非必填）', '可留空；若填写，长度需在 2-20 个字符之间'],
      ['身份证号', '选填（非必填）', '可留空；若填写，须为18位有效二代身份证号，严禁与平台已有用户或表内重复'],
      ['手机号', '选填（非必填）', '可留空；若填写，须为11位有效中国大陆手机号（13-19开头），严禁与平台已有用户或表内重复'],
      ['邮箱', '选填（非必填）', '可留空；若填写，须为标准电子邮箱格式，严禁与平台已有用户或表内重复'],
      [
        '*所属院校',
        '必填',
        lockedUniversity
          ? `必须填写当前高校管理员所属院校全称：${lockedUniversity}`
          : '必须存在于系统【院校管理】或标准院校库中（如：北京航空航天大学、清华大学等）',
      ],
      ['*所在单位', '必填', '专家所在的院系、实验室、企业或科研院所名称（限 60 字以内）'],
      ['*职位', '必填', '专家当前担任的职位信息，如：教授 / 博士生导师 / 首席安全架构师（限 40 字以内）'],
      ['*专业领域', '必填', '限 20 字以内，如：大模型安全与漏洞挖掘'],
      ['*专家简介', '必填', '限 500 字以内，简述学术背景、研究成果及评审经历'],
    ];
    const wsDesc = XLSX.utils.aoa_to_sheet(instructionRows);
    wsDesc['!cols'] = [{ wch: 16 }, { wch: 16 }, { wch: 78 }];
    XLSX.utils.book_append_sheet(wb, wsDesc, '填写说明');

    const fileName = isSchoolExpertMode ? '高校专家导入模板.xlsx' : '大赛专家导入模板.xlsx';
    XLSX.writeFile(wb, fileName);
    notify(`已下载《${fileName}》（含“专家导入数据”与“填写说明”双工作表）`);
  };

  const validateAndProcessExpertImportRows = (
    rawRows: Record<string, unknown>[],
    sourceName: string
  ) => {
    setExpertImportFileName(sourceName);

    if (!rawRows || rawRows.length === 0) {
      setExpertImportResult({
        successAddedCount: 0,
        errors: [
          {
            rowNumber: 1,
            username: '-',
            realName: '-',
            phone: '-',
            errorReason: 'Excel 文件中未检测到有效数据行，请下载标准导入模板后填写',
          },
        ],
        abortedDueToError: true,
      });
      return;
    }

    const firstRowKeys = Object.keys(rawRows[0]);
    const requiredKeys = ['用户名', '密码', '所属院校', '所在单位', '职位', '专业领域', '专家简介'];
    const missingHeaders = requiredKeys.filter(
      (k) => !firstRowKeys.includes(`*${k}`) && !firstRowKeys.includes(k)
    );
    if (missingHeaders.length > 0) {
      setExpertImportResult({
        successAddedCount: 0,
        errors: [
          {
            rowNumber: 1,
            username: '-',
            realName: '-',
            phone: '-',
            errorReason: `模板表头不匹配，缺少必填列：${missingHeaders.join('、')}`,
          },
        ],
        abortedDueToError: true,
      });
      return;
    }

    const activeUsers = platformUsers.filter((u) => !u.isDeleted);
    const errors: ExpertImportErrorItem[] = [];
    const validNewUsers: PlatformDirectoryUser[] = [];
    const validNewExpertRecords: ExpertCertApplicationRecord[] = [];

    const seenUsernamesInExcel = new Set<string>();
    const seenIdNumbersInExcel = new Set<string>();
    const seenPhonesInExcel = new Set<string>();
    const seenEmailsInExcel = new Set<string>();

    const nowTime = formatLocalTimestamp();
    const getCell = (row: Record<string, unknown>, key: string) =>
      String(row[`*${key}`] ?? row[key] ?? '').trim();

    rawRows.forEach((row, index) => {
      const excelRowNumber = index + 2;
      const username = getCell(row, '用户名');
      const password = getCell(row, '密码');
      const realName = getCell(row, '真实姓名');
      const idNumberRaw = getCell(row, '身份证号');
      const idNumber = idNumberRaw ? idNumberRaw.toUpperCase() : '';
      const phone = getCell(row, '手机号');
      const email = getCell(row, '邮箱');
      const schoolOption = getCell(row, '所属院校');
      const organization = getCell(row, '所在单位');
      const position = getCell(row, '职位');
      const specialty = getCell(row, '专业领域');
      const bio = getCell(row, '专家简介');

      const rowReasons: string[] = [];

      // 1. 必填项校验（真实姓名、身份证号、手机号、邮箱非必填，其余必填）
      if (!username) rowReasons.push('用户名不能为空');
      if (!password) rowReasons.push('密码不能为空');
      if (!schoolOption) rowReasons.push('所属院校不能为空');
      if (!organization) rowReasons.push('所在单位不能为空');
      if (!position) rowReasons.push('职位不能为空');
      if (!specialty) rowReasons.push('专业领域不能为空');
      if (!bio) rowReasons.push('专家简介不能为空');

      // 2. 字段格式校验（与平台内字段格式保持一致）
      if (username && !/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
        rowReasons.push('用户名格式错误（需为 3-24 位字母、数字或下划线）');
      }
      if (password && (password.length < 6 || password.length > 24)) {
        rowReasons.push('密码长度需在 6-24 位之间');
      }
      if (realName && (realName.length < 2 || realName.length > 20)) {
        rowReasons.push('真实姓名长度需在 2-20 个字符之间');
      }
      if (idNumber) {
        const idCheck = validateChineseIdCard18(idNumber);
        if (!idCheck.valid) {
          rowReasons.push('身份证号格式不正确（须为 18 位有效二代身份证号）');
        }
      }
      if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
        rowReasons.push('手机号格式不正确（请输入有效的 11 位中国大陆手机号）');
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        rowReasons.push('邮箱格式不正确');
      }
      if (schoolOption) {
        if (lockedUniversity && schoolOption !== lockedUniversity) {
          rowReasons.push(
            `当前高校管理员仅可导入本校（${lockedUniversity}）专家，“${schoolOption}”不在权限范围内`
          );
        } else if (!schoolOptionList.includes(schoolOption)) {
          rowReasons.push(`所属院校“${schoolOption}”在系统标准院校库中不存在`);
        }
      }
      if (organization && organization.length > 60) {
        rowReasons.push('所在单位字数不能超过 60 字');
      }
      if (position && position.length > 40) {
        rowReasons.push('职位字数不能超过 40 字');
      }
      if (specialty && specialty.length > 20) {
        rowReasons.push('专业领域字数不能超过 20 字');
      }
      if (bio && bio.length > 500) {
        rowReasons.push('专家简介字数不能超过 500 字');
      }

      // 3. 表内重复性校验
      if (username) {
        const uLower = username.toLowerCase();
        if (seenUsernamesInExcel.has(uLower)) {
          rowReasons.push(`Excel 表内用户名“${username}”重复`);
        }
        seenUsernamesInExcel.add(uLower);
      }
      if (idNumber) {
        if (seenIdNumbersInExcel.has(idNumber)) {
          rowReasons.push(`Excel 表内身份证号“${maskIdCardNumber(idNumber)}”重复`);
        }
        seenIdNumbersInExcel.add(idNumber);
      }
      if (phone) {
        if (seenPhonesInExcel.has(phone)) {
          rowReasons.push(`Excel 表内手机号“${phone}”重复`);
        }
        seenPhonesInExcel.add(phone);
      }
      if (email) {
        const eLower = email.toLowerCase();
        if (seenEmailsInExcel.has(eLower)) {
          rowReasons.push(`Excel 表内邮箱“${email}”重复`);
        }
        seenEmailsInExcel.add(eLower);
      }

      // 4. 与已有用户重复性校验（用户名、身份证号、手机号、邮箱任一重复即导入失败并提示）
      if (
        username &&
        (activeUsers.some((u) => (u.username || '').toLowerCase() === username.toLowerCase()) ||
          records.some((r) => r.username.toLowerCase() === username.toLowerCase()))
      ) {
        rowReasons.push(`用户名“${username}”与系统已有用户重复`);
      }
      if (
        idNumber &&
        activeUsers.some((u) => (u.idNumber || '').trim().toUpperCase() === idNumber)
      ) {
        rowReasons.push(`身份证号“${maskIdCardNumber(idNumber)}”与系统已有用户重复`);
      }
      if (
        phone &&
        activeUsers.some((u) => (u.phone || '').trim() === phone)
      ) {
        rowReasons.push(`手机号“${phone}”与系统已有用户重复`);
      }
      if (
        email &&
        activeUsers.some((u) => (u.email || '').trim().toLowerCase() === email.toLowerCase())
      ) {
        rowReasons.push(`邮箱“${email}”与系统已有用户重复`);
      }

      if (rowReasons.length > 0) {
        errors.push({
          rowNumber: excelRowNumber,
          username: username || '-',
          realName: realName || '-',
          phone: phone || '-',
          errorReason: `第${excelRowNumber}行：${rowReasons.join('；')}`,
        });
        return;
      }

      const uniqueSuffix = `${Date.now()}-${index}`;
      validNewUsers.push({
        id: `u-exp-imp-${uniqueSuffix}`,
        username,
        password,
        name: realName || username,
        realName: realName || '',
        phone: phone || '',
        email: email || '',
        idType: '身份证',
        idNumber: idNumber || '',
        baseRole: '普通用户',
        extendedRoles: [isSchoolExpertMode ? '高校专家' : '大赛专家'],
        assignedViaInstitutionModule: false,
        expireTime: null,
        status: '正常',
        isDeleted: false,
        createdAt: nowTime,
        university: schoolOption,
        identityType: 'teacher',
        isRealNameVerified: Boolean(realName && idNumber),
        isAcademicOrTeacherVerified: false,
        tagHint: `批量导入 · ${isSchoolExpertMode ? '高校专家' : '大赛专家'}`,
        tags: [isSchoolExpertMode ? '高校专家' : '大赛专家'],
      });

      validNewExpertRecords.push({
        id: `exp-cert-${expertCategory}-imp-${uniqueSuffix}`,
        expertType: expertCategory,
        username,
        realName: realName || '-',
        phone: phone || '',
        email: email || '',
        status: 'approved',
        schoolOption,
        organization,
        position,
        specialty,
        bio,
        attachments: [],
        keywordRows: EMPTY_KEYWORD_ROWS(),
        customKeywords: [],
        submittedAt: nowTime,
        reviewedAt: nowTime,
        reviewer: reviewerName,
        reviewComment: 'Excel 批量导入（默认已通过，无需另行审核）',
        activeTasks: [],
        historicalSnapshots: [],
      });
    });

    if (errors.length > 0) {
      setExpertImportResult({
        successAddedCount: 0,
        errors,
        abortedDueToError: true,
      });
      return;
    }

    if (validNewUsers.length > 0 && onUpdatePlatformUsers) {
      onUpdatePlatformUsers((prev) => [...validNewUsers, ...prev]);
    }
    if (validNewExpertRecords.length > 0) {
      onChangeRecords((prev) => [...validNewExpertRecords, ...prev]);
      setActiveTab('approved');
      onAddAuditLog?.({
        operator: reviewerName,
        ip: '202.112.128.45',
        location: '北京市海淀区',
        device: '后台管理系统',
        action: `${isSchoolExpertMode ? '高校专家' : '大赛专家'}认证-Excel批量导入`,
        result: '成功',
        detail: `成功导入 ${validNewExpertRecords.length} 位${
          isSchoolExpertMode ? '高校专家' : '大赛专家'
        }（同步创建平台账号并授予“专家”角色，默认已通过状态无需审核）：${validNewExpertRecords
          .map((r) => `@${r.username}`)
          .join('、')}`,
      });
      notify(
        `已成功导入 ${validNewExpertRecords.length} 位${
          isSchoolExpertMode ? '高校专家' : '大赛专家'
        }，默认已通过状态（无需另行审核），已直接纳入“已通过（专家库）”！`
      );
    }

    setExpertImportResult({
      successAddedCount: validNewExpertRecords.length,
      errors: [],
      abortedDueToError: false,
    });
  };

  const handleExpertExcelFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
          defval: '',
        });
        validateAndProcessExpertImportRows(jsonRows, file.name);
      } catch {
        setExpertImportResult({
          successAddedCount: 0,
          errors: [
            {
              rowNumber: 1,
              username: '-',
              realName: '-',
              phone: '-',
              errorReason: '文件解析失败，请上传标准 .xlsx 或 .xls 格式的 Excel 文件',
            },
          ],
          abortedDueToError: true,
        });
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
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

  // 详情弹窗展示的附件列表（若有待审更新附件则优先展示最新提交的附件）
  const inspectingAttachments = useMemo(() => {
    if (!inspectingRecord) return [];
    if (
      inspectingRecord.status === 'pending' &&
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
            <h2 className="text-lg font-extrabold text-slate-900 flex flex-wrap items-center gap-2">
              <span>{isSchoolExpertMode ? '高校专家认证管理' : '大赛专家认证管理'}</span>
              {lockedUniversity && (
                <span className="px-2.5 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-[#0369A1] text-xs font-bold">
                  仅限本校：{lockedUniversity}
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSchoolExpertMode
                ? '审批本校高校专家认证申请（负责作品赛校内评审），支持从已注册用户中新增与维护校内专家'
                : '审核全国大赛评审专家认证及资料修改申请（负责作品赛初赛评审），支持从已注册用户中新增与维护大赛专家'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => {
              setExpertImportResult(null);
              setExpertImportFileName('');
              setExpertImportModalOpen(true);
            }}
            className="px-3.5 py-2.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0369A1] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>导入专家</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddExpertModal}
            className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isSchoolExpertMode ? '新增高校专家' : '新增大赛专家'}</span>
          </button>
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
        {/* 1. 顶部 3 大状态 Tabs */}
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
                      : tab.key === 'pending'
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

        {/* 2. 筛选区：统一包含“所属院校 + 所在单位” */}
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

            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                所属院校
              </label>
              <input
                type="text"
                value={lockedUniversity || filterSchool}
                disabled={Boolean(lockedUniversity)}
                onChange={(e) => setFilterSchool(e.target.value)}
                placeholder="输入所属院校名称"
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                所在单位
              </label>
              <input
                type="text"
                value={filterOrg}
                onChange={(e) => setFilterOrg(e.target.value)}
                placeholder={
                  isSchoolExpertMode ? '输入所属学院或实验室名称' : '输入所在学院、企业或院所名称'
                }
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
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none"
                />
                <span className="text-xs text-slate-400 shrink-0">至</span>
                <input
                  type="date"
                  value={dateEnd}
                  onChange={(e) => setDateEnd(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重置</span>
              </button>
            </div>
          </div>
        </div>

        {/* 2.5 已通过专家库批量启用 / 停用工具栏 */}
        {activeTab === 'approved' && (
          <div className="px-5 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold">
                已勾选{' '}
                <strong className="text-[#0284C7] font-mono">
                  {selectedApprovedIds.filter((id) => filteredRecords.some((r) => r.id === id)).length}
                </strong>{' '}
                位专家
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-[11px] text-slate-500">
                停用状态的{isSchoolExpertMode ? '高校专家将无法进入【校内评审】' : '大赛专家将无法进入【初赛评审】'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedApprovedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedApprovedIds([])}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  清空勾选
                </button>
              )}
              <button
                type="button"
                disabled={selectedApprovedIds.length === 0}
                onClick={() => {
                  const idSet = new Set(selectedApprovedIds);
                  const targets = filteredRecords.filter((r) => idSet.has(r.id));
                  if (targets.length === 0) return;
                  onChangeRecords((prev) =>
                    prev.map((item) =>
                      idSet.has(item.id) ? { ...item, usageStatus: 'active' } : item
                    )
                  );
                  onAddAuditLog?.({
                    operator: reviewerName,
                    ip: '10.28.104.22',
                    location: isSchoolExpertMode ? '高校专家认证' : '大赛专家认证',
                    device: 'Web 管理端',
                    action: `批量启用${isSchoolExpertMode ? '高校专家' : '大赛专家'}（${targets.length}人）`,
                    result: '成功',
                    detail: `涉及专家：${targets.map((t) => t.realName || t.username).join('、')}`,
                  });
                  notify(`已批量启用 ${targets.length} 位${isSchoolExpertMode ? '高校' : '大赛'}专家，已恢复评审权限。`);
                  setSelectedApprovedIds([]);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>批量启用</span>
              </button>
              <button
                type="button"
                disabled={selectedApprovedIds.length === 0}
                onClick={() => {
                  const idSet = new Set(selectedApprovedIds);
                  const targets = filteredRecords.filter((r) => idSet.has(r.id));
                  if (targets.length === 0) return;
                  onChangeRecords((prev) =>
                    prev.map((item) =>
                      idSet.has(item.id) ? { ...item, usageStatus: 'disabled' } : item
                    )
                  );
                  onAddAuditLog?.({
                    operator: reviewerName,
                    ip: '10.28.104.22',
                    location: isSchoolExpertMode ? '高校专家认证' : '大赛专家认证',
                    device: 'Web 管理端',
                    action: `批量停用${isSchoolExpertMode ? '高校专家' : '大赛专家'}（${targets.length}人）`,
                    result: '成功',
                    detail: `涉及专家：${targets.map((t) => t.realName || t.username).join('、')}`,
                  });
                  notify(
                    `已批量停用 ${targets.length} 位${isSchoolExpertMode ? '高校' : '大赛'}专家，已限制进入${
                      isSchoolExpertMode ? '【校内评审】' : '【初赛评审】'
                    }。`
                  );
                  setSelectedApprovedIds([]);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>批量停用</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. 数据表格 */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1260px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                {activeTab === 'approved' && (
                  <th className="py-3 px-3 w-10">
                    <button
                      type="button"
                      onClick={() => {
                        const visibleIds = filteredRecords.map((r) => r.id);
                        const allSelected =
                          visibleIds.length > 0 &&
                          visibleIds.every((id) => selectedApprovedIds.includes(id));
                        setSelectedApprovedIds(allSelected ? [] : visibleIds);
                      }}
                      className="text-slate-500 hover:text-[#0284C7] cursor-pointer flex items-center"
                      title="全选 / 取消全选"
                    >
                      {filteredRecords.length > 0 &&
                      filteredRecords.every((r) => selectedApprovedIds.includes(r.id)) ? (
                        <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                )}
                <th className="py-3 px-3 whitespace-nowrap">姓名</th>
                <th className="py-3 px-3 whitespace-nowrap">手机号</th>
                <th className="py-3 px-3 whitespace-nowrap">所属院校</th>
                <th className="py-3 px-3 whitespace-nowrap">所在单位</th>
                <th className="py-3 px-3 whitespace-nowrap">专业领域</th>
                <th className="py-3 px-3 whitespace-nowrap">提交时间</th>
                <th className="py-3 px-3 whitespace-nowrap">审核时间</th>
                <th className="py-3 px-3 whitespace-nowrap">审核人</th>
                <th className="py-3 px-3 whitespace-nowrap">状态</th>
                {activeTab === 'approved' && (
                  <th className="py-3 px-3 whitespace-nowrap">在用状态</th>
                )}
                <th className="py-3 px-3 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeTab === 'approved' ? 12 : 10}
                    className="py-14 text-center text-slate-400"
                  >
                    当前状态与筛选条件下暂无{isSchoolExpertMode ? '高校' : '大赛'}专家认证记录
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => {
                  const isChecked = selectedApprovedIds.includes(rec.id);
                  const isUsageActive = (rec.usageStatus || 'active') === 'active';
                  return (
                    <tr
                      key={rec.id}
                      className={`hover:bg-sky-50/35 transition-colors ${
                        activeTab === 'approved' && isChecked ? 'bg-sky-50/50' : ''
                      }`}
                    >
                      {activeTab === 'approved' && (
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedApprovedIds((prev) =>
                                prev.includes(rec.id)
                                  ? prev.filter((id) => id !== rec.id)
                                  : [...prev, rec.id]
                              )
                            }
                            className="text-slate-400 hover:text-[#0284C7] cursor-pointer flex items-center"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                      )}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-900 inline-flex items-center gap-1.5 whitespace-nowrap">
                          <span>{rec.realName || '-'}</span>
                          {rec.status === 'pending' && Boolean(rec.pendingChangeData) && (
                            <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold">
                              变更待审
                            </span>
                          )}
                        </div>
                        <div
                          className="text-[11px] text-slate-400 mt-0.5 truncate max-w-[160px]"
                          title={rec.position}
                        >
                          {rec.position}
                        </div>
                        {(() => {
                          const rowTasks = resolveActiveTasksForExpert(rec);
                          if (rowTasks.length === 0) return null;
                          const totalRemaining = rowTasks.reduce(
                            (sum, t) => sum + (t.remainingCount || 0),
                            0
                          );
                          const tip = rowTasks
                            .map(
                              (t) =>
                                `${t.competitionName}（${t.reviewRound}）剩余 ${t.remainingCount} 份，截止 ${t.deadline}`
                            )
                            .join('；');
                          return (
                            <div
                              title={tip}
                              className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold"
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>
                                未结束评审 {rowTasks.length} 项（待评 {totalRemaining} 份）
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {rec.phone || '-'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-800 whitespace-nowrap">
                          {rec.schoolOption || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div
                          className="font-medium text-slate-700 max-w-[190px] truncate whitespace-nowrap"
                          title={rec.organization}
                        >
                          {rec.organization || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className="inline-block px-2 py-0.5 rounded bg-sky-50 text-[#0369A1] border border-sky-200/80 font-semibold whitespace-nowrap max-w-[180px] truncate align-bottom"
                          title={rec.specialty}
                        >
                          {rec.specialty}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {rec.submittedAt}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                        {rec.reviewedAt || '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {rec.reviewer || '—'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {renderStatusBadge(rec.status)}
                      </td>
                      {activeTab === 'approved' && (
                        <td className="py-3 px-3 whitespace-nowrap">
                          {isUsageActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              在用
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-300 font-bold text-[11px]">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              停用
                            </span>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 flex-nowrap">
                          {rec.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => applyApproveRecord(rec)}
                              className="px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              通过
                            </button>
                          )}
                          {rec.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleOpenRejectModal(rec)}
                              className="px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              驳回
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenModal(rec, 'detail')}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            查看详情
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditExpertModal(rec)}
                            className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            编辑
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingRecord(rec)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            删除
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
                    {inspectingRecord.status === 'approved' && (
                      (inspectingRecord.usageStatus || 'active') === 'active' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          在用
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-300 text-[11px] font-bold">
                          停用
                        </span>
                      )
                    )}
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
                  区块二：变更差异对比（当待审核记录附带历史变更对照数据时展示）
                 ------------------------------------------------------------- */}
              {inspectingRecord.status === 'pending' &&
                inspectingRecord.pendingChangeData && (
                  <div className="space-y-3">
                    <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <span className="w-1.5 h-4 rounded-full bg-orange-500" />
                      <span>资料变更差异对比（旧资料 → 新申请资料）</span>
                    </div>

                    <div className="rounded-xl border border-orange-200 bg-orange-50/35 overflow-hidden">
                      <div className="grid grid-cols-12 bg-orange-100/70 px-4 py-2 text-[11px] font-bold text-orange-900 border-b border-orange-200">
                        <div className="col-span-2">变更字段</div>
                        <div className="col-span-5">变更前（原档案）</div>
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
                            label: '职位',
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
                    <span className="font-bold text-slate-900">
                      {inspectingRecord.realName || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">联系手机：</span>
                    <span className="font-mono font-bold text-slate-900">
                      {inspectingRecord.phone || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">联系邮箱：</span>
                    <span className="font-mono font-bold text-slate-900">
                      {inspectingRecord.email || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">所属院校：</span>
                    <span className="font-bold text-slate-900">
                      {inspectingRecord.schoolOption || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">所在单位：</span>
                    <span className="font-bold text-slate-900">
                      {inspectingRecord.organization || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">职位：</span>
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

                {/* 证明材料附件（与作品赛详情弹窗一致：支持常见文档、图片、视频预览及单件下载） */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#0284C7]" />
                      <span>
                        证明材料附件（共 {inspectingAttachments.length} 份）
                      </span>
                      {inspectingRecord.status === 'pending' && inspectingRecord.pendingChangeData && (
                        <span className="ml-1 text-orange-600 font-semibold">
                          （展示本次提交的最新证明材料）
                        </span>
                      )}
                    </span>
                  </div>

                  {inspectingAttachments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {inspectingAttachments.map((att) => {
                        const resolvedExt =
                          att.fileType && att.fileType !== 'image' ? att.fileType : undefined;
                        const previewCategory = getAttachmentPreviewCategory(att.name, resolvedExt);
                        const canPreview = previewCategory !== 'unsupported';
                        const isDocNewWin = previewCategory === 'document';
                        const localBlobUrl =
                          att.url &&
                          (att.url.startsWith('blob:') || att.url.startsWith('data:'))
                            ? att.url
                            : undefined;
                        const previewMeta: PreviewableAttachmentMeta = {
                          name: att.name,
                          ext: resolvedExt,
                          sizeLabel: att.size,
                          uploadedAt: inspectingRecord.submittedAt,
                          fileUrl: localBlobUrl,
                          university: formatExpertAffiliation(
                            inspectingRecord.schoolOption,
                            inspectingRecord.organization
                          ),
                          teamName: `${inspectingRecord.realName}（${
                            isSchoolExpertMode ? '高校专家' : '大赛专家'
                          }证明材料）`,
                          workTitle: att.name,
                          slotLabel: '专家资质证明材料',
                          kind: 'proof_document',
                        };
                        return (
                          <div
                            key={att.id}
                            className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-white border border-slate-200"
                          >
                            {canPreview ? (
                              <button
                                type="button"
                                onClick={() => handlePreviewAttachment(previewMeta, att.url)}
                                title={isDocNewWin ? '点击在新窗口预览文档' : '点击打开弹窗预览'}
                                className="font-semibold text-slate-800 hover:text-[#0284C7] hover:underline truncate text-left cursor-pointer"
                              >
                                {att.name}
                              </button>
                            ) : (
                              <span className="font-semibold text-slate-800 truncate">
                                {att.name}
                              </span>
                            )}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[11px] text-slate-400 mr-0.5">
                                {att.size}
                              </span>
                              {canPreview && (
                                <button
                                  type="button"
                                  onClick={() => handlePreviewAttachment(previewMeta, att.url)}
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
                              <button
                                type="button"
                                onClick={() => handleDownloadExpertAttachment(previewMeta)}
                                className="px-2 py-0.5 rounded bg-sky-50 hover:bg-[#0284C7] text-[#0284C7] hover:text-white border border-sky-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Download className="w-3 h-3" />
                                <span>下载</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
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
                      最新审核结论：{inspectingRecord.reviewer || '—'} ·{' '}
                      {inspectingRecord.reviewedAt || '—'}
                    </div>
                    {inspectingRecord.reviewComment && (
                      <div>审核意见：{inspectingRecord.reviewComment}</div>
                    )}
                  </div>
                )}

                {/* 专家资料版本快照（查看原已入库版本与变更待审/历史归档版本） */}
                {(() => {
                  const snapshots = resolveExpertProfileSnapshots(inspectingRecord);
                  const activeSnap =
                    snapshots.find((s) => s.versionCode === selectedSnapshotVersion) ||
                    snapshots[snapshots.length - 1];
                  if (!activeSnap) return null;
                  const statusBadgeMap: Record<string, { label: string; cls: string }> = {
                    active: { label: '当前生效', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                    pending_review: { label: '变更待审', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
                    history: { label: '历史归档', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
                    rejected: { label: '已驳回', cls: 'bg-red-50 text-red-700 border-red-200' },
                  };
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-4 rounded-full bg-indigo-500" />
                          <span>专家资料版本快照（共 {snapshots.length} 个版本）</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {snapshots.map((snap) => {
                            const badge = statusBadgeMap[snap.status] || statusBadgeMap.history;
                            const isSelected = activeSnap.versionCode === snap.versionCode;
                            return (
                              <button
                                key={snap.id}
                                type="button"
                                onClick={() => setSelectedSnapshotVersion(snap.versionCode)}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-[#0284C7] text-white border-[#0284C7]'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                                }`}
                              >
                                <span className="font-mono-num">{snap.versionCode}</span>
                                <span
                                  className={`px-1 rounded text-[10px] border ${
                                    isSelected
                                      ? 'bg-white/20 text-white border-white/30'
                                      : badge.cls
                                  }`}
                                >
                                  {badge.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="p-4 space-y-3 text-xs">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                          <span>
                            版本提交时间：<strong className="font-mono text-slate-700">{activeSnap.submittedAt}</strong>
                          </span>
                          {activeSnap.reviewedAt && (
                            <span>
                              审核时间：<strong className="font-mono text-slate-700">{activeSnap.reviewedAt}</strong>
                            </span>
                          )}
                          {activeSnap.reviewer && (
                            <span>
                              审核人：<strong className="text-slate-700">{activeSnap.reviewer}</strong>
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                          <div>
                            <span className="text-slate-400">所属院校：</span>
                            <span className="font-bold text-slate-800">{activeSnap.data.schoolOption || '—'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">所在单位：</span>
                            <span className="font-bold text-slate-800">{activeSnap.data.organization || '—'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">职位：</span>
                            <span className="font-semibold text-slate-800">{activeSnap.data.position || '—'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">专业领域：</span>
                            <span className="font-bold text-[#0284C7]">{activeSnap.data.specialty || '—'}</span>
                          </div>
                          <div className="sm:col-span-2 text-slate-700 leading-relaxed">
                            <span className="text-slate-400">专家简介：</span>
                            {activeSnap.data.bio || '—'}
                          </div>
                          <div className="sm:col-span-2 text-[11px] text-slate-500">
                            该版本证明材料：共 <strong className="font-mono-num text-slate-800">{activeSnap.data.attachments.length}</strong> 份
                            {activeSnap.data.attachments.length > 0 && (
                              <span>（{activeSnap.data.attachments.map((a) => a.name).join('、')}）</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 审核记录时间线（申请 / 变更 / 通过 / 驳回全流程留痕） */}
                {(() => {
                  const audits = [...resolveExpertAuditRecords(inspectingRecord)].reverse();
                  const resultMap: Record<string, { label: string; cls: string }> = {
                    approved: { label: '审核通过', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                    rejected: { label: '审核驳回', cls: 'bg-red-50 text-red-700 border-red-200' },
                    submitted: { label: '提交申请', cls: 'bg-sky-50 text-[#0369A1] border-sky-200' },
                    updated: { label: '资料更新', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                  };
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-800 inline-flex items-center gap-1.5 w-full">
                        <History className="w-4 h-4 text-[#0284C7]" />
                        <span>审核记录（共 {audits.length} 条）</span>
                      </div>
                      <div className="divide-y divide-slate-100 text-xs">
                        {audits.map((item) => {
                          const rMeta = resultMap[item.result] || resultMap.submitted;
                          return (
                            <div key={item.id} className="px-4 py-3 space-y-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  {item.versionCode && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white font-mono-num text-[10px] font-bold">
                                      {item.versionCode}
                                    </span>
                                  )}
                                  <span className="font-bold text-slate-900">{item.action}</span>
                                  <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${rMeta.cls}`}>
                                    {rMeta.label}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    操作人：<strong className="text-slate-700">{item.operator}</strong>
                                  </span>
                                </div>
                                <span className="font-mono text-[11px] text-slate-400">{item.time}</span>
                              </div>
                              {item.comment && (
                                <div className="text-[11px] text-slate-600 leading-relaxed pl-0.5">
                                  {item.comment}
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
            </div>

            {/* 弹窗底部审核操作区 */}
            {inspectingRecord.status === 'pending' ? (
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
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const rec = inspectingRecord;
                    setInspectingRecord(null);
                    handleOpenEditExpertModal(rec);
                  }}
                  className="px-4 py-2 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0284C7] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>编辑专家基本信息</span>
                </button>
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

      {/* =====================================================================
          新增专家（选择已注册用户） / 编辑专家基本信息 弹窗
         ===================================================================== */}
      {expertFormModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl my-6 overflow-hidden flex flex-col max-h-[92vh]">
            {/* 头部 */}
            <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Award className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">
                    {editingExpertRecord
                      ? `编辑专家基本信息 — ${editingExpertRecord.realName}`
                      : '新增专家（从已注册用户选择并配置基本信息）'}
                  </h3>
                  <p className="text-xs text-sky-100 mt-0.5">
                    {editingExpertRecord
                      ? '可维护该专家的所属院校/单位、职位、专业领域、简介、赛事关键词及证明材料'
                      : '选择平台已注册用户成为认证专家，保存后默认通过审核并纳入评审专家库'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExpertFormModalOpen(false)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpertForm} className="flex flex-col flex-1 min-h-0">
              <div className="p-6 space-y-5 overflow-y-auto flex-1">
                {expertFormError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{expertFormError}</span>
                  </div>
                )}

                {/* 第一部分：选择已注册用户（新增模式）或 账号信息回显（编辑模式） */}
                {!editingExpertRecord ? (
                  <div className="space-y-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-[#0284C7]" />
                        <span>第一步：从已注册用户中选择目标用户</span>
                        <span className="text-red-500">*</span>
                      </label>
                      {selectedRegisteredUser && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedUserId('');
                            setUserSearchKw('');
                            setUserDropdownOpen(true);
                          }}
                          className="text-xs text-[#0284C7] hover:underline font-bold cursor-pointer"
                        >
                          重新选择用户
                        </button>
                      )}
                    </div>

                    {!selectedRegisteredUser ? (
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={userSearchKw}
                          onFocus={() => setUserDropdownOpen(true)}
                          onChange={(e) => {
                            setUserSearchKw(e.target.value);
                            setUserDropdownOpen(true);
                          }}
                          placeholder="输入姓名、用户名、手机号、邮箱或所在院校搜索已注册用户..."
                          className="w-full pl-9 pr-9 py-2.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none"
                        />
                        {userSearchKw && (
                          <button
                            type="button"
                            onClick={() => setUserSearchKw('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}

                        {userDropdownOpen && (
                          <div className="mt-2 rounded-xl border border-slate-200 bg-white max-h-56 overflow-y-auto divide-y divide-slate-100 shadow-lg">
                            {filteredRegisteredUsers.length === 0 ? (
                              <div className="p-4 text-center text-xs text-slate-400">
                                未找到匹配的正常状态已注册用户
                              </div>
                            ) : (
                              filteredRegisteredUsers.map((u) => {
                                const existingRec = findExistingExpertRecordForUser(u);
                                const isAlreadyExpert = existingRec?.status === 'approved';
                                const isPendingExpert = existingRec?.status === 'pending';
                                const isDisabled = isAlreadyExpert || isPendingExpert;
                                const displayName =
                                  u.realName && u.realName.trim() && u.realName !== '-'
                                    ? u.realName.trim()
                                    : u.name;

                                return (
                                  <button
                                    key={u.id}
                                    type="button"
                                    disabled={isDisabled}
                                    onClick={() => {
                                      if (!isDisabled) handleSelectRegisteredUser(u);
                                    }}
                                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 text-xs transition-colors ${
                                      isDisabled
                                        ? 'bg-slate-50/80 opacity-60 cursor-not-allowed'
                                        : 'hover:bg-sky-50 cursor-pointer'
                                    }`}
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-slate-900">
                                          {displayName}
                                        </span>
                                        <span className="font-mono text-slate-500">
                                          @{u.username || u.id}
                                        </span>
                                        {u.baseRole && (
                                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                                            {u.baseRole}
                                          </span>
                                        )}
                                        {(u.extendedRoles || []).map((r) => (
                                          <span
                                            key={r}
                                            className="px-1.5 py-0.5 rounded bg-sky-50 text-[#0369A1] border border-sky-200 text-[10px] font-bold"
                                          >
                                            {r}
                                          </span>
                                        ))}
                                      </div>
                                      <div className="text-[11px] text-slate-500 font-mono truncate">
                                        手机：{u.phone || '未绑定'} ｜ 邮箱：{u.email || '未绑定'} ｜
                                        院校：{u.university || '未绑定院校'}
                                      </div>
                                    </div>
                                    <div className="shrink-0">
                                      {isAlreadyExpert ? (
                                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                                          已在专家库
                                        </span>
                                      ) : isPendingExpert ? (
                                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                                          认证审核中
                                        </span>
                                      ) : (
                                        <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-[#0284C7] border border-sky-200 font-bold">
                                          选择该用户
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          <div>
                            <span className="text-slate-500">已选账号：</span>
                            <span className="font-bold text-slate-900">
                              {selectedRegisteredUser.realName &&
                              selectedRegisteredUser.realName !== '-'
                                ? selectedRegisteredUser.realName
                                : selectedRegisteredUser.name}
                            </span>
                            <span className="font-mono text-[#0284C7] ml-1.5">
                              @{selectedRegisteredUser.username || selectedRegisteredUser.id}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500">当前身份：</span>
                            <span className="font-semibold text-slate-800">
                              {selectedRegisteredUser.baseRole || '普通用户'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500">原属院校：</span>
                            <span className="font-semibold text-slate-800">
                              {selectedRegisteredUser.university || '未绑定院校'}
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                          已选中
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                      <div>
                        <span className="text-slate-500">专家账号：</span>
                        <span className="font-mono font-bold text-slate-900">
                          @{editingExpertRecord.username}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">当前认证状态：</span>
                        {renderStatusBadge(editingExpertRecord.status)}
                      </div>
                      <div>
                        <span className="text-slate-500">提交时间：</span>
                        <span className="font-mono text-slate-700">
                          {editingExpertRecord.submittedAt}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 第二部分：编辑专家基本信息 */}
                <div className="space-y-4">
                  <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <span className="w-1.5 h-4 rounded-full bg-[#0284C7]" />
                    <span>
                      {editingExpertRecord
                        ? '专家基本信息'
                        : '第二步：完善并编辑该用户的专家基本信息'}
                    </span>
                  </div>

                  {/* 所属院校 + 所在单位 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1 relative">
                      <label className="block text-xs font-bold text-slate-700">
                        所属院校 <span className="text-red-500">*</span>
                        <span className="font-normal text-slate-400 ml-1">
                          （可选任职院校或毕业院校）
                        </span>
                      </label>
                      <div className="relative">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={lockedUniversity || schoolSearchKw}
                          disabled={Boolean(lockedUniversity)}
                          onFocus={() => !lockedUniversity && setSchoolDropdownOpen(true)}
                          onBlur={() => setTimeout(() => setSchoolDropdownOpen(false), 180)}
                          onChange={(e) => {
                            setSchoolSearchKw(e.target.value);
                            setSchoolDropdownOpen(true);
                            if (!e.target.value.trim()) setFormSchoolOption('');
                          }}
                          placeholder="搜索选择所属院校（任职院校或毕业院校）"
                          className="w-full pl-8 pr-8 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
                        />
                        {!lockedUniversity && (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        )}
                      </div>
                      {!lockedUniversity && schoolDropdownOpen && (
                        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto divide-y divide-slate-100">
                          {filteredSchoolOptions.length === 0 ? (
                            <div className="px-3 py-3 text-center text-xs text-slate-400">
                              未匹配到高校名称，请调整关键字
                            </div>
                          ) : (
                            filteredSchoolOptions.map((s) => (
                              <button
                                key={s}
                                type="button"
                                onMouseDown={() => {
                                  setFormSchoolOption(s);
                                  setSchoolSearchKw(s);
                                  setSchoolDropdownOpen(false);
                                }}
                                className={`w-full px-3 py-2 text-left text-xs hover:bg-sky-50 cursor-pointer ${
                                  formSchoolOption === s
                                    ? 'bg-sky-50 text-[#0284C7] font-bold'
                                    : 'text-slate-700'
                                }`}
                              >
                                {s}
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        所在单位 <span className="text-red-500">*</span>
                        <span className="font-normal text-slate-400 ml-1">
                          （必填，如院系/实验室/企业/科研院所）
                        </span>
                      </label>
                      <input
                        type="text"
                        value={formOrganization}
                        onChange={(e) => setFormOrganization(e.target.value)}
                        placeholder="请输入所在单位（如：网络空间安全学院 / 某网络安全企业）"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 职位 + 专业领域 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        职位 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formPosition}
                        onChange={(e) => setFormPosition(e.target.value)}
                        placeholder="例如：教授 / 博士生导师 / 首席安全架构师"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-slate-700">
                          专业领域 <span className="text-red-500">*</span>
                        </label>
                        <span
                          className={`text-[11px] font-mono ${
                            formSpecialty.length >= 20
                              ? 'text-amber-600 font-bold'
                              : 'text-slate-400'
                          }`}
                        >
                          {formSpecialty.length} / 20
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={20}
                        value={formSpecialty}
                        onChange={(e) => setFormSpecialty(e.target.value)}
                        placeholder="限 20 字以内（如：大模型安全与漏洞挖掘）"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 专家简介 */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700">
                        专家简介 <span className="text-red-500">*</span>
                      </label>
                      <span
                        className={`text-[11px] font-mono ${
                          formBio.length >= 480
                            ? 'text-amber-600 font-bold'
                            : 'text-slate-400'
                        }`}
                      >
                        {formBio.length} / 500
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={formBio}
                      onChange={(e) => setFormBio(e.target.value)}
                      placeholder="简述该专家的学术背景、代表性安全研究成果及历届竞赛评审经历（限 500 字以内）"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none resize-none"
                    />
                  </div>

                  {/* 赛事关键词配置（选填，用于分配专家智能匹配） */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-[#0284C7]" />
                        <span>擅长赛道与赛事关键词（选填，用于评审分配智能匹配）</span>
                      </label>
                    </div>
                    <div className="space-y-2">
                      {formKeywordRows.map((row, rIdx) => {
                        const cat = EXPERT_KEYWORD_TAXONOMY.find((c) => c.primary === row.primary);
                        return (
                          <div key={rIdx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                              value={row.primary}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFormKeywordRows((prev) =>
                                  prev.map((item, idx) =>
                                    idx === rIdx
                                      ? { primary: val, secondary: '' }
                                      : item
                                  )
                                );
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none"
                            >
                              <option value="">第 {rIdx + 1} 组：选择一级技术领域</option>
                              {EXPERT_KEYWORD_TAXONOMY.map((c) => (
                                <option key={c.primary} value={c.primary}>
                                  {c.primary}
                                </option>
                              ))}
                            </select>
                            <select
                              value={row.secondary}
                              disabled={!row.primary}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFormKeywordRows((prev) =>
                                  prev.map((item, idx) =>
                                    idx === rIdx ? { ...item, secondary: val } : item
                                  )
                                );
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none disabled:opacity-50"
                            >
                              <option value="">选择二级细分关键词</option>
                              {(cat?.secondaries || []).map((sec) => (
                                <option key={sec} value={sec}>
                                  {sec}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={formCustomTagInput}
                        onChange={(e) => setFormCustomTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddFormCustomKeyword();
                          }
                        }}
                        placeholder="输入自定义研究方向标签（最多5个）"
                        className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddFormCustomKeyword}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0284C7] text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        + 添加标签
                      </button>
                    </div>
                    {formCustomKeywords.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {formCustomKeywords.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#0284C7] text-[11px] font-bold"
                          >
                            <span># {tag}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setFormCustomKeywords((prev) => prev.filter((k) => k !== tag))
                              }
                              className="hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 证明材料（选填） */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      资质证明材料（选填，最多 10 份）
                    </label>
                    <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0284C7] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
                            <Upload className="w-3.5 h-3.5 text-[#0284C7]" />
                            <span>上传附件</span>
                            <input
                              type="file"
                              multiple
                              accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.md,.mp4,.mov,.mkv,.avi,.webm,.zip,.rar"
                              onChange={handleUploadExpertFormFiles}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={handleAddDemoExpertAttachment}
                            className="text-xs text-[#0284C7] hover:underline cursor-pointer"
                          >
                            一键填入演示材料
                          </button>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500">
                          已传 {formAttachments.length} / 10
                        </span>
                      </div>
                      {formAttachments.length > 0 && (
                        <div className="space-y-1.5 max-h-32 overflow-y-auto">
                          {formAttachments.map((att, idx) => (
                            <div
                              key={att.id}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-mono text-[#0284C7] font-bold">
                                  #{idx + 1}
                                </span>
                                <FileText className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                                <span className="truncate text-slate-800">{att.name}</span>
                                <span className="text-[11px] text-slate-400 font-mono shrink-0">
                                  ({att.size})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setFormAttachments((prev) =>
                                    prev.filter((item) => item.id !== att.id)
                                  )
                                }
                                className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                                title="移除"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 底部按钮 */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setExpertFormModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer shadow-2xs"
                >
                  {editingExpertRecord ? '保存基本信息修改' : '确认添加为专家（默认审核通过）'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          驳回原因弹窗（列表中点击【驳回】触发）
         ===================================================================== */}
      {rejectingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-red-600 text-white font-bold text-sm flex items-center justify-between">
              <span>驳回{isSchoolExpertMode ? '高校专家' : '大赛专家'}认证 — {rejectingRecord.realName}</span>
              <button
                type="button"
                onClick={() => setRejectingRecord(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmRejectModal} className="p-6 space-y-4">
              {rejectModalError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{rejectModalError}</span>
                </div>
              )}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  驳回原因 <span className="text-red-500">*</span>
                  <span className="font-normal text-slate-400 ml-1">（将同步反馈给申请人）</span>
                </label>
                <textarea
                  rows={3}
                  value={rejectReasonInput}
                  onChange={(e) => {
                    setRejectReasonInput(e.target.value);
                    setRejectModalError(null);
                  }}
                  placeholder="请填写具体的驳回原因（例如：证明材料模糊或缺少公章，请重新上传清晰文件）"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-800 focus:bg-white focus:border-red-500 focus:outline-none resize-none"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectingRecord(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                >
                  确认驳回
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          删除确认弹窗
         ===================================================================== */}
      {deletingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-600" />
                <span>确认删除{isSchoolExpertMode ? '高校专家认证' : '大赛专家认证'}记录</span>
              </h3>
              <button
                type="button"
                onClick={() => setDeletingRecord(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              确定要删除专家{' '}
              <span className="font-bold text-slate-900">{deletingRecord.realName}</span>（
              {deletingRecord.schoolOption} · {deletingRecord.organization || '—'}）的
              {isSchoolExpertMode ? '高校专家认证' : '大赛专家认证'}记录吗？删除后该记录将从列表及对应专家库中移除。
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingRecord(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteRecord}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
      {/* =====================================================================
          图片与视频在线预览弹窗（与作品赛详情弹窗保持一致）
         ===================================================================== */}
      {previewModalState && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewModalState(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {previewModalState.kind === 'image' ? (
                  <ImageIcon className="w-4 h-4 text-sky-400 shrink-0" />
                ) : (
                  <Video className="w-4 h-4 text-sky-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold truncate">
                    {previewModalState.meta.name}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-2">
                    <span>
                      {previewModalState.kind === 'image' ? '图片在线预览' : '视频在线播放'}
                    </span>
                    {previewModalState.meta.sizeLabel && (
                      <span className="font-mono">· {previewModalState.meta.sizeLabel}</span>
                    )}
                    {previewModalState.meta.slotLabel && (
                      <span>· {previewModalState.meta.slotLabel}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {previewModalState.kind === 'image' && (
                  <div className="flex items-center gap-1 bg-slate-800 rounded-lg px-2 py-1 border border-slate-700">
                    <button
                      type="button"
                      disabled={previewZoom === 75}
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
                    <span className="text-[11px] font-mono text-slate-200 min-w-[38px] text-center">
                      {previewZoom}%
                    </span>
                    <button
                      type="button"
                      disabled={previewZoom === 150}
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
                  onClick={() => handleDownloadExpertAttachment(previewModalState.meta)}
                  className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载</span>
                </button>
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
              {previewModalState.kind === 'image' ? (
                <img
                  src={previewModalState.mediaUrl}
                  alt={previewModalState.meta.name}
                  className={`${
                    previewZoom === 75
                      ? 'max-h-[42vh] max-w-[65%]'
                      : previewZoom === 125
                      ? 'max-h-[68vh] max-w-[100%]'
                      : previewZoom === 150
                      ? 'max-h-[76vh] max-w-none'
                      : 'max-h-[58vh] max-w-[85%]'
                  } object-contain rounded-xl shadow-lg bg-white border border-slate-200 transition-all`}
                />
              ) : previewModalState.mediaUrl ? (
                <video
                  src={previewModalState.mediaUrl}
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
                    <div className="text-sm font-extrabold">{previewModalState.meta.name}</div>
                    <div className="text-xs text-slate-400">
                      {previewModalState.meta.teamName || '专家认证演示视频'}
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-lg mx-auto">
                    当前为平台示例视频条目，完整视频文件（{previewModalState.meta.sizeLabel || '—'}）支持点击下方按钮下载查看；上传本地视频文件后即可在此直接播放。
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadExpertAttachment(previewModalState.meta)}
                      className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>下载视频附件</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 shrink-0">
              <span>
                {previewModalState.meta.university
                  ? `所属院校/单位：${previewModalState.meta.university} · `
                  : ''}
                {previewModalState.meta.teamName || '附件预览弹窗'}
              </span>
              <span className="font-mono">
                {previewModalState.meta.uploadedAt
                  ? `上传时间：${previewModalState.meta.uploadedAt}`
                  : '支持点击空白处或右上角关闭'}
              </span>
            </div>
          </div>
        </div>
      )}
      {/* =====================================================================
          Excel 批量导入专家弹窗（11字段模板校验 + 与已有用户重复性拦截）
         ===================================================================== */}
      {expertImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Excel 批量导入{isSchoolExpertMode ? '高校专家' : '大赛专家'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  同步导入专家账号信息与专家资料（导入后默认设为“已通过”状态，无需另行审核）；用户名、身份证号、手机号、邮箱将与已有用户做严格重复性校验，重复即提示并导入失败
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpertImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 上传区 */}
            <div className="border-2 border-dashed border-sky-300 bg-sky-50/40 rounded-2xl p-6 text-center space-y-3">
              <Upload className="w-9 h-9 text-[#0284C7] mx-auto" />
              <div className="text-xs sm:text-sm font-bold text-slate-800">
                点击选择或上传填好的《{isSchoolExpertMode ? '高校专家导入模板.xlsx' : '大赛专家导入模板.xlsx'}》
              </div>
              <p className="text-[11px] text-slate-500 max-w-xl mx-auto leading-relaxed">
                必填字段：<strong>*用户名、*密码、*所属院校、*所在单位、*职位、*专业领域、*专家简介</strong>
                <br />
                选填字段：真实姓名、身份证号、手机号、邮箱（留空不校验；填写后将按平台标准格式及唯一性校验）
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <label className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-2xs">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>选择本地 Excel 文件导入</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleExpertExcelFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleDownloadExpertTemplate}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-[#0284C7] text-slate-700 text-xs font-bold cursor-pointer"
                >
                  下载标准 Excel 模板
                </button>
              </div>
            </div>

            {/* 快捷校验演示区 */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2.5">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>快速验证导入与重复拦截规则（可上传本地 Excel，也可点击下方样例包测试）：</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    validateAndProcessExpertImportRows(
                      [
                        {
                          '*用户名': `exp_imp_${Math.floor(1000 + Math.random() * 8999)}`,
                          '*密码': 'Exp2026Pass',
                          真实姓名: '沈墨涵',
                          身份证号: `11010819820715${Math.floor(1000 + Math.random() * 8999)}`,
                          手机号: `1371088${Math.floor(1000 + Math.random() * 8999)}`,
                          邮箱: `shenmh_${Math.floor(100 + Math.random() * 899)}@buaa.edu.cn`,
                          '*所属院校': lockedUniversity || '北京航空航天大学',
                          '*所在单位': '网络空间安全学院 · 智能攻防研究中心',
                          '*职位': '教授 / 博士生导师',
                          '*专业领域': 'AI安全与自动化攻防',
                          '*专家简介': '长期专注人工智能安全与智能漏洞挖掘研究，担任多项国家级科研项目负责人。',
                        },
                        {
                          '*用户名': `exp_opt_${Math.floor(1000 + Math.random() * 8999)}`,
                          '*密码': 'Exp2026Pass',
                          真实姓名: '',
                          身份证号: '',
                          手机号: '',
                          邮箱: '',
                          '*所属院校': lockedUniversity || '清华大学',
                          '*所在单位': '软件安全实验室',
                          '*职位': '高级研究员',
                          '*专业领域': '固件逆向与工控安全',
                          '*专家简介': '深耕工业控制协议解析与嵌入式系统脆弱性评估领域，具备丰富竞赛命题与评审经验。',
                        },
                      ],
                      `${isSchoolExpertMode ? '高校' : '大赛'}专家正常导入样例(含选填留空).xlsx`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
                >
                  测试正常导入（含完整字段与选填留空专家）
                </button>

                <button
                  type="button"
                  onClick={() =>
                    validateAndProcessExpertImportRows(
                      [
                        {
                          '*用户名': 'linyuanhang',
                          '*密码': '123',
                          真实姓名: '林远航',
                          身份证号: '110108200403156812',
                          手机号: '13810246921',
                          邮箱: 'linyuanhang@buaa.edu.cn',
                          '*所属院校': lockedUniversity || '北京航空航天大学',
                          '*所在单位': '网络空间安全学院',
                          '*职位': '副教授',
                          '*专业领域': '系统安全',
                          '*专家简介': '测试与已有用户用户名/身份证号/手机号/邮箱重复及密码长度报错拦截。',
                        },
                      ],
                      '专家重复与格式异常拦截测试表.xlsx'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                >
                  测试重复性及格式校验失败拦截
                </button>
              </div>
            </div>

            {/* 导入结果反馈 */}
            {expertImportResult && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-700">
                  检测文件：
                  <span className="font-mono text-[#0284C7]">{expertImportFileName}</span>
                </div>

                {expertImportResult.abortedDueToError ? (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-red-800 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                        <span>
                          检测到 {expertImportResult.errors.length}{' '}
                          处重复或格式校验异常，导入已失败！请修正后重新导入：
                        </span>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg border border-red-200 divide-y divide-red-100 max-h-48 overflow-y-auto text-xs">
                      {expertImportResult.errors.map((err, idx) => (
                        <div key={idx} className="p-2.5 text-red-700 font-medium">
                          {err.errorReason}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                    <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        批量导入成功：已同步创建{' '}
                        <strong className="font-mono">{expertImportResult.successAddedCount}</strong>{' '}
                        位{isSchoolExpertMode ? '高校专家' : '大赛专家'}
                        账号及认证记录，默认已通过状态（无需另行审核），已直接纳入“已通过（专家库）”！
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setExpertImportModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                关闭窗口
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
