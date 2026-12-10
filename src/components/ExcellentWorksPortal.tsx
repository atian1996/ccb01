import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bold,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  Edit3,
  Eye,
  FileText,
  Film,
  GraduationCap,
  Heading2,
  Heading3,
  ImagePlus,
  List,
  Paperclip,
  Plus,
  Quote,
  Search,
  Terminal,
  Trash2,
  Trophy,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ExcellentWorkItem } from '../data/excellentWorksData';

// ============================================================================
// 通用辅助：格式化文件大小 & Markdown 富媒体渲染器（图片 / 视频 / 附件）
// ============================================================================

const formatFileSizeLabel = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '未知大小';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const renderInlineMd = (text: string): React.ReactNode[] => {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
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

type MarkdownBlock =
  | { type: 'code'; lang: string; content: string }
  | { type: 'text'; lines: string[] };

export const ExcellentWorkMarkdownRenderer: React.FC<{
  markdown: string;
  emptyHint?: string;
}> = ({ markdown, emptyHint = '暂无作品介绍内容，请在左侧 Markdown 编辑器中输入或上传图片、视频、附件。' }) => {
  const blocks = useMemo<MarkdownBlock[]>(() => {
    const result: MarkdownBlock[] = [];
    const lines = (markdown || '').split('\n');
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

  if (!markdown || !markdown.trim()) {
    return (
      <div className="py-12 text-center text-xs text-slate-400">
        {emptyHint}
      </div>
    );
  }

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
                <span>参考代码</span>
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
              if (!trimmed) return <div key={lIdx} className="h-1" />;

              // 图片语法：![说明](url)
              const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
              if (imgMatch) {
                return (
                  <figure
                    key={lIdx}
                    className="my-3 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-2xs"
                  >
                    <img
                      src={imgMatch[2]}
                      alt={imgMatch[1] || '作品插图'}
                      className="w-full max-h-[420px] object-contain bg-slate-900/5 mx-auto"
                    />
                    {imgMatch[1] && (
                      <figcaption className="px-4 py-2 text-[11px] text-slate-500 border-t border-slate-200/80 text-center">
                        {imgMatch[1]}
                      </figcaption>
                    )}
                  </figure>
                );
              }

              // 视频语法：::video[标题](url)
              const videoMatch = trimmed.match(/^::video\[([^\]]*)\]\(([^)]+)\)$/);
              if (videoMatch) {
                return (
                  <div
                    key={lIdx}
                    className="my-3 rounded-xl overflow-hidden border border-slate-200 bg-slate-950 shadow-sm"
                  >
                    <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-200">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <Film className="w-3.5 h-3.5 text-sky-400" />
                        <span>{videoMatch[1] || '作品演示视频'}</span>
                      </span>
                      <span className="text-[11px] text-slate-400">视频演示</span>
                    </div>
                    <video
                      src={videoMatch[2]}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full aspect-video bg-black"
                    />
                  </div>
                );
              }

              // 附件语法：::attachment[文件名|大小](url)
              const attachMatch = trimmed.match(/^::attachment\[([^|\]]+)(?:\|([^\]]*))?\]\(([^)]+)\)$/);
              if (attachMatch) {
                const fileName = attachMatch[1];
                const fileSize = attachMatch[2] || '附件资源';
                const fileUrl = attachMatch[3];
                return (
                  <div
                    key={lIdx}
                    className="my-2.5 p-3.5 rounded-xl border border-slate-200 bg-slate-50/90 hover:border-sky-300 transition-colors flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 text-[#0284C7] flex items-center justify-center shrink-0">
                        <Paperclip className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {fileName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          附件大小：{fileSize}
                        </div>
                      </div>
                    </div>
                    <a
                      href={fileUrl}
                      download={fileName}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>下载附件</span>
                    </a>
                  </div>
                );
              }

              if (trimmed.startsWith('# ')) {
                return (
                  <h2
                    key={lIdx}
                    className="text-lg font-extrabold text-slate-900 pt-2 pb-1.5 border-b border-slate-200"
                  >
                    {renderInlineMd(trimmed.slice(2))}
                  </h2>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lIdx} className="text-base font-extrabold text-[#134B91] pt-3">
                    {renderInlineMd(trimmed.slice(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lIdx} className="text-sm font-bold text-slate-900 pt-2">
                    {renderInlineMd(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith('> ')) {
                return (
                  <blockquote
                    key={lIdx}
                    className="pl-3.5 py-1.5 border-l-4 border-[#0284C7] bg-sky-50/70 text-slate-700 text-xs sm:text-sm rounded-r-lg"
                  >
                    {renderInlineMd(trimmed.slice(2))}
                  </blockquote>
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

// ============================================================================
// 一、前台独立页面：【优秀作品】展示中心（列表页 + 详情页）
// ============================================================================

export interface ExcellentWorksShowcasePageProps {
  works: ExcellentWorkItem[];
  initialYearFilter?: string;
  selectedWorkId: string | null;
  onSelectWorkId: (id: string | null) => void;
  isLoggedIn?: boolean;
  isUserVerified?: boolean;
  currentUserName?: string;
  currentUserUniversity?: string;
  onGoLogin?: () => void;
  onGoVerify?: () => void;
}

const EXCELLENT_WORKS_PAGE_SIZE = 16;

export const ExcellentWorksShowcasePage: React.FC<ExcellentWorksShowcasePageProps> = ({
  works,
  initialYearFilter = 'all',
  selectedWorkId,
  onSelectWorkId,
}) => {
  const [yearFilter, setYearFilter] = useState<string>(initialYearFilter || 'all');
  const [competitionKeyword, setCompetitionKeyword] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    setYearFilter(initialYearFilter || 'all');
    setCurrentPage(1);
  }, [initialYearFilter]);

  const publishedWorks = useMemo(
    () => works.filter((w) => w.publishStatus === 'published'),
    [works]
  );

  const availableYears = useMemo(
    () =>
      Array.from(new Set(publishedWorks.map((w) => w.year))).sort((a, b) =>
        b.localeCompare(a)
      ),
    [publishedWorks]
  );

  const filteredWorks = useMemo(() => {
    const kw = competitionKeyword.trim().toLowerCase();
    return publishedWorks
      .filter((w) => {
        if (yearFilter !== 'all' && w.year !== yearFilter) return false;
        if (kw && !w.competitionName.toLowerCase().includes(kw)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.year !== b.year) return b.year.localeCompare(a.year);
        return b.viewsCount - a.viewsCount;
      });
  }, [publishedWorks, yearFilter, competitionKeyword]);

  const totalPages = Math.max(1, Math.ceil(filteredWorks.length / EXCELLENT_WORKS_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedWorks = useMemo(() => {
    const start = (safePage - 1) * EXCELLENT_WORKS_PAGE_SIZE;
    return filteredWorks.slice(start, start + EXCELLENT_WORKS_PAGE_SIZE);
  }, [filteredWorks, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [yearFilter, competitionKeyword]);

  const activeWork = useMemo(
    () =>
      selectedWorkId
        ? publishedWorks.find((w) => w.id === selectedWorkId) || null
        : null,
    [publishedWorks, selectedWorkId]
  );

  // ==========================================================================
  // 详情页视图（统一采用前台浅色磨砂卡片风格）
  // ==========================================================================
  if (activeWork) {
    return (
      <main className="flex-1 w-full pb-16">
        <div className="max-w-[1600px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-10 space-y-6">
          {/* 顶部返回与当前作品定位栏 */}
          <div className="aic-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                onSelectWorkId(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#232A65] hover:text-[#165CCC] cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>返回优秀作品列表</span>
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate max-w-full">
              <span className="px-2.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#165CCC] font-bold shrink-0">
                {activeWork.year} 年
              </span>
              <span className="truncate font-semibold text-[#232A65]">
                {activeWork.competitionName}
              </span>
            </div>
          </div>

          {/* 头部作品基础档案卡 */}
          <div className="aic-card rounded-2xl overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 relative bg-slate-900 min-h-[240px]">
                <img
                  src={activeWork.coverImage}
                  alt={activeWork.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3.5 left-3.5">
                  <span className="px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-sm text-white text-xs font-extrabold border border-white/20">
                    {activeWork.year} 年
                  </span>
                </div>
              </div>
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[#165CCC] text-xs font-bold">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{activeWork.competitionName}</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-[#232A65] leading-snug">
                    {activeWork.title}
                  </h1>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-blue-100/60 text-xs">
                  <div className="flex items-start gap-2.5">
                    <GraduationCap className="w-4 h-4 text-[#165CCC] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-slate-400">参赛高校</div>
                      <div className="font-bold text-[#232A65] mt-0.5">
                        {activeWork.university}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users className="w-4 h-4 text-[#165CCC] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-slate-400">团队名称</div>
                      <div className="font-bold text-[#232A65] mt-0.5">
                        {activeWork.teamName}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <UserCheck className="w-4 h-4 text-[#165CCC] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-slate-400">队长</div>
                      <div className="font-bold text-[#232A65] mt-0.5">
                        {activeWork.leaderName}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-slate-400">团队成员</div>
                      <div className="font-semibold text-slate-700 mt-0.5">
                        {activeWork.members.length > 0
                          ? activeWork.members.join('、')
                          : activeWork.leaderName}
                      </div>
                    </div>
                  </div>
                  {activeWork.advisors.length > 0 && (
                    <div className="flex items-start gap-2.5 sm:col-span-2">
                      <BookOpen className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-slate-400">指导教师</div>
                        <div className="font-semibold text-slate-700 mt-0.5">
                          {activeWork.advisors.join('、')}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-blue-100/60 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>更新时间：{activeWork.updatedAt}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{activeWork.viewsCount.toLocaleString()} 次浏览</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 二、作品介绍正文区 */}
          <div className="aic-card rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5 pb-4 border-b border-blue-100/60">
              <div className="w-1 h-5 rounded-full bg-[#165CCC]" />
              <h2 className="text-base sm:text-lg font-extrabold text-[#232A65]">
                作品介绍
              </h2>
            </div>
            <ExcellentWorkMarkdownRenderer markdown={activeWork.introMarkdown} />
          </div>
        </div>
      </main>
    );
  }

  // ==========================================================================
  // 列表页视图（与前台赛事目录、通知公告、赛事动态等一级菜单页面保持统一视觉与顶部筛选规范）
  // ==========================================================================
  return (
    <main className="flex-1 w-full">
      <div className="max-w-[1600px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-10">
        {/* 顶部年份胶囊筛选 + 赛事名称输入搜索框 */}
        <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="aic-sort-list self-start overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setYearFilter('all')}
              className={`aic-sort-item whitespace-nowrap ${
                yearFilter === 'all' ? 'aic-sort-item-active' : ''
              }`}
            >
              全部年份
            </button>
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setYearFilter(yr)}
                className={`aic-sort-item whitespace-nowrap ${
                  yearFilter === yr ? 'aic-sort-item-active' : ''
                }`}
              >
                {yr} 年
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#165CCC]/60 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={competitionKeyword}
              onChange={(e) => setCompetitionKeyword(e.target.value)}
              placeholder="搜索赛事名称..."
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-white/85 backdrop-blur-md border border-white rounded-full shadow-xs focus:bg-white focus:border-[#165CCC] focus:outline-none text-[#232A65]"
            />
            {competitionKeyword && (
              <button
                type="button"
                onClick={() => setCompetitionKeyword('')}
                aria-label="清空赛事名称搜索"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#165CCC] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 作品卡片网格 */}
        {paginatedWorks.length === 0 ? (
          <div className="aic-card rounded-2xl p-12 text-center space-y-3">
            <div className="text-base font-bold text-[#232A65]">
              当前筛选条件下暂无符合要求的优秀作品
            </div>
            <p className="text-xs text-slate-500">
              请尝试切换年份筛选或清空赛事名称搜索关键词。
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {paginatedWorks.map((work) => (
              <article
                key={work.id}
                onClick={() => {
                  onSelectWorkId(work.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group aic-card rounded-2xl p-3.5 hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col justify-between cursor-pointer"
              >
                <div>
                  {/* 封面图 + 年份角标 */}
                  <div className="relative aspect-video overflow-hidden rounded-[14px] bg-slate-100">
                    <img
                      src={work.coverImage}
                      alt={work.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-950/75 backdrop-blur-sm text-white text-[11px] font-bold">
                        {work.year} 年
                      </span>
                    </div>
                  </div>

                  {/* 标题与赛事归属 */}
                  <div className="px-2 pt-4 pb-3 space-y-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-sky-50 border border-sky-200/80 text-[#165CCC] text-[11px] font-bold max-w-full">
                      <Trophy className="w-3 h-3 shrink-0" />
                      <span className="truncate">{work.competitionName}</span>
                    </div>
                    <h2 className="text-base font-bold text-[#232A65] group-hover:text-[#165CCC] transition-colors line-clamp-2 leading-snug">
                      {work.title}
                    </h2>
                    <div className="text-xs text-slate-500 space-y-1 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 truncate">
                          <GraduationCap className="w-3.5 h-3.5 text-[#165CCC] shrink-0" />
                          <span className="truncate">{work.university}</span>
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          队长：{work.leaderName}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        团队：{work.teamName}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 底部信息 */}
                <div className="px-2 pb-1.5 pt-3 border-t border-blue-100/60 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-mono-num text-slate-400">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{work.viewsCount.toLocaleString()}</span>
                  </span>
                  <span className="font-bold text-[#165CCC] group-hover:translate-x-0.5 transition-transform">
                    查看详情 →
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* 分页与统计 */}
        <div className="mt-10 flex flex-col items-center gap-3">
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-full bg-white/85 hover:bg-white border border-white text-xs font-bold text-[#232A65] hover:text-[#165CCC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1 shadow-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>上一页</span>
              </button>
              <span className="px-3 py-1.5 text-xs font-mono-num text-[#232A65] font-bold">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-full bg-white/85 hover:bg-white border border-white text-xs font-bold text-[#232A65] hover:text-[#165CCC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1 shadow-xs"
              >
                <span>下一页</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="text-xs text-slate-400">
            共 {filteredWorks.length} 件优秀作品
          </div>
        </div>
      </div>
    </main>
  );
};

// ============================================================================
// 二、后台管理端：【优秀作品管理】
// ============================================================================

export interface AdminExcellentWorksManagementProps {
  works: ExcellentWorkItem[];
  onChangeWorks: React.Dispatch<React.SetStateAction<ExcellentWorkItem[]>>;
  onAddAuditLog?: (entry: {
    operator: string;
    ip: string;
    location: string;
    device: string;
    action: string;
    result: '成功' | '失败';
    detail: string;
  }) => void;
  adminName?: string;
  operatorName?: string;
}

const DEFAULT_WORK_COVER_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540" fill="none">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="960" y2="540" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#071324"/>
        <stop offset="100%" stop-color="#133A6E"/>
      </linearGradient>
    </defs>
    <rect width="960" height="540" fill="url(#bg)"/>
    <circle cx="480" cy="240" r="88" stroke="#38BDF8" stroke-opacity="0.35" stroke-width="2"/>
    <text x="480" y="250" text-anchor="middle" fill="#FFFFFF" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="28" font-weight="700" letter-spacing="4">优秀作品展示</text>
  </svg>`
)}`;

const DEFAULT_INTRO_TEMPLATE = `## 一、项目背景与设计目标

请在此简要说明作品的研究背景、解决的核心安全问题与整体架构思路。

## 二、核心技术创新

- 创新点 1：描述核心算法、架构或协议优势
- 创新点 2：描述实测性能、准确率或防护成效指标

## 三、演示与相关资料

可通过上方工具栏直接上传图片、演示视频或技术报告/源码附件。`;

export const AdminExcellentWorksManagement: React.FC<
  AdminExcellentWorksManagementProps
> = ({ works, onChangeWorks, onAddAuditLog, adminName = '平台管理员', operatorName }) => {
  const effectiveOperatorName = operatorName || adminName;
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [filterYear, setFilterYear] = useState<string>('all');
  const [filterCompetition, setFilterCompetition] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all');

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingWork, setEditingWork] = useState<ExcellentWorkItem | null>(null);

  // 表单字段
  const [formTitle, setFormTitle] = useState<string>('');
  const [formYear, setFormYear] = useState<string>('2026');
  const [formCompetitionName, setFormCompetitionName] = useState<string>('');
  const [formUniversity, setFormUniversity] = useState<string>('');
  const [formTeamName, setFormTeamName] = useState<string>('');
  const [formLeaderName, setFormLeaderName] = useState<string>('');
  const [formMembersText, setFormMembersText] = useState<string>('');
  const [formAdvisorsText, setFormAdvisorsText] = useState<string>('');
  const [formCoverImage, setFormCoverImage] = useState<string>(DEFAULT_WORK_COVER_SVG);
  const [formStatus, setFormStatus] = useState<'published' | 'draft'>('published');
  const [formIntroMarkdown, setFormIntroMarkdown] = useState<string>('');

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const mdTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mdPreviewRef = useRef<HTMLDivElement | null>(null);
  const mdImageInputRef = useRef<HTMLInputElement | null>(null);
  const mdVideoInputRef = useRef<HTMLInputElement | null>(null);
  const mdAttachmentInputRef = useRef<HTMLInputElement | null>(null);
  const isSyncingScrollRef = useRef<'editor' | 'preview' | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const yearOptions = useMemo(
    () =>
      Array.from(new Set(works.map((w) => w.year))).sort((a, b) =>
        b.localeCompare(a)
      ),
    [works]
  );

  const competitionOptions = useMemo(
    () =>
      Array.from(
        new Set(works.map((w) => w.competitionName).filter(Boolean))
      ),
    [works]
  );

  const filteredWorks = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase();
    return works.filter((w) => {
      if (filterYear !== 'all' && w.year !== filterYear) return false;
      if (filterCompetition !== 'all' && w.competitionName !== filterCompetition) {
        return false;
      }
      if (filterStatus !== 'all' && w.publishStatus !== filterStatus) return false;
      if (kw) {
        const hay = [
          w.title,
          w.competitionName,
          w.university,
          w.teamName,
          w.leaderName,
          w.year,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [works, searchKeyword, filterYear, filterCompetition, filterStatus]);

  const openCreateModal = () => {
    setEditingWork(null);
    setFormTitle('');
    setFormYear('2026');
    setFormCompetitionName('');
    setFormUniversity('');
    setFormTeamName('');
    setFormLeaderName('');
    setFormMembersText('');
    setFormAdvisorsText('');
    setFormCoverImage(DEFAULT_WORK_COVER_SVG);
    setFormStatus('published');
    setFormIntroMarkdown(DEFAULT_INTRO_TEMPLATE);
    setModalOpen(true);
  };

  const openEditModal = (work: ExcellentWorkItem) => {
    setEditingWork(work);
    setFormTitle(work.title);
    setFormYear(work.year);
    setFormCompetitionName(work.competitionName);
    setFormUniversity(work.university);
    setFormTeamName(work.teamName);
    setFormLeaderName(work.leaderName);
    setFormMembersText(work.members.join('、'));
    setFormAdvisorsText(work.advisors.join('、'));
    setFormCoverImage(work.coverImage || DEFAULT_WORK_COVER_SVG);
    setFormStatus(work.publishStatus);
    setFormIntroMarkdown(work.introMarkdown || '');
    setModalOpen(true);
  };

  // 在 Markdown 光标处插入片段
  const insertMarkdownAtCursor = (snippet: string) => {
    const el = mdTextareaRef.current;
    if (!el) {
      setFormIntroMarkdown((prev) => `${prev}${prev.endsWith('\n') ? '' : '\n'}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? formIntroMarkdown.length;
    const end = el.selectionEnd ?? formIntroMarkdown.length;
    const nextValue =
      formIntroMarkdown.slice(0, start) + snippet + formIntroMarkdown.slice(end);
    setFormIntroMarkdown(nextValue);
    requestAnimationFrame(() => {
      if (mdTextareaRef.current) {
        mdTextareaRef.current.focus();
        const cursor = start + snippet.length;
        mdTextareaRef.current.setSelectionRange(cursor, cursor);
      }
    });
  };

  const wrapSelectionWithMarkdown = (prefix: string, suffix: string, fallback: string) => {
    const el = mdTextareaRef.current;
    if (!el) {
      insertMarkdownAtCursor(`${prefix}${fallback}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = formIntroMarkdown.slice(start, end) || fallback;
    const inserted = `${prefix}${selected}${suffix}`;
    const nextValue =
      formIntroMarkdown.slice(0, start) + inserted + formIntroMarkdown.slice(end);
    setFormIntroMarkdown(nextValue);
    requestAnimationFrame(() => {
      if (mdTextareaRef.current) {
        mdTextareaRef.current.focus();
        mdTextareaRef.current.setSelectionRange(
          start + prefix.length,
          start + prefix.length + selected.length
        );
      }
    });
  };

  const handleUploadCoverImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormCoverImage(reader.result);
        notify('作品封面图片已上传');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUploadMdImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const altName = file.name.replace(/\.[^.]+$/, '') || '作品配图';
        insertMarkdownAtCursor(`\n![${altName}](${reader.result})\n`);
        notify(`已插入图片：${file.name}`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUploadMdVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    insertMarkdownAtCursor(`\n::video[${file.name}](${blobUrl})\n`);
    notify(`已插入视频：${file.name}`);
    e.target.value = '';
  };

  const handleUploadMdAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeLabel = formatFileSizeLabel(file.size);
    const reader = new FileReader();
    reader.onload = () => {
      const url =
        typeof reader.result === 'string'
          ? reader.result
          : URL.createObjectURL(file);
      insertMarkdownAtCursor(`\n::attachment[${file.name}|${sizeLabel}](${url})\n`);
      notify(`已上传附件：${file.name}`);
    };
    reader.onerror = () => {
      const url = URL.createObjectURL(file);
      insertMarkdownAtCursor(`\n::attachment[${file.name}|${sizeLabel}](${url})\n`);
      notify(`已上传附件：${file.name}`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // 编辑区与预览区双向同步滚动
  const handleSyncScroll = (source: 'editor' | 'preview') => {
    if (isSyncingScrollRef.current && isSyncingScrollRef.current !== source) {
      return;
    }
    const editorEl = mdTextareaRef.current;
    const previewEl = mdPreviewRef.current;
    if (!editorEl || !previewEl) return;

    const fromEl = source === 'editor' ? editorEl : previewEl;
    const toEl = source === 'editor' ? previewEl : editorEl;
    const maxScroll = fromEl.scrollHeight - fromEl.clientHeight;
    if (maxScroll <= 0) return;
    const ratio = fromEl.scrollTop / maxScroll;
    const targetMax = toEl.scrollHeight - toEl.clientHeight;
    isSyncingScrollRef.current = source;
    toEl.scrollTop = ratio * targetMax;
    requestAnimationFrame(() => {
      isSyncingScrollRef.current = null;
    });
  };

  const handleSaveWork = () => {
    if (
      !formTitle.trim() ||
      !formYear.trim() ||
      !formCompetitionName.trim() ||
      !formUniversity.trim() ||
      !formTeamName.trim() ||
      !formLeaderName.trim()
    ) {
      notify('请完整填写作品名称、年份、赛事名称、参赛高校、团队名称和队长');
      return;
    }

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
      now.getHours()
    )}:${pad(now.getMinutes())}`;

    const parsedMembers = formMembersText
      .split(/[,，、\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedAdvisors = formAdvisorsText
      .split(/[,，、]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const nextRecord: ExcellentWorkItem = {
      id: editingWork ? editingWork.id : `ew-${Date.now()}`,
      title: formTitle.trim(),
      year: formYear.trim(),
      competitionName: formCompetitionName.trim(),
      university: formUniversity.trim(),
      teamName: formTeamName.trim(),
      leaderName: formLeaderName.trim(),
      members: parsedMembers.length > 0 ? parsedMembers : [formLeaderName.trim()],
      advisors: parsedAdvisors,
      coverImage: formCoverImage || DEFAULT_WORK_COVER_SVG,
      publishStatus: formStatus,
      updatedAt: nowStr,
      viewsCount: editingWork ? editingWork.viewsCount : 120,
      introMarkdown: formIntroMarkdown.trim() || DEFAULT_INTRO_TEMPLATE,
    };

    if (editingWork) {
      onChangeWorks((prev) =>
        prev.map((item) => (item.id === editingWork.id ? nextRecord : item))
      );
      onAddAuditLog?.({
        operator: effectiveOperatorName,
        ip: '10.28.104.22',
        location: '优秀作品管理',
        device: 'Web 管理端',
        action: '更新优秀作品档案',
        result: '成功',
        detail: `已更新优秀作品《${nextRecord.title}》（${nextRecord.year} · ${nextRecord.competitionName}）`,
      });
      notify(`已保存对《${nextRecord.title}》的修改`);
    } else {
      onChangeWorks((prev) => [nextRecord, ...prev]);
      onAddAuditLog?.({
        operator: effectiveOperatorName,
        ip: '10.28.104.22',
        location: '优秀作品管理',
        device: 'Web 管理端',
        action: '录入优秀作品',
        result: '成功',
        detail: `新增优秀作品《${nextRecord.title}》（${nextRecord.year} · ${nextRecord.competitionName}）`,
      });
      notify(`已录入作品《${nextRecord.title}》`);
    }
    setModalOpen(false);
  };

  const handleTogglePublish = (work: ExcellentWorkItem) => {
    const nextStatus = work.publishStatus === 'published' ? 'draft' : 'published';
    onChangeWorks((prev) =>
      prev.map((w) => (w.id === work.id ? { ...w, publishStatus: nextStatus } : w))
    );
    notify(
      nextStatus === 'published'
        ? `已将《${work.title}》发布至前台展示`
        : `已将《${work.title}》撤回为未发布状态`
    );
  };

  const handleDelete = (work: ExcellentWorkItem) => {
    onChangeWorks((prev) => prev.filter((w) => w.id !== work.id));
    notify(`已删除作品记录《${work.title}》`);
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xl flex items-center gap-2 border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 顶部标题与操作按钮 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            优秀作品管理
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            维护平台展示的历届优秀作品档案，支持 Markdown 富媒体编辑与同步实时预览。
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>录入作品</span>
        </button>
      </div>

      {/* 筛选栏 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-4 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="搜索作品名称 / 赛事名称 / 高校 / 团队 / 队长..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            />
          </div>
          <div className="lg:col-span-2">
            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部年份</option>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y} 年
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-4">
            <select
              value={filterCompetition}
              onChange={(e) => setFilterCompetition(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部赛事名称</option>
              {competitionOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as 'all' | 'published' | 'draft')
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部状态</option>
              <option value="published">已发布</option>
              <option value="draft">未发布</option>
            </select>
          </div>
        </div>
      </div>

      {/* 数据表格 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">作品封面与名称</th>
                <th className="py-3.5 px-4 whitespace-nowrap">年份</th>
                <th className="py-3.5 px-4">赛事名称</th>
                <th className="py-3.5 px-4">高校与团队</th>
                <th className="py-3.5 px-4 whitespace-nowrap">状态</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredWorks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    暂无匹配的优秀作品记录
                  </td>
                </tr>
              ) : (
                filteredWorks.map((work) => (
                  <tr
                    key={work.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3.5 px-4 max-w-[300px]">
                      <div className="flex items-center gap-3">
                        <img
                          src={work.coverImage}
                          alt={work.title}
                          className="w-16 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 line-clamp-2">
                            {work.title}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 font-mono-num">
                            浏览 {work.viewsCount.toLocaleString()} · 更新 {work.updatedAt}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono-num font-bold text-slate-700">
                        {work.year}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-[240px]">
                      <div className="font-semibold text-slate-800 line-clamp-2">
                        {work.competitionName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{work.university}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {work.teamName} · {work.leaderName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {work.publishStatus === 'published' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          已发布
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-bold">
                          未发布
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(work)}
                          className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>编辑</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(work)}
                          className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                            work.publishStatus === 'published'
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {work.publishStatus === 'published' ? '下架' : '发布'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(work)}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                          title="删除作品"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 新增 / 编辑作品弹窗 */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* 弹窗头部 */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80 shrink-0">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {editingWork ? '编辑优秀作品' : '录入作品'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  配置基础信息与团队成员，并在下方 Markdown 编辑器中撰写作品介绍（支持图片、视频及附件上传与同步实时预览）
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 弹窗滚动体 */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* 一、基础信息与团队配置 */}
              <div className="space-y-4">
                <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
                  <span className="w-1 h-4 rounded-full bg-[#0284C7]" />
                  <span>一、基础信息与团队配置</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 lg:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      作品名称 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="请输入完整的获奖/优秀作品标题"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      年份 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      list="ew-year-list"
                      value={formYear}
                      onChange={(e) => setFormYear(e.target.value)}
                      placeholder="如：2026"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none font-mono-num"
                    />
                    <datalist id="ew-year-list">
                      {['2026', '2025', '2024', '2023', '2022', '2021', '2020'].map(
                        (yr) => (
                          <option key={yr} value={yr} />
                        )
                      )}
                    </datalist>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      赛事名称 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formCompetitionName}
                      onChange={(e) => setFormCompetitionName(e.target.value)}
                      placeholder="如：2026“XX杯”生成式大模型红蓝对抗与内生安全创新赛"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      参赛高校 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formUniversity}
                      onChange={(e) => setFormUniversity(e.target.value)}
                      placeholder="如：清华大学"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      团队名称 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formTeamName}
                      onChange={(e) => setFormTeamName(e.target.value)}
                      placeholder="如：水木星盾战队"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      队长 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formLeaderName}
                      onChange={(e) => setFormLeaderName(e.target.value)}
                      placeholder="请输入队长姓名"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      团队成员（逗号分隔）
                    </label>
                    <input
                      type="text"
                      value={formMembersText}
                      onChange={(e) => setFormMembersText(e.target.value)}
                      placeholder="陈明轩、林致远、周语桐"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      指导教师（逗号分隔）
                    </label>
                    <input
                      type="text"
                      value={formAdvisorsText}
                      onChange={(e) => setFormAdvisorsText(e.target.value)}
                      placeholder="张立群 教授、赵文博 副教授"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      发布状态
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) =>
                        setFormStatus(e.target.value as 'published' | 'draft')
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
                    >
                      <option value="published">立即发布到前台展示</option>
                      <option value="draft">未发布</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      作品封面配图（支持本地上传图片）
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <img
                        src={formCoverImage}
                        alt="封面预览"
                        className="w-28 h-16 rounded-lg object-cover border border-slate-200"
                      />
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadCoverImage}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>上传本地封面图</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 二、作品介绍（带同步预览的 Markdown 编辑器） */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                    <span className="w-1 h-4 rounded-full bg-[#0284C7]" />
                    <span>二、作品介绍</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Markdown 编辑与右侧实时同步预览 · 支持插入图片、视频与附件
                  </span>
                </div>

                {/* 编辑器容器 */}
                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-2xs">
                  {/* 顶部快捷工具栏 */}
                  <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => insertMarkdownAtCursor('\n## 二级标题\n')}
                        className="px-2 py-1 rounded hover:bg-slate-200/80 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="插入二级标题"
                      >
                        <Heading2 className="w-3.5 h-3.5" />
                        <span>H2</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdownAtCursor('\n### 三级标题\n')}
                        className="px-2 py-1 rounded hover:bg-slate-200/80 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="插入三级标题"
                      >
                        <Heading3 className="w-3.5 h-3.5" />
                        <span>H3</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => wrapSelectionWithMarkdown('**', '**', '加粗文本')}
                        className="px-2 py-1 rounded hover:bg-slate-200/80 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="加粗"
                      >
                        <Bold className="w-3.5 h-3.5" />
                        <span>加粗</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdownAtCursor('\n- 列表要点\n')}
                        className="px-2 py-1 rounded hover:bg-slate-200/80 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="无序列表"
                      >
                        <List className="w-3.5 h-3.5" />
                        <span>列表</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdownAtCursor('\n> 引用说明文字\n')}
                        className="px-2 py-1 rounded hover:bg-slate-200/80 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="引用"
                      >
                        <Quote className="w-3.5 h-3.5" />
                        <span>引用</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertMarkdownAtCursor(
                            '\n```python\n# 在此编写示例代码\nprint("Hello Security")\n```\n'
                          )
                        }
                        className="px-2 py-1 rounded hover:bg-slate-200/80 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="代码块"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>代码块</span>
                      </button>
                    </div>

                    {/* 富媒体上传按钮：图片 / 视频 / 附件 */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        ref={mdImageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadMdImage}
                        className="hidden"
                      />
                      <input
                        ref={mdVideoInputRef}
                        type="file"
                        accept="video/mp4,video/webm,video/*"
                        onChange={handleUploadMdVideo}
                        className="hidden"
                      />
                      <input
                        ref={mdAttachmentInputRef}
                        type="file"
                        accept=".pdf,.zip,.rar,.tar,.gz,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.json"
                        onChange={handleUploadMdAttachment}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => mdImageInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-300 hover:text-[#0284C7] text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <ImagePlus className="w-3.5 h-3.5 text-[#0284C7]" />
                        <span>上传图片</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => mdVideoInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-300 hover:text-[#0284C7] text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Film className="w-3.5 h-3.5 text-[#0284C7]" />
                        <span>上传视频</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => mdAttachmentInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-300 hover:text-[#0284C7] text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-[#0284C7]" />
                        <span>上传附件</span>
                      </button>
                    </div>
                  </div>

                  {/* 左右双栏：Markdown 编辑区 + 实时同步预览区 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                    {/* 左侧 Markdown 原文输入 */}
                    <div className="flex flex-col">
                      <div className="px-3.5 py-1.5 bg-slate-50/70 border-b border-slate-100 text-[11px] font-bold text-slate-500 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          <span>Markdown 编辑区</span>
                        </span>
                        <span className="font-mono-num text-[10px] text-slate-400">
                          {formIntroMarkdown.length} 字符
                        </span>
                      </div>
                      <textarea
                        ref={mdTextareaRef}
                        value={formIntroMarkdown}
                        onChange={(e) => setFormIntroMarkdown(e.target.value)}
                        onScroll={() => handleSyncScroll('editor')}
                        rows={16}
                        placeholder="请输入 Markdown 格式的作品介绍，支持上传图片、视频与附件..."
                        className="w-full h-[380px] p-4 font-mono text-xs leading-6 text-slate-800 bg-white focus:outline-none resize-none"
                      />
                    </div>

                    {/* 右侧实时同步预览 */}
                    <div className="flex flex-col bg-slate-50/30">
                      <div className="px-3.5 py-1.5 bg-slate-50/70 border-b border-slate-100 text-[11px] font-bold text-[#0369A1] flex items-center justify-between">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          <span>同步实时预览</span>
                        </span>
                        <span className="text-[10px] text-slate-400">
                          与前台详情页展示效果一致
                        </span>
                      </div>
                      <div
                        ref={mdPreviewRef}
                        onScroll={() => handleSyncScroll('preview')}
                        className="h-[380px] p-4 overflow-y-auto bg-white"
                      >
                        <ExcellentWorkMarkdownRenderer markdown={formIntroMarkdown} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 弹窗底部操作栏 */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/80 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveWork}
                className="px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                {editingWork ? '保存修改' : '保存作品'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
