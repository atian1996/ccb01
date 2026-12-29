import React, { useEffect, useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  buildWatermarkPartsFromConfig,
  loadSecurityPolicy,
  type PreviewWatermarkConfig,
} from './AdminSecurityPolicy';
import { formatDateTimeNow } from '../data/worksReviewDownloadData';
import type { DocumentWatermarkContext } from '../utils/attachmentPreview';

export interface UseDynamicWatermarkParams {
  userAccount: string;
  userName: string;
  stageLabel: string;
  workCode: string;
  triggerKey?: string;
}

export interface DynamicWatermarkState {
  openedAt: string;
  watermarkRule: PreviewWatermarkConfig;
  watermarkParts: ReturnType<typeof buildWatermarkPartsFromConfig>;
  watermarkText: string;
  watermarkPhase: number;
  watermarkCtx: DocumentWatermarkContext;
}

export function useDynamicWatermark({
  userAccount,
  userName,
  stageLabel,
  workCode,
  triggerKey,
}: UseDynamicWatermarkParams): DynamicWatermarkState {
  const [openedAt, setOpenedAt] = useState<string>(() => formatDateTimeNow(new Date()));
  const [watermarkPhase, setWatermarkPhase] = useState<number>(0);

  useEffect(() => {
    setOpenedAt(formatDateTimeNow(new Date()));
  }, [triggerKey]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWatermarkPhase((prev) => (prev + 1) % 6);
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  const watermarkRule = useMemo(
    () => loadSecurityPolicy().previewPolicy.watermark,
    [triggerKey, userAccount, workCode]
  );

  const watermarkParts = useMemo(
    () =>
      buildWatermarkPartsFromConfig({
        userAccount,
        openedAt,
        workCode,
        watermark: watermarkRule,
      }),
    [userAccount, openedAt, workCode, watermarkRule]
  );

  const watermarkText = useMemo(
    () => watermarkParts.map((p) => p.value).join(' · '),
    [watermarkParts]
  );

  const watermarkCtx = useMemo<DocumentWatermarkContext>(
    () => ({
      userAccount,
      userName,
      stageLabel,
      workCode,
      openedAt,
      watermarkText,
      watermarkParts: watermarkParts.map((p) => ({
        label: p.label,
        value: p.value,
      })),
    }),
    [userAccount, userName, stageLabel, workCode, openedAt, watermarkText, watermarkParts]
  );

  return {
    openedAt,
    watermarkRule,
    watermarkParts,
    watermarkText,
    watermarkPhase,
    watermarkCtx,
  };
}

export const WatermarkPolicyNoticeBar: React.FC<{
  watermarkParts: { key: string; label: string; value: string }[];
  rightHint?: string;
}> = ({ watermarkParts, rightHint = '请勿截屏、外传评审材料' }) => (
  <div className="px-5 py-2 bg-sky-50 border-b border-sky-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0369A1] shrink-0">
    <div className="flex items-center gap-1.5 font-semibold">
      <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
      {watermarkParts.length > 0 ? (
        <span>
          已启用动态防泄密水印：
          {watermarkParts.map((part, idx) => (
            <React.Fragment key={part.key}>
              {idx > 0 ? ' · ' : ''}
              {part.label}{' '}
              <strong className="font-mono tabular-nums">{part.value}</strong>
            </React.Fragment>
          ))}
        </span>
      ) : (
        <span className="text-slate-600">
          当前安全策略未勾选水印展示字段，已按策略关闭预览水印叠加
        </span>
      )}
    </div>
    <span className="text-slate-500">{rightHint}</span>
  </div>
);

export const DynamicWatermarkOverlay: React.FC<{
  watermarkText: string;
  watermarkPhase: number;
  userName: string;
  stageLabel: string;
  darkSurface?: boolean;
}> = ({ watermarkText, watermarkPhase, userName, stageLabel, darkSurface = false }) => {
  if (!watermarkText) return null;
  const shiftX = (watermarkPhase % 3) * 14;
  const shiftY = Math.floor(watermarkPhase / 3) * 12;
  const tiles = Array.from({ length: 12 }, (_, idx) => idx);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-20 overflow-hidden"
    >
      <div
        className="grid grid-cols-3 gap-x-8 gap-y-12 w-[135%] h-[135%] -ml-[12%] -mt-[10%] transition-transform duration-1000 ease-out"
        style={{
          transform: `translate3d(${shiftX}px, ${shiftY}px, 0) rotate(-22deg)`,
        }}
      >
        {tiles.map((idx) => (
          <div key={idx} className="flex flex-col items-center justify-center">
            <span
              className={`font-mono text-[11px] font-bold tracking-wide whitespace-nowrap ${
                darkSurface ? 'text-sky-100/25' : 'text-slate-800/18'
              }`}
            >
              {watermarkText}
            </span>
            <span
              className={`text-[10px] font-semibold mt-0.5 whitespace-nowrap ${
                darkSurface ? 'text-sky-200/18' : 'text-slate-700/14'
              }`}
            >
              {userName} · {stageLabel}专用预览水印
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export interface WorksPdfPreviewPage {
  pageNo: number;
  chapter: string;
  title: string;
  body: string;
}

export const WORKS_PDF_TOTAL_PAGES = 8;

export function buildWorksPdfPages(params: {
  workTitle: string;
  workCode: string;
  workVersion: string;
  trackLabel: string;
  fileName: string;
  sizeLabel: string;
  workSummary?: string;
  workInnovation?: string;
}): WorksPdfPreviewPage[] {
  const {
    workTitle,
    workCode,
    workVersion,
    trackLabel,
    fileName,
    sizeLabel,
    workSummary,
    workInnovation,
  } = params;

  return [
    {
      pageNo: 1,
      chapter: '封面与作品元数据',
      title: workTitle,
      body: `作品编号：${workCode}\n提交版本：${workVersion}\n所属赛道：${trackLabel}\n附件文件：${fileName}（${sizeLabel}）\n\n注：本技术方案文档已由评审系统按盲审规范完成前置检查。请评审专家重点考察技术路线可行性、核心模块创新性及实验复现完整性。`,
    },
    {
      pageNo: 2,
      chapter: '目录与研究背景',
      title: '一、研究背景与安全痛点分析',
      body: `${
        workSummary ||
        '面向关键基础设施与新型网络智能应用场景，解决传统检测手段误报率高、规则滞后及对抗样本鲁棒性不足的问题。'
      }\n\n目录索引：\n· P1 封面与作品元数据\n· P2 研究背景与痛点分析\n· P3 总体安全架构设计\n· P4 核心技术创新点剖析\n· P5 关键检测引擎与协议实现\n· P6 评测环境搭建与数据集\n· P7 对比实验与消融验证\n· P8 安全合规分析与总结展望`,
    },
    {
      pageNo: 3,
      chapter: '第2章 总体架构',
      title: '二、分层解耦系统架构设计',
      body: `系统总体划分为数据采集与协议解析层、动态特征提取与规则/模型协同推理层、细粒度策略决策与审计存证层。\n\n1. 采集层支持高并发旁路镜像流量与实时系统调用捕获，单节点吞吐可达 10Gbps 以上；\n2. 引擎层内置多级缓存与自适应阈值校准模块，有效压降长尾延迟；\n3. 管控层输出标准化可追溯风险报告与策略联动接口。`,
    },
    {
      pageNo: 4,
      chapter: '第3章 核心创新点',
      title: '三、核心技术创新点详细阐述',
      body: `${
        workInnovation ||
        '1. 提出轻量化跨模态特征融合检测算法，兼顾未知威胁泛化检测能力与毫秒级在线响应；\n2. 构建闭环对抗验证沙箱，实现风险定位到热修复策略生成的自动化联防。'
      }\n\n创新性对比：相较于单点规则引擎，本方案在零日漏洞变体样本上的检出率提升显著，同时保持极低的内存占用开销。`,
    },
    {
      pageNo: 5,
      chapter: '第4章 关键实现',
      title: '四、核心模块算法与工程实现细节',
      body: `核心检测引擎采用多线程流水线架构，将静态结构分析与运行时动态污点追踪解耦调度。\n\n关键工程保障：\n· 内存安全边界防护：对不可信载荷输入实施严格的长度/边界与沙箱隔离校验；\n· 增量热更新机制：策略规则支持毫秒级平滑切换而不中断在线监测会话；\n· 完整日志与审计签名：关键告警均生成不可篡改摘要以供复核。`,
    },
    {
      pageNo: 6,
      chapter: '第5章 实验与评测环境',
      title: '五、基准评测环境、数据集与评价指标',
      body: `实验部署于独立隔离靶场集群（双路服务器 64C/256GB RAM，万兆内网互联），覆盖标准公开安全基准集与自主构造的高对抗复合攻击场景流量。\n\n核心评测指标包括：精确率（Precision）、召回率（Recall）、误报率（FPR）、F1-Score、P99 附加推理时延（ms）以及连续 72 小时压力测试稳定性。`,
    },
    {
      pageNo: 7,
      chapter: '第6章 对比实验结果',
      title: '六、实验对比分析与消融验证',
      body: `实测对比表明：在同等吞吐压力下，本作品原型系统异常拦截准确率达到 99.2%，误报率较主流开源基线下降 62.4%，附加响应时延控制在 8.5ms 以内。\n\n消融实验进一步验证了各核心创新模块对整体精度与抗对抗样本能力的正向贡献。`,
    },
    {
      pageNo: 8,
      chapter: '第7章 结论与展望',
      title: '七、安全性结论与产业应用展望',
      body: `本系统已完成源码打包、容器化一键部署脚本与实机演示验证，支持在政务网、高校科研云及工业互联网边界节点平滑落地。\n\n—— 技术方案文档正文完（第 ${WORKS_PDF_TOTAL_PAGES} 页 / 共 ${WORKS_PDF_TOTAL_PAGES} 页） ——`,
    },
  ];
}

import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  openDocumentPreviewInNewWindow,
  resolveAttachmentExt,
  type PreviewableAttachmentMeta,
} from '../utils/attachmentPreview';

export interface WorksAdminAttachmentPreviewModalProps {
  kind: 'image' | 'video' | 'document';
  mediaUrl?: string;
  meta: PreviewableAttachmentMeta;
  userAccount: string;
  userName: string;
  stageLabel: string;
  onClose: () => void;
  onDownload: (meta: PreviewableAttachmentMeta) => void;
}

export const WorksAdminAttachmentPreviewModal: React.FC<
  WorksAdminAttachmentPreviewModalProps
> = ({
  kind,
  mediaUrl,
  meta,
  userAccount,
  userName,
  stageLabel,
  onClose,
  onDownload,
}) => {
  const [previewZoom, setPreviewZoom] = useState<75 | 100 | 125 | 150>(100);
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [docViewMode, setDocViewMode] = useState<'pages' | 'raw'>('pages');

  const isWorkAttachment = meta.kind === 'work_attachment';
  const workCode = meta.workCode || 'WK-2026-0001';
  const workVersion = meta.workVersion || 'V1.0';
  const ext = resolveAttachmentExt(meta.name, meta.ext);
  const extUpper = (ext || 'FILE').toUpperCase();
  const hasRawPdfFile = Boolean(meta.fileUrl && ext === 'pdf');

  useEffect(() => {
    setPreviewZoom(100);
    setPdfPage(1);
    setDocViewMode('pages');
  }, [meta.name, meta.workCode, kind]);

  const { watermarkParts, watermarkText, watermarkPhase, watermarkCtx } =
    useDynamicWatermark({
      userAccount,
      userName,
      stageLabel,
      workCode,
      triggerKey: `${workCode}-${meta.name}-${kind}`,
    });

  const pdfPages = useMemo(
    () =>
      buildWorksPdfPages({
        workTitle: meta.workTitle || meta.name,
        workCode,
        workVersion,
        trackLabel: meta.propositionDirection || '作品赛赛道',
        fileName: meta.name,
        sizeLabel: meta.sizeLabel || '—',
        workSummary: meta.workSummary,
        workInnovation: meta.workInnovation,
      }),
    [meta, workCode, workVersion]
  );

  const currentPdfPageObj = pdfPages[pdfPage - 1] || pdfPages[0];

  const imageWrapperClass =
    previewZoom === 75
      ? 'max-w-[70%] max-h-[54vh]'
      : previewZoom === 125
      ? 'w-[115%] shrink-0'
      : previewZoom === 150
      ? 'w-[140%] shrink-0'
      : 'max-w-full max-h-[70vh]';

  const imageElClass =
    previewZoom === 125 || previewZoom === 150
      ? 'w-full h-auto object-contain select-none'
      : previewZoom === 75
      ? 'max-w-full max-h-[54vh] object-contain select-none'
      : 'max-w-full max-h-[70vh] object-contain select-none';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* 顶部深色栏 */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {kind === 'image' ? (
              <ImageIcon className="w-4 h-4 text-sky-400 shrink-0" />
            ) : kind === 'document' ? (
              <FileText className="w-4 h-4 text-sky-400 shrink-0" />
            ) : (
              <Video className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <span className="px-2 py-0.5 rounded bg-[#0284C7] text-[10px] font-extrabold tracking-wide shrink-0">
              {extUpper}
            </span>
            <span className="text-xs sm:text-sm font-bold truncate">{meta.name}</span>
            {isWorkAttachment && (
              <span className="text-[11px] font-mono text-slate-300 bg-slate-800 px-2 py-0.5 rounded shrink-0">
                {workCode} · {workVersion}
              </span>
            )}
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
              onClick={() => onDownload(meta)}
              className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下载</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 安全水印元数据提示条（作品图片与 PDF/文档预览均同步专家评审规则） */}
        {isWorkAttachment && (kind === 'image' || kind === 'document') && (
          <WatermarkPolicyNoticeBar watermarkParts={watermarkParts} />
        )}

        {/* 主内容区 */}
        <div className="flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 flex flex-col items-center justify-start min-h-[340px]">
          {kind === 'image' ? (
            <div className="my-auto relative inline-flex items-center justify-center overflow-hidden rounded-xl shadow-lg bg-white border border-slate-200 transition-all">
              <div className={`relative inline-flex items-center justify-center overflow-hidden ${imageWrapperClass}`}>
                <img src={mediaUrl} alt={meta.name} className={imageElClass} />
                {isWorkAttachment && (
                  <DynamicWatermarkOverlay
                    watermarkText={watermarkText}
                    watermarkPhase={watermarkPhase}
                    userName={userName}
                    stageLabel={stageLabel}
                    darkSurface={!meta.fileUrl}
                  />
                )}
              </div>
            </div>
          ) : kind === 'document' ? (
            <div className="w-full max-w-3xl bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {/* 顶部页码控制器 */}
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                  <FileText className="w-4 h-4 text-[#0284C7]" />
                  <span>
                    文档在线分页预览（{workVersion}）· 第{' '}
                    <span className="font-mono text-[#0284C7]">{pdfPage}</span> /{' '}
                    {WORKS_PDF_TOTAL_PAGES} 页
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {hasRawPdfFile && (
                    <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 mr-1">
                      <button
                        type="button"
                        onClick={() => setDocViewMode('pages')}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                          docViewMode === 'pages'
                            ? 'bg-[#0284C7] text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        分页预览
                      </button>
                      <button
                        type="button"
                        onClick={() => setDocViewMode('raw')}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                          docViewMode === 'raw'
                            ? 'bg-[#0284C7] text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        原PDF视图
                      </button>
                    </div>
                  )}

                  {docViewMode === 'pages' && (
                    <>
                      <button
                        type="button"
                        disabled={pdfPage <= 1}
                        onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold inline-flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>上一页</span>
                      </button>
                      <div className="flex items-center gap-1">
                        {pdfPages.map((p) => (
                          <button
                            key={p.pageNo}
                            type="button"
                            onClick={() => setPdfPage(p.pageNo)}
                            className={`w-7 h-7 rounded text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                              pdfPage === p.pageNo
                                ? 'bg-[#0284C7] text-white'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-sky-50'
                            }`}
                          >
                            {p.pageNo}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={pdfPage >= WORKS_PDF_TOTAL_PAGES}
                        onClick={() =>
                          setPdfPage((p) => Math.min(WORKS_PDF_TOTAL_PAGES, p + 1))
                        }
                        className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold inline-flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <span>下一页</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      openDocumentPreviewInNewWindow(
                        meta,
                        isWorkAttachment ? watermarkCtx : undefined
                      )
                    }
                    className="ml-1 px-2.5 py-1 rounded bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>新窗口查看</span>
                  </button>
                </div>
              </div>

              {/* PDF 页面纸张内容区 + 动态水印覆盖层 */}
              {docViewMode === 'raw' && hasRawPdfFile ? (
                <div className="relative h-[520px] bg-white overflow-hidden">
                  <iframe
                    src={meta.fileUrl}
                    title={meta.name}
                    className="w-full h-full border-0"
                  />
                  {isWorkAttachment && (
                    <DynamicWatermarkOverlay
                      watermarkText={watermarkText}
                      watermarkPhase={watermarkPhase}
                      userName={userName}
                      stageLabel={stageLabel}
                      darkSurface={false}
                    />
                  )}
                </div>
              ) : (
                <div className="relative p-8 min-h-[380px] bg-white overflow-hidden">
                  {isWorkAttachment && (
                    <DynamicWatermarkOverlay
                      watermarkText={watermarkText}
                      watermarkPhase={watermarkPhase}
                      userName={userName}
                      stageLabel={stageLabel}
                      darkSurface={false}
                    />
                  )}
                  <div className="relative z-10 max-w-2xl mx-auto border border-slate-200 rounded-xl p-6 bg-white/90 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <div>
                        <div className="text-[11px] font-bold text-[#0284C7]">
                          {extUpper} · {currentPdfPageObj.chapter}
                        </div>
                        <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                          {currentPdfPageObj.title}
                        </h4>
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-400">
                        P.{pdfPage} / {WORKS_PDF_TOTAL_PAGES}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700 leading-7 whitespace-pre-line min-h-[210px]">
                      {currentPdfPageObj.body}
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span>作品编号：{workCode}</span>
                      <span>版本：{workVersion}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : mediaUrl ? (
            <video
              src={mediaUrl}
              controls
              autoPlay
              className="w-full max-h-[68vh] rounded-xl bg-black shadow-lg my-auto"
            />
          ) : (
            <div className="my-auto w-full max-w-2xl rounded-2xl bg-slate-900 text-white p-8 text-center space-y-4 border border-slate-700 shadow-xl">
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
                当前为平台示例视频条目，完整实机演示视频包（{meta.sizeLabel || '—'}）支持点击下方按钮下载查看；管理员在编辑弹窗中上传本地视频文件后即可在此直接播放。
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onDownload(meta)}
                  className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载演示视频</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 底部信息栏 */}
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
};
