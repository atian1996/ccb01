import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  FileDiff,
  Paperclip,
} from 'lucide-react';
import type {
  WorksAttachmentSlot,
  WorksVersionAttachmentSnapshot,
  WorksVersionRecord,
} from '../data/worksCompetitionData';

const SLOT_LABELS: Record<WorksAttachmentSlot, string> = {
  techDoc: '技术方案文档',
  demoVideo: '演示视频',
  codePackage: '代码包',
  supplement: '其他补充材料',
  finalSupplement: '决赛补充材料',
};

const SLOT_ORDER: WorksAttachmentSlot[] = [
  'techDoc',
  'demoVideo',
  'codePackage',
  'supplement',
  'finalSupplement',
];

type FieldDiffStatus = 'added' | 'modified' | 'unchanged';
type SlotDiffStatus = 'added' | 'replaced' | 'removed' | 'unchanged';

function renderFieldStatusBadge(status: FieldDiffStatus) {
  if (status === 'added') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold whitespace-nowrap">
        新增
      </span>
    );
  }
  if (status === 'modified') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold whitespace-nowrap">
        修改
      </span>
    );
  }
  return (
    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 text-[10px] font-semibold whitespace-nowrap">
      未变
    </span>
  );
}

function renderSlotStatusBadge(status: SlotDiffStatus) {
  if (status === 'added') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold whitespace-nowrap">
        新增
      </span>
    );
  }
  if (status === 'replaced') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-sky-50 text-[#0369A1] border border-sky-200 text-[10px] font-bold whitespace-nowrap">
        替换
      </span>
    );
  }
  if (status === 'removed') {
    return (
      <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold whitespace-nowrap">
        删除
      </span>
    );
  }
  return (
    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 text-[10px] font-semibold whitespace-nowrap">
      未变
    </span>
  );
}

function inferSlotFromFileName(name: string): WorksAttachmentSlot {
  const lower = name.toLowerCase();
  if (/\.(mp4|mov|mkv|avi|webm)$/.test(lower)) return 'demoVideo';
  if (/\.(zip|rar|7z|tar\.gz|tar|gz)$/.test(lower)) return 'codePackage';
  if (/(补充|ppt|pptx|佐证|软著|专利|报告|答辩)/.test(lower)) return 'supplement';
  return 'techDoc';
}

function getVersionAttachmentSnapshots(
  ver: WorksVersionRecord
): WorksVersionAttachmentSnapshot[] {
  if (ver.attachmentItems && ver.attachmentItems.length > 0) {
    return ver.attachmentItems;
  }
  return (ver.attachmentNames || []).map((name) => ({
    slot: inferSlotFromFileName(name),
    name,
    sizeLabel: '',
  }));
}

function formatSlotFilesText(files: WorksVersionAttachmentSnapshot[]): string {
  if (files.length === 0) return '（无）';
  return files
    .map((f) => (f.sizeLabel ? `${f.name}（${f.sizeLabel}）` : f.name))
    .join('；');
}

function computeSlotSignature(files: WorksVersionAttachmentSnapshot[]): string {
  return files
    .map((f) => `${f.name}|${f.sizeLabel || ''}`)
    .sort()
    .join('||');
}

interface WorksVersionHistoryViewProps {
  versions: WorksVersionRecord[];
  /** 盲审模式：脱敏操作人与驳回人真实姓名，保留结构化字段差异、附件替换及驳回原因 */
  blindMode?: boolean;
  /** 可选兜底驳回原因（当旧数据未在 version 上单独记录 previousRejectInfo 时辅助展示） */
  fallbackRejectReason?: string;
  emptyText?: string;
}

export const WorksVersionHistoryView: React.FC<WorksVersionHistoryViewProps> = ({
  versions,
  blindMode = false,
  fallbackRejectReason,
  emptyText = '当前队伍尚未正式提交作品审核，暂未生成提交编号与版本记录。',
}) => {
  if (!versions || versions.length === 0) {
    return (
      <div className="py-10 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-xs">
        {emptyText}
      </div>
    );
  }

  // Chronological indices for adjacent diffing, displayed newest first
  const ordered = versions
    .map((ver, chronologicalIdx) => ({
      ver,
      prev: chronologicalIdx > 0 ? versions[chronologicalIdx - 1] : null,
      isLatest: chronologicalIdx === versions.length - 1,
    }))
    .reverse();

  return (
    <div className="space-y-4">
      {ordered.map(({ ver, prev, isLatest }, displayIdx) => {
        const prevReject = ver.previousRejectInfo;
        const showRejectBanner =
          Boolean(prevReject?.reason) ||
          (ver.actionType === 'resubmit_after_reject' && Boolean(fallbackRejectReason));

        const fieldRows: {
          label: string;
          oldVal: string;
          newVal: string;
          status: FieldDiffStatus;
        }[] = prev
          ? [
              { label: '作品名称', oldVal: (prev.workTitle || '').trim(), newVal: (ver.workTitle || '').trim() },
              { label: '作品简介', oldVal: (prev.workSummary || '').trim(), newVal: (ver.workSummary || '').trim() },
              { label: '核心创新点', oldVal: (prev.workInnovation || '').trim(), newVal: (ver.workInnovation || '').trim() },
              ...((prev.trackLabel || ver.trackLabel)
                ? [
                    {
                      label: '赛道 / 方向',
                      oldVal: (prev.trackLabel || '').trim(),
                      newVal: (ver.trackLabel || '').trim(),
                    },
                  ]
                : []),
            ].map((row) => {
              let status: FieldDiffStatus = 'unchanged';
              if (!row.oldVal && row.newVal) status = 'added';
              else if (row.oldVal !== row.newVal) status = 'modified';
              return { ...row, status };
            })
          : [];

        const prevAtts = prev ? getVersionAttachmentSnapshots(prev) : [];
        const currAtts = getVersionAttachmentSnapshots(ver);

        const slotDiffs = SLOT_ORDER.map((slot) => {
          const oldFiles = prevAtts.filter((a) => a.slot === slot);
          const newFiles = currAtts.filter((a) => a.slot === slot);
          if (oldFiles.length === 0 && newFiles.length === 0) return null;
          let status: SlotDiffStatus = 'unchanged';
          if (!prev) {
            status = 'added';
          } else if (oldFiles.length === 0 && newFiles.length > 0) {
            status = 'added';
          } else if (oldFiles.length > 0 && newFiles.length === 0) {
            status = 'removed';
          } else if (computeSlotSignature(oldFiles) !== computeSlotSignature(newFiles)) {
            status = 'replaced';
          }
          return {
            slot,
            label: SLOT_LABELS[slot],
            oldFiles,
            newFiles,
            status,
          };
        }).filter((x): x is NonNullable<typeof x> => x !== null);

        const changedFieldsCount = fieldRows.filter((r) => r.status !== 'unchanged').length;
        const changedSlotsCount = prev
          ? slotDiffs.filter((s) => s.status !== 'unchanged').length
          : slotDiffs.length;

        return (
          <div
            key={`${ver.version}-${ver.submittedAt}-${displayIdx}`}
            className={`p-4 rounded-xl border space-y-3 text-xs ${
              isLatest
                ? 'bg-sky-50/50 border-sky-200'
                : 'bg-slate-50/70 border-slate-200'
            }`}
          >
            {/* 版本头部 */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white font-mono-num font-extrabold text-[11px]">
                  {ver.version}
                </span>
                {isLatest && (
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10px]">
                    最新版本
                  </span>
                )}
                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-bold text-[11px]">
                  {ver.actionLabel || '作品提交'}
                </span>
                {!blindMode && ver.operatorName && (
                  <span className="text-slate-500">
                    提交人：<strong className="text-slate-800">{ver.operatorName}</strong>
                  </span>
                )}
                {blindMode && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold">
                    盲审脱敏
                  </span>
                )}
                {prev && (
                  <span className="text-[11px] text-slate-500">
                    对比 <strong className="font-mono-num text-slate-700">{prev.version}</strong>：
                    文本变更 <strong>{changedFieldsCount}</strong> 项 · 附件变更{' '}
                    <strong>{changedSlotsCount}</strong> 项
                  </span>
                )}
              </div>
              <span className="font-mono-num text-slate-500">{ver.submittedAt}</span>
            </div>

            {/* 凭证编号 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-lg bg-white border border-slate-200/80">
              <div>
                <span className="text-slate-400">作品提交编号：</span>
                <strong className="font-mono-num text-slate-900">
                  {ver.submissionCode || '—'}
                </strong>
              </div>
              <div>
                <span className="text-slate-400">电子回执编号：</span>
                <strong className="font-mono-num text-[#0369A1]">
                  {ver.receiptNo || '—'}
                </strong>
              </div>
            </div>

            {/* 若为驳回后重新提交，高亮附上上一版驳回说明 */}
            {showRejectBanner && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-1 text-red-900">
                <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-red-700">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      上一版（{prev?.version || '上一版'}）驳回说明
                      {prevReject?.stage ? ` · ${prevReject.stage}` : ''}
                    </span>
                  </span>
                  <span className="text-red-700/80 font-normal font-mono-num">
                    {!blindMode && prevReject?.rejectedBy ? `驳回人：${prevReject.rejectedBy} · ` : ''}
                    {prevReject?.rejectedAt || ''}
                  </span>
                </div>
                <div className="text-xs leading-relaxed text-red-800 whitespace-pre-line">
                  {prevReject?.reason || fallbackRejectReason}
                </div>
              </div>
            )}

            {/* 摘要说明 */}
            {ver.summary && (
              <div className="text-[11px] text-slate-600 leading-relaxed">
                {ver.summary}
              </div>
            )}

            {/* 结构化字段变化对比（对比上一版本） */}
            {prev ? (
              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-700 flex items-center gap-1.5">
                  <FileDiff className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>
                    字段变更明细（{prev.version} → {ver.version}）
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {fieldRows.map((row) => (
                    <div
                      key={row.label}
                      className={`px-3 py-2.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-start ${
                        row.status === 'modified'
                          ? 'bg-amber-50/35'
                          : row.status === 'added'
                          ? 'bg-emerald-50/35'
                          : ''
                      }`}
                    >
                      <div className="md:col-span-3 flex items-center gap-1.5 font-bold text-slate-700">
                        <span>{row.label}</span>
                        {renderFieldStatusBadge(row.status)}
                      </div>
                      <div className="md:col-span-9 text-[11px] leading-relaxed">
                        {row.status === 'unchanged' ? (
                          <span className="text-slate-500 line-clamp-2">
                            {row.newVal || '—'}
                          </span>
                        ) : (
                          <div className="flex flex-col sm:flex-row sm:items-start gap-1.5">
                            <span className="text-slate-500 line-through decoration-red-300 sm:max-w-[46%] break-words">
                              {row.oldVal || '（空）'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5 hidden sm:inline" />
                            <span className="font-semibold text-emerald-800 bg-emerald-50/90 border border-emerald-200 rounded px-1.5 py-0.5 sm:max-w-[50%] break-words">
                              {row.newVal || '（空）'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5 text-[11px]">
                <div className="font-extrabold text-slate-700 flex items-center gap-1.5">
                  <FileDiff className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>首次提交作品快照</span>
                </div>
                {ver.workTitle && (
                  <div className="text-slate-700">
                    <span className="text-slate-400">作品名称：</span>
                    <strong className="text-slate-900">{ver.workTitle}</strong>
                  </div>
                )}
                {ver.trackLabel && (
                  <div className="text-slate-700">
                    <span className="text-slate-400">赛道 / 方向：</span>
                    <span>{ver.trackLabel}</span>
                  </div>
                )}
                {ver.workSummary && (
                  <div className="text-slate-600 line-clamp-2">
                    <span className="text-slate-400">作品简介：</span>
                    {ver.workSummary}
                  </div>
                )}
                {ver.workInnovation && (
                  <div className="text-slate-600 line-clamp-2">
                    <span className="text-slate-400">核心创新点：</span>
                    {ver.workInnovation}
                  </div>
                )}
              </div>
            )}

            {/* 附件槽位替换情况 */}
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-700 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>
                    {prev ? '附件替换明细（按槽位对比上一版）' : '首次提交附件清单'}
                  </span>
                </span>
                <span className="font-mono-num text-slate-500 font-semibold">
                  共 {ver.fileCount} 份
                </span>
              </div>
              {slotDiffs.length === 0 ? (
                <div className="px-3 py-2.5 text-[11px] text-slate-400">当次版本无附件</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {slotDiffs.map((sd) => (
                    <div
                      key={sd.slot}
                      className={`px-3 py-2 grid grid-cols-1 md:grid-cols-12 gap-2 items-start text-[11px] ${
                        sd.status === 'replaced'
                          ? 'bg-sky-50/40'
                          : sd.status === 'added'
                          ? 'bg-emerald-50/35'
                          : sd.status === 'removed'
                          ? 'bg-red-50/35'
                          : ''
                      }`}
                    >
                      <div className="md:col-span-3 flex items-center gap-1.5 font-bold text-slate-700">
                        <span>{sd.label}</span>
                        {renderSlotStatusBadge(sd.status)}
                      </div>
                      <div className="md:col-span-9 space-y-1">
                        {!prev || sd.status === 'unchanged' ? (
                          <div className="text-slate-600 break-all">
                            {formatSlotFilesText(sd.newFiles)}
                          </div>
                        ) : (
                          <>
                            {sd.oldFiles.length > 0 && (
                              <div className="text-slate-500 break-all">
                                <span className="text-slate-400 mr-1">原：</span>
                                <span className="line-through decoration-red-300">
                                  {formatSlotFilesText(sd.oldFiles)}
                                </span>
                              </div>
                            )}
                            <div
                              className={`break-all font-semibold ${
                                sd.status === 'removed' ? 'text-red-700' : 'text-emerald-800'
                              }`}
                            >
                              <span className="text-slate-400 font-normal mr-1">新：</span>
                              {formatSlotFilesText(sd.newFiles)}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
