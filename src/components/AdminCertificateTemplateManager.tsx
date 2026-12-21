import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Edit3,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import {
  buildDefaultPlacementsForRecipient,
  CERT_AWARD_PRESETS,
  getFixedCertNumberingRule,
  getNowDateTimeStr,
  type CertCompetitionCategory,
  type CertificateTemplate,
  type CertRecipientType,
  type CertTemplateStatus,
  type CertTemplateVersionSnapshot,
  type ManagedCertificateRecord,
} from '../data/certificateData';
import type { AuditLogEntry } from './AuthAndUserCenter';

interface AdminCertificateTemplateManagerProps {
  templates: CertificateTemplate[];
  onUpdateTemplates: React.Dispatch<React.SetStateAction<CertificateTemplate[]>>;
  certificates: ManagedCertificateRecord[];
  onBackToCertList: () => void;
  onAddAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'time'>) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
  adminName: string;
}

export const AdminCertificateTemplateManager: React.FC<
  AdminCertificateTemplateManagerProps
> = ({
  templates,
  onUpdateTemplates,
  certificates,
  onBackToCertList,
  onAddAuditLog,
  onToast,
  adminName,
}) => {
  const [subView, setSubView] = useState<'list' | 'form'>('list');

  // 模板列表筛选
  const [filterKeyword, setFilterKeyword] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | CertCompetitionCategory>('all');
  const [filterRecipient, setFilterRecipient] = useState<'all' | CertRecipientType>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | CertTemplateStatus>('all');

  // 删除确认弹窗
  const [deleteTarget, setDeleteTarget] = useState<CertificateTemplate | null>(null);

  // 新增/编辑表单状态（仅保留基础配置）
  const [editingId, setEditingId] = useState<string | null>(null);
  const [awardPreset, setAwardPreset] = useState<string>('防护赛一等奖');
  const [customAwardName, setCustomAwardName] = useState<string>('');
  const [competitionCategory, setCompetitionCategory] =
    useState<CertCompetitionCategory>('防护赛');
  const [recipientType, setRecipientType] = useState<CertRecipientType>('参赛队伍');
  const [templateName, setTemplateName] = useState<string>('');
  const [templateNameTouched, setTemplateNameTouched] = useState<boolean>(false);
  const [status, setStatus] = useState<CertTemplateStatus>('enabled');
  const [formError, setFormError] = useState<string | null>(null);

  const effectiveAwardName =
    awardPreset === '__custom__' ? customAwardName.trim() : awardPreset;

  const autoGenerateTemplateName = (
    cat: CertCompetitionCategory,
    award: string,
    rec: CertRecipientType
  ) => `${cat}-${award || '未命名奖项'}-${rec}荣誉证书模板`;

  const certUsageCountByTemplate = useMemo(() => {
    const map: Record<string, number> = {};
    certificates.forEach((c) => {
      map[c.templateId] = (map[c.templateId] || 0) + 1;
    });
    return map;
  }, [certificates]);

  const filteredTemplates = useMemo(() => {
    const kw = filterKeyword.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (filterCategory !== 'all' && tpl.competitionCategory !== filterCategory) return false;
      if (filterRecipient !== 'all' && tpl.recipientType !== filterRecipient) return false;
      if (filterStatus !== 'all' && tpl.status !== filterStatus) return false;
      if (kw) {
        const hit =
          tpl.templateName.toLowerCase().includes(kw) ||
          tpl.awardName.toLowerCase().includes(kw);
        if (!hit) return false;
      }
      return true;
    });
  }, [templates, filterKeyword, filterCategory, filterRecipient, filterStatus]);

  const buildDefaultSnapshot = (params: {
    templateName: string;
    awardName: string;
    competitionCategory: CertCompetitionCategory;
    recipientType: CertRecipientType;
    updatedAt: string;
  }): CertTemplateVersionSnapshot => {
    const fixedRule = getFixedCertNumberingRule(params.competitionCategory);
    return {
      version: 'V1.0',
      numberingRuleVersion: fixedRule.version,
      templateName: params.templateName,
      awardName: params.awardName,
      competitionCategory: params.competitionCategory,
      recipientType: params.recipientType,
      orientation: 'landscape',
      bgTheme: 'navy_gold',
      sealLabel: '“长城杯”网数智安全大赛组委会电子专用章',
      antiFakeMethod: 'both',
      verifyCodeLength: 12,
      verifyAlgorithm: 'SM3-v1',
      numberingRule: fixedRule,
      placements: buildDefaultPlacementsForRecipient(params.recipientType, 'landscape'),
      updatedAt: params.updatedAt,
    };
  };

  const handleRecipientChange = (nextRec: CertRecipientType) => {
    setRecipientType(nextRec);
    if (!templateNameTouched) {
      setTemplateName(autoGenerateTemplateName(competitionCategory, effectiveAwardName, nextRec));
    }
  };

  const openCreateTemplate = () => {
    setEditingId(null);
    setAwardPreset('防护赛一等奖');
    setCustomAwardName('');
    setCompetitionCategory('防护赛');
    setRecipientType('参赛队伍');
    setTemplateName(autoGenerateTemplateName('防护赛', '防护赛一等奖', '参赛队伍'));
    setTemplateNameTouched(false);
    setStatus('enabled');
    setFormError(null);
    setSubView('form');
  };

  const openEditTemplate = (tpl: CertificateTemplate) => {
    setEditingId(tpl.id);
    if (CERT_AWARD_PRESETS.includes(tpl.awardName)) {
      setAwardPreset(tpl.awardName);
      setCustomAwardName('');
    } else {
      setAwardPreset('__custom__');
      setCustomAwardName(tpl.awardName);
    }
    setCompetitionCategory(tpl.competitionCategory);
    setRecipientType(tpl.recipientType);
    setTemplateName(tpl.templateName);
    setTemplateNameTouched(true);
    setStatus(tpl.status);
    setFormError(null);
    setSubView('form');
  };

  const handleCopyTemplate = (tpl: CertificateTemplate) => {
    const nowTs = getNowDateTimeStr();
    const copyName = `${tpl.templateName}（副本）`;
    const newSnapshot = buildDefaultSnapshot({
      templateName: copyName,
      awardName: tpl.awardName,
      competitionCategory: tpl.competitionCategory,
      recipientType: tpl.recipientType,
      updatedAt: nowTs,
    });
    const copied: CertificateTemplate = {
      id: `cert-tpl-${Date.now()}`,
      templateName: copyName,
      awardName: tpl.awardName,
      competitionCategory: tpl.competitionCategory,
      recipientType: tpl.recipientType,
      currentVersion: 'V1.0',
      status: 'disabled',
      createdAt: nowTs,
      updatedAt: nowTs,
      currentSnapshot: newSnapshot,
      historySnapshots: [],
    };
    onUpdateTemplates((prev) => [copied, ...prev]);
    onAddAuditLog({
      operator: adminName,
      ip: '10.28.104.22',
      location: '证书模板管理',
      device: 'Web 管理端',
      action: '复制证书模板',
      behaviorType: '权限与配置变更',
      result: '成功',
      detail: `源模板：${tpl.templateName} → 新模板：${copyName}（默认停用待启用）`,
    });
    onToast(`已复制模板《${copyName}》（默认停用状态，可在列表中启用或编辑）。`);
  };

  const handleToggleStatus = (tpl: CertificateTemplate) => {
    const nextStatus: CertTemplateStatus = tpl.status === 'enabled' ? 'disabled' : 'enabled';
    const nowTs = getNowDateTimeStr();
    onUpdateTemplates((prev) =>
      prev.map((t) =>
        t.id === tpl.id ? { ...t, status: nextStatus, updatedAt: nowTs } : t
      )
    );
    onAddAuditLog({
      operator: adminName,
      ip: '10.28.104.22',
      location: '证书模板管理',
      device: 'Web 管理端',
      action: nextStatus === 'enabled' ? '启用证书模板' : '停用证书模板',
      behaviorType: '权限与配置变更',
      result: '成功',
      detail: `模板名称：${tpl.templateName}`,
    });
    onToast(`模板《${tpl.templateName}》已${nextStatus === 'enabled' ? '启用' : '停用'}！`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const usedCount = certUsageCountByTemplate[deleteTarget.id] || 0;
    if (deleteTarget.status === 'enabled' || usedCount > 0) {
      onToast(
        usedCount > 0
          ? `无法删除：该模板已被 ${usedCount} 张历史证书引用，仅支持停用。`
          : '无法删除：仅已停用状态的模板可删除。',
        'error'
      );
      setDeleteTarget(null);
      return;
    }
    onUpdateTemplates((prev) => prev.filter((t) => t.id !== deleteTarget.id));
    onAddAuditLog({
      operator: adminName,
      ip: '10.28.104.22',
      location: '证书模板管理',
      device: 'Web 管理端',
      action: '删除证书模板',
      behaviorType: '权限与配置变更',
      result: '成功',
      detail: `已删除未引用停用模板：${deleteTarget.templateName}`,
    });
    onToast(`已删除模板《${deleteTarget.templateName}》。`);
    setDeleteTarget(null);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveAwardName) {
      setFormError('请填写或选择奖项名称');
      return;
    }
    if (!templateName.trim()) {
      setFormError('请填写模板名称');
      return;
    }
    setFormError(null);

    const nowTs = getNowDateTimeStr();
    const trimmedName = templateName.trim();

    if (editingId) {
      const target = templates.find((t) => t.id === editingId);
      if (!target) return;

      const updatedSnap = buildDefaultSnapshot({
        templateName: trimmedName,
        awardName: effectiveAwardName,
        competitionCategory,
        recipientType,
        updatedAt: nowTs,
      });

      onUpdateTemplates((prev) =>
        prev.map((t) =>
          t.id === editingId
            ? {
                ...t,
                templateName: trimmedName,
                awardName: effectiveAwardName,
                competitionCategory,
                recipientType,
                status,
                updatedAt: nowTs,
                currentSnapshot: updatedSnap,
                historySnapshots: [],
              }
            : t
        )
      );

      onAddAuditLog({
        operator: adminName,
        ip: '10.28.104.22',
        location: '证书模板管理',
        device: 'Web 管理端',
        action: '修改证书模板',
        behaviorType: '权限与配置变更',
        result: '成功',
        detail: `更新证书模板《${trimmedName}》（${competitionCategory} · ${recipientType} · ${effectiveAwardName}）`,
      });
      onToast(`已保存模板《${trimmedName}》的修改！`);
    } else {
      const newSnap = buildDefaultSnapshot({
        templateName: trimmedName,
        awardName: effectiveAwardName,
        competitionCategory,
        recipientType,
        updatedAt: nowTs,
      });
      const newTpl: CertificateTemplate = {
        id: `cert-tpl-${Date.now()}`,
        templateName: trimmedName,
        awardName: effectiveAwardName,
        competitionCategory,
        recipientType,
        currentVersion: 'V1.0',
        status,
        createdAt: nowTs,
        updatedAt: nowTs,
        currentSnapshot: newSnap,
        historySnapshots: [],
      };
      onUpdateTemplates((prev) => [newTpl, ...prev]);
      onAddAuditLog({
        operator: adminName,
        ip: '10.28.104.22',
        location: '证书模板管理',
        device: 'Web 管理端',
        action: '新增证书模板',
        behaviorType: '权限与配置变更',
        result: '成功',
        detail: `新增证书模板《${newTpl.templateName}》（${competitionCategory} · ${recipientType} · ${effectiveAwardName}）`,
      });
      onToast(`已成功创建证书模板《${newTpl.templateName}》！`);
    }

    setSubView('list');
  };

  // ============================================================================
  // 二级页面视图 2：新增 / 编辑模板表单（精简为仅保留基础配置）
  // ============================================================================
  if (subView === 'form') {
    const editingTarget = editingId ? templates.find((t) => t.id === editingId) : null;

    return (
      <form
        onSubmit={handleSaveTemplate}
        className="max-w-4xl mx-auto space-y-6 pb-12"
      >
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingTarget ? '编辑证书模板' : '新增证书模板'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                维护奖项名称、赛事类别、获奖对象、模板名称及启用状态等基础配置信息
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubView('list')}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回模板列表</span>
            </button>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
              {formError}
            </div>
          )}

          {/* 基础配置 */}
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">基础配置</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  奖项名称 <span className="text-red-500">*</span>
                </label>
                <select
                  value={awardPreset}
                  onChange={(e) => {
                    const v = e.target.value;
                    setAwardPreset(v);
                    const nextAward = v === '__custom__' ? customAwardName : v;
                    if (!templateNameTouched) {
                      setTemplateName(
                        autoGenerateTemplateName(competitionCategory, nextAward, recipientType)
                      );
                    }
                  }}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-semibold focus:border-[#0284C7] focus:outline-none"
                >
                  {CERT_AWARD_PRESETS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  <option value="__custom__">自定义奖项名称...</option>
                </select>
                {awardPreset === '__custom__' && (
                  <input
                    type="text"
                    value={customAwardName}
                    onChange={(e) => {
                      setCustomAwardName(e.target.value);
                      if (!templateNameTouched) {
                        setTemplateName(
                          autoGenerateTemplateName(
                            competitionCategory,
                            e.target.value,
                            recipientType
                          )
                        );
                      }
                    }}
                    placeholder="请输入自定义奖项名称（如：最具潜力的创新团队奖）"
                    className="mt-2 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  赛事类别 <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['防护赛', '作品赛'] as CertCompetitionCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCompetitionCategory(cat);
                        if (!templateNameTouched) {
                          setTemplateName(
                            autoGenerateTemplateName(cat, effectiveAwardName, recipientType)
                          );
                        }
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        competitionCategory === cat
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                获奖对象 <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  ['参赛院校', '参赛队伍', '参赛学生', '指导教师'] as CertRecipientType[]
                ).map((rec) => (
                  <button
                    key={rec}
                    type="button"
                    onClick={() => handleRecipientChange(rec)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      recipientType === rec
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {rec}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  模板名称 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => {
                    setTemplateName(e.target.value);
                    setTemplateNameTouched(true);
                  }}
                  placeholder="默认自动生成，可手动修改"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-semibold focus:border-[#0284C7] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  模板状态
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { val: 'enabled', label: '启用' },
                      { val: 'disabled', label: '停用' },
                    ] as { val: CertTemplateStatus; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setStatus(opt.val)}
                      className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                        status === opt.val
                          ? opt.val === 'enabled'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-700 text-white border-slate-700'
                          : 'bg-white text-slate-600 border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSubView('list')}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{editingTarget ? '保存修改' : '保存并创建模板'}</span>
            </button>
          </div>
        </div>
      </form>
    );
  }

  // ============================================================================
  // 二级页面视图 1：证书模板列表页
  // ============================================================================
  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-12">
      {/* 顶部栏 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToCertList}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回证书列表</span>
          </button>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">证书模板管理</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              维护防护赛与作品赛各奖项荣誉证书基础模板信息（奖项名称、赛事类别、获奖对象及启用状态）
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateTemplate}
          className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>新增证书模板</span>
        </button>
      </div>

      {/* 筛选栏 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              奖项名称 / 模板名称
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterKeyword}
                onChange={(e) => setFilterKeyword(e.target.value)}
                placeholder="搜索奖项名称或模板名称..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              赛事类别
            </label>
            <select
              value={filterCategory}
              onChange={(e) =>
                setFilterCategory(e.target.value as 'all' | CertCompetitionCategory)
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部赛事类别</option>
              <option value="防护赛">防护赛</option>
              <option value="作品赛">作品赛</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              获奖对象
            </label>
            <select
              value={filterRecipient}
              onChange={(e) =>
                setFilterRecipient(e.target.value as 'all' | CertRecipientType)
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部获奖对象</option>
              <option value="参赛院校">参赛院校</option>
              <option value="参赛队伍">参赛队伍</option>
              <option value="参赛学生">参赛学生</option>
              <option value="指导教师">指导教师</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              状态
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | CertTemplateStatus)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0284C7] focus:outline-none"
            >
              <option value="all">全部状态</option>
              <option value="enabled">启用</option>
              <option value="disabled">停用</option>
            </select>
          </div>
        </div>
      </div>

      {/* 模板表格 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                <th className="py-3.5 px-4">模板名称</th>
                <th className="py-3.5 px-3">奖项名称</th>
                <th className="py-3.5 px-3">赛事类别</th>
                <th className="py-3.5 px-3">获奖对象</th>
                <th className="py-3.5 px-3">状态</th>
                <th className="py-3.5 px-3">更新时间</th>
                <th className="py-3.5 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredTemplates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    暂无符合条件的证书模板
                  </td>
                </tr>
              ) : (
                filteredTemplates.map((tpl) => {
                  const usedCount = certUsageCountByTemplate[tpl.id] || 0;
                  const canDelete = tpl.status === 'disabled' && usedCount === 0;
                  return (
                    <tr key={tpl.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{tpl.templateName}</div>
                        <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                          已引用 {usedCount} 张证书
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-bold text-[#0369A1]">{tpl.awardName}</td>
                      <td className="py-3.5 px-3 font-semibold text-slate-700">
                        {tpl.competitionCategory}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">{tpl.recipientType}</td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${
                            tpl.status === 'enabled'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {tpl.status === 'enabled' ? '启用' : '停用'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono-num text-slate-500">
                        {tpl.updatedAt}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditTemplate(tpl)}
                            className="px-2 py-1 rounded-md text-[#0284C7] hover:bg-sky-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>编辑</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(tpl)}
                            className={`px-2 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              tpl.status === 'enabled'
                                ? 'text-amber-700 hover:bg-amber-50'
                                : 'text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{tpl.status === 'enabled' ? '停用' : '启用'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyTemplate(tpl)}
                            className="px-2 py-1 rounded-md text-slate-700 hover:bg-slate-100 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>复制模板</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!canDelete) {
                                onToast(
                                  usedCount > 0
                                    ? `无法删除：该模板已被 ${usedCount} 张证书引用（仅未被任何证书引用且已停用的模板可删除）。`
                                    : '无法删除：请先停用该模板再执行删除操作。',
                                  'error'
                                );
                                return;
                              }
                              setDeleteTarget(tpl);
                            }}
                            className={`px-2 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              canDelete
                                ? 'text-red-600 hover:bg-red-50'
                                : 'text-slate-300 cursor-not-allowed'
                            }`}
                            title={
                              canDelete
                                ? '删除模板'
                                : usedCount > 0
                                ? `已被 ${usedCount} 张证书引用，不可删除`
                                : '启用中模板不可直接删除，请先停用'
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>删除</span>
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

      {/* 删除确认弹窗 */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">确认删除证书模板？</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              确认删除已停用且未被任何证书引用的模板
              <strong className="text-slate-900">《{deleteTarget.templateName}》</strong>
              吗？删除后无法恢复。
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
