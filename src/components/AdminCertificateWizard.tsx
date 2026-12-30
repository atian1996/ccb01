import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { CompetitionCatalogItem } from '../data/competitionData';
import {
  resolveTeamAuditStages,
  type CaptainTeamRecord,
  type PlatformDirectoryUser,
} from './TeamRegistrationSystem';
import type { WorksTeamRecord } from '../data/worksCompetitionData';
import {
  buildCertQrPayload,
  formatCertNumberByRule,
  generateCertVerifyCode,
  getFixedCertNumberingRule,
  getNowDateTimeStr,
  getTodayIsoDate,
  type CertCompetitionCategory,
  type CertificateTemplate,
  type ManagedCertificateRecord,
} from '../data/certificateData';
import type { AuditLogEntry } from './AuthAndUserCenter';
import {
  UniversalCertificatePreviewModal,
  type UniversalCertificatePreviewData,
} from './UniversalCertificateModal';

interface WizardSourceStudent {
  key: string;
  name: string;
  phone?: string;
  idCard?: string;
  roleLabel: '队长' | '队员';
  university: string;
  teamId: string;
  teamName: string;
}

interface WizardSourceTeacher {
  key: string;
  name: string;
  phone?: string;
  university: string;
  teamId: string;
  teamName: string;
}

interface WizardSourceTeam {
  teamId: string;
  teamName: string;
  university: string;
  captainName: string;
  membersSummary: string;
  rankLabel?: string;
  students: WizardSourceStudent[];
  advisors: WizardSourceTeacher[];
  rosterType: 'defense_final' | 'works_finalist';
}

export interface DraftPendingCertificate {
  draftId: string;
  recipientName: string;
  university: string;
  teamName: string;
  awardName: string;
  competitionTitle: string;
  issueDate: string;
  certNo: string;
  captainName: string;
  membersSummary: string;
  phone: string;
  idCard: string;
  sourceTeamId?: string;
  sourceRosterSnapshotType: 'defense_final' | 'works_finalist' | 'external';
}

interface PrecheckRowIssue {
  draftId: string;
  rowIndex: number;
  recipientName: string;
  certNo: string;
  reasons: string[];
}

interface DraftRowValidationResult {
  errors: string[];
  warnings: string[];
}

interface AdminCertificateWizardProps {
  templates: CertificateTemplate[];
  certificates: ManagedCertificateRecord[];
  competitions: CompetitionCatalogItem[];
  captainTeams: CaptainTeamRecord[];
  worksTeams: WorksTeamRecord[];
  platformUsers: PlatformDirectoryUser[];
  adminName: string;
  onCancel: () => void;
  onConfirmIssue: (newRecords: ManagedCertificateRecord[]) => void;
  onAddAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminCertificateWizard: React.FC<AdminCertificateWizardProps> = ({
  templates,
  certificates,
  competitions,
  captainTeams,
  worksTeams,
  platformUsers,
  adminName,
  onCancel,
  onConfirmIssue,
  onAddAuditLog,
  onToast,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [previewDraftCertData, setPreviewDraftCertData] =
    useState<UniversalCertificatePreviewData | null>(null);

  // Step 1: 类别与模板
  const [category, setCategory] = useState<CertCompetitionCategory>('防护赛');
  const enabledTemplatesForCategory = useMemo(
    () =>
      templates.filter(
        (t) => t.competitionCategory === category && t.status === 'enabled'
      ),
    [templates, category]
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    () =>
      templates.find((t) => t.competitionCategory === '防护赛' && t.status === 'enabled')?.id || ''
  );

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || null,
    [templates, selectedTemplateId]
  );

  // Step 2: 关联赛事（选填 · 带搜索下拉框）
  const [linkEventMode, setLinkEventMode] = useState<'linked' | 'external'>('linked');
  const categoryCompetitions = useMemo(
    () => competitions.filter((c) => (c.competitionType || '防护赛') === category),
    [competitions, category]
  );
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>(
    () => competitions.find((c) => (c.competitionType || '防护赛') === '防护赛')?.id || ''
  );
  const selectedCompetition = useMemo(
    () => competitions.find((c) => c.id === selectedCompetitionId) || null,
    [competitions, selectedCompetitionId]
  );
  const [compDropdownOpen, setCompDropdownOpen] = useState(false);
  const [compSearchKeyword, setCompSearchKeyword] = useState('');
  const compDropdownRef = useRef<HTMLDivElement>(null);
  const compSearchInputRef = useRef<HTMLInputElement>(null);

  const filteredCategoryCompetitions = useMemo(() => {
    const kw = compSearchKeyword.trim().toLowerCase();
    if (!kw) return categoryCompetitions;
    return categoryCompetitions.filter((c) =>
      c.title.toLowerCase().includes(kw)
    );
  }, [categoryCompetitions, compSearchKeyword]);

  useEffect(() => {
    if (!compDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        compDropdownRef.current &&
        !compDropdownRef.current.contains(event.target as Node)
      ) {
        setCompDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    const timer = window.setTimeout(() => {
      compSearchInputRef.current?.focus();
    }, 30);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.clearTimeout(timer);
    };
  }, [compDropdownOpen]);

  // 严格限定数据源：防护赛仅【最终参赛队伍清单】，作品赛仅【最终决赛名单】
  const { finalTeamsPool, excludedTeamCount } = useMemo(() => {
    if (linkEventMode !== 'linked' || !selectedCompetitionId) {
      return { finalTeamsPool: [] as WizardSourceTeam[], excludedTeamCount: 0 };
    }

    if (category === '防护赛') {
      const eventAll = captainTeams.filter((t) => t.competitionId === selectedCompetitionId);
      const valid = eventAll.filter((t) => resolveTeamAuditStages(t).regStatusKey === 'approved');
      const pool: WizardSourceTeam[] = valid.map((t) => {
        const snapMembers = t.approvedSnapshot?.members;
        const students: WizardSourceStudent[] = snapMembers
          ? snapMembers
              .filter((m) => m.role !== '指导教师')
              .map((m, i) => {
                const matchedUser = platformUsers.find(
                  (u) => !u.isDeleted && (u.realName === m.name || u.phone === m.phone)
                );
                return {
                  key: `${t.id}-stu-${i}-${m.name}`,
                  name: m.name,
                  phone: m.phone || matchedUser?.phone || '',
                  idCard: matchedUser?.idNumber || '',
                  roleLabel: m.role === '队长' ? '队长' : '队员',
                  university: m.university || t.university,
                  teamId: t.id,
                  teamName: t.teamName,
                };
              })
          : [
              {
                key: `${t.id}-cap-${t.captainName}`,
                name: t.captainName,
                phone: t.captainPhone || '',
                idCard:
                  platformUsers.find((u) => !u.isDeleted && u.realName === t.captainName)
                    ?.idNumber || '',
                roleLabel: '队长',
                university: t.university,
                teamId: t.id,
                teamName: t.teamName,
              },
              ...t.members
                .filter((m) => m.confirmStatus === 'accepted')
                .map((m, i) => ({
                  key: `${t.id}-mem-${i}-${m.name}`,
                  name: m.name,
                  phone: m.phone || '',
                  idCard:
                    platformUsers.find((u) => !u.isDeleted && u.realName === m.name)?.idNumber || '',
                  roleLabel: '队员' as const,
                  university: m.university || t.university,
                  teamId: t.id,
                  teamName: t.teamName,
                })),
            ];

        const advisors: WizardSourceTeacher[] = snapMembers
          ? snapMembers
              .filter((m) => m.role === '指导教师')
              .map((m, i) => ({
                key: `${t.id}-adv-${i}-${m.name}`,
                name: m.name,
                phone: m.phone || '',
                university: m.university || t.university,
                teamId: t.id,
                teamName: t.teamName,
              }))
          : t.advisors
              .filter((a) => a.confirmStatus === 'accepted')
              .map((a, i) => ({
                key: `${t.id}-adv-${i}-${a.name}`,
                name: a.name,
                phone: a.phone || '',
                university: a.university || t.university,
                teamId: t.id,
                teamName: t.teamName,
              }));

        return {
          teamId: t.id,
          teamName: t.teamName,
          university: t.university,
          captainName: t.captainName,
          membersSummary: students.map((s) => s.name).join('、'),
          rankLabel: t.schoolRank ? `校内第${t.schoolRank}名` : undefined,
          students,
          advisors,
          rosterType: 'defense_final',
        };
      });
      return {
        finalTeamsPool: pool,
        excludedTeamCount: Math.max(0, eventAll.length - valid.length),
      };
    }

    // 作品赛：仅限【最终决赛名单】(status === 'finalist')
    const eventAll = worksTeams.filter(
      (t) => t.competitionId === selectedCompetitionId && t.status !== 'disbanded'
    );
    const valid = eventAll.filter((t) => t.status === 'finalist');
    const pool: WizardSourceTeam[] = valid.map((t) => {
      const acceptedMembers = t.members.filter(
        (m) => m.role === 'member' && m.confirmStatus !== 'declined'
      );
      const acceptedAdvisors = t.members.filter(
        (m) => m.role === 'advisor' && m.confirmStatus !== 'declined'
      );
      const students: WizardSourceStudent[] = [
        {
          key: `${t.id}-cap-${t.captainName}`,
          name: t.captainName,
          phone: t.captainPhone || '',
          idCard:
            platformUsers.find((u) => !u.isDeleted && u.realName === t.captainName)?.idNumber || '',
          roleLabel: '队长',
          university: t.university,
          teamId: t.id,
          teamName: t.teamName,
        },
        ...acceptedMembers.map((m, i) => ({
          key: `${t.id}-mem-${i}-${m.name}`,
          name: m.name,
          phone: m.phone || '',
          idCard: platformUsers.find((u) => !u.isDeleted && u.realName === m.name)?.idNumber || '',
          roleLabel: '队员' as const,
          university: m.university || t.university,
          teamId: t.id,
          teamName: t.teamName,
        })),
      ];
      const advisors: WizardSourceTeacher[] = acceptedAdvisors.map((a, i) => ({
        key: `${t.id}-adv-${i}-${a.name}`,
        name: a.name,
        phone: a.phone || '',
        university: a.university || t.university,
        teamId: t.id,
        teamName: t.teamName,
      }));
      return {
        teamId: t.id,
        teamName: t.teamName,
        university: t.university,
        captainName: t.captainName,
        membersSummary: students.map((s) => s.name).join('、'),
        rankLabel: t.prelimRank ? `初赛第${t.prelimRank}名` : '已晋级决赛',
        students,
        advisors,
        rosterType: 'works_finalist',
      };
    });
    return {
      finalTeamsPool: pool,
      excludedTeamCount: Math.max(0, eventAll.length - valid.length),
    };
  }, [linkEventMode, selectedCompetitionId, category, captainTeams, worksTeams, platformUsers]);

  // 步骤3: 各层级独立搜索与每页 10 条分页状态
  const STEP3_PAGE_SIZE = 10;
  const [uniSearch, setUniSearch] = useState('');
  const [teamSearch, setTeamSearch] = useState('');
  const [personSearch, setPersonSearch] = useState('');
  const [uniPage, setUniPage] = useState(1);
  const [teamPage, setTeamPage] = useState(1);
  const [personPage, setPersonPage] = useState(1);

  const [activeUniFilter, setActiveUniFilter] = useState<string>('');
  const [activeTeamFilterId, setActiveTeamFilterId] = useState<string>('');

  const [checkedUniversities, setCheckedUniversities] = useState<string[]>([]);
  const [checkedTeamIds, setCheckedTeamIds] = useState<string[]>([]);
  const [checkedStudentKeys, setCheckedStudentKeys] = useState<string[]>([]);
  const [checkedTeacherKeys, setCheckedTeacherKeys] = useState<string[]>([]);

  // 步骤4: 待生成列表
  const [draftList, setDraftList] = useState<DraftPendingCertificate[]>([]);

  const resetStep3Filters = () => {
    setUniSearch('');
    setTeamSearch('');
    setPersonSearch('');
    setUniPage(1);
    setTeamPage(1);
    setPersonPage(1);
    setActiveUniFilter('');
    setActiveTeamFilterId('');
    setCheckedUniversities([]);
    setCheckedTeamIds([]);
    setCheckedStudentKeys([]);
    setCheckedTeacherKeys([]);
  };

  const allocateNextSeqNumbers = (count: number, extraExistingNos: string[] = []): string[] => {
    const rule = getFixedCertNumberingRule(category);
    const existingSet = new Set([
      ...certificates.map((c) => c.certNo.toUpperCase()),
      ...extraExistingNos.map((n) => n.toUpperCase()),
    ]);
    const generated: string[] = [];
    let seq = certificates.length + 1;
    while (generated.length < count) {
      const candidate = formatCertNumberByRule(rule, category, seq, '2026');
      if (!existingSet.has(candidate.toUpperCase())) {
        generated.push(candidate);
        existingSet.add(candidate.toUpperCase());
      }
      seq += 1;
    }
    return generated;
  };

  // 步骤3 数据聚合
  const uniList = useMemo(() => {
    const map = new Map<string, { university: string; teamCount: number }>();
    finalTeamsPool.forEach((t) => {
      const cur = map.get(t.university) || { university: t.university, teamCount: 0 };
      cur.teamCount += 1;
      map.set(t.university, cur);
    });
    return Array.from(map.values()).sort((a, b) =>
      a.university.localeCompare(b.university, 'zh-CN')
    );
  }, [finalTeamsPool]);

  const filteredStep3Unis = useMemo(() => {
    const kw = uniSearch.trim().toLowerCase();
    if (!kw) return uniList;
    return uniList.filter((u) => u.university.toLowerCase().includes(kw));
  }, [uniList, uniSearch]);

  const uniTotalPages = Math.max(1, Math.ceil(filteredStep3Unis.length / STEP3_PAGE_SIZE));
  const safeUniPage = Math.min(uniPage, uniTotalPages);
  const pagedStep3Unis = useMemo(() => {
    const start = (safeUniPage - 1) * STEP3_PAGE_SIZE;
    return filteredStep3Unis.slice(start, start + STEP3_PAGE_SIZE);
  }, [filteredStep3Unis, safeUniPage]);

  const teamsForActiveUni = useMemo(() => {
    return finalTeamsPool.filter((t) =>
      activeUniFilter ? t.university === activeUniFilter : true
    );
  }, [finalTeamsPool, activeUniFilter]);

  const filteredStep3Teams = useMemo(() => {
    const kw = teamSearch.trim().toLowerCase();
    if (!kw) return teamsForActiveUni;
    return teamsForActiveUni.filter(
      (t) =>
        t.teamName.toLowerCase().includes(kw) ||
        t.captainName.toLowerCase().includes(kw)
    );
  }, [teamsForActiveUni, teamSearch]);

  const teamTotalPages = Math.max(1, Math.ceil(filteredStep3Teams.length / STEP3_PAGE_SIZE));
  const safeTeamPage = Math.min(teamPage, teamTotalPages);
  const pagedStep3Teams = useMemo(() => {
    const start = (safeTeamPage - 1) * STEP3_PAGE_SIZE;
    return filteredStep3Teams.slice(start, start + STEP3_PAGE_SIZE);
  }, [filteredStep3Teams, safeTeamPage]);

  const activeTeamObj = useMemo(
    () => finalTeamsPool.find((t) => t.teamId === activeTeamFilterId) || null,
    [finalTeamsPool, activeTeamFilterId]
  );

  const renderLevelPagination = (
    currentPage: number,
    totalItems: number,
    onPageChange: (page: number) => void
  ) => {
    const totalPages = Math.max(1, Math.ceil(totalItems / STEP3_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    return (
      <div className="px-3 py-2 bg-slate-50/90 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px] text-slate-500 shrink-0">
        <span className="font-mono-num whitespace-nowrap">
          共 {totalItems} 条 · 第 {safePage}/{totalPages} 页
        </span>
        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="w-6 h-6 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-600 cursor-pointer"
            aria-label="上一页"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="w-6 h-6 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-600 cursor-pointer"
            aria-label="下一页"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  // 点击【导入到待生成列表】
  const handleImportToDraftList = () => {
    if (!selectedTemplate) return;
    const recipientType = selectedTemplate.recipientType;
    const compTitle = selectedCompetition?.title || '外部赛事 / 特邀颁奖';
    const today = getTodayIsoDate();
    const existingDraftNos = draftList.map((d) => d.certNo);

    const newRows: Omit<DraftPendingCertificate, 'certNo'>[] = [];

    if (recipientType === '参赛院校') {
      checkedUniversities.forEach((uni) => {
        newRows.push({
          draftId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          recipientName: uni,
          university: uni,
          teamName: '',
          awardName: selectedTemplate.awardName,
          competitionTitle: compTitle,
          issueDate: today,
          captainName: '',
          membersSummary: '',
          phone: '',
          idCard: '',
          sourceRosterSnapshotType:
            category === '防护赛' ? 'defense_final' : 'works_finalist',
        });
      });
    } else if (recipientType === '参赛队伍') {
      finalTeamsPool
        .filter((t) => checkedTeamIds.includes(t.teamId))
        .forEach((t) => {
          newRows.push({
            draftId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            recipientName: t.teamName,
            university: t.university,
            teamName: t.teamName,
            awardName: selectedTemplate.awardName,
            competitionTitle: compTitle,
            issueDate: today,
            captainName: t.captainName,
            membersSummary: t.membersSummary,
            phone: '',
            idCard: '',
            sourceTeamId: t.teamId,
            sourceRosterSnapshotType: t.rosterType,
          });
        });
    } else if (recipientType === '参赛学生') {
      finalTeamsPool.forEach((t) => {
        t.students
          .filter((s) => checkedStudentKeys.includes(s.key))
          .forEach((s) => {
            newRows.push({
              draftId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              recipientName: s.name,
              university: s.university,
              teamName: t.teamName,
              awardName: selectedTemplate.awardName,
              competitionTitle: compTitle,
              issueDate: today,
              captainName: t.captainName,
              membersSummary: t.membersSummary,
              phone: s.phone || '',
              idCard: s.idCard || '',
              sourceTeamId: t.teamId,
              sourceRosterSnapshotType: t.rosterType,
            });
          });
      });
    } else if (recipientType === '指导教师') {
      finalTeamsPool.forEach((t) => {
        t.advisors
          .filter((a) => checkedTeacherKeys.includes(a.key))
          .forEach((a) => {
            newRows.push({
              draftId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              recipientName: a.name,
              university: a.university,
              teamName: t.teamName,
              awardName: selectedTemplate.awardName,
              competitionTitle: compTitle,
              issueDate: today,
              captainName: t.captainName,
              membersSummary: t.membersSummary,
              phone: a.phone || '',
              idCard: '',
              sourceTeamId: t.teamId,
              sourceRosterSnapshotType: t.rosterType,
            });
          });
      });
    }

    if (newRows.length === 0) {
      onToast('请至少勾选 1 个获奖对象后再导入待生成列表', 'error');
      return;
    }

    const allocatedNos = allocateNextSeqNumbers(newRows.length, existingDraftNos);
    const enriched: DraftPendingCertificate[] = newRows.map((r, i) => ({
      ...r,
      certNo: allocatedNos[i],
    }));

    setDraftList((prev) => [...prev, ...enriched]);
    setCheckedUniversities([]);
    setCheckedTeamIds([]);
    setCheckedStudentKeys([]);
    setCheckedTeacherKeys([]);
    onToast(`已导入 ${enriched.length} 条记录到待生成列表，请核对并可进行二次编辑。`);
    setStep(4);
  };

  // Step 4: 单条新增
  const handleAddSingleDraft = () => {
    if (!selectedTemplate) return;
    const [nextNo] = allocateNextSeqNumbers(1, draftList.map((d) => d.certNo));
    const newRow: DraftPendingCertificate = {
      draftId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recipientName: '',
      university: '',
      teamName: '',
      awardName: selectedTemplate.awardName,
      competitionTitle:
        linkEventMode === 'linked' && selectedCompetition
          ? selectedCompetition.title
          : '2026第五届“XX杯”网数智安全大赛',
      issueDate: getTodayIsoDate(),
      certNo: nextNo,
      captainName: '',
      membersSummary: '',
      phone: '',
      idCard: '',
      sourceRosterSnapshotType: 'external',
    };
    setDraftList((prev) => [...prev, newRow]);
  };

  // 单行校验：证书编号唯一性/非空及模板有效性为阻断异常(errors)，其余均为提醒不拦截(warnings)
  const validateDraftRow = (
    row: DraftPendingCertificate,
    allRows: DraftPendingCertificate[]
  ): DraftRowValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    if (!selectedTemplate || selectedTemplate.status !== 'enabled') {
      errors.push('未选择有效的已启用证书模板');
      return { errors, warnings };
    }
    const recType = selectedTemplate.recipientType;

    // 1. 硬性拦截：仅严格校验候选证书编号非空与唯一性
    const certNoNorm = row.certNo.trim().toUpperCase();
    if (!certNoNorm) {
      errors.push('候选证书编号为空');
    } else {
      const dupInDraft = allRows.filter(
        (other) => other.certNo.trim().toUpperCase() === certNoNorm
      ).length;
      if (dupInDraft > 1) {
        errors.push('待生成列表内证书编号重复（须保证唯一）');
      }
      const conflictFormal = certificates.some(
        (c) => c.certNo.trim().toUpperCase() === certNoNorm
      );
      if (conflictFormal) {
        errors.push('候选编号与已正式生成证书编号冲突（须保证唯一）');
      }
    }

    // 2. 非阻断提醒：字段完整度、同对象同赛事同奖项重复、源名单变更等仅作提醒不拦截
    if (!row.recipientName.trim()) {
      warnings.push(
        recType === '参赛院校'
          ? '未填写获奖对象（院校名称）'
          : recType === '参赛队伍'
          ? '未填写获奖对象（队伍名称）'
          : '未填写获奖对象（真实姓名）'
      );
    }
    if (!row.university.trim()) {
      warnings.push('未填写所属院校');
    }
    if (recType === '参赛队伍' && !row.teamName.trim()) {
      warnings.push('未填写队伍名称');
    }
    if (!row.awardName.trim()) warnings.push('未填写奖项名称');
    if (!row.competitionTitle.trim()) warnings.push('未填写赛事名称');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.issueDate.trim())) {
      warnings.push('发证日期格式建议为 YYYY-MM-DD');
    }

    // 同对象 + 同赛事 + 同奖项重复检测（提醒不拦截）
    if (row.recipientName.trim() && row.awardName.trim() && row.competitionTitle.trim()) {
      const recNorm = row.recipientName.trim();
      const awardNorm = row.awardName.trim();
      const compNorm = row.competitionTitle.trim();

      const existsValid = certificates.find(
        (c) =>
          c.status !== 'voided' &&
          c.recipientName.trim() === recNorm &&
          c.awardName.trim() === awardNorm &&
          c.competitionTitle.trim() === compNorm
      );
      if (existsValid) {
        warnings.push(
          `该对象在本赛事同奖项下已存在有效证书（${existsValid.certNo}），请核对是否确认重复签发`
        );
      }

      const dupSameAwardInDraft = allRows.filter(
        (other) =>
          other.recipientName.trim() === recNorm &&
          other.awardName.trim() === awardNorm &&
          other.competitionTitle.trim() === compNorm
      ).length;
      if (dupSameAwardInDraft > 1) {
        warnings.push('待生成列表内存在同对象、同赛事、同奖项的重复记录（编号不同允许创建）');
      }
    }

    // 关联赛事校验：源队伍不在最终名单中仅作提醒不拦截
    if (
      linkEventMode === 'linked' &&
      selectedCompetitionId &&
      row.sourceTeamId &&
      row.sourceRosterSnapshotType !== 'external'
    ) {
      const stillInPool = finalTeamsPool.some((t) => t.teamId === row.sourceTeamId);
      if (!stillInPool) {
        warnings.push('源队伍已不在当前赛事最终晋级/决赛有效名单内');
      }
    }

    return { errors, warnings };
  };

  // 步骤5 预检结果汇总
  const precheckSummary = useMemo(() => {
    const errors: PrecheckRowIssue[] = [];
    const warnings: PrecheckRowIssue[] = [];
    const warningsByDraftId: Record<string, string[]> = {};
    const passedDrafts: DraftPendingCertificate[] = [];

    draftList.forEach((row, idx) => {
      const res = validateDraftRow(row, draftList);
      if (res.warnings.length > 0) {
        warningsByDraftId[row.draftId] = res.warnings;
        warnings.push({
          draftId: row.draftId,
          rowIndex: idx + 1,
          recipientName: row.recipientName || '（未填对象）',
          certNo: row.certNo || '（无编号）',
          reasons: res.warnings,
        });
      }
      if (res.errors.length > 0) {
        errors.push({
          draftId: row.draftId,
          rowIndex: idx + 1,
          recipientName: row.recipientName || '（未填对象）',
          certNo: row.certNo || '（无编号）',
          reasons: res.errors,
        });
      } else {
        passedDrafts.push(row);
      }
    });

    const templateValid =
      Boolean(selectedTemplate) &&
      selectedTemplate?.status === 'enabled' &&
      selectedTemplate?.competitionCategory === category;

    return {
      errors,
      warnings,
      warningsByDraftId,
      passedDrafts,
      templateValid,
    };
  }, [draftList, selectedTemplate, category, certificates, finalTeamsPool, linkEventMode, selectedCompetitionId]);

  const handleFinalConfirmGenerate = () => {
    if (!selectedTemplate || selectedTemplate.status !== 'enabled') {
      onToast('所选证书模板已被停用或不存在，请返回重新选择已启用模板', 'error');
      return;
    }
    if (precheckSummary.errors.length > 0) {
      onToast('存在证书编号为空或重复/冲突的记录，请返回步骤4修正后再生成', 'error');
      return;
    }
    if (precheckSummary.passedDrafts.length === 0) {
      onToast('待生成列表为空，请至少保留 1 条有效记录', 'error');
      return;
    }

    // 确认生成前二次复核模板与证书编号唯一性
    const latestTemplate = templates.find((t) => t.id === selectedTemplate.id);
    if (!latestTemplate || latestTemplate.status !== 'enabled') {
      onToast('二次复核失败：模板当前已停用', 'error');
      return;
    }
    const formalNoSet = new Set(certificates.map((c) => c.certNo.trim().toUpperCase()));
    const batchNoSet = new Set<string>();
    for (const d of precheckSummary.passedDrafts) {
      const noKey = d.certNo.trim().toUpperCase();
      if (!noKey || formalNoSet.has(noKey) || batchNoSet.has(noKey)) {
        onToast(`二次复核失败：证书编号「${d.certNo || '空'}」不唯一，请返回步骤4修改`, 'error');
        return;
      }
      batchNoSet.add(noKey);
    }

    const nowTs = getNowDateTimeStr();
    const snap = latestTemplate.currentSnapshot;
    const newRecords: ManagedCertificateRecord[] = precheckSummary.passedDrafts.map((d, idx) => {
      const verifyCode = generateCertVerifyCode(
        d.certNo.trim(),
        d.recipientName.trim(),
        snap.verifyCodeLength,
        snap.verifyAlgorithm
      );
      return {
        id: `cert-${Date.now()}-${idx}`,
        certNo: d.certNo.trim(),
        competitionCategory: category,
        competitionId:
          linkEventMode === 'linked' && selectedCompetitionId ? selectedCompetitionId : undefined,
        competitionTitle: d.competitionTitle.trim(),
        awardName: d.awardName.trim(),
        recipientType: latestTemplate.recipientType,
        recipientName: d.recipientName.trim(),
        university: d.university.trim(),
        teamName: d.teamName.trim() || undefined,
        captainName: d.captainName.trim() || undefined,
        membersSummary: d.membersSummary.trim() || undefined,
        phone: d.phone.trim() || undefined,
        idCard: d.idCard.trim() || undefined,
        issueDate: d.issueDate.trim(),
        templateId: latestTemplate.id,
        templateName: latestTemplate.templateName,
        templateVersion: latestTemplate.currentVersion,
        numberingRuleVersion: snap.numberingRuleVersion,
        templateSnapshot: JSON.parse(JSON.stringify(snap)),
        antiFakeMethod: snap.antiFakeMethod,
        verifyCode,
        qrVerifyUrl: buildCertQrPayload(d.certNo.trim(), verifyCode),
        status: 'pending_send',
        createdAt: nowTs,
        createdBy: adminName,
        downloadCount: 0,
        sourceTeamId: d.sourceTeamId,
        sourceRosterSnapshotType: d.sourceRosterSnapshotType,
      };
    });

    onAddAuditLog({
      operator: adminName,
      ip: '10.28.104.22',
      location: '证书管理 · 新增证书',
      device: 'Web 管理端',
      action: '批量确认生成正式证书',
      behaviorType: '权限与配置变更',
      result: '成功',
      detail: `模板《${latestTemplate.templateName}》正式生成 ${newRecords.length} 张【待发放】证书，首张编号：${newRecords[0]?.certNo}`,
    });
    onConfirmIssue(newRecords);
  };

  const STEPS = [
    { num: 1, title: '选类别与模板' },
    { num: 2, title: '关联赛事(选填)' },
    { num: 3, title: '层级导入对象' },
    { num: 4, title: '待生成编辑' },
    { num: 5, title: '预检确认生成' },
  ] as const;

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-12">
      {/* 顶部标题与 Stepper */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              新增证书
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>取消并返回列表</span>
          </button>
        </div>

        {/* 5步进度条 */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const active = step === s.num;
            const passed = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (s.num <= step) setStep(s.num);
                }}
                disabled={s.num > step}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                    : passed
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800 cursor-pointer'
                    : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <div className="text-[11px] font-bold">
                  步骤{s.num} {passed ? '✓' : ''}
                </div>
                <div className="text-xs font-extrabold mt-0.5 truncate">{s.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: 选择赛事类别与奖项模板 */}
      {step === 1 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                1. 选择赛事类别 <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(['防护赛', '作品赛'] as CertCompetitionCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      const firstEnabled = templates.find(
                        (t) => t.competitionCategory === cat && t.status === 'enabled'
                      );
                      setSelectedTemplateId(firstEnabled?.id || '');
                      const firstComp = competitions.find(
                        (c) => (c.competitionType || '防护赛') === cat
                      );
                      setSelectedCompetitionId(firstComp?.id || '');
                      setCompSearchKeyword('');
                      resetStep3Filters();
                      setDraftList([]);
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-sm font-extrabold">{cat}</div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {cat === '防护赛'
                        ? '关联赛事导入限【最终参赛队伍清单】'
                        : '关联赛事导入限【最终决赛名单】'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                2. 选择已启用奖项模板 <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => {
                  setSelectedTemplateId(e.target.value);
                  resetStep3Filters();
                  setDraftList([]);
                }}
                className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="">-- 请选择已启用的奖项模板 --</option>
                {enabledTemplatesForCategory.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.templateName}（{t.awardName} · {t.recipientType}）
                  </option>
                ))}
              </select>
              {enabledTemplatesForCategory.length === 0 && (
                <div className="mt-2 text-xs text-red-600 font-semibold">
                  当前【{category}】下暂无已启用模板，请先前往【证书模板管理】启用或新建模板。
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={!selectedTemplate}
              onClick={() => setStep(2)}
              className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-300 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>下一步：关联赛事</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: 关联赛事（选填） */}
      {step === 2 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setLinkEventMode('linked')}
              className={`p-5 rounded-xl border text-left transition-colors cursor-pointer ${
                linkEventMode === 'linked'
                  ? 'bg-sky-50 border-[#0284C7]'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="text-sm font-extrabold text-slate-900">
                关联平台赛事（从最终获奖/晋级名单导入）
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {category === '防护赛'
                  ? '数据源严格限定为所选防护赛【最终参赛队伍清单】，未晋级/淘汰/审核中队伍不可导入'
                  : '数据源严格限定为所选作品赛【最终决赛名单】，未晋级/淘汰/驳回队伍不可导入'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setLinkEventMode('external')}
              className={`p-5 rounded-xl border text-left transition-colors cursor-pointer ${
                linkEventMode === 'external'
                  ? 'bg-sky-50 border-[#0284C7]'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="text-sm font-extrabold text-slate-900">
                不关联赛事（手动新增外部获奖对象）
              </div>
              <p className="text-xs text-slate-500 mt-1">
                适用于历届补发、特邀专家/协办单位表彰或线下独立奖项，直接进入步骤4录入
              </p>
            </button>
          </div>

          {linkEventMode === 'linked' && (
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                选择关联{category}赛事
              </label>

              {/* 支持搜索的赛事下拉框 */}
              <div className="relative" ref={compDropdownRef}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setCompDropdownOpen((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setCompDropdownOpen((prev) => !prev);
                    }
                  }}
                  className={`w-full px-3.5 py-2.5 text-xs bg-white border rounded-xl font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    compDropdownOpen
                      ? 'border-[#0284C7] ring-2 ring-[#0284C7]/15'
                      : 'border-slate-300 hover:border-slate-400'
                  }`}
                >
                  <span
                    className={`truncate ${
                      selectedCompetition ? 'text-slate-900' : 'text-slate-400 font-medium'
                    }`}
                  >
                    {selectedCompetition
                      ? selectedCompetition.title
                      : `-- 请选择或搜索需要关联的${category}赛事 --`}
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    {selectedCompetition && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCompetitionId('');
                          setCompSearchKeyword('');
                          resetStep3Filters();
                        }}
                        className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
                        title="清除已选赛事"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        compDropdownOpen ? 'rotate-180 text-[#0284C7]' : ''
                      }`}
                    />
                  </span>
                </div>

                {compDropdownOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                    <div className="p-2.5 border-b border-slate-100 bg-slate-50/70">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          ref={compSearchInputRef}
                          type="text"
                          value={compSearchKeyword}
                          onChange={(e) => setCompSearchKeyword(e.target.value)}
                          placeholder={`搜索${category}赛事名称...`}
                          className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-[#0284C7] focus:outline-none"
                        />
                        {compSearchKeyword && (
                          <button
                            type="button"
                            onClick={() => setCompSearchKeyword('')}
                            className="p-0.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                      {filteredCategoryCompetitions.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400">
                          未找到匹配的{category}赛事
                        </div>
                      ) : (
                        filteredCategoryCompetitions.map((c) => {
                          const isSelected = c.id === selectedCompetitionId;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setSelectedCompetitionId(c.id);
                                setCompDropdownOpen(false);
                                setCompSearchKeyword('');
                                resetStep3Filters();
                              }}
                              className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-sky-50 text-[#0369A1] font-bold'
                                  : 'text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span className="truncate">{c.title}</span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {selectedCompetitionId && (
                <div className="p-3.5 rounded-xl bg-white border border-sky-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      当前赛事合规导入源（
                      <strong>
                        {category === '防护赛' ? '最终参赛队伍清单' : '最终决赛名单'}
                      </strong>
                      ）：共 <strong className="text-[#0284C7] font-mono-num">{finalTeamsPool.length}</strong> 支有效队伍
                    </span>
                  </div>
                  {excludedTeamCount > 0 && (
                    <span className="text-[11px] text-amber-700 font-semibold">
                      已自动隔离过滤 {excludedTeamCount} 支未晋级/淘汰/审核中队伍
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>上一步</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (linkEventMode === 'linked' && !selectedCompetitionId) {
                  onToast('请选择需要关联的赛事，或切换为“不关联赛事”', 'error');
                  return;
                }
                if (linkEventMode === 'external') {
                  setStep(4);
                } else {
                  setStep(3);
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{linkEventMode === 'external' ? '进入待生成编辑列表' : '下一步：层级查询并导入'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 步骤3: 按层级查询并导入获奖对象 */}
      {step === 3 && selectedTemplate && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                按层级筛选获奖对象（当前模板对象：{selectedTemplate.recipientType}）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedTemplate.recipientType === '参赛院校' &&
                  '路径：关联赛事最终名单 → 按院校聚合去重 → 勾选院校导入'}
                {selectedTemplate.recipientType === '参赛队伍' &&
                  '路径：左侧选择所属院校 → 右侧勾选该校最终名单队伍导入'}
                {selectedTemplate.recipientType === '参赛学生' &&
                  '路径：所属院校 → 所属队伍 → 勾选参赛学生（队长/队员）导入'}
                {selectedTemplate.recipientType === '指导教师' &&
                  '路径：所属院校 → 所属队伍 → 勾选指导教师导入'}
              </p>
            </div>
            {selectedCompetition && (
              <span className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 font-semibold max-w-md truncate">
                来源赛事：{selectedCompetition.title}
              </span>
            )}
          </div>

          {finalTeamsPool.length === 0 ? (
            <div className="p-10 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <div className="text-sm font-bold text-slate-700">
                当前赛事的最终名单暂无可导入队伍
              </div>
              <p className="text-xs text-slate-500">
                请确认该赛事已完成终审并产生最终名单，或返回步骤2切换其他赛事 / 不关联赛事手动新增。
              </p>
            </div>
          ) : selectedTemplate.recipientType === '参赛院校' ? (
            /* 1. 参赛院校：独立搜索 + 10条分页 */
            <div className="border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      filteredStep3Unis.length > 0 &&
                      filteredStep3Unis.every((u) => checkedUniversities.includes(u.university))
                    }
                    onChange={(e) => {
                      const names = filteredStep3Unis.map((u) => u.university);
                      if (e.target.checked) {
                        setCheckedUniversities((prev) => Array.from(new Set([...prev, ...names])));
                      } else {
                        setCheckedUniversities((prev) => prev.filter((name) => !names.includes(name)));
                      }
                    }}
                  />
                  <span>全选当前筛选院校（共 {filteredStep3Unis.length} 所）</span>
                </label>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-[#0284C7] font-bold">
                    已选 {checkedUniversities.length} 所
                  </span>
                  {checkedUniversities.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCheckedUniversities([])}
                      className="text-[11px] text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      清空已选
                    </button>
                  )}
                </div>
              </div>
              <div className="px-4 py-2.5 bg-white border-b border-slate-100">
                <div className="relative max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={uniSearch}
                    onChange={(e) => {
                      setUniSearch(e.target.value);
                      setUniPage(1);
                    }}
                    placeholder="搜索院校名称..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                  />
                  {uniSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setUniSearch('');
                        setUniPage(1);
                      }}
                      className="p-0.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="divide-y divide-slate-100 min-h-[260px]">
                {pagedStep3Unis.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    未找到匹配的入围院校
                  </div>
                ) : (
                  pagedStep3Unis.map((u) => {
                    const checked = checkedUniversities.includes(u.university);
                    return (
                      <label
                        key={u.university}
                        className={`px-4 py-3 flex items-center justify-between cursor-pointer text-xs transition-colors ${
                          checked ? 'bg-sky-50/60' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 font-bold text-slate-900">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCheckedUniversities((prev) =>
                                checked
                                  ? prev.filter((item) => item !== u.university)
                                  : [...prev, u.university]
                              )
                            }
                          />
                          <span>{u.university}</span>
                        </span>
                        <span className="text-slate-500 font-mono-num">
                          入围最终名单 {u.teamCount} 支队伍
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
              {renderLevelPagination(safeUniPage, filteredStep3Unis.length, setUniPage)}
            </div>
          ) : selectedTemplate.recipientType === '参赛队伍' ? (
            /* 2. 参赛队伍：院校 -> 队伍（各层级独立搜索 + 每页10条分页） */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-4 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs shrink-0">
                  <span className="font-extrabold text-slate-700">1. 所属院校</span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {filteredStep3Unis.length} 所
                  </span>
                </div>
                <div className="p-2.5 bg-white border-b border-slate-100 space-y-2 shrink-0">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={uniSearch}
                      onChange={(e) => {
                        setUniSearch(e.target.value);
                        setUniPage(1);
                      }}
                      placeholder="搜索院校名称..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                    {uniSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setUniSearch('');
                          setUniPage(1);
                        }}
                        className="p-0.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveUniFilter('');
                      setTeamPage(1);
                    }}
                    className={`w-full px-3 py-1.5 rounded-lg text-left text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                      activeUniFilter === ''
                        ? 'bg-sky-50 text-[#0284C7] border border-sky-200'
                        : 'bg-slate-50 text-slate-600 border border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <span>全部入围院校</span>
                    <span className="font-mono-num text-[11px]">{finalTeamsPool.length} 队</span>
                  </button>
                </div>
                <div className="divide-y divide-slate-100 text-xs flex-1 min-h-[280px]">
                  {pagedStep3Unis.length === 0 ? (
                    <div className="py-10 text-center text-slate-400">未找到匹配院校</div>
                  ) : (
                    pagedStep3Unis.map((u) => (
                      <button
                        key={u.university}
                        type="button"
                        onClick={() => {
                          setActiveUniFilter(u.university);
                          setTeamPage(1);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          activeUniFilter === u.university
                            ? 'bg-sky-50 text-[#0284C7] font-bold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{u.university}</span>
                        <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                          {u.teamCount} 队
                        </span>
                      </button>
                    ))
                  )}
                </div>
                {renderLevelPagination(safeUniPage, filteredStep3Unis.length, setUniPage)}
              </div>

              <div className="lg:col-span-8 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                  <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={
                        filteredStep3Teams.length > 0 &&
                        filteredStep3Teams.every((t) => checkedTeamIds.includes(t.teamId))
                      }
                      onChange={(e) => {
                        const ids = filteredStep3Teams.map((t) => t.teamId);
                        if (e.target.checked) {
                          setCheckedTeamIds((prev) => Array.from(new Set([...prev, ...ids])));
                        } else {
                          setCheckedTeamIds((prev) => prev.filter((id) => !ids.includes(id)));
                        }
                      }}
                    />
                    <span>2. 所属队伍 · 全选当前筛选（{filteredStep3Teams.length} 支）</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num font-bold text-[#0284C7]">
                      已勾选 {checkedTeamIds.length} 支
                    </span>
                    {checkedTeamIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCheckedTeamIds([])}
                        className="text-[11px] text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        清空
                      </button>
                    )}
                  </div>
                </div>
                <div className="p-2.5 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={teamSearch}
                      onChange={(e) => {
                        setTeamSearch(e.target.value);
                        setTeamPage(1);
                      }}
                      placeholder="搜索队伍名称或队长姓名..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                    {teamSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setTeamSearch('');
                          setTeamPage(1);
                        }}
                        className="p-0.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  {activeUniFilter && (
                    <span className="text-[11px] text-[#0369A1] bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-md font-semibold">
                      当前院校：{activeUniFilter}
                    </span>
                  )}
                </div>
                <div className="divide-y divide-slate-100 text-xs flex-1 min-h-[280px]">
                  {pagedStep3Teams.length === 0 ? (
                    <div className="py-10 text-center text-slate-400">未找到匹配的队伍</div>
                  ) : (
                    pagedStep3Teams.map((t) => {
                      const checked = checkedTeamIds.includes(t.teamId);
                      return (
                        <label
                          key={t.teamId}
                          className={`px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                            checked ? 'bg-sky-50/60' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setCheckedTeamIds((prev) =>
                                  checked
                                    ? prev.filter((id) => id !== t.teamId)
                                    : [...prev, t.teamId]
                                )
                              }
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{t.teamName}</div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {t.university} · 队长 {t.captainName} · {t.rankLabel || '最终名单'}
                              </div>
                            </div>
                          </div>
                          <span className="text-[11px] text-slate-400 truncate max-w-44 shrink-0">
                            成员：{t.membersSummary}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
                {renderLevelPagination(safeTeamPage, filteredStep3Teams.length, setTeamPage)}
              </div>
            </div>
          ) : (
            /* 3 & 4. 参赛学生 / 指导教师：院校 -> 队伍 -> 学生/教师（各层级独立搜索 + 每页10条分页） */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* 第1栏：所属院校 */}
              <div className="lg:col-span-3 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs shrink-0">
                  <span className="font-extrabold text-slate-700">1. 所属院校</span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {filteredStep3Unis.length} 所
                  </span>
                </div>
                <div className="p-2.5 bg-white border-b border-slate-100 space-y-2 shrink-0">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={uniSearch}
                      onChange={(e) => {
                        setUniSearch(e.target.value);
                        setUniPage(1);
                      }}
                      placeholder="搜索院校名称..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                    {uniSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setUniSearch('');
                          setUniPage(1);
                        }}
                        className="p-0.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveUniFilter('');
                      setActiveTeamFilterId('');
                      setTeamPage(1);
                      setPersonPage(1);
                    }}
                    className={`w-full px-3 py-1.5 rounded-lg text-left text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                      activeUniFilter === ''
                        ? 'bg-sky-50 text-[#0284C7] border border-sky-200'
                        : 'bg-slate-50 text-slate-600 border border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <span>全部院校</span>
                    <span className="font-mono-num text-[11px]">{uniList.length}</span>
                  </button>
                </div>
                <div className="divide-y divide-slate-100 text-xs flex-1 min-h-[280px]">
                  {pagedStep3Unis.length === 0 ? (
                    <div className="py-10 text-center text-slate-400">未找到匹配院校</div>
                  ) : (
                    pagedStep3Unis.map((u) => (
                      <button
                        key={u.university}
                        type="button"
                        onClick={() => {
                          setActiveUniFilter(u.university);
                          setActiveTeamFilterId('');
                          setTeamPage(1);
                          setPersonPage(1);
                        }}
                        className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          activeUniFilter === u.university
                            ? 'bg-sky-50 text-[#0284C7] font-bold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{u.university}</span>
                        <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                          {u.teamCount}
                        </span>
                      </button>
                    ))
                  )}
                </div>
                {renderLevelPagination(safeUniPage, filteredStep3Unis.length, setUniPage)}
              </div>

              {/* 第2栏：所属队伍 */}
              <div className="lg:col-span-4 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs shrink-0">
                  <span className="font-extrabold text-slate-700">2. 所属队伍</span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    {filteredStep3Teams.length} 支
                  </span>
                </div>
                <div className="p-2.5 bg-white border-b border-slate-100 space-y-2 shrink-0">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={teamSearch}
                      onChange={(e) => {
                        setTeamSearch(e.target.value);
                        setTeamPage(1);
                      }}
                      placeholder="搜索队伍名称..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                    {teamSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setTeamSearch('');
                          setTeamPage(1);
                        }}
                        className="p-0.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTeamFilterId('');
                      setPersonPage(1);
                    }}
                    className={`w-full px-3 py-1.5 rounded-lg text-left text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                      activeTeamFilterId === ''
                        ? 'bg-sky-50 text-[#0284C7] border border-sky-200'
                        : 'bg-slate-50 text-slate-600 border border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <span>全部队伍（汇总人员）</span>
                    <span className="font-mono-num text-[11px]">{teamsForActiveUni.length}</span>
                  </button>
                </div>
                <div className="divide-y divide-slate-100 text-xs flex-1 min-h-[280px]">
                  {pagedStep3Teams.length === 0 ? (
                    <div className="py-10 text-center text-slate-400">未找到匹配队伍</div>
                  ) : (
                    pagedStep3Teams.map((t) => (
                      <button
                        key={t.teamId}
                        type="button"
                        onClick={() => {
                          setActiveTeamFilterId(t.teamId);
                          setPersonPage(1);
                        }}
                        className={`w-full px-3.5 py-2 text-left cursor-pointer transition-colors ${
                          activeTeamFilterId === t.teamId
                            ? 'bg-sky-50 text-[#0284C7] font-bold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="truncate">{t.teamName}</div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {t.university}
                        </div>
                      </button>
                    ))
                  )}
                </div>
                {renderLevelPagination(safeTeamPage, filteredStep3Teams.length, setTeamPage)}
              </div>

              {/* 第3栏：参赛学生 / 指导教师 */}
              <div className="lg:col-span-5 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                {(() => {
                  const kw = personSearch.trim().toLowerCase();
                  const sourceTeams = activeTeamObj ? [activeTeamObj] : teamsForActiveUni;
                  const isStudent = selectedTemplate.recipientType === '参赛学生';
                  const items = isStudent
                    ? sourceTeams
                        .flatMap((t) => t.students)
                        .filter((s) => !kw || s.name.toLowerCase().includes(kw))
                    : sourceTeams
                        .flatMap((t) => t.advisors)
                        .filter((a) => !kw || a.name.toLowerCase().includes(kw));
                  const checkedList = isStudent ? checkedStudentKeys : checkedTeacherKeys;
                  const setCheckedList = isStudent
                    ? setCheckedStudentKeys
                    : setCheckedTeacherKeys;
                  const allSelected =
                    items.length > 0 && items.every((item) => checkedList.includes(item.key));
                  const personTotalPages = Math.max(1, Math.ceil(items.length / STEP3_PAGE_SIZE));
                  const safePersonPage = Math.min(personPage, personTotalPages);
                  const pagedItems = items.slice(
                    (safePersonPage - 1) * STEP3_PAGE_SIZE,
                    safePersonPage * STEP3_PAGE_SIZE
                  );

                  return (
                    <>
                      <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs shrink-0">
                        <label className="inline-flex items-center gap-2 font-extrabold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={(e) => {
                              const keys = items.map((i) => i.key);
                              if (e.target.checked) {
                                setCheckedList((prev) => Array.from(new Set([...prev, ...keys])));
                              } else {
                                setCheckedList((prev) => prev.filter((k) => !keys.includes(k)));
                              }
                            }}
                          />
                          <span>
                            3. {isStudent ? '参赛学生' : '指导教师'} ({items.length})
                          </span>
                        </label>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num font-bold text-[#0284C7]">
                            已选 {checkedList.length} 人
                          </span>
                          {checkedList.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setCheckedList([])}
                              className="text-[11px] text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              清空
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="p-2.5 bg-white border-b border-slate-100 shrink-0">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={personSearch}
                            onChange={(e) => {
                              setPersonSearch(e.target.value);
                              setPersonPage(1);
                            }}
                            placeholder={isStudent ? '搜索学生姓名...' : '搜索教师姓名...'}
                            className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                          />
                          {personSearch && (
                            <button
                              type="button"
                              onClick={() => {
                                setPersonSearch('');
                                setPersonPage(1);
                              }}
                              className="p-0.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="divide-y divide-slate-100 text-xs flex-1 min-h-[280px]">
                        {pagedItems.length === 0 ? (
                          <div className="py-10 text-center text-slate-400">
                            当前筛选条件下暂无{isStudent ? '参赛学生' : '指导教师'}数据
                          </div>
                        ) : (
                          pagedItems.map((person) => {
                            const checked = checkedList.includes(person.key);
                            return (
                              <label
                                key={person.key}
                                className={`px-3.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                  checked ? 'bg-sky-50/60' : 'hover:bg-slate-50'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setCheckedList((prev) =>
                                        checked
                                          ? prev.filter((k) => k !== person.key)
                                          : [...prev, person.key]
                                      )
                                    }
                                  />
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-900 truncate">
                                      {person.name}
                                      {'roleLabel' in person && (
                                        <span className="ml-1.5 text-[11px] font-semibold text-[#0284C7]">
                                          ({String((person as WizardSourceStudent).roleLabel)})
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      {person.university} · {person.teamName}
                                    </div>
                                  </div>
                                </div>
                                {person.phone && (
                                  <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                                    {person.phone}
                                  </span>
                                )}
                              </label>
                            );
                          })
                        )}
                      </div>
                      {renderLevelPagination(safePersonPage, items.length, setPersonPage)}
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>上一步</span>
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                直接查看待生成列表 ({draftList.length})
              </button>
              <button
                type="button"
                onClick={handleImportToDraftList}
                className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>导入到待生成列表</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: 待生成列表二次编辑 */}
      {step === 4 && selectedTemplate && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                待生成证书列表二次编辑（共 {draftList.length} 条）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                支持行内修改对象名称、所属院校、队伍名称、奖项名称及发证日期；证书编号由系统自动生成，只读不可编辑；其他提醒项不拦截生成
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddSingleDraft}
                className="px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>单条新增</span>
              </button>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                  <th className="py-2.5 px-3 w-12">#</th>
                  <th className="py-2.5 px-2.5">获奖对象 ({selectedTemplate.recipientType})</th>
                  <th className="py-2.5 px-2.5">所属院校</th>
                  <th className="py-2.5 px-2.5">所属队伍</th>
                  <th className="py-2.5 px-2.5">奖项名称</th>
                  <th className="py-2.5 px-2.5">关联赛事 / 来源</th>
                  <th className="py-2.5 px-2.5 w-32">发证日期</th>
                  <th className="py-2.5 px-2.5 w-48">证书编号（系统生成）</th>
                  <th className="py-2.5 px-3 text-right w-28">调整 / 删除</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {draftList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      待生成列表为空，请点击上方【+ 单条新增】或返回上一步从赛事名单导入
                    </td>
                  </tr>
                ) : (
                  draftList.map((row, idx) => {
                    const { errors: rowErrors, warnings: rowWarnings } = validateDraftRow(row, draftList);
                    const hasErr = rowErrors.length > 0;
                    const hasWarn = rowWarnings.length > 0;
                    const updateField = (patch: Partial<DraftPendingCertificate>) => {
                      setDraftList((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
                      );
                    };

                    return (
                      <tr
                        key={row.draftId}
                        className={
                          hasErr
                            ? 'bg-red-50/70'
                            : hasWarn
                            ? 'bg-amber-50/50'
                            : 'hover:bg-slate-50/60'
                        }
                      >
                        <td className="py-2.5 px-3 font-mono-num text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="text"
                            value={row.recipientName}
                            onChange={(e) => updateField({ recipientName: e.target.value })}
                            placeholder="获奖对象"
                            className={`w-full px-2 py-1.5 rounded border text-xs font-bold ${
                              !row.recipientName.trim()
                                ? 'border-amber-300 bg-white'
                                : 'border-slate-200 bg-white'
                            }`}
                          />
                          {hasErr && (
                            <div className="text-[10px] text-red-600 font-semibold mt-1">
                              拦截：{rowErrors[0]}
                            </div>
                          )}
                          {!hasErr && hasWarn && (
                            <div className="text-[10px] text-amber-700 font-medium mt-1">
                              提醒：{rowWarnings[0]}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="text"
                            value={row.university}
                            onChange={(e) => updateField({ university: e.target.value })}
                            placeholder="所属院校"
                            className={`w-full px-2 py-1.5 rounded border text-xs ${
                              !row.university.trim()
                                ? 'border-amber-300 bg-white'
                                : 'border-slate-200 bg-white'
                            }`}
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="text"
                            value={row.teamName}
                            onChange={(e) => updateField({ teamName: e.target.value })}
                            placeholder="队伍名称（选填）"
                            className="w-full px-2 py-1.5 rounded border border-slate-200 bg-white text-xs"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="text"
                            value={row.awardName}
                            onChange={(e) => updateField({ awardName: e.target.value })}
                            className="w-full px-2 py-1.5 rounded border border-slate-200 bg-white text-xs font-semibold"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="text"
                            value={row.competitionTitle}
                            onChange={(e) => updateField({ competitionTitle: e.target.value })}
                            className="w-full px-2 py-1.5 rounded border border-slate-200 bg-white text-xs"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="date"
                            value={row.issueDate}
                            onChange={(e) => updateField({ issueDate: e.target.value })}
                            className="w-full px-2 py-1.5 rounded border border-slate-200 bg-white text-xs font-mono-num"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="relative flex items-center">
                            <Lock className="w-3 h-3 text-slate-400 absolute left-2 pointer-events-none" />
                            <input
                              type="text"
                              readOnly
                              value={row.certNo}
                              title="系统自动生成，不支持手动编辑"
                              className={`w-full pl-6 pr-2 py-1.5 rounded border text-xs font-mono-num font-bold cursor-not-allowed outline-none ${
                                hasErr
                                  ? 'border-red-400 bg-red-50/40 text-red-700'
                                  : 'border-slate-200 bg-slate-50 text-slate-500'
                              }`}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                setDraftList((prev) => {
                                  const next = [...prev];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  return next;
                                });
                              }}
                              className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                              title="上移"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draftList.length - 1}
                              onClick={() => {
                                setDraftList((prev) => {
                                  const next = [...prev];
                                  [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                  return next;
                                });
                              }}
                              className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                              title="下移"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftList((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              title="删除行"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(linkEventMode === 'linked' ? 3 : 2)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{linkEventMode === 'linked' ? '继续从名单追加导入' : '返回上一步'}</span>
            </button>
            <button
              type="button"
              disabled={draftList.length === 0}
              onClick={() => setStep(5)}
              className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-300 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>提交预检并预览</span>
            </button>
          </div>
        </div>
      )}

      {/* 步骤5: 预检与预生成确认 */}
      {step === 5 && selectedTemplate && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
            {/* 5项预检状态汇总 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">待生成总数 / 可生成</div>
                <div className="text-lg font-mono-num font-extrabold text-slate-900 mt-1">
                  {draftList.length} /{' '}
                  <span className="text-emerald-700">{precheckSummary.passedDrafts.length}</span>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">编号拦截条数</div>
                <div
                  className={`text-lg font-mono-num font-extrabold mt-1 ${
                    precheckSummary.errors.length > 0 ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {precheckSummary.errors.length} 条
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">提醒条数（不拦截）</div>
                <div
                  className={`text-lg font-mono-num font-extrabold mt-1 ${
                    precheckSummary.warnings.length > 0 ? 'text-amber-600' : 'text-slate-500'
                  }`}
                >
                  {precheckSummary.warnings.length} 条
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">选用证书模板</div>
                <div className="text-xs font-extrabold text-[#0369A1] mt-1 line-clamp-2" title={selectedTemplate.templateName}>
                  {selectedTemplate.awardName} · {selectedTemplate.recipientType}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">数据源范围校验</div>
                <div className="text-sm font-extrabold text-emerald-700 mt-1">
                  {linkEventMode === 'linked'
                    ? category === '防护赛'
                      ? '防护赛最终参赛队伍清单'
                      : '作品赛最终决赛名单'
                    : '外部手动录入名单'}
                </div>
              </div>
            </div>

            {/* 拦截异常问题清单（仅编号唯一性与模板有效性） */}
            {precheckSummary.errors.length > 0 && (
              <div className="p-4 rounded-xl bg-red-50/70 border border-red-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-red-800 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                    <span>
                      预检发现 {precheckSummary.errors.length} 条证书编号校验异常（拦截），请返回步骤4删除异常行后重新添加再确认生成
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs">
                  {precheckSummary.errors.map((issue) => (
                    <div
                      key={issue.draftId}
                      className="px-3 py-2 rounded-lg bg-white border border-red-200/80 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="font-bold text-slate-900">
                        第 {issue.rowIndex} 行 · {issue.recipientName}（
                        <span className="font-mono-num">{issue.certNo}</span>）
                      </span>
                      <span className="text-red-700 font-semibold">
                        {issue.reasons.join('；')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 非阻断提醒清单（例如同对象同赛事同奖项重复，允许创建成功） */}
            {precheckSummary.warnings.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-3">
                <div className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    温馨提醒：发现 {precheckSummary.warnings.length} 条待核对记录（不影响创建证书）
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  {precheckSummary.warnings.map((warn) => (
                    <div
                      key={warn.draftId}
                      className="px-3 py-2 rounded-lg bg-white border border-amber-200/90 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="font-bold text-slate-900">
                        第 {warn.rowIndex} 行 · {warn.recipientName}（
                        <span className="font-mono-num">{warn.certNo}</span>）
                      </span>
                      <span className="text-amber-800 font-medium">
                        {warn.reasons.join('；')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 通过项核对列表 */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-900">
                可生成证书清单一览（共 {precheckSummary.passedDrafts.length} 条）
              </div>
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                      <th className="py-2.5 px-3">证书编号</th>
                      <th className="py-2.5 px-3">获奖对象</th>
                      <th className="py-2.5 px-3">所属院校 / 队伍</th>
                      <th className="py-2.5 px-3">奖项名称</th>
                      <th className="py-2.5 px-3">发证日期</th>
                      <th className="py-2.5 px-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {precheckSummary.passedDrafts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          暂无可生成的记录
                        </td>
                      </tr>
                    ) : (
                      precheckSummary.passedDrafts.map((row) => {
                        const rowWarns = precheckSummary.warningsByDraftId[row.draftId];
                        return (
                          <tr
                            key={row.draftId}
                            className={rowWarns?.length ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2.5 px-3 font-mono-num font-bold text-slate-900">
                              {row.certNo}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-[#0369A1]">
                              <span className="inline-flex items-center gap-1.5">
                                <span>{row.recipientName || '-'}</span>
                                {rowWarns?.length > 0 && (
                                  <span
                                    title={rowWarns.join('；')}
                                    className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold cursor-help"
                                  >
                                    提醒
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {row.university || '-'}
                              {row.teamName ? ` / ${row.teamName}` : ''}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800">
                              {row.awardName || '-'}
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-slate-600">
                              {row.issueDate || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewDraftCertData({
                                    certNo: row.certNo,
                                    competitionTitle: row.competitionTitle,
                                    competitionCategory: category,
                                    awardName: row.awardName,
                                    recipientType: selectedTemplate.recipientType,
                                    recipientName: row.recipientName,
                                    university: row.university,
                                    teamName: row.teamName,
                                    captainName: row.captainName,
                                    membersSummary: row.membersSummary,
                                    issueDate: row.issueDate,
                                    isDraftPreview: true,
                                  })
                                }
                                className="px-2 py-1 rounded-md text-[#0284C7] hover:bg-sky-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>预览</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回步骤4修正</span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer"
                >
                  取消（不落库）
                </button>
              </div>

              <button
                type="button"
                disabled={
                  precheckSummary.errors.length > 0 ||
                  precheckSummary.passedDrafts.length === 0 ||
                  !precheckSummary.templateValid
                }
                onClick={handleFinalConfirmGenerate}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  确认生成 {precheckSummary.passedDrafts.length} 张正式证书（进入待发放）
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <UniversalCertificatePreviewModal
        data={previewDraftCertData}
        onClose={() => setPreviewDraftCertData(null)}
      />
    </div>
  );
};
