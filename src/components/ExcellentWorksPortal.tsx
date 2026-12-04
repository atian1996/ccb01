import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  Edit3,
  Eye,
  FileCode2,
  FileText,
  Filter,
  GraduationCap,
  KeyRound,
  Layers,
  Lock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
  Search,
} from 'lucide-react';
import {
  AWARD_SORT_WEIGHT,
  DEFENSE_TRACK_DIRECTIONS,
  DOWNLOAD_POLICY_LABELS,
  DownloadAccessPolicy,
  ExcellentWorkAttachment,
  ExcellentWorkAward,
  ExcellentWorkCompetitionType,
  ExcellentWorkItem,
} from '../data/excellentWorksData';
import { WORKS_PROPOSITION_DIRECTIONS } from '../data/worksCompetitionData';

// ============================================================================
// 通用辅助：奖项样式、Markdown 简易渲染、模拟安全下载
// ============================================================================

const getAwardBadgeStyle = (award: ExcellentWorkAward) => {
  switch (award) {
    case '特等奖':
      return {
        corner:
          'bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#F59E0B] text-white border border-amber-200/80 shadow-[0_4px_14px_rgba(217,119,6,0.38)]',
        inline: 'bg-amber-50 text-amber-800 border-amber-300',
      };
    case '一等奖':
      return {
        corner:
          'bg-[#165CCC] text-white border border-sky-200/70 shadow-[0_4px_12px_rgba(22,92,204,0.3)]',
        inline: 'bg-sky-50 text-[#134B91] border-sky-200',
      };
    case '二等奖':
      return {
        corner:
          'bg-slate-800/90 text-slate-100 border border-slate-500/60 shadow-sm',
        inline: 'bg-slate-100 text-slate-700 border-slate-300',
      };
    default:
      return {
        corner: 'bg-stone-700/90 text-stone-100 border border-stone-400/50',
        inline: 'bg-stone-100 text-stone-700 border-stone-300',
      };
  }
};

const renderInlineMd = (text: string): React.ReactNode[] => {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[12px] text-[#134B91]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
};

const WriteupMarkdownView: React.FC<{ markdown: string }> = ({ markdown }) => {
  const blocks = useMemo(() => {
    const result: Array<
      | { type: 'code'; lang: string; content: string }
      | { type: 'text'; lines: string[] }
    > = [];
    const lines = markdown.split('\n');
    let inCode = false;
    let codeLang = '';
    let codeBuf: string[] = [];
    let textBuf: string[] = [];

    const flushText = () => {
      if (textBuf.length > 0) {
        result.push({ type: 'text', lines: textBuf });
        textBuf = [];
      }
    };

    for (const line of lines) {
      if (line.trim().startsWith('```')) {
        if (!inCode) {
          flushText();
          inCode = true;
          codeLang = line.trim().slice(3).trim() || 'text';
          codeBuf = [];
        } else {
          result.push({ type: 'code', lang: codeLang, content: codeBuf.join('\n') });
          inCode = false;
          codeLang = '';
          codeBuf = [];
        }
      } else if (inCode) {
        codeBuf.push(line);
      } else {
        textBuf.push(line);
      }
    }
    if (inCode && codeBuf.length > 0) {
      result.push({ type: 'code', lang: codeLang, content: codeBuf.join('\n') });
    }
    flushText();
    return result;
  }, [markdown]);

  return (
    <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
      {blocks.map((block, bIdx) => {
        if (block.type === 'code') {
          return (
            <div
              key={bIdx}
              className="rounded-xl overflow-hidden border border-slate-800 bg-[#0D1526] text-slate-100 shadow-sm"
            >
              <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-sky-400" />
                  <span>{block.lang.toUpperCase()}</span>
                </span>
                <span>只读参考代码</span>
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono leading-6 text-sky-100">
                <code>{block.content}</code>
              </pre>
            </div>
          );
        }

        return (
          <div key={bIdx} className="space-y-2.5">
            {block.lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;
              if (trimmed.startsWith('# ')) {
                return (
                  <h2
                    key={lIdx}
                    className="text-lg font-extrabold text-slate-900 pt-2 pb-1.5 border-b border-slate-200"
                  >
                    {trimmed.slice(2)}
                  </h2>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lIdx} className="text-base font-extrabold text-[#134B91] pt-3">
                    {trimmed.slice(3)}
                  </h3>
                );
              }
              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lIdx} className="text-sm font-bold text-slate-900 pt-2">
                    {trimmed.slice(4)}
                  </h4>
                );
              }
              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return (
                  <div key={lIdx} className="flex items-start gap-2.5 pl-1">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#165CCC] shrink-0" />
                    <p className="flex-1">{renderInlineMd(trimmed.slice(2))}</p>
                  </div>
                );
              }
              const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
              if (numMatch) {
                return (
                  <div key={lIdx} className="flex items-start gap-2.5 pl-1">
                    <span className="font-mono font-bold text-[#165CCC] shrink-0">
                      {numMatch[1]}.
                    </span>
                    <p className="flex-1">{renderInlineMd(numMatch[2])}</p>
                  </div>
                );
              }
              return (
                <p key={lIdx} className="text-slate-700 leading-7">
                  {renderInlineMd(trimmed)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

const parseDurationToSeconds = (durationStr: string): number => {
  const parts = durationStr.split(':').map((n) => Number(n));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 240;
};

const formatSeconds = (sec: number): string => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
};

const triggerSafeArtifactDownload = (work: ExcellentWorkItem, att: ExcellentWorkAttachment) => {
  const content = [
    `“XX杯”全国网数智安全大赛 · 历届优秀作品典藏展附件交付包`,
    `==========================================================`,
    `作品名称：${work.title}`,
    `所属届次：${work.year}届（${work.competitionType} · ${work.trackDirection}）`,
    `获奖级别：${work.award}`,
    `参赛高校：${work.university}`,
    `参赛团队：${work.teamName}（负责人：${work.leaderName}）`,
    `附件名称：${att.name}`,
    `文件格式：${att.format} / 大小：${att.size}`,
    `说明摘要：${att.description}`,
    `----------------------------------------------------------`,
    `版权声明：本资源仅供高校科研教学与赛事交流参考，未经著作权人书面许可禁止用于商业用途。`,
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${att.name.replace(/\.[^.]+$/, '')}_交付说明.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// ============================================================================
// 一、前台独立页面：【优秀作品】历届优秀作品典藏展览（列表页 + 5-Tab 详情页）
// ============================================================================

export interface ExcellentWorksShowcasePageProps {
  works: ExcellentWorkItem[];
  initialYearFilter?: string;
  selectedWorkId: string | null;
  onSelectWorkId: (id: string | null) => void;
  isLoggedIn: boolean;
  isUserVerified: boolean;
  currentUserName?: string;
  currentUserUniversity?: string;
  onGoLogin: () => void;
  onGoVerify: () => void;
}

const EXCELLENT_WORKS_PAGE_SIZE = 15;

export const ExcellentWorksShowcasePage: React.FC<ExcellentWorksShowcasePageProps> = ({
  works,
  initialYearFilter = 'all',
  selectedWorkId,
  onSelectWorkId,
  isLoggedIn,
  isUserVerified,
  currentUserName = '',
  currentUserUniversity = '',
  onGoLogin,
  onGoVerify,
}) => {
  // 筛选条件状态（已移除模糊检索，保留赛事类别、所属届次、联动方向/赛道）
  const [competitionTypeFilter, setCompetitionTypeFilter] = useState<'all' | ExcellentWorkCompetitionType>('all');
  const [yearFilter, setYearFilter] = useState<string>(initialYearFilter || 'all');
  const [directionFilter, setDirectionFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // 当首页【往届回顾】带年份跳转过来时同步更新年份筛选
  useEffect(() => {
    setYearFilter(initialYearFilter || 'all');
    setCurrentPage(1);
  }, [initialYearFilter]);

  // 切换赛事类别时，若当前方向不在联动选项内则重置方向筛选
  const availableDirections = useMemo(() => {
    if (competitionTypeFilter === '防护赛') {
      return DEFENSE_TRACK_DIRECTIONS;
    }
    if (competitionTypeFilter === '作品赛') {
      return [...WORKS_PROPOSITION_DIRECTIONS, '自由作品赛'];
    }
    return [...DEFENSE_TRACK_DIRECTIONS, ...WORKS_PROPOSITION_DIRECTIONS, '自由作品赛'];
  }, [competitionTypeFilter]);

  useEffect(() => {
    if (directionFilter !== 'all' && !availableDirections.includes(directionFilter)) {
      setDirectionFilter('all');
    }
  }, [availableDirections, directionFilter]);

  // 任一筛选条件变更时自动回到第 1 页
  useEffect(() => {
    setCurrentPage(1);
  }, [competitionTypeFilter, yearFilter, directionFilter]);

  const publishedWorks = useMemo(
    () => works.filter((w) => w.publishStatus === 'published'),
    [works]
  );

  const availableYears = useMemo(() => {
    const yearSet = new Set<string>(['2026', '2025', '2024', '2023', '2022', '2021']);
    publishedWorks.forEach((w) => {
      if (w.year) yearSet.add(w.year);
    });
    return Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  }, [publishedWorks]);

  const filteredAndSortedWorks = useMemo(() => {
    return [...publishedWorks]
      .filter((w) => {
        if (competitionTypeFilter !== 'all' && w.competitionType !== competitionTypeFilter) {
          return false;
        }
        if (yearFilter !== 'all' && w.year !== yearFilter) {
          return false;
        }
        if (directionFilter !== 'all' && w.trackDirection !== directionFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const yearDiff = Number(b.year) - Number(a.year);
        if (yearDiff !== 0) return yearDiff;
        const awardDiff = AWARD_SORT_WEIGHT[a.award] - AWARD_SORT_WEIGHT[b.award];
        if (awardDiff !== 0) return awardDiff;
        return b.viewsCount - a.viewsCount;
      });
  }, [publishedWorks, competitionTypeFilter, yearFilter, directionFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedWorks.length / EXCELLENT_WORKS_PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedWorks = useMemo(() => {
    const start = (safeCurrentPage - 1) * EXCELLENT_WORKS_PAGE_SIZE;
    return filteredAndSortedWorks.slice(start, start + EXCELLENT_WORKS_PAGE_SIZE);
  }, [filteredAndSortedWorks, safeCurrentPage]);

  const selectedWork = useMemo(
    () => publishedWorks.find((w) => w.id === selectedWorkId) || null,
    [publishedWorks, selectedWorkId]
  );

  // 详情页状态
  const [activeTab, setActiveTab] = useState<'intro' | 'report' | 'video' | 'code' | 'writeup'>('intro');
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [pdfZoom, setPdfZoom] = useState<number>(100);
  const [videoPlaying, setVideoPlaying] = useState<boolean>(false);
  const [videoCurrentSec, setVideoCurrentSec] = useState<number>(0);
  const [videoMuted, setVideoMuted] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [gateModal, setGateModal] = useState<{
    type: 'login' | 'verify' | 'auth';
    attachment: ExcellentWorkAttachment;
  } | null>(null);
  const [authPurpose, setAuthPurpose] = useState<string>('高校网络安全课程教学与学术算法对比研究');
  const [authAgreed, setAuthAgreed] = useState<boolean>(true);
  const [authorizedAttIds, setAuthorizedAttIds] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  // 切换作品时重置详情状态
  useEffect(() => {
    setActiveTab('intro');
    setPdfPage(1);
    setPdfZoom(100);
    setVideoPlaying(false);
    setVideoCurrentSec(0);
  }, [selectedWorkId]);

  // 无外部MP4时驱动内置防下载交互演示播放器计时
  useEffect(() => {
    if (!selectedWork || selectedWork.videoUrl || !videoPlaying) return;
    const total = parseDurationToSeconds(selectedWork.videoDuration);
    const timer = window.setInterval(() => {
      setVideoCurrentSec((prev) => {
        if (prev + 1 >= total) {
          setVideoPlaying(false);
          return total;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [selectedWork, videoPlaying]);

  const handleResetFilters = () => {
    setCompetitionTypeFilter('all');
    setYearFilter('all');
    setDirectionFilter('all');
    setCurrentPage(1);
  };

  const handleAttachmentDownload = (work: ExcellentWorkItem, att: ExcellentWorkAttachment) => {
    if (att.downloadPolicy === 'public' || authorizedAttIds.includes(att.id)) {
      triggerSafeArtifactDownload(work, att);
      showToast(`已开始下载：${att.name}`);
      return;
    }
    if (att.downloadPolicy === 'login_required') {
      if (!isLoggedIn) {
        setGateModal({ type: 'login', attachment: att });
        return;
      }
      triggerSafeArtifactDownload(work, att);
      showToast(`已验证登录身份，开始下载：${att.name}`);
      return;
    }
    if (att.downloadPolicy === 'verified_required') {
      if (!isLoggedIn) {
        setGateModal({ type: 'login', attachment: att });
        return;
      }
      if (!isUserVerified) {
        setGateModal({ type: 'verify', attachment: att });
        return;
      }
      triggerSafeArtifactDownload(work, att);
      showToast(`已通过实名与高校认证校验，开始下载：${att.name}`);
      return;
    }
    if (att.downloadPolicy === 'auth_required') {
      if (!isLoggedIn) {
        setGateModal({ type: 'login', attachment: att });
        return;
      }
      setGateModal({ type: 'auth', attachment: att });
    }
  };

  // ============================================================================
  // 视图 B：优秀作品详情页（头部权威档案 + 5大内容 Tab）
  // ============================================================================
  if (selectedWork) {
    const awardStyle = getAwardBadgeStyle(selectedWork.award);
    const totalReportPages = Math.max(selectedWork.reportPages.length, 1);
    const currentReportPage =
      selectedWork.reportPages[Math.min(pdfPage - 1, totalReportPages - 1)] ||
      selectedWork.reportPages[0];
    const totalVideoSec = parseDurationToSeconds(selectedWork.videoDuration);
    const activeChapter =
      [...selectedWork.videoChapters]
        .reverse()
        .find((ch) => parseDurationToSeconds(ch.time) <= videoCurrentSec) ||
      selectedWork.videoChapters[0];

    const detailTabs: Array<{
      key: 'intro' | 'report' | 'video' | 'code' | 'writeup';
      label: string;
      icon: React.ReactNode;
      subHint?: string;
    }> = [
      { key: 'intro', label: '作品简介', icon: <BookOpen className="w-4 h-4" /> },
      {
        key: 'report',
        label: '技术报告',
        icon: <FileText className="w-4 h-4" />,
        subHint: '在线阅览',
      },
      {
        key: 'video',
        label: '演示视频',
        icon: <Video className="w-4 h-4" />,
        subHint: selectedWork.videoDuration,
      },
      {
        key: 'code',
        label: '代码与附件',
        icon: <Code2 className="w-4 h-4" />,
        subHint: `${selectedWork.attachments.length}项`,
      },
    ];

    if (selectedWork.competitionType === '防护赛') {
      detailTabs.push({
        key: 'writeup',
        label: 'WriteUp / 解题思路',
        icon: <Terminal className="w-4 h-4" />,
      });
    }

    return (
      <div className="max-w-[1440px] 2xl:max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {toastMsg && (
          <div className="fixed top-20 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl flex items-center gap-2 border border-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* 面包屑与返回 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onSelectWorkId(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-sm font-bold text-slate-700 hover:text-[#165CCC] transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回历届优秀作品典藏展</span>
          </button>
          <div className="text-xs text-slate-500 flex items-center gap-2 font-mono">
            <span>典藏编号：{selectedWork.id.toUpperCase()}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {selectedWork.viewsCount.toLocaleString()} 次观展
            </span>
          </div>
        </div>

        {/* 头部权威信息卡片（展陈档案风） */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-slate-200/80 bg-gradient-to-b from-slate-50/70 to-white">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs font-bold font-mono tracking-wide">
                {selectedWork.year}届
              </span>
              <span
                className={`px-3 py-1 rounded-md border text-xs font-extrabold inline-flex items-center gap-1.5 ${awardStyle.inline}`}
              >
                <Award className="w-3.5 h-3.5" />
                {selectedWork.award}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold">
                {selectedWork.competitionType}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white text-slate-600 border border-slate-200 text-xs font-semibold">
                {selectedWork.trackDirection}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug mb-6">
              {selectedWork.title}
            </h1>

            {/* 参赛高校、团队成员、指导教师结构化档案栏 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5 border-t border-slate-200/80 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-400">参赛高校与战队</div>
                  <div className="font-bold text-slate-900 mt-0.5">{selectedWork.university}</div>
                  <div className="text-xs text-slate-500 mt-0.5">团队：{selectedWork.teamName}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-400">
                    团队成员（负责人：{selectedWork.leaderName}）
                  </div>
                  <div className="font-semibold text-slate-800 mt-0.5 leading-relaxed">
                    {selectedWork.members.join('、')}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-400">指导教师</div>
                  <div className="font-semibold text-slate-800 mt-0.5 leading-relaxed">
                    {selectedWork.advisors.length > 0 ? selectedWork.advisors.join('、') : '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 5 大内容分类 Tabs */}
          <div className="px-6 sm:px-8 border-b border-slate-200 bg-white overflow-x-auto">
            <div className="flex items-center gap-1 sm:gap-2 min-w-max">
              {detailTabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative px-4 py-4 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'text-[#165CCC] after:content-[""] after:absolute after:bottom-0 after:left-2 after:right-2 after:h-[2.5px] after:bg-[#165CCC]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.subHint && (
                      <span
                        className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                          isActive
                            ? 'bg-sky-50 text-[#165CCC]'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {tab.subHint}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab 内容展区 */}
          <div className="p-6 sm:p-8">
            {/* TAB 1：作品简介 */}
            {activeTab === 'intro' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 space-y-8">
                  {/* 作品背景 */}
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                      <span className="w-1 h-4 rounded-full bg-[#165CCC]" />
                      作品背景与问题定义
                    </h2>
                    <p className="text-sm text-slate-700 leading-8 whitespace-pre-line">
                      {selectedWork.background}
                    </p>
                  </div>

                  {/* 核心创新点 */}
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                      <span className="w-1 h-4 rounded-full bg-[#165CCC]" />
                      核心技术与创新点
                    </h2>
                    <div className="space-y-3">
                      {selectedWork.innovations.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-3.5"
                        >
                          <span className="w-6 h-6 rounded-md bg-[#165CCC] text-white text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                            0{idx + 1}
                          </span>
                          <p className="text-sm text-slate-700 leading-7">{item}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 成员分工 */}
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                      <span className="w-1 h-4 rounded-full bg-[#165CCC]" />
                      团队成员职责分工
                    </h2>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                          <tr>
                            <th className="px-4 py-3 whitespace-nowrap">成员姓名</th>
                            <th className="px-4 py-3 whitespace-nowrap">队内角色</th>
                            <th className="px-4 py-3">具体负责内容</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedWork.memberDivision.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                                {row.name}
                              </td>
                              <td className="px-4 py-3 text-xs font-semibold text-[#134B91] whitespace-nowrap">
                                {row.role}
                              </td>
                              <td className="px-4 py-3 text-slate-600 leading-6">
                                {row.responsibility}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* 右侧视觉封面与快捷入口 */}
                <div className="lg:col-span-4 space-y-5">
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                    <img
                      src={selectedWork.coverImage}
                      alt={selectedWork.title}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[16/9] object-cover"
                    />
                    <div className="p-4 bg-white border-t border-slate-200 space-y-2.5 text-xs">
                      <div className="font-bold text-slate-900">作品归档提交物清单</div>
                      <div className="flex items-center justify-between text-slate-600">
                        <span>技术方案报告（在线PDF）</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('report')}
                          className="text-[#165CCC] font-bold hover:underline cursor-pointer"
                        >
                          在线阅览 &rarr;
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-slate-600">
                        <span>作品演示视频（{selectedWork.videoDuration}）</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('video')}
                          className="text-[#165CCC] font-bold hover:underline cursor-pointer"
                        >
                          在线播放 &rarr;
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-slate-600">
                        <span>代码包与说明附件（{selectedWork.attachments.length}份）</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('code')}
                          className="text-[#165CCC] font-bold hover:underline cursor-pointer"
                        >
                          查看附件 &rarr;
                        </button>
                      </div>
                      {selectedWork.competitionType === '防护赛' && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span>WriteUp / 解题思路</span>
                          <button
                            type="button"
                            onClick={() => setActiveTab('writeup')}
                            className="text-[#165CCC] font-bold hover:underline cursor-pointer"
                          >
                            阅读复盘 &rarr;
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2：技术报告（内嵌防外传 PDF 在线阅读器） */}
            {activeTab === 'report' && (
              <div
                className="space-y-4 select-none"
                onContextMenu={(e) => {
                  e.preventDefault();
                  showToast('为保护参赛团队知识产权，技术报告仅限在线阅览，已禁用右键与下载。');
                }}
              >
                {/* 阅读器顶部安全控制栏 */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900 text-white">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                    <span className="text-xs sm:text-sm font-bold truncate">
                      {selectedWork.reportFileName}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!selectedWork.reportPdfDataUrl && (
                      <>
                        <div className="flex items-center gap-1 bg-slate-800 rounded-lg px-2 py-1 text-xs font-mono">
                          <button
                            type="button"
                            disabled={pdfPage <= 1}
                            onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                            className="p-1 hover:text-sky-400 disabled:opacity-40 cursor-pointer"
                            title="上一页"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <span className="px-2">
                            第 {pdfPage} / {totalReportPages} 页
                          </span>
                          <button
                            type="button"
                            disabled={pdfPage >= totalReportPages}
                            onClick={() => setPdfPage((p) => Math.min(totalReportPages, p + 1))}
                            className="p-1 hover:text-sky-400 disabled:opacity-40 cursor-pointer"
                            title="下一页"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1 bg-slate-800 rounded-lg px-2 py-1 text-xs font-mono">
                          <button
                            type="button"
                            onClick={() => setPdfZoom((z) => Math.max(80, z - 10))}
                            className="p-1 hover:text-sky-400 cursor-pointer"
                            title="缩小"
                          >
                            <ZoomOut className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-1.5">{pdfZoom}%</span>
                          <button
                            type="button"
                            onClick={() => setPdfZoom((z) => Math.min(130, z + 10))}
                            className="p-1 hover:text-sky-400 cursor-pointer"
                            title="放大"
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                      <Lock className="w-3.5 h-3.5" />
                      仅限在线阅览 · 禁止下载外传
                    </span>
                  </div>
                </div>

                {/* PDF 预览画布（支持真实上传的 PDF DataURL 或高保真在线文档画布） */}
                {selectedWork.reportPdfDataUrl ? (
                  <div className="relative rounded-xl border border-slate-300 overflow-hidden bg-slate-100 h-[680px]">
                    <iframe
                      title={selectedWork.reportFileName}
                      src={`${selectedWork.reportPdfDataUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                      className="w-full h-full border-0"
                    />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-15">
                      <div className="-rotate-24 text-2xl sm:text-4xl font-extrabold tracking-widest text-slate-900 whitespace-nowrap">
                        “XX杯”优秀作品典藏展 · 仅限在线阅览
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-200/80 border border-slate-300 p-4 sm:p-8 overflow-x-auto">
                    <div
                      style={{
                        transform: `scale(${pdfZoom / 100})`,
                        transformOrigin: 'top center',
                      }}
                      className="relative mx-auto max-w-3xl bg-white shadow-[0_12px_36px_rgba(15,23,42,0.14)] border border-slate-200 p-8 sm:p-12 min-h-[620px] flex flex-col justify-between transition-transform duration-200 overflow-hidden"
                    >
                      {/* 防外传平铺水印 */}
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-around opacity-[0.06] select-none overflow-hidden">
                        {[0, 1, 2].map((row) => (
                          <div
                            key={row}
                            className="-rotate-20 text-xl sm:text-2xl font-black tracking-[0.25em] text-slate-900 whitespace-nowrap"
                          >
                            “XX杯”网数智安全大赛典藏展 · 仅限在线阅览严禁外传
                          </div>
                        ))}
                      </div>

                      <div className="relative z-10 space-y-6">
                        {/* 页眉 */}
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-[11px] text-slate-400 font-mono">
                          <span>{selectedWork.year}届 · {selectedWork.competitionType}技术方案报告</span>
                          <span>{selectedWork.university} · {selectedWork.teamName}</span>
                        </div>

                        {pdfPage === 1 && (
                          <div className="pb-4 border-b border-slate-100">
                            <div className="text-xs font-bold text-[#165CCC] tracking-wider uppercase mb-1">
                              TECHNICAL REPORT ARCHIVE
                            </div>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                              {selectedWork.title}
                            </h3>
                          </div>
                        )}

                        {currentReportPage && (
                          <div className="space-y-5">
                            <h4 className="text-lg font-extrabold text-slate-900">
                              {currentReportPage.chapterTitle}
                            </h4>

                            {currentReportPage.keyMetrics &&
                              currentReportPage.keyMetrics.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  {currentReportPage.keyMetrics.map((m, idx) => (
                                    <div
                                      key={idx}
                                      className="p-3.5 rounded-lg bg-slate-50 border border-slate-200"
                                    >
                                      <div className="text-[11px] text-slate-500 font-medium">
                                        {m.label}
                                      </div>
                                      <div className="text-lg font-extrabold text-[#134B91] font-mono mt-0.5">
                                        {m.value}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                            <div className="p-4 rounded-lg bg-sky-50/60 border border-sky-100 space-y-2">
                              <div className="text-xs font-extrabold text-[#134B91]">
                                本章核心要点
                              </div>
                              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                                {currentReportPage.summaryPoints.map((pt, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <span className="text-[#165CCC] font-bold">▪</span>
                                    <span>{pt}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="space-y-4">
                              {currentReportPage.bodyParagraphs.map((para, idx) => (
                                <p
                                  key={idx}
                                  className="text-sm text-slate-700 leading-8 indent-7 text-justify"
                                >
                                  {para}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 页脚 */}
                      <div className="relative z-10 pt-8 mt-8 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                        <span>版权归属参赛团队及大赛组委会所有</span>
                        <span>
                          — {pdfPage} / {totalReportPages} —
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3：演示视频（H5 播放器在线播放，屏蔽右键与下载按钮） */}
            {activeTab === 'video' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      {selectedWork.videoTitle}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      视频采用防下载流媒体播放保护机制，已屏蔽右键菜单、画中画及本地缓存下载按钮。
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#165CCC]" />
                    右键与下载已禁控
                  </span>
                </div>

                <div
                  className="rounded-2xl overflow-hidden bg-[#060C18] border border-slate-800 shadow-lg select-none"
                  onContextMenu={(e) => {
                    e.preventDefault();
                    showToast('演示视频已开启版权保护，禁止右键保存或下载。');
                  }}
                >
                  {selectedWork.videoUrl ? (
                    <video
                      ref={videoRef}
                      src={selectedWork.videoUrl}
                      poster={selectedWork.videoPoster || selectedWork.coverImage}
                      controls
                      controlsList="nodownload noremoteplayback"
                      disablePictureInPicture
                      playsInline
                      onContextMenu={(e) => e.preventDefault()}
                      className="w-full aspect-video bg-black"
                    />
                  ) : (
                    /* 内置高保真防下载 H5 演示视频舞台播放器（零黑屏、可播放/拖动/章节跳转） */
                    <div>
                      <div className="relative aspect-video overflow-hidden bg-slate-950 flex items-center justify-center">
                        <img
                          src={selectedWork.videoPoster || selectedWork.coverImage}
                          alt={selectedWork.videoTitle}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover transition-all duration-700 ${
                            videoPlaying ? 'scale-105 opacity-55' : 'opacity-45'
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-slate-950/20" />

                        {/* 顶部防录屏/防下载角标 */}
                        <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200/90">
                          <span className="px-2.5 py-1 rounded bg-black/55 backdrop-blur-xs border border-white/15 font-mono">
                            {selectedWork.year}届 · {selectedWork.teamName}
                          </span>
                          <span className="px-2.5 py-1 rounded bg-black/55 backdrop-blur-xs border border-white/15 font-mono text-[11px]">
                            HD 1080P · PROTECTED STREAM
                          </span>
                        </div>

                        {/* 中央播放按钮与当前章节演示画面 */}
                        <div className="relative z-10 text-center px-6 max-w-2xl space-y-4">
                          <button
                            type="button"
                            onClick={() => setVideoPlaying((p) => !p)}
                            className="mx-auto w-16 h-16 rounded-full bg-[#165CCC]/90 hover:bg-[#165CCC] text-white shadow-[0_0_32px_rgba(22,92,204,0.55)] flex items-center justify-center transition-transform hover:scale-105 cursor-pointer border border-white/30"
                            aria-label={videoPlaying ? '暂停播放' : '开始播放'}
                          >
                            {videoPlaying ? (
                              <Pause className="w-7 h-7" />
                            ) : (
                              <Play className="w-7 h-7 ml-1" />
                            )}
                          </button>

                          {activeChapter && (
                            <div className="px-5 py-3 rounded-xl bg-slate-900/75 backdrop-blur-md border border-white/15 text-left">
                              <div className="text-[11px] font-mono text-sky-300">
                                {videoPlaying ? '正在播放章节' : '当前定位章节'} · {activeChapter.time}
                              </div>
                              <div className="text-sm sm:text-base font-bold text-white mt-0.5">
                                {activeChapter.title}
                              </div>
                              <div className="text-xs text-slate-300 mt-1">
                                {activeChapter.desc}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 底部自定义防下载控制条（无下载/无外链按钮） */}
                      <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 space-y-2">
                        <input
                          type="range"
                          min={0}
                          max={totalVideoSec}
                          value={videoCurrentSec}
                          onChange={(e) => setVideoCurrentSec(Number(e.target.value))}
                          className="w-full accent-[#38BDF8] cursor-pointer h-1.5"
                          aria-label="播放进度"
                        />
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setVideoPlaying((p) => !p)}
                              className="p-1.5 rounded hover:bg-slate-800 text-white cursor-pointer"
                            >
                              {videoPlaying ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setVideoMuted((m) => !m)}
                              className="p-1.5 rounded hover:bg-slate-800 text-white cursor-pointer"
                              title={videoMuted ? '取消静音' : '静音'}
                            >
                              {videoMuted ? (
                                <VolumeX className="w-4 h-4 text-slate-400" />
                              ) : (
                                <Volume2 className="w-4 h-4" />
                              )}
                            </button>
                            <span className="font-mono">
                              {formatSeconds(videoCurrentSec)} / {selectedWork.videoDuration}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono">
                            防下载保护模式已启用
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 视频章节目录 */}
                {selectedWork.videoChapters.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {selectedWork.videoChapters.map((ch, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          const targetSec = parseDurationToSeconds(ch.time);
                          setVideoCurrentSec(targetSec);
                          if (videoRef.current) {
                            videoRef.current.currentTime = targetSec;
                            videoRef.current.play().catch(() => {});
                          } else {
                            setVideoPlaying(true);
                          }
                        }}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#165CCC]/50 text-left transition-all cursor-pointer"
                      >
                        <div className="text-xs font-mono font-bold text-[#165CCC]">{ch.time}</div>
                        <div className="text-sm font-bold text-slate-900 mt-1">{ch.title}</div>
                        <div className="text-xs text-slate-500 mt-1 leading-relaxed">{ch.desc}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4：代码与附件（含知识产权分级下载控制） */}
            {activeTab === 'code' && (
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#165CCC] shrink-0" />
                    <span>
                      为保护历届优秀团队原创知识产权，平台支持按附件粒度配置
                      <strong className="text-slate-900">
                        【公开下载 / 需登录 / 需实名认证 / 需授权审批】
                      </strong>
                      四级安全下载门禁。
                    </span>
                  </div>
                  <div className="font-mono text-slate-500">
                    当前账号状态：
                    {!isLoggedIn
                      ? '未登录访客'
                      : isUserVerified
                      ? `已登录且实名认证（${currentUserName || '认证用户'}）`
                      : `已登录待认证（${currentUserName || '普通用户'}）`}
                  </div>
                </div>

                {selectedWork.attachments.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                    该作品暂未公开可下载代码包或附件。
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden bg-white">
                    {selectedWork.attachments.map((att) => {
                      const policyMeta = DOWNLOAD_POLICY_LABELS[att.downloadPolicy];
                      const isGranted = authorizedAttIds.includes(att.id);
                      return (
                        <div
                          key={att.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#134B91] flex items-center justify-center shrink-0">
                              {att.category === 'source_code' ? (
                                <FileCode2 className="w-5 h-5" />
                              ) : (
                                <FileText className="w-5 h-5" />
                              )}
                            </div>
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-slate-900 break-all">
                                  {att.name}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-mono">
                                  {att.format}
                                </span>
                                <span className="text-xs font-mono text-slate-500">{att.size}</span>
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {att.description}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-0.5">
                                {att.downloadPolicy === 'public' || isGranted ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                                )}
                                <span className="font-semibold text-slate-700">
                                  {isGranted ? '已获临时授权下载' : policyMeta.label}
                                </span>
                                <span>— {policyMeta.desc}</span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAttachmentDownload(selectedWork, att)}
                            className="px-4 py-2.5 rounded-xl bg-[#165CCC] hover:bg-[#134B91] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors shadow-2xs"
                          >
                            {att.downloadPolicy === 'auth_required' && !isGranted ? (
                              <KeyRound className="w-3.5 h-3.5" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {att.downloadPolicy === 'auth_required' && !isGranted
                                ? '申请授权并下载'
                                : '点击下载'}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5：WriteUp / 解题思路（防护赛专属） */}
            {activeTab === 'writeup' && selectedWork.competitionType === '防护赛' && (
              <div className="max-w-4xl">
                {selectedWork.writeupMarkdown ? (
                  <WriteupMarkdownView markdown={selectedWork.writeupMarkdown} />
                ) : (
                  <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                    该防护赛作品暂未录入 WriteUp 解题思路文档。
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 下载门禁 / 知识产权授权弹窗 */}
        {gateModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
              <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
                <span className="text-sm font-bold flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-400" />
                  {gateModal.type === 'login'
                    ? '请先登录平台账号'
                    : gateModal.type === 'verify'
                    ? '需完成实名与高校身份认证'
                    : '优秀作品知识产权授权申请'}
                </span>
                <button
                  type="button"
                  onClick={() => setGateModal(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-sm text-slate-700">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="text-slate-500">目标附件：</div>
                  <div className="font-bold text-slate-900 mt-0.5 break-all">
                    {gateModal.attachment.name}
                  </div>
                </div>

                {gateModal.type === 'login' && (
                  <>
                    <p className="text-xs leading-6 text-slate-600">
                      该附件设置了访问保护策略，需登录您的赛事平台账号后方可继续校验下载权限。
                    </p>
                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setGateModal(null)}
                        className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 cursor-pointer"
                      >
                        暂不下载
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGateModal(null);
                          onGoLogin();
                        }}
                        className="px-4 py-2 rounded-xl bg-[#165CCC] text-white text-xs font-bold cursor-pointer"
                      >
                        前往登录
                      </button>
                    </div>
                  </>
                )}

                {gateModal.type === 'verify' && (
                  <>
                    <p className="text-xs leading-6 text-slate-600">
                      该核心代码与技术资料仅对已完成【个人实名认证】及【学籍/教师认证】的高校师生开放下载，请先前往个人中心完成身份核验。
                    </p>
                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setGateModal(null)}
                        className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 cursor-pointer"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGateModal(null);
                          onGoVerify();
                        }}
                        className="px-4 py-2 rounded-xl bg-[#165CCC] text-white text-xs font-bold cursor-pointer"
                      >
                        前往用户认证
                      </button>
                    </div>
                  </>
                )}

                {gateModal.type === 'auth' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!authAgreed) {
                        showToast('请先勾选知识产权合规承诺声明。');
                        return;
                      }
                      const att = gateModal.attachment;
                      setAuthorizedAttIds((prev) =>
                        prev.includes(att.id) ? prev : [...prev, att.id]
                      );
                      setGateModal(null);
                      triggerSafeArtifactDownload(selectedWork, att);
                      showToast(`授权申请已通过，正在下载：${att.name}`);
                    }}
                    className="space-y-3.5 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-700 mb-1">申请单位 / 申请人</div>
                      <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                        {currentUserUniversity || '已认证高校单位'} · {currentUserName || '平台用户'}
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        使用用途说明 <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={authPurpose}
                        onChange={(e) => setAuthPurpose(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#165CCC] focus:outline-none"
                        placeholder="请简述学术研究、教学参考或技术交流用途..."
                      />
                    </div>
                    <label className="flex items-start gap-2 text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={authAgreed}
                        onChange={(e) => setAuthAgreed(e.target.checked)}
                        className="mt-0.5 accent-[#165CCC]"
                      />
                      <span>
                        我承诺严格遵守《“XX杯”赛事优秀作品知识产权保护公约》，仅限非商业学术交流使用，绝不二次传播或用于侵权用途。
                      </span>
                    </label>
                    <div className="flex justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setGateModal(null)}
                        className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 cursor-pointer"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#165CCC] hover:bg-[#134B91] text-white font-bold cursor-pointer"
                      >
                        提交授权申请并下载
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 视图 A：历届优秀作品典藏展览列表页（吸顶联动筛选栏 + 15件/页分页 Grid 卡片流）
  // ============================================================================
  return (
    <div className="max-w-[1440px] 2xl:max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* 顶部吸顶联动筛选栏（滚动时保持吸附在导航栏下方） */}
      <section className="sticky top-[76px] z-30 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 px-5 py-4 shadow-[0_8px_28px_rgba(15,23,42,0.06)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* 左侧：三大核心联动筛选项 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            {/* 1. 赛事类别 */}
            <div className="flex items-center gap-2.5 bg-slate-50/90 border border-slate-200/90 rounded-xl px-3.5 py-2 focus-within:border-[#165CCC] focus-within:bg-white transition-colors">
              <span className="text-xs font-bold text-slate-500 whitespace-nowrap shrink-0">
                赛事类别
              </span>
              <select
                value={competitionTypeFilter}
                onChange={(e) =>
                  setCompetitionTypeFilter(e.target.value as 'all' | ExcellentWorkCompetitionType)
                }
                className="w-full text-sm font-bold bg-transparent text-slate-900 focus:outline-none cursor-pointer"
                aria-label="赛事类别"
              >
                <option value="all">全部类别</option>
                <option value="防护赛">防护赛</option>
                <option value="作品赛">作品赛</option>
              </select>
            </div>

            {/* 2. 所属届次 */}
            <div className="flex items-center gap-2.5 bg-slate-50/90 border border-slate-200/90 rounded-xl px-3.5 py-2 focus-within:border-[#165CCC] focus-within:bg-white transition-colors">
              <span className="text-xs font-bold text-slate-500 whitespace-nowrap shrink-0">
                所属届次
              </span>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="w-full text-sm font-bold bg-transparent text-slate-900 focus:outline-none cursor-pointer font-mono"
                aria-label="所属届次"
              >
                <option value="all">全部届次</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}年
                  </option>
                ))}
              </select>
            </div>

            {/* 3. 方向 / 赛道（随赛事类别动态联动） */}
            <div className="flex items-center gap-2.5 bg-slate-50/90 border border-slate-200/90 rounded-xl px-3.5 py-2 focus-within:border-[#165CCC] focus-within:bg-white transition-colors">
              <span className="text-xs font-bold text-slate-500 whitespace-nowrap shrink-0">
                方向/赛道
              </span>
              <select
                value={directionFilter}
                onChange={(e) => setDirectionFilter(e.target.value)}
                className="w-full text-sm font-bold bg-transparent text-slate-900 focus:outline-none cursor-pointer truncate"
                aria-label="方向或赛道"
              >
                <option value="all">
                  {competitionTypeFilter === '防护赛'
                    ? '全部防护赛方向'
                    : competitionTypeFilter === '作品赛'
                    ? '全部作品赛方向'
                    : '全部方向 / 赛道'}
                </option>
                {availableDirections.map((dir) => (
                  <option key={dir} value={dir}>
                    {dir}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 右侧：统计信息与一键重置 */}
          <div className="flex items-center justify-between lg:justify-end gap-3 lg:pl-4 lg:border-l lg:border-slate-200 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Filter className="w-3.5 h-3.5 text-[#165CCC]" />
              <span>
                共 <strong className="text-slate-900 font-mono text-sm">{filteredAndSortedWorks.length}</strong> 件作品
              </span>
              {yearFilter !== 'all' && (
                <span className="px-2 py-0.5 rounded-md bg-sky-50 text-[#165CCC] font-bold font-mono">
                  {yearFilter}届
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-[#165CCC]/40 text-xs font-bold text-slate-600 hover:text-[#165CCC] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置</span>
            </button>
          </div>
        </div>
      </section>

      {/* 排序提示条 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
        <div>
          每页展示 <span className="font-mono font-bold text-slate-700">{EXCELLENT_WORKS_PAGE_SIZE}</span> 件 · 当前第{' '}
          <span className="font-mono font-bold text-slate-700">{safeCurrentPage}</span> /{' '}
          <span className="font-mono">{totalPages}</span> 页
        </div>
        <div>默认排序：按最新届次优先，同届次按奖项级别（特等奖 / 一等奖优先）</div>
      </div>

      {/* 作品列表区（Grid 卡片流） */}
      {paginatedWorks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center space-y-3">
          <Layers className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-base font-bold text-slate-700">未找到符合条件的优秀作品</div>
          <p className="text-xs text-slate-500">
            请尝试调整届次、赛事类别或方向筛选条件后重新查看。
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-2 px-4 py-2 rounded-xl bg-[#165CCC] text-white text-xs font-bold cursor-pointer"
          >
            查看全部典藏作品
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedWorks.map((work) => {
              const awardStyle = getAwardBadgeStyle(work.award);
              return (
                <article
                  key={work.id}
                  onClick={() => {
                    onSelectWorkId(work.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-[0_18px_38px_rgba(15,23,42,0.1)] hover:border-[#165CCC]/40 transition-all duration-300 cursor-pointer flex flex-col"
                >
                  {/* 封面图 + 左上届次角标 + 右上奖项角标 */}
                  <div className="relative aspect-[16/9] overflow-hidden bg-slate-900">
                    <img
                      src={work.coverImage}
                      alt={work.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/20" />

                    {/* 左上角标：届次 */}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 backdrop-blur-xs text-white text-xs font-bold font-mono tracking-wide border border-white/15">
                      {work.year}届
                    </span>

                    {/* 右上角标：奖项 */}
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-md text-xs font-extrabold tracking-wide inline-flex items-center gap-1 ${awardStyle.corner}`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      {work.award}
                    </span>

                    {/* 封面左下轻量赛道文字（无堆叠胶囊） */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-slate-200 font-medium">
                      <span className="truncate">
                        {work.competitionType} · {work.trackDirection}
                      </span>
                    </div>
                  </div>

                  {/* 卡片正文 */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#165CCC] transition-colors line-clamp-2 leading-snug">
                      {work.title}
                    </h3>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-bold text-slate-800 truncate">{work.university}</span>
                      </div>
                      <div className="text-slate-500 shrink-0">
                        负责人：<span className="font-semibold text-slate-700">{work.leaderName}</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* 分页器（每页展示 15 个） */}
          <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
            <div className="text-xs text-slate-500">
              显示第{' '}
              <span className="font-mono font-bold text-slate-800">
                {(safeCurrentPage - 1) * EXCELLENT_WORKS_PAGE_SIZE + 1}
              </span>{' '}
              ~{' '}
              <span className="font-mono font-bold text-slate-800">
                {Math.min(
                  safeCurrentPage * EXCELLENT_WORKS_PAGE_SIZE,
                  filteredAndSortedWorks.length
                )}
              </span>{' '}
              件，共 <span className="font-mono font-bold text-slate-900">{filteredAndSortedWorks.length}</span>{' '}
              件优秀作品（每页 {EXCELLENT_WORKS_PAGE_SIZE} 件）
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>上一页</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => {
                    setCurrentPage(pageNum);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                    pageNum === safeCurrentPage
                      ? 'bg-[#165CCC] text-white shadow-2xs'
                      : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => {
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>下一页</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 二、后台管理：【内容管理 -> 优秀作品管理】
// ============================================================================

export interface AdminExcellentWorksManagementProps {
  works: ExcellentWorkItem[];
  onChangeWorks: React.Dispatch<React.SetStateAction<ExcellentWorkItem[]>>;
  onAddAuditLog?: (log: {
    operator: string;
    ip: string;
    location: string;
    device: string;
    action: string;
    result: '成功' | '失败';
    detail: string;
  }) => void;
  operatorName?: string;
}

interface EditableAttachmentRow {
  id: string;
  name: string;
  format: string;
  size: string;
  category: 'source_code' | 'manual' | 'dataset' | 'slides';
  downloadPolicy: DownloadAccessPolicy;
  description: string;
}

export const AdminExcellentWorksManagement: React.FC<AdminExcellentWorksManagementProps> = ({
  works,
  onChangeWorks,
  onAddAuditLog,
  operatorName = '系统管理员',
}) => {
  const [keyword, setKeyword] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ExcellentWorkCompetitionType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // 弹窗编辑状态
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<ExcellentWorkItem | null>(null);

  // 表单字段
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('2026');
  const [competitionType, setCompetitionType] = useState<ExcellentWorkCompetitionType>('作品赛');
  const [trackDirection, setTrackDirection] = useState(WORKS_PROPOSITION_DIRECTIONS[0]);
  const [award, setAward] = useState<ExcellentWorkAward>('特等奖');
  const [university, setUniversity] = useState('');
  const [teamName, setTeamName] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [membersText, setMembersText] = useState('');
  const [advisorsText, setAdvisorsText] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [background, setBackground] = useState('');
  const [innovationsText, setInnovationsText] = useState('');
  const [reportFileName, setReportFileName] = useState('');
  const [reportPdfDataUrl, setReportPdfDataUrl] = useState('');
  const [reportSummaryText, setReportSummaryText] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDuration, setVideoDuration] = useState('05:00');
  const [videoUrl, setVideoUrl] = useState('');
  const [attachments, setAttachments] = useState<EditableAttachmentRow[]>([]);
  const [writeupMarkdown, setWriteupMarkdown] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const trackOptions = useMemo(
    () =>
      competitionType === '防护赛'
        ? DEFENSE_TRACK_DIRECTIONS
        : [...WORKS_PROPOSITION_DIRECTIONS, '自由作品赛'],
    [competitionType]
  );

  const handleCompetitionTypeChange = (nextType: ExcellentWorkCompetitionType) => {
    setCompetitionType(nextType);
    const nextOptions =
      nextType === '防护赛'
        ? DEFENSE_TRACK_DIRECTIONS
        : [...WORKS_PROPOSITION_DIRECTIONS, '自由作品赛'];
    if (!nextOptions.includes(trackDirection)) {
      setTrackDirection(nextOptions[0]);
    }
  };

  const distinctYears = useMemo(() => {
    const s = new Set<string>(['2026', '2025', '2024', '2023']);
    works.forEach((w) => s.add(w.year));
    return Array.from(s).sort((a, b) => Number(b) - Number(a));
  }, [works]);

  const filteredList = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return [...works]
      .filter((w) => {
        if (yearFilter !== 'all' && w.year !== yearFilter) return false;
        if (typeFilter !== 'all' && w.competitionType !== typeFilter) return false;
        if (statusFilter !== 'all' && w.publishStatus !== statusFilter) return false;
        if (kw) {
          return (
            w.title.toLowerCase().includes(kw) ||
            w.university.toLowerCase().includes(kw) ||
            w.teamName.toLowerCase().includes(kw) ||
            w.leaderName.toLowerCase().includes(kw)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const yd = Number(b.year) - Number(a.year);
        if (yd !== 0) return yd;
        return AWARD_SORT_WEIGHT[a.award] - AWARD_SORT_WEIGHT[b.award];
      });
  }, [works, keyword, yearFilter, typeFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingWork(null);
    setTitle('');
    setYear('2026');
    setCompetitionType('作品赛');
    setTrackDirection(WORKS_PROPOSITION_DIRECTIONS[0]);
    setAward('特等奖');
    setUniversity('');
    setTeamName('');
    setLeaderName('');
    setMembersText('');
    setAdvisorsText('');
    setCoverImage(works[0]?.coverImage || '');
    setBackground('');
    setInnovationsText('');
    setReportFileName('作品技术方案报告.pdf');
    setReportPdfDataUrl('');
    setReportSummaryText('');
    setVideoTitle('作品实景功能演示视频');
    setVideoDuration('05:00');
    setVideoUrl('');
    setAttachments([
      {
        id: `att-${Date.now()}`,
        name: 'source-code-package.zip',
        format: 'ZIP 源码包',
        size: '15.2 MB',
        category: 'source_code',
        downloadPolicy: 'verified_required',
        description: '核心源码与部署说明文档。',
      },
    ]);
    setWriteupMarkdown('');
    setModalOpen(true);
  };

  const openEditModal = (work: ExcellentWorkItem) => {
    setEditingWork(work);
    setTitle(work.title);
    setYear(work.year);
    setCompetitionType(work.competitionType);
    setTrackDirection(work.trackDirection);
    setAward(work.award);
    setUniversity(work.university);
    setTeamName(work.teamName);
    setLeaderName(work.leaderName);
    setMembersText(work.members.join('、'));
    setAdvisorsText(work.advisors.join('、'));
    setCoverImage(work.coverImage);
    setBackground(work.background);
    setInnovationsText(work.innovations.join('\n'));
    setReportFileName(work.reportFileName);
    setReportPdfDataUrl(work.reportPdfDataUrl || '');
    setReportSummaryText(
      work.reportPages.map((p) => p.bodyParagraphs.join('\n')).join('\n\n')
    );
    setVideoTitle(work.videoTitle);
    setVideoDuration(work.videoDuration);
    setVideoUrl(work.videoUrl || '');
    setAttachments(work.attachments.map((a) => ({ ...a })));
    setWriteupMarkdown(work.writeupMarkdown || '');
    setModalOpen(true);
  };

  const handleFileUploadAsDataUrl = (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string, file: File) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result, file);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveWork = (publishStatus: 'published' | 'draft') => {
    if (!title.trim() || !university.trim() || !leaderName.trim()) {
      showToast('请完整填写作品名称、参赛高校及团队负责人！');
      return;
    }

    const parsedMembers = membersText
      .split(/[、,，\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const finalMembers =
      parsedMembers.length > 0 ? parsedMembers : [leaderName.trim()];
    const parsedAdvisors = advisorsText
      .split(/[、,，\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedInnovations = innovationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const summaryParas = reportSummaryText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const nextRecord: ExcellentWorkItem = {
      id: editingWork ? editingWork.id : `ew-${year}-${Date.now().toString().slice(-4)}`,
      title: title.trim(),
      year: year.trim() || '2026',
      competitionType,
      trackDirection,
      award,
      university: university.trim(),
      teamName: teamName.trim() || `${university.trim()}代表队`,
      leaderName: leaderName.trim(),
      members: finalMembers,
      advisors: parsedAdvisors,
      coverImage: coverImage.trim() || works[0]?.coverImage || '',
      publishStatus,
      updatedAt: nowStr,
      viewsCount: editingWork ? editingWork.viewsCount : 120,
      background:
        background.trim() ||
        `${year}届“XX杯”${competitionType}（${trackDirection}）${award}获奖作品。`,
      innovations:
        parsedInnovations.length > 0
          ? parsedInnovations
          : ['围绕赛题实际安全场景形成可落地的原创技术方案与验证原型。'],
      memberDivision:
        editingWork && editingWork.memberDivision.length > 0
          ? editingWork.memberDivision
          : finalMembers.map((m, idx) => ({
              name: idx === 0 ? `${m}（队长）` : m,
              role: idx === 0 ? '项目负责人' : '核心研发成员',
              responsibility: idx === 0 ? '统筹整体架构设计、核心实现与答辩汇报。' : '负责模块开发、实验评测与技术报告编制。',
            })),
      reportFileName: reportFileName.trim() || `${title.trim()}_技术报告.pdf`,
      reportPageCount: editingWork ? editingWork.reportPageCount : 2,
      reportPdfDataUrl: reportPdfDataUrl || undefined,
      reportPages:
        editingWork && !reportSummaryText.trim()
          ? editingWork.reportPages
          : [
              {
                pageNumber: 1,
                chapterTitle: '第一章 技术方案与核心架构综述',
                summaryPoints:
                  parsedInnovations.slice(0, 2).length > 0
                    ? parsedInnovations.slice(0, 2)
                    : ['展示作品整体安全架构设计与关键性能指标'],
                bodyParagraphs:
                  summaryParas.length > 0
                    ? summaryParas
                    : [background.trim() || '详见上传的技术方案 PDF 原件。'],
              },
            ],
      videoTitle: videoTitle.trim() || `${title.trim()} · 作品演示视频`,
      videoDuration: videoDuration.trim() || '05:00',
      videoUrl: videoUrl.trim() || undefined,
      videoPoster: coverImage.trim() || undefined,
      videoChapters:
        editingWork && editingWork.videoChapters.length > 0
          ? editingWork.videoChapters
          : [
              {
                time: '00:00',
                title: '作品架构与核心功能演示',
                desc: '展示关键安全机制与实测验证效果',
              },
            ],
      attachments: attachments.filter((a) => a.name.trim()),
      writeupMarkdown:
        competitionType === '防护赛'
          ? writeupMarkdown.trim() ||
            `# ${title.trim()} WriteUp\n\n## 解题与防护思路\n待补充详细复盘分析与加固代码。`
          : undefined,
    };

    if (editingWork) {
      onChangeWorks((prev) => prev.map((w) => (w.id === editingWork.id ? nextRecord : w)));
    } else {
      onChangeWorks((prev) => [nextRecord, ...prev]);
    }

    onAddAuditLog?.({
      operator: operatorName,
      ip: '10.16.8.24',
      location: '组委会管理端',
      device: 'Web Admin Console',
      action: editingWork ? '编辑历届优秀作品' : '录入历届优秀作品',
      result: '成功',
      detail: `${nextRecord.year}届 · ${nextRecord.award} · ${nextRecord.title}（状态：${
        publishStatus === 'published' ? '已发布到前台' : '草稿'
      }）`,
    });

    setModalOpen(false);
    showToast(
      publishStatus === 'published'
        ? `已保存并发布【${nextRecord.title}】，前台【优秀作品】页面已实时同步展示！`
        : `已将【${nextRecord.title}】保存为草稿。`
    );
  };

  const handleTogglePublish = (work: ExcellentWorkItem) => {
    const nextStatus = work.publishStatus === 'published' ? 'draft' : 'published';
    onChangeWorks((prev) =>
      prev.map((w) => (w.id === work.id ? { ...w, publishStatus: nextStatus } : w))
    );
    showToast(
      nextStatus === 'published'
        ? `已上架发布【${work.title}】至前台典藏展`
        : `已下架【${work.title}】并转为草稿`
    );
  };

  const handleDelete = (work: ExcellentWorkItem) => {
    onChangeWorks((prev) => prev.filter((w) => w.id !== work.id));
    showToast(`已删除优秀作品档案：${work.title}`);
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xl flex items-center gap-2 border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 顶部概览与录入按钮 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#0284C7]" />
              <span>优秀作品管理（历届获奖作品典藏入库）</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              管理员可手动录入历届获奖队伍的简介、技术报告 PDF、演示视频、代码附件（支持分级下载鉴权）及防护赛 WriteUp，打标发布后即刻在前台【优秀作品】页面展示。
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>录入往届优秀作品</span>
          </button>
        </div>

        {/* 统计栏 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-semibold text-slate-500">已入库作品总数</div>
            <div className="text-xl font-extrabold text-slate-900 font-mono mt-1">
              {works.length}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <div className="text-[11px] font-semibold text-emerald-700">前台已发布展示</div>
            <div className="text-xl font-extrabold text-emerald-700 font-mono mt-1">
              {works.filter((w) => w.publishStatus === 'published').length}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/80">
            <div className="text-[11px] font-semibold text-[#0284C7]">作品赛馆藏</div>
            <div className="text-xl font-extrabold text-[#0284C7] font-mono mt-1">
              {works.filter((w) => w.competitionType === '作品赛').length}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
            <div className="text-[11px] font-semibold text-amber-700">防护赛馆藏（含WriteUp）</div>
            <div className="text-xl font-extrabold text-amber-700 font-mono mt-1">
              {works.filter((w) => w.competitionType === '防护赛').length}
            </div>
          </div>
        </div>

        {/* 筛选条 */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="按作品名称、高校名称、团队或负责人检索..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
          >
            <option value="all">全部年份</option>
            {distinctYears.map((y) => (
              <option key={y} value={y}>
                {y}届
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ExcellentWorkCompetitionType)}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
          >
            <option value="all">全部赛制</option>
            <option value="作品赛">作品赛</option>
            <option value="防护赛">防护赛</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
          >
            <option value="all">全部发布状态</option>
            <option value="published">已发布</option>
            <option value="draft">草稿/已下架</option>
          </select>
        </div>
      </div>

      {/* 作品管理列表 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="px-4 py-3.5">作品封面与名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">年份 / 赛制 / 赛道</th>
                <th className="px-4 py-3.5 whitespace-nowrap">奖项级别</th>
                <th className="px-4 py-3.5 whitespace-nowrap">高校与团队</th>
                <th className="px-4 py-3.5 whitespace-nowrap">提交物完整度</th>
                <th className="px-4 py-3.5 whitespace-nowrap">状态</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.map((work) => {
                const awardBadge = getAwardBadgeStyle(work.award);
                return (
                  <tr key={work.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3 max-w-md">
                        <img
                          src={work.coverImage}
                          alt={work.title}
                          referrerPolicy="no-referrer"
                          className="w-20 h-12 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-900"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 line-clamp-2 leading-snug">
                            {work.title}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            更新于 {work.updatedAt}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-slate-800">
                        <span className="font-mono">{work.year}届</span> · {work.competitionType}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{work.trackDirection}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-extrabold ${awardBadge.inline}`}
                      >
                        {work.award}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-slate-800">{work.university}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {work.teamName}（负责人：{work.leaderName}）
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          报告
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          视频
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          附件({work.attachments.length})
                        </span>
                        {work.competitionType === '防护赛' && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-50 text-[#0284C7]">
                            WriteUp
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          work.publishStatus === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {work.publishStatus === 'published' ? '已发布' : '草稿'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(work)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#0284C7] text-slate-700 hover:text-[#0284C7] font-semibold cursor-pointer"
                        >
                          {work.publishStatus === 'published' ? '下架' : '发布'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(work)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:border-[#0284C7] text-slate-600 hover:text-[#0284C7] cursor-pointer"
                          title="编辑"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(work)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:border-red-300 text-slate-500 hover:text-red-600 cursor-pointer"
                          title="删除"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 录入 / 编辑优秀作品弹窗 */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full my-6 overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <span>{editingWork ? '编辑优秀作品档案' : '录入往届优秀作品'}</span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 max-h-[76vh] overflow-y-auto space-y-6 text-xs">
              {/* 一、基础信息与标签 */}
              <div className="space-y-4">
                <div className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-200">
                  一、作品基础信息与“年份 / 赛制 / 奖项”标签
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      作品名称 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="请输入获奖作品完整名称"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      所属届次（年份） <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-mono"
                    >
                      {['2026', '2025', '2024', '2023', '2022', '2021'].map((y) => (
                        <option key={y} value={y}>
                          {y}年（{y}届）
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      赛事类别（赛制） <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={competitionType}
                      onChange={(e) =>
                        handleCompetitionTypeChange(e.target.value as ExcellentWorkCompetitionType)
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="作品赛">作品赛</option>
                      <option value="防护赛">防护赛</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      方向 / 赛道（联动） <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={trackDirection}
                      onChange={(e) => setTrackDirection(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                    >
                      {trackOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      获奖级别 <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={award}
                      onChange={(e) => setAward(e.target.value as ExcellentWorkAward)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="特等奖">特等奖</option>
                      <option value="一等奖">一等奖</option>
                      <option value="二等奖">二等奖</option>
                      <option value="三等奖">三等奖</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      参赛高校 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="如：清华大学"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">参赛团队名称</label>
                    <input
                      type="text"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="如：水木星盾战队"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      团队负责人（队长） <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={leaderName}
                      onChange={(e) => setLeaderName(e.target.value)}
                      placeholder="如：陈明轩"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      指导教师（顿号分隔）
                    </label>
                    <input
                      type="text"
                      value={advisorsText}
                      onChange={(e) => setAdvisorsText(e.target.value)}
                      placeholder="如：张立群 教授、赵文博 副教授"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      全体团队成员（顿号或逗号分隔）
                    </label>
                    <input
                      type="text"
                      value={membersText}
                      onChange={(e) => setMembersText(e.target.value)}
                      placeholder="如：陈明轩、林致远、周语桐、何嘉豪"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <label className="block font-bold text-slate-700">封面图上传或链接</label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <label className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>上传本地封面</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleFileUploadAsDataUrl(e, (url) => setCoverImage(url))
                          }
                        />
                      </label>
                      <input
                        type="text"
                        value={coverImage}
                        onChange={(e) => setCoverImage(e.target.value)}
                        placeholder="或填写封面图片地址..."
                        className="flex-1 px-3 py-2 border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 二、作品简介、技术报告与演示视频 */}
              <div className="space-y-4">
                <div className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-200">
                  二、作品简介、技术报告（PDF）与演示视频
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">作品背景与简介</label>
                  <textarea
                    rows={3}
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                    placeholder="填写作品立项背景、解决的安全痛点及核心架构..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    核心创新点（每行一条）
                  </label>
                  <textarea
                    rows={3}
                    value={innovationsText}
                    onChange={(e) => setInnovationsText(e.target.value)}
                    placeholder="每行输入一条作品核心技术创新点..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="space-y-2">
                    <label className="block font-bold text-slate-700">
                      技术报告 PDF（前台内嵌阅览、禁下载）
                    </label>
                    <input
                      type="text"
                      value={reportFileName}
                      onChange={(e) => setReportFileName(e.target.value)}
                      placeholder="如：作品技术方案报告.pdf"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0284C7] text-slate-700 font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{reportPdfDataUrl ? '已上传 PDF 原件（点击替换）' : '上传本地 PDF 文件'}</span>
                      <input
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUploadAsDataUrl(e, (url, file) => {
                            setReportPdfDataUrl(url);
                            setReportFileName(file.name);
                          })
                        }
                      />
                    </label>
                    <textarea
                      rows={2}
                      value={reportSummaryText}
                      onChange={(e) => setReportSummaryText(e.target.value)}
                      placeholder="可选：录入报告正文摘要段落（未上传PDF时将自动渲染在线报告画布）"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold text-slate-700">
                      演示视频（前台防右键/防下载 H5 播放）
                    </label>
                    <input
                      type="text"
                      value={videoTitle}
                      onChange={(e) => setVideoTitle(e.target.value)}
                      placeholder="视频标题"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={videoDuration}
                        onChange={(e) => setVideoDuration(e.target.value)}
                        placeholder="时长 如 05:20"
                        className="w-28 px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                      <input
                        type="text"
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        placeholder="视频 URL（可选）"
                        className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0284C7] text-slate-700 font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>上传本地 MP4/WebM 视频</span>
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUploadAsDataUrl(e, (url) => setVideoUrl(url))
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* 三、代码与附件（支持下载权限策略配置） */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-sm font-extrabold text-slate-900">
                    三、代码与附件清单（可逐项配置知识产权下载权限）
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => [
                        ...prev,
                        {
                          id: `att-${Date.now()}-${prev.length}`,
                          name: '',
                          format: 'ZIP 源码包',
                          size: '10.0 MB',
                          category: 'source_code',
                          downloadPolicy: 'login_required',
                          description: '',
                        },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-sky-50 text-[#0284C7] border border-sky-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加附件项</span>
                  </button>
                </div>

                {attachments.map((att, idx) => (
                  <div
                    key={att.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={att.name}
                      onChange={(e) =>
                        setAttachments((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder="文件名（如 project-v1.zip）"
                      className="md:col-span-4 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                    />
                    <input
                      type="text"
                      value={att.format}
                      onChange={(e) =>
                        setAttachments((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, format: e.target.value } : item
                          )
                        )
                      }
                      placeholder="格式"
                      className="md:col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={att.size}
                      onChange={(e) =>
                        setAttachments((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, size: e.target.value } : item
                          )
                        )
                      }
                      placeholder="大小"
                      className="md:col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                    />
                    <select
                      value={att.downloadPolicy}
                      onChange={(e) =>
                        setAttachments((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, downloadPolicy: e.target.value as DownloadAccessPolicy }
                              : item
                          )
                        )
                      }
                      className="md:col-span-3 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold"
                    >
                      <option value="public">公开下载</option>
                      <option value="login_required">需登录下载</option>
                      <option value="verified_required">需实名认证下载</option>
                      <option value="auth_required">需申请授权下载</option>
                    </select>
                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="移除此附件"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={att.description}
                      onChange={(e) =>
                        setAttachments((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, description: e.target.value } : item
                          )
                        )
                      }
                      placeholder="附件说明..."
                      className="md:col-span-12 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>

              {/* 四、防护赛专属 WriteUp */}
              {competitionType === '防护赛' && (
                <div className="space-y-2">
                  <div className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-200">
                    四、WriteUp / 解题思路（防护赛专属 · 支持 Markdown 渲染）
                  </div>
                  <textarea
                    rows={6}
                    value={writeupMarkdown}
                    onChange={(e) => setWriteupMarkdown(e.target.value)}
                    placeholder="# 赛题复盘 WriteUp&#10;&#10;## 一、排查与分析过程&#10;..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-xs leading-6"
                  />
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => handleSaveWork('draft')}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                存为草稿
              </button>
              <button
                type="button"
                onClick={() => handleSaveWork('published')}
                className="px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                保存并发布到前台
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
