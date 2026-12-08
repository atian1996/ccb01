import React, { useState, useMemo, useEffect } from 'react';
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
  Plus,
  Edit3,
  Upload,
  UserCheck,
  Building2,
  ExternalLink,
} from 'lucide-react';
import {
  EXPERT_KEYWORD_TAXONOMY,
  EMPTY_KEYWORD_ROWS,
  formatExpertAffiliation,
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
} from '../utils/attachmentPreview';
import {
  getEffectiveUserStatus,
  type PlatformDirectoryUser,
} from './TeamRegistrationSystem';
import type {
  InstitutionRecord,
  VerificationAttachmentItem,
} from './InstitutionAndContentManagement';
import { STANDARD_UNIVERSITIES } from './AuthAndUserCenter';

function formatLocalTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

interface AdminExpertCertificationManagementProps {
  expertCategory?: ExpertCertCategory;
  lockedUniversity?: string;
  records: ExpertCertApplicationRecord[];
  onChangeRecords: React.Dispatch<React.SetStateAction<ExpertCertApplicationRecord[]>>;
  worksTeams?: WorksTeamRecord[];
  worksConfigs?: WorksRegistrationConfig[];
  platformUsers?: PlatformDirectoryUser[];
  institutions?: InstitutionRecord[];
  reviewerName: string;
  onApproveSyncExpert?: (record: ExpertCertApplicationRecord, isChangeApproval: boolean) => void;
  onRejectSyncExpert?: (
    record: ExpertCertApplicationRecord,
    reason: string,
    isChangeReject: boolean
  ) => void;
  onEditSyncExpert?: (record: ExpertCertApplicationRecord) => void;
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
  institutions = [],
  reviewerName,
  onApproveSyncExpert,
  onRejectSyncExpert,
  onEditSyncExpert,
  onToast,
}) => {
  const isSchoolExpertMode = expertCategory === 'school';
  const [activeTab, setActiveTab] = useState<AdminExpertCertTabStatus>('pending');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [filterOrg, setFilterOrg] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');

  useEffect(() => {
    setSearchKeyword('');
    setFilterSchool('');
    setFilterOrg('');
    setDateStart('');
    setDateEnd('');
    setInspectingRecord(null);
    setExpertFormModalOpen(false);
  }, [expertCategory, lockedUniversity]);

  // 查看详情 / 审核弹窗状态
  const [inspectingRecord, setInspectingRecord] = useState<ExpertCertApplicationRecord | null>(
    null
  );
  const [modalMode, setModalMode] = useState<'detail' | 'review'>('detail');
  const [activeAttachmentIdx, setActiveAttachmentIdx] = useState(0);
  const [snapshotExpanded, setSnapshotExpanded] = useState(false);
  const [reviewOpinion, setReviewOpinion] = useState('');
  const [opinionError, setOpinionError] = useState<string | null>(null);

  // 新增专家（从已注册用户选择） / 编辑专家基本信息弹窗状态
  const [expertFormModalOpen, setExpertFormModalOpen] = useState(false);
  const [editingExpertRecord, setEditingExpertRecord] =
    useState<ExpertCertApplicationRecord | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userSearchKw, setUserSearchKw] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const [formRealName, setFormRealName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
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
    setActiveAttachmentIdx(0);
    setSnapshotExpanded(false);
    setReviewOpinion(rec.reviewComment || '');
    setOpinionError(null);
  };

  // 审核通过并生效
  const handleApprove = () => {
    if (!inspectingRecord) return;
    const nowTime = formatLocalTimestamp();
    const hasPendingChange = Boolean(inspectingRecord.pendingChangeData);

    let updatedRecord: ExpertCertApplicationRecord;
    if (hasPendingChange && inspectingRecord.pendingChangeData) {
      const nextData = inspectingRecord.pendingChangeData;
      const oldSnapshotEntry = {
        id: `snap-auto-${Date.now()}`,
        competitionName: '变更前专家库留档快照（资料复核生效）',
        reviewRound: (isSchoolExpertMode ? '校内评审' : '初赛评审') as '校内评审' | '初赛评审',
        snapshotOrg: formatExpertAffiliation(
          inspectingRecord.schoolOption,
          inspectingRecord.organization
        ),
        snapshotSpecialty: inspectingRecord.specialty,
        usedAt: nowTime.slice(0, 10),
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
        reviewComment: reviewOpinion.trim() || '资质核验通过并正式生效',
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
      onApproveSyncExpert(updatedRecord, hasPendingChange);
    }
    setInspectingRecord(null);
    notify(
      hasPendingChange
        ? `已审核通过【${updatedRecord.realName}】的专家资料变更申请并同步生效！`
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

    const nowTime = formatLocalTimestamp();
    const reason = reviewOpinion.trim();
    const hasPendingChange = Boolean(inspectingRecord.pendingChangeData);

    const updatedRecord: ExpertCertApplicationRecord = hasPendingChange
      ? {
          ...inspectingRecord,
          status: 'approved',
          pendingChangeData: undefined,
          reviewedAt: nowTime,
          reviewer: reviewerName,
          reviewComment: `资料变更已驳回：${reason}`,
        }
      : {
          ...inspectingRecord,
          status: 'rejected',
          pendingChangeData: undefined,
          reviewedAt: nowTime,
          reviewer: reviewerName,
          reviewComment: reason,
        };

    onChangeRecords((prev) =>
      prev.map((item) => (item.id === inspectingRecord.id ? updatedRecord : item))
    );
    if (onRejectSyncExpert) {
      onRejectSyncExpert(updatedRecord, reason, hasPendingChange);
    }
    setInspectingRecord(null);
    notify(
      hasPendingChange
        ? `已驳回【${updatedRecord.realName}】的资料变更申请，原已认证专家信息继续保持有效。`
        : `已驳回【${updatedRecord.realName}】的专家认证申请。`
    );
  };

  // 选择已注册用户后自动带入其基础信息到专家基本信息表单
  const handleSelectRegisteredUser = (u: PlatformDirectoryUser) => {
    setSelectedUserId(u.id);
    setUserSearchKw('');
    setUserDropdownOpen(false);
    setExpertFormError(null);

    const cleanRealName =
      u.realName && u.realName.trim() && u.realName !== '-'
        ? u.realName.trim()
        : u.name.replace(/（.*?）/g, '').trim();
    setFormRealName(cleanRealName);
    setFormPhone(u.phone || '');
    setFormEmail(u.email || '');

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
    } else if (rawUniv && rawUniv !== '未绑定院校') {
      setFormSchoolOption('其他');
      setSchoolSearchKw('其他（企业/科研院所）');
      setFormOrganization(rawUniv);
    } else {
      setFormSchoolOption('');
      setSchoolSearchKw('');
      setFormOrganization('');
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
    setFormRealName('');
    setFormPhone('');
    setFormEmail('');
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
    setFormRealName(rec.realName || '');
    setFormPhone(rec.phone || '');
    setFormEmail(rec.email || '');
    setFormSchoolOption(sourceData.schoolOption || '');
    setSchoolSearchKw(
      sourceData.schoolOption === '其他'
        ? '其他（企业/科研院所）'
        : sourceData.schoolOption || ''
    );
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
    if (!formRealName.trim()) {
      setExpertFormError('请填写专家姓名。');
      return;
    }
    if (!formPhone.trim()) {
      setExpertFormError('请填写联系手机号。');
      return;
    }
    if (!formSchoolOption.trim()) {
      setExpertFormError('请选择所属院校（企业或科研院所专家请选择“其他”）。');
      return;
    }
    if (formSchoolOption === '其他' && !formOrganization.trim()) {
      setExpertFormError('所属院校选择“其他”时，必须填写所在单位名称。');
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
        realName: formRealName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || editingExpertRecord.email,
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
      const newRecord: ExpertCertApplicationRecord = {
        id: `exp-cert-${expertCategory}-${Date.now()}`,
        expertType: expertCategory,
        username: resolvedUsername,
        realName: formRealName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || selectedRegisteredUser.email || `${resolvedUsername}@edu.cn`,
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
        historicalSnapshots: existing?.historicalSnapshots || [],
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

        <button
          type="button"
          onClick={handleOpenAddExpertModal}
          className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0 self-start lg:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{isSchoolExpertMode ? '新增高校专家' : '新增大赛专家'}</span>
        </button>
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
                placeholder={isSchoolExpertMode ? '输入所属院校名称' : '输入所属院校或“其他”'}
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

            <div className="md:col-span-3">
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
          <table className="w-full text-left border-collapse min-w-[1040px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">姓名</th>
                <th className="py-3.5 px-4">手机号</th>
                <th className="py-3.5 px-4">所属院校</th>
                <th className="py-3.5 px-4">所在单位</th>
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
                  <td colSpan={10} className="py-14 text-center text-slate-400">
                    当前状态与筛选条件下暂无{isSchoolExpertMode ? '高校' : '大赛'}专家认证记录
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => {
                  const activeTasks = resolveActiveTasksForExpert(rec);
                  const canReview = rec.status === 'pending';
                  return (
                    <tr key={rec.id} className="hover:bg-sky-50/35 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{rec.realName}</span>
                          {rec.status === 'pending' && activeTasks.length > 0 && (
                            <span
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold"
                              title="该专家当前存在未完成的评审任务，审核时请注意回避校验"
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
                        <div className="font-bold text-slate-800 whitespace-nowrap">
                          {rec.schoolOption || '—'}
                        </div>
                        {rec.status === 'pending' &&
                          rec.pendingChangeData &&
                          rec.pendingChangeData.schoolOption !== rec.schoolOption && (
                            <div className="text-[11px] text-orange-700 font-semibold mt-0.5 whitespace-nowrap">
                              申请更新 → {rec.pendingChangeData.schoolOption}
                            </div>
                          )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-700 max-w-[220px] truncate" title={rec.organization}>
                          {rec.organization || '—'}
                        </div>
                        {rec.status === 'pending' &&
                          rec.pendingChangeData &&
                          rec.pendingChangeData.organization !== rec.organization && (
                            <div className="text-[11px] text-orange-700 font-semibold mt-0.5 truncate max-w-[220px]">
                              申请更新 → {rec.pendingChangeData.organization || '—'}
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
                          <button
                            type="button"
                            onClick={() => handleOpenEditExpertModal(rec)}
                            className="px-2.5 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>编辑</span>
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

                {/* 证明材料附件预览区 */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      证明材料附件（共 {inspectingAttachments.length} 份）
                      {inspectingRecord.status === 'pending' && inspectingRecord.pendingChangeData && (
                        <span className="ml-2 text-orange-600 font-semibold">
                          （展示本次提交的最新证明材料）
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
                                {(att.fileType || 'FILE').toUpperCase()} · {att.size}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="md:col-span-7 bg-slate-100 rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center min-h-[220px]">
                        {(() => {
                          const activeAtt =
                            inspectingAttachments[activeAttachmentIdx] || inspectingAttachments[0];
                          if (!activeAtt) return null;
                          const previewCategory = getAttachmentPreviewCategory(
                            activeAtt.name,
                            activeAtt.fileType
                          );
                          const previewMeta = {
                            name: activeAtt.name,
                            ext:
                              activeAtt.fileType && activeAtt.fileType !== 'image'
                                ? activeAtt.fileType
                                : undefined,
                            sizeLabel: activeAtt.size,
                            uploadedAt: inspectingRecord.submittedAt,
                            fileUrl:
                              activeAtt.url &&
                              (activeAtt.url.startsWith('blob:') || activeAtt.url.startsWith('data:'))
                                ? activeAtt.url
                                : undefined,
                            university: formatExpertAffiliation(
                              inspectingRecord.schoolOption,
                              inspectingRecord.organization
                            ),
                            teamName: `${inspectingRecord.realName}（${
                              isSchoolExpertMode ? '高校专家' : '大赛专家'
                            }证明材料）`,
                            workTitle: activeAtt.name,
                            slotLabel: '专家资质证明材料',
                            kind: 'proof_document' as const,
                          };
                          if (previewCategory === 'image') {
                            const imgSrc =
                              activeAtt.url || buildMockPreviewImageDataUrl(previewMeta);
                            return (
                              <>
                                <img
                                  src={imgSrc}
                                  alt={activeAtt.name}
                                  className="max-h-[240px] rounded-lg object-contain bg-white shadow-xs"
                                />
                                <div className="text-[11px] text-slate-500 mt-2">
                                  当前图片预览：{activeAtt.name}
                                </div>
                              </>
                            );
                          }
                          if (previewCategory === 'document') {
                            return (
                              <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-3 w-full max-w-sm shadow-2xs">
                                <FileText className="w-10 h-10 text-[#0284C7] mx-auto" />
                                <div className="text-xs font-bold text-slate-900 break-all">
                                  {activeAtt.name}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  文件格式：{(activeAtt.fileType || 'DOC').toUpperCase()} · 大小：
                                  {activeAtt.size}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openDocumentPreviewInNewWindow(previewMeta)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer shadow-xs"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>新窗口打开文档预览</span>
                                </button>
                              </div>
                            );
                          }
                          return (
                            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-2 w-full max-w-sm shadow-2xs">
                              <FileText className="w-10 h-10 text-slate-400 mx-auto" />
                              <div className="text-xs font-bold text-slate-800 break-all">
                                {activeAtt.name}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                压缩包/专有格式附件（{(activeAtt.fileType || 'FILE').toUpperCase()} ·{' '}
                                {activeAtt.size}），请核验文件名与归档信息
                              </div>
                            </div>
                          );
                        })()}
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

                  {/* 姓名 / 手机 / 邮箱 */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        专家姓名 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formRealName}
                        onChange={(e) => setFormRealName(e.target.value)}
                        placeholder="请输入专家真实姓名"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        联系手机 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        placeholder="请输入联系手机号"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        联系邮箱
                      </label>
                      <input
                        type="email"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="请输入联系邮箱"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 所属院校 + 所在单位 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1 relative">
                      <label className="block text-xs font-bold text-slate-700">
                        所属院校 <span className="text-red-500">*</span>
                        <span className="font-normal text-slate-400 ml-1">
                          （非高校专家请选“其他”）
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
                          placeholder="搜索选择高校，或选“其他（企业/科研院所）”"
                          className="w-full pl-8 pr-8 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
                        />
                        {!lockedUniversity && (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        )}
                      </div>
                      {!lockedUniversity && schoolDropdownOpen && (
                        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto divide-y divide-slate-100">
                          <button
                            type="button"
                            onMouseDown={() => {
                              setFormSchoolOption('其他');
                              setSchoolSearchKw('其他（企业/科研院所）');
                              setSchoolDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-2 text-left text-xs font-bold flex items-center justify-between hover:bg-amber-50 cursor-pointer ${
                              formSchoolOption === '其他'
                                ? 'bg-amber-50 text-amber-800'
                                : 'text-amber-700'
                            }`}
                          >
                            <span>其他（企业 / 科研院所 / 测评机构）</span>
                            <span className="text-[10px] font-normal">需必填所在单位</span>
                          </button>
                          {filteredSchoolOptions.map((s) => (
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
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        所在单位 {formSchoolOption === '其他' && <span className="text-red-500">*</span>}
                        <span className="font-normal text-slate-400 ml-1">
                          {formSchoolOption === '其他' ? '（必填）' : '（院系/实验室，选填）'}
                        </span>
                      </label>
                      <input
                        type="text"
                        value={formOrganization}
                        onChange={(e) => setFormOrganization(e.target.value)}
                        placeholder={
                          formSchoolOption === '其他'
                            ? '请输入企业或科研院所全称'
                            : '例如：网络空间安全学院 · 系统安全实验室'
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 职位 + 专业领域 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        职位 / 职称 <span className="text-red-500">*</span>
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
                              accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.ppt,.pptx,.zip,.rar"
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
    </div>
  );
};
