import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Search,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import type { PlatformDirectoryUser } from './TeamRegistrationSystem';

export interface SecretariatAdminCertRecord {
  id: string;
  username: string;
  realName: string;
  phone: string;
  email: string;
  creator: string;
  createdAt: string;
}

export const INITIAL_SECRETARIAT_CERT_RECORDS: SecretariatAdminCertRecord[] = [
  {
    id: 'sec-cert-1',
    username: 'wangmishu',
    realName: '王静怡',
    phone: '13600136000',
    email: 'secretariat@gwc-sec.org.cn',
    creator: '陈建国（组委会超级管理员）',
    createdAt: '2026-02-01 09:00:00',
  },
];

function resolveFieldOrDash(value?: string | null): string {
  if (!value) return '-';
  const trimmed = value.trim();
  if (!trimmed || trimmed === '-') return '-';
  return trimmed;
}

function resolveUserProfileEcho(user: PlatformDirectoryUser) {
  return {
    realName: resolveFieldOrDash(user.realName),
    phone: resolveFieldOrDash(user.phone),
    email: resolveFieldOrDash(user.email),
  };
}

interface AdminSecretariatVerificationManagementProps {
  records: SecretariatAdminCertRecord[];
  onChangeRecords: React.Dispatch<React.SetStateAction<SecretariatAdminCertRecord[]>>;
  platformUsers: PlatformDirectoryUser[];
  creatorName: string;
  onAddSync?: (record: SecretariatAdminCertRecord) => void;
  onDeleteSync?: (record: SecretariatAdminCertRecord) => void;
}

export const AdminSecretariatVerificationManagement: React.FC<
  AdminSecretariatVerificationManagementProps
> = ({
  records,
  onChangeRecords,
  platformUsers,
  creatorName,
  onAddSync,
  onDeleteSync,
}) => {
  // 筛选条件（无审核状态筛选，仅关键词与创建日期区间）
  const [searchKeyword, setSearchKeyword] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');

  // 查看详情弹窗
  const [inspectingRecord, setInspectingRecord] = useState<SecretariatAdminCertRecord | null>(null);

  // 新增弹窗（仅选择用户账号，自动从用户详情读取真实姓名、手机号、邮箱并回显）
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userSearchKw, setUserSearchKw] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // 删除确认弹窗
  const [deletingRecord, setDeletingRecord] = useState<SecretariatAdminCertRecord | null>(null);

  // 顶部提示条
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3500);
  };

  // 可选择的用户账号（平台内未删除账号）
  const activePlatformUsers = useMemo(
    () => platformUsers.filter((u) => !u.isDeleted),
    [platformUsers]
  );

  // 结合平台用户最新信息解析展示字段（若用户资料缺失则显示 "-"）
  const resolveRecordDisplayFields = (item: SecretariatAdminCertRecord) => {
    const matchedUser = activePlatformUsers.find(
      (u) => (u.username || '').toLowerCase() === item.username.toLowerCase()
    );
    if (matchedUser) {
      return resolveUserProfileEcho(matchedUser);
    }
    return {
      realName: resolveFieldOrDash(item.realName),
      phone: resolveFieldOrDash(item.phone),
      email: resolveFieldOrDash(item.email),
    };
  };

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const display = resolveRecordDisplayFields(item);
      if (searchKeyword.trim()) {
        const kw = searchKeyword.trim().toLowerCase();
        const matchUser = item.username.toLowerCase().includes(kw);
        const matchName = display.realName.toLowerCase().includes(kw);
        const matchPhone = display.phone.toLowerCase().includes(kw);
        const matchEmail = display.email.toLowerCase().includes(kw);
        if (!matchUser && !matchName && !matchPhone && !matchEmail) {
          return false;
        }
      }
      const createDate = item.createdAt.slice(0, 10);
      if (dateStart && createDate < dateStart) return false;
      if (dateEnd && createDate > dateEnd) return false;
      return true;
    });
  }, [records, searchKeyword, dateStart, dateEnd, activePlatformUsers]);

  const filteredUserOptions = useMemo(() => {
    const kw = userSearchKw.trim().toLowerCase();
    if (!kw) return activePlatformUsers;
    return activePlatformUsers.filter(
      (u) =>
        (u.username || '').toLowerCase().includes(kw) ||
        (u.realName || '').toLowerCase().includes(kw) ||
        (u.name || '').toLowerCase().includes(kw) ||
        (u.phone || '').toLowerCase().includes(kw) ||
        (u.email || '').toLowerCase().includes(kw)
    );
  }, [activePlatformUsers, userSearchKw]);

  const selectedPlatformUser = useMemo(
    () => activePlatformUsers.find((u) => u.id === selectedUserId) || null,
    [activePlatformUsers, selectedUserId]
  );

  const selectedUserEcho = useMemo(
    () => (selectedPlatformUser ? resolveUserProfileEcho(selectedPlatformUser) : null),
    [selectedPlatformUser]
  );

  const formatNow = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
      now.getHours()
    )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  };

  const handleOpenAddModal = () => {
    setSelectedUserId('');
    setUserSearchKw('');
    setUserDropdownOpen(false);
    setFormError(null);
    setFormModalOpen(true);
  };

  const handlePickUserAccount = (user: PlatformDirectoryUser) => {
    setSelectedUserId(user.id);
    setUserSearchKw('');
    setUserDropdownOpen(false);
    setFormError(null);
  };

  const handleResetFilters = () => {
    setSearchKeyword('');
    setDateStart('');
    setDateEnd('');
  };

  const handleAddSecretariatAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedPlatformUser) {
      setFormError('请先选择需要设为秘书处管理员的用户账号');
      return;
    }

    const targetUsername = selectedPlatformUser.username || selectedPlatformUser.id;
    const duplicate = records.find(
      (r) => r.username.toLowerCase() === targetUsername.toLowerCase()
    );
    if (duplicate) {
      setFormError(`用户账号 @${targetUsername} 已存在秘书处管理员记录，请勿重复新增。`);
      return;
    }

    const echo = resolveUserProfileEcho(selectedPlatformUser);
    const nowTime = formatNow();
    const newRec: SecretariatAdminCertRecord = {
      id: `sec-cert-${Date.now()}`,
      username: targetUsername,
      realName: echo.realName,
      phone: echo.phone,
      email: echo.email,
      creator: creatorName,
      createdAt: nowTime,
    };

    onChangeRecords((prev) => [newRec, ...prev]);
    onAddSync?.(newRec);
    setFormModalOpen(false);
    const displayTag = echo.realName !== '-' ? `${echo.realName}（@${newRec.username}）` : `@${newRec.username}`;
    triggerToast(`已成功新增秘书处管理员【${displayTag}】，秘书处权限已同步开通！`);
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
    const targetDisplay = resolveRecordDisplayFields(target);
    const displayTag =
      targetDisplay.realName !== '-'
        ? `${targetDisplay.realName}（@${target.username}）`
        : `@${target.username}`;
    triggerToast(`已删除【${displayTag}】的秘书处管理员记录！`);
  };

  const inspectingDisplay = inspectingRecord
    ? resolveRecordDisplayFields(inspectingRecord)
    : null;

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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5">
            <label className="block text-xs font-bold text-slate-600 mb-1">
              关键词检索（账号/姓名/手机号/邮箱）
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="搜索用户账号、真实姓名、手机号、邮箱..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0284C7]"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-bold text-slate-600 mb-1">创建开始日期</label>
            <input
              type="date"
              value={dateStart}
              onChange={(e) => setDateStart(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-bold text-slate-600 mb-1">创建结束日期</label>
            <input
              type="date"
              value={dateEnd}
              onChange={(e) => setDateEnd(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div className="lg:col-span-1 flex items-center justify-end">
            <button
              type="button"
              onClick={handleResetFilters}
              className="w-full sm:w-auto px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置</span>
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            选择平台用户账号即可新增秘书处管理员（系统将自动读取用户的真实姓名、手机号、邮箱信息，新增后即时生效）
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

      {/* 数据列表表格（无审核状态、审核人、提交时间、审核时间字段；保留创建人与创建时间） */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                <th className="py-3.5 px-4">用户账号</th>
                <th className="py-3.5 px-3">真实姓名</th>
                <th className="py-3.5 px-3">手机号</th>
                <th className="py-3.5 px-3">邮箱</th>
                <th className="py-3.5 px-3">创建人</th>
                <th className="py-3.5 px-3">创建时间</th>
                <th className="py-3.5 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs bg-white">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                    当前筛选条件下暂无秘书处管理员记录
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => {
                  const display = resolveRecordDisplayFields(item);
                  return (
                    <tr key={item.id} className="hover:bg-sky-50/40 transition-colors">
                      {/* 1. 用户账号 */}
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-800 whitespace-nowrap">
                        @{item.username}
                      </td>

                      {/* 2. 真实姓名 */}
                      <td className="py-3.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {display.realName}
                      </td>

                      {/* 3. 手机号 */}
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-700 font-bold whitespace-nowrap">
                        {display.phone}
                      </td>

                      {/* 4. 邮箱 */}
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {display.email}
                      </td>

                      {/* 5. 创建人 */}
                      <td className="py-3.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                        {item.creator || '-'}
                      </td>

                      {/* 6. 创建时间 */}
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {item.createdAt}
                      </td>

                      {/* 7. 操作 */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectingRecord(item)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                          >
                            查看详情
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 弹窗 1：查看详情弹窗 */}
      {inspectingRecord && inspectingDisplay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs text-[#0284C7] font-bold">秘书处管理员信息详情</div>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                  {inspectingDisplay.realName !== '-'
                    ? `${inspectingDisplay.realName}（@${inspectingRecord.username}）`
                    : `@${inspectingRecord.username}`}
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

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">用户账号</span>
                <span className="text-slate-900 font-mono font-bold">
                  @{inspectingRecord.username}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">真实姓名</span>
                <span className="text-slate-900 font-bold">{inspectingDisplay.realName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">手机号</span>
                <span className="text-slate-800 font-mono font-bold">
                  {inspectingDisplay.phone}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">邮箱</span>
                <span className="text-slate-800 font-mono break-all text-right">
                  {inspectingDisplay.email}
                </span>
              </div>

              <div className="pt-2.5 border-t border-slate-200 space-y-2.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">创建人</span>
                  <span className="text-slate-800 font-semibold">
                    {inspectingRecord.creator || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">创建时间</span>
                  <span className="text-slate-700 font-mono">{inspectingRecord.createdAt}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setInspectingRecord(null)}
                className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                关闭窗口
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 弹窗 2：新增秘书处管理员弹窗（仅选择用户账号，自动读取真实姓名、手机号、邮箱并回显） */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl my-8">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white flex items-center justify-between">
              <span className="font-bold text-base flex items-center gap-2">
                <UserCheck className="w-4 h-4" />
                <span>新增秘书处管理员</span>
              </span>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSecretariatAdmin} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* 1. 选择用户账号 */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  选择用户账号 <span className="text-red-500">*</span>
                  <span className="text-slate-400 font-normal ml-1">
                    （支持输入用户名/姓名/手机号/邮箱查询）
                  </span>
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={
                      selectedPlatformUser
                        ? `@${selectedPlatformUser.username}${
                            selectedUserEcho && selectedUserEcho.realName !== '-'
                              ? `（${selectedUserEcho.realName}）`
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
                    <div className="absolute z-40 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl divide-y divide-slate-100 text-xs">
                      {filteredUserOptions.length === 0 ? (
                        <div className="p-3.5 text-center text-slate-400">
                          未找到匹配的平台用户账号
                        </div>
                      ) : (
                        filteredUserOptions.map((u) => {
                          const echo = resolveUserProfileEcho(u);
                          const alreadyAdded = records.some(
                            (r) =>
                              r.username.toLowerCase() === (u.username || u.id).toLowerCase()
                          );
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onMouseDown={() => handlePickUserAccount(u)}
                              className="w-full px-3.5 py-2.5 text-left hover:bg-sky-50 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-[#0284C7]">
                                    @{u.username || u.id}
                                  </span>
                                  <span className="text-slate-800 font-semibold">
                                    {echo.realName !== '-' ? echo.realName : '未实名'}
                                  </span>
                                  {alreadyAdded && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                      已添加
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                                  手机：{echo.phone} ｜ 邮箱：{echo.email}
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 2. 所选用户详细信息自动回显（只读：真实姓名、手机号、邮箱，无则显示 "-"） */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">
                    用户信息自动回显
                  </span>
                  <span className="text-[11px] text-slate-400">
                    读取自所选用户档案（缺失项显示 -）
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-slate-500 inline-flex items-center gap-1.5 shrink-0">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>真实姓名</span>
                    </span>
                    <span className="font-bold text-slate-900">
                      {selectedUserEcho ? selectedUserEcho.realName : '-'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-slate-500 inline-flex items-center gap-1.5 shrink-0">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>手机号</span>
                    </span>
                    <span className="font-mono font-bold text-slate-800">
                      {selectedUserEcho ? selectedUserEcho.phone : '-'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-slate-500 inline-flex items-center gap-1.5 shrink-0">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>邮箱</span>
                    </span>
                    <span className="font-mono text-slate-800 break-all text-right">
                      {selectedUserEcho ? selectedUserEcho.email : '-'}
                    </span>
                  </div>
                </div>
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
                  确认新增
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 弹窗 3：删除确认弹窗 */}
      {deletingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                确认删除秘书处管理员记录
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
              <span className="font-bold text-slate-900">
                {resolveRecordDisplayFields(deletingRecord).realName !== '-'
                  ? `${resolveRecordDisplayFields(deletingRecord).realName}（@${deletingRecord.username}）`
                  : `@${deletingRecord.username}`}
              </span>{' '}
              的秘书处管理员记录吗？删除后将同步回收该账号的秘书处管理员扩展权限。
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
