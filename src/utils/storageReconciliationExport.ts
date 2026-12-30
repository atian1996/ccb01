import * as XLSX from 'xlsx';
import {
  EXCLUDED_CATEGORY_META,
  MISMATCH_DIFF_LABEL,
  MISMATCH_STATUS_META,
  MISSING_STATUS_META,
  ORPHAN_STATUS_META,
  REVIEW_CONCLUSION_LABEL,
  STORAGE_ACTION_META,
  deriveBatchStats,
  formatBytes,
  formatDuration,
  type ReconciliationBatchRecord,
} from '../data/storageReconciliationData';

function setColWidths(ws: XLSX.WorkSheet, widths: number[]) {
  ws['!cols'] = widths.map((wch) => ({ wch }));
  return ws;
}

function getReviewStatusLabel(status: 'unreviewed' | 'reviewing' | 'reviewed'): string {
  if (status === 'reviewed') return '已复核';
  if (status === 'reviewing') return '复核中';
  return '未复核';
}

function getBatchStatusLabel(status: ReconciliationBatchRecord['status']): string {
  switch (status) {
    case 'queued':
      return '排队中';
    case 'running':
      return '执行中';
    case 'completed':
      return '已完成';
    case 'failed':
      return '执行失败';
  }
}

/** 导出当前筛选批次列表汇总 Excel */
export function exportReconciliationSummaryExcel(batches: ReconciliationBatchRecord[]) {
  const rows = batches.map((b) => {
    const st = deriveBatchStats(b);
    return {
      批次号: b.batchNo,
      执行方式: b.triggerType === 'scheduled' ? '定时' : '手动',
      触发人: b.triggeredBy,
      对账范围: b.scopeSummary,
      分批大小: b.batchSize,
      开始时间: b.startTime,
      结束时间: b.endTime || '-',
      耗时: formatDuration(b.durationSec),
      执行状态: getBatchStatusLabel(b.status),
      业务索引文件数: b.indexTotalCount,
      存储实际对象数: b.storageTotalCount,
      正常处理中排除数: st.excludedCount,
      索引有对象缺失: st.missingCount,
      '对象无引用(待核实)': st.orphanCount,
      '大小/版本不一致': st.mismatchCount,
      '迁移/备份/归档摘要': st.actionSummaryText,
      人工确认清理数量: st.cleanupCount,
      复核状态: getReviewStatusLabel(st.reviewStatus),
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  setColWidths(ws, [20, 8, 14, 34, 10, 20, 20, 10, 10, 14, 14, 14, 14, 16, 14, 28, 14, 10]);
  XLSX.utils.book_append_sheet(wb, ws, '对账批次汇总');
  const tag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  XLSX.writeFile(wb, `对象存储对账批次汇总_${tag}.xlsx`);
}

/** 导出单个批次完整 7-Sheet 问题报告 Excel */
export function exportReconciliationBatchReportExcel(batch: ReconciliationBatchRecord) {
  const st = deriveBatchStats(batch);
  const wb = XLSX.utils.book_new();

  // Sheet1 批次概览与口径
  const sheet1Rows = [
    { 项目: '批次号', 内容: batch.batchNo },
    { 项目: '执行方式', 内容: batch.triggerType === 'scheduled' ? '定时任务' : '手动触发' },
    { 项目: '触发人', 内容: batch.triggeredBy },
    { 项目: '对账范围', 内容: batch.scopeSummary },
    { 项目: '对象前缀(如有)', 内容: batch.objectPrefix || '-' },
    { 项目: '分批核对大小', 内容: `${batch.batchSize} 条/批` },
    { 项目: '快照时间', 内容: batch.snapshotTime },
    { 项目: '开始时间', 内容: batch.startTime },
    { 项目: '结束时间', 内容: batch.endTime || '-' },
    { 项目: '执行耗时', 内容: formatDuration(batch.durationSec) },
    { 项目: '执行状态', 内容: getBatchStatusLabel(batch.status) },
    { 项目: '失败原因(如有)', 内容: batch.failureReason || '-' },
    { 项目: '业务索引文件数', 内容: batch.indexTotalCount },
    { 项目: '存储实际对象数', 内容: batch.storageTotalCount },
    { 项目: '匹配一致数', 内容: batch.matchedCount },
    { 项目: '正常处理中排除数', 内容: st.excludedCount },
    { 项目: '索引有对象缺失', 内容: st.missingCount },
    { 项目: '对象无引用(待核实)', 内容: st.orphanCount },
    { 项目: '大小/版本不一致', 内容: st.mismatchCount },
    { 项目: '存储流转摘要', 内容: st.actionSummaryText },
    { 项目: '人工确认清理数量', 内容: st.cleanupCount },
    { 项目: '复核状态', 内容: getReviewStatusLabel(st.reviewStatus) },
    {
      项目: '复核结论',
      内容: batch.reviewConclusion ? REVIEW_CONCLUSION_LABEL[batch.reviewConclusion] : '-',
    },
    { 项目: '复核备注', 内容: batch.reviewSummaryNote || '-' },
    {
      项目: '口径说明',
      内容: '本批次仅做双向核对与报告，不自动删除任何无引用对象；正常处理中对象已排除；异常项需人工复核处置。',
    },
  ];
  const ws1 = XLSX.utils.json_to_sheet(sheet1Rows);
  setColWidths(ws1, [24, 68]);
  XLSX.utils.book_append_sheet(wb, ws1, '批次概览与口径');

  // Sheet2 正常处理中排除清单
  const sheet2Rows =
    batch.excludedItems.length > 0
      ? batch.excludedItems.map((e) => ({
          对象Key: e.objectKey,
          业务对象: e.businessObject,
          处理中类型: EXCLUDED_CATEGORY_META[e.category].label,
          状态更新时间: e.updatedAt,
          '预计可完成/备注': e.etaNote,
        }))
      : [{ 对象Key: '无排除对象', 业务对象: '-', 处理中类型: '-', 状态更新时间: '-', '预计可完成/备注': '-' }];
  const ws2 = XLSX.utils.json_to_sheet(sheet2Rows);
  setColWidths(ws2, [48, 32, 22, 20, 34]);
  XLSX.utils.book_append_sheet(wb, ws2, '正常处理中排除清单');

  // Sheet3 索引缺对象
  const sheet3Rows =
    batch.missingItems.length > 0
      ? batch.missingItems.map((m) => ({
          异常ID: m.id,
          业务类型: m.bizType,
          业务ID: m.bizId,
          赛事名称: m.competitionName,
          队伍名称: m.teamName,
          作品名称: m.workName,
          文件名: m.fileName,
          对象Key: m.objectKey,
          索引大小: formatBytes(m.indexSize),
          索引版本: m.indexVersion,
          校验摘要: m.indexDigest,
          索引更新时间: m.indexUpdatedAt,
          对账发现时间: m.foundAt,
          核实状态: MISSING_STATUS_META[m.status].label,
          复核人: m.reviewedBy || '-',
          复核时间: m.reviewedAt || '-',
          复核说明: m.reviewNote || '-',
        }))
      : [{ 异常ID: '无此项异常', 业务类型: '-', 对象Key: '-', 核实状态: '-' }];
  const ws3 = XLSX.utils.json_to_sheet(sheet3Rows);
  setColWidths(ws3, [18, 12, 18, 28, 18, 26, 26, 44, 12, 8, 22, 20, 20, 12, 14, 20, 30]);
  XLSX.utils.book_append_sheet(wb, ws3, '索引缺对象');

  // Sheet4 对象无引用(待核实)
  const sheet4Rows =
    batch.orphanItems.length > 0
      ? batch.orphanItems.map((o) => ({
          异常ID: o.id,
          对象Key: o.objectKey,
          文件大小: formatBytes(o.fileSize),
          最后修改时间: o.lastModifiedAt,
          存储层级: o.storageClass,
          对象版本: o.versionId,
          所属前缀: o.prefix,
          匹配情况: o.matchResult,
          核实状态: ORPHAN_STATUS_META[o.status].label,
          人工清理批次: o.cleanConfirmBatch || '-',
          清理时间: o.cleanedAt || '-',
          复核人: o.reviewedBy || '-',
          复核时间: o.reviewedAt || '-',
          备注说明: o.reviewNote || '-',
        }))
      : [{ 异常ID: '无此项异常', 对象Key: '-', 核实状态: '-' }];
  const ws4 = XLSX.utils.json_to_sheet(sheet4Rows);
  setColWidths(ws4, [18, 48, 12, 20, 16, 14, 30, 28, 14, 18, 20, 14, 20, 32]);
  XLSX.utils.book_append_sheet(wb, ws4, '对象无引用(待核实)');

  // Sheet5 大小或版本不一致
  const sheet5Rows =
    batch.mismatchItems.length > 0
      ? batch.mismatchItems.map((m) => ({
          异常ID: m.id,
          业务类型: m.bizType,
          业务ID: m.bizId,
          赛事名称: m.competitionName,
          队伍名称: m.teamName,
          作品名称: m.workName,
          对象Key: m.objectKey,
          索引大小: formatBytes(m.indexSize),
          存储实际大小: formatBytes(m.storageSize),
          索引版本: m.indexVersion,
          存储版本: m.storageVersion,
          索引摘要: m.indexDigest,
          存储ETag: m.storageEtag,
          差异类型: MISMATCH_DIFF_LABEL[m.diffType],
          核实状态: MISMATCH_STATUS_META[m.status].label,
          复核人: m.reviewedBy || '-',
          复核时间: m.reviewedAt || '-',
          复核说明: m.reviewNote || '-',
        }))
      : [{ 异常ID: '无此项异常', 对象Key: '-', 核实状态: '-' }];
  const ws5 = XLSX.utils.json_to_sheet(sheet5Rows);
  setColWidths(ws5, [20, 12, 18, 28, 18, 26, 44, 12, 12, 10, 14, 22, 22, 12, 22, 14, 20, 30]);
  XLSX.utils.book_append_sheet(wb, ws5, '大小或版本不一致');

  // Sheet6 存储流转与清理动作
  const sheet6Rows =
    batch.storageActions.length > 0
      ? batch.storageActions.map((a) => ({
          动作ID: a.id,
          动作类型: STORAGE_ACTION_META[a.actionType].label,
          动作标题: a.title,
          '源/目标': a.sourceTarget,
          涉及数量: a.totalCount,
          成功数: a.successCount,
          失败数: a.failCount,
          耗时: formatDuration(a.durationSec),
          操作人或任务: a.operator,
          执行时间: a.time,
          关联对象Key: a.objectKey || '-',
          清理原因: a.reason || '-',
          二次确认批次: a.confirmBatch || '-',
          摘要说明: a.summary,
        }))
      : [{ 动作ID: '本批次无存储流转动作', 动作类型: '-', 摘要说明: '-' }];
  const ws6 = XLSX.utils.json_to_sheet(sheet6Rows);
  setColWidths(ws6, [18, 16, 28, 36, 10, 8, 8, 10, 22, 20, 40, 28, 18, 42]);
  XLSX.utils.book_append_sheet(wb, ws6, '存储流转与清理动作');

  // Sheet7 复核记录
  const sheet7Rows =
    batch.reviewLogs.length > 0
      ? batch.reviewLogs.map((l) => ({
          流水ID: l.id,
          操作时间: l.time,
          操作人: l.operator,
          对象类型:
            l.targetType === 'batch'
              ? '对账批次'
              : l.targetType === 'missing'
              ? '索引缺对象'
              : l.targetType === 'orphan'
              ? '无引用对象'
              : '大小/版本不一致',
          目标编号: l.targetId,
          处置动作: l.action,
          复核结论: l.conclusion ? REVIEW_CONCLUSION_LABEL[l.conclusion] : '-',
          备注说明: l.note,
        }))
      : [{ 流水ID: '暂无复核记录', 操作时间: '-', 处置动作: '-' }];
  const ws7 = XLSX.utils.json_to_sheet(sheet7Rows);
  setColWidths(ws7, [20, 20, 16, 16, 20, 28, 16, 48]);
  XLSX.utils.book_append_sheet(wb, ws7, '复核记录');

  XLSX.writeFile(wb, `对象存储对账问题报告_${batch.batchNo}.xlsx`);
}

/** 仅导出区块2的正常处理中排除清单 */
export function exportExcludedObjectsExcel(batch: ReconciliationBatchRecord) {
  const rows = batch.excludedItems.map((e) => ({
    批次号: batch.batchNo,
    对象Key: e.objectKey,
    业务对象: e.businessObject,
    处理中类型: EXCLUDED_CATEGORY_META[e.category].label,
    状态更新时间: e.updatedAt,
    '预计可完成/备注': e.etaNote,
  }));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  setColWidths(ws, [20, 48, 32, 22, 20, 34]);
  XLSX.utils.book_append_sheet(wb, ws, '正常处理中排除清单');
  XLSX.writeFile(wb, `对账排除清单_${batch.batchNo}.xlsx`);
}
