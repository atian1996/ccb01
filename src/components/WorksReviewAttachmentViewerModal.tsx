import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileText,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  formatWorksTrackLabel,
  getLatestWorksVersion,
  getWorksWorkCode,
  type WorksAttachmentItem,
  type WorksTeamRecord,
} from '../data/worksCompetitionData';
import {
  formatMediaClock,
  getReviewMediaProgress,
  saveReviewLastViewedImage,
  saveReviewMediaProgress,
  type ReviewLastViewedImageRecord,
} from '../data/worksReviewDownloadData';
import {
  buildMockPreviewImageDataUrl,
  getAttachmentPreviewCategory,
  openDocumentPreviewInNewWindow,
} from '../utils/attachmentPreview';
import {
  DynamicWatermarkOverlay,
  WatermarkPolicyNoticeBar,
  WORKS_PDF_TOTAL_PAGES,
  buildWorksPdfPages,
  useDynamicWatermark,
} from './WorksPreviewWatermark';

interface WorksReviewAttachmentViewerModalProps {
  file: WorksAttachmentItem;
  team: WorksTeamRecord;
  userAccount: string;
  userName: string;
  stageLabel: string;
  isBlindReview: boolean;
  onClose: () => void;
  onDownloadFile: (file: WorksAttachmentItem, team: WorksTeamRecord) => void;
  onImageViewed?: (record: ReviewLastViewedImageRecord) => void;
}

const PDF_TOTAL_PAGES = WORKS_PDF_TOTAL_PAGES;
const VIDEO_DEMO_DURATION = 240; // 04:00 演示总时长

export const WorksReviewAttachmentViewerModal: React.FC<
  WorksReviewAttachmentViewerModalProps
> = ({
  file,
  team,
  userAccount,
  userName,
  stageLabel,
  isBlindReview,
  onClose,
  onDownloadFile,
  onImageViewed,
}) => {
  const onImageViewedRef = useRef(onImageViewed);
  onImageViewedRef.current = onImageViewed;
  const workCode = getWorksWorkCode(team);
  const latestVer = getLatestWorksVersion(team);
  const workVersion = latestVer?.version || 'V1.0';
  const category = getAttachmentPreviewCategory(file.name, file.ext);
  const isVideo = file.slot === 'demoVideo' || category === 'video';
  const isImage = category === 'image';
  const isPdfOrDoc = !isVideo && !isImage && file.slot !== 'codePackage';

  // 动态防泄密水印（读取后台安全策略水印配置）
  const { watermarkParts, watermarkText, watermarkPhase, watermarkCtx } =
    useDynamicWatermark({
      userAccount,
      userName,
      stageLabel,
      workCode,
      triggerKey: `${team.id}-${file.id}`,
    });

  // PDF 分页阅读位置记忆（按 用户账号 + 作品ID + 作品版本 + 附件ID）
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [resumedPdfPage, setResumedPdfPage] = useState<number | null>(null);

  // 视频播放进度记忆（按 用户账号 + 作品ID + 作品版本 + 附件ID）
  const [videoSeconds, setVideoSeconds] = useState<number>(0);
  const [videoDuration, setVideoDuration] = useState<number>(VIDEO_DEMO_DURATION);
  const [resumedVideoSeconds, setResumedVideoSeconds] = useState<number | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);
  const realVideoRef = useRef<HTMLVideoElement | null>(null);

  // 初始化恢复阅读页码 / 视频播放进度
  useEffect(() => {
    const saved = getReviewMediaProgress(userAccount, team.id, workVersion, file.id);
    if (isPdfOrDoc) {
      if (saved && saved.mediaKind === 'pdf' && saved.lastPage && saved.lastPage > 1) {
        const clamped = Math.min(PDF_TOTAL_PAGES, Math.max(1, saved.lastPage));
        setPdfPage(clamped);
        setResumedPdfPage(clamped);
      } else {
        setPdfPage(1);
        setResumedPdfPage(null);
      }
    } else if (isVideo) {
      if (saved && saved.mediaKind === 'video' && saved.lastSeconds && saved.lastSeconds > 0) {
        const clamped = Math.min(VIDEO_DEMO_DURATION, Math.max(0, Math.floor(saved.lastSeconds)));
        setVideoSeconds(clamped);
        setResumedVideoSeconds(clamped);
      } else {
        setVideoSeconds(0);
        setResumedVideoSeconds(null);
      }
      setIsVideoPlaying(false);
    } else if (isImage) {
      const savedImg = saveReviewLastViewedImage({
        userAccount,
        workId: team.id,
        workVersion,
        attachmentId: file.id,
        attachmentName: file.name,
      });
      onImageViewedRef.current?.(savedImg);
    }
  }, [userAccount, team.id, workVersion, file.id, file.name, isPdfOrDoc, isVideo, isImage]);

  // 演示视频模拟播放计时器（无真实视频流时按秒递增并持久化进度）
  useEffect(() => {
    if (!isVideo || !isVideoPlaying || file.fileUrl) return;
    const timer = window.setInterval(() => {
      setVideoSeconds((prev) => {
        const next = prev + 1;
        if (next >= videoDuration) {
          setIsVideoPlaying(false);
          saveReviewMediaProgress({
            userAccount,
            workId: team.id,
            workVersion,
            attachmentId: file.id,
            mediaKind: 'video',
            lastSeconds: videoDuration,
            durationSeconds: videoDuration,
          });
          return videoDuration;
        }
        saveReviewMediaProgress({
          userAccount,
          workId: team.id,
          workVersion,
          attachmentId: file.id,
          mediaKind: 'video',
          lastSeconds: next,
          durationSeconds: videoDuration,
        });
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isVideo, isVideoPlaying, file.fileUrl, file.id, team.id, userAccount, workVersion, videoDuration]);

  const handleChangePdfPage = (targetPage: number, clearResumeNotice = false) => {
    const clamped = Math.min(PDF_TOTAL_PAGES, Math.max(1, targetPage));
    setPdfPage(clamped);
    if (clearResumeNotice) {
      setResumedPdfPage(null);
    }
    saveReviewMediaProgress({
      userAccount,
      workId: team.id,
      workVersion,
      attachmentId: file.id,
      mediaKind: 'pdf',
      lastPage: clamped,
      totalPages: PDF_TOTAL_PAGES,
    });
  };

  const handleSeekVideo = (targetSeconds: number, clearResumeNotice = false) => {
    const clamped = Math.min(videoDuration, Math.max(0, Math.floor(targetSeconds)));
    setVideoSeconds(clamped);
    if (clearResumeNotice) {
      setResumedVideoSeconds(null);
    }
    if (realVideoRef.current) {
      try {
        realVideoRef.current.currentTime = clamped;
      } catch {
        // 忽略未就绪 seek 异常
      }
    }
    saveReviewMediaProgress({
      userAccount,
      workId: team.id,
      workVersion,
      attachmentId: file.id,
      mediaKind: 'video',
      lastSeconds: clamped,
      durationSeconds: videoDuration,
    });
  };

  const handleCloseWithSave = () => {
    if (isPdfOrDoc) {
      saveReviewMediaProgress({
        userAccount,
        workId: team.id,
        workVersion,
        attachmentId: file.id,
        mediaKind: 'pdf',
        lastPage: pdfPage,
        totalPages: PDF_TOTAL_PAGES,
      });
    } else if (isVideo) {
      const current = realVideoRef.current
        ? Math.floor(realVideoRef.current.currentTime || videoSeconds)
        : videoSeconds;
      saveReviewMediaProgress({
        userAccount,
        workId: team.id,
        workVersion,
        attachmentId: file.id,
        mediaKind: 'video',
        lastSeconds: current,
        durationSeconds: videoDuration,
      });
    }
    onClose();
  };

  const previewMeta = useMemo(
    () => ({
      name: file.name,
      ext: file.ext,
      sizeLabel: file.sizeLabel,
      uploadedAt: file.uploadedAt,
      fileUrl: file.fileUrl,
      teamName: isBlindReview ? '盲评作品（队伍信息已脱敏）' : team.teamName,
      university: isBlindReview ? '盲评高校（已隐藏）' : team.university,
      workTitle: team.workTitle,
      workSummary: team.workSummary,
      workInnovation: team.workInnovation,
      propositionDirection: formatWorksTrackLabel(team),
      kind: 'work_attachment' as const,
      workCode,
      workVersion,
    }),
    [file, team, isBlindReview, workCode, workVersion]
  );

  // 构建 8 页模拟 PDF 技术文档内容
  const pdfPages = useMemo(
    () =>
      buildWorksPdfPages({
        workTitle: team.workTitle,
        workCode,
        workVersion,
        trackLabel: formatWorksTrackLabel(team),
        fileName: file.name,
        sizeLabel: file.sizeLabel,
        workSummary: team.workSummary,
        workInnovation: team.workInnovation,
      }),
    [team, workCode, workVersion, file.name, file.sizeLabel]
  );

  const currentPdfPageObj = pdfPages[pdfPage - 1] || pdfPages[0];

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* 顶部深色栏 */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Eye className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="text-sm font-bold truncate">{file.name}</span>
            <span className="text-[11px] font-mono text-slate-300 bg-slate-800 px-2 py-0.5 rounded shrink-0">
              {workCode} · {workVersion}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onDownloadFile(file, team)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>受控下载</span>
            </button>
            <button
              type="button"
              onClick={handleCloseWithSave}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 安全水印元数据提示条 */}
        {(isImage || isPdfOrDoc) && (
          <WatermarkPolicyNoticeBar watermarkParts={watermarkParts} />
        )}

        {/* 主内容区 */}
        <div className="relative p-6 bg-slate-100 flex-1 overflow-y-auto flex flex-col items-center justify-start">
          {/* 1. 视频播放器（带断点续播恢复记忆） */}
          {isVideo && (
            <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {resumedVideoSeconds !== null && resumedVideoSeconds > 0 && (
                <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      已恢复上次播放进度：
                      <span className="font-mono text-[#0369A1] ml-1">
                        {formatMediaClock(resumedVideoSeconds)}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsVideoPlaying(false);
                      handleSeekVideo(0, true);
                    }}
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>从头播放</span>
                  </button>
                </div>
              )}

              <div className="relative aspect-video bg-slate-900 flex flex-col items-center justify-center text-white overflow-hidden">
                {file.fileUrl ? (
                  <video
                    ref={realVideoRef}
                    src={file.fileUrl}
                    controls
                    className="w-full h-full object-contain bg-black"
                    onLoadedMetadata={(e) => {
                      const vid = e.currentTarget;
                      if (Number.isFinite(vid.duration) && vid.duration > 0) {
                        setVideoDuration(Math.floor(vid.duration));
                      }
                      if (videoSeconds > 0) {
                        vid.currentTime = videoSeconds;
                      }
                    }}
                    onTimeUpdate={(e) => {
                      const sec = Math.floor(e.currentTarget.currentTime);
                      setVideoSeconds(sec);
                      saveReviewMediaProgress({
                        userAccount,
                        workId: team.id,
                        workVersion,
                        attachmentId: file.id,
                        mediaKind: 'video',
                        lastSeconds: sec,
                        durationSeconds: videoDuration,
                      });
                    }}
                  />
                ) : (
                  <>
                    <div className="text-center px-6 space-y-3 z-10">
                      <button
                        type="button"
                        onClick={() => setIsVideoPlaying((prev) => !prev)}
                        className="w-16 h-16 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white flex items-center justify-center shadow-lg mx-auto cursor-pointer transition-transform active:scale-95"
                        title={isVideoPlaying ? '暂停播放' : '继续播放'}
                      >
                        {isVideoPlaying ? (
                          <Pause className="w-7 h-7" />
                        ) : (
                          <Play className="w-7 h-7 ml-0.5" />
                        )}
                      </button>
                      <div>
                        <div className="text-sm font-extrabold">{team.workTitle}</div>
                        <div className="text-[11px] text-slate-300 mt-1">
                          {isVideoPlaying ? '正在播放演示视频' : '演示视频已暂停'} · 当前进度{' '}
                          <span className="font-mono font-bold text-sky-300">
                            {formatMediaClock(videoSeconds)}
                          </span>{' '}
                          / {formatMediaClock(videoDuration)}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* 视频时间轴与快捷进度控制条 */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3 text-xs">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsVideoPlaying((prev) => !prev)}
                    className="px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {isVideoPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>暂停</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>播放</span>
                      </>
                    )}
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={videoDuration}
                    value={videoSeconds}
                    onChange={(e) => handleSeekVideo(Number(e.target.value), false)}
                    className="flex-1 accent-[#0284C7] cursor-pointer"
                    aria-label="视频播放进度"
                  />

                  <span className="font-mono text-xs font-bold text-slate-700 shrink-0 tabular-nums">
                    {formatMediaClock(videoSeconds)} / {formatMediaClock(videoDuration)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSeekVideo(videoSeconds - 10, false)}
                      className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                    >
                      后退 10s
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSeekVideo(videoSeconds + 10, false)}
                      className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                    >
                      快进 10s
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSeekVideo(30, false)}
                      className="px-2 py-1 rounded border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0369A1] font-semibold cursor-pointer"
                    >
                      跳至 00:30
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsVideoPlaying(false);
                        handleSeekVideo(0, true);
                      }}
                      className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                    >
                      从头播放
                    </button>
                  </div>
                  <span>进度已实时按版本记忆（{workVersion}）</span>
                </div>
              </div>
            </div>
          )}

          {/* 2. 源码包预览 */}
          {!isVideo && file.slot === 'codePackage' && (
            <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3 text-xs">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <FileArchive className="w-4 h-4 text-[#0284C7]" />
                <span>源码包结构只读预览（{file.name}）</span>
              </div>
              <pre className="p-4 rounded-lg bg-slate-900 text-sky-200 font-mono text-[11px] leading-relaxed overflow-x-auto">
{`├── README.md                  (${team.workTitle} 部署与复现说明)
├── docs/
│   └── architecture.pdf       (系统安全设计方案)
├── src/
│   ├── engine/detector.py     (核心检测引擎)
│   ├── api/gateway.ts         (防护网关入口)
│   └── eval/benchmark.py      (基准评测脚本)
└── docker-compose.yml         (一键容器化评测环境)`}
              </pre>
            </div>
          )}

          {/* 3. 图片预览（含动态水印） */}
          {isImage && (
            <div className="relative w-full max-w-3xl bg-white rounded-xl border border-slate-200 shadow-sm p-5 overflow-hidden">
              <div className="relative rounded-lg overflow-hidden bg-slate-900/5 border border-slate-200 flex items-center justify-center min-h-[340px]">
                <img
                  src={file.fileUrl || buildMockPreviewImageDataUrl(previewMeta)}
                  alt={file.name}
                  className="max-h-[420px] mx-auto object-contain select-none"
                />
                <DynamicWatermarkOverlay
                  watermarkText={watermarkText}
                  watermarkPhase={watermarkPhase}
                  userName={userName}
                  stageLabel={stageLabel}
                  darkSurface={!file.fileUrl}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  {team.workTitle} · {file.name}（{file.sizeLabel}）
                </span>
                <span className="font-mono">作品编号：{workCode}</span>
              </div>
            </div>
          )}

          {/* 4. PDF / 文档分页阅读器（含动态水印 + 断点页码记忆） */}
          {isPdfOrDoc && (
            <div className="w-full max-w-3xl bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {/* 上次阅读位置恢复提醒条 */}
              {resumedPdfPage !== null && resumedPdfPage > 1 && (
                <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                  <div className="flex items-center gap-1.5 font-bold">
                    <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      已恢复上次阅读位置：
                      <span className="text-[#0369A1] font-extrabold ml-1">
                        第 {resumedPdfPage} 页
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleChangePdfPage(1, true)}
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>从头查看</span>
                  </button>
                </div>
              )}

              {/* 顶部页码控制器 */}
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                  <FileText className="w-4 h-4 text-[#0284C7]" />
                  <span>
                    文档在线分页预览（{workVersion}）· 第{' '}
                    <span className="font-mono tabular-nums text-[#0284C7]">{pdfPage}</span> /{' '}
                    <span className="font-mono tabular-nums">{PDF_TOTAL_PAGES}</span> 页
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pdfPage <= 1}
                    onClick={() => handleChangePdfPage(pdfPage - 1)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-semibold inline-flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>上一页</span>
                  </button>
                  <div className="flex items-center gap-1">
                    {pdfPages.map((p) => (
                      <button
                        key={p.pageNo}
                        type="button"
                        onClick={() => handleChangePdfPage(p.pageNo)}
                        className={`w-7 h-7 rounded-md text-[11px] font-mono tabular-nums font-semibold cursor-pointer transition-colors ${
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
                    disabled={pdfPage >= PDF_TOTAL_PAGES}
                    onClick={() => handleChangePdfPage(pdfPage + 1)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-semibold inline-flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <span>下一页</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openDocumentPreviewInNewWindow(previewMeta, watermarkCtx)}
                    className="ml-1 px-2.5 py-1 rounded-md bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>新窗口查看</span>
                  </button>
                </div>
              </div>

              {/* PDF 页面纸张内容区 + 动态水印覆盖层 */}
              <div className="relative p-6 sm:p-8 min-h-[380px] bg-slate-50/70 overflow-hidden">
                <DynamicWatermarkOverlay
                  watermarkText={watermarkText}
                  watermarkPhase={watermarkPhase}
                  userName={userName}
                  stageLabel={stageLabel}
                  darkSurface={false}
                />
                <div className="relative z-10 max-w-2xl mx-auto border border-slate-200 rounded-xl p-6 bg-white/95 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <div>
                      <div className="text-[11px] font-semibold text-[#0284C7]">
                        {file.ext.toUpperCase()} · {currentPdfPageObj.chapter}
                      </div>
                      <h4 className="text-base font-bold text-slate-900 mt-0.5">
                        {currentPdfPageObj.title}
                      </h4>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-400">
                      P.{pdfPage} / {PDF_TOTAL_PAGES}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 leading-7 whitespace-pre-line min-h-[210px]">
                    {currentPdfPageObj.body}
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                    <span>作品编号：{workCode}</span>
                    <span>已自动保存阅读页码（第 {pdfPage} 页）</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
