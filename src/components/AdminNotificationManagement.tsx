import React, { useState, useMemo, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Mail,
  Send,
  Search,
  RotateCcw,
  Edit3,
  Eye,
  Power,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Loader2,
  Download,
  X,
  ArrowLeft,
  Save,
  RefreshCw,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Info,
  Sparkles,
  FileText,
  Lock,
} from 'lucide-react';
import {
  MAIL_COMPETITION_TYPES,
  MAIL_TEMPLATE_CATEGORIES,
  MAIL_QUEUE_STATUS_OPTIONS,
  getVariablesForCompetitionType,
  validateMailTemplateVariables,
  findMissingRequiredMailVariables,
  renderMailContent,
  buildSampleMailVariables,
  maskEmailAddress,
  isValidEmailAddress,
  formatNowDateTime,
  type MailCompetitionType,
  type MailTemplateCategory,
  type MailTemplateCode,
  type MailTemplateItem,
  type MailQueueRecord,
  type MailQueueStatus,
} from '../data/mailNotificationData';
import type { AuditLogEntry } from './AuthAndUserCenter';

interface AuditLogPayload extends Omit<AuditLogEntry, 'id' | 'time'> {}

const COMPETITION_TYPE_BADGE: Record<MailCompetitionType, string> = {
  防护赛: 'bg-sky-50 text-[#0284C7] border-sky-200',
  作品赛: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

// 支持半选状态的复选框（用于二级级联多选筛选器的业务类别节点）
const IndeterminateCheckbox: React.FC<{
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
}> = ({ checked, indeterminate, onChange }) => {
  const ref = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="rounded border-slate-300 cursor-pointer accent-[#0284C7] shrink-0"
    />
  );
};

// ============================================================================
// 一、邮件模板管理（预置 15 个独立模板，按防护赛/作品赛彻底拆分并含评审提醒；不可删除；
//     模板编码/名称/业务类别/赛事类别/触发节点只读；预览与测试发送无赛制切换）
// ============================================================================

interface AdminMailTemplatesManagementProps {
  templates: MailTemplateItem[];
  onUpdateTemplates: React.Dispatch<React.SetStateAction<MailTemplateItem[]>>;
  mailQueue: MailQueueRecord[];
  onUpdateMailQueue: React.Dispatch<React.SetStateAction<MailQueueRecord[]>>;
  adminName: string;
  onAddAuditLog?: (entry: AuditLogPayload) => void;
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminMailTemplatesManagement: React.FC<
  AdminMailTemplatesManagementProps
> = ({
  templates,
  onUpdateTemplates,
  mailQueue,
  onUpdateMailQueue,
  adminName,
  onAddAuditLog,
  onToast,
}) => {
  const [draftKeyword, setDraftKeyword] = useState('');
  const [draftCompetitionType, setDraftCompetitionType] = useState<
    '全部' | MailCompetitionType
  >('全部');
  const [draftCategory, setDraftCategory] = useState<'全部' | MailTemplateCategory>('全部');
  const [draftStatus, setDraftStatus] = useState<'全部' | '启用' | '停用'>('全部');

  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [appliedCompetitionType, setAppliedCompetitionType] = useState<
    '全部' | MailCompetitionType
  >('全部');
  const [appliedCategory, setAppliedCategory] = useState<'全部' | MailTemplateCategory>('全部');
  const [appliedStatus, setAppliedStatus] = useState<'全部' | '启用' | '停用'>('全部');

  // 编辑页面状态
  const [editingTemplate, setEditingTemplate] = useState<MailTemplateItem | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [lastFocusField, setLastFocusField] = useState<'subject' | 'body'>('body');

  // 预览弹窗（固定按模板所属赛制渲染，无防护赛/作品赛切换）
  const [previewTarget, setPreviewTarget] = useState<MailTemplateItem | null>(null);

  // 测试发送弹窗（固定按模板所属赛制渲染，无防护赛/作品赛选择）
  const [testSendTarget, setTestSendTarget] = useState<MailTemplateItem | null>(null);
  const [testEmail, setTestEmail] = useState('');
  const [testEmailError, setTestEmailError] = useState<string | null>(null);

  // 恢复默认二次确认弹窗
  const [restoreConfirmTarget, setRestoreConfirmTarget] =
    useState<MailTemplateItem | null>(null);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    if (onToast) onToast(msg, type);
  };

  const filteredTemplates = useMemo(() => {
    const kw = appliedKeyword.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (kw) {
        const hit =
          tpl.name.toLowerCase().includes(kw) ||
          tpl.code.toLowerCase().includes(kw) ||
          tpl.triggerNode.toLowerCase().includes(kw);
        if (!hit) return false;
      }
      if (
        appliedCompetitionType !== '全部' &&
        tpl.competitionType !== appliedCompetitionType
      ) {
        return false;
      }
      if (appliedCategory !== '全部' && tpl.category !== appliedCategory) {
        return false;
      }
      if (appliedStatus === '启用' && !tpl.enabled) return false;
      if (appliedStatus === '停用' && tpl.enabled) return false;
      return true;
    });
  }, [
    templates,
    appliedKeyword,
    appliedCompetitionType,
    appliedCategory,
    appliedStatus,
  ]);

  const handleSearch = () => {
    setAppliedKeyword(draftKeyword);
    setAppliedCompetitionType(draftCompetitionType);
    setAppliedCategory(draftCategory);
    setAppliedStatus(draftStatus);
  };

  const handleReset = () => {
    setDraftKeyword('');
    setDraftCompetitionType('全部');
    setDraftCategory('全部');
    setDraftStatus('全部');
    setAppliedKeyword('');
    setAppliedCompetitionType('全部');
    setAppliedCategory('全部');
    setAppliedStatus('全部');
  };

  const openEdit = (tpl: MailTemplateItem) => {
    setEditingTemplate({ ...tpl });
    setEditError(null);
    setLastFocusField('body');
  };

  // 快捷插入当前赛制可用的统一变量占位符
  const handleInsertVariable = (placeholder: string) => {
    if (!editingTemplate) return;
    if (lastFocusField === 'subject' && subjectInputRef.current) {
      const el = subjectInputRef.current;
      const start = el.selectionStart ?? editingTemplate.subject.length;
      const end = el.selectionEnd ?? start;
      const next =
        editingTemplate.subject.slice(0, start) +
        placeholder +
        editingTemplate.subject.slice(end);
      setEditingTemplate({ ...editingTemplate, subject: next });
      setTimeout(() => {
        el.focus();
        el.setSelectionRange(start + placeholder.length, start + placeholder.length);
      }, 0);
      return;
    }
    const el = bodyTextareaRef.current;
    const start = el?.selectionStart ?? editingTemplate.body.length;
    const end = el?.selectionEnd ?? start;
    const next =
      editingTemplate.body.slice(0, start) +
      placeholder +
      editingTemplate.body.slice(end);
    setEditingTemplate({ ...editingTemplate, body: next });
    setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(start + placeholder.length, start + placeholder.length);
      }
    }, 0);
  };

  // 仅校验当前模板所属赛制（及特定模板）允许的占位符
  const liveVarValidation = useMemo(() => {
    if (!editingTemplate) return { valid: true, invalidVars: [] as string[] };
    const subj = validateMailTemplateVariables(
      editingTemplate.subject,
      editingTemplate.competitionType,
      editingTemplate.code
    );
    const body = validateMailTemplateVariables(
      editingTemplate.body,
      editingTemplate.competitionType,
      editingTemplate.code
    );
    const combinedInvalid = Array.from(
      new Set([...subj.invalidVars, ...body.invalidVars])
    );
    return { valid: combinedInvalid.length === 0, invalidVars: combinedInvalid };
  }, [editingTemplate]);

  const handleSaveTemplate = () => {
    if (!editingTemplate) return;
    if (!editingTemplate.subject.trim()) {
      setEditError('邮件主题不能为空');
      return;
    }
    if (!editingTemplate.body.trim()) {
      setEditError('邮件正文不能为空');
      return;
    }
    if (!liveVarValidation.valid) {
      setEditError(
        `检测到不适用于当前模板或未注册的占位符变量：${liveVarValidation.invalidVars.join(
          '、'
        )}。请仅使用右侧列出的统一占位符。`
      );
      return;
    }
    const missingRequired = findMissingRequiredMailVariables(
      editingTemplate.subject,
      editingTemplate.body,
      editingTemplate.competitionType,
      editingTemplate.code
    );
    if (missingRequired.length > 0) {
      setEditError(
        `当前模板缺少以下必填变量占位符，请补充后再保存：${missingRequired.join('、')}`
      );
      return;
    }

    const original = templates.find((t) => t.id === editingTemplate.id);
    const now = formatNowDateTime();
    const updated: MailTemplateItem = {
      ...editingTemplate,
      // 模板编码、模板名称、业务类别、赛事类别、触发节点均严格保持原只读值
      code: original ? original.code : editingTemplate.code,
      name: original ? original.name : editingTemplate.name,
      category: original ? original.category : editingTemplate.category,
      competitionType: original
        ? original.competitionType
        : editingTemplate.competitionType,
      triggerNode: original ? original.triggerNode : editingTemplate.triggerNode,
      subject: editingTemplate.subject.trim(),
      body: editingTemplate.body,
      updatedAt: now,
      updatedBy: adminName,
    };

    onUpdateTemplates((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.16.8.12',
      location: '北京',
      device: 'Windows 11 / Chrome 130.0',
      action: '编辑邮件模板',
      behaviorType: '权限与配置变更',
      businessObject: `邮件模板 · ${updated.name}（${updated.code}）`,
      configModule: '通知管理 / 邮件模板管理',
      result: '成功',
      detail: `模板编码：${updated.code}｜赛事类别：${updated.competitionType}｜业务类别：${updated.category}｜状态：${
        updated.enabled ? '启用' : '停用'
      }｜主题：${updated.subject}`,
    });
    setEditError(null);
    setEditingTemplate(null);
    notify(`邮件模板【${updated.name}】已保存并生效！`);
  };

  const handleToggleEnabled = (tpl: MailTemplateItem) => {
    const nextEnabled = !tpl.enabled;
    const now = formatNowDateTime();
    onUpdateTemplates((prev) =>
      prev.map((t) =>
        t.id === tpl.id
          ? { ...t, enabled: nextEnabled, updatedAt: now, updatedBy: adminName }
          : t
      )
    );
    if (editingTemplate?.id === tpl.id) {
      setEditingTemplate({
        ...editingTemplate,
        enabled: nextEnabled,
        updatedAt: now,
        updatedBy: adminName,
      });
    }
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.16.8.12',
      location: '北京',
      device: 'Windows 11 / Chrome 130.0',
      action: `${nextEnabled ? '启用' : '停用'}邮件模板`,
      behaviorType: '权限与配置变更',
      businessObject: `邮件模板 · ${tpl.name}（${tpl.code}）`,
      configModule: '通知管理 / 邮件模板管理',
      result: '成功',
      detail: `将【${tpl.competitionType}】邮件模板【${tpl.name}（${tpl.code}）】状态切换为：${
        nextEnabled ? '启用' : '停用'
      }`,
    });
    notify(`已${nextEnabled ? '启用' : '停用'}模板【${tpl.name}】`, 'success');
  };

  const handleConfirmRestoreDefault = () => {
    if (!restoreConfirmTarget) return;
    const now = formatNowDateTime();
    const target = restoreConfirmTarget;
    onUpdateTemplates((prev) =>
      prev.map((t) =>
        t.id === target.id
          ? {
              ...t,
              subject: t.defaultSubject,
              body: t.defaultBody,
              updatedAt: now,
              updatedBy: adminName,
            }
          : t
      )
    );
    if (editingTemplate?.id === target.id) {
      setEditingTemplate({
        ...editingTemplate,
        subject: target.defaultSubject,
        body: target.defaultBody,
        updatedAt: now,
        updatedBy: adminName,
      });
      setEditError(null);
    }
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.16.8.12',
      location: '北京',
      device: 'Windows 11 / Chrome 130.0',
      action: '恢复邮件模板默认内容',
      behaviorType: '权限与配置变更',
      businessObject: `邮件模板 · ${target.name}（${target.code}）`,
      configModule: '通知管理 / 邮件模板管理',
      result: '成功',
      detail: `已将【${target.name}（${target.code}）】的主题与正文恢复为系统默认内容（不影响历史发送队列快照）。`,
    });
    setRestoreConfirmTarget(null);
    notify(`已恢复模板【${target.name}】的系统默认主题与正文`);
  };

  const handleOpenTestSend = (tpl: MailTemplateItem) => {
    setTestSendTarget(tpl);
    setTestEmail('');
    setTestEmailError(null);
  };

  const handleConfirmTestSend = () => {
    if (!testSendTarget) return;
    const trimmed = testEmail.trim();
    if (!trimmed) {
      setTestEmailError('请输入测试接收邮箱');
      return;
    }
    if (!isValidEmailAddress(trimmed)) {
      setTestEmailError('邮箱格式不正确，请输入有效邮箱地址');
      return;
    }
    const now = formatNowDateTime();
    const datePart = now.slice(0, 10).replace(/-/g, '');
    const seq = mailQueue.length + 1;
    const vars = buildSampleMailVariables(
      testSendTarget.competitionType,
      testSendTarget.code
    );
    const subjectSnapshot = `[测试] ${renderMailContent(
      testSendTarget.subject,
      vars
    )}`;
    const bodySnapshot = renderMailContent(testSendTarget.body, vars);
    const newRecord: MailQueueRecord = {
      id: `MQ-${datePart}-${String(seq).padStart(4, '0')}`,
      templateCode: testSendTarget.code,
      templateName: testSendTarget.name,
      competitionType: testSendTarget.competitionType,
      category: testSendTarget.category,
      recipientName: `测试接收（${adminName}）`,
      recipientEmail: trimmed,
      relatedObject: `测试发送 · ${testSendTarget.competitionType}示例`,
      status: '发送成功',
      retryCount: 0,
      maxRetries: 3,
      createdAt: now,
      lastSentAt: now,
      subjectSnapshot,
      bodySnapshot,
      isTest: true,
      traces: [
        {
          id: `tr-test-1-${Date.now()}`,
          time: now,
          stage: '入队',
          status: 'info',
          detail: `管理员【${adminName}】发起模板测试发送（模板：${testSendTarget.code}，赛制：${testSendTarget.competitionType}）。`,
        },
        {
          id: `tr-test-2-${Date.now() + 1}`,
          time: now,
          stage: '发送成功',
          status: 'success',
          detail: `测试邮件已投递至 ${maskEmailAddress(trimmed)}（250 OK）。`,
        },
      ],
    };

    onUpdateMailQueue((prev) => [newRecord, ...prev]);
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.16.8.12',
      location: '北京',
      device: 'Windows 11 / Chrome 130.0',
      action: '测试发送邮件模板',
      behaviorType: '权限与配置变更',
      businessObject: `邮件模板 · ${testSendTarget.name}（${testSendTarget.code}）`,
      configModule: '通知管理 / 邮件模板管理',
      result: '成功',
      detail: `测试邮箱：${maskEmailAddress(trimmed)}｜赛事类别：${
        testSendTarget.competitionType
      }｜队列任务号：${newRecord.id}`,
    });
    setTestSendTarget(null);
    notify(`测试邮件已发送至 ${maskEmailAddress(trimmed)}，并记入发送队列`);
  };

  // ==================== 渲染：模板编辑页 ====================
  if (editingTemplate) {
    const scopedVariables = getVariablesForCompetitionType(
      editingTemplate.competitionType,
      editingTemplate.code
    );
    const subjectInvalid = !validateMailTemplateVariables(
      editingTemplate.subject,
      editingTemplate.competitionType,
      editingTemplate.code
    ).valid;
    const bodyInvalid = !validateMailTemplateVariables(
      editingTemplate.body,
      editingTemplate.competitionType,
      editingTemplate.code
    ).valid;

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditingTemplate(null)}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer transition-colors"
              title="返回模板列表"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                编辑邮件模板
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                模板编码、模板名称、业务类别、赛事类别与触发节点均只读不可变更；仅支持编辑启用状态、邮件主题与正文，修改不影响历史发送队列快照
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${
                COMPETITION_TYPE_BADGE[editingTemplate.competitionType]
              }`}
            >
              {editingTemplate.competitionType}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-mono font-bold text-slate-700">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              {editingTemplate.code}
            </span>
          </div>
        </div>

        {editError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <span>{editError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* 左 2 列：基础信息（只读） + 启用状态 + 主题与正文 */}
          <div className="xl:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#0284C7]" />
                  <h3 className="text-sm font-extrabold text-slate-900">基础信息</h3>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Lock className="w-3 h-3" />
                  基础元数据由系统预置，不支持修改
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1.5">
                    模板编码（只读）
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingTemplate.code}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 font-mono outline-none cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1.5">
                    模板名称（只读）
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingTemplate.name}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 outline-none cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1.5">
                    业务类别（只读）
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingTemplate.category}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 outline-none cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1.5">
                    赛事类别（只读）
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingTemplate.competitionType}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 outline-none cursor-not-allowed"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1.5">
                    触发节点（只读）
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingTemplate.triggerNode}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 outline-none cursor-not-allowed"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
                  <div className="text-[11px] text-slate-500 flex items-center gap-2">
                    <Info className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                    <span>默认接收对象：{editingTemplate.recipientsDesc}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-slate-700">启用状态：</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTemplate({
                          ...editingTemplate,
                          enabled: !editingTemplate.enabled,
                        })
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                        editingTemplate.enabled ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          editingTemplate.enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    <span
                      className={`font-bold ${
                        editingTemplate.enabled
                          ? 'text-emerald-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {editingTemplate.enabled ? '已启用' : '已停用'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#0284C7]" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    邮件主题与正文
                  </h3>
                </div>
                {!liveVarValidation.valid ? (
                  <span className="text-[11px] font-bold text-red-600 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    存在不适用变量：{liveVarValidation.invalidVars.join('、')}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    变量占位符校验通过
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  邮件主题 <span className="text-red-500">*</span>
                </label>
                <input
                  ref={subjectInputRef}
                  type="text"
                  onFocus={() => setLastFocusField('subject')}
                  value={editingTemplate.subject}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      subject: e.target.value,
                    })
                  }
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-colors ${
                    subjectInvalid
                      ? 'border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-300 focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100'
                  }`}
                  placeholder="例如：报名提交成功确认 - {赛事名称}"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-700">
                    邮件正文（支持纯文本 / Markdown）{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    点击右侧变量可插入光标处（当前焦点：
                    {lastFocusField === 'subject' ? '邮件主题' : '邮件正文'}）
                  </span>
                </div>
                <textarea
                  ref={bodyTextareaRef}
                  rows={12}
                  onFocus={() => setLastFocusField('body')}
                  value={editingTemplate.body}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, body: e.target.value })
                  }
                  className={`w-full px-3.5 py-3 rounded-xl border text-xs sm:text-sm leading-relaxed font-mono outline-none transition-colors resize-y ${
                    bodyInvalid
                      ? 'border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-300 focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100'
                  }`}
                />
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  提示：当前为【{editingTemplate.competitionType}】独立模板，仅支持插入右侧列出的该赛制专属占位符，保存时系统将自动拦截非本赛制或未注册的变量。
                </p>
              </div>
            </div>
          </div>

          {/* 右 1 列：当前赛制适用变量说明与示例值 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3 h-fit xl:sticky xl:top-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0284C7]" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  变量说明与示例值
                </h3>
              </div>
              <span
                className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                  COMPETITION_TYPE_BADGE[editingTemplate.competitionType]
                }`}
              >
                适用：{editingTemplate.competitionType}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {editingTemplate.code === 'MAIL_REVIEW_ASSIGN_REMIND'
                ? `当前模板仅支持以下 ${scopedVariables.length} 项评审提醒专属变量（全部必填），点击标签即可插入光标处：`
                : `仅展示【${editingTemplate.competitionType}】支持的统一占位符（共 ${scopedVariables.length} 项），点击标签即可插入光标处：`}
            </p>
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {scopedVariables.map((v) => {
                const sample =
                  editingTemplate.competitionType === '作品赛'
                    ? v.sampleWorks
                    : v.sampleDefense;
                return (
                  <div
                    key={v.key}
                    className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-sky-50/50 hover:border-sky-200 transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleInsertVariable(v.placeholder)}
                          className="px-2 py-0.5 rounded-md bg-sky-100 hover:bg-[#0284C7] text-[#0284C7] hover:text-white font-mono text-[11px] font-bold cursor-pointer transition-colors"
                          title={`点击插入 ${v.placeholder}`}
                        >
                          {v.placeholder}
                        </button>
                        {v.required && (
                          <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold shrink-0">
                            必填
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-slate-600 shrink-0">
                        {v.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">{v.desc}</p>
                    <p className="text-[10px] text-slate-400 truncate" title={sample}>
                      示例：{sample || '-'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 底部操作栏 */}
        <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3 sticky bottom-3">
          <button
            type="button"
            onClick={() => setEditingTemplate(null)}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            返回列表
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setRestoreConfirmTarget(editingTemplate)}
              className="px-4 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-700 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              恢复默认
            </button>
            <button
              type="button"
              onClick={() => setPreviewTarget(editingTemplate)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              预览
            </button>
            <button
              type="button"
              onClick={() => handleOpenTestSend(editingTemplate)}
              className="px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-bold text-[#0284C7] flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              测试发送
            </button>
            <button
              type="button"
              onClick={handleSaveTemplate}
              className="px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              保存
            </button>
          </div>
        </div>

        {renderModals()}
      </div>
    );
  }

  function renderModals() {
    return (
      <>
        {/* 预览弹窗（严格按模板所属赛制直接渲染，无防护赛/作品赛切换） */}
        {previewTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="px-5 py-3.5 bg-gradient-to-r from-[#0284C7] to-[#0369A1] flex items-center justify-between text-white">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  <h3 className="text-sm font-extrabold text-white">
                    邮件模板预览 · {previewTarget.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewTarget(null)}
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-xs text-slate-500">
                    模板编码：
                    <strong className="font-mono text-slate-700">
                      {previewTarget.code}
                    </strong>
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-semibold">
                      {previewTarget.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border font-bold ${
                        COMPETITION_TYPE_BADGE[previewTarget.competitionType]
                      }`}
                    >
                      {previewTarget.competitionType}
                    </span>
                  </div>
                </div>

                {(() => {
                  const vars = buildSampleMailVariables(
                    previewTarget.competitionType,
                    previewTarget.code
                  );
                  const subj = renderMailContent(previewTarget.subject, vars);
                  const body = renderMailContent(previewTarget.body, vars);
                  return (
                    <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                      <div className="px-4 py-3 bg-white border-b border-slate-200 space-y-1.5 text-xs">
                        <div className="flex gap-2">
                          <span className="text-slate-400 w-14 shrink-0">发件人：</span>
                          <span className="text-slate-700">
                            XX杯大赛组委会 &lt;noreply@contest.example.edu.cn&gt;
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <span className="text-slate-400 w-14 shrink-0">收件人：</span>
                          <span className="text-slate-700">
                            {vars['专家姓名'] || vars['姓名']} &lt;
                            {previewTarget.code === 'MAIL_REVIEW_ASSIGN_REMIND'
                              ? 'zh***@tsinghua.edu.cn'
                              : previewTarget.competitionType === '作品赛'
                              ? 'zh***@buaa.edu.cn'
                              : 'li***@buaa.edu.cn'}
                            &gt;
                          </span>
                        </div>
                        <div className="flex gap-2 pt-1 border-t border-slate-100">
                          <span className="text-slate-400 w-14 shrink-0">主题：</span>
                          <span className="font-extrabold text-slate-900">{subj}</span>
                        </div>
                      </div>
                      <div className="p-5 bg-white text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {body}
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewTarget(null)}
                  className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 测试发送弹窗（固定使用模板所属赛制示例变量，无防护赛/作品赛选择） */}
        {testSendTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
              <div className="px-5 py-3.5 bg-gradient-to-r from-[#0284C7] to-[#0369A1] flex items-center justify-between text-white">
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4" />
                  <h3 className="text-sm font-extrabold text-white">
                    测试发送 · {testSendTarget.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTestSendTarget(null)}
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">模板编码：</span>
                    <span className="font-mono font-bold text-slate-700">
                      {testSendTarget.code}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">适用赛制与类别：</span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-semibold text-[11px]">
                        {testSendTarget.category}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border font-bold text-[11px] ${
                          COMPETITION_TYPE_BADGE[testSendTarget.competitionType]
                        }`}
                      >
                        {testSendTarget.competitionType}
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    测试接收邮箱 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => {
                      setTestEmail(e.target.value);
                      setTestEmailError(null);
                    }}
                    placeholder="例如：admin@buaa.edu.cn"
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${
                      testEmailError
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-slate-300 focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100'
                    }`}
                  />
                  {testEmailError && (
                    <p className="text-red-600 mt-1 text-[11px]">{testEmailError}</p>
                  )}
                </div>
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-[11px] text-slate-600 leading-relaxed">
                  系统将自动使用【{testSendTarget.competitionType}】对应示例变量渲染测试邮件，主题自动添加{' '}
                  <strong className="text-slate-800">[测试]</strong>{' '}
                  前缀，发送后同步写入【发送队列】及系统操作审计日志。
                </div>
              </div>
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTestSendTarget(null)}
                  className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmTestSend}
                  className="px-4 py-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-xs font-bold text-white cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  确认发送
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 恢复默认二次确认弹窗 */}
        {restoreConfirmTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
              <div className="px-5 py-3.5 bg-amber-600 flex items-center justify-between text-white">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4" />
                  <h3 className="text-sm font-extrabold text-white">
                    确认恢复系统默认模板
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRestoreConfirmTarget(null)}
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>
                  确定将模板{' '}
                  <strong className="text-slate-900">
                    【{restoreConfirmTarget.name}】（{restoreConfirmTarget.code}）
                  </strong>{' '}
                  的主题与正文恢复为系统预置默认内容吗？
                </p>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                  恢复默认仅更新当前模板配置，<strong>不会影响</strong>
                  历史【发送队列】中已冻结的主题与正文快照。
                </div>
              </div>
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestoreConfirmTarget(null)}
                  className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRestoreDefault}
                  className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-xs font-bold text-white cursor-pointer"
                >
                  确认恢复默认
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // ==================== 渲染：模板列表页 ====================
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            邮件模板管理
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            管理系统预置的 {templates.length} 个独立通知邮件模板（四大业务类别均按“防护赛 / 作品赛”彻底拆分，不可删除），支持启停控制、主题与正文编辑、变量校验、预览、测试发送及一键恢复默认
          </p>
        </div>
        <div className="text-xs text-slate-500 flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shrink-0">
          <span>
            模板总数：
            <strong className="text-slate-900 font-mono-num">
              {templates.length}
            </strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            已启用：
            <strong className="text-emerald-600 font-mono-num">
              {templates.filter((t) => t.enabled).length}
            </strong>
          </span>
        </div>
      </div>

      {/* 筛选查询区 */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-600 mb-1">
              模板名称 / 编码
            </label>
            <input
              type="text"
              value={draftKeyword}
              onChange={(e) => setDraftKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="搜索模板名称或编码..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100 outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">赛事类别</label>
            <select
              value={draftCompetitionType}
              onChange={(e) =>
                setDraftCompetitionType(
                  e.target.value as '全部' | MailCompetitionType
                )
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0284C7] outline-none bg-white"
            >
              <option value="全部">全部赛制</option>
              {MAIL_COMPETITION_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">业务类别</label>
            <select
              value={draftCategory}
              onChange={(e) =>
                setDraftCategory(e.target.value as '全部' | MailTemplateCategory)
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0284C7] outline-none bg-white"
            >
              <option value="全部">全部类别</option>
              {MAIL_TEMPLATE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">启用状态</label>
            <select
              value={draftStatus}
              onChange={(e) =>
                setDraftStatus(e.target.value as '全部' | '启用' | '停用')
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0284C7] outline-none bg-white"
            >
              <option value="全部">全部状态</option>
              <option value="启用">已启用</option>
              <option value="停用">已停用</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={handleSearch}
              className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              查询
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置
            </button>
          </div>
        </div>
      </div>

      {/* 模板列表区 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[1160px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="px-4 py-3 whitespace-nowrap">模板编码</th>
                <th className="px-4 py-3 whitespace-nowrap">模板名称</th>
                <th className="px-4 py-3 whitespace-nowrap">赛事类别</th>
                <th className="px-4 py-3 whitespace-nowrap">业务类别</th>
                <th className="px-4 py-3">触发节点</th>
                <th className="px-4 py-3 whitespace-nowrap">状态</th>
                <th className="px-4 py-3 whitespace-nowrap">更新时间</th>
                <th className="px-4 py-3 whitespace-nowrap">更新人</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTemplates.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    暂无匹配的邮件模板
                  </td>
                </tr>
              ) : (
                filteredTemplates.map((tpl) => (
                  <tr key={tpl.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      {tpl.code}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{tpl.name}</span>
                        {tpl.isPreset && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0284C7] text-[10px] font-bold">
                            默认
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded border font-bold text-[11px] ${
                          COMPETITION_TYPE_BADGE[tpl.competitionType]
                        }`}
                      >
                        {tpl.competitionType}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-[11px]">
                        {tpl.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 max-w-[260px]">
                      {tpl.triggerNode}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {tpl.enabled ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          启用
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200 font-bold text-[11px]">
                          <XCircle className="w-3 h-3" />
                          停用
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-slate-500 whitespace-nowrap">
                      {tpl.updatedAt}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {tpl.updatedBy}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(tpl)}
                          className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] font-bold cursor-pointer inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          编辑
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(tpl)}
                          className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer inline-flex items-center gap-1 ${
                            tpl.enabled
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {tpl.enabled ? '停用' : '启用'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewTarget(tpl)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold cursor-pointer"
                        >
                          预览
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenTestSend(tpl)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-sky-200 hover:bg-sky-50 text-[#0284C7] font-bold cursor-pointer"
                        >
                          测试发送
                        </button>
                        <button
                          type="button"
                          onClick={() => setRestoreConfirmTarget(tpl)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold cursor-pointer"
                        >
                          恢复默认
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

      {renderModals()}
    </div>
  );
};

// ============================================================================
// 二、发送队列管理（支持“业务类别-模板”二级级联多选筛选、勾选/筛选导出 Excel、
//     详情冻结快照与轨迹时间线、发送失败与已退信均支持手动重试）
// ============================================================================

interface AdminMailQueueManagementProps {
  mailQueue: MailQueueRecord[];
  onUpdateMailQueue: React.Dispatch<React.SetStateAction<MailQueueRecord[]>>;
  templates: MailTemplateItem[];
  adminName: string;
  onAddAuditLog?: (entry: AuditLogPayload) => void;
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

const QUEUE_STATUS_BADGE: Record<
  MailQueueStatus,
  { className: string; icon: React.ReactNode }
> = {
  待发送: {
    className: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: <Clock className="w-3 h-3" />,
  },
  发送中: {
    className: 'bg-sky-50 text-[#0284C7] border-sky-200',
    icon: <Loader2 className="w-3 h-3 animate-spin" />,
  },
  发送成功: {
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <CheckCircle2 className="w-3 h-3" />,
  },
  发送失败: {
    className: 'bg-red-50 text-[#F53F3F] border-red-200',
    icon: <XCircle className="w-3 h-3" />,
  },
  已退信: {
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: <AlertTriangle className="w-3 h-3" />,
  },
  已跳过: {
    className: 'bg-slate-100 text-slate-600 border-slate-300',
    icon: <Info className="w-3 h-3" />,
  },
};

export const AdminMailQueueManagement: React.FC<
  AdminMailQueueManagementProps
> = ({
  mailQueue,
  onUpdateMailQueue,
  templates,
  adminName,
  onAddAuditLog,
  onToast,
}) => {
  const [draftRecipient, setDraftRecipient] = useState('');
  const [draftSelectedCodes, setDraftSelectedCodes] = useState<MailTemplateCode[]>([]);
  const [draftStatus, setDraftStatus] = useState<'全部' | MailQueueStatus>('全部');
  const [draftObject, setDraftObject] = useState('');
  const [draftStartDate, setDraftStartDate] = useState('');
  const [draftEndDate, setDraftEndDate] = useState('');

  const [appliedRecipient, setAppliedRecipient] = useState('');
  const [appliedSelectedCodes, setAppliedSelectedCodes] = useState<MailTemplateCode[]>([]);
  const [appliedStatus, setAppliedStatus] = useState<'全部' | MailQueueStatus>('全部');
  const [appliedObject, setAppliedObject] = useState('');
  const [appliedStartDate, setAppliedStartDate] = useState('');
  const [appliedEndDate, setAppliedEndDate] = useState('');

  // 二级级联多选弹出层状态
  const [cascadeOpen, setCascadeOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<
    Record<MailTemplateCategory, boolean>
  >({
    报名提交确认: true,
    资格审核结果: true,
    评审提醒: true,
    赛前提醒: true,
    结果告知: true,
  });
  const cascadeRef = useRef<HTMLDivElement | null>(null);

  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const dateRangeRef = useRef<HTMLDivElement | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (
        dateRangeRef.current &&
        !dateRangeRef.current.contains(e.target as Node)
      ) {
        setDateRangeOpen(false);
      }
      if (
        cascadeRef.current &&
        !cascadeRef.current.contains(e.target as Node)
      ) {
        setCascadeOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    if (onToast) onToast(msg, type);
  };

  // 按业务类别分组的模板树
  const categoryTree = useMemo(() => {
    return MAIL_TEMPLATE_CATEGORIES.map((category) => ({
      category,
      items: templates.filter((t) => t.category === category),
    })).filter((g) => g.items.length > 0);
  }, [templates]);

  const toggleCategoryExpand = (cat: MailTemplateCategory) => {
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const toggleCategorySelectAll = (items: MailTemplateItem[]) => {
    const codes = items.map((t) => t.code);
    const allChecked = codes.every((c) => draftSelectedCodes.includes(c));
    if (allChecked) {
      setDraftSelectedCodes((prev) => prev.filter((c) => !codes.includes(c)));
    } else {
      setDraftSelectedCodes((prev) => Array.from(new Set([...prev, ...codes])));
    }
  };

  const toggleTemplateCode = (code: MailTemplateCode) => {
    setDraftSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const cascadeSummaryLabel = useMemo(() => {
    if (draftSelectedCodes.length === 0) return '全部类别 / 模板';
    const fullMatchedCats = categoryTree.filter(
      (g) =>
        g.items.length > 0 &&
        g.items.every((t) => draftSelectedCodes.includes(t.code))
    );
    if (
      fullMatchedCats.length === 1 &&
      fullMatchedCats[0].items.length === draftSelectedCodes.length
    ) {
      return `${fullMatchedCats[0].category}（${draftSelectedCodes.length}）`;
    }
    return `已选 ${draftSelectedCodes.length} 个模板`;
  }, [draftSelectedCodes, categoryTree]);

  const detailTarget = useMemo(
    () => mailQueue.find((r) => r.id === detailTargetId) || null,
    [mailQueue, detailTargetId]
  );

  const filteredQueue = useMemo(() => {
    const recKw = appliedRecipient.trim().toLowerCase();
    const objKw = appliedObject.trim().toLowerCase();
    return mailQueue.filter((item) => {
      if (recKw) {
        const hit =
          item.recipientName.toLowerCase().includes(recKw) ||
          item.recipientEmail.toLowerCase().includes(recKw) ||
          maskEmailAddress(item.recipientEmail).toLowerCase().includes(recKw);
        if (!hit) return false;
      }
      if (
        appliedSelectedCodes.length > 0 &&
        !appliedSelectedCodes.includes(item.templateCode)
      ) {
        return false;
      }
      if (appliedStatus !== '全部' && item.status !== appliedStatus) {
        return false;
      }
      if (objKw && !item.relatedObject.toLowerCase().includes(objKw)) {
        return false;
      }
      if (appliedStartDate) {
        if (item.createdAt.slice(0, 10) < appliedStartDate) return false;
      }
      if (appliedEndDate) {
        if (item.createdAt.slice(0, 10) > appliedEndDate) return false;
      }
      return true;
    });
  }, [
    mailQueue,
    appliedRecipient,
    appliedSelectedCodes,
    appliedStatus,
    appliedObject,
    appliedStartDate,
    appliedEndDate,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredQueue.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedQueue = useMemo(
    () => filteredQueue.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredQueue, safePage, pageSize]
  );

  const pageIds = pagedQueue.map((r) => r.id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSearch = () => {
    setAppliedRecipient(draftRecipient);
    setAppliedSelectedCodes([...draftSelectedCodes]);
    setAppliedStatus(draftStatus);
    setAppliedObject(draftObject);
    setAppliedStartDate(draftStartDate);
    setAppliedEndDate(draftEndDate);
    setCurrentPage(1);
    setDateRangeOpen(false);
    setCascadeOpen(false);
  };

  const handleReset = () => {
    setDraftRecipient('');
    setDraftSelectedCodes([]);
    setDraftStatus('全部');
    setDraftObject('');
    setDraftStartDate('');
    setDraftEndDate('');
    setAppliedRecipient('');
    setAppliedSelectedCodes([]);
    setAppliedStatus('全部');
    setAppliedObject('');
    setAppliedStartDate('');
    setAppliedEndDate('');
    setCurrentPage(1);
    setSelectedIds([]);
    setDateRangeOpen(false);
    setCascadeOpen(false);
  };

  const applyQuickRange = (preset: '7d' | 'month' | 'year') => {
    const today = '2026-10-28';
    if (preset === '7d') {
      setDraftStartDate('2026-10-22');
      setDraftEndDate(today);
    } else if (preset === 'month') {
      setDraftStartDate('2026-10-01');
      setDraftEndDate(today);
    } else {
      setDraftStartDate('2026-01-01');
      setDraftEndDate('2026-12-31');
    }
  };

  const handleManualRetry = (record: MailQueueRecord) => {
    if (record.status !== '发送失败' && record.status !== '已退信') return;
    const prevStatus = record.status;
    const now = formatNowDateTime();
    onUpdateMailQueue((prev) =>
      prev.map((item) =>
        item.id === record.id
          ? {
              ...item,
              status: '发送中',
              lastSentAt: now,
              errorReason: undefined,
              bounceTime: undefined,
              traces: [
                ...item.traces,
                {
                  id: `tr-manual-${Date.now()}`,
                  time: now,
                  stage: '手动重试',
                  status: 'info',
                  detail: `管理员【${adminName}】针对原【${prevStatus}】任务发起手动重试，重新投递至 ${maskEmailAddress(
                    item.recipientEmail
                  )}。`,
                },
              ],
            }
          : item
      )
    );
    onAddAuditLog?.({
      operator: adminName,
      ip: '10.16.8.12',
      location: '北京',
      device: 'Windows 11 / Chrome 130.0',
      action: '手动重试邮件发送任务',
      behaviorType: '权限与配置变更',
      businessObject: `发送队列 · ${record.id}（${record.templateName}）`,
      configModule: '通知管理 / 发送队列',
      result: '成功',
      detail: `收件人：${record.recipientName}（${maskEmailAddress(
        record.recipientEmail
      )}）｜赛事类别：${record.competitionType}｜关联对象：${record.relatedObject}`,
    });
    notify(`已触发任务【${record.id}】手动重试`);

    window.setTimeout(() => {
      const doneTime = formatNowDateTime();
      onUpdateMailQueue((prev) =>
        prev.map((item) =>
          item.id === record.id && item.status === '发送中'
            ? {
                ...item,
                status: '发送成功',
                lastSentAt: doneTime,
                errorReason: undefined,
                traces: [
                  ...item.traces,
                  {
                    id: `tr-manual-ok-${Date.now()}`,
                    time: doneTime,
                    stage: '发送成功',
                    status: 'success',
                    detail: '手动重试投递成功，邮件服务商已接收（250 OK）。',
                  },
                ],
              }
            : item
        )
      );
    }, 1000);
  };

  const handleExportExcel = (scope: 'selected' | 'filtered') => {
    const targetRows =
      scope === 'selected'
        ? filteredQueue.filter((r) => selectedIds.includes(r.id))
        : filteredQueue;
    if (targetRows.length === 0) {
      notify('当前没有可导出的发送队列记录', 'error');
      return;
    }

    const rows = targetRows.map((r) => ({
      任务ID: r.id,
      赛事类别: r.competitionType,
      业务类别: r.category,
      模板编码: r.templateCode,
      模板名称: r.templateName,
      收件人姓名: r.recipientName,
      收件人邮箱_脱敏: r.recipientEmail
        ? maskEmailAddress(r.recipientEmail)
        : '未绑定邮箱',
      关联业务对象: r.relatedObject,
      状态: r.status,
      重试次数: `${r.retryCount}/${r.maxRetries}`,
      '跳过/失败/退信原因': r.skipReason || r.errorReason || '-',
      创建时间: r.createdAt,
      最后发送时间: r.lastSentAt || '-',
      邮件主题快照: r.subjectSnapshot,
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 20 },
      { wch: 10 },
      { wch: 14 },
      { wch: 28 },
      { wch: 26 },
      { wch: 12 },
      { wch: 24 },
      { wch: 42 },
      { wch: 10 },
      { wch: 10 },
      { wch: 36 },
      { wch: 20 },
      { wch: 20 },
      { wch: 44 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '邮件发送队列台账');
    const dateStamp = formatNowDateTime().slice(0, 10).replace(/-/g, '');
    XLSX.writeFile(
      wb,
      `邮件发送队列_${scope === 'selected' ? '已选' : '筛选'}_${dateStamp}.xlsx`
    );

    onAddAuditLog?.({
      operator: adminName,
      ip: '10.16.8.12',
      location: '北京',
      device: 'Windows 11 / Chrome 130.0',
      action: '导出邮件发送队列台账',
      behaviorType: '数据导入导出',
      businessObject: '通知管理 / 发送队列',
      configModule: '通知管理 / 发送队列',
      result: '成功',
      detail: `导出范围：${
        scope === 'selected' ? '勾选记录' : '当前筛选结果'
      }｜导出条数：${targetRows.length} 条（收件邮箱已脱敏）`,
    });
    notify(`已导出 ${targetRows.length} 条邮件发送队列记录（邮箱已脱敏）`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            发送队列
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            查看站内消息自动触发及测试发送的邮件投递队列（失败自动重试最多 3 次，间隔 1/5/15 分钟；队列永久冻结发送时主题与正文快照）
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 ? (
            <>
              <span className="text-xs text-slate-600 bg-sky-50 border border-sky-200 px-2.5 py-1.5 rounded-xl font-bold">
                已选 {selectedIds.length} 条
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
              >
                清空选择
              </button>
              <button
                type="button"
                onClick={() => handleExportExcel('selected')}
                className="px-3.5 py-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                导出已选（{selectedIds.length}）
              </button>
              <button
                type="button"
                onClick={() => handleExportExcel('filtered')}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                导出筛选结果
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleExportExcel('filtered')}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              导出
            </button>
          )}
        </div>
      </div>

      {/* 筛选查询区 */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-600 mb-1">
              收件人 / 姓名
            </label>
            <input
              type="text"
              value={draftRecipient}
              onChange={(e) => setDraftRecipient(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="姓名或邮箱关键词..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0284C7] outline-none"
            />
          </div>

          {/* 业务类别 - 模板 二级级联多选筛选 */}
          <div className="relative" ref={cascadeRef}>
            <label className="block font-bold text-slate-600 mb-1">
              业务类别 - 模板
            </label>
            <button
              type="button"
              onClick={() => setCascadeOpen((v) => !v)}
              className={`w-full px-3 py-2 rounded-xl border bg-white text-left flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                cascadeOpen || draftSelectedCodes.length > 0
                  ? 'border-[#0284C7]'
                  : 'border-slate-200 hover:border-[#0284C7]'
              }`}
            >
              <span
                className={`truncate ${
                  draftSelectedCodes.length > 0
                    ? 'text-slate-800 font-semibold'
                    : 'text-slate-400'
                }`}
              >
                {cascadeSummaryLabel}
              </span>
              <span className="flex items-center gap-1 shrink-0">
                {draftSelectedCodes.length > 0 && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDraftSelectedCodes([]);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        setDraftSelectedCodes([]);
                      }
                    }}
                    className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600"
                    title="清空已选"
                  >
                    <X className="w-3 h-3" />
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    cascadeOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>

            {cascadeOpen && (
              <div className="absolute left-0 mt-1.5 z-30 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-700">
                    按业务类别 / 具体模板多选（已选{' '}
                    <span className="text-[#0284C7] font-mono-num">
                      {draftSelectedCodes.length}
                    </span>{' '}
                    项）
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSelectedCodes(templates.map((t) => t.code))
                      }
                      className="text-[#0284C7] hover:underline font-bold cursor-pointer"
                    >
                      全选
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setDraftSelectedCodes([])}
                      className="text-slate-500 hover:text-red-500 font-bold cursor-pointer"
                    >
                      清空
                    </button>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto p-2 space-y-1.5">
                  {categoryTree.map(({ category, items }) => {
                    const checkedCount = items.filter((t) =>
                      draftSelectedCodes.includes(t.code)
                    ).length;
                    const allChecked = checkedCount === items.length && items.length > 0;
                    const isIndeterminate = checkedCount > 0 && checkedCount < items.length;
                    const isExpanded = expandedCategories[category];

                    return (
                      <div
                        key={category}
                        className="rounded-xl border border-slate-100 bg-slate-50/50 overflow-hidden"
                      >
                        <div className="flex items-center gap-2 px-2.5 py-2 bg-slate-50 hover:bg-sky-50/40 transition-colors">
                          <IndeterminateCheckbox
                            checked={allChecked}
                            indeterminate={isIndeterminate}
                            onChange={() => toggleCategorySelectAll(items)}
                          />
                          <button
                            type="button"
                            onClick={() => toggleCategoryExpand(category)}
                            className="flex-1 flex items-center justify-between gap-2 text-left cursor-pointer"
                          >
                            <span className="font-bold text-slate-800 text-xs">
                              {category}
                            </span>
                            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                              <span className="font-mono-num">
                                {checkedCount}/{items.length}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </span>
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="divide-y divide-slate-100 bg-white">
                            {items.map((tpl) => {
                              const checked = draftSelectedCodes.includes(tpl.code);
                              return (
                                <label
                                  key={tpl.code}
                                  className={`flex items-center gap-2 pl-7 pr-2.5 py-1.5 cursor-pointer hover:bg-sky-50/50 transition-colors ${
                                    checked ? 'bg-sky-50/30' : ''
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleTemplateCode(tpl.code)}
                                    className="rounded border-slate-300 cursor-pointer accent-[#0284C7] shrink-0"
                                  />
                                  <span className="flex-1 text-[11px] text-slate-700 truncate">
                                    {tpl.name}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${
                                      COMPETITION_TYPE_BADGE[tpl.competitionType]
                                    }`}
                                  >
                                    {tpl.competitionType}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="px-3.5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    未勾选时默认查询全部模板
                  </span>
                  <button
                    type="button"
                    onClick={() => setCascadeOpen(false)}
                    className="px-3 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-bold cursor-pointer"
                  >
                    确定
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1">状态</label>
            <select
              value={draftStatus}
              onChange={(e) =>
                setDraftStatus(e.target.value as '全部' | MailQueueStatus)
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0284C7] outline-none bg-white"
            >
              {MAIL_QUEUE_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st === '全部' ? '全部状态' : st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">
              关联业务对象
            </label>
            <input
              type="text"
              value={draftObject}
              onChange={(e) => setDraftObject(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="赛事/队伍关键词..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0284C7] outline-none"
            />
          </div>

          {/* 创建时间起止日期单组件 */}
          <div className="relative" ref={dateRangeRef}>
            <label className="block font-bold text-slate-600 mb-1">
              创建时间范围
            </label>
            <button
              type="button"
              onClick={() => setDateRangeOpen((v) => !v)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 hover:border-[#0284C7] bg-white text-left flex items-center justify-between gap-2 cursor-pointer"
            >
              <span
                className={`truncate ${
                  draftStartDate || draftEndDate
                    ? 'text-slate-800 font-mono-num'
                    : 'text-slate-400'
                }`}
              >
                {draftStartDate || draftEndDate
                  ? `${draftStartDate || '起始'} ~ ${draftEndDate || '结束'}`
                  : '选择起止日期'}
              </span>
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
            {dateRangeOpen && (
              <div className="absolute right-0 xl:left-0 mt-1.5 z-30 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-3.5 space-y-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyQuickRange('7d')}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 hover:text-[#0284C7] text-[11px] font-bold text-slate-600 cursor-pointer"
                  >
                    近7天
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickRange('month')}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 hover:text-[#0284C7] text-[11px] font-bold text-slate-600 cursor-pointer"
                  >
                    本月
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickRange('year')}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 hover:text-[#0284C7] text-[11px] font-bold text-slate-600 cursor-pointer"
                  >
                    全年
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftStartDate('');
                      setDraftEndDate('');
                    }}
                    className="ml-auto text-[11px] font-bold text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    清空
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <div>
                    <span className="text-[11px] text-slate-500 block mb-1">
                      开始日期
                    </span>
                    <input
                      type="date"
                      value={draftStartDate}
                      onChange={(e) => setDraftStartDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs outline-none focus:border-[#0284C7]"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block mb-1">
                      结束日期
                    </span>
                    <input
                      type="date"
                      value={draftEndDate}
                      onChange={(e) => setDraftEndDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs outline-none focus:border-[#0284C7]"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setDateRangeOpen(false)}
                    className="px-3 py-1 rounded-lg bg-[#0284C7] text-white text-[11px] font-bold cursor-pointer"
                  >
                    确定
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={handleSearch}
              className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              查询
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置
            </button>
          </div>
        </div>
      </div>

      {/* 列表区 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[1360px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="px-3 py-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAllPage}
                    className="rounded border-slate-300 cursor-pointer accent-[#0284C7]"
                  />
                </th>
                <th className="px-3 py-3 whitespace-nowrap">任务ID</th>
                <th className="px-3 py-3 whitespace-nowrap">赛事类别</th>
                <th className="px-3 py-3 whitespace-nowrap">业务类别</th>
                <th className="px-3 py-3 whitespace-nowrap">模板名称</th>
                <th className="px-3 py-3 whitespace-nowrap">收件人</th>
                <th className="px-3 py-3">关联业务对象</th>
                <th className="px-3 py-3 whitespace-nowrap">状态</th>
                <th className="px-3 py-3 whitespace-nowrap text-center">重试次数</th>
                <th className="px-3 py-3 max-w-[200px]">跳过/失败/退信原因</th>
                <th className="px-3 py-3 whitespace-nowrap">创建时间</th>
                <th className="px-3 py-3 whitespace-nowrap">最后发送时间</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedQueue.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-400">
                    暂无符合条件的邮件发送任务
                  </td>
                </tr>
              ) : (
                pagedQueue.map((row) => {
                  const badge = QUEUE_STATUS_BADGE[row.status];
                  const isChecked = selectedIds.includes(row.id);
                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isChecked ? 'bg-sky-50/35' : ''
                      }`}
                    >
                      <td className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectRow(row.id)}
                          className="rounded border-slate-300 cursor-pointer accent-[#0284C7]"
                        />
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] font-bold text-slate-700 whitespace-nowrap">
                        {row.id}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-bold ${
                            COMPETITION_TYPE_BADGE[row.competitionType]
                          }`}
                        >
                          {row.competitionType}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold">
                          {row.category}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-800 whitespace-nowrap">
                        {row.templateName}
                        {row.isTest && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-violet-50 border border-violet-200 text-violet-700 text-[10px] font-bold">
                            测试
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-bold text-slate-800">
                          {row.recipientName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {row.recipientEmail
                            ? maskEmailAddress(row.recipientEmail)
                            : '未绑定邮箱'}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-600 max-w-[240px]">
                        <div className="line-clamp-2" title={row.relatedObject}>
                          {row.relatedObject}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold text-[11px] ${badge.className}`}
                        >
                          {badge.icon}
                          {row.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center font-mono-num text-slate-600 whitespace-nowrap">
                        {row.retryCount}/{row.maxRetries}
                      </td>
                      <td className="px-3 py-3 text-[11px] text-slate-500 max-w-[200px]">
                        {row.skipReason || row.errorReason ? (
                          <span
                            className={`line-clamp-2 ${
                              row.status === '已跳过'
                                ? 'text-amber-700 font-medium'
                                : 'text-red-600'
                            }`}
                            title={row.skipReason || row.errorReason}
                          >
                            {row.skipReason || row.errorReason}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono-num text-slate-500 whitespace-nowrap">
                        {row.createdAt}
                      </td>
                      <td className="px-3 py-3 font-mono-num text-slate-500 whitespace-nowrap">
                        {row.lastSentAt || '-'}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTargetId(row.id)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[#0284C7] font-bold cursor-pointer"
                          >
                            查看详情
                          </button>
                          {(row.status === '发送失败' || row.status === '已退信') && (
                            <button
                              type="button"
                              onClick={() => handleManualRetry(row)}
                              className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] font-bold cursor-pointer inline-flex items-center gap-1"
                            >
                              <RefreshCw className="w-3 h-3" />
                              手动重试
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

        {/* 分页器 */}
        <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>
              共{' '}
              <strong className="text-slate-800 font-mono-num">
                {filteredQueue.length}
              </strong>{' '}
              条
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs outline-none"
            >
              <option value={10}>10 条/页</option>
              <option value={20}>20 条/页</option>
              <option value={50}>50 条/页</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-mono-num text-slate-700 font-bold">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 详情弹窗 */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#0284C7] to-[#0369A1] flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <h3 className="text-sm font-extrabold text-white">
                  发送任务详情 · {detailTarget.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailTargetId(null)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {/* 1. 基础信息 */}
              <div className="space-y-2.5">
                <h4 className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-[#0284C7]" />
                  1. 任务基础信息
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="text-slate-400">任务ID：</span>
                    <span className="font-mono font-bold text-slate-800">
                      {detailTarget.id}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">当前状态：</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold text-[11px] ${
                        QUEUE_STATUS_BADGE[detailTarget.status].className
                      }`}
                    >
                      {QUEUE_STATUS_BADGE[detailTarget.status].icon}
                      {detailTarget.status}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">赛事类别：</span>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded border font-bold text-[11px] ${
                        COMPETITION_TYPE_BADGE[detailTarget.competitionType]
                      }`}
                    >
                      {detailTarget.competitionType}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">业务类别：</span>
                    <span className="font-semibold text-slate-800">
                      {detailTarget.category}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400">关联模板：</span>
                    <span className="font-semibold text-slate-800">
                      {detailTarget.templateName}{' '}
                      <span className="font-mono text-[11px] text-slate-500">
                        ({detailTarget.templateCode})
                      </span>
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">收件人：</span>
                    <span className="font-semibold text-slate-800">
                      {detailTarget.recipientName}（
                      {detailTarget.recipientEmail
                        ? maskEmailAddress(detailTarget.recipientEmail)
                        : '未绑定邮箱'}
                      ）
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">重试次数：</span>
                    <span className="font-mono-num font-bold text-slate-800">
                      {detailTarget.retryCount}/{detailTarget.maxRetries}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400">关联业务对象：</span>
                    <span className="text-slate-800 font-semibold">
                      {detailTarget.relatedObject}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">创建时间：</span>
                    <span className="font-mono-num text-slate-700">
                      {detailTarget.createdAt}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">最后发送时间：</span>
                    <span className="font-mono-num text-slate-700">
                      {detailTarget.lastSentAt || '-'}
                    </span>
                  </div>
                  {detailTarget.bounceTime && (
                    <div className="sm:col-span-2 text-amber-700">
                      <span className="font-bold">退信时间：</span>
                      <span className="font-mono-num">{detailTarget.bounceTime}</span>
                    </div>
                  )}
                  {(detailTarget.skipReason || detailTarget.errorReason) && (
                    <div
                      className={`sm:col-span-2 p-2.5 rounded-lg border ${
                        detailTarget.status === '已跳过'
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      <strong>
                        {detailTarget.status === '已跳过'
                          ? '跳过说明：'
                          : '失败 / 退信原因：'}
                      </strong>
                      {detailTarget.skipReason || detailTarget.errorReason}
                    </div>
                  )}
                </div>
              </div>

              {/* 2. 邮件主题与正文快照 */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="font-extrabold text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#0284C7]" />
                    2. 邮件主题与正文快照
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    快照已于入队时冻结，不受模板后续编辑或恢复默认影响
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                    <span className="text-slate-400 mr-1.5">主题：</span>
                    <span className="font-extrabold text-slate-900">
                      {detailTarget.subjectSnapshot}
                    </span>
                  </div>
                  <div className="p-4 bg-white text-slate-700 leading-relaxed whitespace-pre-line">
                    {detailTarget.bodySnapshot}
                  </div>
                </div>
              </div>

              {/* 3. 发送轨迹时间线 */}
              <div className="space-y-2.5">
                <h4 className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#0284C7]" />
                  3. 发送轨迹时间线
                </h4>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  {detailTarget.traces.map((tr, idx) => (
                    <div key={tr.id} className="flex items-start gap-3">
                      <div className="flex flex-col items-center shrink-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full mt-1 ${
                            tr.status === 'success'
                              ? 'bg-emerald-500'
                              : tr.status === 'error'
                              ? 'bg-[#F53F3F]'
                              : tr.status === 'warning'
                              ? 'bg-amber-500'
                              : 'bg-[#0284C7]'
                          }`}
                        />
                        {idx < detailTarget.traces.length - 1 && (
                          <span className="w-px h-7 bg-slate-300 mt-1" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-800">{tr.stage}</span>
                          <span className="font-mono-num text-[11px] text-slate-400">
                            {tr.time}
                          </span>
                        </div>
                        <p className="text-slate-600 mt-0.5 leading-relaxed">
                          {tr.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              {(detailTarget.status === '发送失败' || detailTarget.status === '已退信') && (
                <button
                  type="button"
                  onClick={() => handleManualRetry(detailTarget)}
                  className="px-4 py-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  手动重试
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailTargetId(null)}
                className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
