import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Award,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Upload,
  FileText,
  Eye,
  X,
  Search,
  ChevronDown,
  Tag,
  Plus,
  Trash2,
  Lock,
  SlidersHorizontal,
  Building2,
  Briefcase,
  Sparkles,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  EXPERT_KEYWORD_TAXONOMY,
  EMPTY_KEYWORD_ROWS,
  formatExpertAffiliation,
  type UserExpertCertState,
  type ExpertProfilePayload,
  type ExpertKeywordRow,
} from '../data/expertAndReviewData';
import type { VerificationAttachmentItem } from './InstitutionAndContentManagement';
import { STANDARD_UNIVERSITIES, maskPhone, type UserProfileData } from './AuthAndUserCenter';

interface FrontendExpertCertificationTabProps {
  user: UserProfileData;
  expertState: UserExpertCertState;
  enabledSchools?: string[];
  onUpdateUser: (updated: UserProfileData) => void;
  onUpdateExpertState: (next: UserExpertCertState) => void;
  onSubmitExpertApplication: (payload: ExpertProfilePayload, isChangeModification: boolean) => void;
  onSaveExpertKeywords: (rows: ExpertKeywordRow[], customKeywords: string[]) => void;
  onJumpToTab: (tab: 'profile' | 'certification') => void;
}

export const FrontendExpertCertificationTab: React.FC<FrontendExpertCertificationTabProps> = ({
  user,
  expertState,
  enabledSchools,
  onUpdateUser,
  onUpdateExpertState,
  onSubmitExpertApplication,
  onSaveExpertKeywords,
  onJumpToTab,
}) => {
  // 前置校验：实名认证 + 手机号绑定 + 邮箱绑定（与学生/教师认证一致）
  const isRealNameDone = user.realNameStatus === 'verified';
  const isPhoneBound = Boolean(user.phone && user.phone.trim() && user.phone !== '未绑定手机');
  const isEmailBound = Boolean(user.email && user.email.trim());
  const isPrereqMet = isRealNameDone && isPhoneBound && isEmailBound;

  // 院校搜索列表
  const schoolList = useMemo(() => {
    const base = enabledSchools && enabledSchools.length > 0 ? enabledSchools : STANDARD_UNIVERSITIES;
    return Array.from(new Set(base));
  }, [enabledSchools]);

  // 表单弹窗控制
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [isChangeModifyMode, setIsChangeModifyMode] = useState(false);

  // 表单字段状态
  const [schoolOption, setSchoolOption] = useState('');
  const [schoolSearchKw, setSchoolSearchKw] = useState('');
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false);
  const [organization, setOrganization] = useState('');
  const [position, setPosition] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [attachments, setAttachments] = useState<VerificationAttachmentItem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const schoolDropdownRef = useRef<HTMLDivElement | null>(null);

  // 附件预览弹窗
  const [previewAttachment, setPreviewAttachment] = useState<VerificationAttachmentItem | null>(null);

  // 赛事关键词配置本地编辑状态
  const [keywordRows, setKeywordRows] = useState<ExpertKeywordRow[]>(() => {
    const padded = [...(expertState.keywordRows || [])];
    while (padded.length < 5) padded.push({ primary: '', secondary: '' });
    return padded.slice(0, 5);
  });
  const [customKeywords, setCustomKeywords] = useState<string[]>(expertState.customKeywords || []);
  const [customTagInput, setCustomTagInput] = useState('');
  const [customTagError, setCustomTagError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    const padded = [...(expertState.keywordRows || [])];
    while (padded.length < 5) padded.push({ primary: '', secondary: '' });
    setKeywordRows(padded.slice(0, 5));
    setCustomKeywords(expertState.customKeywords || []);
  }, [expertState.keywordRows, expertState.customKeywords]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (schoolDropdownRef.current && !schoolDropdownRef.current.contains(e.target as Node)) {
        setSchoolDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredSchools = useMemo(() => {
    const kw = schoolSearchKw.trim().toLowerCase();
    if (!kw) return schoolList;
    return schoolList.filter((s) => s.toLowerCase().includes(kw));
  }, [schoolList, schoolSearchKw]);

  // 打开专家认证表单（去认证 / 重新认证 / 修改认证信息）
  const handleOpenFormModal = (mode: 'new' | 'retry' | 'modify') => {
    setIsChangeModifyMode(mode === 'modify');
    if (mode === 'new') {
      setSchoolOption(user.university || '');
      setSchoolSearchKw(user.university || '');
      setOrganization('');
      setPosition('');
      setSpecialty('');
      setBio('');
      setAttachments([]);
    } else {
      // 回显上次填写/当前已认证数据
      setSchoolOption(expertState.schoolOption || '');
      setSchoolSearchKw(
        expertState.schoolOption === '其他' ? '其他（企业/科研院所）' : expertState.schoolOption || ''
      );
      setOrganization(expertState.organization || '');
      setPosition(expertState.position || '');
      setSpecialty(expertState.specialty || '');
      setBio(expertState.bio || '');
      setAttachments(expertState.attachments ? [...expertState.attachments] : []);
    }
    setFormError(null);
    setSchoolDropdownOpen(false);
    setFormModalOpen(true);
  };

  const handleUploadFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remain = 10 - attachments.length;
    if (remain <= 0) {
      setFormError('证明材料最多支持上传 10 个文件，请先移除部分文件后再上传。');
      e.target.value = '';
      return;
    }
    const toProcess = Array.from(files).slice(0, remain);
    const added: VerificationAttachmentItem[] = toProcess.map((file, idx) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const isPdf = ext === 'pdf';
      const sizeStr =
        file.size >= 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`;
      return {
        id: `exp-up-${Date.now()}-${idx}`,
        name: file.name,
        url: URL.createObjectURL(file),
        size: sizeStr,
        fileType: isPdf ? 'pdf' : 'image',
      };
    });
    setAttachments((prev) => [...prev, ...added]);
    setFormError(null);
    e.target.value = '';
  };

  const handleAddSampleAttachment = () => {
    if (attachments.length >= 10) {
      setFormError('证明材料已达上限（最多 10 个文件）。');
      return;
    }
    const sampleNames = [
      '职称聘任证书扫描件.pdf',
      '高校专家在职证明（盖章）.jpg',
      '省级以上竞赛评委聘书.pdf',
      '行业高级安全架构师认证.jpg',
    ];
    const name = sampleNames[attachments.length % sampleNames.length];
    setAttachments((prev) => [
      ...prev,
      {
        id: `exp-sample-${Date.now()}`,
        name: `${attachments.length + 1}_${name}`,
        url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1000&q=80',
        size: '1.25 MB',
        fileType: name.endsWith('.pdf') ? 'pdf' : 'image',
      },
    ]);
    setFormError(null);
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolOption.trim()) {
      setFormError('请选择所属院校（企业或科研院所专家请选择“其他”）。');
      return;
    }
    if (schoolOption === '其他' && !organization.trim()) {
      setFormError('所属院校选择“其他”时，必须填写所在单位名称。');
      return;
    }
    if (!position.trim()) {
      setFormError('请填写您的职位或职称信息。');
      return;
    }
    if (!specialty.trim()) {
      setFormError('请填写您的专业领域（限 20 字以内）。');
      return;
    }
    if (specialty.trim().length > 20) {
      setFormError('专业领域字数不能超过 20 字。');
      return;
    }
    if (!bio.trim()) {
      setFormError('请填写专家简介（限 500 字以内）。');
      return;
    }
    if (bio.trim().length > 500) {
      setFormError('专家简介字数不能超过 500 字。');
      return;
    }
    if (attachments.length === 0) {
      setFormError('请至少上传 1 份专家资质证明材料（如职称证书、聘书或单位在职证明）。');
      return;
    }

    const payload: ExpertProfilePayload = {
      schoolOption: schoolOption.trim(),
      organization: organization.trim() || (schoolOption === '其他' ? '' : schoolOption.trim()),
      position: position.trim(),
      specialty: specialty.trim(),
      bio: bio.trim(),
      attachments: [...attachments],
    };

    onSubmitExpertApplication(payload, isChangeModifyMode);
    setFormModalOpen(false);
    showToast(
      isChangeModifyMode
        ? '专家资料变更申请已提交，审核期间不影响您处理现有评审任务。'
        : '专家认证申请已提交，已推送至大赛后台【认证管理 -> 专家认证】待审！'
    );
  };

  // 赛事关键词编辑控制
  const hasActiveTasks = (expertState.activeTasks || []).length > 0;
  const isChangePending = expertState.status === 'change_pending';
  const showKeywordSection =
    isPrereqMet && (expertState.status === 'verified' || expertState.status === 'change_pending');
  const isKeywordDisabled = isChangePending || hasActiveTasks;

  const handlePrimaryChange = (rowIdx: number, primary: string) => {
    setKeywordRows((prev) =>
      prev.map((row, idx) => (idx === rowIdx ? { primary, secondary: '' } : row))
    );
  };

  const handleSecondaryChange = (rowIdx: number, secondary: string) => {
    setKeywordRows((prev) =>
      prev.map((row, idx) => (idx === rowIdx ? { ...row, secondary } : row))
    );
  };

  const handleAddCustomTag = () => {
    setCustomTagError(null);
    const val = customTagInput.trim();
    if (!val) return;
    if (customKeywords.length >= 5) {
      setCustomTagError('自定义标签最多添加 5 个');
      return;
    }
    if (val.length > 20) {
      setCustomTagError('单个自定义标签限 20 字以内');
      return;
    }
    if (customKeywords.includes(val)) {
      setCustomTagError('该自定义关键词已存在，请勿重复添加');
      return;
    }
    setCustomKeywords((prev) => [...prev, val]);
    setCustomTagInput('');
  };

  const handleRemoveCustomTag = (tag: string) => {
    setCustomKeywords((prev) => prev.filter((t) => t !== tag));
  };

  const handleSaveKeywords = () => {
    if (isKeywordDisabled) return;
    const incompleteRow = keywordRows.findIndex((r) => r.primary && !r.secondary);
    if (incompleteRow !== -1) {
      showToast(`第 ${incompleteRow + 1} 行已选择一级关键词，请补充选择对应的二级关键词或清空该行。`);
      return;
    }
    onSaveExpertKeywords(keywordRows, customKeywords);
    showToast('赛事关键词配置已保存并直接生效！');
  };

  return (
    <div className="space-y-6">
      {/* 顶部全局状态演示切换台（与用户认证模块风格统一，便于快速体验 5 种状态与锁定逻辑） */}
      <div className="bg-slate-900 text-white rounded-xl p-4 text-xs space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="font-bold text-sky-300 flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4" />
            <span>【专家认证】全状态分支演示切换台（可一键切换 5 大状态及评审任务锁定态）</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateUser({
                ...user,
                realNameStatus: 'unverified',
                isVerified: false,
              })
            }
            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            前置未满足(未实名)
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateUser({
                ...user,
                name: user.name || '林远航',
                phone: user.phone || '13810248866',
                email: user.email || 'linyuanhang@buaa.edu.cn',
                realNameStatus: 'verified',
              });
              onUpdateExpertState({
                ...expertState,
                status: 'unverified',
                activeTasks: [],
                rejectReason: undefined,
                pendingChangeData: undefined,
              });
            }}
            className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white cursor-pointer"
          >
            状态 A：未认证
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateUser({
                ...user,
                name: user.name || '林远航',
                phone: user.phone || '13810248866',
                email: user.email || 'linyuanhang@buaa.edu.cn',
                realNameStatus: 'verified',
              });
              onUpdateExpertState({
                ...expertState,
                status: 'pending',
                submittedAt: '2026-10-28 10:30:00',
                activeTasks: [],
                rejectReason: undefined,
              });
            }}
            className="px-2.5 py-1 rounded bg-amber-500/25 hover:bg-amber-500/40 border border-amber-300/30 text-amber-100 cursor-pointer"
          >
            状态 B：审核中
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateUser({
                ...user,
                name: user.name || '林远航',
                phone: user.phone || '13810248866',
                email: user.email || 'linyuanhang@buaa.edu.cn',
                realNameStatus: 'verified',
              });
              onUpdateExpertState({
                ...expertState,
                status: 'rejected',
                rejectReason: '证明材料不清晰，且缺少单位加盖公章的职称证明文件，请重新上传。',
                activeTasks: [],
              });
            }}
            className="px-2.5 py-1 rounded bg-red-500/25 hover:bg-red-500/40 border border-red-300/30 text-red-100 cursor-pointer"
          >
            状态 C：已驳回
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateUser({
                ...user,
                name: user.name || '林远航',
                phone: user.phone || '13810248866',
                email: user.email || 'linyuanhang@buaa.edu.cn',
                realNameStatus: 'verified',
              });
              onUpdateExpertState({
                ...expertState,
                status: 'verified',
                verifiedAt: '2026-10-20 14:20:00',
                rejectReason: undefined,
                pendingChangeData: undefined,
                activeTasks: [],
              });
            }}
            className="px-2.5 py-1 rounded bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-300/30 text-emerald-100 cursor-pointer"
          >
            状态 D：已认证(可编辑关键词)
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateUser({
                ...user,
                name: user.name || '林远航',
                phone: user.phone || '13810248866',
                email: user.email || 'linyuanhang@buaa.edu.cn',
                realNameStatus: 'verified',
              });
              onUpdateExpertState({
                ...expertState,
                status: 'verified',
                verifiedAt: '2026-10-20 14:20:00',
                rejectReason: undefined,
                pendingChangeData: undefined,
                activeTasks: [
                  {
                    id: 'task-demo-lock',
                    competitionId: 'comp-2026-llm-redteam',
                    competitionName: '2026生成式大模型与多智能体安全创新作品赛',
                    reviewRound: '初赛评审',
                    remainingCount: 3,
                    deadline: '2026-12-25 23:59:59',
                  },
                ],
              });
            }}
            className="px-2.5 py-1 rounded bg-sky-500/30 hover:bg-sky-500/50 border border-sky-300/30 text-white cursor-pointer"
          >
            状态 D：已认证(有评审任务锁定关键词)
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateUser({
                ...user,
                name: user.name || '林远航',
                phone: user.phone || '13810248866',
                email: user.email || 'linyuanhang@buaa.edu.cn',
                realNameStatus: 'verified',
              });
              onUpdateExpertState({
                ...expertState,
                status: 'change_pending',
                verifiedAt: '2026-10-20 14:20:00',
                submittedAt: '2026-10-28 11:20:00',
                pendingChangeData: {
                  schoolOption: '清华大学',
                  organization: '清华大学网络科学与网络空间研究院',
                  position: '教授 / 博导',
                  specialty: '大模型红蓝对抗与内生安全',
                  bio: expertState.bio,
                  attachments: expertState.attachments,
                },
              });
            }}
            className="px-2.5 py-1 rounded bg-orange-500/25 hover:bg-orange-500/40 border border-orange-300/30 text-orange-100 cursor-pointer"
          >
            状态 E：变更审核中
          </button>
        </div>
      </div>

      {/* 操作反馈横幅 */}
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* =====================================================================
          第一段：【专家认证状态区】
         ===================================================================== */}
      <div
        className={`rounded-xl border transition-all p-6 relative ${
          !isPrereqMet
            ? 'bg-slate-100 border-slate-200 opacity-90'
            : 'bg-white border-slate-200 shadow-2xs'
        }`}
      >
        {/* 头部标题与右侧操作按钮 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                !isPrereqMet ? 'bg-slate-200 text-slate-500' : 'bg-sky-100 text-[#0284C7]'
              }`}
            >
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">专家认证</h3>
            </div>
          </div>

          {/* 右侧操作按钮（严格按 5 种状态规则展示） */}
          {isPrereqMet && expertState.status === 'unverified' && (
            <button
              type="button"
              onClick={() => handleOpenFormModal('new')}
              className="px-5 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer transition-colors"
            >
              去认证
            </button>
          )}

          {isPrereqMet && expertState.status === 'rejected' && (
            <button
              type="button"
              onClick={() => handleOpenFormModal('retry')}
              className="px-5 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer transition-colors"
            >
              重新认证
            </button>
          )}

          {isPrereqMet && expertState.status === 'verified' && (
            <button
              type="button"
              onClick={() => handleOpenFormModal('modify')}
              className="px-4 py-1.5 bg-slate-100 hover:bg-sky-50 hover:text-[#0284C7] border border-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer transition-colors"
            >
              修改认证信息
            </button>
          )}
          {/* 状态 B（审核中）与状态 E（变更审核中）：右侧无按钮 */}
        </div>

        {/* 前置校验提示条（沿用学生/教师认证的 3 项基础认证校验） */}
        {!isPrereqMet && (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5 text-xs">
            <div className="font-bold text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                申请学生认证、教师认证或专家认证前，请先完成以下 3 项基础信息认证与绑定：实名认证、手机号绑定、邮箱绑定
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onJumpToTab('certification')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold border cursor-pointer ${
                  isRealNameDone
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-100'
                }`}
              >
                {isRealNameDone ? '✓ 1. 实名认证已完成' : '○ 1. 实名认证（未完成，点击前往）'}
              </button>
              <button
                type="button"
                onClick={() => onJumpToTab('profile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold border cursor-pointer ${
                  isPhoneBound
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-100'
                }`}
              >
                {isPhoneBound
                  ? `✓ 2. 手机号已绑定（${maskPhone(user.phone)}）`
                  : '○ 2. 手机号（未绑定，点击前往）'}
              </button>
              <button
                type="button"
                onClick={() => onJumpToTab('profile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold border cursor-pointer ${
                  isEmailBound
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-100'
                }`}
              >
                {isEmailBound
                  ? `✓ 3. 邮箱已绑定（${user.email}）`
                  : '○ 3. 邮箱（未绑定，点击前往）'}
              </button>
            </div>
          </div>
        )}

        {/* 状态内容展示区 */}
        <div
          className={`pt-5 space-y-4 text-sm ${
            !isPrereqMet ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          {/* 状态 A：未认证 */}
          {expertState.status === 'unverified' && (
            <>
              <div className="flex items-center gap-3">
                <span className="text-slate-500 w-28 shrink-0">认证状态：</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 font-bold text-xs">
                  未认证
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed space-y-1.5">
                <p className="font-bold text-slate-800">成为“长城杯”大赛官方评审专家</p>
                <p>
                  通过专家资质认证后，您将正式纳入全国网数智安全大赛评审专家库，可配置个人擅长领域的两级赛事关键词，参与校内评审、全国初赛与总决赛作品评审工作。
                </p>
              </div>
            </>
          )}

          {/* 状态 B：审核中 */}
          {expertState.status === 'pending' && (
            <>
              <div className="flex items-center gap-3">
                <span className="text-slate-500 w-28 shrink-0">认证状态：</span>
                <span className="font-bold text-amber-600 flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  <span>审核中</span>
                </span>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-200 space-y-3 text-xs">
                <p className="text-amber-900 font-bold text-sm">
                  您的专家认证申请已提交，预计 1-3 个工作日内完成审核。
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-amber-200/60 text-slate-700">
                  <div>
                    <span className="text-slate-500">所在学校/单位：</span>
                    <span className="font-bold text-slate-900">
                      {formatExpertAffiliation(expertState.schoolOption, expertState.organization)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">职位/职称：</span>
                    <span className="font-bold text-slate-900">{expertState.position || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">专业领域：</span>
                    <span className="font-bold text-slate-900">{expertState.specialty || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">提交时间：</span>
                    <span className="font-mono font-bold text-slate-900">
                      {expertState.submittedAt || '2026-10-28 10:30:00'}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 状态 C：已驳回 */}
          {expertState.status === 'rejected' && (
            <>
              <div className="flex items-center gap-3">
                <span className="text-slate-500 w-28 shrink-0">认证状态：</span>
                <span className="font-bold text-red-600 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4" />
                  <span>验证失败（驳回）</span>
                </span>
              </div>
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs space-y-1.5">
                <div className="font-bold text-red-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>驳回原因</span>
                </div>
                <p className="text-red-700 leading-relaxed pl-5">
                  {expertState.rejectReason || '证明材料不清晰，请重新上传。'}
                </p>
                <p className="text-slate-500 pl-5 pt-1">
                  请点击右上角【重新认证】按钮，系统将自动回显您上次填写的专家资料供修改后重新提交。
                </p>
              </div>
            </>
          )}

          {/* 状态 D：已认证（正常态） & 状态 E：变更审核中 */}
          {(expertState.status === 'verified' || expertState.status === 'change_pending') && (
            <>
              <div className="flex items-center gap-3">
                <span className="text-slate-500 w-28 shrink-0">认证状态：</span>
                {expertState.status === 'verified' ? (
                  <span className="font-bold text-emerald-600 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>验证成功</span>
                  </span>
                ) : (
                  <span className="font-bold text-amber-600 flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>变更审核中</span>
                  </span>
                )}
              </div>

              {/* 状态 E 专属提示条 */}
              {expertState.status === 'change_pending' && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-amber-900 text-sm">
                      您修改的专家资料正在复核中，审核期间不影响您处理现有的评审任务。
                    </p>
                    {expertState.pendingChangeData && (
                      <p className="text-amber-800">
                        本次申请变更：所在学校/单位 →{' '}
                        <span className="font-bold">
                          {formatExpertAffiliation(
                            expertState.pendingChangeData.schoolOption,
                            expertState.pendingChangeData.organization
                          )}
                        </span>
                        ，职位/职称 →{' '}
                        <span className="font-bold">{expertState.pendingChangeData.position}</span>
                        ，专业领域 →{' '}
                        <span className="font-bold">{expertState.pendingChangeData.specialty}</span>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* 下方回显明细：所在学校/单位、职位/职称、专业领域、专家简介、证明材料（可点击预览） */}
              <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#0284C7]" />
                    <span>
                      {expertState.status === 'change_pending'
                        ? '当前生效的专家认证档案'
                        : '已认证专家档案明细'}
                    </span>
                  </span>
                  {expertState.verifiedAt && (
                    <span className="text-slate-500 font-mono">
                      认证生效时间：{expertState.verifiedAt}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="text-slate-500 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>所在学校/单位</span>
                    </div>
                    <div className="font-bold text-slate-900 text-sm">
                      {formatExpertAffiliation(expertState.schoolOption, expertState.organization)}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-slate-500 flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      <span>职位/职称</span>
                    </div>
                    <div className="font-bold text-slate-900 text-sm">
                      {expertState.position || '—'}
                    </div>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <div className="text-slate-500 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                      <span>专业领域</span>
                    </div>
                    <div className="font-bold text-[#0284C7] text-sm">
                      {expertState.specialty || '—'}
                    </div>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <div className="text-slate-500">专家简介</div>
                    <div className="text-slate-700 leading-relaxed bg-white p-3.5 rounded-lg border border-slate-200/80 whitespace-pre-line">
                      {expertState.bio || '—'}
                    </div>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <div className="text-slate-500">
                      证明材料（共 {expertState.attachments?.length || 0} 份，点击可预览）
                    </div>
                    {expertState.attachments && expertState.attachments.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {expertState.attachments.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() => setPreviewAttachment(att)}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#0284C7] hover:bg-sky-50/40 transition-colors text-left cursor-pointer group"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="w-4 h-4 text-[#0284C7] shrink-0" />
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-800 truncate group-hover:text-[#0284C7]">
                                  {att.name}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {att.fileType === 'pdf' ? 'PDF 文档' : '图片材料'} · {att.size}
                                </div>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0284C7] shrink-0">
                              <Eye className="w-3.5 h-3.5" />
                              预览
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-slate-400">暂无上传证明材料</div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* =====================================================================
          第二段：【赛事关键词配置区】（仅在状态 D、状态 E 时展示）
         ===================================================================== */}
      {showKeywordSection && (
        <div
          className={`rounded-xl border p-6 transition-all ${
            isKeywordDisabled
              ? 'bg-slate-50 border-slate-200'
              : 'bg-white border-slate-200 shadow-2xs'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isKeywordDisabled
                    ? 'bg-slate-200 text-slate-500'
                    : 'bg-sky-100 text-[#0284C7]'
                }`}
              >
                <Tag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">赛事关键词配置</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  用于作品评审智能匹配与方向推荐（最多配置 5 组两级专业关键词 + 5 个自定义标签）
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isKeywordDisabled}
              onClick={handleSaveKeywords}
              className={`px-5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                isKeywordDisabled
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-xs cursor-pointer'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>保存</span>
            </button>
          </div>

          {/* 置灰只读锁提示（优先展示评审任务锁定提示；其次变更审核中锁定提示） */}
          {hasActiveTasks && (
            <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs space-y-1.5">
              <div className="font-bold text-amber-900 flex items-center gap-2 text-sm">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>您当前存在进行中的评审任务，暂不可修改关键词。</span>
              </div>
              <div className="pl-6 text-amber-800 space-y-1">
                {expertState.activeTasks.map((t) => (
                  <div key={t.id}>
                    • 【{t.competitionName}】{t.reviewRound}（剩余待评 {t.remainingCount} 份，截止{' '}
                    {t.deadline}）
                  </div>
                ))}
              </div>
            </div>
          )}

          {!hasActiveTasks && isChangePending && (
            <div className="mt-4 p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                您的专家资料当前处于「变更审核中」，审核期间赛事关键词配置区域置灰只读，待复核通过后自动解锁编辑。
              </span>
            </div>
          )}

          {/* 5 行两级级联关键词选择 + 自定义标签 */}
          <div
            className={`pt-5 space-y-4 ${
              isKeywordDisabled ? 'opacity-60 pointer-events-none select-none' : ''
            }`}
          >
            <div className="space-y-3">
              {keywordRows.map((row, idx) => {
                const matchedCat = EXPERT_KEYWORD_TAXONOMY.find((c) => c.primary === row.primary);
                const secondaries = matchedCat ? matchedCat.secondaries : [];
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3 rounded-xl bg-slate-50/80 border border-slate-200/80"
                  >
                    <div className="md:col-span-2 text-xs font-bold text-slate-700 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-sky-100 text-[#0284C7] flex items-center justify-center font-mono text-[11px]">
                        {idx + 1}
                      </span>
                      <span>关键词组 {idx + 1}</span>
                    </div>

                    <div className="md:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        一级关键词
                      </label>
                      <select
                        value={row.primary}
                        disabled={isKeywordDisabled}
                        onChange={(e) => handlePrimaryChange(idx, e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                      >
                        <option value="">请选择一级关键词</option>
                        {EXPERT_KEYWORD_TAXONOMY.map((cat) => (
                          <option key={cat.primary} value={cat.primary}>
                            {cat.primary}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        二级关键词
                      </label>
                      <select
                        value={row.secondary}
                        disabled={isKeywordDisabled || !row.primary}
                        onChange={(e) => handleSecondaryChange(idx, e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 cursor-pointer"
                      >
                        <option value="">
                          {row.primary ? '请选择二级关键词' : '请先选择一级关键词'}
                        </option>
                        {secondaries.map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 最后一行：自定义标签（最多 5 个） */}
            <div className="p-4 rounded-xl bg-sky-50/40 border border-sky-200/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>自定义关键词标签</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    （可自行补充细分研究方向，最多 5 个）
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-[#0284C7]">
                  {customKeywords.length} / 5
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={customTagInput}
                  disabled={isKeywordDisabled || customKeywords.length >= 5}
                  onChange={(e) => {
                    setCustomTagInput(e.target.value);
                    setCustomTagError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomTag();
                    }
                  }}
                  maxLength={20}
                  placeholder={
                    customKeywords.length >= 5
                      ? '已达 5 个自定义标签上限'
                      : '输入自定义关键词（如：多智能体安全、零信任网关），回车或点击添加'
                  }
                  className="flex-1 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 focus:border-[#0284C7] focus:outline-none disabled:bg-slate-100"
                />
                <button
                  type="button"
                  disabled={isKeywordDisabled || customKeywords.length >= 5 || !customTagInput.trim()}
                  onClick={handleAddCustomTag}
                  className="px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加标签</span>
                </button>
              </div>

              {customTagError && (
                <p className="text-xs text-red-600 font-semibold">{customTagError}</p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {customKeywords.length > 0 ? (
                  customKeywords.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-sky-200 text-[#0369A1] text-xs font-bold shadow-2xs"
                    >
                      <span># {tag}</span>
                      {!isKeywordDisabled && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomTag(tag)}
                          className="text-slate-400 hover:text-red-500 cursor-pointer"
                          title="移除该标签"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">暂未添加自定义关键词标签</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          弹窗一：专家认证申请 / 重新认证 / 修改认证信息 表单弹窗
         ===================================================================== */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl my-6 overflow-hidden">
            {/* 头部 */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-100 text-[#0284C7] flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    {isChangeModifyMode ? '修改专家认证信息' : '申请专家认证'}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {isChangeModifyMode
                      ? '修改后将进入「变更审核中」，审核期间不影响您处理现有评审任务'
                      : '请如实填写您的院校/单位、专业领域并上传资质证明材料'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 表单主体 */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* 实名身份只读回显条 */}
              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                <div>
                  <span className="text-slate-500">认证申请人：</span>
                  <span className="font-bold text-slate-900">{user.name || user.username}</span>
                </div>
                <div>
                  <span className="text-slate-500">绑定手机：</span>
                  <span className="font-mono font-bold text-slate-900">{maskPhone(user.phone)}</span>
                </div>
                <div>
                  <span className="text-slate-500">绑定邮箱：</span>
                  <span className="font-mono font-bold text-slate-900">{user.email}</span>
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* 1. 所属院校（下拉搜索；企业/科研院所专家可选“其他”） */}
              <div className="space-y-1.5" ref={schoolDropdownRef}>
                <label className="block text-xs font-bold text-slate-700">
                  所属院校 <span className="text-red-500">*</span>
                  <span className="font-normal text-slate-400 ml-2">
                    （企业/科研院所专家请选择“其他”，并强制填写下方所在单位）
                  </span>
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={schoolSearchKw}
                    onFocus={() => setSchoolDropdownOpen(true)}
                    onChange={(e) => {
                      setSchoolSearchKw(e.target.value);
                      setSchoolDropdownOpen(true);
                      if (!e.target.value.trim()) setSchoolOption('');
                    }}
                    placeholder="搜索并选择所属院校，或选择“其他（企业/科研院所）”"
                    className="w-full pl-9 pr-9 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                  />
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />

                  {schoolDropdownOpen && (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setSchoolOption('其他');
                          setSchoolSearchKw('其他（企业/科研院所）');
                          setSchoolDropdownOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-bold flex items-center justify-between hover:bg-amber-50 cursor-pointer ${
                          schoolOption === '其他' ? 'bg-amber-50 text-amber-800' : 'text-amber-700'
                        }`}
                      >
                        <span>其他（企业 / 科研院所 / 测评机构专家）</span>
                        <span className="text-[11px] font-normal">需必填下方单位</span>
                      </button>
                      {filteredSchools.length > 0 ? (
                        filteredSchools.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setSchoolOption(s);
                              setSchoolSearchKw(s);
                              setSchoolDropdownOpen(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs hover:bg-sky-50 cursor-pointer ${
                              schoolOption === s
                                ? 'bg-sky-50 text-[#0284C7] font-bold'
                                : 'text-slate-700'
                            }`}
                          >
                            {s}
                          </button>
                        ))
                      ) : (
                        <div className="px-3.5 py-3 text-xs text-slate-400 text-center">
                          未匹配到高校名称，若为非高校专家请选择上方“其他”
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 2. 所在单位 */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  所在单位 {schoolOption === '其他' && <span className="text-red-500">*</span>}
                  <span className="font-normal text-slate-400 ml-2">
                    {schoolOption === '其他'
                      ? '（必填：请填写企业或科研院所全称）'
                      : '（选填：可填写所属学院/实验室名称）'}
                  </span>
                </label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder={
                    schoolOption === '其他'
                      ? '请输入企业/科研院所完整名称'
                      : '例如：网络空间安全学院 · 系统安全实验室'
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                />
              </div>

              {/* 3. 职位 & 4. 专业领域（限20字） */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    职位 / 职称 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="例如：教授 / 博导 / 首席安全架构师"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700">
                      专业领域 <span className="text-red-500">*</span>
                    </label>
                    <span
                      className={`text-[11px] font-mono ${
                        specialty.length >= 20 ? 'text-amber-600 font-bold' : 'text-slate-400'
                      }`}
                    >
                      {specialty.length} / 20
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={20}
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="限 20 字以内（如：大模型安全与漏洞挖掘）"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                  />
                </div>
              </div>

              {/* 5. 专家简介（限500字） */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    专家简介 <span className="text-red-500">*</span>
                  </label>
                  <span
                    className={`text-[11px] font-mono ${
                      bio.length >= 480 ? 'text-amber-600 font-bold' : 'text-slate-400'
                    }`}
                  >
                    {bio.length} / 500
                  </span>
                </div>
                <textarea
                  rows={4}
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="请简述您的学术背景、代表性安全研究成果、项目主持及历届竞赛评审经历（限 500 字以内）"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none resize-none"
                />
              </div>

              {/* 6. 证明材料（最多 10 个） */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    证明材料 <span className="text-red-500">*</span>
                    <span className="font-normal text-slate-400 ml-2">
                      （职称证书、专家聘书或在职证明，支持 PDF/JPG/PNG，最多 10 个）
                    </span>
                  </label>
                  <span className="text-xs font-mono font-bold text-[#0284C7]">
                    {attachments.length} / 10
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleUploadFiles}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={attachments.length >= 10}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-lg border border-dashed border-[#0284C7] bg-sky-50/50 hover:bg-sky-50 text-[#0284C7] text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>选择本地文件上传</span>
                  </button>
                  <button
                    type="button"
                    disabled={attachments.length >= 10}
                    onClick={handleAddSampleAttachment}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    + 快速添加演示证明文件
                  </button>
                </div>

                {attachments.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {attachments.map((att, idx) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[11px] font-mono text-slate-400">{idx + 1}.</span>
                          <FileText className="w-4 h-4 text-[#0284C7] shrink-0" />
                          <span className="font-semibold text-slate-800 truncate">{att.name}</span>
                          <span className="text-[11px] text-slate-400 shrink-0">({att.size})</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewAttachment(att)}
                            className="text-[#0284C7] hover:underline font-semibold cursor-pointer"
                          >
                            预览
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(att.id)}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            title="删除附件"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 底部操作按钮 */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="px-5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  {isChangeModifyMode ? '保存修改' : '提交申请'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          弹窗二：证明材料在线预览弹窗
         ===================================================================== */}
      {previewAttachment && (
        <div className="fixed inset-0 z-[60] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#0284C7] shrink-0" />
                <span className="text-sm font-bold text-slate-900 truncate">
                  {previewAttachment.name}
                </span>
                <span className="text-xs text-slate-400 shrink-0">({previewAttachment.size})</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-slate-100 flex flex-col items-center justify-center min-h-[360px]">
              <img
                src={previewAttachment.url}
                alt={previewAttachment.name}
                className="max-h-[420px] rounded-xl border border-slate-200 shadow-sm object-contain bg-white"
              />
              <p className="text-xs text-slate-500 mt-3">
                {previewAttachment.fileType === 'pdf'
                  ? 'PDF 证明材料在线预览（仅限认证核验使用）'
                  : '图片证明材料高清预览'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
