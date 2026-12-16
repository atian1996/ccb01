import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Plus,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import type { PlatformDirectoryUser } from './TeamRegistrationSystem';

export type SecretariatCertReviewStatus = 'pending' | 'approved' | 'rejected';

export interface SecretariatAdminCertRecord {
  id: string;
  username: string;
  realName: string;
  phone: string;
  organization: string;
  submittedAt: string;
  reviewStatus: SecretariatCertReviewStatus;
  reviewedAt?: string;
  reviewer?: string;
  reviewComment?: string;
}

export const INITIAL_SECRETARIAT_CERT_RECORDS: SecretariatAdminCertRecord[] = [
  {
    id: 'sec-cert-1',
    username: 'wangmishu',
    realName: '王静怡',
    phone: '13600136000',
    organization: '大赛组委会秘书处',
    submittedAt: '2026-02-01 09:00:00',
    reviewStatus: 'approved',
    reviewedAt: '2026-02-01 10:15:00',
    reviewer: '陈建国（组委会超级管理员）',
  },
  {
    id: 'sec-cert-2',
    username: 'liuhong',
    realName: '刘宏',
    phone: '13811223344',
    organization: '中国网络空间安全协会秘书处',
    submittedAt: '2026-10-25 14:30:00',
    reviewStatus: 'pending',
  },
  {
    id: 'sec-cert-3',
    username: 'chenmo',
    realName: '陈默',
    phone: '13922334455',
    organization: '北京信息安全测评中心',
    submittedAt: '2026-10-22 11:20:00',
    reviewStatus: 'rejected',
    reviewedAt: '2026-10-23 09:40:00',
    reviewer: '陈建国（组委会超级管理员）',
    reviewComment: '所属单位非大赛秘书处授权合作机构，请核实单位名称后重新申报。',
  },
];

interface AdminSecretariatVerificationManagementProps {
  records: SecretariatAdminCertRecord[];
  onChangeRecords: React.Dispatch<React.SetStateAction<SecretariatAdminCertRecord[]>>;
  platformUsers: PlatformDirectoryUser[];
  reviewerName: string;
  onApproveSync?: (record: SecretariatAdminCertRecord) => void;
  onRejectSync?: (record: SecretariatAdminCertRecord, reason: string) => void;
  onEditSync?: (record: SecretariatAdminCertRecord) => void;
  onDeleteSync?: (record: SecretariatAdminCertRecord) => void;
}

export const AdminSecretariatVerificationManagement: React.FC<
  AdminSecretariatVerificationManagementProps
> = ({
  records,
  onChangeRecords,
  platformUsers,
  reviewerName,
  onApproveSync,
  onRejectSync,
  onEditSync,
  onDeleteSync,
}) => {
  // 筛选条件
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | SecretariatCertReviewStatus>('ALL');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');

  // 查看详情弹窗
  const [inspectingRecord, setInspectingRecord] = useState<SecretariatAdminCertRecord | null>(null);

  // 驳回弹窗
  const [rejectingRecord, setRejectingRecord] = useState<SecretariatAdminCertRecord | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  // 新增 / 编辑弹窗（严格仅包含：选择用户账号、真实姓名、手机号、所属单位）
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<SecretariatAdminCertRecord | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userSearchKw, setUserSearchKw] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const [formRealName, setFormRealName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formOrganization, setFormOrganization] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // 删除确认弹窗
  const [deletingRecord, setDeletingRecord] = useState<SecretariatAdminCertRecord | null>(null);

  // 顶部提示条
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const stats = useMemo(() => {
    const pending = records.filter((r) => r.reviewStatus === 'pending').length;
    const approved = records.filter((r) => r.reviewStatus === 'approved').length;
    const rejected = records.filter((r) => r.reviewStatus === 'rejected').length;
    return { total: records.length, pending, approved, rejected };
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (searchKeyword.trim()) {
        const kw = searchKeyword.trim().toLowerCase();
        const matchUser = item.username.toLowerCase().includes(kw);
        const matchName = item.realName.toLowerCase().includes(kw);
        const matchPhone = item.phone.includes(kw);
        const matchOrg = item.organization.toLowerCase().includes(kw);
        if (!matchUser && !matchName && !matchPhone && !matchOrg) {
          return false;
        }
      }
      if (filterStatus !== 'ALL' && item.reviewStatus !== filterStatus) {
        return false;
      }
      const submitDate = item.submittedAt.slice(0, 10);
      if (dateStart && submitDate < dateStart) return false;
      if (dateEnd && submitDate > dateEnd) return false;
      return true;
    });
  }, [records, searchKeyword, filterStatus, dateStart, dateEnd]);

  // 可选择的用户账号（平台内未删除账号）
  const activePlatformUsers = useMemo(
    () => platformUsers.filter((u) => !u.isDeleted),
    [platformUsers]
  );

  const filteredUserOptions = useMemo(() => {
    const kw = userSearchKw.trim().toLowerCase();
    if (!kw) return activePlatformUsers;
    return activePlatformUsers.filter(
      (u) =>
        (u.username || '').toLowerCase().includes(kw) ||
        (u.realName || '').toLowerCase().includes(kw) ||
        (u.name || '').toLowerCase().includes(kw) ||
        (u.phone || '').toLowerCase().includes(kw)
    );
  }, [activePlatformUsers, userSearchKw]);

  const selectedPlatformUser = useMemo(
    () => activePlatformUsers.find((u) => u.id === selectedUserId) || null,
    [activePlatformUsers, selectedUserId]
  );

  const formatNow = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
      now.getHours()
    )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  };

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setSelectedUserId('');
    setUserSearchKw('');
    setUserDropdownOpen(false);
    setFormRealName('');
    setFormPhone('');
    setFormOrganization('');
    setFormError(null);
    setFormModalOpen(true);
  };

  const handleOpenEditModal = (rec: SecretariatAdminCertRecord) => {
    setEditingRecord(rec);
    const matched = activePlatformUsers.find(
      (u) => (u.username || '').toLowerCase() === rec.username.toLowerCase()
    );
    setSelectedUserId(matched?.id || '');
    setUserSearchKw('');
    setUserDropdownOpen(false);
    setFormRealName(rec.realName);
    setFormPhone(rec.phone);
    setFormOrganization(rec.organization);
    setFormError(null);
    setFormModalOpen(true);
  };

  const handlePickUserAccount = (user: PlatformDirectoryUser) => {
    setSelectedUserId(user.id);
    setUserSearchKw('');
    setUserDropdownOpen(false);
    const cleanName =
      user.realName && user.realName.trim() && user.realName.trim() !== '-'
        ? user.realName.trim()
        : '';
    if (cleanName) {
      setFormRealName(cleanName);
    }
    if (user.phone && user.phone.trim()) {
      setFormPhone(user.phone.trim());
    }
    setFormError(null);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!editingRecord && !selectedPlatformUser) {
      setFormError('请先选择需要认证为秘书处管理员的用户账号');
      return;
    }
    if (!formRealName.trim()) {
      setFormError('请填写真实姓名');
      return;
    }
    const cleanPhone = formPhone.trim();
    if (!/^1\d{10}$/.test(cleanPhone)) {
      setFormError('请填写有效的 11 位手机号码');
      return;
    }
    if (!formOrganization.trim()) {
      setFormError('请填写所属单位');
      return;
    }

    const nowTime = formatNow();

    if (editingRecord) {
      const updatedRec: SecretariatAdminCertRecord = {
        ...editingRecord,
        realName: formRealName.trim(),
        phone: cleanPhone,
        organization: formOrganization.trim(),
      };
      onChangeRecords((prev) =>
        prev.map((item) => (item.id === editingRecord.id ? updatedRec : item))
      );
      if (inspectingRecord?.id === editingRecord.id) {
        setInspectingRecord(updatedRec);
      }
      onEditSync?.(updatedRec);
      triggerToast(`已保存【${updatedRec.realName}（@${updatedRec.username}）】的秘书处管理员信息！`);
    } else if (selectedPlatformUser) {
      const targetUsername = selectedPlatformUser.username || selectedPlatformUser.id;
      const duplicate = records.find(
        (r) => r.username.toLowerCase() === targetUsername.toLowerCase()
      );
      if (duplicate) {
        setFormError(
          `用户账号 @${targetUsername} 已存在秘书处管理员认证记录（状态：${
            duplicate.reviewStatus === 'approved'
              ? '已通过'
              : duplicate.reviewStatus === 'pending'
              ? '待审核'
              : '已驳回'
          }），请勿重复新增，可在列表中直接编辑或审核。`
        );
        return;
      }

      const newRec: SecretariatAdminCertRecord = {
        id: `sec-cert-${Date.now()}`,
        username: targetUsername,
        realName: formRealName.trim(),
        phone: cleanPhone,
        organization: formOrganization.trim(),
        submittedAt: nowTime,
        reviewStatus: 'approved',
        reviewedAt: nowTime,
        reviewer: reviewerName,
      };
      onChangeRecords((prev) => [newRec, ...prev]);
      onApproveSync?.(newRec);
      triggerToast(
        `已成功新增秘书处管理员【${newRec.realName}（@${newRec.username}）】，权限已实时开通！`
      );
    }

    setFormModalOpen(false);
  };

  const handleApproveRecord = (rec: SecretariatAdminCertRecord) => {
    const nowTime = formatNow();
    const updatedRec: SecretariatAdminCertRecord = {
      ...rec,
      reviewStatus: 'approved',
      reviewedAt: nowTime,
      reviewer: reviewerName,
      reviewComment: undefined,
    };
    onChangeRecords((prev) => prev.map((item) => (item.id === rec.id ? updatedRec : item)));
    if (inspectingRecord?.id === rec.id) {
      setInspectingRecord(updatedRec);
    }
    onApproveSync?.(updatedRec);
    triggerToast(
      `已审核通过【${rec.realName}（@${rec.username}）】的秘书处管理员认证，对应账号已授予秘书处权限！`
    );
  };

  const handleOpenRejectModal = (rec: SecretariatAdminCertRecord) => {
    setRejectingRecord(rec);
    setRejectReasonInput('');
    setRejectError(null);
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingRecord) return;
    const reason = rejectReasonInput.trim();
    if (!reason) {
      setRejectError('请填写具体的驳回原因');
      return;
    }
    const nowTime = formatNow();
    const updatedRec: SecretariatAdminCertRecord = {
      ...rejectingRecord,
      reviewStatus: 'rejected',
      reviewedAt: nowTime,
      reviewer: reviewerName,
      reviewComment: reason,
    };
    onChangeRecords((prev) =>
      prev.map((item) => (item.id === rejectingRecord.id ? updatedRec : item))
    );
    if (inspectingRecord?.id === rejectingRecord.id) {
      setInspectingRecord(updatedRec);
    }
    onRejectSync?.(updatedRec, reason);
    triggerToast(`已驳回【${rejectingRecord.realName}（@${rejectingRecord.username}）】的秘书处管理员认证！`);
    setRejectingRecord(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingRecord) return;
    const target = deletingRecord;
    onChangeRecords((prev) => prev.filter((item) => item.id !== target.id));
    if (inspectingRecord?.id === target.id) {
      setInspectingRecord(null);
    }
    onDeleteSync?.(target);
    setDeletingRecord(null);
    triggerToast(`已删除【${target.realName}（@${target.username}）】的秘书处管理员认证记录！`);
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 顶部筛选栏 + 新增秘书处管理员按钮 */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              关键词检索（账号/姓名/手机号/所属单位）
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="搜索用户账号、真实姓名、手机号、所属单位..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0284C7]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">审核状态</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'ALL' | SecretariatCertReviewStatus)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0284C7]"
            >
              <option value="ALL">全部审核状态 ({stats.total})</option>
              <option value="pending">待审核 ({stats.pending})</option>
              <option value="approved">已通过 ({stats.approved})</option>
              <option value="rejected">已驳回 ({stats.rejected})</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">提交开始日期</label>
            <input
              type="date"
              value={dateStart}
              onChange={(e) => setDateStart(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">提交结束日期</label>
            <input
              type="date"
              value={dateEnd}
              onChange={(e) => setDateEnd(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0284C7]"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            选择平台用户账号并填写真实姓名、手机号、所属单位即可新增秘书处管理员（新增后默认已通过并授予秘书处权限）
          </div>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>新增秘书处管理员</span>
          </button>
        </div>
      </div>

      {/* 数据列表表格 */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">用户账号</th>
                <th className="py-3.5 px-3">真实姓名</th>
                <th className="py-3.5 px-3">手机号</th>
                <th className="py-3.5 px-3">所属单位</th>
                <th className="py-3.5 px-3 text-center">审核状态</th>
                <th className="py-3.5 px-3">审核人</th>
                <th className="py-3.5 px-3">提交 / 审核时间</th>
                <th className="py-3.5 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs bg-white">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-xs">
                    当前筛选条件下暂无秘书处管理员认证记录
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => (
                  <tr key={item.id} className="hover:bg-sky-50/40 transition-colors">
                    {/* 1. 用户账号 */}
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-800 whitespace-nowrap">
                      @{item.username}
                    </td>

                    {/* 2. 真实姓名 */}
                    <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                      {item.realName}
                    </td>

                    {/* 3. 手机号 */}
                    <td className="py-3.5 px-3 font-mono text-xs text-slate-700 font-bold whitespace-nowrap">
                      {item.phone}
                    </td>

                    {/* 4. 所属单位 */}
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                        <span>{item.organization}</span>
                      </div>
                    </td>

                    {/* 5. 审核状态 */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          item.reviewStatus === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : item.reviewStatus === 'pending'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-red-50 text-red-600 border-red-200'
                        }`}
                      >
                        {item.reviewStatus === 'approved'
                          ? '已通过'
                          : item.reviewStatus === 'pending'
                          ? '待审核'
                          : '已驳回'}
                      </span>
                    </td>

                    {/* 6. 审核人 */}
                    <td className="py-3.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                      {item.reviewer || '—'}
                    </td>

                    {/* 7. 提交 / 审核时间 */}
                    <td className="py-3.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      <div>提交：{item.submittedAt}</div>
                      {item.reviewedAt && (
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          审核：{item.reviewedAt}
                        </div>
                      )}
                    </td>

                    {/* 8. 操作 */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {item.reviewStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleApproveRecord(item)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold transition-colors cursor-pointer"
                          >
                            通过
                          </button>
                        )}
                        {item.reviewStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleOpenRejectModal(item)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold transition-colors cursor-pointer"
                          >
                            驳回
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setInspectingRecord(item)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                        >
                          查看详情
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(item)}
                          className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0284C7] text-xs font-bold transition-colors cursor-pointer"
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingRecord(item)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold transition-colors cursor-pointer"
                        >
                          删除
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

      {/* 弹窗 1：查看详情弹窗 */}
      {inspectingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs text-[#0284C7] font-bold">
                  秘书处管理员认证信息详情
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                  {inspectingRecord.realName}（@{inspectingRecord.username}）
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectingRecord(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">用户账号</span>
                <span className="text-slate-900 font-mono font-bold">
                  @{inspectingRecord.username}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">真实姓名</span>
                <span className="text-slate-900 font-bold">{inspectingRecord.realName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">手机号</span>
                <span className="text-slate-800 font-mono font-bold">
                  {inspectingRecord.phone}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">所属单位</span>
                <span className="text-slate-900 font-bold">{inspectingRecord.organization}</span>
              </div>

              <div className="pt-2.5 border-t border-slate-200 space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">提交时间</span>
                  <span className="text-slate-700 font-mono">{inspectingRecord.submittedAt}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">当前审核状态</span>
                  <span
                    className={`font-bold ${
                      inspectingRecord.reviewStatus === 'approved'
                        ? 'text-emerald-600'
                        : inspectingRecord.reviewStatus === 'pending'
                        ? 'text-amber-600'
                        : 'text-red-600'
                    }`}
                  >
                    {inspectingRecord.reviewStatus === 'approved'
                      ? '已通过'
                      : inspectingRecord.reviewStatus === 'pending'
                      ? '待审核'
                      : '已驳回'}
                  </span>
                </div>
                {inspectingRecord.reviewedAt && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">审核记录</span>
                    <span className="text-slate-600 font-mono">
                      {inspectingRecord.reviewedAt}（{inspectingRecord.reviewer}）
                    </span>
                  </div>
                )}
                {inspectingRecord.reviewStatus === 'rejected' &&
                  inspectingRecord.reviewComment && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-slate-700">
                      <span className="text-red-600 font-bold">驳回原因：</span>
                      {inspectingRecord.reviewComment}
                    </div>
                  )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setInspectingRecord(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                关闭窗口
              </button>
              {inspectingRecord.reviewStatus !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => handleOpenRejectModal(inspectingRecord)}
                  className="px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold cursor-pointer"
                >
                  驳回
                </button>
              )}
              {inspectingRecord.reviewStatus !== 'approved' && (
                <button
                  type="button"
                  onClick={() => handleApproveRecord(inspectingRecord)}
                  className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer"
                >
                  通过
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 弹窗 2：驳回原因弹窗 */}
      {rejectingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleConfirmReject}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                驳回秘书处管理员认证申请
              </h3>
              <button
                type="button"
                onClick={() => setRejectingRecord(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              正在驳回 <span className="text-slate-900 font-bold">{rejectingRecord.realName}</span>
              （@{rejectingRecord.username} · {rejectingRecord.organization}）的秘书处管理员认证记录。
            </p>

            {rejectError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 font-bold">
                {rejectError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                驳回原因说明 <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={rejectReasonInput}
                onChange={(e) => {
                  setRejectReasonInput(e.target.value);
                  if (e.target.value.trim()) setRejectError(null);
                }}
                placeholder="请输入具体的驳回原因..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRejectingRecord(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                确认驳回
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 弹窗 3：新增 / 编辑 秘书处管理员弹窗（仅含：选择用户账号、真实姓名、手机号、所属单位） */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl my-8">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between">
              <span className="font-bold text-base flex items-center gap-2">
                <UserCheck className="w-4 h-4" />
                <span>
                  {editingRecord
                    ? `编辑秘书处管理员 — ${editingRecord.realName}`
                    : '新增秘书处管理员（默认审核通过）'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* 1. 选择用户账号 */}
              {!editingRecord ? (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    选择用户账号 <span className="text-red-500">*</span>
                    <span className="text-slate-400 font-normal ml-1">
                      （支持输入用户名/姓名/手机号查询）
                    </span>
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={
                        selectedPlatformUser
                          ? `@${selectedPlatformUser.username}${
                              selectedPlatformUser.realName &&
                              selectedPlatformUser.realName !== '-'
                                ? `（${selectedPlatformUser.realName}）`
                                : selectedPlatformUser.name
                                ? `（${selectedPlatformUser.name}）`
                                : ''
                            }`
                          : userSearchKw
                      }
                      onFocus={() => {
                        if (selectedPlatformUser) {
                          setSelectedUserId('');
                        }
                        setUserDropdownOpen(true);
                      }}
                      onBlur={() => setTimeout(() => setUserDropdownOpen(false), 180)}
                      onChange={(e) => {
                        setSelectedUserId('');
                        setUserSearchKw(e.target.value);
                        setUserDropdownOpen(true);
                      }}
                      placeholder="请搜索并选择平台用户账号..."
                      className="w-full pl-9 pr-8 py-2.5 border border-slate-300 focus:border-[#0284C7] rounded-lg text-xs text-slate-900 bg-white focus:outline-none"
                    />
                    {(selectedPlatformUser || userSearchKw) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUserId('');
                          setUserSearchKw('');
                          setUserDropdownOpen(true);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        title="重新选择账号"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}

                    {userDropdownOpen && (
                      <div className="absolute z-40 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl divide-y divide-slate-100 text-xs">
                        {filteredUserOptions.length === 0 ? (
                          <div className="p-3.5 text-center text-slate-400">
                            未找到匹配的平台用户账号
                          </div>
                        ) : (
                          filteredUserOptions.map((u) => {
                            const dispName =
                              u.realName && u.realName.trim() && u.realName !== '-'
                                ? u.realName
                                : u.name;
                            return (
                              <button
                                key={u.id}
                                type="button"
                                onMouseDown={() => handlePickUserAccount(u)}
                                className="w-full px-3.5 py-2.5 text-left hover:bg-sky-50 flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <span className="font-mono font-bold text-[#0284C7]">
                                    @{u.username || u.id}
                                  </span>
                                  <span className="text-slate-800 font-semibold ml-2">
                                    {dispName}
                                  </span>
                                </div>
                                <span className="font-mono text-slate-500 shrink-0">
                                  {u.phone || '未绑手机'}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    用户账号
                  </label>
                  <div className="w-full px-3.5 py-2.5 rounded-lg bg-slate-100 border border-slate-300 text-xs font-mono font-bold text-slate-800">
                    @{editingRecord.username}
                  </div>
                </div>
              )}

              {/* 2. 真实姓名 */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  真实姓名 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formRealName}
                  onChange={(e) => setFormRealName(e.target.value)}
                  placeholder="请输入真实姓名"
                  className="w-full px-3.5 py-2.5 border border-slate-300 focus:border-[#0284C7] rounded-lg text-sm bg-white text-slate-900 focus:outline-none"
                />
              </div>

              {/* 3. 手机号 */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  手机号 <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={11}
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="请输入 11 位手机号码"
                  className="w-full px-3.5 py-2.5 border border-slate-300 focus:border-[#0284C7] rounded-lg text-sm font-mono bg-white text-slate-900 focus:outline-none"
                />
              </div>

              {/* 4. 所属单位 */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  所属单位 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formOrganization}
                  onChange={(e) => setFormOrganization(e.target.value)}
                  placeholder="请输入所属单位（如：大赛组委会秘书处）"
                  className="w-full px-3.5 py-2.5 border border-slate-300 focus:border-[#0284C7] rounded-lg text-sm bg-white text-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs"
                >
                  {editingRecord ? '确认保存' : '确认新增'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 弹窗 4：删除确认弹窗 */}
      {deletingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                确认删除秘书处管理员认证记录
              </h3>
              <button
                type="button"
                onClick={() => setDeletingRecord(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              确定要删除{' '}
              <span className="font-bold text-slate-900">{deletingRecord.realName}</span>（@
              {deletingRecord.username} · {deletingRecord.organization}
              ）的秘书处管理员认证记录吗？删除后将同步回收该账号的秘书处管理员扩展权限。
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingRecord(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer shadow-xs"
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
