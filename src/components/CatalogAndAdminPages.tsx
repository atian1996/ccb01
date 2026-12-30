import React, { useState, useMemo } from 'react';
import {
  Shield,
  Search,
  Calendar,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  Layers,
  Clock,
  Tag,
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  LayoutDashboard,
  ExternalLink,
  Bold,
  Heading1,
  Heading2,
  List,
  Code,
  Quote,
  Minus,
  ChevronRight,
  ChevronDown,
  Building2,
  X,
  Users,
  Video,
  BookOpen,
  Paperclip,
  Download,
  RotateCcw,
  Image as ImageIcon,
} from 'lucide-react';
import {
  type CompetitionCatalogItem,
  type CompetitionType,
  type CompetitionSubTrack,
  type CompetitionScheduleStage,
  type CompetitionRegistrationMode,
  type CompetitionAttachment,
  computeCompetitionStatus,
  getCompetitionStatusLabel,
  sortCompetitionCatalogItems,
  type CompetitionCalculatedStatus,
  type HomeBannerConfig,
  type DivisionRecord,
  INITIAL_HOME_BANNERS,
  INITIAL_RECOMMENDED_COMP_IDS,
  INITIAL_DIVISIONS,
  HELP_CENTER_MARKDOWN_DOC,
} from '../data/competitionData';
import { TrackCoverIllustration } from './VisualArtwork';
import {
  type EventRegistrationConfig,
  type BackendAdminRoleType,
  computeRegistrationConfigStatus,
  getRegistrationStatusMeta,
  createDefaultRegistrationConfig,
  AdminRegistrationManagement,
} from './AdminRegistrationManagement';
import { AdminWorksRegistrationManagement } from './AdminWorksRegistrationManagement';
import {
  INITIAL_WORKS_REGISTRATION_CONFIGS,
  INITIAL_WORKS_TEAMS,
  INITIAL_WORKS_PROMOTION_BATCHES,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
  type WorksSchoolPromotionBatch,
} from '../data/worksCompetitionData';
import type { CaptainTeamRecord, PlatformDirectoryUser } from './TeamRegistrationSystem';
import type { AuditLogEntry } from './AuthAndUserCenter';
import {
  AdminInstitutionManagement,
  AdminNewsManagement,
  AdminMomentsManagement,
  AdminNoticesManagement,
  AdminVerificationManagement,
  AdminHomeConfigManagement,
  AdminDivisionManagement,
  AdminHelpCenterManagement,
  type InstitutionRecord,
  type ManagedNewsItem,
  type ManagedMomentItem,
  type ManagedNoticeItem,
  type VerificationApplicationRecord,
} from './InstitutionAndContentManagement';
import { AdminUserManagement } from './AdminUserManagement';
import { AdminExcellentWorksManagement } from './ExcellentWorksPortal';
import {
  AdminSecretariatVerificationManagement,
  INITIAL_SECRETARIAT_CERT_RECORDS,
  type SecretariatAdminCertRecord,
} from './AdminSecretariatVerificationManagement';
import {
  INITIAL_PAST_REVIEWS,
  INITIAL_EXCELLENT_WORKS,
  type PastReviewItem,
  type ExcellentWorkItem,
} from '../data/excellentWorksData';
import {
  INITIAL_EXPERT_CERT_RECORDS,
  validateExpertPortalAccess,
  type ExpertCertApplicationRecord,
  type UserExpertCertState,
} from '../data/expertAndReviewData';
import { AdminExpertCertificationManagement } from './AdminExpertCertificationManagement';
import { AdminWorksReviewManagement } from './AdminWorksReviewManagement';
import { AdminAnalyticsDashboard } from './AdminAnalyticsDashboard';
import { AdminCertificateManagement } from './AdminCertificateManagement';
import { AdminAuditLogsManagement } from './AdminAuditLogsManagement';
import { AdminSecurityPolicy } from './AdminSecurityPolicy';
import { AdminStorageReconciliationManagement } from './AdminStorageReconciliationManagement';
import {
  AdminMailTemplatesManagement,
  AdminMailQueueManagement,
} from './AdminNotificationManagement';
import {
  INITIAL_MAIL_TEMPLATES,
  INITIAL_MAIL_QUEUE,
  createReviewAssignMailRecord,
  type MailTemplateItem,
  type MailQueueRecord,
} from '../data/mailNotificationData';
import {
  INITIAL_CERTIFICATE_TEMPLATES,
  INITIAL_MANAGED_CERTIFICATES,
  INITIAL_CERT_QUERY_LOGS,
  type ManagedCertificateRecord,
  type CertificateTemplate,
  type CertQueryAuditLog,
} from '../data/certificateData';
import {
  Settings,
  UserCog,
  Volume2,
  ShieldCheck,
  GraduationCap,
  UserCheck,
  Sparkles,
  MapPin,
  HelpCircle,
  Award,
  ClipboardCheck,
  BarChart3,
  ScrollText,
  Database,
  Mail,
  Send,
} from 'lucide-react';

// ============================================================================
// 通用组件 1：赛事封面渲染器（支持自定义图片 URL / 本地上传 Base64 或内置 SVG 视觉封面）
// ============================================================================
export const CompetitionCoverRender: React.FC<{
  coverTheme: 'network' | 'data' | 'ai';
  customCoverUrl?: string;
  status: CompetitionCalculatedStatus;
  className?: string;
}> = ({ coverTheme, customCoverUrl, status, className = 'w-full h-full' }) => {
  const [imgError, setImgError] = useState(false);

  const mappedTrackStatus: 'registering' | 'upcoming' | 'ended' =
    status === 'ongoing' ? 'registering' : status === 'upcoming' ? 'upcoming' : 'ended';

  if (customCoverUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={customCoverUrl}
          alt="赛事封面"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div className={className}>
      <TrackCoverIllustration type={coverTheme} status={mappedTrackStatus} />
    </div>
  );
};

// ============================================================================
// 通用组件 2：轻量级高保真 Markdown 文档渲染器（用于赛事详情页左栏 & 后台编辑器实时预览）
// ============================================================================
export const MarkdownDocumentRenderer: React.FC<{ content: string }> = ({ content }) => {
  const renderInline = (text: string) => {
    // 处理行内代码 `code`、加粗 **bold** 与链接 [label](url)
    const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
    return tokens.map((token, idx) => {
      if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
        return (
          <code
            key={idx}
            className="px-1.5 py-0.5 mx-0.5 text-xs font-mono-num bg-sky-50 text-[#0369A1] border border-sky-200/80 rounded"
          >
            {token.slice(1, -1)}
          </code>
        );
      }
      if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
        return (
          <strong key={idx} className="font-bold text-slate-900">
            {token.slice(2, -2)}
          </strong>
        );
      }
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, linkLabel, linkHref] = linkMatch;
        return (
          <a
            key={idx}
            href={linkHref}
            download={linkLabel.replace(/^📎\s*附件：/, '').replace(/\s*\([^)]*\)$/, '')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 text-xs font-semibold transition-colors"
          >
            <Paperclip className="w-3 h-3 shrink-0" />
            <span>{linkLabel}</span>
          </a>
        );
      }
      return <React.Fragment key={idx}>{token}</React.Fragment>;
    });
  };

  const blocks = useMemo(() => {
    const lines = (content || '').split('\n');
    const parsed: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // 代码块 ```
      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // 跳过结束 ```
        parsed.push(
          <div
            key={`code-${i}`}
            className="my-4 rounded-xl overflow-hidden border border-slate-800 bg-[#0B192C] text-slate-200 shadow-xs"
          >
            {lang && (
              <div className="px-4 py-1.5 bg-slate-900/90 border-b border-slate-800 text-[11px] font-mono-num text-sky-400 uppercase tracking-wider">
                {lang}
              </div>
            )}
            <pre className="p-4 text-xs font-mono-num leading-relaxed overflow-x-auto">
              <code>{codeLines.join('\n')}</code>
            </pre>
          </div>
        );
        continue;
      }

      // 分割线 ---
      if (/^---+$/.test(trimmed)) {
        parsed.push(<hr key={`hr-${i}`} className="my-6 border-slate-200" />);
        i++;
        continue;
      }

      // 标题 H1 / H2 / H3
      if (trimmed.startsWith('# ')) {
        parsed.push(
          <h1
            key={`h1-${i}`}
            className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-6 first:mt-0 mb-3 pb-2.5 border-b border-slate-200"
          >
            {renderInline(trimmed.slice(2))}
          </h1>
        );
        i++;
        continue;
      }
      if (trimmed.startsWith('## ')) {
        parsed.push(
          <h2
            key={`h2-${i}`}
            className="text-lg font-bold text-slate-900 tracking-tight mt-6 first:mt-0 mb-2.5 flex items-center gap-2"
          >
            <span className="w-1.5 h-4 rounded-full bg-[#0284C7] shrink-0" />
            <span>{renderInline(trimmed.slice(3))}</span>
          </h2>
        );
        i++;
        continue;
      }
      if (trimmed.startsWith('### ')) {
        parsed.push(
          <h3 key={`h3-${i}`} className="text-base font-bold text-slate-800 mt-4 mb-2">
            {renderInline(trimmed.slice(4))}
          </h3>
        );
        i++;
        continue;
      }

      // 引用块 >
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        parsed.push(
          <blockquote
            key={`quote-${i}`}
            className="my-4 pl-4 pr-4 py-3 border-l-4 border-[#0284C7] bg-sky-50/70 rounded-r-lg text-sm text-slate-700 leading-relaxed"
          >
            {quoteLines.map((ql, qIdx) => (
              <p key={qIdx} className="mb-1 last:mb-0">
                {renderInline(ql)}
              </p>
            ))}
          </blockquote>
        );
        continue;
      }

      // 无序列表 - 或 *
      if (/^[-*]\s+/.test(trimmed)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          listItems.push(lines[i].replace(/^\s*[-*]\s+/, ''));
          i++;
        }
        parsed.push(
          <ul key={`ul-${i}`} className="my-3 space-y-2 list-disc pl-5 text-sm text-slate-700 leading-relaxed">
            {listItems.map((li, lIdx) => (
              <li key={lIdx}>{renderInline(li)}</li>
            ))}
          </ul>
        );
        continue;
      }

      // 有序列表 1. 2.
      if (/^\d+\.\s+/.test(trimmed)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          listItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        parsed.push(
          <ol key={`ol-${i}`} className="my-3 space-y-2 list-decimal pl-5 text-sm text-slate-700 leading-relaxed">
            {listItems.map((li, lIdx) => (
              <li key={lIdx}>{renderInline(li)}</li>
            ))}
          </ol>
        );
        continue;
      }

      // 普通段落
      parsed.push(
        <p key={`p-${i}`} className="my-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
          {renderInline(trimmed)}
        </p>
      );
      i++;
    }

    return parsed;
  }, [content]);

  return <div className="space-y-1">{blocks}</div>;
};

// ============================================================================
// 状态样式辅助函数
// ============================================================================
function getStatusTextClass(status: CompetitionCalculatedStatus) {
  if (status === 'ongoing') return 'text-emerald-700 font-bold';
  if (status === 'upcoming') return 'text-amber-600 font-bold';
  return 'text-slate-500 font-semibold';
}

function getStatusDotClass(status: CompetitionCalculatedStatus) {
  if (status === 'ongoing') return 'bg-emerald-500 animate-pulse';
  if (status === 'upcoming') return 'bg-amber-500';
  return 'bg-slate-400';
}

/**
 * 将存储的时间字符串（YYYY-MM-DD HH:mm:ss 或 YYYY-MM-DD）转为 datetime-local 控件所需的 YYYY-MM-DDTHH:mm:ss
 */
function toDatetimeLocalValue(val: string, defaultTime = '09:00:00'): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return `2026-10-28T${defaultTime}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T${defaultTime}`;
  }
  const normalized = trimmed.replace(' ', 'T');
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)) {
    return `${normalized}:00`;
  }
  return normalized;
}

/**
 * 将 datetime-local 控件的值标准化为 YYYY-MM-DD HH:mm:ss（精确到时分秒）
 */
function fromDatetimeLocalValue(val: string, defaultTime = '09:00:00'): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed} ${defaultTime}`;
  }
  const spaceSeparated = trimmed.replace('T', ' ');
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}$/.test(spaceSeparated)) {
    return `${spaceSeparated}:00`;
  }
  return spaceSeparated;
}

function formatAttachmentFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ============================================================================
// 前台视图 1：赛事目录页面（一行一个长条形卡片列表）
// ============================================================================
interface CompetitionDirectoryPageProps {
  competitions: CompetitionCatalogItem[];
  onSelectCompetition: (comp: CompetitionCatalogItem) => void;
}

export const CompetitionDirectoryPage: React.FC<CompetitionDirectoryPageProps> = ({
  competitions,
  onSelectCompetition,
}) => {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CompetitionCalculatedStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CompetitionType>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // 前台仅展示公开（isPublic === true）的赛事
  const publicCompetitions = useMemo(
    () => competitions.filter((c) => c.isPublic),
    [competitions]
  );

  const filteredCompetitions = useMemo(() => {
    const matched = publicCompetitions.filter((item) => {
      const calcStatus = computeCompetitionStatus(item.startDate, item.endDate);
      if (statusFilter !== 'all' && calcStatus !== statusFilter) return false;
      const compType = item.competitionType || '防护赛';
      if (typeFilter !== 'all' && compType !== typeFilter) return false;
      if (searchKeyword.trim()) {
        const kw = searchKeyword.trim().toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(kw);
        const matchType = compType.toLowerCase().includes(kw);
        const matchSummary = item.summary.toLowerCase().includes(kw);
        const matchTag = item.customTags.some((t) => t.toLowerCase().includes(kw));
        return matchTitle || matchType || matchSummary || matchTag;
      }
      return true;
    });
    return sortCompetitionCatalogItems(matched);
  }, [publicCompetitions, statusFilter, typeFilter, searchKeyword]);

  const totalPages = Math.max(1, Math.ceil(filteredCompetitions.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedCompetitions = filteredCompetitions.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize
  );

  return (
    <main className="flex-1 w-full">
      <div className="max-w-[1600px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-10">
        {/* 状态筛选（左侧主导航胶囊）、赛事类型下拉框与关键词搜索（右侧操作区） */}
        <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* 左侧主导航：赛事状态筛选（保留磨砂胶囊样式） */}
          <div className="aic-sort-list self-start">
            {(
              [
                { key: 'all', label: '全部赛事' },
                { key: 'ongoing', label: '进行中' },
                { key: 'upcoming', label: '未开始' },
                { key: 'ended', label: '已结束' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setCurrentPage(1);
                  }}
                  className={`aic-sort-item whitespace-nowrap ${
                    active ? 'aic-sort-item-active' : ''
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* 右侧操作区：赛事类型下拉框 + 关键词搜索框 */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
            <div className="relative shrink-0">
              <select
                aria-label="筛选赛事类型"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as 'all' | CompetitionType);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-36 appearance-none pl-4 pr-9 py-2.5 text-xs sm:text-sm font-bold bg-white/85 backdrop-blur-md border border-white rounded-full shadow-xs hover:bg-white focus:bg-white focus:border-[#165CCC] focus:outline-none text-[#232A65] cursor-pointer transition-colors"
              >
                <option value="all">全部类型</option>
                <option value="防护赛">防护赛</option>
                <option value="作品赛">作品赛</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#165CCC]/70 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>

            <div className="relative w-full sm:w-72 xl:w-80 shrink-0">
              <Search className="w-4 h-4 text-[#165CCC]/60 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="搜索比赛名称、简介或标签..."
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white/85 backdrop-blur-md border border-white rounded-full shadow-xs focus:bg-white focus:border-[#165CCC] focus:outline-none text-[#232A65]"
              />
            </div>
          </div>
        </div>

        {/* 一行一个长条形的卡片列表 */}
        {paginatedCompetitions.length === 0 ? (
          <div className="aic-card rounded-2xl p-12 text-center space-y-3">
            <div className="text-base font-bold text-[#232A65]">暂无符合筛选条件的公开赛事</div>
            <p className="text-xs text-slate-500">
              您可以尝试切换状态筛选，或通过右上角头像菜单「进入后台 &rarr; 赛事管理」将隐藏赛事设为公开或新增赛事。
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {paginatedCompetitions.map((comp) => {
              const calcStatus = computeCompetitionStatus(comp.startDate, comp.endDate);
              const statusLabel = getCompetitionStatusLabel(calcStatus);

              return (
                <article
                  key={comp.id}
                  onClick={() => onSelectCompetition(comp)}
                  className="group aic-card rounded-2xl p-3 sm:p-4 transition-all duration-300 overflow-hidden flex flex-col md:flex-row cursor-pointer"
                >
                  {/* 左侧：赛事封面（参考 aicomp.cn 卡片内圆角图片风格） */}
                  <div className="md:w-80 lg:w-96 xl:w-[420px] h-52 md:h-auto shrink-0 relative overflow-hidden rounded-xl">
                    <CompetitionCoverRender
                      coverTheme={comp.coverTheme}
                      customCoverUrl={comp.customCoverUrl}
                      status={calcStatus}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  {/* 右侧：比赛名称/标题、简介、起止时间、状态（根据起止时间判断）、自定义标签 */}
                  <div className="flex-1 p-4 sm:p-5 xl:p-6 flex flex-col justify-between gap-4">
                    <div>
                      {/* 顶部状态元信息行 */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                              (comp.competitionType || '防护赛') === '防护赛'
                                ? 'bg-sky-50 text-[#0284C7] border-sky-200'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            {comp.competitionType || '防护赛'}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${getStatusDotClass(calcStatus)}`} />
                            <span className={getStatusTextClass(calcStatus)}>状态：{statusLabel}</span>
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-500 font-mono-num">
                            起止时间：{comp.startDate} 至 {comp.endDate}
                          </span>
                        </div>
                      </div>

                      {/* 比赛名称/标题 */}
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#232A65] group-hover:text-[#165CCC] transition-colors leading-snug mb-2.5">
                        {comp.title}
                      </h2>

                      {/* 赛事简介 */}
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2 mb-4">
                        {comp.summary}
                      </p>
                    </div>

                    {/* 底部：自定义标签 + 查看详情引导 */}
                    <div className="pt-3.5 border-t border-blue-100/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 text-slate-400 font-medium">
                          <Tag className="w-3.5 h-3.5 text-[#165CCC]" />
                          标签：
                        </span>
                        {comp.customTags.length > 0 ? (
                          comp.customTags.map((tag, idx) => (
                            <React.Fragment key={`${tag}-${idx}`}>
                              <span className="text-[#165CCC] font-medium">{tag}</span>
                              {idx < comp.customTags.length - 1 && (
                                <span className="text-slate-300" aria-hidden="true">
                                  /
                                </span>
                              )}
                            </React.Fragment>
                          ))
                        ) : (
                          <span className="text-slate-400">官方认证赛事</span>
                        )}
                      </div>

                      <div className="text-xs font-bold text-[#165CCC] group-hover:translate-x-1 transition-transform flex items-center gap-1 shrink-0 self-end sm:self-auto">
                        <span>进入赛事详情</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* 底部分页器（每页展示 10 个） */}
        <div className="mt-8 aic-card rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-slate-600">
          <div>
            共 <span className="text-[#232A65] font-bold font-mono-num">{filteredCompetitions.length}</span> 项赛事 · 每页展示{' '}
            <span className="text-[#232A65] font-mono-num font-semibold">{pageSize}</span> 项
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => {
                setCurrentPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-1.5 rounded-full bg-white hover:bg-blue-50 hover:text-[#165CCC] hover:border-blue-200 disabled:opacity-40 text-[#232A65] border border-blue-100 font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              上一页
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => {
                    setCurrentPage(pageNum);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`w-8 h-8 rounded-full font-mono-num text-xs font-bold transition-colors cursor-pointer ${
                    safeCurrentPage === pageNum
                      ? 'bg-[#165CCC] text-white shadow-xs'
                      : 'bg-white hover:bg-blue-50 text-[#232A65] border border-blue-100'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => {
                setCurrentPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-1.5 rounded-full bg-white hover:bg-blue-50 hover:text-[#165CCC] hover:border-blue-200 disabled:opacity-40 text-[#232A65] border border-blue-100 font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              下一页
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};

// ============================================================================
// 前台视图 2：赛事详情页面
// 顶部：左封面 + 右（标题、简介、起止时间、状态、自定义标签、立即报名按钮）
// 下方分两栏：左栏显示赛事介绍（Markdown自由编辑内容），右栏纵向时间轴显示比赛赛程
// ============================================================================
interface CompetitionDetailPageProps {
  competition: CompetitionCatalogItem;
  registrationConfig?: EventRegistrationConfig;
  onBackToDirectory: () => void;
  onRegisterClick: (comp: CompetitionCatalogItem, selectedSubTrackName?: string) => void;
}

export const CompetitionDetailPage: React.FC<CompetitionDetailPageProps> = ({
  competition,
  registrationConfig,
  onBackToDirectory,
  onRegisterClick,
}) => {
  const calcStatus = computeCompetitionStatus(competition.startDate, competition.endDate);
  const statusLabel = getCompetitionStatusLabel(calcStatus);
  const [selectedSubTrack] = useState<string>(
    competition.tracks[0]?.name || ''
  );

  // 是否已在后台【报名管理】建立该赛事关联的报名数据
  const hasAssociatedRegistration = Boolean(registrationConfig);
  const platformRegStatus = registrationConfig
    ? computeRegistrationConfigStatus(registrationConfig)
    : 'not_started';

  // 2.报名未开始 -> 按钮直接显示“报名未开始”并置灰
  // 3.报名已截止 -> 按钮直接显示“报名已截止”并置灰
  // 4.报名已关闭 -> 按钮直接显示“报名已关闭”并置灰
  const isRegClosed = Boolean(
    registrationConfig?.earlyClosed ||
      registrationConfig?.isDisabled ||
      platformRegStatus === 'early_closed' ||
      platformRegStatus === 'disabled'
  );
  const isRegOpen = platformRegStatus === 'open' && !isRegClosed;
  const registerButtonLabel = isRegClosed
    ? '报名已关闭'
    : platformRegStatus === 'not_started'
    ? '报名未开始'
    : platformRegStatus === 'ended'
    ? '报名已截止'
    : '立即报名';

  const leftPromptTitle = isRegClosed
    ? '本赛事在线报名通道已关闭，当前暂停接收报名申请，可浏览下方赛事介绍与赛程安排。'
    : platformRegStatus === 'not_started'
    ? '本赛事在线报名尚未开始，请于报名开放时间内发起报名。'
    : platformRegStatus === 'ended'
    ? '本赛事在线报名已截止，不再接收新的报名申请，可浏览下方赛事介绍与赛程安排。'
    : '本赛事在线报名通道正在开放中，请于截止时间前完成队伍组建与报名提交。';

  const handleClickRegisterButton = () => {
    if (!hasAssociatedRegistration || !registrationConfig) return;
    if (!isRegOpen) return;
    onRegisterClick(competition, selectedSubTrack);
  };

  return (
    <main className="max-w-[1600px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-10 flex-1 w-full space-y-8">
      {/* 返回赛事目录面包屑导航 */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToDirectory}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#165CCC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回赛事目录</span>
        </button>

        <div className="text-xs text-slate-400 font-mono-num hidden sm:block">
          赛事目录 &rsaquo; <span className="text-[#232A65] font-medium">{competition.title}</span>
        </div>
      </div>

      {/* 详情页顶部卡片：左侧封面 + 右侧（标题、简介、起止时间、状态、自定义标签、立即报名按钮） */}
      <section className="aic-card rounded-2xl p-3 sm:p-4 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          {/* 左侧：赛事封面 */}
          <div className="lg:col-span-5 min-h-[260px] sm:min-h-[320px] relative overflow-hidden rounded-xl">
            <CompetitionCoverRender
              coverTheme={competition.coverTheme}
              customCoverUrl={competition.customCoverUrl}
              status={calcStatus}
              className="w-full h-full"
            />
          </div>

          {/* 右侧：赛事核心信息 + 立即报名按钮 */}
          <div className="lg:col-span-7 p-4 sm:p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              {/* 状态、赛事类型与起止时间 */}
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${
                    (competition.competitionType || '防护赛') === '防护赛'
                      ? 'bg-sky-50 text-[#0284C7] border-sky-200'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}
                >
                  赛事类型：{competition.competitionType || '防护赛'}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  |
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${getStatusDotClass(calcStatus)}`} />
                  <span className={getStatusTextClass(calcStatus)}>当前状态：{statusLabel}</span>
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  |
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-mono-num">
                  <Calendar className="w-3.5 h-3.5 text-[#165CCC]" />
                  <span>
                    起止时间：{competition.startDate} 至 {competition.endDate}
                  </span>
                </span>
              </div>

              {/* 比赛名称/标题 */}
              <h1 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-[#232A65] tracking-tight leading-snug">
                {competition.title}
              </h1>

              {/* 简介 */}
              <p className="text-sm text-slate-600 leading-relaxed">{competition.summary}</p>

              {/* 主办方与自定义标签 */}
              <div className="pt-2 space-y-2 text-xs text-slate-600">
                {competition.organizer && (
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-[#165CCC] shrink-0" />
                    <span>主办单位：{competition.organizer}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Tag className="w-3.5 h-3.5 text-[#165CCC]" />
                    <span>自定义标签：</span>
                  </span>
                  {competition.customTags.length > 0 ? (
                    competition.customTags.map((tag, idx) => (
                      <React.Fragment key={`${tag}-${idx}`}>
                        <span className="font-semibold text-[#165CCC]">{tag}</span>
                        {idx < competition.customTags.length - 1 && (
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    ))
                  ) : (
                    <span className="text-slate-400">官方认证赛事</span>
                  )}
                </div>
              </div>
            </div>

            {/* 底部：由后台【报名管理】是否已建立该赛事关联的报名数据控制显示 */}
            <div className="pt-5 border-t border-blue-100/60">
              {!hasAssociatedRegistration || !registrationConfig ? (
                /* 尚未在后台建立该赛事关联的报名数据 -> 仅展示左侧提示，右侧报名按钮区域不显示任何内容 */
                <div className="flex items-center justify-between bg-[#F4F8FE] border border-blue-100/80 rounded-xl px-4 py-3.5">
                  <div className="text-xs text-slate-500">
                    本赛事暂未关联开启在线报名通道，可浏览下方赛事介绍与赛程安排。
                  </div>
                </div>
              ) : (
                /* 已在后台建立关联的报名数据 -> 左侧根据实际报名状态展示提示与时间规则，右侧显示【立即报名】或置灰状态按钮 */
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F4F8FE] border border-blue-100/80 rounded-xl px-4 py-3.5">
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-semibold text-[#232A65] leading-relaxed">
                      {leftPromptTitle}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-mono-num">
                      <span>
                        报名时间：{registrationConfig.regStartTime.replace('T', ' ')} 至{' '}
                        {registrationConfig.regEndTime.replace('T', ' ')}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="font-sans">
                        队伍限制：
                        {registrationConfig.minTeamSize === registrationConfig.maxTeamSize
                          ? `${registrationConfig.minTeamSize}人（单人赛）`
                          : `${registrationConfig.minTeamSize}-${registrationConfig.maxTeamSize}人`}{' '}
                        · {registrationConfig.allowCrossSchool ? '支持跨校组队' : '仅限同校组队'}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 w-full sm:w-auto">
                    <button
                      type="button"
                      disabled={!isRegOpen}
                      onClick={handleClickRegisterButton}
                      className={`w-full sm:w-auto px-8 py-3 rounded-full text-sm font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
                        isRegOpen
                          ? 'aic-btn-gradient cursor-pointer'
                          : 'bg-slate-200 text-slate-400 border border-slate-300/80 cursor-not-allowed shadow-none'
                      }`}
                    >
                      <span>{registerButtonLabel}</span>
                      {isRegOpen && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 下方分两栏：左栏（大部分宽度）显示赛事介绍（Markdown），右栏（较窄）以纵向时间轴显示比赛赛程 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
        {/* 左栏（占 8 列）：赛事介绍（后台 Markdown 自由编辑内容） */}
        <div className="lg:col-span-8 aic-card rounded-2xl p-6 sm:p-8 xl:p-10 space-y-8">
          <div className="flex items-center justify-between pb-4 border-b border-blue-100/60">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#165CCC] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#232A65]">赛事介绍</h2>
            </div>
          </div>

          {/* 渲染 Markdown 正文 */}
          <MarkdownDocumentRenderer content={competition.markdownContent} />

          {/* 赛事介绍附件下载区 */}
          {competition.attachments && competition.attachments.length > 0 && (
            <div className="pt-6 border-t border-blue-100/60">
              <h3 className="text-base font-bold text-[#232A65] mb-3 flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-[#165CCC]" />
                <span>赛事相关附件（{competition.attachments.length} 个）</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {competition.attachments.map((att) => (
                  <a
                    key={att.id}
                    href={att.url || `#attachment-${att.id}`}
                    download={att.name}
                    onClick={(e) => {
                      if (!att.url) {
                        e.preventDefault();
                        const blob = new Blob(
                          [`赛事附件：${att.name}\n所属赛事：${competition.title}`],
                          { type: 'text/plain;charset=utf-8' }
                        );
                        const tempUrl = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = tempUrl;
                        a.download = att.name;
                        a.click();
                        URL.revokeObjectURL(tempUrl);
                      }
                    }}
                    className="p-3.5 rounded-xl bg-[#F4F8FE] hover:bg-blue-50/70 border border-blue-100 hover:border-[#165CCC]/40 flex items-center justify-between gap-3 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-blue-100/70 text-[#165CCC] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#232A65] group-hover:text-[#165CCC] truncate">
                          {att.name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          大小：{att.size}
                          {att.uploadedAt ? ` · ${att.uploadedAt}` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-100 text-[11px] font-bold text-[#165CCC] inline-flex items-center gap-1 shrink-0">
                      <Download className="w-3 h-3" />
                      <span>下载</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* 右栏（占 4 列，较窄）：比赛赛程（纵向时间轴） */}
        <aside className="lg:col-span-4 aic-card rounded-2xl p-6 sticky top-24">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-blue-100/60">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#165CCC] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-bold text-[#232A65]">比赛赛程</h2>
            </div>
            <span className="text-xs font-mono-num text-slate-400">
              共 {competition.schedule.length} 个阶段
            </span>
          </div>

          {competition.schedule.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center">暂未配置赛程阶段</div>
          ) : (
            <div className="relative pl-6 border-l-2 border-blue-200 space-y-6 my-2">
              {competition.schedule.map((item, idx) => {
                const isFirst = idx === 0;
                return (
                  <div key={item.id || idx} className="relative group">
                    {/* 时间轴圆点 */}
                    <div
                      className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                        isFirst && calcStatus !== 'ended'
                          ? 'bg-[#165CCC] border-blue-200 ring-4 ring-blue-100'
                          : 'bg-white border-[#165CCC]'
                      }`}
                    />

                    <div className="text-xs font-mono-num font-semibold text-[#165CCC] mb-1">
                      {item.dateRange}
                    </div>

                    <h3 className="text-sm font-bold text-[#232A65]">
                      0{idx + 1}. {item.stage}
                    </h3>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
};

// ============================================================================
// 独立后台管理页面（左侧导航栏 + “赛事管理”菜单：增删改查、多选公开/隐藏、状态筛选、名称搜索、Markdown编辑器）
// ============================================================================
interface AdminDashboardPageProps {
  competitions: CompetitionCatalogItem[];
  onUpdateCompetitions: (nextList: CompetitionCatalogItem[]) => void;
  registrationConfigs: EventRegistrationConfig[];
  onUpdateRegistrationConfigs: (next: EventRegistrationConfig[]) => void;
  captainTeams: CaptainTeamRecord[];
  onUpdateCaptainTeams: (next: CaptainTeamRecord[]) => void;
  worksConfigs?: WorksRegistrationConfig[];
  onUpdateWorksConfigs?: (next: WorksRegistrationConfig[]) => void;
  worksTeams?: WorksTeamRecord[];
  onUpdateWorksTeams?: React.Dispatch<React.SetStateAction<WorksTeamRecord[]>>;
  worksPromotionBatches?: WorksSchoolPromotionBatch[];
  onUpdateWorksPromotionBatches?: (next: WorksSchoolPromotionBatch[]) => void;
  institutions: InstitutionRecord[];
  onUpdateInstitutions: React.Dispatch<React.SetStateAction<InstitutionRecord[]>>;
  managedNews: ManagedNewsItem[];
  onUpdateManagedNews: React.Dispatch<React.SetStateAction<ManagedNewsItem[]>>;
  managedMoments: ManagedMomentItem[];
  onUpdateManagedMoments: React.Dispatch<React.SetStateAction<ManagedMomentItem[]>>;
  managedNotices: ManagedNoticeItem[];
  onUpdateManagedNotices: React.Dispatch<React.SetStateAction<ManagedNoticeItem[]>>;
  verificationRecords: VerificationApplicationRecord[];
  onUpdateVerificationRecords: React.Dispatch<
    React.SetStateAction<VerificationApplicationRecord[]>
  >;
  onApproveVerificationSync?: (record: VerificationApplicationRecord) => void;
  onRejectVerificationSync?: (record: VerificationApplicationRecord, reason: string) => void;
  secretariatCertRecords?: SecretariatAdminCertRecord[];
  onUpdateSecretariatCertRecords?: React.Dispatch<
    React.SetStateAction<SecretariatAdminCertRecord[]>
  >;
  onAddSecretariatSync?: (record: SecretariatAdminCertRecord) => void;
  onDeleteSecretariatSync?: (record: SecretariatAdminCertRecord) => void;
  expertCertRecords?: ExpertCertApplicationRecord[];
  onUpdateExpertCertRecords?: React.Dispatch<React.SetStateAction<ExpertCertApplicationRecord[]>>;
  onApproveExpertCertSync?: (
    record: ExpertCertApplicationRecord,
    isChangeApproval: boolean
  ) => void;
  onRejectExpertCertSync?: (
    record: ExpertCertApplicationRecord,
    reason: string,
    isChangeReject: boolean
  ) => void;
  onEditExpertCertSync?: (record: ExpertCertApplicationRecord) => void;
  onDeleteExpertCertSync?: (record: ExpertCertApplicationRecord) => void;
  onAddAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onSendSystemNotification: (title: string, desc: string) => void;
  onBackToFrontend: () => void;
  onPreviewCompetitionInFrontend: (comp: CompetitionCatalogItem) => void;
  adminName: string;
  adminUsername?: string;
  currentUserPhone?: string;
  schoolExpertCertState?: UserExpertCertState;
  competitionExpertCertState?: UserExpertCertState;
  initialAdminRoleOverride?: BackendAdminRoleType | null;
  auditLogs?: AuditLogEntry[];
  platformUsers?: PlatformDirectoryUser[];
  onUpdatePlatformUsers?: React.Dispatch<React.SetStateAction<PlatformDirectoryUser[]>>;
  homeBanners?: HomeBannerConfig[];
  onChangeHomeBanners?: React.Dispatch<React.SetStateAction<HomeBannerConfig[]>>;
  recommendedCompIds?: string[];
  onChangeRecommendedCompIds?: React.Dispatch<React.SetStateAction<string[]>>;
  pastReviews?: PastReviewItem[];
  onChangePastReviews?: React.Dispatch<React.SetStateAction<PastReviewItem[]>>;
  excellentWorks?: ExcellentWorkItem[];
  onChangeExcellentWorks?: React.Dispatch<React.SetStateAction<ExcellentWorkItem[]>>;
  divisions?: DivisionRecord[];
  onChangeDivisions?: React.Dispatch<React.SetStateAction<DivisionRecord[]>>;
  helpCenterContent?: string;
  onChangeHelpCenterContent?: React.Dispatch<React.SetStateAction<string>>;
  managedCertificates?: ManagedCertificateRecord[];
  onUpdateManagedCertificates?: React.Dispatch<React.SetStateAction<ManagedCertificateRecord[]>>;
  certificateTemplates?: CertificateTemplate[];
  onUpdateCertificateTemplates?: React.Dispatch<React.SetStateAction<CertificateTemplate[]>>;
  certQueryLogs?: CertQueryAuditLog[];
  onSimulateQrVerify?: (cert: ManagedCertificateRecord) => void;
  mailTemplates?: MailTemplateItem[];
  onUpdateMailTemplates?: React.Dispatch<React.SetStateAction<MailTemplateItem[]>>;
  mailQueue?: MailQueueRecord[];
  onUpdateMailQueue?: React.Dispatch<React.SetStateAction<MailQueueRecord[]>>;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  competitions,
  onUpdateCompetitions,
  registrationConfigs,
  onUpdateRegistrationConfigs,
  captainTeams,
  onUpdateCaptainTeams,
  worksConfigs = INITIAL_WORKS_REGISTRATION_CONFIGS,
  onUpdateWorksConfigs = () => {},
  worksTeams = INITIAL_WORKS_TEAMS,
  onUpdateWorksTeams = () => {},
  worksPromotionBatches = INITIAL_WORKS_PROMOTION_BATCHES,
  onUpdateWorksPromotionBatches = () => {},
  institutions,
  onUpdateInstitutions,
  managedNews,
  onUpdateManagedNews,
  managedMoments,
  onUpdateManagedMoments,
  managedNotices,
  onUpdateManagedNotices,
  verificationRecords,
  onUpdateVerificationRecords,
  onApproveVerificationSync,
  onRejectVerificationSync,
  secretariatCertRecords = INITIAL_SECRETARIAT_CERT_RECORDS,
  onUpdateSecretariatCertRecords = () => {},
  onAddSecretariatSync,
  onDeleteSecretariatSync,
  expertCertRecords = INITIAL_EXPERT_CERT_RECORDS,
  onUpdateExpertCertRecords = () => {},
  onApproveExpertCertSync,
  onRejectExpertCertSync,
  onEditExpertCertSync,
  onDeleteExpertCertSync,
  onAddAuditLog,
  onSendSystemNotification,
  onBackToFrontend,
  onPreviewCompetitionInFrontend,
  adminName,
  adminUsername = 'admin',
  currentUserPhone,
  schoolExpertCertState,
  competitionExpertCertState,
  initialAdminRoleOverride,
  auditLogs = [],
  platformUsers = [],
  onUpdatePlatformUsers,
  homeBanners = INITIAL_HOME_BANNERS,
  onChangeHomeBanners,
  recommendedCompIds = INITIAL_RECOMMENDED_COMP_IDS,
  onChangeRecommendedCompIds,
  pastReviews = INITIAL_PAST_REVIEWS,
  onChangePastReviews,
  excellentWorks = INITIAL_EXCELLENT_WORKS,
  onChangeExcellentWorks,
  divisions = INITIAL_DIVISIONS,
  onChangeDivisions,
  helpCenterContent = HELP_CENTER_MARKDOWN_DOC,
  onChangeHelpCenterContent,
  managedCertificates = INITIAL_MANAGED_CERTIFICATES,
  onUpdateManagedCertificates = () => {},
  certificateTemplates = INITIAL_CERTIFICATE_TEMPLATES,
  onUpdateCertificateTemplates = () => {},
  certQueryLogs = INITIAL_CERT_QUERY_LOGS,
  onSimulateQrVerify = () => {},
  mailTemplates = INITIAL_MAIL_TEMPLATES,
  onUpdateMailTemplates = () => {},
  mailQueue = INITIAL_MAIL_QUEUE,
  onUpdateMailQueue = () => {},
}) => {
  // 后台当前角色视角：根据当前登录账号角色自动匹配初始视角
  const initialAdminAccount = platformUsers.find(
    (u) => !u.isDeleted && (u.username || '').toLowerCase() === adminUsername.toLowerCase()
  );
  const initialSchoolExpertCheck = validateExpertPortalAccess({
    expertType: 'school',
    username: adminUsername,
    phone: currentUserPhone || initialAdminAccount?.phone,
    schoolExpertCertState,
    competitionExpertCertState,
    expertCertRecords,
  });
  const initialCompExpertCheck = validateExpertPortalAccess({
    expertType: 'competition',
    username: adminUsername,
    phone: currentUserPhone || initialAdminAccount?.phone,
    schoolExpertCertState,
    competitionExpertCertState,
    expertCertRecords,
  });
  const isPureExpertAccount =
    initialAdminAccount &&
    !initialAdminAccount.extendedRoles?.includes('高校管理员') &&
    !initialAdminAccount.tags?.includes('高校管理员') &&
    !initialAdminAccount.extendedRoles?.includes('秘书处') &&
    !initialAdminAccount.tags?.includes('秘书处管理员') &&
    String(initialAdminAccount.baseRole) !== '超级管理员' &&
    (initialAdminAccount.extendedRoles?.includes('高校专家') ||
      initialAdminAccount.extendedRoles?.includes('大赛专家') ||
      initialAdminAccount.tags?.includes('高校专家') ||
      initialAdminAccount.tags?.includes('大赛专家'));

  const initialDetectedRole: BackendAdminRoleType =
    initialAdminRoleOverride ||
    (initialAdminAccount?.extendedRoles?.includes('高校管理员') ||
    initialAdminAccount?.tags?.includes('高校管理员')
      ? 'school_admin'
      : initialAdminAccount?.extendedRoles?.includes('秘书处') ||
        initialAdminAccount?.tags?.includes('秘书处管理员')
      ? 'secretariat_admin'
      : isPureExpertAccount && initialSchoolExpertCheck.ok
      ? 'school_expert'
      : isPureExpertAccount && initialCompExpertCheck.ok
      ? 'competition_expert'
      : 'super_admin');

  const [activeMenu, setActiveMenu] = useState<
    | 'competitions'
    | 'registrations-defense'
    | 'registrations-works'
    | 'certificates'
    | 'analytics'
    | 'works-review-school'
    | 'works-review-prelim'
    | 'verify-student'
    | 'verify-teacher'
    | 'verify-univ-admin'
    | 'verify-secretariat-admin'
    | 'verify-school-expert'
    | 'verify-competition-expert'
    | 'mail-templates'
    | 'mail-queue'
    | 'institutions'
    | 'users'
    | 'divisions'
    | 'audit-logs'
    | 'security-policy'
    | 'storage-reconciliation'
    | 'content-home'
    | 'content-announcements'
    | 'content-news'
    | 'content-moments'
    | 'content-excellent-works'
    | 'content-help'
  >(
    initialDetectedRole === 'school_admin'
      ? 'registrations-defense'
      : initialDetectedRole === 'school_expert'
      ? 'works-review-school'
      : initialDetectedRole === 'competition_expert'
      ? 'works-review-prelim'
      : 'competitions'
  );
  const [certBreadcrumbSub, setCertBreadcrumbSub] = useState<'list' | 'templates' | 'wizard'>('list');
  const [regMenuExpanded, setRegMenuExpanded] = useState<boolean>(true);
  const [reviewMenuExpanded, setReviewMenuExpanded] = useState<boolean>(true);
  const [verifyMenuExpanded, setVerifyMenuExpanded] = useState<boolean>(true);
  const [notificationMenuExpanded, setNotificationMenuExpanded] = useState<boolean>(true);
  const [contentMenuExpanded, setContentMenuExpanded] = useState<boolean>(true);
  const [systemMenuExpanded, setSystemMenuExpanded] = useState<boolean>(true);
  const [subView, setSubView] = useState<'list' | 'form'>('list');
  const [viewingCompetitionDetail, setViewingCompetitionDetail] =
    useState<CompetitionCatalogItem | null>(null);

  const [adminRole, setAdminRole] = useState<BackendAdminRoleType>(initialDetectedRole);
  const [selectedSchoolInstId, setSelectedSchoolInstId] = useState<string>(
    initialAdminAccount?.managedInstitutionId || 'inst-3'
  );

  const currentSchoolInstitution = useMemo(() => {
    return (
      institutions.find((i) => i.id === selectedSchoolInstId) ||
      institutions.find((i) => i.id === 'inst-3') ||
      institutions[0]
    );
  }, [institutions, selectedSchoolInstId]);

  const effectiveAdminInstitutionName = useMemo(() => {
    if (adminRole === 'school_expert') {
      const check = validateExpertPortalAccess({
        expertType: 'school',
        username: adminUsername,
        phone: currentUserPhone || initialAdminAccount?.phone,
        schoolExpertCertState,
        competitionExpertCertState,
        expertCertRecords,
      });
      if (check.schoolName) return check.schoolName;
    }
    return currentSchoolInstitution?.name || '北京航空航天大学';
  }, [
    adminRole,
    adminUsername,
    currentUserPhone,
    initialAdminAccount,
    schoolExpertCertState,
    competitionExpertCertState,
    expertCertRecords,
    currentSchoolInstitution,
  ]);

  const currentSchoolAdmins = useMemo(() => {
    if (!currentSchoolInstitution) return [];
    return platformUsers.filter(
      (u) =>
        !u.isDeleted &&
        (u.extendedRoles?.includes('高校管理员') || u.tags?.includes('高校管理员')) &&
        u.managedInstitutionId === currentSchoolInstitution.id
    );
  }, [platformUsers, currentSchoolInstitution]);

  const effectiveAdminDisplayName = useMemo(() => {
    if (adminRole === 'super_admin') return `${adminName}（组委会超级管理员）`;
    if (adminRole === 'secretariat_admin') {
      const secName =
        initialAdminAccount?.extendedRoles?.includes('秘书处') ||
        initialAdminAccount?.tags?.includes('秘书处管理员')
          ? initialAdminAccount.realName || initialAdminAccount.name.replace(/（.*?）/g, '')
          : '王秘书';
      return `${secName}（秘书处管理员）`;
    }
    if (adminRole === 'school_expert') {
      return `${adminName}（${effectiveAdminInstitutionName} · 高校专家）`;
    }
    if (adminRole === 'competition_expert') {
      const compCheck = validateExpertPortalAccess({
        expertType: 'competition',
        username: adminUsername,
        phone: currentUserPhone || initialAdminAccount?.phone,
        schoolExpertCertState,
        competitionExpertCertState,
        expertCertRecords,
      });
      return `${adminName}（${compCheck.schoolName || '特邀评审'} · 大赛专家）`;
    }
    const firstSchoolAdmin = currentSchoolAdmins[0]?.realName || currentSchoolAdmins[0]?.name.replace(/（.*?）/g, '');
    return `${firstSchoolAdmin || '高校联络人'}（${
      currentSchoolInstitution?.name || '北京航空航天大学'
    } · 高校管理员）`;
  }, [
    adminRole,
    adminName,
    adminUsername,
    currentUserPhone,
    initialAdminAccount,
    currentSchoolAdmins,
    currentSchoolInstitution,
    effectiveAdminInstitutionName,
    schoolExpertCertState,
    competitionExpertCertState,
    expertCertRecords,
  ]);

  // --- 列表筛选、搜索与多选状态 ---
  const [searchName, setSearchName] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CompetitionCalculatedStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CompetitionType>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [adminToast, setAdminToast] = useState<string | null>(null);
  const [adminToastType, setAdminToastType] = useState<'success' | 'error'>('success');

  // --- 新增 / 编辑表单状态 ---
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCompetitionType, setFormCompetitionType] = useState<CompetitionType>('防护赛');
  const [formCoverTheme, setFormCoverTheme] = useState<'network' | 'data' | 'ai'>('network');
  const [formCustomCoverUrl, setFormCustomCoverUrl] = useState('');
  const [coverUploadHint, setCoverUploadHint] = useState<string | null>(null);
  const [formSummary, setFormSummary] = useState('');
  const [formStartDate, setFormStartDate] = useState('2026-10-20 09:00:00');
  const [formEndDate, setFormEndDate] = useState('2026-12-20 18:00:00');
  const [formOrganizer, setFormOrganizer] = useState('“XX杯”全国网数智安全大赛组委会');
  const [formIsPublic, setFormIsPublic] = useState(true);
  const [formRegMode, setFormRegMode] = useState<CompetitionRegistrationMode>('platform');
  const [formThirdPartyUrl, setFormThirdPartyUrl] = useState('');
  const [formCustomTags, setFormCustomTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [formSchedule, setFormSchedule] = useState<CompetitionScheduleStage[]>([]);
  const [formTracks, setFormTracks] = useState<CompetitionSubTrack[]>([]);
  const [formMarkdown, setFormMarkdown] = useState('');
  const [formAttachments, setFormAttachments] = useState<CompetitionAttachment[]>([]);
  const [mdEditorMode, setMdEditorMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [formError, setFormError] = useState<string | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setAdminToastType(type);
    setAdminToast(msg);
    setTimeout(() => {
      setAdminToast((prev) => (prev === msg ? null : prev));
    }, type === 'error' ? 5000 : 3000);
  };

  // 过滤并按统一规则排序后的后台赛事列表
  const filteredList = useMemo(() => {
    const matched = competitions.filter((item) => {
      const calcStatus = computeCompetitionStatus(item.startDate, item.endDate);
      if (statusFilter !== 'all' && calcStatus !== statusFilter) return false;
      if (typeFilter !== 'all' && (item.competitionType || '防护赛') !== typeFilter) return false;
      if (searchName.trim()) {
        return item.title.toLowerCase().includes(searchName.trim().toLowerCase());
      }
      return true;
    });
    return sortCompetitionCatalogItems(matched);
  }, [competitions, statusFilter, typeFilter, searchName]);

  // 全选 / 取消全选当前筛选结果
  const isAllFilteredSelected =
    filteredList.length > 0 && filteredList.every((item) => selectedIds.includes(item.id));

  const handleToggleSelectAll = () => {
    if (isAllFilteredSelected) {
      const filteredIdSet = new Set(filteredList.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredList.map((i) => i.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // 批量设置公开 / 隐藏
  const handleBatchSetVisibility = (isPublic: boolean) => {
    if (selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    const updated = competitions.map((c) =>
      selectedSet.has(c.id) ? { ...c, isPublic } : c
    );
    onUpdateCompetitions(updated);
    showToast(
      `已将选中的 ${selectedIds.length} 项赛事批量设置为「${
        isPublic ? '公开（前台可见）' : '隐藏（前台不可见）'
      }」`
    );
    setSelectedIds([]);
  };

  // 单行快捷切换公开 / 隐藏
  const handleSingleToggleVisibility = (comp: CompetitionCatalogItem) => {
    const nextPublic = !comp.isPublic;
    const updated = competitions.map((c) =>
      c.id === comp.id ? { ...c, isPublic: nextPublic } : c
    );
    onUpdateCompetitions(updated);
    showToast(
      `《${comp.title}》已切换为「${nextPublic ? '公开（前台可见）' : '隐藏（前台不可见）'}」`
    );
  };

  // 删除赛事（增加防护赛/作品赛报名队伍关联保护与报名配置级联清理）
  const handleConfirmDelete = (id: string) => {
    const target = competitions.find((c) => c.id === id);
    const hasActiveTeams =
      captainTeams.some((t) => t.competitionId === id) ||
      worksTeams.some((t) => t.competitionId === id && t.status !== 'disbanded');
    if (hasActiveTeams) {
      setDeleteConfirmId(null);
      showToast(
        `拦截提示：《${target?.title || id}》下已有参赛队伍报名记录，为保护历史报名与审计数据无法直接删除！建议将其切换为「隐藏（前台不可见）」。`
      );
      return;
    }
    const updated = competitions.filter((c) => c.id !== id);
    onUpdateCompetitions(updated);
    onUpdateRegistrationConfigs(registrationConfigs.filter((rc) => rc.eventId !== id));
    onUpdateWorksConfigs(worksConfigs.filter((wc) => wc.eventId !== id));
    setSelectedIds((prev) => prev.filter((selId) => selId !== id));
    setDeleteConfirmId(null);
    if (target) {
      showToast(`已删除赛事《${target.title}》并清理关联报名配置`);
    }
  };

  // 打开“新增赛事”表单
  const handleOpenCreateForm = () => {
    setEditingId(null);
    setFormTitle('');
    setFormCompetitionType('防护赛');
    setFormCoverTheme('network');
    setFormCustomCoverUrl('');
    setCoverUploadHint(null);
    setFormSummary('');
    setFormStartDate('2026-10-28 09:00:00');
    setFormEndDate('2026-12-30 18:00:00');
    setFormOrganizer('“XX杯”全国网数智安全大赛组委会');
    setFormIsPublic(true);
    setFormRegMode('platform');
    setFormThirdPartyUrl('');
    setFormCustomTags(['国家级赛事', 'CTF夺旗赛']);
    setNewTagInput('');
    setFormSchedule([
      {
        id: `st-${Date.now()}-1`,
        stage: '战队报名与资格审核',
        dateRange: '2026-10-28 09:00 ~ 2026-11-20 18:00',
        description: '',
      },
      {
        id: `st-${Date.now()}-2`,
        stage: '线上选拔初赛',
        dateRange: '2026-11-28 09:00 ~ 2026-11-29 21:00',
        description: '',
      },
      {
        id: `st-${Date.now()}-3`,
        stage: '全国线下总决赛',
        dateRange: '2026-12-26 09:00 ~ 2026-12-27 17:30',
        description: '',
      },
    ]);
    setFormTracks([
      {
        id: `trk-${Date.now()}-1`,
        name: '网络安全综合攻防赛道',
        description: '涵盖Web安全、逆向工程、二进制Pwn与密码学',
      },
    ]);
    setFormMarkdown(`# 赛事背景与介绍

请在此输入赛事详细介绍内容，支持标准 **Markdown** 语法排版与附件上传。

---

## 参赛要求与组队规则

1. **参赛对象**：全国高等院校全日制在校学生。
2. **组队人数**：每支队伍 1-4 人，可配指导教师 1 名。

> 提示：您可以在上方工具栏快速插入标题、加粗、代码块、列表或直接【上传附件】，右侧将实时预览前台渲染效果。`);
    setFormAttachments([]);
    setFormError(null);
    setSubView('form');
  };

  // 打开“编辑赛事”表单
  const handleOpenEditForm = (comp: CompetitionCatalogItem) => {
    setEditingId(comp.id);
    setFormTitle(comp.title);
    setFormCompetitionType(comp.competitionType || '防护赛');
    setFormCoverTheme(comp.coverTheme || 'network');
    setFormCustomCoverUrl(comp.customCoverUrl || '');
    setCoverUploadHint(null);
    setFormSummary(comp.summary);
    setFormStartDate(fromDatetimeLocalValue(comp.startDate, '09:00:00'));
    setFormEndDate(fromDatetimeLocalValue(comp.endDate, '18:00:00'));
    setFormOrganizer(comp.organizer || '“XX杯”全国网数智安全大赛组委会');
    setFormIsPublic(comp.isPublic);
    setFormRegMode(comp.registrationMode || 'platform');
    setFormThirdPartyUrl(comp.thirdPartyUrl || '');
    setFormCustomTags([...comp.customTags]);
    setNewTagInput('');
    setFormSchedule(comp.schedule.map((s) => ({ ...s })));
    setFormTracks(comp.tracks.map((t) => ({ ...t })));
    setFormMarkdown(comp.markdownContent);
    setFormAttachments(comp.attachments ? comp.attachments.map((a) => ({ ...a })) : []);
    setFormError(null);
    setSubView('form');
  };

  // 处理本地封面图片上传（校验格式与文件大小，转为 DataURL 实时预览并替换默认封面）
  const handleCoverFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const extOk = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!validTypes.includes(file.type) && !extOk) {
      setCoverUploadHint('上传失败：封面仅支持 JPG、JPEG、PNG、WebP 格式图片');
      e.target.value = '';
      return;
    }
    const maxBytes = 5 * 1024 * 1024; // 5MB
    if (file.size > maxBytes) {
      setCoverUploadHint(
        `上传失败：当前图片大小为 ${formatAttachmentFileSize(file.size)}，请上传不超过 5MB 的封面图片`
      );
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormCustomCoverUrl(reader.result);
        setCoverUploadHint(
          `已上传封面「${file.name}」（${formatAttachmentFileSize(file.size)}），已替换默认封面`
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // 处理赛事介绍 Markdown 编辑器上传附件
  const handleMarkdownAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const now = new Date();
    const timeStr = `2026-10-28 ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newAtts: CompetitionAttachment[] = [];
    const mdLines: string[] = [];

    Array.from(files).forEach((file, idx) => {
      if (file.size > 20 * 1024 * 1024) {
        showToast(`附件《${file.name}》超过 20MB 大小限制，已跳过`);
        return;
      }
      const sizeStr = formatAttachmentFileSize(file.size);
      const blobUrl = URL.createObjectURL(file);
      const attItem: CompetitionAttachment = {
        id: `att-${Date.now()}-${idx}`,
        name: file.name,
        size: sizeStr,
        url: blobUrl,
        uploadedAt: timeStr,
      };
      newAtts.push(attItem);
      mdLines.push(`- [📎 附件：${file.name} (${sizeStr})](${blobUrl})`);
    });

    if (newAtts.length > 0) {
      setFormAttachments((prev) => [...prev, ...newAtts]);
      setFormMarkdown((prev) => `${prev.trimEnd()}\n\n${mdLines.join('\n')}`);
      showToast(`已成功上传 ${newAtts.length} 个附件并插入赛事介绍文档！`);
    }
    e.target.value = '';
  };

  // Markdown 快捷插入辅助函数
  const insertMarkdownSnippet = (snippet: string) => {
    setFormMarkdown((prev) => `${prev}\n${snippet}`);
  };

  // 保存新增 / 编辑的赛事（不再包含报名模式选择，报名统一在【报名管理】中新增关联赛事实现）
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('请填写赛事名称');
      return;
    }
    if (!formSummary.trim()) {
      setFormError('请填写赛事简介');
      return;
    }
    const normalizedStart = fromDatetimeLocalValue(formStartDate, '09:00:00');
    const normalizedEnd = fromDatetimeLocalValue(formEndDate, '18:00:00');
    if (!normalizedStart || !normalizedEnd) {
      setFormError('请完整选择赛事开始时间和结束时间（精确到时分秒）');
      return;
    }
    if (normalizedStart > normalizedEnd) {
      setFormError('结束时间不能早于开始时间');
      return;
    }

    const cleanedSchedule = formSchedule.filter((s) => s.stage.trim() !== '');
    const cleanedTracks = formTracks.filter((t) => t.name.trim() !== '');

    if (editingId) {
      const updated = competitions.map((item) =>
        item.id === editingId
          ? {
              ...item,
              title: formTitle.trim(),
              competitionType: formCompetitionType,
              coverTheme: formCoverTheme,
              customCoverUrl: formCustomCoverUrl.trim() || undefined,
              summary: formSummary.trim(),
              startDate: normalizedStart,
              endDate: normalizedEnd,
              organizer: formOrganizer.trim() || '“XX杯”全国网数智安全大赛组委会',
              isPublic: formIsPublic,
              customTags: formCustomTags,
              schedule: cleanedSchedule,
              tracks: cleanedTracks,
              markdownContent: formMarkdown,
              attachments: formAttachments,
            }
          : item
      );
      onUpdateCompetitions(updated);
      showToast(`已保存对《${formTitle.trim()}》的修改！`);
    } else {
      const now = new Date();
      const createdAtStr = `2026-10-28 ${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      const newId = `comp-${Date.now()}`;
      const newComp: CompetitionCatalogItem = {
        id: newId,
        title: formTitle.trim(),
        competitionType: formCompetitionType,
        coverTheme: 'network',
        customCoverUrl: formCustomCoverUrl.trim() || undefined,
        summary: formSummary.trim(),
        startDate: normalizedStart,
        endDate: normalizedEnd,
        organizer: formOrganizer.trim() || '“XX杯”全国网数智安全大赛组委会',
        isPublic: formIsPublic,
        registrationMode: 'platform',
        customTags: formCustomTags,
        schedule: cleanedSchedule,
        tracks: cleanedTracks,
        markdownContent: formMarkdown,
        attachments: formAttachments,
        createdAt: createdAtStr,
      };
      onUpdateCompetitions([newComp, ...competitions]);
      showToast(`已成功新增赛事《${newComp.title}》！如需开启报名，请前往【报名管理】新增关联报名。`);
    }

    setSubView('list');
  };

  const previewCalcStatus = computeCompetitionStatus(formStartDate, formEndDate);
  const previewStatusLabel = getCompetitionStatusLabel(previewCalcStatus);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row">
      {/* 左侧导航栏（Sidebar - 统一浅色工作台风格） */}
      <aside className="w-full lg:w-64 xl:w-72 bg-white text-slate-800 shrink-0 flex flex-col justify-between border-r border-slate-200/90 shadow-2xs">
        <div>
          {/* 后台品牌 Header */}
          <div className="px-4 py-3 border-b border-slate-200/80 bg-gradient-to-r from-sky-50/70 to-white space-y-1">
            <img
              src="/assets/aistudio/a5c24fa948bc29dc184d836f980674ef_8e9f579c.png"
              alt="全国大学生信息安全竞赛暨“长城杯”网数智安全大赛"
              className="w-full max-h-9 object-contain object-left mix-blend-multiply"
            />
            <div className="text-[11px] font-bold text-[#0369A1] tracking-wide">
              运营管理后台 · 赛事与内容配置中心
            </div>
          </div>

          {/* 导航菜单列表 */}
          <div className="p-4 space-y-1.5">
            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {adminRole === 'school_expert'
                ? '高校专家评审工作台'
                : adminRole === 'competition_expert'
                ? '大赛专家评审工作台'
                : adminRole === 'school_admin'
                ? '高校管理员专属工作台'
                : '核心业务管理'}
            </div>

            {adminRole !== 'school_admin' &&
              adminRole !== 'school_expert' &&
              adminRole !== 'competition_expert' && (
              <button
                type="button"
                onClick={() => {
                  setActiveMenu('competitions');
                  setSubView('list');
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                  activeMenu === 'competitions'
                    ? 'bg-[#0284C7] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="w-4 h-4" />
                  <span>赛事管理</span>
                </span>
                <span
                  className={`text-xs font-mono-num px-2 py-0.5 rounded-md ${
                    activeMenu === 'competitions'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                  }`}
                >
                  {competitions.length}
                </span>
              </button>
            )}

            {/* 报名管理（展开式二级子菜单：防护赛报名管理、作品赛报名管理） */}
            {adminRole !== 'school_expert' && adminRole !== 'competition_expert' && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setRegMenuExpanded((v) => !v)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                    activeMenu === 'registrations-defense' || activeMenu === 'registrations-works'
                      ? 'bg-sky-50 text-[#0284C7] border border-sky-200/80'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-[#0284C7]" />
                    <span>报名管理</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      regMenuExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {regMenuExpanded && (
                  <div className="mt-1.5 ml-4 pl-3 border-l-2 border-slate-200 space-y-1">
                    <button
                      type="button"
                      onClick={() => setActiveMenu('registrations-defense')}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'registrations-defense'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5" />
                        <span>防护赛报名管理</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'registrations-defense'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {registrationConfigs.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveMenu('registrations-works')}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'registrations-works'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5" />
                        <span>作品赛报名管理</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'registrations-works'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {worksConfigs.length}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 证书管理（报名管理后同级一级菜单：仅超级管理员、秘书处管理员可见；高校管理员不可见） */}
            {(adminRole === 'super_admin' || adminRole === 'secretariat_admin') && (
              <button
                type="button"
                onClick={() => setActiveMenu('certificates')}
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                  activeMenu === 'certificates'
                    ? 'bg-[#0284C7] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Award
                    className={`w-4 h-4 ${
                      activeMenu === 'certificates' ? 'text-white' : 'text-[#0284C7]'
                    }`}
                  />
                  <span>证书管理</span>
                </span>
                <span
                  className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                    activeMenu === 'certificates'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                  }`}
                >
                  {managedCertificates.length}
                </span>
              </button>
            )}

            {/* 数据分析（报名管理后同级一级菜单：仅超级管理员、秘书处管理员可见） */}
            {(adminRole === 'super_admin' || adminRole === 'secretariat_admin') && (
              <button
                type="button"
                onClick={() => setActiveMenu('analytics')}
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                  activeMenu === 'analytics'
                    ? 'bg-[#0284C7] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <BarChart3
                    className={`w-4 h-4 ${
                      activeMenu === 'analytics' ? 'text-white' : 'text-[#0284C7]'
                    }`}
                  />
                  <span>数据分析</span>
                </span>
              </button>
            )}

            {/* 作品评审（报名管理后同级一级菜单，包含二级子菜单：校内评审、初赛评审） */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setReviewMenuExpanded((v) => !v)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                  activeMenu === 'works-review-school' || activeMenu === 'works-review-prelim'
                    ? 'bg-sky-50 text-[#0284C7] border border-sky-200/80'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <ClipboardCheck className="w-4 h-4 text-[#0284C7]" />
                  <span>作品评审</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    reviewMenuExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {reviewMenuExpanded && (
                <div className="mt-1.5 ml-4 pl-3 border-l-2 border-slate-200 space-y-1">
                  {adminRole !== 'competition_expert' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (adminRole === 'school_expert') {
                          const check = validateExpertPortalAccess({
                            expertType: 'school',
                            username: adminUsername,
                            phone: currentUserPhone || initialAdminAccount?.phone,
                            schoolExpertCertState,
                            competitionExpertCertState,
                            expertCertRecords,
                          });
                          if (!check.ok) {
                            showToast(
                              check.reason ||
                                '当前高校专家账号已被停用或未完成认证，无法进入【校内评审】页面。',
                              'error'
                            );
                            return;
                          }
                        }
                        setActiveMenu('works-review-school');
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'works-review-school'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5" />
                        <span>校内评审</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'works-review-school'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {worksConfigs.length}
                      </span>
                    </button>
                  )}

                  {adminRole !== 'school_admin' && adminRole !== 'school_expert' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (adminRole === 'competition_expert') {
                          const check = validateExpertPortalAccess({
                            expertType: 'competition',
                            username: adminUsername,
                            phone: currentUserPhone || initialAdminAccount?.phone,
                            schoolExpertCertState,
                            competitionExpertCertState,
                            expertCertRecords,
                          });
                          if (!check.ok) {
                            showToast(
                              check.reason ||
                                '当前大赛专家账号已被停用或未完成认证，无法进入【初赛评审】页面。',
                              'error'
                            );
                            return;
                          }
                        }
                        setActiveMenu('works-review-prelim');
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'works-review-prelim'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Award className="w-3.5 h-3.5" />
                        <span>初赛评审</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'works-review-prelim'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {worksConfigs.length}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 认证管理（含二级子菜单：学生认证、教师认证、高校管理员认证、专家认证） */}
            {adminRole !== 'school_expert' && adminRole !== 'competition_expert' && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setVerifyMenuExpanded((v) => !v)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                    activeMenu === 'verify-student' ||
                    activeMenu === 'verify-teacher' ||
                    activeMenu === 'verify-univ-admin' ||
                    activeMenu === 'verify-secretariat-admin' ||
                    activeMenu === 'verify-school-expert' ||
                    activeMenu === 'verify-competition-expert'
                      ? 'bg-sky-50 text-[#0284C7] border border-sky-200/80'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0284C7]" />
                  <span>认证管理</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    verifyMenuExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {verifyMenuExpanded && (
                <div className="mt-1.5 ml-4 pl-3 border-l-2 border-slate-200 space-y-1">
                  <button
                    type="button"
                    onClick={() => setActiveMenu('verify-student')}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      activeMenu === 'verify-student'
                        ? 'bg-[#0284C7] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>学生认证</span>
                    </span>
                    <span
                      className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                        activeMenu === 'verify-student'
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                      }`}
                    >
                      {
                        verificationRecords.filter(
                          (r) =>
                            r.applicantType === 'student' &&
                            (adminRole !== 'school_admin' ||
                              r.university ===
                                (currentSchoolInstitution?.name || '北京航空航天大学'))
                        ).length
                      }
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveMenu('verify-teacher')}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      activeMenu === 'verify-teacher'
                        ? 'bg-[#0284C7] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>教师认证</span>
                    </span>
                    <span
                      className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                        activeMenu === 'verify-teacher'
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                      }`}
                    >
                      {
                        verificationRecords.filter(
                          (r) =>
                            r.applicantType === 'teacher' &&
                            (adminRole !== 'school_admin' ||
                              r.university ===
                                (currentSchoolInstitution?.name || '北京航空航天大学'))
                        ).length
                      }
                    </span>
                  </button>

                  {adminRole !== 'school_admin' && (
                    <button
                      type="button"
                      onClick={() => setActiveMenu('verify-univ-admin')}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'verify-univ-admin'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5" />
                        <span>高校管理员认证</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'verify-univ-admin'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {
                          verificationRecords.filter(
                            (r) => r.applicantType === 'univ_admin'
                          ).length
                        }
                      </span>
                    </button>
                  )}

                  {adminRole !== 'school_admin' && (
                    <button
                      type="button"
                      onClick={() => setActiveMenu('verify-secretariat-admin')}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'verify-secretariat-admin'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>秘书处管理员认证</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'verify-secretariat-admin'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {secretariatCertRecords.length}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveMenu('verify-school-expert')}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      activeMenu === 'verify-school-expert'
                        ? 'bg-[#0284C7] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Award className="w-3.5 h-3.5" />
                      <span>高校专家认证</span>
                    </span>
                    <span
                      className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                        activeMenu === 'verify-school-expert'
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                      }`}
                    >
                      {
                        expertCertRecords.filter(
                          (r) =>
                            (r.expertType || 'competition') === 'school' &&
                            (adminRole !== 'school_admin' ||
                              r.schoolOption ===
                                (currentSchoolInstitution?.name || '北京航空航天大学') ||
                              r.pendingChangeData?.schoolOption ===
                                (currentSchoolInstitution?.name || '北京航空航天大学'))
                        ).length
                      }
                    </span>
                  </button>

                  {adminRole !== 'school_admin' && (
                    <button
                      type="button"
                      onClick={() => setActiveMenu('verify-competition-expert')}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'verify-competition-expert'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Award className="w-3.5 h-3.5" />
                        <span>大赛专家认证</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'verify-competition-expert'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {
                          expertCertRecords.filter(
                            (r) => (r.expertType || 'competition') === 'competition'
                          ).length
                        }
                      </span>
                    </button>
                  )}
                </div>
              )}
              </div>
            )}

            {/* 通知管理（位于认证管理之后同级一级菜单：仅超级管理员、秘书处管理员可见；高校管理员与专家不可见） */}
            {(adminRole === 'super_admin' || adminRole === 'secretariat_admin') && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setNotificationMenuExpanded((v) => !v)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                    activeMenu === 'mail-templates' || activeMenu === 'mail-queue'
                      ? 'bg-sky-50 text-[#0284C7] border border-sky-200/80'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#0284C7]" />
                    <span>通知管理</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      notificationMenuExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {notificationMenuExpanded && (
                  <div className="mt-1.5 ml-4 pl-3 border-l-2 border-slate-200 space-y-1">
                    <button
                      type="button"
                      onClick={() => setActiveMenu('mail-templates')}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'mail-templates'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5" />
                        <span>邮件模板管理</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'mail-templates'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {mailTemplates.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveMenu('mail-queue')}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        activeMenu === 'mail-queue'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Send className="w-3.5 h-3.5" />
                        <span>发送队列</span>
                      </span>
                      <span
                        className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                          activeMenu === 'mail-queue'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                        }`}
                      >
                        {mailQueue.length}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {adminRole !== 'school_admin' &&
              adminRole !== 'school_expert' &&
              adminRole !== 'competition_expert' && (
              <>
                {/* 内容管理（含二级子菜单：首页配置、通知公告、赛事新闻、赛事动态、帮助中心） */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setContentMenuExpanded((v) => !v)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      activeMenu === 'content-home' ||
                      activeMenu === 'content-announcements' ||
                      activeMenu === 'content-news' ||
                      activeMenu === 'content-moments' ||
                      activeMenu === 'content-help'
                        ? 'bg-sky-50 text-[#0284C7] border border-sky-200/80'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <BookOpen className="w-4 h-4 text-[#0284C7]" />
                      <span>内容管理</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        contentMenuExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {contentMenuExpanded && (
                    <div className="mt-1.5 ml-4 pl-3 border-l-2 border-slate-200 space-y-1">
                      <button
                        type="button"
                        onClick={() => setActiveMenu('content-home')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'content-home'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>首页配置</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                            activeMenu === 'content-home'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          {homeBanners.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMenu('content-announcements')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'content-announcements'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>通知公告</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                            activeMenu === 'content-announcements'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          {managedNotices.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMenu('content-news')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'content-news'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5" />
                          <span>赛事新闻</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                            activeMenu === 'content-news'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          {managedNews.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMenu('content-moments')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'content-moments'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Video className="w-3.5 h-3.5" />
                          <span>赛事动态</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                            activeMenu === 'content-moments'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          {managedMoments.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMenu('content-excellent-works')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'content-excellent-works'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Award className="w-3.5 h-3.5" />
                          <span>优秀作品管理</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                            activeMenu === 'content-excellent-works'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          {excellentWorks.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMenu('content-help')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'content-help'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>帮助中心</span>
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            activeMenu === 'content-help'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          MD
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* 系统管理（内容管理下方同级菜单，含二级子菜单：院校管理、用户管理、赛区管理、日志审计） */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setSystemMenuExpanded((v) => !v)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      activeMenu === 'institutions' ||
                      activeMenu === 'users' ||
                      activeMenu === 'divisions' ||
                      activeMenu === 'audit-logs' ||
                      activeMenu === 'security-policy' ||
                      activeMenu === 'storage-reconciliation'
                        ? 'bg-sky-50 text-[#0284C7] border border-sky-200/80'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Settings className="w-4 h-4 text-[#0284C7]" />
                      <span>系统管理</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        systemMenuExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {systemMenuExpanded && (
                    <div className="mt-1.5 ml-4 pl-3 border-l-2 border-slate-200 space-y-1">
                      <button
                        type="button"
                        onClick={() => setActiveMenu('institutions')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'institutions'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Building2 className="w-3.5 h-3.5" />
                          <span>院校管理</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                            activeMenu === 'institutions'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          {institutions.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMenu('users')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'users'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <UserCog className="w-3.5 h-3.5" />
                          <span>用户管理</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                            activeMenu === 'users'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          {platformUsers.filter((u) => !u.isDeleted).length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveMenu('divisions')}
                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          activeMenu === 'divisions'
                            ? 'bg-[#0284C7] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>赛区管理</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                            activeMenu === 'divisions'
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                          }`}
                        >
                          {divisions.length}
                        </span>
                      </button>

                      {(adminRole === 'super_admin' || adminRole === 'secretariat_admin') && (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveMenu('audit-logs')}
                            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                              activeMenu === 'audit-logs'
                                ? 'bg-[#0284C7] text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <ScrollText className="w-3.5 h-3.5" />
                              <span>日志审计</span>
                            </span>
                            <span
                              className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded ${
                                activeMenu === 'audit-logs'
                                  ? 'bg-white/20 text-white'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                              }`}
                            >
                              {auditLogs.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveMenu('security-policy')}
                            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                              activeMenu === 'security-policy'
                                ? 'bg-[#0284C7] text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>安全策略</span>
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveMenu('storage-reconciliation')}
                            className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                              activeMenu === 'storage-reconciliation'
                                ? 'bg-[#0284C7] text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <Database className="w-3.5 h-3.5" />
                              <span>存储对账</span>
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* 底部管理员信息与返回前台按钮（浅色工作台底栏） */}
        <div className="p-4 border-t border-slate-200/90 space-y-3 bg-slate-50/80">
          <div className="px-2 space-y-1 text-xs">
            <div className="text-slate-500 font-medium">当前登录身份：</div>
            <div className="font-extrabold text-slate-900 leading-snug">
              {effectiveAdminDisplayName}
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToFrontend}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-sky-50 text-slate-700 hover:text-[#0284C7] text-xs font-bold flex items-center justify-center gap-2 border border-slate-200/90 shadow-2xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回前台官网</span>
          </button>
        </div>
      </aside>

      {/* 右侧主工作区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶部状态栏（含后台管理员身份/权限视角切换器） */}
        <header className="min-h-16 py-2.5 bg-white border-b border-slate-200 px-6 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400">后台管理</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            {activeMenu === 'registrations-defense' ? (
              <span className="font-bold text-slate-900">报名管理 &rsaquo; 防护赛报名管理</span>
            ) : activeMenu === 'registrations-works' ? (
              <span className="font-bold text-slate-900">报名管理 &rsaquo; 作品赛报名管理</span>
            ) : activeMenu === 'certificates' ? (
              <span className="font-bold text-slate-900">
                证书管理
                {certBreadcrumbSub === 'templates'
                  ? ' › 证书模板管理'
                  : certBreadcrumbSub === 'wizard'
                  ? ' › 新增证书'
                  : ''}
              </span>
            ) : activeMenu === 'analytics' ? (
              <span className="font-bold text-slate-900">数据分析</span>
            ) : activeMenu === 'works-review-school' ? (
              <span className="font-bold text-slate-900">作品评审 &rsaquo; 校内评审</span>
            ) : activeMenu === 'works-review-prelim' ? (
              <span className="font-bold text-slate-900">作品评审 &rsaquo; 初赛评审</span>
            ) : activeMenu === 'competitions' ? (
              <>
                <button
                  type="button"
                  onClick={() => setSubView('list')}
                  className={`font-bold cursor-pointer ${
                    subView === 'list' ? 'text-slate-900' : 'text-[#0284C7] hover:underline'
                  }`}
                >
                  赛事管理
                </button>
                {subView === 'form' && (
                  <>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                    <span className="font-bold text-slate-900">
                      {editingId ? '编辑赛事' : '新增赛事'}
                    </span>
                  </>
                )}
              </>
            ) : activeMenu === 'verify-student' ? (
              <span className="font-bold text-slate-900">认证管理 &rsaquo; 学生认证</span>
            ) : activeMenu === 'verify-teacher' ? (
              <span className="font-bold text-slate-900">认证管理 &rsaquo; 教师认证</span>
            ) : activeMenu === 'verify-univ-admin' ? (
              <span className="font-bold text-slate-900">认证管理 &rsaquo; 高校管理员认证</span>
            ) : activeMenu === 'verify-secretariat-admin' ? (
              <span className="font-bold text-slate-900">认证管理 &rsaquo; 秘书处管理员认证</span>
            ) : activeMenu === 'verify-school-expert' ? (
              <span className="font-bold text-slate-900">认证管理 &rsaquo; 高校专家认证</span>
            ) : activeMenu === 'verify-competition-expert' ? (
              <span className="font-bold text-slate-900">认证管理 &rsaquo; 大赛专家认证</span>
            ) : activeMenu === 'mail-templates' ? (
              <span className="font-bold text-slate-900">通知管理 &rsaquo; 邮件模板管理</span>
            ) : activeMenu === 'mail-queue' ? (
              <span className="font-bold text-slate-900">通知管理 &rsaquo; 发送队列</span>
            ) : activeMenu === 'institutions' ? (
              <span className="font-bold text-slate-900">系统管理 &rsaquo; 院校管理</span>
            ) : activeMenu === 'users' ? (
              <span className="font-bold text-slate-900">系统管理 &rsaquo; 用户管理</span>
            ) : activeMenu === 'divisions' ? (
              <span className="font-bold text-slate-900">系统管理 &rsaquo; 赛区管理</span>
            ) : activeMenu === 'audit-logs' ? (
              <span className="font-bold text-slate-900">系统管理 &rsaquo; 日志审计</span>
            ) : activeMenu === 'security-policy' ? (
              <span className="font-bold text-slate-900">系统管理 &rsaquo; 安全策略</span>
            ) : activeMenu === 'storage-reconciliation' ? (
              <span className="font-bold text-slate-900">系统管理 &rsaquo; 存储对账</span>
            ) : activeMenu === 'content-home' ? (
              <span className="font-bold text-slate-900">内容管理 &rsaquo; 首页配置</span>
            ) : activeMenu === 'content-announcements' ? (
              <span className="font-bold text-slate-900">内容管理 &rsaquo; 通知公告</span>
            ) : activeMenu === 'content-news' ? (
              <span className="font-bold text-slate-900">内容管理 &rsaquo; 赛事新闻</span>
            ) : activeMenu === 'content-excellent-works' ? (
              <span className="font-bold text-slate-900">内容管理 &rsaquo; 优秀作品管理</span>
            ) : activeMenu === 'content-help' ? (
              <span className="font-bold text-slate-900">内容管理 &rsaquo; 帮助中心</span>
            ) : (
              <span className="font-bold text-slate-900">内容管理 &rsaquo; 赛事动态</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* 角色权限视角切换器（组委会超级管理员 / 高校管理员 / 秘书处管理员 / 高校专家 / 大赛专家） */}
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 pl-2 pr-1">
                当前角色视角：
              </span>
              <button
                type="button"
                onClick={() => setAdminRole('super_admin')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  adminRole === 'super_admin'
                    ? 'bg-[#0284C7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                组委会超级管理员
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminRole('school_admin');
                  if (
                    activeMenu !== 'registrations-defense' &&
                    activeMenu !== 'registrations-works' &&
                    activeMenu !== 'works-review-school' &&
                    activeMenu !== 'verify-student' &&
                    activeMenu !== 'verify-teacher' &&
                    activeMenu !== 'verify-school-expert'
                  ) {
                    setActiveMenu('registrations-defense');
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  adminRole === 'school_admin'
                    ? 'bg-[#0284C7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                高校管理员
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminRole('secretariat_admin');
                  if (
                    activeMenu !== 'registrations-defense' &&
                    activeMenu !== 'registrations-works' &&
                    activeMenu !== 'certificates' &&
                    activeMenu !== 'analytics' &&
                    activeMenu !== 'works-review-school' &&
                    activeMenu !== 'works-review-prelim' &&
                    activeMenu !== 'verify-school-expert' &&
                    activeMenu !== 'verify-competition-expert' &&
                    activeMenu !== 'verify-univ-admin' &&
                    activeMenu !== 'verify-secretariat-admin' &&
                    activeMenu !== 'mail-templates' &&
                    activeMenu !== 'mail-queue'
                  ) {
                    setActiveMenu('registrations-defense');
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  adminRole === 'secretariat_admin'
                    ? 'bg-[#0284C7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                秘书处管理员
              </button>
              <button
                type="button"
                onClick={() => {
                  const check = validateExpertPortalAccess({
                    expertType: 'school',
                    username: adminUsername,
                    phone: currentUserPhone || initialAdminAccount?.phone,
                    schoolExpertCertState,
                    competitionExpertCertState,
                    expertCertRecords,
                  });
                  if (!check.ok) {
                    showToast(
                      check.reason ||
                        '无法切换至【高校专家】视角：请先通过高校专家认证审核并完善专家关键词。',
                      'error'
                    );
                    return;
                  }
                  setAdminRole('school_expert');
                  setActiveMenu('works-review-school');
                  showToast('已切换至【高校专家】视角（校内评审工作台）', 'success');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  adminRole === 'school_expert'
                    ? 'bg-[#0284C7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                高校专家
              </button>
              <button
                type="button"
                onClick={() => {
                  const check = validateExpertPortalAccess({
                    expertType: 'competition',
                    username: adminUsername,
                    phone: currentUserPhone || initialAdminAccount?.phone,
                    schoolExpertCertState,
                    competitionExpertCertState,
                    expertCertRecords,
                  });
                  if (!check.ok) {
                    showToast(
                      check.reason ||
                        '无法切换至【大赛专家】视角：请先通过大赛专家认证审核并完善专家关键词。',
                      'error'
                    );
                    return;
                  }
                  setAdminRole('competition_expert');
                  setActiveMenu('works-review-prelim');
                  showToast('已切换至【大赛专家】视角（初赛评审工作台）', 'success');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  adminRole === 'competition_expert'
                    ? 'bg-[#0284C7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                大赛专家
              </button>
            </div>

            {adminRole === 'school_admin' && (
              <select
                value={selectedSchoolInstId}
                onChange={(e) => setSelectedSchoolInstId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-xs font-bold text-[#0369A1] focus:outline-none cursor-pointer"
                title="选择当前登录高校管理员绑定的院校ID"
              >
                {institutions.slice(0, 8).map((inst) => {
                  const cnt = platformUsers.filter(
                    (u) =>
                      u.tags?.includes('高校管理员') &&
                      u.managedInstitutionId === inst.id
                  ).length;
                  return (
                    <option key={inst.id} value={inst.id}>
                      绑定院校：{inst.name} (ID:{inst.id} · 管理员{cnt}人)
                    </option>
                  );
                })}
              </select>
            )}

            <button
              type="button"
              onClick={onBackToFrontend}
              className="px-3.5 py-1.5 text-xs font-semibold text-[#0284C7] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>返回前台查看实时效果</span>
            </button>
          </div>
        </header>

        {/* 全局操作反馈提示 */}
        {adminToast && (
          <div
            className={`mx-6 mt-4 p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between shadow-2xs ${
              adminToastType === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {adminToastType === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span>{adminToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setAdminToast(null)}
              className={
                adminToastType === 'error'
                  ? 'text-red-700 hover:text-red-950 cursor-pointer'
                  : 'text-emerald-700 hover:text-emerald-950 cursor-pointer'
              }
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 主内容切换：报名管理 / 认证管理 / 院校管理 / 内容管理(赛事新闻/赛事动态) / 赛事管理 */}
        <main className="p-6 xl:p-8 2xl:p-10 flex-1 overflow-y-auto">
          {activeMenu === 'registrations-defense' ? (
            <AdminRegistrationManagement
              competitions={competitions}
              registrationConfigs={registrationConfigs}
              onUpdateRegistrationConfigs={onUpdateRegistrationConfigs}
              captainTeams={captainTeams}
              onUpdateCaptainTeams={onUpdateCaptainTeams}
              platformUsers={platformUsers}
              institutions={institutions}
              divisions={divisions}
              adminName={effectiveAdminDisplayName}
              adminRole={adminRole}
              adminInstitutionId={currentSchoolInstitution?.id || 'inst-3'}
              adminInstitutionName={
                currentSchoolInstitution?.name || '北京航空航天大学'
              }
              onAddAuditLog={onAddAuditLog}
              onSendSystemNotification={onSendSystemNotification}
              onToast={showToast}
            />
          ) : activeMenu === 'registrations-works' ? (
            <AdminWorksRegistrationManagement
              competitions={competitions}
              worksConfigs={worksConfigs}
              onUpdateWorksConfigs={onUpdateWorksConfigs}
              worksTeams={worksTeams}
              onUpdateWorksTeams={onUpdateWorksTeams}
              promotionBatches={worksPromotionBatches}
              onUpdatePromotionBatches={onUpdateWorksPromotionBatches}
              platformUsers={platformUsers}
              institutions={institutions}
              divisions={divisions}
              adminRole={adminRole}
              adminName={effectiveAdminDisplayName}
              adminUsername={adminUsername}
              adminInstitutionName={
                currentSchoolInstitution?.name || '北京航空航天大学'
              }
              expertCertRecords={expertCertRecords}
              onAddAuditLog={onAddAuditLog}
              onSendSystemNotification={onSendSystemNotification}
              onEnqueueReviewAssignEmails={({
                stage,
                competitionTitle,
                experts,
                deadline,
                isExtraAdd,
                extraTeamName,
              }) => {
                const tpl = mailTemplates.find(
                  (t) => t.code === 'MAIL_REVIEW_ASSIGN_REMIND'
                );
                if (!tpl || !tpl.enabled || experts.length === 0) return;
                const stageLabel = stage === 'school' ? '校内评审' : '初赛评审';
                const stripTitle = (raw: string) =>
                  raw
                    .replace(/(教授|副教授|研究员|高级工程师|工程师|讲师)$/g, '')
                    .trim();
                const baseSeq = mailQueue.length + 1;
                const createdRecords: MailQueueRecord[] = [];
                let noEmailFailedCount = 0;

                experts.forEach((exp, idx) => {
                  const cleanName = stripTitle(exp.name);
                  const certMatch = expertCertRecords.find(
                    (c) =>
                      c.id === exp.id ||
                      stripTitle(c.realName || '') === cleanName
                  );
                  const userMatch = platformUsers.find(
                    (u) =>
                      !u.isDeleted &&
                      ((u.realName && stripTitle(u.realName) === cleanName) ||
                        stripTitle(u.name || '') === cleanName ||
                        (certMatch?.username && u.username === certMatch.username))
                  );
                  const resolvedEmail = (
                    certMatch?.email ||
                    userMatch?.email ||
                    ''
                  ).trim();

                  const rec = createReviewAssignMailRecord({
                    template: tpl,
                    expertName: exp.name,
                    expertEmail: resolvedEmail,
                    competitionTitle,
                    reviewStageLabel: stageLabel,
                    workCount: exp.workCount,
                    deadlineText: deadline || '2026-12-31 23:59:59',
                    isExtraAdd,
                    extraTeamName,
                    seqNo: baseSeq + idx,
                  });
                  if (rec) {
                    if (rec.status === '发送失败' && !rec.recipientEmail) {
                      noEmailFailedCount += 1;
                    }
                    createdRecords.push(rec);
                  }
                });

                if (createdRecords.length === 0) return;
                onUpdateMailQueue((prev) => [...createdRecords, ...prev]);
                onAddAuditLog?.({
                  operator: effectiveAdminDisplayName,
                  ip: '10.28.104.22',
                  location: '作品赛报名管理',
                  device: 'Web 管理端',
                  action: '评审提醒邮件入队',
                  behaviorType: '权限与配置变更',
                  businessObject: `发送队列 · ${stageLabel}评审提醒`,
                  configModule: '通知管理 / 发送队列',
                  result: '成功',
                  detail: `赛事：${competitionTitle}｜模式：${
                    isExtraAdd ? '手动增派单件提醒' : '同批按专家聚合汇总'
                  }｜生成任务数：${createdRecords.length}｜无邮箱发送失败：${noEmailFailedCount}`,
                });
              }}
              onToast={showToast}
            />
          ) : activeMenu === 'certificates' ? (
            <AdminCertificateManagement
              certificates={managedCertificates}
              onUpdateCertificates={onUpdateManagedCertificates}
              templates={certificateTemplates}
              onUpdateTemplates={onUpdateCertificateTemplates}
              certQueryLogs={certQueryLogs}
              competitions={competitions}
              captainTeams={captainTeams}
              worksTeams={worksTeams}
              platformUsers={platformUsers}
              adminName={effectiveAdminDisplayName}
              onAddAuditLog={onAddAuditLog}
              onSendSystemNotification={onSendSystemNotification}
              onSimulateQrVerify={onSimulateQrVerify}
              onToast={showToast}
              onBreadcrumbSubChange={setCertBreadcrumbSub}
            />
          ) : activeMenu === 'analytics' ? (
            <AdminAnalyticsDashboard
              adminRole={adminRole}
              competitions={competitions}
              captainTeams={captainTeams}
              worksTeams={worksTeams}
              worksConfigs={worksConfigs}
              institutions={institutions}
              divisions={divisions}
              platformUsers={platformUsers}
              managedNotices={managedNotices}
              managedNews={managedNews}
              managedMoments={managedMoments}
              excellentWorks={excellentWorks}
              auditLogs={auditLogs}
              onToast={showToast}
            />
          ) : activeMenu === 'works-review-school' ? (
            (() => {
              if (adminRole === 'school_expert') {
                const check = validateExpertPortalAccess({
                  expertType: 'school',
                  username: adminUsername,
                  phone: currentUserPhone || initialAdminAccount?.phone,
                  schoolExpertCertState,
                  competitionExpertCertState,
                  expertCertRecords,
                });
                if (!check.ok) {
                  return (
                    <div className="bg-white rounded-2xl border border-red-200 p-8 max-w-xl mx-auto mt-8 text-center space-y-4 shadow-2xs">
                      <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                        <AlertTriangle className="w-6 h-6" />
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        无法进入【校内评审】页面
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{check.reason}</p>
                      <button
                        type="button"
                        onClick={onBackToFrontend}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        返回前台首页
                      </button>
                    </div>
                  );
                }
              }
              return (
                <AdminWorksReviewManagement
                  reviewStage="school"
                  competitions={competitions}
                  worksConfigs={worksConfigs}
                  worksTeams={worksTeams}
                  onUpdateWorksTeams={onUpdateWorksTeams}
                  institutions={institutions}
                  adminRole={adminRole}
                  adminName={effectiveAdminDisplayName}
                  adminUsername={adminUsername}
                  adminInstitutionName={effectiveAdminInstitutionName}
                  onAddAuditLog={onAddAuditLog}
                  onToast={showToast}
                />
              );
            })()
          ) : activeMenu === 'works-review-prelim' ? (
            (() => {
              if (adminRole === 'competition_expert') {
                const check = validateExpertPortalAccess({
                  expertType: 'competition',
                  username: adminUsername,
                  phone: currentUserPhone || initialAdminAccount?.phone,
                  schoolExpertCertState,
                  competitionExpertCertState,
                  expertCertRecords,
                });
                if (!check.ok) {
                  return (
                    <div className="bg-white rounded-2xl border border-red-200 p-8 max-w-xl mx-auto mt-8 text-center space-y-4 shadow-2xs">
                      <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                        <AlertTriangle className="w-6 h-6" />
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        无法进入【初赛评审】页面
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{check.reason}</p>
                      <button
                        type="button"
                        onClick={onBackToFrontend}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        返回前台首页
                      </button>
                    </div>
                  );
                }
              }
              return (
                <AdminWorksReviewManagement
                  reviewStage="prelim"
                  competitions={competitions}
                  worksConfigs={worksConfigs}
                  worksTeams={worksTeams}
                  onUpdateWorksTeams={onUpdateWorksTeams}
                  institutions={institutions}
                  adminRole={adminRole}
                  adminName={effectiveAdminDisplayName}
                  adminUsername={adminUsername}
                  adminInstitutionName={effectiveAdminInstitutionName}
                  onAddAuditLog={onAddAuditLog}
                  onToast={showToast}
                />
              );
            })()
          ) : activeMenu === 'verify-student' ? (
            <AdminVerificationManagement
              applicantType="student"
              records={verificationRecords}
              onChangeRecords={onUpdateVerificationRecords}
              institutions={institutions}
              reviewerName={effectiveAdminDisplayName}
              lockedUniversity={
                adminRole === 'school_admin'
                  ? currentSchoolInstitution?.name || '北京航空航天大学'
                  : undefined
              }
              platformUsers={platformUsers}
              onUpdatePlatformUsers={onUpdatePlatformUsers}
              onApproveSyncUser={onApproveVerificationSync}
              onRejectSyncUser={onRejectVerificationSync}
            />
          ) : activeMenu === 'verify-teacher' ? (
            <AdminVerificationManagement
              applicantType="teacher"
              records={verificationRecords}
              onChangeRecords={onUpdateVerificationRecords}
              institutions={institutions}
              reviewerName={effectiveAdminDisplayName}
              lockedUniversity={
                adminRole === 'school_admin'
                  ? currentSchoolInstitution?.name || '北京航空航天大学'
                  : undefined
              }
              platformUsers={platformUsers}
              onUpdatePlatformUsers={onUpdatePlatformUsers}
              onApproveSyncUser={onApproveVerificationSync}
              onRejectSyncUser={onRejectVerificationSync}
            />
          ) : activeMenu === 'verify-univ-admin' ? (
            <AdminVerificationManagement
              applicantType="univ_admin"
              records={verificationRecords}
              onChangeRecords={onUpdateVerificationRecords}
              institutions={institutions}
              reviewerName={effectiveAdminDisplayName}
              lockedUniversity={
                adminRole === 'school_admin'
                  ? currentSchoolInstitution?.name || '北京航空航天大学'
                  : undefined
              }
              onApproveSyncUser={onApproveVerificationSync}
              onRejectSyncUser={onRejectVerificationSync}
            />
          ) : activeMenu === 'verify-secretariat-admin' ? (
            <AdminSecretariatVerificationManagement
              records={secretariatCertRecords}
              onChangeRecords={onUpdateSecretariatCertRecords}
              platformUsers={platformUsers}
              creatorName={effectiveAdminDisplayName}
              onAddSync={onAddSecretariatSync}
              onDeleteSync={onDeleteSecretariatSync}
            />
          ) : activeMenu === 'verify-school-expert' ? (
            <AdminExpertCertificationManagement
              expertCategory="school"
              lockedUniversity={
                adminRole === 'school_admin'
                  ? currentSchoolInstitution?.name || '北京航空航天大学'
                  : undefined
              }
              records={expertCertRecords}
              onChangeRecords={onUpdateExpertCertRecords}
              worksTeams={worksTeams}
              worksConfigs={worksConfigs}
              platformUsers={platformUsers}
              onUpdatePlatformUsers={onUpdatePlatformUsers}
              institutions={institutions}
              reviewerName={effectiveAdminDisplayName}
              onApproveSyncExpert={onApproveExpertCertSync}
              onRejectSyncExpert={onRejectExpertCertSync}
              onEditSyncExpert={onEditExpertCertSync}
              onDeleteSyncExpert={onDeleteExpertCertSync}
              onAddAuditLog={onAddAuditLog}
              onToast={showToast}
            />
          ) : activeMenu === 'verify-competition-expert' ? (
            <AdminExpertCertificationManagement
              expertCategory="competition"
              records={expertCertRecords}
              onChangeRecords={onUpdateExpertCertRecords}
              worksTeams={worksTeams}
              worksConfigs={worksConfigs}
              platformUsers={platformUsers}
              onUpdatePlatformUsers={onUpdatePlatformUsers}
              institutions={institutions}
              reviewerName={effectiveAdminDisplayName}
              onApproveSyncExpert={onApproveExpertCertSync}
              onRejectSyncExpert={onRejectExpertCertSync}
              onEditSyncExpert={onEditExpertCertSync}
              onDeleteSyncExpert={onDeleteExpertCertSync}
              onAddAuditLog={onAddAuditLog}
              onToast={showToast}
            />
          ) : activeMenu === 'mail-templates' ? (
            <AdminMailTemplatesManagement
              templates={mailTemplates}
              onUpdateTemplates={onUpdateMailTemplates}
              mailQueue={mailQueue}
              onUpdateMailQueue={onUpdateMailQueue}
              adminName={effectiveAdminDisplayName}
              onAddAuditLog={onAddAuditLog}
              onToast={showToast}
            />
          ) : activeMenu === 'mail-queue' ? (
            <AdminMailQueueManagement
              mailQueue={mailQueue}
              onUpdateMailQueue={onUpdateMailQueue}
              templates={mailTemplates}
              adminName={effectiveAdminDisplayName}
              onAddAuditLog={onAddAuditLog}
              onToast={showToast}
            />
          ) : activeMenu === 'institutions' ? (
            <AdminInstitutionManagement
              institutions={institutions}
              onChangeInstitutions={onUpdateInstitutions}
              platformUsers={platformUsers}
              onUpdatePlatformUsers={onUpdatePlatformUsers}
              captainTeams={captainTeams}
              onUpdateCaptainTeams={onUpdateCaptainTeams}
            />
          ) : activeMenu === 'users' && onUpdatePlatformUsers ? (
            <AdminUserManagement
              users={platformUsers}
              onUpdateUsers={onUpdatePlatformUsers}
              institutions={institutions}
              onUpdateInstitutions={onUpdateInstitutions}
              captainTeams={captainTeams}
              currentLoginUsername={adminUsername}
              currentAdminDisplayName={effectiveAdminDisplayName}
              auditLogs={auditLogs}
              onAddAuditLog={onAddAuditLog}
            />
          ) : activeMenu === 'divisions' ? (
            <AdminDivisionManagement
              divisions={divisions}
              onChangeDivisions={onChangeDivisions || (() => {})}
            />
          ) : activeMenu === 'audit-logs' ? (
            <AdminAuditLogsManagement
              auditLogs={auditLogs}
              platformUsers={platformUsers}
              adminRole={adminRole}
              adminName={effectiveAdminDisplayName}
              adminUsername={adminUsername}
              onAddAuditLog={onAddAuditLog}
              onToast={showToast}
            />
          ) : activeMenu === 'security-policy' ? (
            <AdminSecurityPolicy
              adminName={effectiveAdminDisplayName}
              onAddAuditLog={onAddAuditLog}
              onToast={showToast}
            />
          ) : activeMenu === 'storage-reconciliation' ? (
            <AdminStorageReconciliationManagement
              competitions={competitions}
              adminRole={adminRole}
              adminName={effectiveAdminDisplayName}
              adminUsername={adminUsername}
              onAddAuditLog={onAddAuditLog}
              onToast={showToast}
            />
          ) : activeMenu === 'content-home' ? (
            <AdminHomeConfigManagement
              homeBanners={homeBanners}
              onChangeHomeBanners={onChangeHomeBanners || (() => {})}
              recommendedCompIds={recommendedCompIds}
              onChangeRecommendedCompIds={onChangeRecommendedCompIds || (() => {})}
              pastReviews={pastReviews}
              onChangePastReviews={onChangePastReviews}
              competitions={competitions}
              onAddAuditLog={onAddAuditLog}
              operatorName={effectiveAdminDisplayName}
            />
          ) : activeMenu === 'content-announcements' ? (
            <AdminNoticesManagement
              noticesList={managedNotices}
              onChangeNoticesList={onUpdateManagedNotices}
            />
          ) : activeMenu === 'content-news' ? (
            <AdminNewsManagement
              newsList={managedNews}
              onChangeNewsList={onUpdateManagedNews}
            />
          ) : activeMenu === 'content-moments' ? (
            <AdminMomentsManagement
              momentsList={managedMoments}
              onChangeMomentsList={onUpdateManagedMoments}
              operatorName={effectiveAdminDisplayName}
              onAddAuditLog={onAddAuditLog}
            />
          ) : activeMenu === 'content-excellent-works' ? (
            <AdminExcellentWorksManagement
              works={excellentWorks}
              onChangeWorks={onChangeExcellentWorks || (() => {})}
              onAddAuditLog={onAddAuditLog}
              operatorName={effectiveAdminDisplayName}
            />
          ) : activeMenu === 'content-help' ? (
            <AdminHelpCenterManagement
              helpCenterContent={helpCenterContent}
              onChangeHelpCenterContent={onChangeHelpCenterContent || (() => {})}
              onAddAuditLog={onAddAuditLog}
              operatorName={effectiveAdminDisplayName}
            />
          ) : subView === 'list' ? (
            <div className="space-y-5">
              {/* 顶部操作与搜索筛选栏 */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* 左侧：按状态筛选 + 按赛事名称搜索 */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                    {/* 状态筛选 */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                        状态筛选：
                      </span>
                      <select
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(e.target.value as 'all' | CompetitionCalculatedStatus)
                        }
                        className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                      >
                        <option value="all">全部状态 ({competitions.length})</option>
                        <option value="ongoing">进行中</option>
                        <option value="upcoming">未开始</option>
                        <option value="ended">已结束</option>
                      </select>
                    </div>

                    {/* 赛事类型筛选 */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                        赛事类型：
                      </span>
                      <select
                        value={typeFilter}
                        onChange={(e) =>
                          setTypeFilter(e.target.value as 'all' | CompetitionType)
                        }
                        className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                      >
                        <option value="all">全部类型</option>
                        <option value="防护赛">防护赛</option>
                        <option value="作品赛">作品赛</option>
                      </select>
                    </div>

                    {/* 赛事名称搜索 */}
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchName}
                        onChange={(e) => setSearchName(e.target.value)}
                        placeholder="输入赛事名称搜索..."
                        className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 右侧：新增赛事主按钮 */}
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={handleOpenCreateForm}
                      className="px-4 py-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>新增赛事</span>
                    </button>
                  </div>
                </div>

                {/* 多选批量操作条（设置公开/隐藏） */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate-500">
                      已勾选 <strong className="text-[#0284C7] font-mono-num">{selectedIds.length}</strong> 项赛事
                    </span>
                    <button
                      type="button"
                      disabled={selectedIds.length === 0}
                      onClick={() => handleBatchSetVisibility(true)}
                      className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>批量设为公开</span>
                    </button>
                    <button
                      type="button"
                      disabled={selectedIds.length === 0}
                      onClick={() => handleBatchSetVisibility(false)}
                      className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>批量设为隐藏</span>
                    </button>
                    {selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        取消选择
                      </button>
                    )}
                  </div>

                  <span className="text-[11px] text-slate-400">
                    说明：设为“隐藏”后，该赛事在前台「赛事目录」中立即不可见
                  </span>
                </div>
              </div>

              {/* 赛事管理数据表格 */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3.5 pl-5 pr-2 w-10">
                          <button
                            type="button"
                            onClick={handleToggleSelectAll}
                            className="text-slate-500 hover:text-[#0284C7] cursor-pointer flex items-center"
                            title="全选/取消全选"
                          >
                            {isAllFilteredSelected ? (
                              <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </th>
                        <th className="py-3.5 px-4 min-w-[260px]">赛事名称</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">赛事类型</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">起止时间</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">状态</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">公开 / 隐藏</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">创建时间</th>
                        <th className="py-3.5 pr-5 pl-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredList.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-slate-400">
                            未找到匹配的赛事记录
                          </td>
                        </tr>
                      ) : (
                        filteredList.map((comp) => {
                          const isChecked = selectedIds.includes(comp.id);
                          const calcStatus = computeCompetitionStatus(comp.startDate, comp.endDate);
                          const statusLabel = getCompetitionStatusLabel(calcStatus);

                          return (
                            <tr
                              key={comp.id}
                              className={`hover:bg-sky-50/40 transition-colors ${
                                isChecked ? 'bg-sky-50/60' : ''
                              }`}
                            >
                              {/* 多选 Checkbox */}
                              <td className="py-4 pl-5 pr-2 align-middle">
                                <button
                                  type="button"
                                  onClick={() => handleToggleSelectRow(comp.id)}
                                  className="text-slate-400 hover:text-[#0284C7] cursor-pointer flex items-center"
                                >
                                  {isChecked ? (
                                    <CheckSquare className="w-4 h-4 text-[#0284C7]" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </td>

                              {/* 赛事名称 */}
                              <td className="py-4 px-4 align-middle">
                                <div className="flex items-center gap-3">
                                  <div className="w-16 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                                    <CompetitionCoverRender
                                      coverTheme={comp.coverTheme}
                                      customCoverUrl={comp.customCoverUrl}
                                      status={calcStatus}
                                      className="w-full h-full"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => onPreviewCompetitionInFrontend(comp)}
                                      className="font-bold text-slate-900 hover:text-[#0284C7] text-left line-clamp-1 cursor-pointer"
                                      title="点击在前台预览该赛事详情页"
                                    >
                                      {comp.title}
                                    </button>
                                    <div className="text-[11px] text-slate-400 truncate max-w-md mt-0.5">
                                      {comp.summary}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* 赛事类型 */}
                              <td className="py-4 px-4 align-middle whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${
                                    (comp.competitionType || '防护赛') === '防护赛'
                                      ? 'bg-sky-50 text-[#0284C7] border-sky-200'
                                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  }`}
                                >
                                  {comp.competitionType || '防护赛'}
                                </span>
                              </td>

                              {/* 起止时间 */}
                              <td className="py-4 px-4 align-middle font-mono-num text-slate-700 whitespace-nowrap">
                                <div>{comp.startDate}</div>
                                <div className="text-slate-400 text-[11px]">至 {comp.endDate}</div>
                              </td>

                              {/* 状态（根据起止时间自动判断） */}
                              <td className="py-4 px-4 align-middle whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <span
                                    className={`w-2 h-2 rounded-full ${getStatusDotClass(
                                      calcStatus
                                    )}`}
                                  />
                                  <span className={getStatusTextClass(calcStatus)}>
                                    {statusLabel}
                                  </span>
                                </div>
                              </td>

                              {/* 公开 / 隐藏 */}
                              <td className="py-4 px-4 align-middle whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleSingleToggleVisibility(comp)}
                                  className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${
                                    comp.isPublic ? 'text-emerald-700' : 'text-slate-400'
                                  }`}
                                  title="点击切换公开/隐藏状态"
                                >
                                  {comp.isPublic ? (
                                    <>
                                      <Eye className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>公开</span>
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                                      <span>隐藏</span>
                                    </>
                                  )}
                                </button>
                              </td>

                              {/* 创建时间 */}
                              <td className="py-4 px-4 align-middle font-mono-num text-slate-500 whitespace-nowrap">
                                {comp.createdAt}
                              </td>

                              {/* 操作：详情、编辑、删除 */}
                              <td className="py-4 pr-5 pl-4 align-middle text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => setViewingCompetitionDetail(comp)}
                                    className="text-slate-600 hover:text-[#0284C7] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>详情</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditForm(comp)}
                                    className="text-[#0284C7] hover:text-[#0369A1] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>编辑</span>
                                  </button>

                                  {deleteConfirmId === comp.id ? (
                                    <span className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 px-2 py-1 rounded">
                                      <span className="text-[11px] text-red-700">确认删除?</span>
                                      <button
                                        type="button"
                                        onClick={() => handleConfirmDelete(comp.id)}
                                        className="text-red-600 font-bold hover:underline cursor-pointer"
                                      >
                                        是
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeleteConfirmId(null)}
                                        className="text-slate-500 hover:underline cursor-pointer"
                                      >
                                        否
                                      </button>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setDeleteConfirmId(comp.id)}
                                      className="text-red-600 hover:text-red-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>删除</span>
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
            </div>
          ) : (
            /* ===============================================================
               新增 / 编辑赛事表单页
               包含：赛事名称、赛事封面、赛事简介、起止时间、赛程、赛道（自定义添加）、赛事介绍（Markdown文档编辑器）
               =============================================================== */
            <form onSubmit={handleSaveForm} className="max-w-6xl 2xl:max-w-[1440px] mx-auto space-y-6 pb-12">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 xl:p-10 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {editingId ? '编辑赛事信息' : '新增赛事'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      保存后将实时同步至前台「赛事目录」与「赛事详情页」
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubView('list')}
                    className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    返回列表
                  </button>
                </div>

                {formError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* 1. 赛事名称、赛事类型、主办单位 & 公开状态 */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-8">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      赛事名称 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="例如：2026第五届“XX杯”全国网数智安全大赛 · 网络安全攻防实战赛"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      赛事类型 <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['防护赛', '作品赛'] as CompetitionType[]).map((typeOption) => {
                        const isSelected = formCompetitionType === typeOption;
                        return (
                          <button
                            key={typeOption}
                            type="button"
                            onClick={() => setFormCompetitionType(typeOption)}
                            className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              isSelected
                                ? typeOption === '防护赛'
                                  ? 'bg-sky-50 border-[#0284C7] text-[#0284C7] ring-1 ring-[#0284C7]/20'
                                  : 'bg-indigo-50 border-indigo-600 text-indigo-700 ring-1 ring-indigo-600/20'
                                : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {typeOption === '防护赛' ? (
                              <Shield className="w-3.5 h-3.5" />
                            ) : (
                              <Layers className="w-3.5 h-3.5" />
                            )}
                            <span>{typeOption}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="md:col-span-8">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      主办单位
                    </label>
                    <input
                      type="text"
                      value={formOrganizer}
                      onChange={(e) => setFormOrganizer(e.target.value)}
                      placeholder="例如：“XX杯”全国网数智安全大赛组委会"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      前台展示状态
                    </label>
                    <select
                      value={formIsPublic ? 'public' : 'hidden'}
                      onChange={(e) => setFormIsPublic(e.target.value === 'public')}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="public">公开（前台可见）</option>
                      <option value="hidden">隐藏（前台不可见）</option>
                    </select>
                  </div>
                </div>

                {/* 2. 开始时间 & 结束时间（精确到时分秒） + 自动状态判断预览 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      开始时间（精确到时分秒） <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      step="1"
                      required
                      value={toDatetimeLocalValue(formStartDate, '09:00:00')}
                      onChange={(e) =>
                        setFormStartDate(fromDatetimeLocalValue(e.target.value, '09:00:00'))
                      }
                      className="w-full px-3 py-2 text-xs font-mono-num bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      结束时间（精确到时分秒） <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      step="1"
                      required
                      value={toDatetimeLocalValue(formEndDate, '18:00:00')}
                      onChange={(e) =>
                        setFormEndDate(fromDatetimeLocalValue(e.target.value, '18:00:00'))
                      }
                      className="w-full px-3 py-2 text-xs font-mono-num bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <div className="text-xs text-slate-500 mb-1">系统根据开始/结束时间自动判定状态：</div>
                    <div className="inline-flex items-center gap-2 text-sm">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${getStatusDotClass(
                          previewCalcStatus
                        )}`}
                      />
                      <span className={getStatusTextClass(previewCalcStatus)}>
                        {previewStatusLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. 赛事封面配置（单默认封面 + 支持上传封面替换 + 格式/像素/大小要求） */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-700">
                    赛事封面 <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center p-4 rounded-xl bg-slate-50/70 border border-slate-200/90">
                    <div className="md:col-span-5 h-44 rounded-xl overflow-hidden border border-slate-200 shadow-2xs relative">
                      <CompetitionCoverRender
                        coverTheme={formCoverTheme}
                        customCoverUrl={formCustomCoverUrl}
                        status={previewCalcStatus}
                        className="w-full h-full"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-900/75 backdrop-blur-xs text-white text-[11px] font-semibold">
                        {formCustomCoverUrl ? '当前：自定义上传封面' : '当前：官方默认封面'}
                      </span>
                    </div>
                    <div className="md:col-span-7 space-y-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="px-4 py-2 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>上传封面进行替换</span>
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            onChange={handleCoverFileUpload}
                            className="hidden"
                          />
                        </label>
                        {formCustomCoverUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormCustomCoverUrl('');
                              setFormCoverTheme('network');
                              setCoverUploadHint('已恢复为平台官方默认封面');
                            }}
                            className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>恢复默认封面</span>
                          </button>
                        )}
                      </div>

                      {coverUploadHint && (
                        <div
                          className={`text-xs font-semibold px-3 py-1.5 rounded-lg border ${
                            coverUploadHint.startsWith('上传失败')
                              ? 'bg-red-50 border-red-200 text-red-700'
                              : 'bg-sky-50 border-sky-200 text-[#0369A1]'
                          }`}
                        >
                          {coverUploadHint}
                        </div>
                      )}

                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/90 space-y-1.5 text-xs text-slate-600">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-[#0284C7]" />
                          <span>赛事封面上传规范要求（默认提供官方标准封面，可上传替换）：</span>
                        </div>
                        <ul className="space-y-1 text-[11px] text-slate-500 pl-5 list-disc">
                          <li>
                            <strong className="text-slate-700">图片格式：</strong>支持 <span className="font-mono-num text-slate-800">JPG、JPEG、PNG、WebP</span> 格式
                          </li>
                          <li>
                            <strong className="text-slate-700">建议像素与比例：</strong>推荐尺寸 <span className="font-mono-num text-slate-800">1200 × 675 px</span>（标准 16:9 横版比例，最低分辨率不小于 800 × 450 px）
                          </li>
                          <li>
                            <strong className="text-slate-700">文件大小限制：</strong>单张封面图片文件大小不超过 <span className="font-mono-num text-slate-800">5 MB</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. 赛事简介 */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    赛事简介 <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={formSummary}
                    onChange={(e) => setFormSummary(e.target.value)}
                    placeholder="简要介绍本项赛事的核心方向、赛制特色与参赛价值（将在赛事目录长条卡片及详情页顶部展示）..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none"
                  />
                </div>

                {/* 5. 自定义标签配置 */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    自定义标签（在赛事目录卡片及详情页顶部展示）
                  </label>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {formCustomTags.map((tag, idx) => (
                      <span
                        key={`${tag}-${idx}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0369A1]"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setFormCustomTags((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 max-w-md">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newTagInput.trim()) {
                            setFormCustomTags((prev) => [...prev, newTagInput.trim()]);
                            setNewTagInput('');
                          }
                        }
                      }}
                      placeholder="输入标签名称后点击添加（如：CTF夺旗赛）"
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newTagInput.trim()) {
                          setFormCustomTags((prev) => [...prev, newTagInput.trim()]);
                          setNewTagInput('');
                        }
                      }}
                      className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      + 添加标签
                    </button>
                  </div>
                </div>
              </div>

              {/* 6. 赛程配置（对应详情页右栏纵向时间轴：只留赛程名称与精确到年月日时分的起止时间） */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#0284C7]" />
                      <span>比赛赛程配置（对应详情页右栏纵向时间轴）</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      按先后顺序配置各赛程名称及起止时间（精确到年月日时分，如 2026-11-22 09:00 ~ 2026-11-23 18:00）
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFormSchedule((prev) => [
                        ...prev,
                        {
                          id: `st-${Date.now()}-${prev.length}`,
                          stage: '',
                          dateRange: '',
                          description: '',
                        },
                      ])
                    }
                    className="px-3.5 py-2 bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加赛程阶段</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {formSchedule.map((st, idx) => (
                    <div
                      key={st.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200/80"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                          <span className="text-xs font-mono-num font-bold text-[#0284C7] shrink-0">
                            赛程 0{idx + 1}
                          </span>
                          <input
                            type="text"
                            value={st.stage}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormSchedule((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, stage: val } : item))
                              );
                            }}
                            placeholder="赛程名称（如：全国线上初赛）"
                            className="w-full sm:w-64 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-semibold focus:border-[#0284C7] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={st.dateRange}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormSchedule((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, dateRange: val } : item
                                )
                              );
                            }}
                            placeholder="起止时间（精确到年月日时分，如：2026-11-22 09:00 ~ 2026-11-23 18:00）"
                            className="flex-1 px-3 py-2 text-xs font-mono-num bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFormSchedule((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-red-500 hover:text-red-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer self-end sm:self-auto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>删除</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 8. 赛事介绍（Markdown 文档编辑器） */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#0284C7]" />
                      <span>赛事介绍（Markdown 文档编辑器）</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      支持 Markdown 语法自由编辑，保存后渲染于前台赛事详情页左栏
                    </p>
                  </div>

                  {/* 编辑器视图模式切换 */}
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                    {(
                      [
                        { key: 'split', label: '分栏实时预览' },
                        { key: 'edit', label: '纯编辑模式' },
                        { key: 'preview', label: '纯预览模式' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setMdEditorMode(m.key)}
                        className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                          mdEditorMode === m.key
                            ? 'bg-white text-[#0284C7] shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Markdown 快捷语法工具栏 */}
                <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => insertMarkdownSnippet('# 一级标题')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Heading1 className="w-3.5 h-3.5" />
                    <span>H1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdownSnippet('## 二级章节标题')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Heading2 className="w-3.5 h-3.5" />
                    <span>H2</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdownSnippet('**加粗重点文本**')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bold className="w-3.5 h-3.5" />
                    <span>加粗</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdownSnippet('- 列表条目一\n- 列表条目二')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>无序列表</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdownSnippet('> 重要赛事纪律或合规提示引用块')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Quote className="w-3.5 h-3.5" />
                    <span>引用</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertMarkdownSnippet('```bash\n# 终端命令或代码示例\ndocker pull xxcup/arena:latest\n```')
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Code className="w-3.5 h-3.5" />
                    <span>代码块</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertMarkdownSnippet('---')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>分割线</span>
                  </button>

                  {/* 上传附件按钮 */}
                  <label className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-xs font-bold text-[#0284C7] inline-flex items-center gap-1.5 cursor-pointer ml-auto">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>上传附件</span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.7z,.txt,.md,.png,.jpg,.jpeg"
                      onChange={handleMarkdownAttachmentUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* 编辑区与实时预览区 */}
                <div
                  className={`grid gap-4 ${
                    mdEditorMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {(mdEditorMode === 'split' || mdEditorMode === 'edit') && (
                    <div className="flex flex-col">
                      <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                        Markdown 源码编辑区：
                      </div>
                      <textarea
                        rows={16}
                        value={formMarkdown}
                        onChange={(e) => setFormMarkdown(e.target.value)}
                        placeholder="请输入 Markdown 格式的赛事介绍..."
                        className="w-full p-4 font-mono-num text-xs leading-relaxed bg-slate-50 text-slate-900 rounded-xl border border-slate-200 focus:bg-white focus:border-[#0284C7] focus:outline-none"
                      />
                    </div>
                  )}

                  {(mdEditorMode === 'split' || mdEditorMode === 'preview') && (
                    <div className="flex flex-col">
                      <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                        前台详情页实时渲染预览：
                      </div>
                      <div className="flex-1 p-5 rounded-xl border border-slate-200 bg-slate-50/50 max-h-[420px] overflow-y-auto">
                        <MarkdownDocumentRenderer content={formMarkdown} />
                      </div>
                    </div>
                  )}
                </div>

                {/* 已上传附件列表管理区 */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>已上传赛事附件（{formAttachments.length} 个）</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      支持上传 PDF、Word、Excel、PPT、压缩包等附件（单个不超过 20MB），上传后自动在 Markdown 中插入下载链接
                    </span>
                  </div>
                  {formAttachments.length === 0 ? (
                    <div className="text-xs text-slate-400 py-2">
                      暂未上传附件，点击上方工具栏右侧【上传附件】即可添加赛事章程、靶场手册或报名模板文件。
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {formAttachments.map((att) => (
                        <div
                          key={att.id}
                          className="p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-[#0284C7] shrink-0" />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 truncate">{att.name}</div>
                              <div className="text-[11px] text-slate-400 font-mono-num">
                                {att.size}
                                {att.uploadedAt ? ` · ${att.uploadedAt}` : ''}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setFormAttachments((prev) => prev.filter((item) => item.id !== att.id))
                              }
                              className="text-red-500 hover:text-red-700 cursor-pointer p-1"
                              title="移除该附件"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 底部提交保存按钮栏 */}
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSubView('list')}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  取消返回
                </button>
                <button
                  type="submit"
                  className="px-7 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  {editingId ? '保存修改并同步前台' : '确认创建赛事'}
                </button>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* 后台【赛事详情】全字段只读弹窗（涵盖封面、状态、起止时间精确到秒、主办单位、标签、简介、赛道、赛程、完整Markdown赛事介绍与附件） */}
      {viewingCompetitionDetail && (() => {
        const detailStatus = computeCompetitionStatus(
          viewingCompetitionDetail.startDate,
          viewingCompetitionDetail.endDate
        );
        const detailStatusLabel = getCompetitionStatusLabel(detailStatus);
        const linkedRegConfig = registrationConfigs.find(
          (rc) => rc.eventId === viewingCompetitionDetail.id && !rc.isDisabled
        );
        const linkedRegStatus = linkedRegConfig
          ? computeRegistrationConfigStatus(linkedRegConfig)
          : null;
        const linkedRegMeta =
          linkedRegConfig && linkedRegStatus
            ? getRegistrationStatusMeta(linkedRegStatus, linkedRegConfig.earlyClosed)
            : null;

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full overflow-hidden shadow-2xl my-6 flex flex-col max-h-[90vh]">
              {/* 顶部固定标题栏 */}
              <div className="px-6 py-4 bg-gradient-to-r from-sky-50/80 via-white to-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0284C7]">
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>赛事管理 · 赛事全字段详情视图</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5 truncate">
                    {viewingCompetitionDetail.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewingCompetitionDetail(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* 主体滚动内容区 */}
              <div className="p-6 sm:p-8 space-y-6 overflow-y-auto text-xs flex-1">
                {/* 区块 1：赛事封面预览 + 核心属性看板 */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-slate-50/80 p-4 sm:p-5 rounded-2xl border border-slate-200/90">
                  {/* 左侧封面图 */}
                  <div className="lg:col-span-5 h-48 sm:h-52 rounded-xl overflow-hidden border border-slate-200 relative shadow-2xs">
                    <CompetitionCoverRender
                      coverTheme={viewingCompetitionDetail.coverTheme}
                      customCoverUrl={viewingCompetitionDetail.customCoverUrl}
                      status={detailStatus}
                      className="w-full h-full"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-900/75 backdrop-blur-xs text-white text-[11px] font-semibold">
                      {viewingCompetitionDetail.customCoverUrl ? '自定义上传封面' : '官方默认封面'}
                    </span>
                  </div>

                  {/* 右侧结构化字段网格 */}
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-between">
                    <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                      <div className="text-[11px] text-slate-400">赛事类型</div>
                      <div className="mt-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${
                            (viewingCompetitionDetail.competitionType || '防护赛') === '防护赛'
                              ? 'bg-sky-50 text-[#0284C7] border-sky-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          {viewingCompetitionDetail.competitionType || '防护赛'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                      <div className="text-[11px] text-slate-400">赛事计算状态</div>
                      <div className="mt-1 inline-flex items-center gap-1.5 text-xs">
                        <span className={`w-2 h-2 rounded-full ${getStatusDotClass(detailStatus)}`} />
                        <span className={getStatusTextClass(detailStatus)}>{detailStatusLabel}</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                      <div className="text-[11px] text-slate-400">前台展示状态</div>
                      <div className="mt-1 font-bold text-slate-800 inline-flex items-center gap-1.5">
                        {viewingCompetitionDetail.isPublic ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">公开（前台可见）</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-slate-500">隐藏（前台不可见）</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                      <div className="text-[11px] text-slate-400">创建时间</div>
                      <div className="font-mono-num font-semibold text-slate-700 mt-1">
                        {viewingCompetitionDetail.createdAt}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                      <div className="text-[11px] text-slate-400">开始时间（精确到时分秒）</div>
                      <div className="font-mono-num font-bold text-slate-900 mt-1">
                        {fromDatetimeLocalValue(viewingCompetitionDetail.startDate, '09:00:00')}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                      <div className="text-[11px] text-slate-400">结束时间（精确到时分秒）</div>
                      <div className="font-mono-num font-bold text-slate-900 mt-1">
                        {fromDatetimeLocalValue(viewingCompetitionDetail.endDate, '18:00:00')}
                      </div>
                    </div>

                    <div className="sm:col-span-2 p-3 rounded-xl bg-white border border-slate-200/80">
                      <div className="text-[11px] text-slate-400">主办 / 承办单位</div>
                      <div className="font-bold text-slate-800 mt-1 line-clamp-1" title={viewingCompetitionDetail.organizer}>
                        {viewingCompetitionDetail.organizer || '“XX杯”全国网数智安全大赛组委会'}
                      </div>
                    </div>

                    <div className="sm:col-span-2 p-3 rounded-xl bg-white border border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-slate-400 mr-2">关联报名状态：</span>
                        {linkedRegConfig && linkedRegMeta ? (
                          <span className="font-bold text-[#0284C7]">
                            已关联报名（{linkedRegMeta.label} · {linkedRegConfig.regStartTime} 至 {linkedRegConfig.regEndTime}）
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-500">暂未在【报名管理】关联报名配置</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 区块 2：自定义标签 & 赛事简介 */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-4 p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>自定义标签（{viewingCompetitionDetail.customTags.length} 个）</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {viewingCompetitionDetail.customTags.length > 0 ? (
                        viewingCompetitionDetail.customTags.map((tag, idx) => (
                          <span
                            key={`${tag}-${idx}`}
                            className="px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-[#0369A1] font-semibold"
                          >
                            {tag}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400">未设置自定义标签</span>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-8 p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>赛事简介</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      {viewingCompetitionDetail.summary}
                    </p>
                  </div>
                </div>

                {/* 区块 3：比赛赛程 */}
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-800 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>比赛赛程时间轴</span>
                    </span>
                    <span className="text-[11px] font-mono-num text-slate-400">
                      共 {viewingCompetitionDetail.schedule.length} 个阶段
                    </span>
                  </div>
                  {viewingCompetitionDetail.schedule.length === 0 ? (
                    <div className="text-slate-400 py-4 text-center">暂未配置比赛赛程</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {viewingCompetitionDetail.schedule.map((st, i) => (
                        <div
                          key={st.id || i}
                          className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 flex flex-col justify-between gap-1"
                        >
                          <div className="font-bold text-slate-900">
                            <span className="font-mono-num text-[#0284C7] mr-1.5">0{i + 1}.</span>
                            {st.stage}
                          </div>
                          <div className="font-mono-num text-[#0284C7] font-semibold">
                            起止时间：{st.dateRange}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 区块 4：赛事介绍（Markdown 完整正文渲染） */}
                <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-800 flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>赛事介绍（Markdown 正文内容）</span>
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50/60 border border-slate-200/70">
                    <MarkdownDocumentRenderer content={viewingCompetitionDetail.markdownContent} />
                  </div>
                </div>

                {/* 区块 5：赛事附件列表 */}
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-800 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>赛事附件列表</span>
                    </span>
                    <span className="text-[11px] font-mono-num text-slate-400">
                      共 {viewingCompetitionDetail.attachments?.length || 0} 个附件
                    </span>
                  </div>
                  {!viewingCompetitionDetail.attachments ||
                  viewingCompetitionDetail.attachments.length === 0 ? (
                    <div className="text-slate-400 py-2">未上传赛事附件</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {viewingCompetitionDetail.attachments.map((att) => (
                        <a
                          key={att.id}
                          href={att.url || `#att-${att.id}`}
                          download={att.name}
                          onClick={(e) => {
                            if (!att.url) {
                              e.preventDefault();
                              const blob = new Blob(
                                [`赛事附件：${att.name}\n所属赛事：${viewingCompetitionDetail.title}`],
                                { type: 'text/plain;charset=utf-8' }
                              );
                              const tempUrl = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = tempUrl;
                              a.download = att.name;
                              a.click();
                              URL.revokeObjectURL(tempUrl);
                            }
                          }}
                          className="p-3 rounded-lg bg-slate-50 hover:bg-sky-50/70 border border-slate-200 flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-[#0284C7] shrink-0" />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 truncate">{att.name}</div>
                              <div className="text-[11px] text-slate-400 font-mono-num">
                                {att.size}
                                {att.uploadedAt ? ` · ${att.uploadedAt}` : ''}
                              </div>
                            </div>
                          </div>
                          <span className="text-[#0284C7] font-bold inline-flex items-center gap-1 shrink-0">
                            <Download className="w-3.5 h-3.5" />
                            <span>下载</span>
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 底部固定操作栏 */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0 text-xs">
                <button
                  type="button"
                  onClick={() => setViewingCompetitionDetail(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-bold cursor-pointer"
                >
                  关闭
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingCompetitionDetail;
                    setViewingCompetitionDetail(null);
                    handleOpenEditForm(target);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold cursor-pointer"
                >
                  编辑该赛事
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
