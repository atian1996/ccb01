import React, { useMemo, useState, useEffect } from 'react';
import {
  History,
  X,
  Eye,
  GitCompare,
  RotateCcw,
  FileText,
  Image as ImageIcon,
  Video,
  Paperclip,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  compareContentVersions,
  getCurrentPublishedVersion,
  type ContentVersionRecord,
  type ContentVersionStatus,
  type VersionChangeType,
} from '../data/contentVersionData';

const VERSION_STATUS_META: Record<
  ContentVersionStatus,
  { label: string; className: string; icon: React.ReactNode }
> = {
  published: {
    label: '已发布',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <CheckCircle2 className="w-3 h-3" />,
  },
  history: {
    label: '历史版本',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: <History className="w-3 h-3" />,
  },
  pending: {
    label: '待发布',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: <Clock className="w-3 h-3" />,
  },
};

const CHANGE_BADGE_STYLE: Record<VersionChangeType, string> = {
  新增: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  删除: 'bg-red-50 text-red-700 border-red-200',
  替换: 'bg-amber-50 text-amber-700 border-amber-200',
  未变: 'bg-slate-100 text-slate-500 border-slate-200',
};

interface ContentVersionManagerProps {
  isOpen: boolean;
  contentTitle: string;
  versions: ContentVersionRecord[];
  onClose: () => void;
  /** 确认将某个历史版本恢复为待发布稿后回调（父组件生成待发布稿并打开编辑页） */
  onConfirmRestoreToDraft: (targetVersion: ContentVersionRecord) => void;
  /** 可选自定义正文渲染器 */
  renderBody?: (body: string) => React.ReactNode;
}

export const ContentVersionModals: React.FC<ContentVersionManagerProps> = ({
  isOpen,
  contentTitle,
  versions,
  onClose,
  onConfirmRestoreToDraft,
  renderBody,
}) => {
  const sortedVersions = useMemo(
    () => [...versions].sort((a, b) => b.versionNumber - a.versionNumber),
    [versions]
  );
  const currentLive = useMemo(
    () => getCurrentPublishedVersion(sortedVersions),
    [sortedVersions]
  );

  const [viewingVersion, setViewingVersion] = useState<ContentVersionRecord | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [leftVersionId, setLeftVersionId] = useState('');
  const [rightVersionId, setRightVersionId] = useState('');
  const [restoreTarget, setRestoreTarget] = useState<ContentVersionRecord | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setViewingVersion(null);
      setCompareOpen(false);
      setRestoreTarget(null);
    }
  }, [isOpen]);

  const openCompareModal = (anchorVersion?: ContentVersionRecord) => {
    if (sortedVersions.length === 0) return;
    // 默认：左侧上一版，右侧当前版（或选中版）
    const right = anchorVersion || currentLive || sortedVersions[0];
    const rightIdx = sortedVersions.findIndex((v) => v.id === right.id);
    const left =
      sortedVersions[rightIdx + 1] ||
      sortedVersions.find((v) => v.id !== right.id) ||
      right;
    setLeftVersionId(left.id);
    setRightVersionId(right.id);
    setCompareOpen(true);
  };

  const leftVer = sortedVersions.find((v) => v.id === leftVersionId) || sortedVersions[0];
  const rightVer = sortedVersions.find((v) => v.id === rightVersionId) || sortedVersions[0];

  const comparison = useMemo(() => {
    if (!leftVer || !rightVer) return null;
    return compareContentVersions(leftVer, rightVer);
  }, [leftVer, rightVer]);

  if (!isOpen) return null;

  return (
    <>
      {/* ==================== 1. 版本记录弹窗 ==================== */}
      <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
          <div className="px-6 py-4 bg-gradient-to-r from-[#0284C7] to-[#0369A1] text-white flex items-center justify-between shrink-0 gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <History className="w-4 h-4 shrink-0" />
                <span>版本记录</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-sky-100">
                <span className="truncate max-w-xl" title={contentTitle}>
                  内容标题：<strong className="text-white">{contentTitle}</strong>
                </span>
                <span className="px-2 py-0.5 rounded bg-white/15 border border-white/25 font-mono font-bold text-white shrink-0">
                  当前线上版本号：{currentLive ? currentLive.versionCode : '暂无线上版本'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer shrink-0"
              title="关闭"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto flex-1 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                共 <strong className="text-slate-800 font-mono-num">{sortedVersions.length}</strong> 条版本记录。每次发布生成一个已发布版本，线上仅保留一个当前已发布版本；编辑已发布内容将生成待发布稿。
              </span>
              {sortedVersions.length >= 2 && (
                <button
                  type="button"
                  onClick={() => openCompareModal()}
                  className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  <span>版本对比（当前版 vs 上一版）</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs min-w-[920px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="px-3.5 py-3 whitespace-nowrap">版本号</th>
                    <th className="px-3.5 py-3 min-w-[200px]">标题</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">状态</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">发布人</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">发布时间</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">版本来源</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">恢复自版本</th>
                    <th className="px-3.5 py-3 whitespace-nowrap text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {sortedVersions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        暂无版本记录
                      </td>
                    </tr>
                  ) : (
                    sortedVersions.map((ver) => {
                      const st = VERSION_STATUS_META[ver.status];
                      return (
                        <tr key={ver.id} className="hover:bg-sky-50/35 transition-colors">
                          <td className="px-3.5 py-3 font-mono font-extrabold text-[#0369A1] whitespace-nowrap">
                            {ver.versionCode}
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="font-semibold text-slate-800 line-clamp-1" title={ver.title}>
                              {ver.title}
                            </div>
                          </td>
                          <td className="px-3.5 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold text-[11px] ${st.className}`}
                            >
                              {st.icon}
                              {st.label}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                            {ver.publisher}
                          </td>
                          <td className="px-3.5 py-3 font-mono-num text-slate-500 whitespace-nowrap">
                            {ver.publishedAt || '—'}
                          </td>
                          <td className="px-3.5 py-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                ver.source === 'history_restore'
                                  ? 'bg-violet-50 text-violet-700 border-violet-200'
                                  : 'bg-slate-50 text-slate-600 border-slate-200'
                              }`}
                            >
                              {ver.source === 'history_restore' ? '历史恢复' : '正常编辑'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 font-mono text-slate-600 whitespace-nowrap">
                            {ver.restoredFromVersion || '—'}
                          </td>
                          <td className="px-3.5 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingVersion(ver)}
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3 h-3 text-[#0284C7]" />
                                查看
                              </button>
                              <button
                                type="button"
                                disabled={sortedVersions.length < 2}
                                onClick={() => openCompareModal(ver)}
                                className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 hover:bg-sky-100 disabled:opacity-40 text-[#0284C7] font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <GitCompare className="w-3 h-3" />
                                对比
                              </button>
                              <button
                                type="button"
                                onClick={() => setRestoreTarget(ver)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                恢复为待发布稿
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

          <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
            >
              关闭
            </button>
          </div>
        </div>
      </div>

      {/* ==================== 2. 查看版本快照弹窗 ==================== */}
      {viewingVersion && (
        <div className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[86vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <FileText className="w-4 h-4 text-sky-400" />
                <span>版本快照详情 · {viewingVersion.versionCode}</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-white/15 border border-white/25">
                  {VERSION_STATUS_META[viewingVersion.status].label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingVersion(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="sm:col-span-2">
                  <span className="text-slate-400">标题：</span>
                  <span className="font-extrabold text-slate-900">{viewingVersion.title}</span>
                </div>
                <div>
                  <span className="text-slate-400">发布人：</span>
                  <span className="font-semibold text-slate-800">{viewingVersion.publisher}</span>
                </div>
                <div>
                  <span className="text-slate-400">发布时间：</span>
                  <span className="font-mono-num text-slate-700">{viewingVersion.publishedAt || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400">版本来源：</span>
                  <span className="font-semibold text-slate-800">
                    {viewingVersion.source === 'history_restore' ? '历史恢复' : '正常编辑'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">恢复自版本：</span>
                  <span className="font-mono text-slate-700">
                    {viewingVersion.restoredFromVersion || '—'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-extrabold text-slate-800">正文内容</div>
                <div className="p-4 rounded-xl border border-slate-200 bg-white max-h-72 overflow-y-auto leading-relaxed">
                  {renderBody ? (
                    renderBody(viewingVersion.body)
                  ) : (
                    <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700">
                      {viewingVersion.body || '（无正文内容）'}
                    </pre>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-700 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#0284C7]" />
                    图片引用（{viewingVersion.imageRefs.length}）
                  </div>
                  {viewingVersion.imageRefs.length === 0 ? (
                    <div className="text-slate-400">无</div>
                  ) : (
                    <ul className="space-y-1 text-[11px] text-slate-600 list-disc pl-4 break-all">
                      {viewingVersion.imageRefs.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-[#0284C7]" />
                    视频引用（{viewingVersion.videoRefs.length}）
                  </div>
                  {viewingVersion.videoRefs.length === 0 ? (
                    <div className="text-slate-400">无</div>
                  ) : (
                    <ul className="space-y-1 text-[11px] text-slate-600 list-disc pl-4 break-all">
                      {viewingVersion.videoRefs.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-[#0284C7]" />
                    附件引用（{viewingVersion.attachmentRefs.length}）
                  </div>
                  {viewingVersion.attachmentRefs.length === 0 ? (
                    <div className="text-slate-400">无</div>
                  ) : (
                    <ul className="space-y-1 text-[11px] text-slate-600 list-disc pl-4 break-all">
                      {viewingVersion.attachmentRefs.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const v = viewingVersion;
                  setViewingVersion(null);
                  setRestoreTarget(v);
                }}
                className="px-4 py-1.5 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-xs font-bold text-amber-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                恢复为待发布稿
              </button>
              <button
                type="button"
                onClick={() => setViewingVersion(null)}
                className="px-4 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3. 版本对比弹窗 ==================== */}
      {compareOpen && comparison && leftVer && rightVer && (
        <div className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-slate-800 to-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <GitCompare className="w-4 h-4 text-sky-400" />
                <span>版本对比 · {contentTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
              {/* 左右两栏版本选择 */}
              <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="md:col-span-5 space-y-1">
                  <label className="block text-[11px] font-bold text-slate-500">
                    基准版本（原版本 / 上一版）
                  </label>
                  <select
                    value={leftVersionId}
                    onChange={(e) => setLeftVersionId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 font-bold text-slate-800 outline-none focus:border-[#0284C7]"
                  >
                    {sortedVersions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.versionCode}（{VERSION_STATUS_META[v.status].label} · {v.publishedAt || '待发布'}）
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-1 flex justify-center text-slate-400">
                  <ArrowRight className="w-5 h-5" />
                </div>
                <div className="md:col-span-5 space-y-1">
                  <label className="block text-[11px] font-bold text-slate-500">
                    目标版本（新版本 / 当前版）
                  </label>
                  <select
                    value={rightVersionId}
                    onChange={(e) => setRightVersionId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#0284C7] font-bold text-[#0369A1] outline-none"
                  >
                    {sortedVersions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.versionCode}（{VERSION_STATUS_META[v.status].label} · {v.publishedAt || '待发布'}）
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 上方字段级对比表 */}
              <div className="space-y-2">
                <h4 className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#0284C7]" />
                  字段级对比表（正文仅展示有变化/无变化及差异摘要）
                </h4>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="px-4 py-2.5 whitespace-nowrap">字段</th>
                        <th className="px-4 py-2.5 whitespace-nowrap">变化标签</th>
                        <th className="px-4 py-2.5 min-w-[160px]">{leftVer.versionCode}（原）</th>
                        <th className="px-4 py-2.5 min-w-[160px]">{rightVer.versionCode}（新）</th>
                        <th className="px-4 py-2.5 min-w-[200px]">差异摘要</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {comparison.fieldRows.map((row) => (
                        <tr key={row.field}>
                          <td className="px-4 py-3 font-extrabold text-slate-800 whitespace-nowrap">
                            {row.field}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded border font-bold text-[11px] ${CHANGE_BADGE_STYLE[row.changeType]}`}
                            >
                              {row.changeType}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600 break-words">
                            {row.oldSummary}
                          </td>
                          <td className="px-4 py-3 text-slate-800 font-medium break-words">
                            {row.newSummary}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {row.detailText}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 图片 / 视频 / 附件引用明细 */}
              <div className="space-y-2">
                <h4 className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#0284C7]" />
                  图片 / 视频 / 附件引用对比明细
                </h4>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="px-4 py-2.5 whitespace-nowrap">引用类型</th>
                        <th className="px-4 py-2.5 min-w-[220px]">原引用（{leftVer.versionCode}）</th>
                        <th className="px-4 py-2.5 min-w-[220px]">新引用（{rightVer.versionCode}）</th>
                        <th className="px-4 py-2.5 whitespace-nowrap">变化类型</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {comparison.mediaRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-400">
                            两个版本均未包含图片、视频或附件引用
                          </td>
                        </tr>
                      ) : (
                        comparison.mediaRows.map((m, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-2.5 whitespace-nowrap font-bold text-slate-700">
                              {m.mediaType}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600 break-all">
                              {m.oldRef}
                            </td>
                            <td className="px-4 py-2.5 text-slate-800 break-all">
                              {m.newRef}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded border font-bold text-[11px] ${CHANGE_BADGE_STYLE[m.changeType]}`}
                              >
                                {m.changeType}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                关闭对比
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 4. 恢复确认弹窗 ==================== */}
      {restoreTarget && (
        <div className="fixed inset-0 z-[90] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-slate-900">确认恢复历史版本？</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  将把 <strong className="font-mono text-slate-900">{restoreTarget.versionCode}</strong> 恢复为待发布稿，不会直接更新线上内容。
                </p>
                <p className="text-[11px] text-slate-400">
                  确认后将生成待发布稿并跳转至编辑页（顶部提示“恢复自{restoreTarget.versionCode}”），需经过正常编辑与发布确认后才会替换线上版本。
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRestoreTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = restoreTarget;
                  setRestoreTarget(null);
                  onClose();
                  onConfirmRestoreToDraft(target);
                }}
                className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-xs font-bold text-white cursor-pointer"
              >
                确认恢复为待发布稿
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
