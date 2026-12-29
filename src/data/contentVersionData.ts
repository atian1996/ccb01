// ============================================================================
// 后台内容管理通用版本控制数据结构、媒体引用提取与字段级对比工具
// 适用于：【赛事动态】与【首页配置 -> 往届回顾】
// ============================================================================

export type ContentVersionStatus = 'published' | 'history' | 'pending';
export type ContentVersionSource = 'normal_edit' | 'history_restore';

export interface ContentAttachmentRef {
  name: string;
  url: string;
  size?: string;
}

export interface ContentVersionRecord {
  id: string;
  entityId: string;
  versionNumber: number;
  versionCode: string; // 如 V1, V2, V3
  title: string;
  body: string;
  imageRefs: string[];
  videoRefs: string[];
  attachmentRefs: string[];
  status: ContentVersionStatus;
  publisher: string;
  publishedAt: string; // 待发布稿可为空或预设时间
  source: ContentVersionSource;
  restoredFromVersion?: string;
  // 快照附加字段，便于无损恢复为待发布稿
  snapshotMeta?: {
    summary?: string;
    category?: string;
    sourceText?: string;
    coverImage?: string;
    videoUrl?: string;
    year?: string;
    isPinned?: boolean;
    publishMode?: 'immediate' | 'scheduled';
    scheduleTime?: string;
    attachments?: ContentAttachmentRef[];
  };
}

export type VersionChangeType = '新增' | '删除' | '替换' | '未变';

export interface FieldComparisonRow {
  field: '标题' | '正文' | '图片引用' | '视频引用' | '附件引用';
  changeType: VersionChangeType;
  oldSummary: string;
  newSummary: string;
  detailText: string;
}

export interface MediaRefComparisonRow {
  mediaType: '图片' | '视频' | '附件';
  oldRef: string;
  newRef: string;
  changeType: VersionChangeType;
}

export interface VersionComparisonResult {
  fieldRows: FieldComparisonRow[];
  mediaRows: MediaRefComparisonRow[];
}

export function formatNowVersionTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function getNextVersionNumber(versions: ContentVersionRecord[]): number {
  return versions.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;
}

export function getCurrentPublishedVersion(
  versions: ContentVersionRecord[]
): ContentVersionRecord | undefined {
  return versions.find((v) => v.status === 'published');
}

function summarizeUrlForDisplay(raw: string): string {
  if (!raw) return '无';
  if (raw.startsWith('data:image/')) return '本地上传图片（DataURL）';
  if (raw.startsWith('data:video/')) return '本地上传视频（DataURL）';
  if (raw.startsWith('data:')) return '本地上传文件（DataURL）';
  if (raw.startsWith('blob:')) return '本地临时媒体文件（Blob）';
  if (raw.length > 72) return `${raw.slice(0, 68)}...`;
  return raw;
}

/** 从 Markdown / 文本正文中自动提取图片、视频与附件引用 */
export function extractMediaRefsFromMarkdown(
  body: string,
  extra?: {
    coverImage?: string;
    videoUrl?: string;
    attachments?: ContentAttachmentRef[];
  }
): {
  imageRefs: string[];
  videoRefs: string[];
  attachmentRefs: string[];
} {
  const imgSet = new Set<string>();
  const vidSet = new Set<string>();
  const attSet = new Set<string>();

  if (extra?.coverImage && !extra.coverImage.startsWith('data:image/svg+xml')) {
    imgSet.add(`封面：${summarizeUrlForDisplay(extra.coverImage)}`);
  }

  // ![alt](url)
  const imgRegex = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = imgRegex.exec(body)) !== null) {
    const label = m[1]?.trim() || '图片';
    const url = summarizeUrlForDisplay(m[2]?.trim() || '');
    imgSet.add(`${label}（${url}）`);
  }

  // 视频链接：[视频: label](url) 或 .mp4/.mov/.webm/.mkv
  const linkRegex = /(?<!!)\[([^\]]+)\]\(([^)\s]+)\)/g;
  while ((m = linkRegex.exec(body)) !== null) {
    const label = (m[1] || '').trim();
    const rawUrl = (m[2] || '').trim();
    const lowerUrl = rawUrl.toLowerCase();
    const isVideo =
      /^视频[:：]/.test(label) ||
      /\.(mp4|webm|mov|mkv|avi)(\?.*)?$/i.test(lowerUrl);
    const isAttachment =
      /^附件[:：]/.test(label) ||
      /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar|7z|tar\.gz|txt|csv)(\?.*)?$/i.test(
        lowerUrl
      );
    if (isVideo) {
      vidSet.add(`${label.replace(/^视频[:：]\s*/, '')}（${summarizeUrlForDisplay(rawUrl)}）`);
    } else if (isAttachment) {
      attSet.add(`${label.replace(/^附件[:：]\s*/, '')}（${summarizeUrlForDisplay(rawUrl)}）`);
    }
  }

  if (extra?.videoUrl && extra.videoUrl.trim()) {
    vidSet.add(`主视频（${summarizeUrlForDisplay(extra.videoUrl.trim())}）`);
  }

  if (extra?.attachments && extra.attachments.length > 0) {
    extra.attachments.forEach((att) => {
      attSet.add(`${att.name}${att.size ? ` · ${att.size}` : ''}`);
    });
  }

  return {
    imageRefs: Array.from(imgSet),
    videoRefs: Array.from(vidSet),
    attachmentRefs: Array.from(attSet),
  };
}

function compareStringArrays(
  mediaType: '图片' | '视频' | '附件',
  oldArr: string[],
  newArr: string[]
): {
  changeType: VersionChangeType;
  rows: MediaRefComparisonRow[];
} {
  const sameOrderAndValue =
    oldArr.length === newArr.length && oldArr.every((v, i) => v === newArr[i]);
  if (sameOrderAndValue) {
    return {
      changeType: '未变',
      rows: oldArr.map((ref) => ({
        mediaType,
        oldRef: ref,
        newRef: ref,
        changeType: '未变',
      })),
    };
  }

  if (oldArr.length === 0 && newArr.length > 0) {
    return {
      changeType: '新增',
      rows: newArr.map((ref) => ({
        mediaType,
        oldRef: '—',
        newRef: ref,
        changeType: '新增',
      })),
    };
  }

  if (oldArr.length > 0 && newArr.length === 0) {
    return {
      changeType: '删除',
      rows: oldArr.map((ref) => ({
        mediaType,
        oldRef: ref,
        newRef: '—',
        changeType: '删除',
      })),
    };
  }

  const rows: MediaRefComparisonRow[] = [];
  const oldSet = new Set(oldArr);
  const newSet = new Set(newArr);
  const unchanged = oldArr.filter((x) => newSet.has(x));
  const removed = oldArr.filter((x) => !newSet.has(x));
  const added = newArr.filter((x) => !oldSet.has(x));

  unchanged.forEach((ref) =>
    rows.push({ mediaType, oldRef: ref, newRef: ref, changeType: '未变' })
  );

  const pairCount = Math.min(removed.length, added.length);
  for (let i = 0; i < pairCount; i++) {
    rows.push({
      mediaType,
      oldRef: removed[i],
      newRef: added[i],
      changeType: '替换',
    });
  }
  for (let i = pairCount; i < removed.length; i++) {
    rows.push({
      mediaType,
      oldRef: removed[i],
      newRef: '—',
      changeType: '删除',
    });
  }
  for (let i = pairCount; i < added.length; i++) {
    rows.push({
      mediaType,
      oldRef: '—',
      newRef: added[i],
      changeType: '新增',
    });
  }

  const changeType: VersionChangeType =
    pairCount > 0 || (removed.length > 0 && added.length > 0)
      ? '替换'
      : added.length > 0
      ? '新增'
      : '删除';

  return { changeType, rows };
}

/** 对比两个版本（字段级对比，正文仅展示“有变化/无变化”与差异摘要） */
export function compareContentVersions(
  oldVer: ContentVersionRecord,
  newVer: ContentVersionRecord
): VersionComparisonResult {
  const titleChanged = oldVer.title.trim() !== newVer.title.trim();
  const titleChangeType: VersionChangeType = !titleChanged
    ? '未变'
    : !oldVer.title.trim()
    ? '新增'
    : !newVer.title.trim()
    ? '删除'
    : '替换';

  const oldBody = oldVer.body || '';
  const newBody = newVer.body || '';
  const bodyChanged = oldBody.trim() !== newBody.trim();
  const oldChars = oldBody.trim().length;
  const newChars = newBody.trim().length;
  const charDiff = newChars - oldChars;
  const oldLines = oldBody.trim() ? oldBody.trim().split(/\n+/).length : 0;
  const newLines = newBody.trim() ? newBody.trim().split(/\n+/).length : 0;
  const lineDiff = newLines - oldLines;
  const bodyChangeType: VersionChangeType = !bodyChanged
    ? '未变'
    : oldChars === 0
    ? '新增'
    : newChars === 0
    ? '删除'
    : '替换';
  const bodySummary = bodyChanged
    ? `有变化（字数 ${oldChars} → ${newChars}，${charDiff >= 0 ? `+${charDiff}` : charDiff} 字；段落 ${oldLines} → ${newLines}，${lineDiff >= 0 ? `+${lineDiff}` : lineDiff} 段）`
    : `无变化（共 ${newChars} 字 / ${newLines} 段）`;

  const imgCmp = compareStringArrays('图片', oldVer.imageRefs, newVer.imageRefs);
  const vidCmp = compareStringArrays('视频', oldVer.videoRefs, newVer.videoRefs);
  const attCmp = compareStringArrays('附件', oldVer.attachmentRefs, newVer.attachmentRefs);

  const fieldRows: FieldComparisonRow[] = [
    {
      field: '标题',
      changeType: titleChangeType,
      oldSummary: oldVer.title || '—',
      newSummary: newVer.title || '—',
      detailText: titleChanged ? '标题文本已更新' : '标题一致',
    },
    {
      field: '正文',
      changeType: bodyChangeType,
      oldSummary: `${oldChars} 字 / ${oldLines} 段`,
      newSummary: `${newChars} 字 / ${newLines} 段`,
      detailText: bodySummary,
    },
    {
      field: '图片引用',
      changeType: imgCmp.changeType,
      oldSummary: `${oldVer.imageRefs.length} 项`,
      newSummary: `${newVer.imageRefs.length} 项`,
      detailText:
        imgCmp.changeType === '未变'
          ? '图片引用无变化'
          : `共检测 ${imgCmp.rows.filter((r) => r.changeType !== '未变').length} 处图片引用变更`,
    },
    {
      field: '视频引用',
      changeType: vidCmp.changeType,
      oldSummary: `${oldVer.videoRefs.length} 项`,
      newSummary: `${newVer.videoRefs.length} 项`,
      detailText:
        vidCmp.changeType === '未变'
          ? '视频引用无变化'
          : `共检测 ${vidCmp.rows.filter((r) => r.changeType !== '未变').length} 处视频引用变更`,
    },
    {
      field: '附件引用',
      changeType: attCmp.changeType,
      oldSummary: `${oldVer.attachmentRefs.length} 项`,
      newSummary: `${newVer.attachmentRefs.length} 项`,
      detailText:
        attCmp.changeType === '未变'
          ? '附件引用无变化'
          : `共检测 ${attCmp.rows.filter((r) => r.changeType !== '未变').length} 处附件引用变更`,
    },
  ];

  return {
    fieldRows,
    mediaRows: [...imgCmp.rows, ...vidCmp.rows, ...attCmp.rows],
  };
}

/** 构造赛事动态初始多版本示例数据 */
export function buildInitialMomentVersionMap(
  items: Array<{
    id: string;
    title: string;
    content: string;
    summary?: string;
    category?: string;
    source?: string;
    coverImage?: string;
    videoUrl?: string;
    publishStatus: 'published' | 'unpublished';
    publishTime: string;
    isPinned?: boolean;
    attachments?: ContentAttachmentRef[];
  }>
): Record<string, ContentVersionRecord[]> {
  const map: Record<string, ContentVersionRecord[]> = {};
  items.forEach((item, idx) => {
    const refs = extractMediaRefsFromMarkdown(item.content || '', {
      coverImage: item.coverImage,
      videoUrl: item.videoUrl,
      attachments: item.attachments,
    });
    if (idx === 0) {
      // 第 1 条预置 3 个版本（V1 历史 → V2 已发布 → 便于演示对比与历史恢复）
      const v1Body = `${(item.content || '').slice(0, 120)}\n\n![初版赛区热度简图](https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80)\n\n初稿统计数据截至 4 月 12 日 18:00。`;
      const v1Refs = extractMediaRefsFromMarkdown(v1Body, {
        coverImage: item.coverImage,
      });
      const v2Body = `${item.content || ''}\n\n[附件: 2026全国各赛区报名阶段性简报.pdf](https://contest.example.edu.cn/files/registration-brief-2026.pdf)`;
      const v2Refs = extractMediaRefsFromMarkdown(v2Body, {
        coverImage: item.coverImage,
        videoUrl: item.videoUrl,
        attachments: [
          {
            name: '2026全国各赛区报名阶段性简报.pdf',
            url: 'https://contest.example.edu.cn/files/registration-brief-2026.pdf',
            size: '2.4 MB',
          },
        ],
      });
      map[item.id] = [
        {
          id: `${item.id}-v2`,
          entityId: item.id,
          versionNumber: 2,
          versionCode: 'V2',
          title: item.title,
          body: v2Body,
          ...v2Refs,
          status: item.publishStatus === 'published' ? 'published' : 'history',
          publisher: '系统超级管理员',
          publishedAt: `${item.publishTime || '2026-04-14 14:30'}:00`.slice(0, 19),
          source: 'normal_edit',
          snapshotMeta: {
            summary: item.summary,
            category: item.category,
            sourceText: item.source,
            coverImage: item.coverImage,
            videoUrl: item.videoUrl,
            isPinned: item.isPinned,
            attachments: [
              {
                name: '2026全国各赛区报名阶段性简报.pdf',
                url: 'https://contest.example.edu.cn/files/registration-brief-2026.pdf',
                size: '2.4 MB',
              },
            ],
          },
        },
        {
          id: `${item.id}-v1`,
          entityId: item.id,
          versionNumber: 1,
          versionCode: 'V1',
          title: item.title.replace('突破1200支', '突破900支'),
          body: v1Body,
          ...v1Refs,
          status: 'history',
          publisher: '陈秘书（秘书处管理员）',
          publishedAt: '2026-04-12 18:10:00',
          source: 'normal_edit',
          snapshotMeta: {
            summary: '截至4月12日，全国各赛区报名战队突破900支。',
            category: item.category,
            sourceText: item.source,
            coverImage: item.coverImage,
            isPinned: item.isPinned,
          },
        },
      ];
    } else {
      map[item.id] = [
        {
          id: `${item.id}-v1`,
          entityId: item.id,
          versionNumber: 1,
          versionCode: 'V1',
          title: item.title,
          body: item.content || '',
          ...refs,
          status: item.publishStatus === 'published' ? 'published' : 'pending',
          publisher: '系统超级管理员',
          publishedAt:
            item.publishStatus === 'published'
              ? `${item.publishTime || '2026-04-10 10:00'}:00`.slice(0, 19)
              : '—',
          source: 'normal_edit',
          snapshotMeta: {
            summary: item.summary,
            category: item.category,
            sourceText: item.source,
            coverImage: item.coverImage,
            videoUrl: item.videoUrl,
            isPinned: item.isPinned,
            attachments: item.attachments,
          },
        },
      ];
    }
  });
  return map;
}

/** 构造首页配置 -> 往届回顾初始多版本示例数据 */
export function buildInitialPastReviewVersionMap(
  items: Array<{
    id: string;
    year: string;
    title: string;
    imageUrl: string;
    contentMarkdown?: string;
    updatedAt: string;
    publishStatus?: 'published' | 'unpublished';
    attachments?: ContentAttachmentRef[];
  }>
): Record<string, ContentVersionRecord[]> {
  const map: Record<string, ContentVersionRecord[]> = {};
  items.forEach((item, idx) => {
    const isPub = item.publishStatus !== 'unpublished';
    if (idx === 0) {
      const v1Body = `## 一、赛事概况与时代背景\n\n${item.year} 届大赛回顾初稿内容，后续补充获奖名单与现场花絮视频。\n\n![2025 届开幕式合影](https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=960&q=80)`;
      const v1Refs = extractMediaRefsFromMarkdown(v1Body, {
        coverImage: item.imageUrl,
      });
      const v2Att: ContentAttachmentRef[] = [
        {
          name: '2025第二十届获奖名单完整版.pdf',
          url: 'https://contest.example.edu.cn/files/2025-awards-full.pdf',
          size: '3.1 MB',
        },
      ];
      const v2Body = `${item.contentMarkdown || ''}\n\n[视频: 2025总决赛开幕式混剪](https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4)\n\n[附件: 2025第二十届获奖名单完整版.pdf](https://contest.example.edu.cn/files/2025-awards-full.pdf)`;
      const v2Refs = extractMediaRefsFromMarkdown(v2Body, {
        coverImage: item.imageUrl,
        attachments: v2Att,
      });
      map[item.id] = [
        {
          id: `${item.id}-v2`,
          entityId: item.id,
          versionNumber: 2,
          versionCode: 'V2',
          title: item.title,
          body: v2Body,
          ...v2Refs,
          status: isPub ? 'published' : 'history',
          publisher: '系统超级管理员',
          publishedAt: `${item.updatedAt || '2026-03-10 10:30'}:00`.slice(0, 19),
          source: 'normal_edit',
          snapshotMeta: {
            year: item.year,
            coverImage: item.imageUrl,
            attachments: v2Att,
          },
        },
        {
          id: `${item.id}-v1`,
          entityId: item.id,
          versionNumber: 1,
          versionCode: 'V1',
          title: `${item.title}（初稿）`,
          body: v1Body,
          ...v1Refs,
          status: 'history',
          publisher: '陈秘书（秘书处管理员）',
          publishedAt: '2026-03-08 16:20:00',
          source: 'normal_edit',
          snapshotMeta: {
            year: item.year,
            coverImage: item.imageUrl,
          },
        },
      ];
    } else {
      const refs = extractMediaRefsFromMarkdown(item.contentMarkdown || '', {
        coverImage: item.imageUrl,
        attachments: item.attachments,
      });
      map[item.id] = [
        {
          id: `${item.id}-v1`,
          entityId: item.id,
          versionNumber: 1,
          versionCode: 'V1',
          title: item.title,
          body: item.contentMarkdown || '',
          ...refs,
          status: isPub ? 'published' : 'pending',
          publisher: '系统超级管理员',
          publishedAt: isPub
            ? `${item.updatedAt || '2026-03-10 10:00'}:00`.slice(0, 19)
            : '—',
          source: 'normal_edit',
          snapshotMeta: {
            year: item.year,
            coverImage: item.imageUrl,
            attachments: item.attachments,
          },
        },
      ];
    }
  });
  return map;
}
