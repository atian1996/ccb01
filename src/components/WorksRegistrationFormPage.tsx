import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Award,
  Users,
  UserPlus,
  Search,
  Upload,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Video,
  FileArchive,
  Paperclip,
  Sparkles,
  Send,
  Save,
  Lock,
  Pause,
  Play,
  X,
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
  PLATFORM_DIRECTORY_USERS,
  TeamLogoAvatar,
  getEffectiveUserStatus,
  maskPhone,
  maskEmail,
  type PlatformDirectoryUser,
} from './TeamRegistrationSystem';
import {
  WORKS_PROPOSITION_DIRECTIONS,
  WORKS_ATTACHMENT_SLOTS_META,
  resolveWorksAttachmentConfig,
  matchesAllowedAttachmentExts,
  buildAcceptAttrFromExts,
  formatAllowedExtsSummary,
  formatBytesReadable,
  buildWorksDivisionSummaryText,
  getWorksCurrentDateTimeString,
  createWorksSubmissionVersionRecord,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
  type WorksMemberItem,
  type WorksTrackType,
  type WorksAttachmentItem,
  type WorksAttachmentSlot,
} from '../data/worksCompetitionData';
import {
  EXPERT_KEYWORD_TAXONOMY,
  type ExpertKeywordRow,
} from '../data/expertAndReviewData';
import {
  buildMockPreviewImageDataUrl,
  getAttachmentPreviewCategory,
  openDocumentPreviewInNewWindow,
  resolveAttachmentExt,
  type PreviewableAttachmentMeta,
} from '../utils/attachmentPreview';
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

interface WorksRegistrationFormPageProps {
  competition: CompetitionCatalogItem;
  worksConfig?: WorksRegistrationConfig;
  currentUser: UserProfileData;
  existingTeam?: WorksTeamRecord | null;
  platformUsers?: PlatformDirectoryUser[];
  onBack: () => void;
  onSaveDraft: (team: WorksTeamRecord) => void;
  onSaveAndInvite: (team: WorksTeamRecord) => void;
  onSaveModifications?: (team: WorksTeamRecord) => void;
  onDisbandTeam?: (team: WorksTeamRecord) => void;
  onSubmitOfficial: (team: WorksTeamRecord) => void;
}

export const WorksRegistrationFormPage: React.FC<WorksRegistrationFormPageProps> = ({
  competition,
  worksConfig,
  currentUser,
  existingTeam = null,
  platformUsers = PLATFORM_DIRECTORY_USERS,
  onBack,
  onSaveDraft,
  onSaveAndInvite,
  onSaveModifications,
  onDisbandTeam,
  onSubmitOfficial,
}) => {
  const activeUsers = platformUsers.filter(
    (u) => !u.isDeleted && getEffectiveUserStatus(u) === '正常'
  );

  const minTeamSize = worksConfig?.teamMinSize ?? 1;
  const maxTeamSize = worksConfig?.teamMaxSize ?? 5;
  const minAdvisorCount = worksConfig?.advisorMinCount ?? 0;
  const maxAdvisorCount = worksConfig?.advisorMaxCount ?? 2;
  const includeAdvisor = maxAdvisorCount > 0;
  const allowCrossSchool = false;
  const attachmentConfig = resolveWorksAttachmentConfig(worksConfig);
  const maxTotalAttachmentBytes = Math.round(
    attachmentConfig.maxTotalSizeGb * 1024 * 1024 * 1024
  );
  const configuredPropositionDirections =
    worksConfig?.propositionDirections && worksConfig.propositionDirections.length > 0
      ? worksConfig.propositionDirections
      : WORKS_PROPOSITION_DIRECTIONS;

  const captainSchool =
    existingTeam?.university || currentUser.university || '北京航空航天大学';
  const captainEducation = currentUser.educationLevel || '本科';
  const captainMajor = currentUser.majorOrDept || '网络空间安全';
  const captainEnrollRange = `${currentUser.enrollmentDate || '2024-09'} 至 ${
    currentUser.graduationDate || '2028-06'
  }`;

  // --- 一、队伍基础信息（与防护赛报名表保持完全一致的排版与字段） ---
  const [teamName, setTeamName] = useState(existingTeam?.teamName || '');
  const [teamLogo, setTeamLogo] = useState(existingTeam?.teamLogo || 'default-logo');
  const [teamIntro, setTeamIntro] = useState(existingTeam?.teamIntro || '');
  const captainPhone = existingTeam?.captainPhone || currentUser.phone || '13810246921';
  const captainEmail = existingTeam?.captainEmail || currentUser.email || 'linyh@buaa.edu.cn';
  const [captainDivisionDesc, setCaptainDivisionDesc] = useState(
    existingTeam?.captainDivisionDesc || ''
  );

  // --- 二、队员与指导教师 + 队员个人分工（50字以内）；队长固定第 1 位不参与排序，其余队员支持上下调整排序 ---
  const [members, setMembers] = useState<WorksMemberItem[]>(() => {
    if (!existingTeam?.members) return [];
    const students = existingTeam.members
      .filter((m) => m.role === 'member')
      .map((m) => ({ ...m }));
    const advisors = existingTeam.members
      .filter((m) => m.role === 'advisor')
      .map((m) => ({ ...m }));
    return [...students, ...advisors];
  });
  const [memberSearchInput, setMemberSearchInput] = useState('');
  const [advisorSearchInput, setAdvisorSearchInput] = useState('');
  const [memberFeedback, setMemberFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [advisorFeedback, setAdvisorFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // --- 三、作品赛专属信息（赛道、命题方向、作品名称、简介、创新点） ---
  const [trackType, setTrackType] = useState<WorksTrackType>(
    existingTeam?.trackType || '命题挑战赛'
  );
  const [propositionDirection, setPropositionDirection] = useState<string>(
    existingTeam?.propositionDirection || ''
  );
  const [freeTrackKeyword, setFreeTrackKeyword] = useState<ExpertKeywordRow>(
    existingTeam?.freeTrackKeyword
      ? { ...existingTeam.freeTrackKeyword }
      : { primary: '', secondary: '' }
  );
  const [workTitle, setWorkTitle] = useState(existingTeam?.workTitle || '');
  const [workSummary, setWorkSummary] = useState(existingTeam?.workSummary || '');
  const [workInnovation, setWorkInnovation] = useState(existingTeam?.workInnovation || '');

  // --- 四、作品附件上传（4个槽位，支持 10GB+ 大附件分片断点续传 + 实时进度/速率/ETA + 强格式校验 + 在线预览） ---
  const [attachments, setAttachments] = useState<WorksAttachmentItem[]>(
    existingTeam?.attachments ? existingTeam.attachments.map((a) => ({ ...a })) : []
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewModalState, setPreviewModalState] = useState<{
    kind: 'image' | 'video';
    mediaUrl?: string;
    meta: PreviewableAttachmentMeta;
  } | null>(null);
  const [previewZoom, setPreviewZoom] = useState<75 | 100 | 125 | 150>(100);

  const [formFeedback, setFormFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const [showSubmitConfirmModal, setShowSubmitConfirmModal] = useState(false);
  const [disbandConfirmOpen, setDisbandConfirmOpen] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const patchAttachmentSecurity = (
    itemId: string,
    patch: Partial<WorksAttachmentItem>
  ) => {
    setAttachments((prev) =>
      prev.map((a) => (a.id === itemId ? { ...a, ...patch } : a))
    );
  };

  const chunkUpload = useChunkedUploadEngine({
    scopeKey: `works_form_${existingTeam?.id || competition.id}`,
    onTaskCompleted: (item, _task, rawFile) => {
      setAttachments((curr) => [...curr, item]);
      setUploadError(null);
      setFormFeedback({
        type: 'success',
        text: `附件【${item.name}】（${item.sizeLabel}）分片上传完成，正在执行完整性校验与病毒扫描。`,
      });
      runAttachmentSecurityVerification({
        itemId: item.id,
        name: item.name,
        sizeBytes: item.sizeBytes,
        file: rawFile,
        onPatch: patchAttachmentSecurity,
      });
    },
  });

  const studentMembers = members.filter((m) => m.role === 'member');
  const advisorMembers = members.filter((m) => m.role === 'advisor');
  const isDraftMode = !existingTeam || existingTeam.status === 'draft';
  const totalTeamCount = 1 + (maxTeamSize === 1 ? 0 : studentMembers.length); // 含队长
  const totalUploadedBytes = attachments.reduce((sum, a) => sum + a.sizeBytes, 0);

  // 仅调整非队长参赛队员的顺序（队长始终固定排在第 1 位，不参与排序）
  const handleMoveStudentMember = (studentIdx: number, dir: -1 | 1) => {
    const targetIdx = studentIdx + dir;
    if (targetIdx < 0 || targetIdx >= studentMembers.length) return;
    const nextStudents = [...studentMembers];
    const [moved] = nextStudents.splice(studentIdx, 1);
    nextStudents.splice(targetIdx, 0, moved);
    setMembers([...nextStudents, ...advisorMembers]);
  };

  // 搜索并邀请队员或指导教师（支持手机号、邮箱、姓名查询）
  const handleInvitePerson = (role: 'member' | 'advisor', presetQuery?: string) => {
    const setFb = role === 'member' ? setMemberFeedback : setAdvisorFeedback;
    setFb(null);
    const raw = (
      presetQuery !== undefined
        ? presetQuery
        : role === 'member'
        ? memberSearchInput
        : advisorSearchInput
    ).trim();

    if (!raw) {
      setFb({
        type: 'error',
        text: `请输入受邀${role === 'member' ? '队员' : '指导教师'}已注册的手机号、邮箱或真实姓名进行检索`,
      });
      return;
    }

    if (role === 'member' && totalTeamCount >= maxTeamSize) {
      setFb({
        type: 'error',
        text: `人数超限拦截：本赛事队伍人数上限为 ${maxTeamSize} 人（含队长），当前已达上限。`,
      });
      return;
    }
    if (role === 'advisor' && advisorMembers.length >= maxAdvisorCount) {
      setFb({
        type: 'error',
        text: `人数超限拦截：本赛事配置指导教师人数上限为 ${maxAdvisorCount} 人，当前已达上限。`,
      });
      return;
    }

    const qLower = raw.toLowerCase();
    const matched = activeUsers.find((u) => {
      const displayName = u.realName || u.name || '';
      return (
        u.phone === raw ||
        (u.email || '').toLowerCase() === qLower ||
        displayName === raw ||
        displayName.includes(raw)
      );
    });

    if (!matched) {
      setFb({
        type: 'error',
        text: `未查询到正常状态的账号「${raw}」：该用户尚未注册或账号已停用。`,
      });
      return;
    }

    const matchedName: string =
      matched.realName || matched.name || matched.username || '参赛成员';

    if (matchedName === currentUser.name || matched.phone === currentUser.phone) {
      setFb({ type: 'error', text: '队长本人已在队伍第 1 位中，无需重复邀请。' });
      return;
    }

    if (members.some((m) => m.phone === matched.phone || m.name === matchedName)) {
      setFb({ type: 'error', text: `「${matchedName}」已在当前拟邀请名单中，请勿重复添加。` });
      return;
    }

    const requiredIdentity = role === 'member' ? 'student' : 'teacher';
    if (matched.identityType !== requiredIdentity) {
      setFb({
        type: 'error',
        text:
          role === 'member'
            ? `「${matchedName}」当前认证身份为教师，不能添加为参赛队员。`
            : `「${matchedName}」当前认证身份为学生，不能添加为指导教师。`,
      });
      return;
    }

    if (!matched.isRealNameVerified || !matched.isAcademicOrTeacherVerified) {
      setFb({
        type: 'error',
        text: `校验拦截：「${matchedName}」尚未完成实名认证或${
          role === 'member' ? '学生' : '指导教师'
        }认证，无法添加。`,
      });
      return;
    }

    if (!allowCrossSchool && matched.university !== captainSchool) {
      setFb({
        type: 'error',
        text: `同校校验拦截：本赛事仅限邀请与队长同一所属院校（${captainSchool}）的师生，「${matchedName}（${matched.university}）」无法添加。`,
      });
      return;
    }

    const newItem: WorksMemberItem = {
      id: `wm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: matchedName,
      phone: matched.phone,
      email: matched.email || `${matched.username}@edu.cn`,
      university: matched.university,
      role,
      confirmStatus: 'pending',
    };

    if (role === 'member') {
      setMembers([...studentMembers, newItem, ...advisorMembers]);
      setMemberSearchInput('');
    } else {
      setMembers([...studentMembers, ...advisorMembers, newItem]);
      setAdvisorSearchInput('');
    }

    setFb({
      type: 'success',
      text: `已将${role === 'member' ? '队员' : '指导教师'}「${matchedName}（${
        matched.university
      }）」加入拟邀请名单（点击底部【保存并发出邀请】后正式发送通知）。`,
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(png|jpe?g|svg|webp)$/i.test(file.name)) {
      setFormFeedback({
        type: 'error',
        text: '队伍 LOGO 仅支持 PNG / JPG / SVG / WebP 格式图片',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setTeamLogo(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // 处理附件上传（强校验文件格式 + 6GB 总容量限制 + 分片断点续传进度条）
  const handleSlotFileChange = (
    slot: Exclude<WorksAttachmentSlot, 'finalSupplement'>,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);

    const slotMeta = WORKS_ATTACHMENT_SLOTS_META.find((m) => m.slot === slot)!;
    const slotRule = attachmentConfig.slots[slot];
    let slotCount =
      attachments.filter((a) => a.slot === slot).length +
      chunkUpload.tasks.filter((t) => t.slot === slot).length;
    let pendingBytes = totalUploadedBytes + chunkUpload.pendingBytes;

    for (const file of Array.from(files)) {
      if (slotCount >= slotRule.maxCount) {
        setUploadError(
          `数量超限：【${slotMeta.label}】最多允许上传 ${slotRule.maxCount} 个附件。`
        );
        continue;
      }
      const { matched, ext } = matchesAllowedAttachmentExts(
        file.name,
        slotRule.allowedExts
      );
      if (!matched) {
        setUploadError(
          `格式校验失败：【${slotMeta.label}】仅支持 ${formatAllowedExtsSummary(
            slotRule.allowedExts
          )} 格式，文件「${file.name}」不被允许。`
        );
        continue;
      }
      if (file.size > MAX_SINGLE_LARGE_FILE_BYTES) {
        setUploadError(
          `文件过大：「${file.name}」超出 12GB 分片断点续传单文件极限，无法上传。`
        );
        continue;
      }
      if (pendingBytes + file.size > maxTotalAttachmentBytes) {
        setUploadError(
          `总容量超限：当前作品附件总大小不可超过 ${attachmentConfig.maxTotalSizeGb} GB，添加「${file.name}」后将超出配额。`
        );
        continue;
      }
      slotCount += 1;
      pendingBytes += file.size;
      chunkUpload.enqueueFile(slot, file, ext);
    }
    e.target.value = '';
  };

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
    setUploadError('当前附件格式（压缩包）暂不支持在线预览，支持 PDF/Word/PPT/Excel/TXT/MD 文档及常见图片、视频格式在线预览。');
  };

  // 一键模拟上传全套演示附件（带真实分片断点续传进度条体验）
  const handleQuickDemoUploadAll = () => {
    setUploadError(null);
    const pickDemoExt = (slot: Exclude<WorksAttachmentSlot, 'finalSupplement'>, fallback: string) => {
      const allowed = attachmentConfig.slots[slot].allowedExts;
      if (!allowed || allowed.length === 0) return fallback;
      return allowed.includes(fallback) ? fallback : allowed[0];
    };
    const techExt = pickDemoExt('techDoc', 'pdf');
    const videoExt = pickDemoExt('demoVideo', 'mp4');
    const codeExt = pickDemoExt('codePackage', 'zip');
    const demoSpecs: {
      slot: Exclude<WorksAttachmentSlot, 'finalSupplement'>;
      name: string;
      sizeBytes: number;
      ext: string;
    }[] = [
      {
        slot: 'techDoc',
        name: `${workTitle.trim() || '作品赛技术方案'}_技术方案白皮书.${techExt}`,
        sizeBytes: 15800000,
        ext: techExt,
      },
      {
        slot: 'demoVideo',
        name: `${workTitle.trim() || '作品赛系统'}_高清演示视频_1080P.${videoExt}`,
        sizeBytes: 486000000,
        ext: videoExt,
      },
      {
        slot: 'codePackage',
        name: `${teamName.trim() || 'works-team'}_source_code.${codeExt}`,
        sizeBytes: 128000000,
        ext: codeExt,
      },
    ];
    let pendingBytes = totalUploadedBytes + chunkUpload.pendingBytes;
    const ts = getWorksCurrentDateTimeString();
    const added: WorksAttachmentItem[] = [];
    demoSpecs.forEach((spec) => {
      const slotRule = attachmentConfig.slots[spec.slot];
      const currentSlotCount =
        attachments.filter((a) => a.slot === spec.slot).length +
        chunkUpload.tasks.filter((t) => t.slot === spec.slot).length;
      if (
        currentSlotCount === 0 &&
        slotRule.maxCount >= 1 &&
        pendingBytes + spec.sizeBytes <= maxTotalAttachmentBytes
      ) {
        pendingBytes += spec.sizeBytes;
        added.push({
          id: `watt-demo-${Date.now()}-${spec.slot}`,
          slot: spec.slot,
          name: spec.name,
          sizeBytes: spec.sizeBytes,
          sizeLabel: formatBytesReadable(spec.sizeBytes),
          ext: spec.ext,
          uploadedAt: ts,
          integrityStatus: 'checking',
          integrityMessage: '正在校验分片完整性...',
          virusScanStatus: 'pending',
          virusScanMessage: '等待完整性校验完成后扫描',
        });
      }
    });
    if (added.length > 0) {
      setAttachments((prev) => [...prev, ...added]);
      added.forEach((item) => {
        runAttachmentSecurityVerification({
          itemId: item.id,
          name: item.name,
          sizeBytes: item.sizeBytes,
          onPatch: patchAttachmentSecurity,
        });
      });
    }
  };

  // 检查【正式提交审核】全亮条件
  const hasTechDoc = attachments.some((a) => a.slot === 'techDoc');
  const hasDemoVideo = attachments.some((a) => a.slot === 'demoVideo');
  const hasCodePackage = attachments.some((a) => a.slot === 'codePackage');
  const allMembersAccepted = members.every((m) => m.confirmStatus === 'accepted');
  const teamSizeOk = totalTeamCount >= minTeamSize && totalTeamCount <= maxTeamSize;
  const advisorCountOk =
    advisorMembers.length >= minAdvisorCount && advisorMembers.length <= maxAdvisorCount;
  const freeTrackKeywordValid = Boolean(
    freeTrackKeyword.primary.trim() && freeTrackKeyword.secondary.trim()
  );
  const trackValid =
    (trackType === '自由作品赛' && freeTrackKeywordValid) ||
    (trackType === '命题挑战赛' && propositionDirection.trim() !== '');

  const submitBlockReasons: string[] = [];
  if (!teamName.trim()) submitBlockReasons.push('未填写队伍名称');
  if (trackType === '命题挑战赛' && !propositionDirection.trim()) {
    submitBlockReasons.push('选择命题挑战赛时必须选择命题方向');
  }
  if (trackType === '自由作品赛' && !freeTrackKeywordValid) {
    submitBlockReasons.push('选择自由作品赛时必须选择一组技术领域关键词（一级+二级）');
  }
  if (!teamSizeOk) submitBlockReasons.push(`队伍总人数需在 ${minTeamSize}~${maxTeamSize} 人（含队长）`);
  if (!advisorCountOk)
    submitBlockReasons.push(`指导教师需在 ${minAdvisorCount}~${maxAdvisorCount} 名`);
  if (!allMembersAccepted) submitBlockReasons.push('仍有队员或指导教师未同意加入');
  if (!workTitle.trim() || !workSummary.trim() || !workInnovation.trim()) {
    submitBlockReasons.push('作品名称、作品简介、创新点须填写完整');
  }
  if (!hasTechDoc) submitBlockReasons.push('缺少必传附件：技术方案文档');
  if (!hasDemoVideo) submitBlockReasons.push('缺少必传附件：演示视频');
  if (!hasCodePackage) submitBlockReasons.push('缺少必传附件：代码包');
  if (totalUploadedBytes > maxTotalAttachmentBytes) {
    submitBlockReasons.push(
      `作品附件总大小超出 ${attachmentConfig.maxTotalSizeGb} GB 上限`
    );
  }
  WORKS_ATTACHMENT_SLOTS_META.forEach((slotMeta) => {
    const slotRule = attachmentConfig.slots[slotMeta.slot];
    const count = attachments.filter((a) => a.slot === slotMeta.slot).length;
    if (count > slotRule.maxCount) {
      submitBlockReasons.push(
        `【${slotMeta.label}】附件数量（${count}个）超出上限（${slotRule.maxCount}个）`
      );
    }
  });
  if (chunkUpload.tasks.length > 0) submitBlockReasons.push('仍有附件正在分片上传中');
  const attSecuritySummary = summarizeAttachmentsSecurity(attachments);
  if (attSecuritySummary.busyCount > 0) {
    submitBlockReasons.push('仍有附件正在执行完整性校验或病毒扫描，请稍候');
  }
  if (attSecuritySummary.failedIntegrityCount > 0) {
    submitBlockReasons.push('存在完整性校验未通过的附件，请删除后重新上传');
  }
  if (attSecuritySummary.infectedCount > 0) {
    submitBlockReasons.push('存在病毒扫描发现风险的附件，请删除后重新上传');
  }

  const isAttachmentSecurityBlocked = !attSecuritySummary.canSubmit;
  const canOfficialSubmit = submitBlockReasons.length === 0;

  const buildRecord = (
    targetStatus: WorksTeamRecord['status'],
    generateVersion = false
  ): WorksTeamRecord => {
    const ts = getWorksCurrentDateTimeString();
    const resolvedId = existingTeam?.id || `wteam-${Date.now()}`;
    const resolvedCaptainName = existingTeam?.captainName || currentUser.name;
    const prevVersions = existingTeam?.versions || [];
    const currentTrackLabel =
      trackType === '命题挑战赛'
        ? `命题挑战赛 · ${propositionDirection || '综合安全'}`
        : `自由作品赛${freeTrackKeyword.primary ? ` · ${freeTrackKeyword.primary}/${freeTrackKeyword.secondary}` : ''}`;
    const prevTrackLabel = existingTeam
      ? existingTeam.trackType === '命题挑战赛'
        ? `命题挑战赛 · ${existingTeam.propositionDirection || '综合安全'}`
        : `自由作品赛${existingTeam.freeTrackKeyword?.primary ? ` · ${existingTeam.freeTrackKeyword.primary}/${existingTeam.freeTrackKeyword.secondary}` : ''}`
      : undefined;
    const isResubmitAfterReject = prevVersions.length > 0;
    const prevRejectReasonText = existingTeam?.secretariatRejectReason || existingTeam?.rejectReason;
    const versions = generateVersion
      ? [
          ...prevVersions,
          createWorksSubmissionVersionRecord({
            teamId: resolvedId,
            prevVersions,
            submittedAt: ts,
            actionType: isResubmitAfterReject ? 'resubmit_after_reject' : 'initial_submit',
            operatorName: resolvedCaptainName,
            workTitle: workTitle.trim(),
            workSummary: workSummary.trim(),
            workInnovation: workInnovation.trim(),
            trackLabel: currentTrackLabel,
            attachments,
            previousSnapshot:
              existingTeam && prevVersions.length > 0
                ? {
                    workTitle: existingTeam.workTitle,
                    workSummary: existingTeam.workSummary,
                    workInnovation: existingTeam.workInnovation,
                    trackLabel: prevTrackLabel,
                    attachments: existingTeam.attachments,
                  }
                : undefined,
            previousRejectInfo:
              isResubmitAfterReject && prevRejectReasonText
                ? {
                    stage: existingTeam?.secretariatRejectReason ? '秘书处初审' : '高校审核',
                    rejectedAt: existingTeam?.secretariatAuditedAt || existingTeam?.schoolAuditedAt,
                    reason: prevRejectReasonText,
                  }
                : undefined,
          }),
        ]
      : prevVersions;

    return {
      id: resolvedId,
      competitionId: competition.id,
      competitionTitle: competition.title,
      teamName: teamName.trim() || '未命名作品赛战队',
      teamLogo,
      teamIntro: teamIntro.trim(),
      university: captainSchool,
      captainName: resolvedCaptainName,
      captainUsername: existingTeam?.captainUsername || currentUser.username,
      captainPhone,
      captainEmail,
      captainStudentId: existingTeam?.captainStudentId || currentUser.studentId,
      captainDivisionDesc: captainDivisionDesc.trim(),
      members: [...studentMembers, ...advisorMembers],
      memberDivisionText: buildWorksDivisionSummaryText(
        resolvedCaptainName,
        captainDivisionDesc,
        studentMembers
      ),
      trackType,
      propositionDirection: trackType === '命题挑战赛' ? propositionDirection : undefined,
      freeTrackKeyword:
        trackType === '自由作品赛' && freeTrackKeyword.primary
          ? { ...freeTrackKeyword }
          : undefined,
      workTitle: workTitle.trim(),
      workSummary: workSummary.trim(),
      workInnovation: workInnovation.trim(),
      attachments,
      finalSupplementAttachments: existingTeam?.finalSupplementAttachments || [],
      versions,
      status: targetStatus,
      rejectReason: targetStatus === 'pending_review' ? undefined : existingTeam?.rejectReason,
      schoolAuditedAt: targetStatus === 'pending_review' ? undefined : existingTeam?.schoolAuditedAt,
      secretariatAuditStatus: targetStatus === 'pending_review' ? 'none' : existingTeam?.secretariatAuditStatus,
      submittedAt: generateVersion ? ts : existingTeam?.submittedAt,
      createdAt: existingTeam?.createdAt || ts,
      updatedAt: ts,
      schoolAssignedExperts: existingTeam?.schoolAssignedExperts || [],
      prelimAssignedExperts: existingTeam?.prelimAssignedExperts || [],
    };
  };

  // 【暂存】：不校验完整度，状态为“组建中”
  const handleClickSaveDraft = () => {
    setFormFeedback(null);
    const rec = buildRecord('draft', false);
    onSaveDraft(rec);
  };

  // 【保存并发出邀请】：校验队伍名称和赛道必填，状态为“邀请中”
  const handleClickSaveAndInvite = () => {
    if (!teamName.trim()) {
      setFormFeedback({
        type: 'error',
        text: '请先填写【队伍名称】后再保存并发出邀请。',
      });
      return;
    }
    if (teamName.trim().length > 20) {
      setFormFeedback({
        type: 'error',
        text: '队伍名称不能超过 20 个字符。',
      });
      return;
    }
    if (!trackValid) {
      setFormFeedback({
        type: 'error',
        text:
          trackType === '命题挑战赛'
            ? '您选择了“命题挑战赛”，请先下拉选择对应的【命题方向】后再发出邀请。'
            : '您选择了“自由作品赛”，请先完整选择 1 组【技术领域关键词（一级与二级）】后再发出邀请。',
      });
      return;
    }
    setFormFeedback(null);
    const rec = buildRecord('inviting', false);
    onSaveAndInvite(rec);
  };

  // 【保存以上修改】（邀请中 / 已驳回状态编辑时）：保留原状态，同步更新信息与拟邀请名单
  const handleClickSaveModifications = () => {
    if (!existingTeam) return;
    if (!teamName.trim()) {
      setFormFeedback({
        type: 'error',
        text: '队伍名称不能为空，请填写后保存修改。',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (teamName.trim().length > 20) {
      setFormFeedback({
        type: 'error',
        text: '队伍名称不能超过 20 个字符。',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (trackType === '自由作品赛' && freeTrackKeyword.primary && !freeTrackKeyword.secondary) {
      setFormFeedback({
        type: 'error',
        text: '请完整选择自由作品赛的二级细分关键词，然后再保存修改。',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const targetStatus = existingTeam.status === 'rejected' ? 'rejected' : 'inviting';
    const rec = buildRecord(targetStatus, false);
    onSaveModifications?.(rec);
    setFormFeedback({
      type: 'success',
      text: '已保存当前修改内容（队伍信息、成员排序及已填写作品内容/附件已更新，尚未正式提交高校审核）。',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 【正式提交高校审核】/【重新提交审核】：严格校验全部前置条件
  const handleClickOfficialSubmit = () => {
    if (!canOfficialSubmit) {
      setFormFeedback({
        type: 'error',
        text: `暂不满足提交审核条件：${submitBlockReasons.join('；')}。`,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setFormFeedback(null);
    setShowSubmitConfirmModal(true);
  };

  // 【正式提交审核】：二次确认后生成 V1.0 / V2.0 并流转至阶段3「已提交（待高校审核）」
  const handleConfirmOfficialSubmit = () => {
    const latestSecurity = summarizeAttachmentsSecurity(attachments);
    if (!latestSecurity.canSubmit) {
      setShowSubmitConfirmModal(false);
      setFormFeedback({
        type: 'error',
        text: `暂不满足提交审核条件：${
          latestSecurity.busyCount > 0
            ? '仍有附件正在执行完整性校验或病毒扫描，请稍候'
            : latestSecurity.failedIntegrityCount > 0 && latestSecurity.infectedCount > 0
            ? '存在完整性校验未通过及病毒扫描发现风险的附件，请删除后重新上传'
            : latestSecurity.failedIntegrityCount > 0
            ? '存在完整性校验未通过的附件，请删除后重新上传'
            : '存在病毒扫描发现风险的附件，请删除后重新上传'
        }。`,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setShowSubmitConfirmModal(false);
    const rec = buildRecord('pending_review', true);
    onSubmitOfficial(rec);
  };

  const isCustomUploadedLogo =
    teamLogo.startsWith('data:image') || teamLogo.startsWith('http');
  const isInvitingOrRejectedMode =
    existingTeam?.status === 'inviting' || existingTeam?.status === 'rejected';

  return (
    <main className="max-w-6xl xl:max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-28 flex-1 w-full">
      {/* 顶部返回导航（与防护赛报名页完全一致） */}
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#0284C7] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回上一页</span>
        </button>
        <span className="text-xs text-slate-400">
          {existingTeam ? '编辑作品赛队伍与作品报名信息' : '首次填写作品赛报名表'}
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {/* 页面标题 Banner（与防护赛报名页视觉完全一致） */}
        <div className="px-6 sm:px-8 py-5 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-[#0284C7] text-white">
          <div className="text-xs text-sky-200 font-medium mb-1">
            “XX杯”全国网数智安全大赛 · 作品赛队长建队、成员邀请与作品提交
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#ffffff]">
            赛事报名表填写（作品赛）
          </h1>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* 驳回原因提示 */}
          {existingTeam?.status === 'rejected' && existingTeam.rejectReason && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-red-700">
                  上次审核驳回意见（请针对性修改后重新提交）：
                </div>
                <p className="mt-1 leading-relaxed">{existingTeam.rejectReason}</p>
              </div>
            </div>
          )}

          {formFeedback && (
            <div
              className={`p-4 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-2.5 ${
                formFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {formFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{formFeedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFormFeedback(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 第一部分：赛事与队伍基本信息（与防护赛字段及排版完全一致） */}
          <section className="space-y-5">
            <h2 className="text-base font-bold text-slate-900 pb-2.5 border-b border-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#0284C7]" />
              <span>一、赛事与队伍基本信息</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* 赛事名称 */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  赛事名称
                </label>
                <input
                  type="text"
                  readOnly
                  value={competition.title}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-semibold cursor-not-allowed"
                />
              </div>

              {/* 所属院校 */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  所属院校
                </label>
                <input
                  type="text"
                  readOnly
                  value={captainSchool}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-800 font-bold cursor-not-allowed"
                />
              </div>

              {/* 队长学历层次 */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  学历层次
                </label>
                <input
                  type="text"
                  readOnly
                  value={captainEducation}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-800 font-bold cursor-not-allowed"
                />
              </div>

              {/* 队长专业及就读周期 */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  就读专业 / 入学-毕业时间
                </label>
                <input
                  type="text"
                  readOnly
                  value={`${captainMajor}（${captainEnrollRange}）`}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-800 font-bold cursor-not-allowed"
                />
              </div>

              {/* 队伍名称（输入框，20字，与防护赛一致） */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    队伍名称 <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[11px] font-mono-num text-slate-400">
                    {teamName.length}/20 字
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={20}
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="请输入队伍名称（20字以内）"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            </div>

            {/* 队伍 LOGO 上传（占 5 列） + 简短队伍介绍（占 7 列），与防护赛完全一致 */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 pt-2">
              <div className="sm:col-span-5">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  队伍 LOGO <span className="text-red-500">*</span>
                </label>
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center gap-4 h-[106px]">
                  <TeamLogoAvatar logo={teamLogo} teamName={teamName || '战队'} size="lg" />
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer transition-colors">
                        <span>上传本地LOGO</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml,image/webp"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                      </label>
                      {isCustomUploadedLogo ? (
                        <button
                          type="button"
                          onClick={() => setTeamLogo('default-logo')}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 text-xs font-semibold cursor-pointer"
                        >
                          恢复默认LOGO
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500">
                          当前使用系统默认LOGO
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug">
                      支持 PNG / JPG / SVG，建议尺寸 200×200px，不超过 2MB
                    </div>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-7 flex flex-col">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    队伍介绍（简短介绍） <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[11px] font-mono-num text-slate-400">
                    {teamIntro.length}/100 字
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={100}
                  value={teamIntro}
                  onChange={(e) => setTeamIntro(e.target.value)}
                  placeholder="请填写一段简短的队伍介绍（如团队技术背景、研究方向与参赛目标，100字以内）..."
                  className="w-full flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none leading-relaxed resize-none"
                />
              </div>
            </div>
          </section>

          {/* 第二部分：成员管理（与防护赛完全一致：队长固定第 1 顺位不参与排序，其余队员支持上下移动，指导教师独立分区） */}
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0284C7]" />
                <span>二、成员管理（队长、团队成员、指导教师）</span>
              </h2>
              <span className="text-xs text-amber-700 bg-amber-50 px-3 py-1 rounded-lg border border-amber-200/80">
                注意：此时添加的成员仅代表拟邀请名单，点击底部【保存并发出邀请】后才会正式发送通知
              </span>
            </div>

            {/* 赛事报名配置规则提示条 */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  队伍人数限制：
                  <strong className="font-mono-num text-slate-900">
                    {minTeamSize} ~ {maxTeamSize} 人（含队长）
                  </strong>
                </span>
                <span className="text-slate-300">|</span>
                <span>
                  所属院校要求：
                  <strong className="text-[#0369A1]">
                    {allowCrossSchool
                      ? '允许跨校联合组队'
                      : `仅限本校（${captainSchool}）师生组队`}
                  </strong>
                </span>
                <span className="text-slate-300">|</span>
                <span>
                  指导教师：
                  <strong className="text-slate-900">
                    {includeAdvisor
                      ? minAdvisorCount > 0
                        ? `需邀请 ${minAdvisorCount} ~ ${maxAdvisorCount} 人`
                        : `可邀请（上限 ${maxAdvisorCount} 人）`
                      : '本赛事无需指导教师'}
                  </strong>
                </span>
              </div>
              {members.some((m) => m.confirmStatus !== 'accepted') && (
                <button
                  type="button"
                  onClick={() =>
                    setMembers((prev) =>
                      prev.map((m) => ({
                        ...m,
                        confirmStatus: 'accepted',
                        declineReason: undefined,
                      }))
                    )
                  }
                  className="text-[11px] font-bold text-[#0284C7] hover:underline cursor-pointer"
                >
                  [演示辅助] 模拟全体受邀成员已同意
                </button>
              )}
            </div>

            {/* 获奖证书打印顺序醒目提醒横幅（队长固定第 1 位不参与排序） */}
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/90 flex items-start gap-2.5 text-xs text-amber-900">
              <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <span className="font-bold">获奖证书打印顺序提醒：</span>
                <strong>队长固定排在第 1 位，不参与排序</strong>；其余参赛队员可通过卡片右侧的【上移】/【下移】按钮自由调整先后顺序，
                <strong className="text-amber-800 underline underline-offset-2">
                  当前的报名人员顺序即为最终获奖证书上的姓名打印顺序
                </strong>
                。
              </div>
            </div>

            {/* 1. 参赛队员名单与证书打印顺序 */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-700">
                  1. 参赛队员名单与证书打印顺序（含队长共 {totalTeamCount}/{maxTeamSize} 人，最少需{' '}
                  {minTeamSize} 人）
                </div>
                <span className="text-xs text-slate-500">
                  赛事报名要求：队伍总人数 {minTeamSize}~{maxTeamSize} 人（含队长，队长固定第 1 位）
                </span>
              </div>

              <div className="space-y-2.5">
                {/* 队长卡片：固定第 1 位，不展示上下移排序按钮 */}
                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200/90 space-y-3">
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
                          <span>{existingTeam?.captainName || currentUser.name}</span>
                          <span className="text-xs font-normal text-slate-500">·</span>
                          <span className="text-xs font-semibold text-[#0369A1]">
                            {captainSchool}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white text-[#0284C7] border border-sky-200 text-[11px] font-bold">
                            {captainEducation}
                          </span>
                          <span className="text-xs text-slate-600 font-semibold">
                            {captainMajor}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 font-mono-num">
                          学籍周期：{captainEnrollRange}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 self-end sm:self-center shrink-0">
                      <div className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>已实名 · 已学生认证</span>
                      </div>
                    </div>
                  </div>

                  {/* 队长个人分工说明（50字以内） */}
                  <div className="pt-2.5 border-t border-sky-200/70 flex flex-col sm:flex-row sm:items-center gap-2">
                    <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap shrink-0">
                      分工说明：
                    </label>
                    <div className="relative flex-1">
                      <input
                        type="text"
                        maxLength={50}
                        value={captainDivisionDesc}
                        onChange={(e) => setCaptainDivisionDesc(e.target.value)}
                        placeholder="请简述该成员在作品中的职责分工（50字以内）"
                        className="w-full px-3 py-1.5 pr-16 text-xs bg-white border border-sky-200 rounded-lg focus:border-[#0284C7] focus:outline-none"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono-num text-slate-400">
                        {captainDivisionDesc.length}/50 字
                      </span>
                    </div>
                  </div>
                </div>

                {/* 非队长参赛队员卡片（序号 2..N，仅在队员数 > 1 时支持上下调整排序） */}
                {(maxTeamSize === 1 ? [] : studentMembers).map((m, sIdx) => {
                  const canMoveUp = sIdx > 0;
                  const canMoveDown = sIdx < studentMembers.length - 1;
                  return (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="flex flex-col items-center gap-1 shrink-0 mt-0.5">
                            <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[11px] font-mono-num font-bold">
                              {sIdx + 2}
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

                        <div className="flex flex-wrap items-center gap-2.5 self-end sm:self-center shrink-0">
                          {studentMembers.length > 1 && (
                            <div className="inline-flex items-center gap-1 mr-1 pr-2 border-r border-slate-200">
                              <button
                                type="button"
                                disabled={!canMoveUp}
                                onClick={() => handleMoveStudentMember(sIdx, -1)}
                                title="上移排序（调整获奖证书打印顺序）"
                                className={`px-2 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                                  !canMoveUp
                                    ? 'border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed'
                                    : 'border-slate-300 bg-white hover:bg-sky-50 text-slate-700 hover:text-[#0284C7] cursor-pointer'
                                }`}
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                                <span>上移</span>
                              </button>
                              <button
                                type="button"
                                disabled={!canMoveDown}
                                onClick={() => handleMoveStudentMember(sIdx, 1)}
                                title="下移排序（调整获奖证书打印顺序）"
                                className={`px-2 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                                  !canMoveDown
                                    ? 'border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed'
                                    : 'border-slate-300 bg-white hover:bg-sky-50 text-slate-700 hover:text-[#0284C7] cursor-pointer'
                                }`}
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                                <span>下移</span>
                              </button>
                            </div>
                          )}

                          {m.confirmStatus === 'accepted' ? (
                            <span className="text-xs font-bold text-emerald-700">已同意</span>
                          ) : m.confirmStatus === 'declined' ? (
                            <span className="text-xs font-bold text-red-600">
                              已拒绝{m.declineReason ? `（${m.declineReason}）` : ''}
                            </span>
                          ) : (
                            <span className="text-xs text-amber-600 font-semibold">
                              {isDraftMode ? '拟邀请（待发通知）' : '待成员同意'}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setMembers((prev) => prev.filter((item) => item.id !== m.id))
                            }
                            className="text-xs font-semibold text-red-600 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>移除</span>
                          </button>
                        </div>
                      </div>

                      {/* 队员个人分工说明（50字以内） */}
                      <div className="pt-2 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-2">
                        <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap shrink-0">
                          分工说明：
                        </label>
                        <div className="relative flex-1">
                          <input
                            type="text"
                            maxLength={50}
                            value={m.divisionDesc || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setMembers((prev) =>
                                prev.map((item) =>
                                  item.id === m.id ? { ...item, divisionDesc: val } : item
                                )
                              );
                            }}
                            placeholder="请简述该成员在作品中的职责分工（50字以内）"
                            className="w-full px-3 py-1.5 pr-16 text-xs bg-white border border-slate-200 rounded-lg focus:border-[#0284C7] focus:outline-none"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono-num text-slate-400">
                            {(m.divisionDesc || '').length}/50 字
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 【 + 邀请队员】查询框（与防护赛完全一致） */}
              {maxTeamSize > 1 ? (
                <div className="p-4 rounded-xl border border-dashed border-sky-300 bg-sky-50/30 space-y-3">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-[#0284C7]" />
                    <span>
                      【 + 邀请队员】输入手机号、邮箱或姓名查询并添加（
                      {allowCrossSchool
                        ? '支持跨校已认证学生'
                        : `仅限${captainSchool}本校学生`}
                      ）
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={memberSearchInput}
                        onChange={(e) => setMemberSearchInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleInvitePerson('member');
                          }
                        }}
                        placeholder="请输入队员已注册的手机号、邮箱或姓名（如：苏沐宸）"
                        className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInvitePerson('member')}
                      className="px-4 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg cursor-pointer shrink-0"
                    >
                      + 查询并添加队员
                    </button>
                  </div>

                  {/* 快捷测试账号点击即填 */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>快捷测试查询：</span>
                    {activeUsers
                      .filter(
                        (u) =>
                          u.identityType === 'student' &&
                          (allowCrossSchool || u.university === captainSchool) &&
                          u.phone !== currentUser.phone &&
                          u.username !== currentUser.username
                      )
                      .slice(0, 6)
                      .map((stu) => (
                        <button
                          key={stu.id}
                          type="button"
                          onClick={() => handleInvitePerson('member', stu.phone)}
                          className="px-2.5 py-1 rounded bg-white hover:bg-sky-50 text-[#0369A1] border border-sky-200 font-mono-num cursor-pointer"
                        >
                          + {stu.realName || stu.name} ({stu.university})
                        </button>
                      ))}
                  </div>

                  {memberFeedback && (
                    <div
                      className={`p-2.5 rounded-lg text-xs font-medium ${
                        memberFeedback.type === 'error'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {memberFeedback.text}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>
                    本赛事报名配置队伍人数上限为 <strong>1 人（单人赛制）</strong>，已自动隐藏“邀请队员”模块。
                  </span>
                </div>
              )}
            </div>

            {/* 2. 指导教师（不参与成员排序，与防护赛完全一致） */}
            {includeAdvisor && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-700">
                    2. 指导教师（已添加 {advisorMembers.length}/{maxAdvisorCount}{' '}
                    人，要求已完成本校教师认证）
                  </div>
                  <span className="text-xs text-slate-500">
                    赛事报名要求：可邀请 {minAdvisorCount}~{maxAdvisorCount} 名指导教师
                  </span>
                </div>

                {advisorMembers.length > 0 && (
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

                        <div className="flex items-center gap-3 self-end sm:self-auto">
                          {adv.confirmStatus === 'accepted' ? (
                            <span className="text-xs text-emerald-700 font-bold">已同意</span>
                          ) : adv.confirmStatus === 'declined' ? (
                            <span className="text-xs text-red-600 font-bold">
                              已拒绝{adv.declineReason ? `（${adv.declineReason}）` : ''}
                            </span>
                          ) : (
                            <span className="text-xs text-amber-600 font-semibold">
                              {isDraftMode ? '拟邀请（待发通知）' : '待教师同意'}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setMembers((prev) => prev.filter((item) => item.id !== adv.id))
                            }
                            className="text-xs font-semibold text-red-600 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>移除</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 space-y-3">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-slate-600" />
                    <span>
                      【 + 邀请指导教师】输入教师已注册的手机号、邮箱或姓名查询并添加（
                      {allowCrossSchool
                        ? '支持跨校已认证教师'
                        : `仅限${captainSchool}本校认证教师`}
                      ）
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={advisorSearchInput}
                        onChange={(e) => setAdvisorSearchInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleInvitePerson('advisor');
                          }
                        }}
                        placeholder="请输入指导教师已注册的手机号、邮箱或姓名（如：陈明远）"
                        className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInvitePerson('advisor')}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer shrink-0"
                    >
                      + 查询并添加指导教师
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>快捷测试查询：</span>
                    {activeUsers
                      .filter(
                        (u) =>
                          u.identityType === 'teacher' &&
                          (allowCrossSchool || u.university === captainSchool)
                      )
                      .slice(0, 5)
                      .map((tea) => (
                        <button
                          key={tea.id}
                          type="button"
                          onClick={() => handleInvitePerson('advisor', tea.phone)}
                          className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-mono-num cursor-pointer"
                        >
                          + {tea.realName || tea.name} ({tea.university})
                        </button>
                      ))}
                  </div>

                  {advisorFeedback && (
                    <div
                      className={`p-2.5 rounded-lg text-xs font-medium ${
                        advisorFeedback.type === 'error'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {advisorFeedback.text}
                    </div>
                  )}
                </div>
              </div>
            )}

          </section>

          {/* 第三部分：作品赛道与作品核心信息 */}
          <section className="space-y-5">
            <h2 className="text-base font-bold text-slate-900 pb-2.5 border-b border-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0284C7]" />
              <span>三、赛道选择与作品核心信息</span>
            </h2>

            {/* 参赛赛道（单选） + 命题方向（联动出现） */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-6">
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  参赛赛道 <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {(['命题挑战赛', '自由作品赛'] as WorksTrackType[]).map((opt) => {
                    const active = trackType === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setTrackType(opt);
                          if (opt === '自由作品赛') {
                            setPropositionDirection('');
                          } else {
                            setFreeTrackKeyword({ primary: '', secondary: '' });
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-sky-50/80 border-[#0284C7] ring-1 ring-[#0284C7]/20'
                            : 'bg-white border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                              active ? 'border-[#0284C7]' : 'border-slate-300'
                            }`}
                          >
                            {active && <span className="w-2 h-2 rounded-full bg-[#0284C7]" />}
                          </span>
                          <span
                            className={`text-sm font-extrabold ${
                              active ? 'text-[#0369A1]' : 'text-slate-800'
                            }`}
                          >
                            {opt}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 pl-6">
                          {opt === '命题挑战赛'
                            ? `按本届赛事配置的 ${configuredPropositionDirections.length} 个官方命题方向选题参赛`
                            : '围绕网数智安全自由选题提交原创系统或工具作品'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {trackType === '命题挑战赛' ? (
                <div className="md:col-span-6">
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    命题方向 <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={propositionDirection}
                    onChange={(e) => setPropositionDirection(e.target.value)}
                    className="w-full px-3.5 py-3 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none cursor-pointer"
                  >
                    <option value="">请选择命题方向（必选）...</option>
                    {configuredPropositionDirections.map((dir, i) => (
                      <option key={dir} value={dir}>
                        {i + 1}. {dir}
                      </option>
                    ))}
                    {propositionDirection &&
                      !configuredPropositionDirections.includes(propositionDirection) && (
                        <option value={propositionDirection}>{propositionDirection}</option>
                      )}
                  </select>
                </div>
              ) : (
                <div className="md:col-span-6">
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    作品所属技术领域关键词（选择 1 组）{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={freeTrackKeyword.primary}
                      onChange={(e) =>
                        setFreeTrackKeyword({
                          primary: e.target.value,
                          secondary: '',
                        })
                      }
                      className="w-full px-3.5 py-3 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="">请选择一级关键词...</option>
                      {EXPERT_KEYWORD_TAXONOMY.map((cat) => (
                        <option key={cat.primary} value={cat.primary}>
                          {cat.primary}
                        </option>
                      ))}
                    </select>
                    <select
                      value={freeTrackKeyword.secondary}
                      disabled={!freeTrackKeyword.primary}
                      onChange={(e) =>
                        setFreeTrackKeyword((prev) => ({
                          ...prev,
                          secondary: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-3 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {freeTrackKeyword.primary ? '请选择二级关键词...' : '请先选择一级关键词'}
                      </option>
                      {(
                        EXPERT_KEYWORD_TAXONOMY.find(
                          (c) => c.primary === freeTrackKeyword.primary
                        )?.secondaries || []
                      ).map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* 作品名称、作品简介、核心创新点 */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  作品名称 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={workTitle}
                  onChange={(e) => setWorkTitle(e.target.value)}
                  placeholder="请输入完整作品名称，例如：LLM-GuardMesh：面向多智能体系统的内生安全围栏平台"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    作品简介 <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={workSummary}
                    onChange={(e) => setWorkSummary(e.target.value)}
                    placeholder="详细介绍作品解决的安全痛点、系统总体架构、核心功能模块与应用落地场景..."
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    核心创新点 <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={workInnovation}
                    onChange={(e) => setWorkInnovation(e.target.value)}
                    placeholder="分条凝练阐述作品在算法机理、架构设计、防御性能或工程实践方面的原创突破..."
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none leading-relaxed"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 第四部分：作品附件上传（4 类标准材料槽位 · 6GB上限 · 10GB断点续传） */}
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#0284C7]" />
                  <span>四、作品附件上传（4 类标准材料槽位）</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  请依次上传<strong>技术方案文档、演示视频、代码包</strong>（必传）及
                  <strong>其他补充材料</strong>（选传）；总大小不超过{' '}
                  <strong>{attachmentConfig.maxTotalSizeGb} GB</strong>，支持{' '}
                  <strong>大文件分片断点续传</strong> 与格式/数量校验。
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono-num px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold">
                  已用容量：{formatBytesReadable(totalUploadedBytes)} /{' '}
                  {attachmentConfig.maxTotalSizeGb.toFixed(2)} GB
                </span>
                <button
                  type="button"
                  onClick={handleQuickDemoUploadAll}
                  className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] text-xs font-bold cursor-pointer"
                >
                  [演示辅助] 一键模拟上传必传附件
                </button>
              </div>
            </div>

            {uploadError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadError(null)}
                  className="text-red-500 hover:text-red-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* 10GB+ 大附件分片断点续传队列与断点恢复提示 */}
            <ChunkedUploadQueuePanel
              tasks={chunkUpload.tasks}
              resumableDrafts={chunkUpload.resumableDrafts}
              maxTotalGb={attachmentConfig.maxTotalSizeGb}
              onTogglePause={chunkUpload.togglePause}
              onRetry={chunkUpload.retryTask}
              onCancel={chunkUpload.cancelTask}
              onResumeDraft={chunkUpload.resumeDraft}
              onDiscardDraft={chunkUpload.discardDraft}
              onTriggerDemo10Gb={() => {
                const demoBytes = Math.round(10.5 * 1024 * 1024 * 1024);
                if (totalUploadedBytes + chunkUpload.pendingBytes + demoBytes > maxTotalAttachmentBytes) {
                  setUploadError(
                    `总容量超限：当前剩余可用容量不足 10.5GB（总上限 ${attachmentConfig.maxTotalSizeGb} GB）。`
                  );
                  return;
                }
                setUploadError(null);
                chunkUpload.enqueueSimulated10Gb('codePackage', 10.5);
              }}
            />

            <AttachmentVerificationSummaryBanner attachments={attachments} />

            {/* 4个附件槽位卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WORKS_ATTACHMENT_SLOTS_META.map((slotMeta) => {
                const slotFiles = attachments.filter((a) => a.slot === slotMeta.slot);
                const slotRule = attachmentConfig.slots[slotMeta.slot];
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
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 min-w-0">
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
                        <button
                          type="button"
                          onClick={() => fileInputRefs.current[slotMeta.slot]?.click()}
                          className="px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 border border-slate-300 hover:border-[#0284C7] text-xs font-semibold text-[#0284C7] inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>选择文件</span>
                        </button>
                        <input
                          ref={(el) => {
                            fileInputRefs.current[slotMeta.slot] = el;
                          }}
                          type="file"
                          multiple
                          accept={acceptAttr}
                          onChange={(e) => handleSlotFileChange(slotMeta.slot, e)}
                          className="hidden"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                        允许格式：{allowedSummary} · 最多{' '}
                        <span className="font-mono tabular-nums font-semibold text-slate-700">
                          {slotRule.maxCount}
                        </span>{' '}
                        个附件（{slotMeta.hint}）
                      </p>
                    </div>

                    {slotFiles.length === 0 ? (
                      <div className="py-4 text-center rounded-lg border border-dashed border-slate-300 bg-white/70 text-[11px] text-slate-400">
                        暂未上传{slotMeta.label}
                      </div>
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
                            teamName: teamName.trim() || existingTeam?.teamName || '参赛战队',
                            university: captainSchool,
                            workTitle: workTitle.trim() || f.name,
                            workSummary: workSummary.trim(),
                            workInnovation: workInnovation.trim(),
                            propositionDirection:
                              trackType === '命题挑战赛' ? propositionDirection : undefined,
                            kind: 'work_attachment',
                          };
                          const secState = resolveAttachmentSecurityState(f);
                          return (
                            <div
                              key={f.id}
                              className={`px-3 py-2 rounded-lg bg-white border text-xs flex items-center justify-between gap-2 ${
                                secState.isBlocked
                                  ? 'border-red-300 bg-red-50/30'
                                  : secState.isBusy
                                  ? 'border-sky-200'
                                  : 'border-slate-200'
                              }`}
                            >
                              <div className="min-w-0 flex items-center gap-2">
                                <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                {canPreview && !secState.isBlocked ? (
                                  <button
                                    type="button"
                                    onClick={() => handlePreviewAttachment(previewMeta)}
                                    title={isDocNewWin ? '点击在新窗口预览文档' : '点击打开弹窗预览'}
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
                                      onPatch: patchAttachmentSecurity,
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
                                    setAttachments((prev) => prev.filter((item) => item.id !== f.id))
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
          </section>
        </div>
      </div>

      {/* 底部吸底操作栏（严格按阶段 1 / 阶段 2 / 阶段 5 对应按钮展示，与防护赛操作体系完全一致） */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg">
        <div className="max-w-6xl xl:max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {isDraftMode ? (
              <span>
                点击【暂存】将保持「组建中」状态（不发邀请）；点击【保存并发出邀请】将向成员发送邀请并流转至「邀请中」。
              </span>
            ) : canOfficialSubmit ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  全部成员已同意且必传作品材料齐备，可点击【
                  {existingTeam?.status === 'rejected' ? '重新提交高校审核' : '正式提交高校审核'}
                  】进入高校审核流程
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="line-clamp-1" title={submitBlockReasons.join('；')}>
                  正式提交高校审核尚缺：{submitBlockReasons.slice(0, 2).join('、')}
                  {submitBlockReasons.length > 2 ? ` 等 ${submitBlockReasons.length} 项` : ''}
                </span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {existingTeam && onDisbandTeam && (
              <button
                type="button"
                onClick={() => setDisbandConfirmOpen(true)}
                className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>解散队伍</span>
              </button>
            )}

            {isDraftMode && (
              <>
                <button
                  type="button"
                  onClick={handleClickSaveDraft}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>暂存</span>
                </button>

                <button
                  type="button"
                  onClick={handleClickSaveAndInvite}
                  className="px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>保存并发出邀请</span>
                </button>
              </>
            )}

            {isInvitingOrRejectedMode && (
              <>
                <button
                  type="button"
                  onClick={handleClickSaveModifications}
                  className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>保存以上修改</span>
                </button>

                <button
                  type="button"
                  disabled={isAttachmentSecurityBlocked}
                  onClick={handleClickOfficialSubmit}
                  title={
                    isAttachmentSecurityBlocked
                      ? attSecuritySummary.busyCount > 0
                        ? '附件正在执行完整性校验或病毒扫描，请稍候'
                        : '存在完整性校验失败或病毒扫描发现风险的附件，不允许提交报名'
                      : undefined
                  }
                  className={`px-5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ${
                    isAttachmentSecurityBlocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : canOfficialSubmit
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer'
                      : 'bg-emerald-600/85 hover:bg-emerald-700 text-white cursor-pointer'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {existingTeam?.status === 'rejected'
                      ? '重新提交高校审核'
                      : '正式提交高校审核'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 解散队伍二次确认弹窗（编辑组建中/邀请中/已驳回队伍时可用） */}
      {disbandConfirmOpen && existingTeam && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-red-600 text-white font-bold text-sm flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>确认解散作品赛队伍</span>
              </div>
              <button
                type="button"
                onClick={() => setDisbandConfirmOpen(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-800 leading-relaxed">
                您确定要解散当前队伍 <strong>【{teamName || existingTeam.teamName}】</strong> 吗？
              </p>
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1.5 leading-relaxed">
                <div>1. 解散后，该队伍对应的报名数据将在“我的报名”（含“我发起的”及“我参与的”）中直接删除，不再显示；</div>
                <div>2. 系统将向已邀请的队员和指导教师发送【队伍已解散】站内消息通知。</div>
              </div>
              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setDisbandConfirmOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDisbandConfirmOpen(false);
                    onDisbandTeam?.(existingTeam);
                  }}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  确认解散队伍
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 正式提交高校审核二次确认弹窗 */}
      {showSubmitConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm">
                <Lock className="w-4 h-4" />
                <span>确认正式提交高校审核</span>
              </div>
              <button
                type="button"
                onClick={() => setShowSubmitConfirmModal(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs sm:text-sm text-slate-700">
              <p className="font-bold text-slate-900 text-base">
                提交后作品将锁定并进入高校审核，确认提交？
              </p>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs text-slate-600">
                <div>
                  作品名称：<strong className="text-slate-900">{workTitle}</strong>
                </div>
                <div>
                  赛道与方向：
                  <strong className="text-[#0369A1]">
                    {trackType === '命题挑战赛'
                      ? `命题挑战赛 - ${propositionDirection}`
                      : '自由作品赛'}
                  </strong>
                </div>
                <div>
                  生成版本号：
                  <strong className="text-[#0284C7] font-mono-num">
                    V{(existingTeam?.versions?.length || 0) + 1}.0
                  </strong>
                  （共 {attachments.length} 份附件）
                </div>
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/80">
                  确认提交后将生成唯一<strong>作品提交编号、提交时间戳与电子回执</strong>；除高校审核驳回可修改重提外，其余阶段作品将锁定不可改动。
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirmModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  取消再检查
                </button>
                <button
                  type="button"
                  disabled={isAttachmentSecurityBlocked}
                  onClick={handleConfirmOfficialSubmit}
                  className={`px-5 py-2 rounded-lg text-xs font-bold ${
                    isAttachmentSecurityBlocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-[#0284C7] hover:bg-[#0369A1] text-white cursor-pointer'
                  }`}
                >
                  确认提交并锁定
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
    </main>
  );
};
