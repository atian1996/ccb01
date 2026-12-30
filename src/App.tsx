import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Shield,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Bell,
  User,
  LogOut,
  FileText,
  Award,
  HelpCircle,
  Phone,
  Mail,
  MapPin,
  Search,
  Play,
  CheckCircle2,
  Calendar,
  Building2,
  GraduationCap,
  ExternalLink,
  X,
  Download,
  ArrowRight,
  Sparkles,
  BookOpen,
  AlertTriangle,
  Terminal,
  LayoutDashboard,
  Trophy,
  Volume2,
  Newspaper,
  Film,
  MessageSquare,
  CreditCard,
  Landmark,
  Check,
  Eye,
} from 'lucide-react';
import {
  BANNER_SLIDES,
  BANNER_POSTER_1,
  COMPETITION_TRACKS,
  NOTICE_ITEMS,
  NEWS_ITEMS,
  MOMENT_ITEMS,
  FAQ_ITEMS,
  UNIVERSITY_PARTNERS,
  LEADERSHIP_ORGS,
  INITIAL_COMPETITION_CATALOG,
  INITIAL_HOME_BANNERS,
  INITIAL_RECOMMENDED_COMP_IDS,
  INITIAL_DIVISIONS,
  DEFAULT_NEWS_COVER_SVG,
  HELP_CENTER_MARKDOWN_DOC,
  type CompetitionCatalogItem,
  computeCompetitionStatus,
  getCompetitionStatusLabel,
  type CompetitionTrack,
  type NoticeItem,
  type RegistrationSubmission,
  type LeadershipOrg,
  type HomeBannerConfig,
  type DivisionRecord,
} from './data/competitionData';
import {
  INITIAL_CERTIFICATE_TEMPLATES,
  INITIAL_MANAGED_CERTIFICATES,
  INITIAL_CERT_QUERY_LOGS,
  getNowDateTimeStr,
  type CertificateTemplate,
  type ManagedCertificateRecord,
  type CertQueryAuditLog,
} from './data/certificateData';
import { INITIAL_AUDIT_LOGS, maskSensitiveAuditText } from './data/auditLogData';
import {
  INITIAL_MAIL_TEMPLATES,
  INITIAL_MAIL_QUEUE,
  matchMailTemplateCodeFromNotification,
  createAutoEnqueuedMailRecord,
  type MailTemplateItem,
  type MailQueueRecord,
} from './data/mailNotificationData';
import {
  FrontendCertificateVerifyPage,
} from './components/CertificateVerificationPortal';
import {
  UniversalCertificatePreviewModal,
  type UniversalCertificatePreviewData,
} from './components/UniversalCertificateModal';
import {
  TrackCoverIllustration,
  FeaturedNewsIllustration,
  CertificateTrophyIllustration,
  UniversityCrest,
} from './components/VisualArtwork';
import {
  StandaloneAuthPage,
  StandaloneUserCenterPage,
  INITIAL_PLATFORM_MESSAGES,
  type PlatformMessageItem,
  type AuditLogEntry,
  type UserProfileData,
} from './components/AuthAndUserCenter';
import {
  CompetitionDirectoryPage,
  CompetitionDetailPage,
  AdminDashboardPage,
} from './components/CatalogAndAdminPages';
import {
  TeamRegistrationFormPage,
  INITIAL_CAPTAIN_TEAMS,
  INITIAL_PARTICIPATED_TEAMS,
  PLATFORM_DIRECTORY_USERS,
  isTeamOwnedByUser,
  getEffectiveUserStatus,
  type CaptainTeamRecord,
  type ParticipatedTeamRecord,
  type PlatformDirectoryUser,
  type UserExtendedRole,
} from './components/TeamRegistrationSystem';
import {
  INITIAL_REGISTRATION_CONFIGS,
  type EventRegistrationConfig,
  type BackendAdminRoleType,
} from './components/AdminRegistrationManagement';
import { WorksRegistrationFormPage } from './components/WorksRegistrationFormPage';
import {
  INITIAL_WORKS_REGISTRATION_CONFIGS,
  INITIAL_WORKS_TEAMS,
  INITIAL_WORKS_PROMOTION_BATCHES,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
  type WorksSchoolPromotionBatch,
} from './data/worksCompetitionData';
import {
  INITIAL_INSTITUTIONS,
  INITIAL_MANAGED_NEWS,
  INITIAL_MANAGED_MOMENTS,
  INITIAL_MANAGED_NOTICES,
  INITIAL_VERIFICATION_RECORDS,
  type InstitutionRecord,
  type ManagedNewsItem,
  type ManagedMomentItem,
  type ManagedNoticeItem,
  type VerificationApplicationRecord,
  FrontendNoticesPage,
  FrontendNoticeDetailPage,
  FrontendHelpCenterPage,
  HelpMarkdownDocumentView,
  FrontendNewsPage,
  FrontendNewsDetailPage,
  FrontendMomentsPage,
  FrontendMomentDetailPage,
  GlobalSiteSearchModal,
} from './components/InstitutionAndContentManagement';
import { ExcellentWorksShowcasePage } from './components/ExcellentWorksPortal';
import {
  INITIAL_PAST_REVIEWS,
  INITIAL_EXCELLENT_WORKS,
  type PastReviewItem,
  type ExcellentWorkItem,
} from './data/excellentWorksData';
import {
  INITIAL_EXPERT_CERT_RECORDS,
  DEFAULT_USER_SCHOOL_EXPERT_STATE,
  DEFAULT_USER_COMPETITION_EXPERT_STATE,
  formatExpertAffiliation,
  validateExpertPortalAccess,
  resolveExpertProfileSnapshots,
  resolveExpertAuditRecords,
  type ExpertCertCategory,
  type ExpertCertApplicationRecord,
  type UserExpertCertState,
  type ExpertProfilePayload,
  type ExpertKeywordRow,
} from './data/expertAndReviewData';
import {
  INITIAL_SECRETARIAT_CERT_RECORDS,
  type SecretariatAdminCertRecord,
} from './components/AdminSecretariatVerificationManagement';

export default function App() {
  // --- Page Routing View State ('home' | 'directory' | 'competition-detail' | 'registration-form' | 'notices' | 'notice-detail' | 'news' | 'news-detail' | 'moments' | 'moment-detail' | 'excellent-works' | 'excellent-work-detail' | 'help' | 'auth' | 'user-center' | 'admin') ---
  const [currentView, setCurrentView] = useState<
    | 'home'
    | 'directory'
    | 'competition-detail'
    | 'registration-form'
    | 'notices'
    | 'notice-detail'
    | 'news'
    | 'news-detail'
    | 'moments'
    | 'moment-detail'
    | 'excellent-works'
    | 'excellent-work-detail'
    | 'help'
    | 'certificate-verify'
    | 'auth'
    | 'user-center'
    | 'admin'
  >('home');
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [userCenterInitialTab, setUserCenterInitialTab] = useState<
    'profile' | 'certification' | 'expert-cert' | 'registrations' | 'competitions' | 'messages'
  >('profile');

  // --- 后台【证书管理】全量证书台账、模板库、公开查询审计日志 & 扫码参数 ---
  const [managedCertificates, setManagedCertificates] = useState<ManagedCertificateRecord[]>(
    INITIAL_MANAGED_CERTIFICATES
  );
  const [certificateTemplates, setCertificateTemplates] = useState<CertificateTemplate[]>(
    INITIAL_CERTIFICATE_TEMPLATES
  );
  const [certQueryLogs, setCertQueryLogs] = useState<CertQueryAuditLog[]>(
    INITIAL_CERT_QUERY_LOGS
  );
  // --- 后台【通知管理】邮件模板与发送队列 ---
  const [mailTemplates, setMailTemplates] = useState<MailTemplateItem[]>(
    INITIAL_MAIL_TEMPLATES
  );
  const [mailQueue, setMailQueue] = useState<MailQueueRecord[]>(INITIAL_MAIL_QUEUE);
  const [qrVerifyParams, setQrVerifyParams] = useState<{ certNo: string; code: string } | null>(
    null
  );
  const certQueryTimestampsRef = useRef<number[]>([]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const certVerify = params.get('certVerify');
      const code = params.get('code') || '';
      if (certVerify) {
        setQrVerifyParams({ certNo: certVerify, code });
        setCurrentView('certificate-verify');
      }
    } catch {
      // ignore invalid URL search
    }
  }, []);

  // --- 后台【院校管理】、【内容管理 -> 通知公告 / 赛事新闻 / 赛事动态 / 往届回顾 / 优秀作品】、【认证管理】与前台实时共享状态 ---
  const [institutions, setInstitutions] = useState<InstitutionRecord[]>(INITIAL_INSTITUTIONS);
  const [platformUsers, setPlatformUsers] = useState<PlatformDirectoryUser[]>(
    PLATFORM_DIRECTORY_USERS
  );
  const [managedNotices, setManagedNotices] = useState<ManagedNoticeItem[]>(
    INITIAL_MANAGED_NOTICES
  );
  const [verificationRecords, setVerificationRecords] = useState<
    VerificationApplicationRecord[]
  >(INITIAL_VERIFICATION_RECORDS);
  const [secretariatCertRecords, setSecretariatCertRecords] = useState<
    SecretariatAdminCertRecord[]
  >(INITIAL_SECRETARIAT_CERT_RECORDS);
  const [expertCertRecords, setExpertCertRecords] = useState<ExpertCertApplicationRecord[]>(
    INITIAL_EXPERT_CERT_RECORDS
  );
  const [currentUserSchoolExpertState, setCurrentUserSchoolExpertState] =
    useState<UserExpertCertState>(DEFAULT_USER_SCHOOL_EXPERT_STATE);
  const [currentUserCompetitionExpertState, setCurrentUserCompetitionExpertState] =
    useState<UserExpertCertState>(DEFAULT_USER_COMPETITION_EXPERT_STATE);
  const [managedNews, setManagedNews] = useState<ManagedNewsItem[]>(INITIAL_MANAGED_NEWS);
  const [managedMoments, setManagedMoments] = useState<ManagedMomentItem[]>(
    INITIAL_MANAGED_MOMENTS
  );
  const [pastReviews, setPastReviews] = useState<PastReviewItem[]>(INITIAL_PAST_REVIEWS);
  const [excellentWorks, setExcellentWorks] = useState<ExcellentWorkItem[]>(
    INITIAL_EXCELLENT_WORKS
  );
  const [excellentWorkYearFilter, setExcellentWorkYearFilter] = useState<string>('all');
  const [selectedExcellentWorkId, setSelectedExcellentWorkId] = useState<string | null>(null);
  const [pastReviewAutoScroll, setPastReviewAutoScroll] = useState<boolean>(true);
  const pastReviewScrollRef = useRef<HTMLDivElement | null>(null);
  const [activePastReviewModal, setActivePastReviewModal] = useState<PastReviewItem | null>(null);
  const [initialSelectedNoticeId, setInitialSelectedNoticeId] = useState<string | null>(null);
  const [initialSelectedNewsId, setInitialSelectedNewsId] = useState<string | null>(null);
  const [initialSelectedMomentId, setInitialSelectedMomentId] = useState<string | null>(null);
  const [globalSearchOpen, setGlobalSearchOpen] = useState<boolean>(false);

  const sortedPastReviews = useMemo(
    () =>
      pastReviews
        .filter((item) => item.publishStatus !== 'unpublished')
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [pastReviews]
  );

  const handleOpenPastReview = (review: PastReviewItem) => {
    setActivePastReviewModal(review);
  };

  const handleSlidePastReviews = (direction: 'left' | 'right') => {
    const el = pastReviewScrollRef.current;
    if (!el) return;
    const step = Math.max(300, el.clientWidth * 0.72);
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  // 前台展示的已发布通知公告列表（按置顶优先、发布日期倒序）
  const publishedNotices = useMemo<NoticeItem[]>(() => {
    return [...managedNotices]
      .filter((n) => n.publishStatus === 'published')
      .sort((a, b) => {
        if (Boolean(b.isPinned) !== Boolean(a.isPinned)) {
          return Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
        }
        return b.fullDate.localeCompare(a.fullDate);
      });
  }, [managedNotices]);

  // 合并后台管理的新闻/动态与首页静态精选条目，使首页点击任意条目也可无缝进入二级详情页
  const allFrontendNews = useMemo<ManagedNewsItem[]>(() => {
    const existingIds = new Set(managedNews.map((n) => n.id));
    const homeFallback: ManagedNewsItem[] = NEWS_ITEMS.filter((n) => !existingIds.has(n.id)).map(
      (n) => ({
        id: n.id,
        title: n.title,
        tags: [],
        coverImage: n.isFeaturedCover
          ? 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=960&q=80'
          : DEFAULT_NEWS_COVER_SVG,
        summary: n.summary,
        source: n.source,
        content: n.content.join('\n\n'),
        publishStatus: 'published',
        publishTime: `${n.date} 10:00`,
        isPinned: n.isFeaturedCover,
        viewsCount: 9680,
      })
    );
    return [...managedNews, ...homeFallback];
  }, [managedNews]);

  const allFrontendMoments = useMemo<ManagedMomentItem[]>(() => {
    const existingIds = new Set(managedMoments.map((m) => m.id));
    const coverPool = [
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1591115765373-5207764f72e7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80',
    ];
    const homeFallback: ManagedMomentItem[] = MOMENT_ITEMS.filter(
      (m) => !existingIds.has(m.id)
    ).map((m, idx) => ({
      id: m.id,
      title: m.title,
      category: m.category,
      mediaType: m.mediaType,
      coverImage: coverPool[idx % coverPool.length],
      summary: m.summary,
      source: m.authorOrTeam,
      content: m.content.join('\n\n'),
      videoUrl:
        m.mediaType === 'video'
          ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
          : undefined,
      videoDuration: m.duration || (m.mediaType === 'video' ? '04:28' : undefined),
      videoHighlights: m.videoHighlights,
      publishStatus: 'published',
      publishTime: `${m.date} 14:00`,
      isPinned: false,
      viewsCount: 8420,
    }));
    return [...managedMoments, ...homeFallback];
  }, [managedMoments]);

  const enabledSchoolNames = useMemo(
    () => institutions.filter((inst) => inst.platformStatus === 'enabled').map((inst) => inst.name),
    [institutions]
  );

  // --- 赛事目录、后台赛事管理与【报名管理】配置共享状态 ---
  const [competitions, setCompetitions] = useState<CompetitionCatalogItem[]>(
    INITIAL_COMPETITION_CATALOG
  );
  const [registrationConfigs, setRegistrationConfigs] = useState<EventRegistrationConfig[]>(
    INITIAL_REGISTRATION_CONFIGS
  );
  const [worksConfigs, setWorksConfigs] = useState<WorksRegistrationConfig[]>(
    INITIAL_WORKS_REGISTRATION_CONFIGS
  );
  const [worksTeams, setWorksTeams] = useState<WorksTeamRecord[]>(INITIAL_WORKS_TEAMS);
  const [worksPromotionBatches, setWorksPromotionBatches] = useState<
    WorksSchoolPromotionBatch[]
  >(INITIAL_WORKS_PROMOTION_BATCHES);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>(
    INITIAL_COMPETITION_CATALOG[0].id
  );

  // --- 报名表填写页 & 我的报名（队长视角 + 队员/老师视角）状态 ---
  const [captainTeams, setCaptainTeams] = useState<CaptainTeamRecord[]>(INITIAL_CAPTAIN_TEAMS);
  const [participatedTeams, setParticipatedTeams] = useState<ParticipatedTeamRecord[]>(
    INITIAL_PARTICIPATED_TEAMS
  );
  const [regInitialSubTrack, setRegInitialSubTrack] = useState<string | undefined>(undefined);
  const [editingDraftTeam, setEditingDraftTeam] = useState<CaptainTeamRecord | null>(null);
  const [editingWorksTeam, setEditingWorksTeam] = useState<WorksTeamRecord | null>(null);
  const [userCenterRegCategoryTab, setUserCenterRegCategoryTab] = useState<'defense' | 'works'>(
    'defense'
  );

  // --- Auth & User Profile State（平台默认打开后为已登录状态） ---
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<UserProfileData>({
    username: 'linyuanhang',
    name: '林远航',
    idCard: '110108200305162819',
    role: 'student',
    roleLabel: '参赛学生',
    university: '北京航空航天大学',
    educationLevel: '本科',
    majorOrDept: '网络空间安全',
    enrollmentDate: '2024-09',
    graduationDate: '2028-06',
    studentId: 'BY2406118',
    email: 'linyuanhang@buaa.edu.cn',
    phone: '13810246921',
    isVerified: true,
    realNameStatus: 'verified',
    realNameVerifiedAt: '2026-10-15 10:00:00',
    identityType: 'student',
    academicStatus: 'verified',
    academicVerifiedAt: '2026-10-15',
    lastLoginIp: '202.112.128.45',
    lastLoginLocation: '北京市海淀区',
    currentLoginIp: '202.112.128.45',
    currentLoginLocation: '北京市海淀区',
  });

  // 前台个人中心修改资料或完成实名/学生/教师认证时，实时同步回写全平台用户总表 platformUsers
  const handleUpdateCurrentUser = (updated: UserProfileData) => {
    const prevUsername = currentUser.username;
    const prevPhone = currentUser.phone;
    const prevEmail = currentUser.email;
    setCurrentUser(updated);
    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (
          (u.username || '').toLowerCase() === prevUsername.toLowerCase() ||
          (prevPhone && u.phone === prevPhone) ||
          (prevEmail && u.email.toLowerCase() === prevEmail.toLowerCase())
        ) {
          const nextIdentity = updated.identityType || u.identityType || 'student';
          const isRealVerified = updated.realNameStatus === 'verified';
          const isAcadVerified = updated.academicStatus === 'verified';
          const nextBaseRole = isAcadVerified
            ? nextIdentity === 'teacher'
              ? '教师'
              : '学生'
            : u.baseRole || '普通用户';
          return {
            ...u,
            username: updated.username,
            realName: isRealVerified ? updated.name : u.realName,
            name: isRealVerified && updated.name ? updated.name : updated.username,
            phone: updated.phone,
            email: updated.email,
            university: updated.university || u.university,
            educationLevel: updated.educationLevel || u.educationLevel,
            majorOrDept: updated.majorOrDept || u.majorOrDept,
            enrollmentDate: updated.enrollmentDate || u.enrollmentDate,
            graduationDate: updated.graduationDate || u.graduationDate,
            identityType: nextIdentity,
            baseRole: nextBaseRole,
            isRealNameVerified: isRealVerified,
            isAcademicOrTeacherVerified: isAcadVerified,
          };
        }
        return u;
      })
    );
  };

  // 后台【用户管理】修改当前登录用户信息、停用或删除账号时，实时联动前台登录态与个人资料
  useEffect(() => {
    if (!isLoggedIn) return;
    const matched = platformUsers.find(
      (u) => (u.username || '').toLowerCase() === currentUser.username.toLowerCase()
    );
    if (!matched) return;
    if (matched.isDeleted || getEffectiveUserStatus(matched) === '停用') {
      setIsLoggedIn(false);
      if (currentView === 'user-center' || currentView === 'registration-form') {
        setCurrentView('home');
      }
      return;
    }
    const nextRealNameStatus = matched.isRealNameVerified ? 'verified' : 'unverified';
    const nextRealName =
      matched.isRealNameVerified && matched.realName && matched.realName !== '-'
        ? matched.realName
        : '';
    const nextIdCard = matched.isRealNameVerified ? matched.idNumber || '' : '';
    const nextVerified = Boolean(
      matched.isRealNameVerified && matched.isAcademicOrTeacherVerified
    );
    if (
      matched.phone !== currentUser.phone ||
      matched.email !== currentUser.email ||
      (matched.university && matched.university !== currentUser.university) ||
      nextRealNameStatus !== currentUser.realNameStatus ||
      nextRealName !== currentUser.name ||
      nextIdCard !== currentUser.idCard ||
      nextVerified !== currentUser.isVerified
    ) {
      setCurrentUser((prev) => ({
        ...prev,
        name: nextRealName,
        idCard: nextIdCard,
        realNameStatus: nextRealNameStatus,
        isVerified: nextVerified,
        phone: matched.phone,
        email: matched.email,
        university: matched.university || prev.university,
      }));
    }
  }, [
    platformUsers,
    isLoggedIn,
    currentUser.username,
    currentUser.phone,
    currentUser.email,
    currentUser.university,
    currentUser.name,
    currentUser.idCard,
    currentUser.realNameStatus,
    currentUser.isVerified,
    currentView,
  ]);

  // 指标2：历史密码记录库（用于找回密码时校验新密码不能与原密码及最近N次历史密码相同）
  const [passwordHistory, setPasswordHistory] = useState<string[]>([
    'Sec2026Pass',
    'XxCup2025Abc',
    'Buaa2024Sec',
  ]);

  // 指标20：全站只读审计日志库（含10类行为与多角色历史记录，不可篡改/删除）
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  const handleAddAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'time'>) => {
    const now = new Date();
    const timeStr = `2026-10-28 ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setAuditLogs((prev) => {
      const nextSeq = String(prev.length + 1).padStart(4, '0');
      const sanitizedEntry: AuditLogEntry = {
        ...entry,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        logNo: entry.logNo || `AUD-20261028-${nextSeq}`,
        time: timeStr,
        detail: entry.detail ? maskSensitiveAuditText(entry.detail) : entry.detail,
        failureReason: entry.failureReason
          ? maskSensitiveAuditText(entry.failureReason)
          : entry.failureReason,
      };
      return [sanitizedEntry, ...prev];
    });
  };

  // 指标2：异地登录站内弹窗提醒状态
  const [abnormalLocationModal, setAbnormalLocationModal] = useState<{
    lastIp: string;
    lastLoc: string;
    currIp: string;
    currLoc: string;
    email: string;
  } | null>(null);

  // 1、未登录时点击“立即报名”的拦截弹窗与登录成功后返回赛事详情页标记
  const [unloggedInterceptModal, setUnloggedInterceptModal] = useState<{
    competitionId: string;
    competitionTitle: string;
  } | null>(null);
  const [postLoginRedirectView, setPostLoginRedirectView] = useState<'competition-detail' | null>(
    null
  );
  // 5、教师误点“立即报名”的拦截弹窗
  const [teacherInterceptModal, setTeacherInterceptModal] = useState<{
    competitionId: string;
    competitionTitle: string;
  } | null>(null);
  // 6、学生认证未完成（未实名、未申请、审核中、已驳回）时点击“立即报名”的拦截弹窗
  const [unverifiedInterceptModal, setUnverifiedInterceptModal] = useState<CompetitionTrack | null>(null);
  // 7、学生已有报名队伍 -> 弹窗提示已有队伍，并提供【取消】【前往我的报名】按钮
  const [existingTeamInterceptModal, setExistingTeamInterceptModal] = useState<{
    competitionId: string;
    competitionTitle: string;
    teamName: string;
    roleDesc: string;
    selectedSubTrackName?: string;
  } | null>(null);

  const [notifications, setNotifications] = useState<PlatformMessageItem[]>(
    INITIAL_PLATFORM_MESSAGES
  );

  // 消息卡片/顶部铃铛快捷点击【同意】加入队伍时的认证状态拦截弹窗
  const [inviteVerifyInterceptModal, setInviteVerifyInterceptModal] = useState<{
    open: boolean;
    teamLabel: string;
  } | null>(null);

  // 专家进入评审后台时的认证与关键词准入校验拦截弹窗
  const [expertBackendInterceptModal, setExpertBackendInterceptModal] = useState<{
    reason: string;
  } | null>(null);
  const [initialAdminRoleOverride, setInitialAdminRoleOverride] =
    useState<BackendAdminRoleType | null>(null);

  // 消息快捷操作成功反馈浮层
  const [msgActionToast, setMsgActionToast] = useState<string | null>(null);

  useEffect(() => {
    if (!msgActionToast) return;
    const t = setTimeout(() => setMsgActionToast(null), 3200);
    return () => clearTimeout(t);
  }, [msgActionToast]);

  const handleEnterBackendFromFrontend = (preferredExpertType?: ExpertCertCategory) => {
    if (preferredExpertType) {
      const check = validateExpertPortalAccess({
        expertType: preferredExpertType,
        username: currentUser.username,
        phone: currentUser.phone,
        schoolExpertCertState: currentUserSchoolExpertState,
        competitionExpertCertState: currentUserCompetitionExpertState,
        expertCertRecords,
      });
      if (!check.ok) {
        setExpertBackendInterceptModal({
          reason:
            check.reason ||
            '必须先通过专家认证审核且至少填写一组完整关键词才能进入评审后台。',
        });
        return;
      }
      setInitialAdminRoleOverride(
        preferredExpertType === 'school' ? 'school_expert' : 'competition_expert'
      );
      setCurrentView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const matchedPlatformUser = platformUsers.find(
      (u) => !u.isDeleted && (u.username || '').toLowerCase() === (currentUser.username || '').toLowerCase()
    );
    const hasMgmtRole =
      currentUser.username === 'admin' ||
      String(matchedPlatformUser?.baseRole) === '超级管理员' ||
      matchedPlatformUser?.extendedRoles?.includes('高校管理员') ||
      matchedPlatformUser?.extendedRoles?.includes('秘书处') ||
      matchedPlatformUser?.tags?.includes('高校管理员') ||
      matchedPlatformUser?.tags?.includes('秘书处管理员');
    const isExpertOnlyUser =
      !hasMgmtRole &&
      (matchedPlatformUser?.extendedRoles?.includes('高校专家') ||
        matchedPlatformUser?.extendedRoles?.includes('大赛专家') ||
        matchedPlatformUser?.tags?.includes('高校专家') ||
        matchedPlatformUser?.tags?.includes('大赛专家'));

    if (isExpertOnlyUser) {
      const schoolCheck = validateExpertPortalAccess({
        expertType: 'school',
        username: currentUser.username,
        phone: currentUser.phone,
        schoolExpertCertState: currentUserSchoolExpertState,
        competitionExpertCertState: currentUserCompetitionExpertState,
        expertCertRecords,
      });
      const compCheck = validateExpertPortalAccess({
        expertType: 'competition',
        username: currentUser.username,
        phone: currentUser.phone,
        schoolExpertCertState: currentUserSchoolExpertState,
        competitionExpertCertState: currentUserCompetitionExpertState,
        expertCertRecords,
      });
      if (!schoolCheck.ok && !compCheck.ok) {
        const disabledReason =
          (schoolCheck.reason?.includes('停用') ? schoolCheck.reason : '') ||
          (compCheck.reason?.includes('停用') ? compCheck.reason : '');
        setExpertBackendInterceptModal({
          reason:
            disabledReason ||
            '当前账号持有【专家】身份，须先在前台【个人中心 → 专家认证】通过高校专家或大赛专家审核，并至少填写一组完整的专家关键词后方可进入评审后台。',
        });
        return;
      }
      setInitialAdminRoleOverride(
        schoolCheck.ok ? 'school_expert' : 'competition_expert'
      );
    } else {
      setInitialAdminRoleOverride(null);
    }

    setCurrentView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 快捷操作拦截 + 数据状态同步：在消息卡片或铃铛悬浮框中直接点击【同意】加入队伍
  const handleAcceptInviteFromMessage = (msg: PlatformMessageItem) => {
    // 1. 后台校验该用户的实名与学籍/教师认证状态
    if (
      !currentUser.isVerified ||
      currentUser.realNameStatus !== 'verified' ||
      currentUser.academicStatus !== 'verified'
    ) {
      setInviteVerifyInterceptModal({
        open: true,
        teamLabel: msg.inviteTeamPayload?.teamName || msg.title,
      });
      return;
    }

    // 2. 认证通过 -> 更新消息状态为“已同意”并标记已读
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === msg.id
          ? { ...item, inviteStatus: 'accepted', unread: false }
          : item
      )
    );

    // 3. 在“我的报名 - 我参与的队伍”中立刻同步出现该队伍（或更新状态为 joined）
    setParticipatedTeams((prev) => {
      if (msg.relatedParticipatedTeamId) {
        const exists = prev.some((p) => p.id === msg.relatedParticipatedTeamId);
        if (exists) {
          return prev.map((p) =>
            p.id === msg.relatedParticipatedTeamId ? { ...p, status: 'joined' } : p
          );
        }
      }
      if (msg.inviteTeamPayload) {
        return [{ ...msg.inviteTeamPayload, status: 'joined' }, ...prev];
      }
      return prev;
    });

    setMsgActionToast(
      `已同意入队邀请！该队伍已同步至【个人中心 -> 我的报名 -> 我参与的队伍】`
    );
  };

  // 在消息卡片或铃铛悬浮框中点击【拒绝】加入队伍
  const handleRejectInviteFromMessage = (msg: PlatformMessageItem) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === msg.id
          ? { ...item, inviteStatus: 'rejected', unread: false }
          : item
      )
    );

    if (msg.relatedParticipatedTeamId) {
      setParticipatedTeams((prev) =>
        prev.map((p) =>
          p.id === msg.relatedParticipatedTeamId
            ? { ...p, status: 'declined', declineReason: '在我的消息中拒绝邀请' }
            : p
        )
      );
    }

    setMsgActionToast('已拒绝该组队邀请，状态已同步更新');
  };

  // 当用户在“我的报名 - 我参与的队伍”中同意或拒绝邀请时，反向同步更新“我的消息”状态
  const handleUpdateParticipatedTeamsSync = (nextTeams: ParticipatedTeamRecord[]) => {
    setParticipatedTeams(nextTeams);
    setNotifications((prev) =>
      prev.map((msg) => {
        if (!msg.relatedParticipatedTeamId) return msg;
        const matchedTeam = nextTeams.find((t) => t.id === msg.relatedParticipatedTeamId);
        if (!matchedTeam) return msg;
        if (matchedTeam.status === 'joined' && msg.inviteStatus !== 'accepted') {
          return { ...msg, inviteStatus: 'accepted', unread: false };
        }
        if (matchedTeam.status === 'declined' && msg.inviteStatus !== 'rejected') {
          return { ...msg, inviteStatus: 'rejected', unread: false };
        }
        return msg;
      })
    );
  };

  const [myRegistrations, setMyRegistrations] = useState<RegistrationSubmission[]>([
    {
      id: 'reg-init-1',
      trackId: 'track-ai-2026',
      trackTitle: '2026“XX杯”全国网数智安全大赛 · 大模型与人工智能安全先导赛',
      teamName: '北航智盾先锋队',
      university: '北京航空航天大学',
      captainName: '林远航',
      studentId: 'BY2406118',
      phone: '13810246921',
      email: 'linyuanhang@buaa.edu.cn',
      memberCount: 3,
      advisorName: '赵振宇 教授',
      submittedAt: '2026-06-12 14:30',
      status: '已通过初审',
    },
  ]);

  // --- Header Dropdown States ---
  const [helpDropdownOpen, setHelpDropdownOpen] = useState(false);
  const [bellDropdownOpen, setBellDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  // --- Module 1: Banner Carousel State & Homepage Config State ---
  const [homeBanners, setHomeBanners] = useState<HomeBannerConfig[]>(INITIAL_HOME_BANNERS);
  const [recommendedCompIds, setRecommendedCompIds] = useState<string[]>(
    INITIAL_RECOMMENDED_COMP_IDS
  );
  const [divisions, setDivisions] = useState<DivisionRecord[]>(INITIAL_DIVISIONS);
  const [helpCenterContent, setHelpCenterContent] = useState<string>(HELP_CENTER_MARKDOWN_DOC);

  const activeHomeBanners = useMemo(() => {
    const enabled = [...homeBanners]
      .filter((b) => b.isEnabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return enabled.length > 0 ? enabled : homeBanners;
  }, [homeBanners]);

  const homeRecommendedCompetitions = useMemo(() => {
    const picked: CompetitionCatalogItem[] = [];
    recommendedCompIds.forEach((cid) => {
      const found = competitions.find((c) => c.id === cid && c.isPublic !== false);
      if (found && !picked.some((p) => p.id === found.id)) {
        picked.push(found);
      }
    });
    if (picked.length < 3) {
      competitions
        .filter((c) => c.isPublic !== false)
        .forEach((c) => {
          if (picked.length < 3 && !picked.some((p) => p.id === c.id)) {
            picked.push(c);
          }
        });
    }
    return picked.slice(0, 3);
  }, [competitions, recommendedCompIds]);

  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);

  useEffect(() => {
    if (currentBannerIdx >= activeHomeBanners.length) {
      setCurrentBannerIdx(0);
    }
  }, [activeHomeBanners.length, currentBannerIdx]);

  useEffect(() => {
    if (bannerPaused || activeHomeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentBannerIdx((prev) => (prev + 1) % activeHomeBanners.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [bannerPaused, activeHomeBanners.length]);

  // --- Module 4: 首页赛事动态（与赛事动态页排序一致：置顶优先、发布时间倒序，仅展示前 5 条） ---
  const publishedHomeMoments = useMemo(() => {
    const pub = managedMoments.filter((m) => m.publishStatus === 'published');
    return [...pub]
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.publishTime.localeCompare(a.publishTime);
      })
      .slice(0, 5)
      .map((m) => ({
        id: m.id,
        title: m.title,
        coverImage: m.coverImage,
        isPinned: Boolean(m.isPinned),
        hasVideo: Boolean(m.videoUrl || m.mediaType === 'video'),
        date: m.publishTime.split(' ')[0] || m.publishTime,
      }));
  }, [managedMoments]);

  // --- Module 5: FAQ Accordion & Certificate Query State ---
  const [openFaqId, setOpenFaqId] = useState<string>('');
  const [certNumber, setCertNumber] = useState<string>('');
  const [certRecipientName, setCertRecipientName] = useState<string>('');
  const [certQueryError, setCertQueryError] = useState<string | null>(null);
  const [certSearchResult, setCertSearchResult] = useState<{
    searched: boolean;
    query: string;
    result: 'valid' | 'voided' | 'not_found' | 'rate_limited';
    message?: string;
    records: ManagedCertificateRecord[];
  } | null>(null);
  const [previewCertModalData, setPreviewCertModalData] =
    useState<UniversalCertificatePreviewData | null>(null);

  // --- Active Modals State ---
  const [allUniversitiesModalOpen, setAllUniversitiesModalOpen] = useState(false);
  const [selectedOrgModal, setSelectedOrgModal] = useState<LeadershipOrg | null>(null);

  // --- Handlers ---
  const scrollToSection = (elementId: string) => {
    setHelpDropdownOpen(false);
    if (currentView !== 'home') {
      setCurrentView('home');
      setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return;
    }
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // 点击赛事卡片或Banner进入对应赛事详情页（二级页面）
  const handleNavigateToTrackDetail = (track: CompetitionTrack) => {
    const matchedComp =
      competitions.find((c) => c.id === track.catalogId) ||
      competitions.find((c) => c.title.includes(track.title) || track.title.includes(c.title)) ||
      competitions[0];
    setSelectedCompetitionId(matchedComp.id);
    setCurrentView('competition-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 在「赛事详情页」点击“立即报名”（仅报名在期限内可点击） -> 严格按7种用户情形方案执行：
  // 1、未登录 -> 弹窗提示去登录（登录成功后返回当前赛事详情页）
  // 5、教师误点报名 -> 弹窗提示仅支持学生创建队伍
  // 6、学生认证未完成（含未实名、未申请、审核中、已驳回） -> 弹窗提示前往用户认证
  // 7、学生已有报名队伍 -> 弹窗提示前往我的报名
  const handleCatalogCompetitionRegister = (
    comp: CompetitionCatalogItem,
    selectedSubTrackName?: string
  ) => {
    // 1、未登录 -> 弹窗提示：“您尚未登录，请先登录后再报名。”，操作：【稍后再说】/【去登录】
    if (!isLoggedIn) {
      setUnloggedInterceptModal({
        competitionId: comp.id,
        competitionTitle: comp.title,
      });
      return;
    }

    // 5、报名在期限内，教师误点报名
    const isCertifiedTeacher =
      (currentUser.identityType === 'teacher' &&
        currentUser.academicStatus === 'verified' &&
        currentUser.realNameStatus === 'verified') ||
      currentUser.role === 'teacher';
    if (isCertifiedTeacher) {
      setTeacherInterceptModal({
        competitionId: comp.id,
        competitionTitle: comp.title,
      });
      return;
    }

    // 6、报名在期限内，学生认证未完成（包含：未实名、未完成学生认证（未申请、审核中、已驳回））
    const isVerifiedStudent =
      currentUser.realNameStatus === 'verified' &&
      currentUser.identityType === 'student' &&
      currentUser.academicStatus === 'verified' &&
      currentUser.isVerified;
    if (!isVerifiedStudent) {
      const calcStatus = computeCompetitionStatus(comp.startDate, comp.endDate);
      const statusLabel = getCompetitionStatusLabel(calcStatus);
      setUnverifiedInterceptModal({
        id: comp.id,
        catalogId: comp.id,
        title: comp.title,
        category: comp.customTags.join(' · ') || '官方认证赛事',
        startDate: comp.startDate,
        endDate: comp.endDate,
        organizer: comp.organizer || '“XX杯”全国网数智安全大赛组委会',
        coOrganizer: '国家信息安全工程技术研究中心',
        status:
          calcStatus === 'ongoing'
            ? 'registering'
            : calcStatus === 'upcoming'
            ? 'upcoming'
            : 'ended',
        statusLabel,
        visualType: comp.coverTheme,
        prizePool: '¥ 500,000',
        teamSize: '1 - 4 人/队',
        targetGroup: '全国高等院校全日制在校学生',
        summary: comp.summary,
        schedule: [],
        requirements: [],
        registeredTeamsCount: 520,
      });
      return;
    }

    // 7、报名在期限内，学生已有报名队伍 -> 弹窗提示已有队伍，并提供【取消】【前往我的报名】按钮
    const isDefaultDemoStudent =
      currentUser.username === 'linyuanhang' || currentUser.name === '林远航';
    if (comp.competitionType === '作品赛') {
      const uname = (currentUser.username || '').toLowerCase();
      const ureal = currentUser.name || '';
      const uphone = currentUser.phone || '';
      const existingWorks = worksTeams.find(
        (t) =>
          t.competitionId === comp.id &&
          t.status !== 'disbanded' &&
          (t.captainUsername.toLowerCase() === uname ||
            t.captainName === ureal ||
            (Boolean(uphone) && t.captainPhone === uphone) ||
            t.members.some(
              (m) =>
                m.confirmStatus !== 'declined' &&
                (m.name === ureal || (Boolean(uphone) && m.phone === uphone))
            ))
      );
      if (existingWorks) {
        const isCap =
          existingWorks.captainUsername.toLowerCase() === uname ||
          existingWorks.captainName === ureal ||
          (Boolean(uphone) && existingWorks.captainPhone === uphone);
        setExistingTeamInterceptModal({
          competitionId: comp.id,
          competitionTitle: comp.title,
          teamName: existingWorks.teamName,
          roleDesc: isCap ? '队长（作品赛 - 我创建的队伍）' : '队员（作品赛 - 我参与的队伍）',
          selectedSubTrackName,
        });
        return;
      }
    } else {
      const existingAsCaptain = captainTeams.find(
        (t) => t.competitionId === comp.id && isTeamOwnedByUser(t, currentUser)
      );
      const existingAsMember = isDefaultDemoStudent
        ? participatedTeams.find(
            (p) =>
              p.competitionId === comp.id &&
              p.status !== 'declined' &&
              p.status !== 'pending_invite'
          )
        : undefined;
      if (existingAsCaptain || existingAsMember) {
        setExistingTeamInterceptModal({
          competitionId: comp.id,
          competitionTitle: comp.title,
          teamName: existingAsCaptain ? existingAsCaptain.teamName : existingAsMember!.teamName,
          roleDesc: existingAsCaptain ? '队长（我发起的队伍）' : existingAsMember!.myRoleInTeam,
          selectedSubTrackName,
        });
        return;
      }
    }

    // 全部通过 -> 进入“报名表单填写页”
    setSelectedCompetitionId(comp.id);
    setRegInitialSubTrack(selectedSubTrackName);
    setEditingDraftTeam(null);
    setEditingWorksTeam(null);
    setCurrentView('registration-form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBannerConfigAction = (banner: HomeBannerConfig) => {
    const rawTarget = (banner.targetValue || '').trim();
    if (!rawTarget) return;

    // 兼容标准 URL 中的站内赛事路由（如 https://xxcup.edu.cn/competitions/comp-2026-main）或直接赛事 ID
    const compMatch = rawTarget.match(/\/competitions\/([a-zA-Z0-9_-]+)/);
    const matchedCompId = compMatch ? compMatch[1] : banner.linkType === 'competition' ? rawTarget : null;
    if (matchedCompId) {
      const foundComp =
        competitions.find((c) => c.id === matchedCompId) || competitions[0];
      if (foundComp) {
        setSelectedCompetitionId(foundComp.id);
        setCurrentView('competition-detail');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    // 兼容标准 URL 中的站内栏目路由（如 https://xxcup.edu.cn/notices）或旧版 view 标识
    if (rawTarget === 'notices' || rawTarget.endsWith('/notices')) {
      setInitialSelectedNoticeId(null);
      setCurrentView('notices');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (rawTarget === 'news' || rawTarget.endsWith('/news')) {
      setInitialSelectedNewsId(null);
      setCurrentView('news');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (rawTarget === 'moments' || rawTarget.endsWith('/moments')) {
      setInitialSelectedMomentId(null);
      setCurrentView('moments');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (
      rawTarget === 'directory' ||
      rawTarget === 'competitions' ||
      rawTarget.endsWith('/directory') ||
      rawTarget.endsWith('/competitions')
    ) {
      setCurrentView('directory');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (rawTarget === 'help' || rawTarget.endsWith('/help')) {
      setCurrentView('help');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (rawTarget === 'utility-service-section' || rawTarget.endsWith('#utility-service-section')) {
      scrollToSection('utility-service-section');
      return;
    }
    if (rawTarget.startsWith('#')) {
      scrollToSection(rawTarget.slice(1));
      return;
    }

    // 统一标准外部 URL 跳转
    const a = document.createElement('a');
    a.href = rawTarget;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const handleTrackCertDownload = (cert: ManagedCertificateRecord) => {
    const now = getNowDateTimeStr();
    setManagedCertificates((prev) =>
      prev.map((c) =>
        c.id === cert.id
          ? {
              ...c,
              firstViewedAt: c.firstViewedAt || now,
              lastViewedAt: now,
              downloadCount: (c.downloadCount || 0) + 1,
            }
          : c
      )
    );
    setCertQueryLogs((prev) => [
      {
        id: `cql-dl-${Date.now()}`,
        queryTime: now,
        certNoInput: cert.certNo,
        identityInput: cert.recipientName,
        method: 'dual_match',
        result: 'valid',
        ip: currentUser.currentLoginIp || '114.242.18.66',
        matchedCertId: cert.id,
      },
      ...prev,
    ]);
  };

  const executePublicCertVerify = (params: {
    certNo: string;
    identity: string;
    verifyCode?: string;
    mode: 'dual_match' | 'qr_scan' | 'verify_code';
  }): {
    ok: boolean;
    error?: string;
    result?: 'valid' | 'voided' | 'not_found' | 'rate_limited';
    cert?: ManagedCertificateRecord;
  } => {
    const nowMs = Date.now();
    const nowStr = getNowDateTimeStr();
    const recent = certQueryTimestampsRef.current.filter((t) => nowMs - t < 60000);
    if (recent.length >= 10) {
      certQueryTimestampsRef.current = recent;
      setCertQueryLogs((prev) => [
        {
          id: `cql-rl-${nowMs}`,
          queryTime: nowStr,
          certNoInput: params.certNo,
          identityInput: params.identity,
          method: params.mode,
          result: 'rate_limited',
          ip: currentUser.currentLoginIp || '114.242.18.66',
        },
        ...prev,
      ]);
      return {
        ok: false,
        result: 'rate_limited',
        error: '查询过于频繁（60秒内最多查验10次），请稍后再试。',
      };
    }
    certQueryTimestampsRef.current = [...recent, nowMs];

    const noNorm = params.certNo.trim().toUpperCase();
    const idNorm = params.identity.trim().toLowerCase();
    const codeNorm = (params.verifyCode || '').trim().toUpperCase();

    const matched = managedCertificates.find((c) => {
      if (c.certNo.toUpperCase() !== noNorm) return false;
      if (!idNorm || params.mode === 'verify_code' || params.mode === 'qr_scan') {
        return !codeNorm || c.verifyCode.toUpperCase() === codeNorm;
      }
      // 核验页双因子匹配：证书编号 + 获奖对象名称（或完整证件号）
      const certIdCard = c.idCard?.trim().toLowerCase();
      return (
        c.recipientName.trim().toLowerCase() === idNorm ||
        (Boolean(certIdCard) && certIdCard === idNorm)
      );
    });

    if (!matched) {
      setCertQueryLogs((prev) => [
        {
          id: `cql-nf-${nowMs}`,
          queryTime: nowStr,
          certNoInput: params.certNo,
          identityInput: params.identity || params.verifyCode || '-',
          method: params.mode,
          result: 'not_found',
          ip: currentUser.currentLoginIp || '114.242.18.66',
        },
        ...prev,
      ]);
      return {
        ok: true,
        result: 'not_found',
        error: idNorm
          ? '未查询到匹配的证书记录，请核对证书编号与获奖对象名称是否一致'
          : '未查询到该证书编号对应的获奖记录，请核对证书编号是否准确',
      };
    }

    if (matched.status === 'voided') {
      setCertQueryLogs((prev) => [
        {
          id: `cql-vd-${nowMs}`,
          queryTime: nowStr,
          certNoInput: params.certNo,
          identityInput: params.identity || params.verifyCode || '-',
          method: params.mode,
          result: 'voided',
          ip: currentUser.currentLoginIp || '114.242.18.66',
          matchedCertId: matched.id,
        },
        ...prev,
      ]);
      return {
        ok: true,
        result: 'voided',
        cert: matched,
      };
    }

    // 待发放 & 已发送均属于有效证书：记录首次/最近查看时间（不自动变更发放主状态）
    const updatedCert: ManagedCertificateRecord = {
      ...matched,
      firstViewedAt: matched.firstViewedAt || nowStr,
      lastViewedAt: nowStr,
    };
    setManagedCertificates((prev) =>
      prev.map((c) => (c.id === matched.id ? updatedCert : c))
    );
    setCertQueryLogs((prev) => [
      {
        id: `cql-ok-${nowMs}`,
        queryTime: nowStr,
        certNoInput: params.certNo,
        identityInput: params.identity || params.verifyCode || '-',
        method: params.mode,
        result: 'valid',
        ip: currentUser.currentLoginIp || '114.242.18.66',
        matchedCertId: matched.id,
      },
      ...prev,
    ]);
    return {
      ok: true,
      result: 'valid',
      cert: updatedCert,
    };
  };

  const handleCertificateSearch = (
    e?: React.FormEvent,
    preset?: { certNo?: string; recipientName?: string }
  ) => {
    if (e) e.preventDefault();
    const noVal = (preset?.certNo !== undefined ? preset.certNo : certNumber).trim();
    const nameVal = (
      preset?.recipientName !== undefined ? preset.recipientName : certRecipientName
    ).trim();

    if (preset?.certNo !== undefined) {
      setCertNumber(preset.certNo);
    }
    if (preset?.recipientName !== undefined) {
      setCertRecipientName(preset.recipientName);
    }

    if (!noVal && !nameVal) {
      setCertQueryError('请输入证书编号和获奖对象名称');
      return;
    }
    if (!noVal) {
      setCertQueryError('请输入证书编号');
      return;
    }
    if (!nameVal) {
      setCertQueryError('请输入获奖对象名称（院校名称、队伍名称、学生或教师姓名）');
      return;
    }

    setCertQueryError(null);
    const res = executePublicCertVerify({
      certNo: noVal,
      identity: nameVal,
      mode: 'dual_match',
    });

    if (!res.ok && res.result === 'rate_limited') {
      setCertQueryError(res.error || '查询过于频繁，请稍后再试');
      return;
    }

    setCertSearchResult({
      searched: true,
      query: `${noVal} / ${nameVal}`,
      result: res.result || 'not_found',
      message: res.error,
      records: res.cert ? [res.cert] : [],
    });
  };

  const unreadCount = notifications.filter((n) => n.unread).length;
  const publishedHomeNews = useMemo(() => {
    const list = [...managedNews]
      .filter((n) => n.publishStatus === 'published')
      .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));
    return list.map((n) => ({
      id: n.id,
      title: n.title,
      summary: n.summary,
      source: n.source,
      date: n.publishTime.split(' ')[0] || n.publishTime,
      isFeaturedCover: n.isPinned,
    }));
  }, [managedNews]);
  const featuredNews =
    publishedHomeNews.find((n) => n.isFeaturedCover) || publishedHomeNews[0] || NEWS_ITEMS[0];
  const listNews = publishedHomeNews.filter((n) => n.id !== featuredNews.id).slice(0, 4);

  // =========================================================================
  // 独立页面路由 1：注册 / 登录 / 找回密码 独立页面
  // =========================================================================
  if (currentView === 'auth') {
    return (
      <StandaloneAuthPage
        initialTab={authInitialTab}
        onBackHome={() => {
          if (postLoginRedirectView === 'competition-detail') {
            setPostLoginRedirectView(null);
            setCurrentView('competition-detail');
          } else {
            setCurrentView('home');
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLoginSuccess={(user, redirectTarget, options) => {
          setCurrentUser(user);
          setIsLoggedIn(true);
          if (postLoginRedirectView === 'competition-detail') {
            setPostLoginRedirectView(null);
            setCurrentView('competition-detail');
          } else {
            if (redirectTarget === 'user-center') {
              setUserCenterInitialTab('profile');
            }
            setCurrentView(redirectTarget);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });

          if (options?.abnormalLocationAlert) {
            setAbnormalLocationModal({
              lastIp: user.lastLoginIp,
              lastLoc: user.lastLoginLocation,
              currIp: user.currentLoginIp,
              currLoc: user.currentLoginLocation,
              email: user.email,
            });
            setNotifications((prev) => [
              {
                id: `notif-loc-${Date.now()}`,
                title: '【安全告警】异地登录提醒',
                desc: `检测到您的账号于 ${user.currentLoginLocation} (${user.currentLoginIp}) 登录，与常用地(${user.lastLoginLocation})不符，已同步发送告警邮件。`,
                time: '刚刚',
                unread: true,
              },
              ...prev,
            ]);
          }
        }}
        auditLogs={auditLogs}
        onAddAuditLog={handleAddAuditLog}
        passwordHistory={passwordHistory}
        onAddPasswordHistory={(newPwd) =>
          setPasswordHistory((prev) => [newPwd, ...prev.filter((p) => p !== newPwd)].slice(0, 5))
        }
        platformUsers={platformUsers}
        onUpdatePlatformUsers={setPlatformUsers}
      />
    );
  }

  // =========================================================================
  // 独立页面路由 2：【运营管理后台】独立页面（左侧导航栏 + 赛事管理 + 报名管理 + 认证管理 + 内容管理 + 系统管理）
  // =========================================================================
  if (currentView === 'admin') {
    return (
      <AdminDashboardPage
        competitions={competitions}
        onUpdateCompetitions={(nextList) => setCompetitions(nextList)}
        registrationConfigs={registrationConfigs}
        onUpdateRegistrationConfigs={setRegistrationConfigs}
        captainTeams={captainTeams}
        onUpdateCaptainTeams={setCaptainTeams}
        worksConfigs={worksConfigs}
        onUpdateWorksConfigs={setWorksConfigs}
        worksTeams={worksTeams}
        onUpdateWorksTeams={setWorksTeams}
        worksPromotionBatches={worksPromotionBatches}
        onUpdateWorksPromotionBatches={setWorksPromotionBatches}
        institutions={institutions}
        onUpdateInstitutions={setInstitutions}
        platformUsers={platformUsers}
        onUpdatePlatformUsers={setPlatformUsers}
        managedNews={managedNews}
        onUpdateManagedNews={setManagedNews}
        managedMoments={managedMoments}
        onUpdateManagedMoments={setManagedMoments}
        managedNotices={managedNotices}
        onUpdateManagedNotices={setManagedNotices}
        homeBanners={homeBanners}
        onChangeHomeBanners={setHomeBanners}
        recommendedCompIds={recommendedCompIds}
        onChangeRecommendedCompIds={setRecommendedCompIds}
        pastReviews={pastReviews}
        onChangePastReviews={setPastReviews}
        excellentWorks={excellentWorks}
        onChangeExcellentWorks={setExcellentWorks}
        divisions={divisions}
        onChangeDivisions={setDivisions}
        helpCenterContent={helpCenterContent}
        onChangeHelpCenterContent={setHelpCenterContent}
        managedCertificates={managedCertificates}
        onUpdateManagedCertificates={setManagedCertificates}
        certificateTemplates={certificateTemplates}
        onUpdateCertificateTemplates={setCertificateTemplates}
        certQueryLogs={certQueryLogs}
        mailTemplates={mailTemplates}
        onUpdateMailTemplates={setMailTemplates}
        mailQueue={mailQueue}
        onUpdateMailQueue={setMailQueue}
        onSimulateQrVerify={(cert) => {
          executePublicCertVerify({
            certNo: cert.certNo,
            identity: cert.recipientName,
            verifyCode: cert.verifyCode,
            mode: 'qr_scan',
          });
          setQrVerifyParams({ certNo: cert.certNo, code: cert.verifyCode });
          setCurrentView('certificate-verify');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        verificationRecords={verificationRecords}
        onUpdateVerificationRecords={setVerificationRecords}
        secretariatCertRecords={secretariatCertRecords}
        onUpdateSecretariatCertRecords={setSecretariatCertRecords}
        onAddSecretariatSync={(record) => {
          setPlatformUsers((prev) =>
            prev.map((u) => {
              if ((u.username || '').toLowerCase() === record.username.toLowerCase()) {
                const existingRoles = u.extendedRoles || [];
                const nextRoles: UserExtendedRole[] = existingRoles.includes('秘书处')
                  ? existingRoles
                  : [...existingRoles, '秘书处'];
                const nextTags = Array.from(
                  new Set([...(u.tags || []), '秘书处', '秘书处管理员'])
                );
                return {
                  ...u,
                  extendedRoles: nextRoles,
                  tags: nextTags,
                };
              }
              return u;
            })
          );
          handleAddAuditLog({
            operator: record.creator || currentUser.username || 'admin',
            ip: currentUser.currentLoginIp,
            location: currentUser.currentLoginLocation,
            device: 'Windows 11 / Chrome 130.0',
            action: '新增秘书处管理员',
            result: '成功',
            detail: `账号：@${record.username}，姓名：${record.realName}，手机号：${record.phone}，邮箱：${record.email}`,
          });
        }}
        onDeleteSecretariatSync={(record) => {
          setPlatformUsers((prev) =>
            prev.map((u) => {
              if (
                (u.username || '').toLowerCase() === record.username.toLowerCase() &&
                u.id !== 'u-super-admin'
              ) {
                return {
                  ...u,
                  extendedRoles: (u.extendedRoles || []).filter((r) => r !== '秘书处'),
                  tags: (u.tags || []).filter((t) => t !== '秘书处' && t !== '秘书处管理员'),
                };
              }
              return u;
            })
          );
          handleAddAuditLog({
            operator: currentUser.username || 'admin',
            ip: currentUser.currentLoginIp,
            location: currentUser.currentLoginLocation,
            device: 'Windows 11 / Chrome 130.0',
            action: '删除秘书处管理员记录',
            result: '成功',
            detail: `账号：@${record.username}，姓名：${record.realName}`,
          });
        }}
        expertCertRecords={expertCertRecords}
        onUpdateExpertCertRecords={setExpertCertRecords}
        onApproveExpertCertSync={(record, isChangeApproval) => {
          const expType: ExpertCertCategory = record.expertType || 'competition';
          const expLabel = expType === 'school' ? '高校专家' : '大赛专家';
          setPlatformUsers((prev) =>
            prev.map((u) => {
              if (
                (u.username || '').toLowerCase() === record.username.toLowerCase() ||
                (record.phone && u.phone === record.phone)
              ) {
                const existingRoles = u.extendedRoles || [];
                const nextRoles: UserExtendedRole[] = existingRoles.includes(expLabel)
                  ? existingRoles
                  : [...existingRoles, expLabel];
                const nextTags = Array.from(new Set([...(u.tags || []), expLabel]));
                return {
                  ...u,
                  extendedRoles: nextRoles,
                  tags: nextTags,
                };
              }
              return u;
            })
          );
          if (
            (currentUser.username || '').toLowerCase() === record.username.toLowerCase() ||
            (record.phone && currentUser.phone === record.phone)
          ) {
            const updateState =
              expType === 'school'
                ? setCurrentUserSchoolExpertState
                : setCurrentUserCompetitionExpertState;
            updateState((prev) => ({
              ...prev,
              expertType: expType,
              status: 'verified',
              schoolOption: record.schoolOption,
              organization: record.organization,
              position: record.position,
              specialty: record.specialty,
              bio: record.bio,
              attachments: record.attachments,
              keywordRows: record.keywordRows,
              customKeywords: record.customKeywords,
              activeTasks: record.activeTasks,
              pendingChangeData: undefined,
              verifiedAt: record.reviewedAt || prev.verifiedAt || '2026-10-28 16:00:00',
              rejectReason: undefined,
              historicalSnapshots: record.historicalSnapshots,
            }));
          }
          setNotifications((prev) => [
            {
              id: `notif-expert-pass-${Date.now()}`,
              title: isChangeApproval
                ? `【${expLabel}资料变更通过】专家资料复核已生效`
                : `【${expLabel}认证通过】您已正式纳入${expType === 'school' ? '校内' : '大赛'}评审专家库`,
              desc: `您提交的【${formatExpertAffiliation(
                record.schoolOption,
                record.organization
              )} · ${record.specialty}】${expLabel}${
                isChangeApproval ? '资料变更' : '资质认证'
              }已审核通过并正式生效，可前往【个人中心 -> 专家认证】配置赛事关键词。`,
              time: '刚刚',
              unread: true,
              category: 'system',
              scenarioType: 'cert_result',
              actionType: 'go_cert',
            },
            ...prev,
          ]);
          handleAddAuditLog({
            operator: currentUser.username || 'admin',
            ip: currentUser.currentLoginIp,
            location: currentUser.currentLoginLocation,
            device: 'Windows 11 / Chrome 130.0',
            action: isChangeApproval ? `审核通过${expLabel}资料变更` : `审核通过${expLabel}认证申请`,
            result: '成功',
            detail: `${expLabel}：${record.realName} (${record.username})，单位：${formatExpertAffiliation(
              record.schoolOption,
              record.organization
            )}`,
          });
        }}
        onRejectExpertCertSync={(record, reason, isChangeReject) => {
          const expType: ExpertCertCategory = record.expertType || 'competition';
          const expLabel = expType === 'school' ? '高校专家' : '大赛专家';
          if (
            (currentUser.username || '').toLowerCase() === record.username.toLowerCase() ||
            (record.phone && currentUser.phone === record.phone)
          ) {
            const updateState =
              expType === 'school'
                ? setCurrentUserSchoolExpertState
                : setCurrentUserCompetitionExpertState;
            updateState((prev) =>
              isChangeReject
                ? {
                    ...prev,
                    expertType: expType,
                    status: 'verified',
                    schoolOption: record.schoolOption,
                    organization: record.organization,
                    position: record.position,
                    specialty: record.specialty,
                    bio: record.bio,
                    attachments: record.attachments,
                    keywordRows: record.keywordRows,
                    customKeywords: record.customKeywords,
                    activeTasks: record.activeTasks,
                    pendingChangeData: undefined,
                    rejectReason: reason,
                    historicalSnapshots: record.historicalSnapshots,
                  }
                : {
                    ...prev,
                    expertType: expType,
                    status: 'rejected',
                    pendingChangeData: undefined,
                    rejectReason: reason,
                  }
            );
          }
          setNotifications((prev) => [
            {
              id: `notif-expert-rej-${Date.now()}`,
              title: isChangeReject
                ? `【${expLabel}资料变更驳回】变更申请未通过复核`
                : `【${expLabel}认证驳回】认证申请未通过审核`,
              desc: isChangeReject
                ? `您提交的${expLabel}资料变更申请未通过复核，驳回原因：${reason}。您原已认证的专家资质继续有效，可前往【个人中心 -> 专家认证】查看详情。`
                : `您提交的${expLabel}认证申请未通过审核，驳回原因：${reason}。请前往【个人中心 -> 专家认证】查看详情。`,
              time: '刚刚',
              unread: true,
              category: 'system',
              scenarioType: 'cert_result',
              actionType: 'go_cert',
            },
            ...prev,
          ]);
          handleAddAuditLog({
            operator: currentUser.username || 'admin',
            ip: currentUser.currentLoginIp,
            location: currentUser.currentLoginLocation,
            device: 'Windows 11 / Chrome 130.0',
            action: isChangeReject ? `驳回${expLabel}资料变更` : `驳回${expLabel}认证申请`,
            result: '失败',
            detail: `${expLabel}：${record.realName} (${record.username})，驳回原因：${reason}`,
          });
        }}
        onEditExpertCertSync={(record) => {
          const expType: ExpertCertCategory = record.expertType || 'competition';
          const expLabel = expType === 'school' ? '高校专家' : '大赛专家';
          if (
            record.status === 'approved' &&
            ((currentUser.username || '').toLowerCase() === record.username.toLowerCase() ||
              (record.phone && currentUser.phone === record.phone))
          ) {
            const updateState =
              expType === 'school'
                ? setCurrentUserSchoolExpertState
                : setCurrentUserCompetitionExpertState;
            updateState((prev) => ({
              ...prev,
              expertType: expType,
              status: 'verified',
              schoolOption: record.schoolOption,
              organization: record.organization,
              position: record.position,
              specialty: record.specialty,
              bio: record.bio,
              attachments: record.attachments,
              keywordRows: record.keywordRows,
              customKeywords: record.customKeywords,
              pendingChangeData: undefined,
            }));
          }
          handleAddAuditLog({
            operator: currentUser.username || 'admin',
            ip: currentUser.currentLoginIp,
            location: currentUser.currentLoginLocation,
            device: 'Windows 11 / Chrome 130.0',
            action: `编辑${expLabel}基本信息`,
            result: '成功',
            detail: `${expLabel}：${record.realName} (${record.username})，单位：${formatExpertAffiliation(
              record.schoolOption,
              record.organization
            )}，专业领域：${record.specialty}`,
          });
        }}
        onDeleteExpertCertSync={(record) => {
          const expType: ExpertCertCategory = record.expertType || 'competition';
          const expLabel = expType === 'school' ? '高校专家' : '大赛专家';
          const hasOtherSameTypeApprovedCert = expertCertRecords.some(
            (r) =>
              r.id !== record.id &&
              (r.expertType || 'competition') === expType &&
              r.status === 'approved' &&
              ((r.username || '').toLowerCase() === record.username.toLowerCase() ||
                (record.phone && r.phone === record.phone))
          );
          if (!hasOtherSameTypeApprovedCert) {
            setPlatformUsers((prev) =>
              prev.map((u) => {
                if (
                  (u.username || '').toLowerCase() === record.username.toLowerCase() ||
                  (record.phone && u.phone === record.phone)
                ) {
                  return {
                    ...u,
                    extendedRoles: (u.extendedRoles || []).filter((r) => r !== expLabel),
                    tags: (u.tags || []).filter((t) => t !== expLabel),
                  };
                }
                return u;
              })
            );
          }
          if (
            (currentUser.username || '').toLowerCase() === record.username.toLowerCase() ||
            (record.phone && currentUser.phone === record.phone)
          ) {
            const updateState =
              expType === 'school'
                ? setCurrentUserSchoolExpertState
                : setCurrentUserCompetitionExpertState;
            updateState((prev) => ({
              ...prev,
              status: 'unverified',
              pendingChangeData: undefined,
              rejectReason: undefined,
              verifiedAt: undefined,
            }));
          }
          handleAddAuditLog({
            operator: currentUser.username || 'admin',
            ip: currentUser.currentLoginIp,
            location: currentUser.currentLoginLocation,
            device: 'Windows 11 / Chrome 130.0',
            action: `删除${expLabel}认证记录`,
            result: '成功',
            detail: `${expLabel}：${record.realName} (${record.username})，单位：${formatExpertAffiliation(
              record.schoolOption,
              record.organization
            )}`,
          });
        }}
        onApproveVerificationSync={(record) => {
          if (record.applicantType === 'univ_admin') {
            setPlatformUsers((prev) =>
              prev.map((u) => {
                if (
                  (u.username || '').toLowerCase() === record.username.toLowerCase() ||
                  (record.phone && u.phone === record.phone)
                ) {
                  const existingRoles = u.extendedRoles || [];
                  const nextRoles: UserExtendedRole[] = existingRoles.includes('高校管理员')
                    ? existingRoles
                    : [...existingRoles, '高校管理员'];
                  const nextTags = Array.from(new Set([...(u.tags || []), '高校管理员']));
                  return {
                    ...u,
                    extendedRoles: nextRoles,
                    tags: nextTags,
                  };
                }
                return u;
              })
            );
            if (
              (currentUser.username || '').toLowerCase() === record.username.toLowerCase() ||
              (record.phone && currentUser.phone === record.phone)
            ) {
              setCurrentUser((prev) => ({
                ...prev,
                univAdminStatus: 'verified',
                univAdminVerifiedAt: '2026-10-28 15:20:00',
                univAdminReviewer: record.reviewer || '组委会超级管理员',
                univAdminReviewedAt: '2026-10-28 15:20:00',
                univAdminRejectReason: undefined,
              }));
            }
            setNotifications((prev) => [
              {
                id: `notif-admin-pass-${Date.now()}`,
                title: '【认证通过】高校管理员认证审核已通过',
                desc: `恭喜您！您提交的【${record.university}】高校管理员资质认证已由大赛组委会审核通过，您已正式开通本校高校管理员工作台权限。`,
                time: '刚刚',
                unread: true,
              },
              ...prev,
            ]);
            handleAddAuditLog({
              operator: currentUser.username || 'admin',
              ip: currentUser.currentLoginIp,
              location: currentUser.currentLoginLocation,
              device: 'Windows 11 / Chrome 130.0',
              action: '审核通过高校管理员认证',
              result: '成功',
              detail: `申请人：${record.realName} (${record.username})，所属高校：${record.university}`,
            });
            return;
          }

          const nextBaseRole = record.applicantType === 'teacher' ? '教师' : '学生';
          const nextIdentity = record.applicantType === 'teacher' ? 'teacher' : 'student';
          setPlatformUsers((prev) =>
            prev.map((u) => {
              if (
                (u.username || '').toLowerCase() === record.username.toLowerCase() ||
                (record.phone && u.phone === record.phone)
              ) {
                return {
                  ...u,
                  university: record.university,
                  educationLevel:
                    record.educationLevel ||
                    (record.applicantType === 'student' ? record.levelOrTitle : u.educationLevel),
                  majorOrDept: record.majorOrDept,
                  enrollmentDate: record.enrollmentDate || u.enrollmentDate,
                  graduationDate: record.graduationDate || u.graduationDate,
                  identityType: nextIdentity,
                  baseRole: nextBaseRole,
                  isRealNameVerified: true,
                  isAcademicOrTeacherVerified: true,
                };
              }
              return u;
            })
          );
          if (
            (currentUser.username || '').toLowerCase() === record.username.toLowerCase() ||
            (record.phone && currentUser.phone === record.phone)
          ) {
            setCurrentUser((prev) => ({
              ...prev,
              role: nextIdentity,
              roleLabel: nextIdentity === 'teacher' ? '指导教师' : '参赛学生',
              identityType: nextIdentity,
              university: record.university,
              educationLevel:
                record.educationLevel ||
                (record.applicantType === 'student' ? record.levelOrTitle : prev.educationLevel),
              majorOrDept: record.majorOrDept,
              teacherMajor: record.teacherMajor || prev.teacherMajor,
              enrollmentDate: record.enrollmentDate || prev.enrollmentDate,
              graduationDate: record.graduationDate || prev.graduationDate,
              studentId: record.studentOrStaffId,
              academicStatus: 'verified',
              academicVerifiedAt: '2026-10-28',
              academicRejectReason: undefined,
              isVerified: prev.realNameStatus === 'verified',
            }));
          }
          setNotifications((prev) => [
            {
              id: `notif-verify-pass-${Date.now()}`,
              title: `【认证通过】${
                record.applicantType === 'student' ? '学生认证' : '指导教师资格认证'
              }审核已通过`,
              desc: `您提交的 ${record.university}（${record.majorOrDept}）认证信息已由管理员审核通过，认证状态已更新为【验证成功】。`,
              time: '刚刚',
              unread: true,
            },
            ...prev,
          ]);
          handleAddAuditLog({
            operator: currentUser.username || 'admin',
            ip: currentUser.currentLoginIp,
            location: currentUser.currentLoginLocation,
            device: 'Windows 11 / Chrome 130.0',
            action: `审核通过${record.applicantType === 'student' ? '学生认证' : '教师认证'}`,
            result: '成功',
            detail: `申请人：${record.realName} (${record.username})，所属高校：${record.university}`,
          });
        }}
        onRejectVerificationSync={(record, reason) => {
          if (record.applicantType === 'univ_admin') {
            if (
              (currentUser.username || '').toLowerCase() === record.username.toLowerCase() ||
              (record.phone && currentUser.phone === record.phone)
            ) {
              setCurrentUser((prev) => ({
                ...prev,
                univAdminStatus: 'rejected',
                univAdminRejectReason: reason,
                univAdminReviewer: record.reviewer || '组委会超级管理员',
                univAdminReviewedAt: '2026-10-28 15:25:00',
              }));
            }
            setNotifications((prev) => [
              {
                id: `notif-admin-rej-${Date.now()}`,
                title: '【认证驳回】高校管理员认证审核未通过',
                desc: `您提交的【${record.university}】高校管理员认证申请被驳回（原因：${reason}），请前往【个人中心 -> 用户认证】查看驳回原因并可重新申请认证。`,
                time: '刚刚',
                unread: true,
              },
              ...prev,
            ]);
            handleAddAuditLog({
              operator: currentUser.username || 'admin',
              ip: currentUser.currentLoginIp,
              location: currentUser.currentLoginLocation,
              device: 'Windows 11 / Chrome 130.0',
              action: '驳回高校管理员认证申请',
              result: '失败',
              detail: `申请人：${record.realName} (${record.username})，驳回原因：${reason}`,
            });
            return;
          }

          setPlatformUsers((prev) =>
            prev.map((u) => {
              if (
                (u.username || '').toLowerCase() === record.username.toLowerCase() ||
                (record.phone && u.phone === record.phone)
              ) {
                return {
                  ...u,
                  isAcademicOrTeacherVerified: false,
                };
              }
              return u;
            })
          );
          if (
            (currentUser.username || '').toLowerCase() === record.username.toLowerCase() ||
            (record.phone && currentUser.phone === record.phone)
          ) {
            setCurrentUser((prev) => ({
              ...prev,
              university: record.university || prev.university,
              educationLevel:
                record.applicantType === 'student'
                  ? record.levelOrTitle || prev.educationLevel
                  : prev.educationLevel,
              majorOrDept: record.majorOrDept || prev.majorOrDept,
              studentId: record.studentOrStaffId || prev.studentId,
              enrollmentDate: record.enrollmentDate || prev.enrollmentDate,
              graduationDate: record.graduationDate || prev.graduationDate,
              academicStatus: 'rejected',
              academicRejectReason: reason,
              isVerified: false,
            }));
          }
          setNotifications((prev) => [
            {
              id: `notif-verify-rej-${Date.now()}`,
              title: `【认证驳回】${
                record.applicantType === 'student' ? '学生认证' : '指导教师资格认证'
              }审核未通过`,
              desc: `您提交的 ${record.university} 认证信息被驳回（原因：${reason}），请前往【个人中心 -> 用户认证】点击【重新验证】修改后提交。`,
              time: '刚刚',
              unread: true,
            },
            ...prev,
          ]);
          handleAddAuditLog({
            operator: currentUser.username || 'admin',
            ip: currentUser.currentLoginIp,
            location: currentUser.currentLoginLocation,
            device: 'Windows 11 / Chrome 130.0',
            action: `驳回${record.applicantType === 'student' ? '学生认证' : '教师认证'}`,
            result: '失败',
            detail: `申请人：${record.realName} (${record.username})，驳回原因：${reason}`,
          });
        }}
        onAddAuditLog={handleAddAuditLog}
        onSendSystemNotification={(title, desc) => {
          setNotifications((prev) => [
            {
              id: `notif-admin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title,
              desc,
              time: '刚刚',
              unread: true,
            },
            ...prev,
          ]);
          // 自动联动【通知管理 -> 邮件模板与发送队列】：匹配已启用模板则冻结快照并入队
          const matchedCode = matchMailTemplateCodeFromNotification(title, desc);
          if (matchedCode) {
            const tpl = mailTemplates.find((t) => t.code === matchedCode && t.enabled);
            if (tpl) {
              const isWorks = tpl.competitionType === '作品赛';
              const teamMatch = desc.match(/队伍【([^】]+)】/);
              const compMatch = desc.match(/【([^】]*杯[^】]*)】/);
              const statusMatch = desc.match(/状态[更新为：为]*【([^】]+)】/);
              const rejectMatch = desc.match(/原因[：:]\s*([^。]+)/);
              const autoRecord = createAutoEnqueuedMailRecord({
                template: tpl,
                recipientName: currentUser.name || currentUser.username || '参赛用户',
                recipientEmail: currentUser.email || 'notify@contest.example.edu.cn',
                relatedObject: `${compMatch?.[1] || tpl.competitionType} · ${teamMatch?.[1] || title}`,
                variables: {
                  姓名: currentUser.name || currentUser.username || '参赛用户',
                  队伍名称: teamMatch?.[1] || '参赛队伍',
                  赛事名称: compMatch?.[1] || '2026“XX杯”赛事',
                  ...(isWorks
                    ? {
                        作品名称: '参赛创新作品',
                        提交编号: `WRK-SUB-${Date.now().toString().slice(-6)}`,
                      }
                    : {}),
                  报名状态: statusMatch?.[1] || '已更新',
                  驳回原因: rejectMatch?.[1] || '请登录平台查看详情',
                  提醒事项: '赛程与提交事项',
                  截止时间: '详见平台赛事通知',
                  跳转链接: 'https://contest.example.edu.cn/user-center?tab=registrations',
                },
                seqNo: mailQueue.length + 1,
                reasonDetail: `业务通知【${title}】自动触发，模板 ${tpl.code}（${tpl.competitionType}）已启用，已冻结主题与正文快照并写入待发送队列。`,
              });
              if (autoRecord) {
                setMailQueue((prev) => [autoRecord, ...prev]);
              }
            }
          }
        }}
        onBackToFrontend={() => {
          setInitialAdminRoleOverride(null);
          setCurrentView('directory');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onPreviewCompetitionInFrontend={(comp) => {
          setInitialAdminRoleOverride(null);
          setSelectedCompetitionId(comp.id);
          setCurrentView('competition-detail');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        adminName={currentUser.name || currentUser.username}
        adminUsername={currentUser.username || 'admin'}
        currentUserPhone={currentUser.phone}
        schoolExpertCertState={currentUserSchoolExpertState}
        competitionExpertCertState={currentUserCompetitionExpertState}
        initialAdminRoleOverride={initialAdminRoleOverride}
        auditLogs={auditLogs}
      />
    );
  }

  const activeCatalogCompetition =
    competitions.find((c) => c.id === selectedCompetitionId) || competitions[0];
  const activeWorksConfig = worksConfigs.find(
    (wc) => wc.eventId === activeCatalogCompetition?.id
  );
  const effectiveWorksRegEndTime =
    activeWorksConfig &&
    isLoggedIn &&
    currentUser.university &&
    activeWorksConfig.schoolRegDeadlinesByUni?.[currentUser.university]
      ? activeWorksConfig.schoolRegDeadlinesByUni[currentUser.university]
      : activeWorksConfig?.regEndTime || '';
  const activeRegistrationConfig: EventRegistrationConfig | undefined =
    activeCatalogCompetition?.competitionType === '作品赛'
      ? activeWorksConfig
        ? {
            id: activeWorksConfig.id,
            eventId: activeWorksConfig.eventId,
            regStartTime: activeWorksConfig.regStartTime,
            regEndTime: effectiveWorksRegEndTime,
            earlyClosed: activeWorksConfig.isEarlyClosed,
            allowCrossSchool: activeWorksConfig.allowCrossSchool,
            includeAdvisor: activeWorksConfig.advisorMaxCount > 0,
            minAdvisors: activeWorksConfig.advisorMinCount,
            maxAdvisors: activeWorksConfig.advisorMaxCount,
            minTeamSize: activeWorksConfig.teamMinSize,
            maxTeamSize: activeWorksConfig.teamMaxSize,
            isDisabled: false,
            schoolAuditEnabled: true,
            secretariatAuditEnabled: true,
            createdAt: activeWorksConfig.updatedAt,
            updatedAt: activeWorksConfig.updatedAt,
          }
        : undefined
      : registrationConfigs.find((rc) => rc.eventId === activeCatalogCompetition?.id);

  // =========================================================================
  // 独立页面路由 3：大赛前台（首页 / 赛事目录 / 赛事详情页）
  // =========================================================================
  return (
    <div className="min-h-screen flex flex-col aic-canvas text-[#232A65]">
      {/* 全局导航栏（顶部 - 参考 aicomp.cn 磨砂半透明白底导航栏） */}
      <header className="sticky top-0 z-40 aic-header">
        <div className="max-w-[1440px] 2xl:max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4 lg:gap-6">
          {/* 左侧：官方组合 LOGO + 导航菜单 */}
          <div className="flex items-center gap-5 lg:gap-7 xl:gap-10 min-w-0">
            <button
              type="button"
              onClick={() => {
                setCurrentView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center text-left group cursor-pointer shrink-0 focus:outline-none"
              aria-label="全国大学生信息安全竞赛暨“长城杯”网数智安全大赛首页"
            >
              <img
                src="/assets/aistudio/a5c24fa948bc29dc184d836f980674ef_8e9f579c.png"
                alt="全国大学生信息安全竞赛暨“长城杯”网数智安全大赛"
                className="h-9 sm:h-10 xl:h-11 w-auto max-w-[260px] sm:max-w-[300px] xl:max-w-[330px] object-contain mix-blend-multiply transition-opacity group-hover:opacity-90"
              />
            </button>

            {/* 导航菜单：首页、赛事目录、通知公告、赛事动态、赛事新闻、优秀作品、帮助中心 */}
            <nav className="hidden md:flex items-center gap-4 lg:gap-6 xl:gap-7 text-sm xl:text-[15px] font-medium text-[#232A65] h-[68px]">
              <button
                type="button"
                onClick={() => {
                  setCurrentView('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative h-full flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'home'
                    ? 'text-[#165CCC] font-bold after:content-[""] after:absolute after:bottom-3 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#165CCC] after:rounded-full'
                    : 'hover:text-[#165CCC]'
                }`}
              >
                首页
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentView('directory');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative h-full flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'directory' || currentView === 'competition-detail'
                    ? 'text-[#165CCC] font-bold after:content-[""] after:absolute after:bottom-3 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#165CCC] after:rounded-full'
                    : 'hover:text-[#165CCC]'
                }`}
              >
                赛事目录
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialSelectedNoticeId(null);
                  setCurrentView('notices');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative h-full flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'notices' || currentView === 'notice-detail'
                    ? 'text-[#165CCC] font-bold after:content-[""] after:absolute after:bottom-3 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#165CCC] after:rounded-full'
                    : 'hover:text-[#165CCC]'
                }`}
              >
                通知公告
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialSelectedMomentId(null);
                  setCurrentView('moments');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative h-full flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'moments' || currentView === 'moment-detail'
                    ? 'text-[#165CCC] font-bold after:content-[""] after:absolute after:bottom-3 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#165CCC] after:rounded-full'
                    : 'hover:text-[#165CCC]'
                }`}
              >
                赛事动态
              </button>
              <button
                type="button"
                onClick={() => {
                  setInitialSelectedNewsId(null);
                  setCurrentView('news');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative h-full flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'news' || currentView === 'news-detail'
                    ? 'text-[#165CCC] font-bold after:content-[""] after:absolute after:bottom-3 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#165CCC] after:rounded-full'
                    : 'hover:text-[#165CCC]'
                }`}
              >
                赛事新闻
              </button>
              <button
                type="button"
                onClick={() => {
                  setExcellentWorkYearFilter('all');
                  setSelectedExcellentWorkId(null);
                  setCurrentView('excellent-works');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative h-full flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'excellent-works' || currentView === 'excellent-work-detail'
                    ? 'text-[#165CCC] font-bold after:content-[""] after:absolute after:bottom-3 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#165CCC] after:rounded-full'
                    : 'hover:text-[#165CCC]'
                }`}
              >
                优秀作品
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentView('help');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative h-full flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'help'
                    ? 'text-[#165CCC] font-bold after:content-[""] after:absolute after:bottom-3 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#165CCC] after:rounded-full'
                    : 'hover:text-[#165CCC]'
                }`}
              >
                帮助中心
              </button>
            </nav>
          </div>

          {/* 右侧：通知铃铛 + 用户头像下拉 / 登录注册胶囊按钮 */}
          <div className="flex items-center gap-3 shrink-0">
            {!isLoggedIn ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialTab('login');
                    setCurrentView('auth');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-blue-100 text-[#232A65] hover:text-[#165CCC] flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                  aria-label="登录入口"
                >
                  <User className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialTab('login');
                    setCurrentView('auth');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold text-white aic-btn-gradient rounded-full whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
                >
                  <span>登录 | 注册</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-85" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                {/* 通知铃铛（消息提醒下拉面板：支持鼠标悬浮或点击触发，宽约350px，与个人中心“我的消息”100%同步） */}
                <div
                  className="relative"
                  onMouseEnter={() => {
                    setBellDropdownOpen(true);
                    setUserDropdownOpen(false);
                  }}
                  onMouseLeave={() => setBellDropdownOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setBellDropdownOpen((prev) => !prev);
                      setUserDropdownOpen(false);
                    }}
                    className="relative p-2 rounded-full text-slate-600 hover:text-[#1664FF] hover:bg-blue-50 transition-colors cursor-pointer"
                    aria-label="消息通知"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F53F3F] text-white text-[10px] font-bold flex items-center justify-center font-mono-num">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {bellDropdownOpen && (
                    <div className="absolute right-0 top-full pt-2 z-50">
                      <div className="w-[350px] bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
                        {/* 头部：左侧写“消息提醒”，右侧写“未读 (X)” */}
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-900">
                            消息提醒
                          </span>
                          <span
                            className={`text-xs font-bold font-mono-num ${
                              unreadCount > 0 ? 'text-[#F53F3F]' : 'text-slate-400'
                            }`}
                          >
                            未读 ({unreadCount > 99 ? '99+' : unreadCount})
                          </span>
                        </div>

                        {/* 列表区：展示最新 4 条未读消息（如果没有未读，展示最近 4 条已读消息，标灰） */}
                        <div className="divide-y divide-slate-100">
                          {(() => {
                            const unreadList = notifications.filter((n) => n.unread);
                            const isShowingReadFallback = unreadList.length === 0;
                            const displayItems = isShowingReadFallback
                              ? notifications.slice(0, 4)
                              : unreadList.slice(0, 4);

                            if (displayItems.length === 0) {
                              return (
                                <div className="py-8 text-center text-xs text-slate-400">
                                  暂无消息提醒
                                </div>
                              );
                            }

                            return displayItems.map((item) => {
                              const isAvatar =
                                item.iconStyle === 'avatar' || Boolean(item.senderName);
                              const compactText = item.shortTitle || item.title;

                              return (
                                <div
                                  key={item.id}
                                  onClick={() => {
                                    setNotifications((prev) =>
                                      prev.map((n) =>
                                        n.id === item.id ? { ...n, unread: false } : n
                                      )
                                    );
                                    setBellDropdownOpen(false);
                                    setUserCenterInitialTab('messages');
                                    setCurrentView('user-center');
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className={`px-3.5 py-3 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                                    isShowingReadFallback
                                      ? 'bg-slate-50/40 text-slate-400 hover:bg-slate-100/70'
                                      : 'bg-white hover:bg-blue-50/40'
                                  }`}
                                >
                                  {/* 左侧极简小图标/对方头像小图 + 标题 + (时间) */}
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    {isAvatar ? (
                                      item.senderAvatarUrl ? (
                                        <img
                                          src={item.senderAvatarUrl}
                                          alt={item.senderName || '头像'}
                                          className={`w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0 ${
                                            isShowingReadFallback ? 'grayscale opacity-60' : ''
                                          }`}
                                        />
                                      ) : (
                                        <div
                                          className={`w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 ${
                                            isShowingReadFallback
                                              ? 'bg-slate-300'
                                              : 'bg-[#1664FF]'
                                          }`}
                                        >
                                          {(item.senderName || item.title).slice(0, 1)}
                                        </div>
                                      )
                                    ) : item.iconStyle === 'error' ? (
                                      <div
                                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                                          isShowingReadFallback
                                            ? 'bg-slate-100 text-slate-400'
                                            : 'bg-red-50 text-[#F53F3F] border border-red-200'
                                        }`}
                                      >
                                        <AlertTriangle className="w-3.5 h-3.5" />
                                      </div>
                                    ) : item.iconStyle === 'success' ? (
                                      <div
                                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                                          isShowingReadFallback
                                            ? 'bg-slate-100 text-slate-400'
                                            : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                        }`}
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                      </div>
                                    ) : (
                                      <div
                                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                                          isShowingReadFallback
                                            ? 'bg-slate-100 text-slate-400'
                                            : 'bg-blue-50 text-[#1664FF] border border-blue-200'
                                        }`}
                                      >
                                        <Bell className="w-3.5 h-3.5" />
                                      </div>
                                    )}

                                    <div className="min-w-0 flex-1 text-left">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        {item.unread && (
                                          <span className="w-1.5 h-1.5 rounded-full bg-[#F53F3F] shrink-0" />
                                        )}
                                        <span
                                          className={`text-xs truncate ${
                                            isShowingReadFallback
                                              ? 'text-slate-400 font-normal'
                                              : 'text-slate-800 font-bold'
                                          }`}
                                          title={item.desc}
                                        >
                                          {compactText}
                                        </span>
                                        <span className="text-[11px] text-slate-400 font-mono-num shrink-0">
                                          ({item.time})
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* 面板内的快捷交互：每条消息右侧统一展示与个人中心【我的消息】一致的【去查看】按钮 */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setNotifications((prev) =>
                                        prev.map((n) =>
                                          n.id === item.id ? { ...n, unread: false } : n
                                        )
                                      );
                                      setBellDropdownOpen(false);
                                      if (
                                        item.messageTypeLabel === '系统公告' ||
                                        item.actionType === 'none'
                                      ) {
                                        setUserCenterInitialTab('messages');
                                        setCurrentView('user-center');
                                      } else if (
                                        item.actionType === 'go_admin' ||
                                        item.scenarioType === 'univ_todo' ||
                                        item.scenarioType === 'univ_channel_open'
                                      ) {
                                        handleEnterBackendFromFrontend();
                                      } else if (
                                        item.scenarioType === 'cert_result' ||
                                        item.actionType === 'go_cert'
                                      ) {
                                        setUserCenterInitialTab('certification');
                                        setCurrentView('user-center');
                                      } else {
                                        setUserCenterInitialTab('registrations');
                                        setCurrentView('user-center');
                                      }
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-[#0284C7] border border-sky-300 text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                                  >
                                    去查看
                                  </button>
                                </div>
                              );
                            });
                          })()}
                        </div>

                        {/* 底部操作区：居中展示【查看全部消息 >】按钮，点击跳转至“个人中心 - 我的消息”Tab */}
                        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setBellDropdownOpen(false);
                              setUserCenterInitialTab('messages');
                              setCurrentView('user-center');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="w-full py-1 text-xs font-bold text-[#1664FF] hover:text-[#0E4FD6] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          >
                            <span>查看全部消息</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 用户头像与蓝底胶囊菜单按钮 */}
                <div className="relative flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen((prev) => !prev);
                      setBellDropdownOpen(false);
                    }}
                    className="w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-blue-200/80 text-[#232A65] hover:text-[#165CCC] flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                    aria-label="个人中心菜单"
                  >
                    <User className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen((prev) => !prev);
                      setBellDropdownOpen(false);
                    }}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full aic-btn-gradient text-white text-xs font-semibold cursor-pointer"
                  >
                    <span className="whitespace-nowrap">
                      {currentUser.name || currentUser.username}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-90" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-50">
                      <div className="px-4 py-2.5 border-b border-slate-100">
                        <div className="text-xs font-bold text-slate-900">
                          {currentUser.name || currentUser.username}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {currentUser.academicStatus === 'verified' && currentUser.university
                            ? currentUser.university
                            : '未完成学籍/教师认证'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setUserCenterInitialTab('profile');
                          setCurrentView('user-center');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1664FF] flex items-center gap-2.5 cursor-pointer"
                      >
                        <User className="w-4 h-4 text-[#1664FF]" />
                        <span>个人中心</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setUserCenterInitialTab('registrations');
                          setCurrentView('user-center');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1664FF] flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <FileText className="w-4 h-4 text-[#1664FF]" />
                          <span>我的报名</span>
                        </span>
                        <span className="text-[11px] font-mono-num text-[#1664FF] font-bold">
                          {(() => {
                            const isDefense = (compId: string) => {
                              const c = competitions.find((item) => item.id === compId);
                              return c?.competitionType ? c.competitionType === '防护赛' : true;
                            };
                            const isWorks = (compId: string) => {
                              const c = competitions.find((item) => item.id === compId);
                              return c?.competitionType ? c.competitionType === '作品赛' : true;
                            };
                            const defCapCount = captainTeams.filter(
                              (t) => isTeamOwnedByUser(t, currentUser) && isDefense(t.competitionId)
                            ).length;
                            const defPartCount =
                              currentUser.username === 'linyuanhang' ||
                              currentUser.name === '林远航'
                                ? participatedTeams.filter((p) => isDefense(p.competitionId)).length
                                : 0;
                            const uname = (currentUser.username || '').toLowerCase();
                            const ureal = currentUser.name || '';
                            const uphone = currentUser.phone || '';
                            const worksCount = worksTeams.filter((t) => {
                              if (!isWorks(t.competitionId)) return false;
                              const isCap =
                                t.captainUsername.toLowerCase() === uname ||
                                t.captainName === ureal ||
                                (Boolean(uphone) && t.captainPhone === uphone);
                              const isMem = t.members.some(
                                (m) =>
                                  m.name === ureal ||
                                  (Boolean(uphone) && m.phone === uphone)
                              );
                              return isCap || isMem;
                            }).length;
                            return defCapCount + defPartCount + worksCount;
                          })()}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setUserCenterInitialTab('competitions');
                          setCurrentView('user-center');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1664FF] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Trophy className="w-4 h-4 text-[#1664FF]" />
                        <span>我的竞赛</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setUserCenterInitialTab('messages');
                          setCurrentView('user-center');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1664FF] flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Bell className="w-4 h-4 text-[#1664FF]" />
                          <span>我的消息</span>
                        </span>
                        {unreadCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-[#F53F3F] text-white text-[10px] font-bold font-mono-num">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          handleEnterBackendFromFrontend();
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1664FF] flex items-center gap-2.5 cursor-pointer"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#1664FF]" />
                        <span>进入后台</span>
                      </button>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setIsLoggedIn(false);
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>退出</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {currentView === 'user-center' ? (
        <StandaloneUserCenterPage
          user={currentUser}
          initialTab={userCenterInitialTab}
          onUpdateUser={handleUpdateCurrentUser}
          onBackHome={() => {
            setCurrentView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onLogout={() => {
            setIsLoggedIn(false);
            setCurrentView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          registrations={myRegistrations}
          captainTeams={captainTeams}
          onUpdateCaptainTeams={setCaptainTeams}
          participatedTeams={
            currentUser.username === 'linyuanhang' || currentUser.name === '林远航'
              ? participatedTeams
              : []
          }
          onUpdateParticipatedTeams={handleUpdateParticipatedTeamsSync}
          onContinueEditDraft={(team) => {
            setSelectedCompetitionId(team.competitionId);
            setRegInitialSubTrack(team.subTrackName);
            setEditingDraftTeam(team);
            setEditingWorksTeam(null);
            setCurrentView('registration-form');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          worksTeams={worksTeams}
          worksConfigs={worksConfigs}
          onUpdateWorksTeams={setWorksTeams}
          initialRegistrationCategoryTab={userCenterRegCategoryTab}
          onEditWorksTeam={(team) => {
            setSelectedCompetitionId(team.competitionId);
            setEditingWorksTeam(team);
            setEditingDraftTeam(null);
            setCurrentView('registration-form');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onAddAuditLog={handleAddAuditLog}
          enabledSchools={enabledSchoolNames}
          competitions={competitions}
          platformUsers={platformUsers}
          registrationConfigs={registrationConfigs}
          onViewCompetitionDetail={(compId) => {
            setSelectedCompetitionId(compId);
            setCurrentView('competition-detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSubmitVerificationApplication={(newRec) => {
            setVerificationRecords((prev) => [
              {
                ...newRec,
                id: `ver-${
                  newRec.applicantType === 'student'
                    ? 'stu'
                    : newRec.applicantType === 'univ_admin'
                    ? 'admin'
                    : 'tea'
                }-${Date.now()}`,
                reviewStatus: 'pending',
              },
              ...prev,
            ]);
          }}
          schoolExpertCertState={currentUserSchoolExpertState}
          competitionExpertCertState={currentUserCompetitionExpertState}
          onUpdateSchoolExpertCertState={setCurrentUserSchoolExpertState}
          onUpdateCompetitionExpertCertState={setCurrentUserCompetitionExpertState}
          onSubmitExpertCertApplication={(
            expertType: ExpertCertCategory,
            payload: ExpertProfilePayload,
            isChangeModification: boolean
          ) => {
            const nowTime = '2026-10-28 16:12:00';
            const expLabel = expertType === 'school' ? '高校专家' : '大赛专家';
            const activeExpertSnapshot =
              expertType === 'school'
                ? currentUserSchoolExpertState
                : currentUserCompetitionExpertState;
            const updateExpertState =
              expertType === 'school'
                ? setCurrentUserSchoolExpertState
                : setCurrentUserCompetitionExpertState;
            updateExpertState((prev) => ({
              ...prev,
              expertType,
              status: 'pending',
              schoolOption: payload.schoolOption,
              organization: payload.organization,
              position: payload.position,
              specialty: payload.specialty,
              bio: payload.bio,
              attachments: payload.attachments,
              pendingChangeData: undefined,
              submittedAt: nowTime,
              rejectReason: undefined,
            }));
            setExpertCertRecords((prev) => {
              const existingIdx = prev.findIndex(
                (r) =>
                  r.username.toLowerCase() === currentUser.username.toLowerCase() &&
                  (r.expertType || 'competition') === expertType
              );
              if (existingIdx !== -1) {
                return prev.map((r, idx) => {
                  if (idx !== existingIdx) return r;
                  if (isChangeModification) {
                    const existingSnapshots = resolveExpertProfileSnapshots(r).filter(
                      (s) => s.status !== 'pending_review'
                    );
                    const nextVerNum = existingSnapshots.length + 1;
                    const nextVerCode = `V${nextVerNum}.0`;
                    const nextSnapshots = [
                      ...existingSnapshots,
                      {
                        id: `${r.id}-snap-${Date.now()}`,
                        versionCode: nextVerCode,
                        status: 'pending_review' as const,
                        submittedAt: nowTime,
                        data: {
                          schoolOption: payload.schoolOption,
                          organization: payload.organization,
                          position: payload.position,
                          specialty: payload.specialty,
                          bio: payload.bio,
                          attachments:
                            payload.attachments && payload.attachments.length > 0
                              ? payload.attachments
                              : r.attachments || [],
                          keywordRows: r.keywordRows || [],
                          customKeywords: r.customKeywords || [],
                        },
                      },
                    ];
                    const existingAudits = resolveExpertAuditRecords(r);
                    const nextAudits = [
                      ...existingAudits,
                      {
                        id: `${r.id}-aud-${Date.now()}`,
                        time: nowTime,
                        operator: r.realName || currentUser.name || currentUser.username,
                        action: '提交认证资料变更申请',
                        result: 'submitted' as const,
                        comment: `专家申请修改所属单位/专业领域等认证信息（待审快照 ${nextVerCode}）`,
                        versionCode: nextVerCode,
                      },
                    ];
                    return {
                      ...r,
                      expertType,
                      status: 'pending',
                      pendingChangeData: payload,
                      submittedAt: nowTime,
                      reviewComment: undefined,
                      activeTasks: activeExpertSnapshot.activeTasks,
                      profileSnapshots: nextSnapshots,
                      auditRecords: nextAudits,
                    };
                  }
                  return {
                    ...r,
                    expertType,
                    status: 'pending',
                    schoolOption: payload.schoolOption,
                    organization: payload.organization,
                    position: payload.position,
                    specialty: payload.specialty,
                    bio: payload.bio,
                    attachments: payload.attachments,
                    pendingChangeData: undefined,
                    submittedAt: nowTime,
                    reviewComment: undefined,
                  };
                });
              }
              const newRecord: ExpertCertApplicationRecord = {
                id: `exp-cert-${expertType}-${Date.now()}`,
                expertType,
                username: currentUser.username,
                realName: currentUser.name || currentUser.username,
                phone: currentUser.phone || '13810248866',
                email: currentUser.email || 'expert@buaa.edu.cn',
                status: 'pending',
                schoolOption: payload.schoolOption,
                organization: payload.organization,
                position: payload.position,
                specialty: payload.specialty,
                bio: payload.bio,
                attachments: payload.attachments,
                pendingChangeData: undefined,
                keywordRows: activeExpertSnapshot.keywordRows,
                customKeywords: activeExpertSnapshot.customKeywords,
                submittedAt: nowTime,
                activeTasks: activeExpertSnapshot.activeTasks,
                historicalSnapshots: activeExpertSnapshot.historicalSnapshots,
              };
              return [newRecord, ...prev];
            });
            handleAddAuditLog({
              operator: currentUser.username,
              ip: currentUser.currentLoginIp,
              location: currentUser.currentLoginLocation,
              device: 'Windows 11 / Chrome 130.0',
              action: isChangeModification
                ? `修改并重新提交${expLabel}认证申请`
                : `提交${expLabel}认证申请`,
              result: '成功',
              detail: `单位：${formatExpertAffiliation(
                payload.schoolOption,
                payload.organization
              )}，专业领域：${payload.specialty}`,
            });
          }}
          onSaveExpertKeywords={(
            expertType: ExpertCertCategory,
            rows: ExpertKeywordRow[],
            customKeywords: string[]
          ) => {
            const updateExpertState =
              expertType === 'school'
                ? setCurrentUserSchoolExpertState
                : setCurrentUserCompetitionExpertState;
            updateExpertState((prev) => ({
              ...prev,
              keywordRows: rows,
              customKeywords,
            }));
            setExpertCertRecords((prev) =>
              prev.map((r) =>
                r.username.toLowerCase() === currentUser.username.toLowerCase() &&
                (r.expertType || 'competition') === expertType
                  ? { ...r, keywordRows: rows, customKeywords }
                  : r
              )
            );
          }}
          messages={notifications}
          onMarkAllMessagesRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
          }
          onMarkMessageRead={(msgId) =>
            setNotifications((prev) =>
              prev.map((n) => (n.id === msgId ? { ...n, unread: false } : n))
            )
          }
          onAcceptInviteMessage={handleAcceptInviteFromMessage}
          onRejectInviteMessage={handleRejectInviteFromMessage}
          onGoToAdminBackend={() => {
            handleEnterBackendFromFrontend();
          }}
          onEnterExpertReviewBackend={(expertType) => {
            handleEnterBackendFromFrontend(expertType);
          }}
          onDisbandTeamNotify={(disbandedTeam) => {
            const invitedNames = [
              ...disbandedTeam.members.map((m) => m.name),
              ...disbandedTeam.advisors.map((a) => a.name),
            ];
            setNotifications((prev) => [
              {
                id: `notif-disband-${Date.now()}`,
                title: `所在队伍【${disbandedTeam.teamName}】已解散通知`,
                shortTitle: `队伍【${disbandedTeam.teamName}】已解散`,
                desc: `您受邀参与的【${disbandedTeam.competitionTitle}】参赛队伍【${disbandedTeam.teamName}】已被队长【${disbandedTeam.captainName}】解散（已同步通知受邀队员与指导教师：${
                  invitedNames.length > 0 ? invitedNames.join('、') : '拟邀成员'
                }），对应的报名数据已从【我的报名】中删除。`,
                time: '刚刚',
                unread: true,
                category: 'invite',
                rolePerspective: '队员视角',
                scenarioType: 'team_status_change',
                messageTypeLabel: '队伍解散通知',
                iconStyle: 'warning',
                actionType: 'view_detail',
              },
              ...prev,
            ]);
            handleAddAuditLog({
              operator: currentUser.username,
              ip: currentUser.currentLoginIp,
              location: currentUser.currentLoginLocation,
              device: 'Windows 11 / Chrome 130.0',
              action: `解散报名队伍（${disbandedTeam.teamName}）`,
              result: '成功',
              detail: `赛事：${disbandedTeam.competitionTitle}，已通知受邀成员并将对应报名数据从“我的报名”中直接删除`,
            });
          }}
          onDisbandWorksTeamNotify={(disbandedWorksTeam) => {
            const invitedNames = disbandedWorksTeam.members.map((m) => m.name);
            setNotifications((prev) => [
              {
                id: `notif-works-disband-${Date.now()}`,
                title: `作品赛队伍【${disbandedWorksTeam.teamName}】已解散通知`,
                shortTitle: `作品赛队伍【${disbandedWorksTeam.teamName}】已解散`,
                desc: `您受邀参与的作品赛【${disbandedWorksTeam.competitionTitle}】队伍【${disbandedWorksTeam.teamName}】已被队长【${disbandedWorksTeam.captainName}】解散（已同步通知：${
                  invitedNames.length > 0 ? invitedNames.join('、') : '拟邀成员'
                }），对应的报名数据已从【我的报名】中删除。`,
                time: '刚刚',
                unread: true,
                category: 'invite',
                rolePerspective: '队员视角',
                scenarioType: 'team_status_change',
                messageTypeLabel: '队伍解散通知',
                iconStyle: 'warning',
                actionType: 'view_detail',
              },
              ...prev,
            ]);
            handleAddAuditLog({
              operator: currentUser.username,
              ip: currentUser.currentLoginIp,
              location: currentUser.currentLoginLocation,
              device: 'Windows 11 / Chrome 130.0',
              action: `解散作品赛队伍（${disbandedWorksTeam.teamName}）`,
              result: '成功',
              detail: `赛事：${disbandedWorksTeam.competitionTitle}，已通知受邀成员并将报名数据从“我的报名”中删除`,
            });
          }}
        />
      ) : currentView === 'notices' ? (
        <FrontendNoticesPage
          noticesList={publishedNotices}
          onSelectNotice={(noticeId) => {
            setInitialSelectedNoticeId(noticeId);
            setCurrentView('notice-detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'notice-detail' ? (
        <FrontendNoticeDetailPage
          noticesList={publishedNotices}
          selectedNoticeId={initialSelectedNoticeId || publishedNotices[0]?.id || ''}
          onSelectNotice={(noticeId) => {
            setInitialSelectedNoticeId(noticeId);
            setCurrentView('notice-detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackToList={() => {
            setCurrentView('notices');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackHome={() => {
            setCurrentView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'help' ? (
        <FrontendHelpCenterPage
          faqList={FAQ_ITEMS}
          markdownContent={helpCenterContent}
          onBackHome={() => {
            setCurrentView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'certificate-verify' ? (
        <FrontendCertificateVerifyPage
          certificates={managedCertificates}
          initialQrCertNo={qrVerifyParams?.certNo}
          initialQrCode={qrVerifyParams?.code}
          onVerifyQuery={executePublicCertVerify}
          onDownloadCertificate={handleTrackCertDownload}
          onBackHome={() => {
            setQrVerifyParams(null);
            setCurrentView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'news' ? (
        <FrontendNewsPage
          newsList={managedNews}
          onSelectNews={(newsId) => {
            setInitialSelectedNewsId(newsId);
            setCurrentView('news-detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'news-detail' ? (
        <FrontendNewsDetailPage
          newsList={allFrontendNews}
          selectedNewsId={initialSelectedNewsId || managedNews[0]?.id || ''}
          onSelectNews={(newsId) => {
            setInitialSelectedNewsId(newsId);
            setCurrentView('news-detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackToList={() => {
            setCurrentView('news');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackHome={() => {
            setCurrentView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'excellent-works' || currentView === 'excellent-work-detail' ? (
        <ExcellentWorksShowcasePage
          works={excellentWorks}
          initialYearFilter={excellentWorkYearFilter}
          selectedWorkId={selectedExcellentWorkId}
          onSelectWorkId={(workId) => {
            setSelectedExcellentWorkId(workId);
            setCurrentView(workId ? 'excellent-work-detail' : 'excellent-works');
          }}
          isLoggedIn={isLoggedIn}
          isUserVerified={Boolean(currentUser.isVerified)}
          currentUserName={currentUser.name || currentUser.username}
          currentUserUniversity={currentUser.university}
          onGoLogin={() => {
            setAuthInitialTab('login');
            setCurrentView('auth');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onGoVerify={() => {
            setUserCenterInitialTab('certification');
            setCurrentView('user-center');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'moments' ? (
        <FrontendMomentsPage
          momentsList={managedMoments}
          onSelectMoment={(momentId) => {
            setInitialSelectedMomentId(momentId);
            setCurrentView('moment-detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'moment-detail' ? (
        <FrontendMomentDetailPage
          momentsList={allFrontendMoments}
          selectedMomentId={initialSelectedMomentId || managedMoments[0]?.id || ''}
          onSelectMoment={(momentId) => {
            setInitialSelectedMomentId(momentId);
            setCurrentView('moment-detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackToList={() => {
            setCurrentView('moments');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackHome={() => {
            setCurrentView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'directory' ? (
        <CompetitionDirectoryPage
          competitions={competitions}
          onSelectCompetition={(comp) => {
            setSelectedCompetitionId(comp.id);
            setCurrentView('competition-detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : currentView === 'competition-detail' && activeCatalogCompetition ? (
        <CompetitionDetailPage
          competition={activeCatalogCompetition}
          registrationConfig={activeRegistrationConfig}
          onBackToDirectory={() => {
            setCurrentView('directory');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onRegisterClick={handleCatalogCompetitionRegister}
        />
      ) : currentView === 'registration-form' && activeCatalogCompetition ? (
        editingWorksTeam || activeCatalogCompetition.competitionType === '作品赛' ? (
          <WorksRegistrationFormPage
            competition={activeCatalogCompetition}
            worksConfig={activeWorksConfig}
            currentUser={currentUser}
            existingTeam={editingWorksTeam}
            platformUsers={platformUsers}
            onBack={() => {
              if (editingWorksTeam) {
                setEditingWorksTeam(null);
                setUserCenterRegCategoryTab('works');
                setUserCenterInitialTab('registrations');
                setCurrentView('user-center');
              } else {
                setCurrentView('competition-detail');
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSaveDraft={(savedTeam) => {
              setWorksTeams((prev) => {
                const exists = prev.some((t) => t.id === savedTeam.id);
                return exists
                  ? prev.map((t) => (t.id === savedTeam.id ? savedTeam : t))
                  : [savedTeam, ...prev];
              });
              handleAddAuditLog({
                operator: currentUser.username,
                ip: currentUser.currentLoginIp,
                location: currentUser.currentLoginLocation,
                device: 'Windows 11 / Chrome 130.0',
                action: `保存作品赛报名草稿（${savedTeam.teamName}）`,
                result: '成功',
                detail: `作品赛：${savedTeam.competitionTitle}，作品《${savedTeam.workTitle || '未命名'}》，状态为「组建中」`,
              });
              setEditingWorksTeam(null);
              setUserCenterRegCategoryTab('works');
              setUserCenterInitialTab('registrations');
              setCurrentView('user-center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSaveAndInvite={(invitingTeam) => {
              setWorksTeams((prev) => {
                const exists = prev.some((t) => t.id === invitingTeam.id);
                return exists
                  ? prev.map((t) => (t.id === invitingTeam.id ? invitingTeam : t))
                  : [invitingTeam, ...prev];
              });
              const memberCnt = invitingTeam.members.filter((m) => m.role === 'member').length;
              const advisorCnt = invitingTeam.members.filter((m) => m.role === 'advisor').length;
              setNotifications((prev) => [
                {
                  id: `notif-works-inv-${Date.now()}`,
                  title: `【作品赛组队邀请已发出】${invitingTeam.teamName}`,
                  desc: `作品赛队伍【${invitingTeam.teamName}】已向 ${memberCnt} 名队员与 ${advisorCnt} 名指导教师发出邀请，请待全员确认后正式提交作品审核。`,
                  time: '刚刚',
                  unread: true,
                  category: 'invite',
                },
                ...prev,
              ]);
              handleAddAuditLog({
                operator: currentUser.username,
                ip: currentUser.currentLoginIp,
                location: currentUser.currentLoginLocation,
                device: 'Windows 11 / Chrome 130.0',
                action: `作品赛保存并发出组队邀请（${invitingTeam.teamName}）`,
                result: '成功',
                detail: `赛事：${invitingTeam.competitionTitle}，状态变更为「邀请中」`,
              });
              setEditingWorksTeam(null);
              setUserCenterRegCategoryTab('works');
              setUserCenterInitialTab('registrations');
              setCurrentView('user-center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSaveModifications={(modifiedTeam) => {
              setWorksTeams((prev) =>
                prev.map((t) => (t.id === modifiedTeam.id ? modifiedTeam : t))
              );
              setEditingWorksTeam(modifiedTeam);
              handleAddAuditLog({
                operator: currentUser.username,
                ip: currentUser.currentLoginIp,
                location: currentUser.currentLoginLocation,
                device: 'Windows 11 / Chrome 130.0',
                action: `保存作品赛队伍修改（${modifiedTeam.teamName}）`,
                result: '成功',
                detail: `赛事：${modifiedTeam.competitionTitle}，已更新队伍信息、成员及作品材料`,
              });
            }}
            onDisbandTeam={(disbandedWorksTeam) => {
              setWorksTeams((prev) => prev.filter((t) => t.id !== disbandedWorksTeam.id));
              const invitedNames = disbandedWorksTeam.members.map((m) => m.name);
              setNotifications((prev) => [
                {
                  id: `notif-works-disband-form-${Date.now()}`,
                  title: `作品赛队伍【${disbandedWorksTeam.teamName}】已解散通知`,
                  shortTitle: `作品赛队伍【${disbandedWorksTeam.teamName}】已解散`,
                  desc: `您受邀参与的作品赛【${disbandedWorksTeam.competitionTitle}】队伍【${disbandedWorksTeam.teamName}】已被队长【${disbandedWorksTeam.captainName}】解散（已同步通知：${
                    invitedNames.length > 0 ? invitedNames.join('、') : '拟邀成员'
                  }），对应报名数据已从【我的报名】中删除。`,
                  time: '刚刚',
                  unread: true,
                  category: 'invite',
                  rolePerspective: '队员视角',
                  scenarioType: 'team_status_change',
                  messageTypeLabel: '队伍解散通知',
                  iconStyle: 'warning',
                  actionType: 'view_detail',
                },
                ...prev,
              ]);
              handleAddAuditLog({
                operator: currentUser.username,
                ip: currentUser.currentLoginIp,
                location: currentUser.currentLoginLocation,
                device: 'Windows 11 / Chrome 130.0',
                action: `解散作品赛队伍（${disbandedWorksTeam.teamName}）`,
                result: '成功',
                detail: `赛事：${disbandedWorksTeam.competitionTitle}，已从“我的报名”删除并通知受邀成员`,
              });
              setEditingWorksTeam(null);
              setUserCenterRegCategoryTab('works');
              setUserCenterInitialTab('registrations');
              setCurrentView('user-center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSubmitOfficial={(submittedTeam) => {
              const latestRec =
                submittedTeam.versions[submittedTeam.versions.length - 1];
              const latestVersion = latestRec?.version || 'V1.0';
              const subCode = latestRec?.submissionCode || '';
              const rcptNo = latestRec?.receiptNo || '';
              const subTime = latestRec?.submittedAt || submittedTeam.submittedAt || '';
              setWorksTeams((prev) => {
                const exists = prev.some((t) => t.id === submittedTeam.id);
                return exists
                  ? prev.map((t) => (t.id === submittedTeam.id ? submittedTeam : t))
                  : [submittedTeam, ...prev];
              });
              setNotifications((prev) => [
                {
                  id: `notif-works-sub-${Date.now()}`,
                  title: `【作品赛正式提交成功】${submittedTeam.teamName} (${latestVersion})`,
                  desc: `您的作品《${submittedTeam.workTitle}》已正式提交高校审核，生成提交编号 ${subCode || latestVersion}、电子回执 ${rcptNo || '已签发'}（提交时间：${subTime}），审核期间作品不可修改。`,
                  time: '刚刚',
                  unread: true,
                  category: 'review',
                },
                ...prev,
              ]);
              handleAddAuditLog({
                operator: currentUser.username,
                ip: currentUser.currentLoginIp,
                location: currentUser.currentLoginLocation,
                device: 'Windows 11 / Chrome 130.0',
                action: `作品赛正式提交高校审核（${submittedTeam.teamName} ${latestVersion}）`,
                result: '成功',
                detail: `赛事：${submittedTeam.competitionTitle}，作品《${submittedTeam.workTitle}》，提交编号：${subCode || '-'}，电子回执：${rcptNo || '-'}`,
              });
              setEditingWorksTeam(null);
              setUserCenterRegCategoryTab('works');
              setUserCenterInitialTab('registrations');
              setCurrentView('user-center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <TeamRegistrationFormPage
            competition={activeCatalogCompetition}
            registrationConfig={activeRegistrationConfig}
            initialSubTrackName={regInitialSubTrack}
            currentUser={currentUser}
            existingTeam={editingDraftTeam}
            platformUsers={platformUsers}
            onBack={() => {
              if (editingDraftTeam) {
                setEditingDraftTeam(null);
                setUserCenterRegCategoryTab('defense');
                setUserCenterInitialTab('registrations');
                setCurrentView('user-center');
              } else {
                setCurrentView('competition-detail');
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSaveDraft={(draftTeam) => {
              setCaptainTeams((prev) => {
                const exists = prev.some((t) => t.id === draftTeam.id);
                return exists
                  ? prev.map((t) => (t.id === draftTeam.id ? draftTeam : t))
                  : [draftTeam, ...prev];
              });
              handleAddAuditLog({
                operator: currentUser.username,
                ip: currentUser.currentLoginIp,
                location: currentUser.currentLoginLocation,
                device: 'Windows 11 / Chrome 130.0',
                action: `暂存报名队伍草稿（${draftTeam.teamName}）`,
                result: '成功',
                detail: `赛事：${draftTeam.competitionTitle}，状态设为「组建中」，未下发通知`,
              });
              setEditingDraftTeam(null);
              setUserCenterRegCategoryTab('defense');
              setUserCenterInitialTab('registrations');
              setCurrentView('user-center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSendInvitations={(invitingTeam) => {
              setCaptainTeams((prev) => {
                const exists = prev.some((t) => t.id === invitingTeam.id);
                return exists
                  ? prev.map((t) => (t.id === invitingTeam.id ? invitingTeam : t))
                  : [invitingTeam, ...prev];
              });
              setNotifications((prev) => [
                {
                  id: `notif-inv-${Date.now()}`,
                  title: `【组队邀请已发出】${invitingTeam.teamName}`,
                  desc: `已向名单中的 ${invitingTeam.members.length} 名队员与 ${invitingTeam.advisors.length} 名指导教师发送站内信与短信通知，队伍状态已变更为「邀请中」。`,
                  time: '刚刚',
                  unread: true,
                  category: 'invite',
                },
                ...prev,
              ]);
              handleAddAuditLog({
                operator: currentUser.username,
                ip: currentUser.currentLoginIp,
                location: currentUser.currentLoginLocation,
                device: 'Windows 11 / Chrome 130.0',
                action: `发出组队邀请（${invitingTeam.teamName}）`,
                result: '成功',
                detail: `赛事：${invitingTeam.competitionTitle}，赛道：${invitingTeam.subTrackName}，状态变更为「邀请中」`,
              });
              setEditingDraftTeam(null);
              setUserCenterRegCategoryTab('defense');
              setUserCenterInitialTab('registrations');
              setCurrentView('user-center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDisbandDraftTeam={(draftTeam) => {
              setCaptainTeams((prev) => prev.filter((t) => t.id !== draftTeam.id));
              setParticipatedTeams((prev) =>
                prev.filter(
                  (item) => item.id !== draftTeam.id && item.teamName !== draftTeam.teamName
                )
              );
              const invitedNames = [
                ...draftTeam.members.map((m) => m.name),
                ...draftTeam.advisors.map((a) => a.name),
              ];
              setNotifications((prev) => [
                {
                  id: `notif-disband-${Date.now()}`,
                  title: `所在队伍【${draftTeam.teamName}】已解散通知`,
                  shortTitle: `队伍【${draftTeam.teamName}】已解散`,
                  desc: `您受邀参与的【${draftTeam.competitionTitle}】参赛队伍【${draftTeam.teamName}】已被队长【${draftTeam.captainName}】解散（已同步通知受邀队员与指导教师：${
                    invitedNames.length > 0 ? invitedNames.join('、') : '拟邀成员'
                  }），对应的报名数据已从【我的报名】中删除。`,
                  time: '刚刚',
                  unread: true,
                  category: 'invite',
                  rolePerspective: '队员视角',
                  scenarioType: 'team_status_change',
                  messageTypeLabel: '队伍解散通知',
                  iconStyle: 'warning',
                  actionType: 'view_detail',
                },
                ...prev,
              ]);
              handleAddAuditLog({
                operator: currentUser.username,
                ip: currentUser.currentLoginIp,
                location: currentUser.currentLoginLocation,
                device: 'Windows 11 / Chrome 130.0',
                action: `解散组建中报名队伍（${draftTeam.teamName}）`,
                result: '成功',
                detail: `赛事：${draftTeam.competitionTitle}，已通知受邀成员并将对应报名数据从“我的报名”中直接删除`,
              });
              setEditingDraftTeam(null);
              setUserCenterRegCategoryTab('defense');
              setUserCenterInitialTab('registrations');
              setCurrentView('user-center');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )
      ) : (
        <>
          {/* 模块一：全宽浅色科技感 3D 护盾 Banner 轮播（严格还原 UI 设计图风格） */}
          <section
            className="relative w-full h-[380px] sm:h-[430px] xl:h-[460px] overflow-hidden select-none bg-[#DCEBFF]"
            onMouseEnter={() => setBannerPaused(true)}
            onMouseLeave={() => setBannerPaused(false)}
          >
            {activeHomeBanners.map((slide, index) => {
              const isActive = index === currentBannerIdx;
              return (
                <div
                  key={slide.id}
                  onClick={() => handleBannerConfigAction(slide)}
                  className={`absolute inset-0 transition-opacity duration-500 cursor-pointer ${
                    isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={slide.imageUrl}
                    alt={slide.title}
                    draggable={false}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (target.src !== BANNER_POSTER_1) {
                        target.src = BANNER_POSTER_1;
                      }
                    }}
                    className="w-full h-full object-cover block"
                  />
                </div>
              );
            })}

            {/* 左右切换箭头（参考 aicomp.cn .swiper-button 样式） */}
            <button
              type="button"
              onClick={() =>
                setCurrentBannerIdx(
                  (prev) => (prev - 1 + activeHomeBanners.length) % activeHomeBanners.length
                )
              }
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-2xl bg-[#232A65]/40 hover:bg-[#165CCC] border border-white/30 text-white flex items-center justify-center shadow-sm backdrop-blur-md transition-all cursor-pointer"
              aria-label="上一张海报"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCurrentBannerIdx((prev) => (prev + 1) % activeHomeBanners.length)
              }
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-2xl bg-[#232A65]/40 hover:bg-[#165CCC] border border-white/30 text-white flex items-center justify-center shadow-sm backdrop-blur-md transition-all cursor-pointer"
              aria-label="下一张海报"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* 底部指示器小圆点 */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-white/75 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white shadow-sm">
              {activeHomeBanners.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentBannerIdx(idx)}
                  aria-label={`切换到第 ${idx + 1} 张轮播图`}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === currentBannerIdx
                      ? 'w-7 bg-[#165CCC]'
                      : 'w-2 bg-[#232A65]/25 hover:bg-[#165CCC]/60'
                  }`}
                />
              ))}
            </div>
          </section>

          {/* Main Content Container */}
          <main className="max-w-[1440px] 2xl:max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7 flex-1 w-full">
            {/* 模块二：核心双栏（赛事通道 + 通知公告） */}
            <section id="tracks-notice-section" className="scroll-mt-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
                {/* 左侧：赛事通道（磨砂白边圆角卡片容器，占 7 列） */}
                <div className="lg:col-span-7 aic-card p-6 sm:p-7 flex flex-col">
                  {/* 卡片头部 */}
                  <div className="relative flex items-center justify-between pb-4 mb-4 border-b border-blue-100/70">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#165CCC]/10 text-[#165CCC] flex items-center justify-center">
                        <Trophy className="w-4 h-4" />
                      </div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] tracking-tight">赛事通道</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('directory');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-3.5 py-1 rounded-full bg-white/80 hover:bg-[#165CCC] text-xs font-semibold text-[#232A65]/75 hover:text-white border border-blue-100/80 flex items-center gap-0.5 transition-all cursor-pointer"
                    >
                      <span>更多赛事</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <span className="absolute bottom-0 left-0 w-24 h-[2.5px] bg-gradient-to-r from-[#165CCC] to-[#84AFFF] rounded-full" />
                  </div>

                  {/* 赛事列表 */}
                  <div className="flex-1 divide-y divide-blue-100/60 flex flex-col justify-between">
                    {homeRecommendedCompetitions.map((comp) => {
                        const matchedTrack = COMPETITION_TRACKS.find(
                          (t) => t.catalogId === comp.id
                        );
                        const calcStatus = computeCompetitionStatus(
                          comp.startDate,
                          comp.endDate
                        );
                        const displayStatusLabel = getCompetitionStatusLabel(calcStatus);
                        const trackVisualStatus =
                          calcStatus === 'ongoing'
                            ? 'registering'
                            : calcStatus === 'upcoming'
                            ? 'upcoming'
                            : 'ended';
                        const statusBadgeClass =
                          calcStatus === 'ongoing'
                            ? 'bg-emerald-500 text-white'
                            : calcStatus === 'upcoming'
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-400 text-white';

                        return (
                          <div
                            key={comp.id}
                            onClick={() => {
                              setSelectedCompetitionId(comp.id);
                              setCurrentView('competition-detail');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="group py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-5 cursor-pointer rounded-xl hover:bg-white/60 px-2 -mx-2 transition-colors"
                          >
                            {/* 左侧缩略海报图 */}
                            <div className="w-full sm:w-[224px] h-[126px] shrink-0 overflow-hidden rounded-[14px] border border-white shadow-xs group-hover:shadow-md transition-all">
                              <TrackCoverIllustration
                                type={matchedTrack?.visualType || comp.coverTheme}
                                status={trackVisualStatus}
                              />
                            </div>

                            {/* 右侧赛事信息 */}
                            <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
                              <div>
                                <div className="flex items-center gap-2 mb-2.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 border ${
                                      (comp.competitionType || '防护赛') === '防护赛'
                                        ? 'bg-sky-50 text-[#0284C7] border-sky-200'
                                        : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                    }`}
                                  >
                                    {comp.competitionType || '防护赛'}
                                  </span>
                                  <h3 className="text-base font-bold text-[#232A65] group-hover:text-[#165CCC] transition-colors truncate">
                                    {comp.title}
                                  </h3>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${statusBadgeClass}`}
                                  >
                                    {displayStatusLabel}
                                  </span>
                                </div>

                                <div className="space-y-1.5 text-xs text-[#232A65]/70">
                                  <div className="flex items-center gap-2">
                                    <Calendar className="w-3.5 h-3.5 text-[#165CCC]/70 shrink-0" />
                                    <span className="font-mono-num">
                                      {comp.startDate} ~ {comp.endDate}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Building2 className="w-3.5 h-3.5 text-[#165CCC]/70 shrink-0" />
                                    <span className="truncate" title={comp.organizer}>
                                      主办方：{comp.organizer}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* 右侧：通知公告（磨砂白边圆角卡片容器，占 5 列） */}
                <div className="lg:col-span-5 aic-card p-6 sm:p-7 flex flex-col">
                  {/* 卡片头部 */}
                  <div className="relative flex items-center justify-between pb-4 mb-4 border-b border-blue-100/70">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#165CCC]/10 text-[#165CCC] flex items-center justify-center">
                        <Volume2 className="w-4 h-4" />
                      </div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] tracking-tight">通知公告</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setInitialSelectedNoticeId(null);
                        setCurrentView('notices');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-3.5 py-1 rounded-full bg-white/80 hover:bg-[#165CCC] text-xs font-semibold text-[#232A65]/75 hover:text-white border border-blue-100/80 flex items-center gap-0.5 transition-all cursor-pointer"
                    >
                      <span>更多公告</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <span className="absolute bottom-0 left-0 w-24 h-[2.5px] bg-gradient-to-r from-[#165CCC] to-[#84AFFF] rounded-full" />
                  </div>

                  {/* 通知公告列表 */}
                  <div className="flex-1 divide-y divide-blue-100/60 flex flex-col justify-between">
                    {publishedNotices.slice(0, 6).map((notice, index) => (
                      <div
                        key={notice.id}
                        onClick={() => {
                          setInitialSelectedNoticeId(notice.id);
                          setCurrentView('notice-detail');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="group py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3 cursor-pointer rounded-lg hover:bg-white/60 px-2 -mx-2 transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          {notice.isPinned ? (
                            <span className="mt-0.5 px-2 py-0.5 rounded-full bg-red-50 text-[#F53F3F] border border-red-200/80 text-[11px] font-bold leading-none shrink-0">
                              置顶
                            </span>
                          ) : (
                            <span className="mt-0.5 px-2 py-0.5 rounded-full bg-[#165CCC]/10 text-[#165CCC] border border-[#165CCC]/20 text-[11px] font-semibold leading-none shrink-0">
                              {notice.category || '通知'}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <h3
                              className={`text-sm leading-snug line-clamp-1 transition-colors ${
                                index === 0 || notice.isPinned
                                  ? 'font-bold text-[#232A65] group-hover:text-[#165CCC]'
                                  : 'font-medium text-[#232A65]/85 group-hover:text-[#165CCC]'
                              }`}
                              title={notice.title}
                            >
                              {notice.title}
                            </h3>
                            <div className="mt-1 flex items-center gap-2 text-[11px] text-[#232A65]/55">
                              <span className="truncate">{notice.department}</span>
                              {notice.attachments && notice.attachments.length > 0 && (
                                <span className="text-[#165CCC] font-medium shrink-0">
                                  · 含附件
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <span className="text-xs text-[#232A65]/55 group-hover:text-[#165CCC] font-mono-num shrink-0 pt-0.5 transition-colors">
                          {notice.fullDate || notice.date}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 模块三：赛事新闻（磨砂白边通栏卡片，左图右文列表） */}
            <section
              id="news-section"
              className="scroll-mt-20 aic-card p-6 sm:p-7"
            >
              {/* 卡片头部 */}
              <div className="relative flex items-center justify-between pb-4 mb-5 border-b border-blue-100/70">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#165CCC]/10 text-[#165CCC] flex items-center justify-center">
                    <Newspaper className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] tracking-tight">赛事新闻</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setInitialSelectedNewsId(null);
                    setCurrentView('news');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-1 rounded-full bg-white/80 hover:bg-[#165CCC] text-xs font-semibold text-[#232A65]/75 hover:text-white border border-blue-100/80 flex items-center gap-0.5 transition-all cursor-pointer"
                >
                  <span>更多新闻</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <span className="absolute bottom-0 left-0 w-24 h-[2.5px] bg-gradient-to-r from-[#165CCC] to-[#84AFFF] rounded-full" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* 左侧：头条大图新闻 */}
                <div
                  onClick={() => {
                    setInitialSelectedNewsId(featuredNews.id);
                    setCurrentView('news-detail');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="lg:col-span-5 flex flex-col justify-between cursor-pointer group bg-white/60 hover:bg-white p-4 rounded-2xl border border-white transition-all shadow-2xs hover:shadow-md"
                >
                  <div className="mb-3.5 overflow-hidden rounded-[14px]">
                    <FeaturedNewsIllustration />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#232A65] group-hover:text-[#165CCC] transition-colors line-clamp-1 mb-2">
                    {featuredNews.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#232A65]/70 line-clamp-2 leading-relaxed mb-3">
                    {featuredNews.summary}
                  </p>
                  <div className="text-xs text-[#232A65]/55 flex items-center gap-3">
                    <span>来源：{featuredNews.source}</span>
                    <span>|</span>
                    <span className="font-mono-num">{featuredNews.date}</span>
                  </div>
                </div>

                {/* 右侧：新闻列表 */}
                <div className="lg:col-span-7 divide-y divide-blue-100/60 flex flex-col justify-between">
                  {listNews.slice(0, 3).map((item, idx) => (
                    <article
                      key={item.id}
                      onClick={() => {
                        setInitialSelectedNewsId(item.id);
                        setCurrentView('news-detail');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="py-4 first:pt-1 last:pb-1 group cursor-pointer rounded-xl hover:bg-white/60 px-3 -mx-3 transition-colors"
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        {idx === 0 && (
                          <span
                            className="inline-block w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-l-[7px] border-l-[#165CCC] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <h3
                          className={`text-base font-bold transition-colors leading-snug truncate ${
                            idx === 0
                              ? 'text-[#165CCC]'
                              : 'text-[#232A65] group-hover:text-[#165CCC]'
                          }`}
                        >
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-sm text-[#232A65]/70 line-clamp-1 mb-2">
                        {item.summary}
                      </p>
                      <div className="text-xs text-[#232A65]/55 flex items-center gap-3">
                        <span>来源：{item.source}</span>
                        <span>|</span>
                        <span className="font-mono-num">{item.date}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* 模块四：赛事动态（与赛事动态页排序一致，展示前 5 条最新动态） */}
            <section
              id="moments-section"
              className="scroll-mt-20 aic-card p-6 sm:p-7"
            >
              {/* 卡片头部 */}
              <div className="relative flex items-center justify-between gap-3 pb-4 mb-6 border-b border-blue-100/70">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#165CCC]/10 text-[#165CCC] flex items-center justify-center">
                    <Film className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] tracking-tight">赛事动态</h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setInitialSelectedMomentId(null);
                    setCurrentView('moments');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-1 rounded-full bg-white/80 hover:bg-[#165CCC] text-xs font-semibold text-[#232A65]/75 hover:text-white border border-blue-100/80 flex items-center gap-0.5 transition-all cursor-pointer"
                >
                  <span>更多动态</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <span className="absolute bottom-0 left-0 w-24 h-[2.5px] bg-gradient-to-r from-[#165CCC] to-[#84AFFF] rounded-full" />
              </div>

              {/* 5 列动态卡片阵列 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {publishedHomeMoments.map((moment) => (
                  <div
                    key={moment.id}
                    onClick={() => {
                      setInitialSelectedMomentId(moment.id);
                      setCurrentView('moment-detail');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group cursor-pointer flex flex-col"
                  >
                    <div className="relative aspect-video overflow-hidden rounded-lg mb-2.5 bg-slate-100 group-hover:shadow-md transition-shadow">
                      <img
                        src={moment.coverImage}
                        alt={moment.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {moment.isPinned && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-amber-500 text-white text-[11px] font-bold shadow-xs">
                          置顶
                        </span>
                      )}
                      {moment.hasVideo && (
                        <div className="absolute inset-0 bg-slate-950/15 group-hover:bg-slate-950/5 transition-colors flex items-center justify-center">
                          <div className="w-9 h-9 rounded-full bg-white/90 group-hover:bg-[#1664FF] text-[#1664FF] group-hover:text-white shadow-sm flex items-center justify-center transition-all duration-200">
                            <Play className="w-4 h-4 ml-0.5 fill-current" />
                          </div>
                        </div>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#1664FF] transition-colors truncate mb-1">
                      {moment.title}
                    </h3>
                    <div className="text-xs text-slate-400 font-mono-num">{moment.date}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* 模块五：实用服务区（左：帮助中心 Markdown 文档节选 + 右：电子证书查询与验证） */}
            <section id="utility-service-section" className="scroll-mt-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
                {/* 左卡片：帮助中心 */}
                <div className="lg:col-span-6 aic-card p-6 sm:p-7 flex flex-col justify-between">
                  <div>
                    <div className="relative flex items-center justify-between pb-4 mb-4 border-b border-blue-100/70">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#165CCC]/10 text-[#165CCC] flex items-center justify-center">
                          <HelpCircle className="w-4 h-4" />
                        </div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] tracking-tight">
                          帮助中心
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentView('help');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-3.5 py-1 rounded-full bg-white/80 hover:bg-[#165CCC] text-xs font-semibold text-[#232A65]/75 hover:text-white border border-blue-100/80 flex items-center gap-0.5 transition-all cursor-pointer"
                      >
                        <span>阅读完整帮助文档</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="absolute bottom-0 left-0 w-24 h-[2.5px] bg-gradient-to-r from-[#165CCC] to-[#84AFFF] rounded-full" />
                    </div>

                    <div className="relative max-h-[290px] overflow-hidden pr-1">
                      <HelpMarkdownDocumentView
                        content={helpCenterContent}
                        compact
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white/95 via-white/80 to-transparent" />
                    </div>
                  </div>

                  <div className="pt-3.5 mt-2 border-t border-blue-100/60 flex items-center justify-between">
                    <span className="text-xs text-[#232A65]/55">
                      已为您节选帮助中心文档顶部高频问题指引
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('help');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-xs font-bold text-[#165CCC] hover:text-[#134B91] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>进入帮助中心查看全文</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 右卡片：获奖证书查询（数据源与后台【证书管理】实时同步） */}
                <div
                  id="cert-section"
                  className="lg:col-span-6 aic-card p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div className="relative flex items-center justify-between pb-4 mb-4 border-b border-blue-100/70">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#165CCC]/10 text-[#165CCC] flex items-center justify-center">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] tracking-tight">
                        获奖证书查询
                      </h2>
                    </div>
                    <span className="absolute bottom-0 left-0 w-40 h-[2.5px] bg-gradient-to-r from-[#165CCC] to-[#84AFFF] rounded-full" />
                  </div>

                  <div className="flex-1 rounded-2xl bg-gradient-to-br from-[#EDF5FF] via-[#E3EFFF] to-[#D4E6FF] border border-white p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5 relative overflow-hidden shadow-inner">
                    <form
                      onSubmit={(e) => handleCertificateSearch(e)}
                      className="flex-1 w-full space-y-3 z-10"
                    >
                      <div>
                        <label className="block text-xs font-semibold text-[#232A65]/80 mb-1.5">
                          证书编号 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={certNumber}
                          onChange={(e) => {
                            setCertNumber(e.target.value);
                            if (certQueryError) setCertQueryError(null);
                          }}
                          placeholder="请输入证书编号"
                          className="w-full px-3.5 py-2.5 bg-white/95 border border-white focus:border-[#165CCC] rounded-xl text-xs sm:text-sm font-mono-num text-[#232A65] placeholder:text-slate-400 focus:outline-none transition-colors shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#232A65]/80 mb-1.5">
                          获奖对象名称 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={certRecipientName}
                          onChange={(e) => {
                            setCertRecipientName(e.target.value);
                            if (certQueryError) setCertQueryError(null);
                          }}
                          placeholder="请输入院校名称、队伍名称、学生或教师姓名"
                          className="w-full px-3.5 py-2.5 bg-white/95 border border-white focus:border-[#165CCC] rounded-xl text-xs sm:text-sm text-[#232A65] placeholder:text-slate-400 focus:outline-none transition-colors shadow-2xs"
                        />
                      </div>

                      {certQueryError && (
                        <div className="text-xs text-red-600 font-semibold">{certQueryError}</div>
                      )}

                      <div>
                        <button
                          type="submit"
                          className="w-full py-2.5 aic-btn-gradient text-white text-xs sm:text-sm font-bold rounded-full cursor-pointer"
                        >
                          立即查询
                        </button>
                      </div>

                      {/* 快捷测试样例填入（实时取自后台证书台账） */}
                      <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-[#232A65]/60">示例：</span>
                        {managedCertificates.slice(0, 3).map((rec) => (
                          <button
                            key={rec.id}
                            type="button"
                            title={`点击填入：${rec.certNo} / ${rec.recipientName}`}
                            onClick={() =>
                              handleCertificateSearch(undefined, {
                                certNo: rec.certNo,
                                recipientName: rec.recipientName,
                              })
                            }
                            className="px-2.5 py-0.5 rounded-full bg-white/85 hover:bg-[#165CCC] text-[#232A65] hover:text-white border border-white transition-colors cursor-pointer font-mono-num"
                          >
                            {rec.certNo}
                            {rec.status === 'voided' ? '(已作废)' : ''}
                          </button>
                        ))}
                      </div>
                    </form>

                    {/* 右侧 3D 奖杯与获奖证书插画 */}
                    <div className="hidden sm:flex items-center justify-center shrink-0">
                      <CertificateTrophyIllustration />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 模块六：往届回顾（视觉主导海报画廊 · 一行 4-5 张卡片 · 支持左右箭头滑动与无缝横向轮播） */}
            <section
              id="past-reviews-section"
              className="scroll-mt-20 aic-card p-6 sm:p-7"
            >
              <div className="relative flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-blue-100/70">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#165CCC]/10 text-[#165CCC] flex items-center justify-center">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] tracking-tight">
                    往届回顾
                  </h2>
                </div>
                <span className="absolute bottom-0 left-0 w-24 h-[2.5px] bg-[#165CCC] rounded-full" />
              </div>

              {pastReviewAutoScroll ? (
                <div className="relative overflow-hidden py-2">
                  <div className="animate-marquee gap-5">
                    {[...sortedPastReviews, ...sortedPastReviews].map((review, idx) => (
                      <button
                        key={`${review.id}-${idx}`}
                        type="button"
                        onClick={() => handleOpenPastReview(review)}
                        className="group w-[260px] sm:w-[272px] shrink-0 text-left rounded-xl bg-white border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-[0_16px_34px_rgba(15,23,42,0.14)] hover:border-[#165CCC]/40 transition-all duration-300 cursor-pointer"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
                          <img
                            src={review.imageUrl}
                            alt={review.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <div className="px-3.5 py-3 bg-white">
                          <div className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-[#165CCC] truncate transition-colors">
                            {review.title}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div
                  ref={pastReviewScrollRef}
                  className="flex gap-4 sm:gap-5 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
                  style={{ scrollbarWidth: 'none' }}
                >
                  {sortedPastReviews.map((review) => (
                    <button
                      key={review.id}
                      type="button"
                      onClick={() => handleOpenPastReview(review)}
                      className="group snap-start shrink-0 w-[78%] sm:w-[45%] md:w-[31%] lg:w-[23.5%] xl:w-[19%] min-w-[235px] text-left rounded-xl bg-white border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-[0_18px_36px_rgba(15,23,42,0.14)] hover:border-[#165CCC]/40 transition-all duration-300 cursor-pointer"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
                        <img
                          src={review.imageUrl}
                          alt={review.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="px-3.5 py-3 bg-white">
                        <div
                          className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-[#165CCC] truncate transition-colors"
                          title={review.title}
                        >
                          {review.title}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* 模块七：主办单位（统一首页板块标题格式 + 去掉上方小标题 + 使用上传的中国信息安全测评中心官方LOGO） */}
            <section
              id="guidance-hosts-section"
              className="scroll-mt-20 aic-card p-6 sm:p-7"
            >
              <div className="relative flex items-center justify-between pb-4 mb-6 border-b border-blue-100/70">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#165CCC]/10 text-[#165CCC] flex items-center justify-center">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] tracking-tight">
                    主办单位
                  </h2>
                </div>
                <span className="absolute bottom-0 left-0 w-24 h-[2.5px] bg-[#165CCC] rounded-full" />
              </div>

              <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] divide-y md:divide-y-0 md:divide-x divide-slate-200 py-3">
                {/* 左侧：中国信息安全测评中心 */}
                <div className="flex items-center justify-center text-center py-4 md:py-3 md:px-6">
                  <div className="flex items-center justify-center gap-3.5">
                    <img
                      src="/assets/aistudio/____logo___b6f26cdb.png"
                      alt="中国信息安全测评中心"
                      className="w-10 h-10 object-contain shrink-0"
                    />
                    <span className="text-base sm:text-lg font-bold text-slate-900 tracking-wide whitespace-nowrap">
                      中国信息安全测评中心
                    </span>
                  </div>
                </div>

                {/* 右侧：教育部高等学校网络空间安全专业教学指导委员会 */}
                <div className="flex items-center justify-center text-center pt-6 pb-2 md:py-3 md:px-6">
                  <div className="flex items-center justify-center gap-2.5 sm:gap-3.5">
                    {/* 庄重学术教指委徽标 SVG */}
                    <svg
                      className="w-8 h-8 sm:w-9 sm:h-9 text-slate-800 shrink-0"
                      viewBox="0 0 36 36"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle cx="18" cy="18" r="16" stroke="currentColor" strokeWidth="1.5" />
                      <path
                        d="M18 10.5L26.5 14.8L18 19.1L9.5 14.8L18 10.5Z"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M12.8 16.8V22.2C12.8 23.6 15.1 25 18 25C20.9 25 23.2 23.6 23.2 22.2V16.8"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                      <path d="M26.5 15V21" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                    <span className="text-[13px] sm:text-base lg:text-lg font-bold text-slate-900 tracking-normal lg:tracking-wide leading-snug whitespace-nowrap">
                      教育部高等学校网络空间安全专业教学指导委员会
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </main>
        </>
      )}

      {/* 页脚（参考 aicomp.cn 的 .Str-footer 清透冰蓝科技感建筑波纹页脚，取代沉闷纯黑底色） */}
      <footer className="aic-footer mt-12">
        {/* 底部科技几何流线装饰背景 */}
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
          viewBox="0 0 1920 360"
          fill="none"
          preserveAspectRatio="xMidYBottom slice"
        >
          <path
            d="M-100 320 C 380 180, 920 380, 1460 210 C 1690 140, 1840 220, 2020 180 L 2020 360 L -100 360 Z"
            fill="#FFFFFF"
            fillOpacity="0.45"
          />
          <path
            d="M-60 260 C 460 360, 1040 120, 1620 280 C 1780 320, 1900 260, 2000 240"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeOpacity="0.7"
          />
        </svg>

        <div className="relative z-10 max-w-[1440px] 2xl:max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-xs text-[#232A65]/65 font-mono-num">
            Copyright © 中国信息安全测评中心 版权所有 · 京ICP备14044185号-4
          </div>
        </div>
      </footer>

      {/* =====================================================================
          安全风控提醒：异地登录站内弹出提醒（指标2）
         ===================================================================== */}
      {abnormalLocationModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-amber-600 to-amber-500 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-bold text-base">异地登录安全提醒</span>
              </div>
              <button
                type="button"
                onClick={() => setAbnormalLocationModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-800 leading-relaxed">
                系统检测到您本次登录的 IP 归属地与常用登录地不符，请注意账号安全：
              </p>
              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs space-y-1.5 font-mono-num text-slate-700">
                <div>常用登录 IP：{abnormalLocationModal.lastIp} ({abnormalLocationModal.lastLoc})</div>
                <div className="text-amber-900 font-bold">
                  本次登录 IP：{abnormalLocationModal.currIp} ({abnormalLocationModal.currLoc})
                </div>
              </div>
              <div className="text-xs text-slate-500 leading-relaxed">
                系统已同步向您的预留邮箱（<span className="font-mono-num">{abnormalLocationModal.email}</span>）异步发送异地登录安全提醒邮件。如非本人操作，请立即前往个人中心修改密码。
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setAbnormalLocationModal(null)}
                  className="px-5 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  我知道了（确认是本人操作）
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          情形 1：未登录时点击“立即报名”拦截弹窗
          提示：“您尚未登录，请先登录后再报名。”
          操作：【稍后再说】/【去登录】（跳转登录页，登录成功后返回当前赛事详情页）
         ===================================================================== */}
      {unloggedInterceptModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-[#134B91] to-[#165CCC] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-blue-200" />
                <span className="font-bold text-base">登录提示</span>
              </div>
              <button
                type="button"
                onClick={() => setUnloggedInterceptModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                您尚未登录，请先登录后再报名。
              </p>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setUnloggedInterceptModal(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  稍后再说
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const compId = unloggedInterceptModal.competitionId;
                    setUnloggedInterceptModal(null);
                    setSelectedCompetitionId(compId);
                    setPostLoginRedirectView('competition-detail');
                    setAuthInitialTab('login');
                    setCurrentView('auth');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-5 py-2.5 aic-btn-gradient text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  去登录
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          情形 5：报名在期限内，教师误点报名拦截弹窗
          提示：本赛事仅支持学生创建队伍。您当前的认证身份为教师，请等待学生队长向您发起组队邀请。
          按钮：【我知道了】（点击后关闭弹窗）
         ===================================================================== */}
      {teacherInterceptModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-[#134B91] to-[#165CCC] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-300" />
                <span className="font-bold text-base">报名提示</span>
              </div>
              <button
                type="button"
                onClick={() => setTeacherInterceptModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                本赛事仅支持学生创建队伍。您当前的认证身份为教师，请等待学生队长向您发起组队邀请。
              </p>
              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setTeacherInterceptModal(null)}
                  className="px-5 py-2.5 aic-btn-gradient text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  我知道了
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          情形 6：报名在期限内，学生认证未完成（包含：未实名、未完成学生认证（未申请、审核中、已驳回））
          提示：“报名参赛需完成【学生认证】。请前往个人中心完成认证或查看审核进度，审核通过后方可发起报名。”
          操作：【稍后再说】/【前往用户认证】（点击后进入个人中心用户认证）
         ===================================================================== */}
      {unverifiedInterceptModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-amber-600 text-white flex items-center justify-between">
              <span className="font-bold text-base">报名资格拦截校验</span>
              <button
                type="button"
                onClick={() => setUnverifiedInterceptModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                报名参赛需完成【学生认证】。请前往个人中心完成认证或查看审核进度，审核通过后方可发起报名。
              </p>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setUnverifiedInterceptModal(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  稍后再说
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUnverifiedInterceptModal(null);
                    setUserCenterInitialTab('certification');
                    setCurrentView('user-center');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-5 py-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  前往用户认证
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          情形 7：报名在期限内，学生已有报名队伍 -> 弹窗提示已有队伍，并提供【取消】【前往我的报名】按钮
         ===================================================================== */}
      {existingTeamInterceptModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] to-[#0284C7] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-300" />
                <span className="font-bold text-base">已有报名队伍提示</span>
              </div>
              <button
                type="button"
                onClick={() => setExistingTeamInterceptModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                系统检测到您已在该赛事《{existingTeamInterceptModal.competitionTitle}》下拥有队伍，同一赛事每人仅限归属一支参赛队伍。
              </p>
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-1.5 text-slate-700">
                <div>
                  当前关联队伍：<strong className="text-[#0369A1]">{existingTeamInterceptModal.teamName}</strong>
                </div>
                <div>
                  您的队内身份：<span className="font-semibold">{existingTeamInterceptModal.roleDesc}</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                您可以直接前往个人中心【我的报名】查看队伍进度、管理成员或继续编辑草稿。
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const compId = existingTeamInterceptModal.competitionId;
                    const trk = existingTeamInterceptModal.selectedSubTrackName;
                    setExistingTeamInterceptModal(null);
                    setSelectedCompetitionId(compId);
                    setRegInitialSubTrack(trk);
                    setEditingDraftTeam(null);
                    setCurrentView('registration-form');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-[11px] text-slate-400 hover:text-[#0284C7] underline cursor-pointer"
                  title="供演示体验报名表单填写页"
                >
                  演示辅助：忽略拦截进入填表页
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExistingTeamInterceptModal(null)}
                    className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const compId = existingTeamInterceptModal.competitionId;
                      const matched = competitions.find((c) => c.id === compId);
                      setExistingTeamInterceptModal(null);
                      setUserCenterRegCategoryTab(
                        matched?.competitionType === '作品赛' ? 'works' : 'defense'
                      );
                      setUserCenterInitialTab('registrations');
                      setCurrentView('user-center');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-5 py-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer"
                  >
                    前往我的报名
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 赛事详情页、通知公告详情页、赛事新闻详情页、赛事动态详情页、帮助中心均已采用独立二级页面展示 */}

      {/* 获奖证书查询结果弹窗（实时联动后台证书台账，仅展示获奖信息字段） */}
      {certSearchResult && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl my-8">
            <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] to-[#0284C7] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-sky-300" />
                <span className="font-bold text-base">“XX杯”获奖证书查询结果</span>
              </div>
              <button
                type="button"
                onClick={() => setCertSearchResult(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[82vh] overflow-y-auto">
              {certSearchResult.records.length === 0 ? (
                <div className="text-center py-8 space-y-3">
                  <div className="text-base font-bold text-slate-800">
                    {certSearchResult.message || '未查询到匹配的证书记录，请核对证书编号与获奖对象名称是否一致'}
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    请确认输入的证书编号与获奖对象名称（院校、队伍、学生或教师姓名）完整一致；您也可点击下方测试样例体验真实查询（含有效与已作废示例）：
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    {managedCertificates.slice(0, 4).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() =>
                          handleCertificateSearch(undefined, {
                            certNo: r.certNo,
                            recipientName: r.recipientName,
                          })
                        }
                        className="px-3 py-1.5 text-xs bg-sky-50 text-[#0284C7] border border-sky-200 rounded-lg font-mono-num cursor-pointer"
                      >
                        {r.certNo} · {r.recipientName}
                        {r.status === 'voided' ? ' [已作废]' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {certSearchResult.records.map((rec) => {
                    const liveCert =
                      managedCertificates.find((c) => c.id === rec.id) || rec;
                    const isVoided = liveCert.status === 'voided';
                    return (
                      <div key={liveCert.id} className="space-y-4 text-xs sm:text-sm">
                        {isVoided ? (
                          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 space-y-1.5">
                            <div className="flex items-center gap-2 font-extrabold text-sm">
                              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                              <span>证书状态：已作废 / 已失效</span>
                            </div>
                            <div className="text-xs font-mono-num text-red-800">
                              作废时间：{liveCert.voidedAt || '-'} · 作废原因：{liveCert.voidReason || '-'}
                            </div>
                            {liveCert.reissueNewCertNo && (
                              <div className="text-xs font-mono-num text-red-800">
                                关联补办新证书编号：<strong>{liveCert.reissueNewCertNo}</strong>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 font-extrabold text-sm">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>证书状态：真实有效</span>
                            </div>
                            <span className="text-xs font-mono-num text-emerald-700">
                              证书编号：{liveCert.certNo}
                            </span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                          <div>
                            <div className="text-slate-500 mb-0.5">证书编号</div>
                            <div className="font-mono-num font-bold text-slate-900">
                              {liveCert.certNo}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 mb-0.5">发证日期</div>
                            <div className="font-mono-num font-semibold text-slate-900">
                              {liveCert.issueDate}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 mb-0.5">赛事类别</div>
                            <div className="font-semibold text-slate-900">
                              {liveCert.competitionCategory}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 mb-0.5">关联赛事</div>
                            <div className="font-semibold text-slate-900">
                              {liveCert.competitionTitle}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 mb-0.5">奖项名称</div>
                            <div className="font-extrabold text-[#0369A1]">
                              {liveCert.awardName}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 mb-0.5">获奖对象类型</div>
                            <div className="font-semibold text-slate-900">
                              {liveCert.recipientType}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 mb-0.5">获奖对象名称</div>
                            <div className="font-extrabold text-slate-900">
                              {liveCert.recipientName}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 mb-0.5">所属院校</div>
                            <div className="font-semibold text-slate-900">
                              {liveCert.university}
                            </div>
                          </div>
                          {liveCert.teamName && (
                            <div>
                              <div className="text-slate-500 mb-0.5">所属队伍</div>
                              <div className="font-semibold text-slate-900">
                                {liveCert.teamName}
                              </div>
                            </div>
                          )}
                          {liveCert.captainName && (
                            <div>
                              <div className="text-slate-500 mb-0.5">队长姓名</div>
                              <div className="font-semibold text-slate-900">
                                {liveCert.captainName}
                              </div>
                            </div>
                          )}
                          {liveCert.membersSummary && (
                            <div className="sm:col-span-2">
                              <div className="text-slate-500 mb-0.5">团队成员</div>
                              <div className="font-medium text-slate-800">
                                {liveCert.membersSummary}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewCertModalData({
                                certNo: liveCert.certNo,
                                competitionTitle: liveCert.competitionTitle,
                                competitionCategory: liveCert.competitionCategory,
                                awardName: liveCert.awardName,
                                recipientType: liveCert.recipientType,
                                recipientName: liveCert.recipientName,
                                university: liveCert.university,
                                teamName: liveCert.teamName,
                                captainName: liveCert.captainName,
                                membersSummary: liveCert.membersSummary,
                                issueDate: liveCert.issueDate,
                                status: liveCert.status,
                                voidReason: liveCert.voidReason,
                                voidedAt: liveCert.voidedAt,
                                reissueNewCertNo: liveCert.reissueNewCertNo,
                              })
                            }
                            className="px-4 py-2 rounded-lg bg-[#165CCC] hover:bg-[#134B91] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>预览证书</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <UniversalCertificatePreviewModal
        data={previewCertModalData}
        onClose={() => setPreviewCertModalData(null)}
      />

      {allUniversitiesModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between">
              <span className="font-bold text-base">全国重点参赛高校名录（部分展示）</span>
              <button
                type="button"
                onClick={() => setAllUniversitiesModalOpen(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[70vh] overflow-y-auto">
              {UNIVERSITY_PARTNERS.map((uni) => (
                <div
                  key={uni.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col items-center text-center"
                >
                  <UniversityCrest uni={uni} />
                  <div className="text-sm font-bold text-slate-900 mt-2">{uni.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {uni.region} · 已报{' '}
                    <span className="font-mono-num font-bold text-[#0284C7]">{uni.teamsCount}</span> 队
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedOrgModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between">
              <span className="font-bold text-sm">领导机构职责说明 · {selectedOrgModal.role}</span>
              <button
                type="button"
                onClick={() => setSelectedOrgModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900">{selectedOrgModal.name}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {selectedOrgModal.description}
              </p>
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedOrgModal(null)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  关闭
                </button>
                <a
                  href={selectedOrgModal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
                >
                  <span>访问机构官网</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 消息操作顶部轻提示 Toast */}
      {msgActionToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[80] px-5 py-2.5 bg-slate-900/95 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{msgActionToast}</span>
        </div>
      )}

      {/* 入队邀请快捷操作拦截弹窗：未完成实名/学籍认证时弹窗提示并跳转【用户认证】Tab */}
      {inviteVerifyInterceptModal && (
        <div className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-amber-500 to-amber-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-bold text-sm">请先完成认证</span>
              </div>
              <button
                type="button"
                onClick={() => setInviteVerifyInterceptModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                系统检测到您的账号尚未完成<strong>实名认证与学籍/教职工认证</strong>，暂无法同意加入队伍
                {inviteVerifyInterceptModal.teamLabel ? (
                  <span className="font-bold text-[#0284C7]">【{inviteVerifyInterceptModal.teamLabel}】</span>
                ) : null}
                。请先完成认证后再处理入队邀请。
              </div>
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setInviteVerifyInterceptModal(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  稍后再说
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInviteVerifyInterceptModal(null);
                    setBellDropdownOpen(false);
                    setUserCenterInitialTab('certification');
                    setCurrentView('user-center');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-5 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  确定（去认证）
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 专家进入评审后台准入校验拦截弹窗 */}
      {expertBackendInterceptModal && (
        <div className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-red-500 to-amber-500 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-bold text-sm">暂不可进入专家评审后台</span>
              </div>
              <button
                type="button"
                onClick={() => setExpertBackendInterceptModal(null)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                {expertBackendInterceptModal.reason}
              </div>
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setExpertBackendInterceptModal(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  我知道了
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpertBackendInterceptModal(null);
                    setUserCenterInitialTab('expert-cert');
                    setCurrentView('user-center');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-5 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  前往【专家认证】
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 首页往届回顾详情弹窗（展示详细字段与 Markdown 内容详情） */}
      {activePastReviewModal && (
        <div
          className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setActivePastReviewModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full my-6 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#0F172A] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="px-2.5 py-0.5 rounded bg-white/15 border border-white/25 text-xs font-extrabold font-mono shrink-0">
                  {activePastReviewModal.year} 届
                </span>
                <h3 className="font-extrabold text-sm sm:text-base text-white truncate">
                  {activePastReviewModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePastReviewModal(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* 封面海报与基础元数据 */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                <div className="md:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-slate-950 aspect-[16/10] md:aspect-auto md:min-h-[180px]">
                  <img
                    src={activePastReviewModal.imageUrl}
                    alt={activePastReviewModal.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="md:col-span-7 rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col justify-between gap-3 text-xs">
                  <div className="space-y-2.5">
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 block">回顾主题标题</span>
                      <div className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5 leading-snug">
                        {activePastReviewModal.title}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-200/80">
                      <div>
                        <span className="text-[11px] font-bold text-slate-400 block">所属届次</span>
                        <span className="font-mono font-bold text-[#0369A1] text-sm">
                          {activePastReviewModal.year} 届
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-slate-400 block">最近更新</span>
                        <span className="font-mono font-semibold text-slate-700">
                          {activePastReviewModal.updatedAt || '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 内容详情（Markdown 富文本渲染） */}
              <div className="rounded-xl border border-slate-200/90 bg-white p-5">
                <div className="text-xs font-extrabold text-slate-800 pb-2.5 mb-3 border-b border-slate-100 flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-[#0284C7]" />
                  <span>往届回顾内容详情</span>
                </div>
                <HelpMarkdownDocumentView
                  content={
                    activePastReviewModal.contentMarkdown?.trim() ||
                    `## ${activePastReviewModal.title}\n\n${activePastReviewModal.year} 届“长城杯”网数智安全大赛圆满落幕，欢迎点击下方按钮进入该届优秀作品典藏回顾。`
                  }
                  compact
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActivePastReviewModal(null)}
                className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 站内全局全文检索弹窗（覆盖赛事新闻、通知公告、赛事动态） */}
      <GlobalSiteSearchModal
        isOpen={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        newsList={allFrontendNews}
        momentsList={allFrontendMoments}
        noticesList={publishedNotices}
        onNavigateToNews={(newsId) => {
          setInitialSelectedNewsId(newsId);
          setCurrentView('news-detail');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToMoment={(momentId) => {
          setInitialSelectedMomentId(momentId);
          setCurrentView('moment-detail');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToNotice={(noticeId) => {
          setInitialSelectedNoticeId(noticeId);
          setCurrentView('notice-detail');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
