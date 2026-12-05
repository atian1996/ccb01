import React, { useState, useRef } from 'react';
import {
  ArrowLeft,
  Award,
  FileText,
  Video,
  FileArchive,
  Paperclip,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Trash2,
  Edit3,
  History,
  Sparkles,
  Users,
  Clock,
  ShieldCheck,
  X,
  Plus,
} from 'lucide-react';
import type { CompetitionCatalogItem } from '../data/competitionData';
import type { UserProfileData } from './AuthAndUserCenter';
import {
  AuditStageBadgeWithTooltip,
  TeamLogoAvatar,
  maskPhone,
  maskEmail,
} from './TeamRegistrationSystem';
import {
  WORKS_ATTACHMENT_SLOTS_META,
  formatWorksTrackLabel,
  formatBytesReadable,
  resolveWorksAuditStages,
  type WorksRegistrationConfig,
  type WorksTeamRecord,
  type WorksAttachmentItem,
} from '../data/worksCompetitionData';

interface WorksMyRegistrationsPanelProps {
  currentUser: UserProfileData;
  worksTeams: WorksTeamRecord[];
  onUpdateWorksTeams: (next: WorksTeamRecord[]) => void;
  onEditWorksTeam: (team: WorksTeamRecord) => void;
  onDisbandWorksTeamNotify?: (team: WorksTeamRecord) => void;
  competitions?: CompetitionCatalogItem[];
  worksConfigs?: WorksRegistrationConfig[];
}

export const WorksMyRegistrationsPanel: React.FC<WorksMyRegistrationsPanelProps> = ({
  currentUser,
  worksTeams,
  onUpdateWorksTeams,
  onEditWorksTeam,
  onDisbandWorksTeamNotify,
  competitions = [],
  worksConfigs = [],
}) => {
  // 二级 Tab：我发起的 | 我参与的（与防护赛报名保持完全一致）
  const [subTab, setSubTab] = useState<'created' | 'participated'>('created');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [disbandConfirmTeam, setDisbandConfirmTeam] = useState<WorksTeamRecord | null>(null);
  const [finalSupplementModalTeam, setFinalSupplementModalTeam] =
    useState<WorksTeamRecord | null>(null);
  const [declineModalTeam, setDeclineModalTeam] = useState<WorksTeamRecord | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const finalUploadRef = useRef<HTMLInputElement | null>(null);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3200);
  };

  // 严格校验仅展示【作品赛】赛事记录，防止与防护赛数据混杂
  const isWorksCompetition = (competitionId: string) => {
    const matched = competitions.find((c) => c.id === competitionId);
    if (matched?.competitionType) return matched.competitionType === '作品赛';
    return true;
  };

  const resolveRegEndTime = (competitionId: string): string => {
    const cfg = worksConfigs.find((c) => c.eventId === competitionId);
    if (cfg?.regEndTime) {
      return cfg.regEndTime.replace('T', ' ');
    }
    const comp = competitions.find((c) => c.id === competitionId);
    if (comp?.endDate) {
      return `${comp.endDate} 23:59:59`;
    }
    return '2026-11-20 18:00:00';
  };

  const computeConfirmProgress = (team: WorksTeamRecord): string => {
    const invited = team.members || [];
    if (invited.length === 0) return '仅队长1人';
    const accepted = invited.filter((m) => m.confirmStatus === 'accepted').length;
    const declined = invited.filter((m) => m.confirmStatus === 'declined').length;
    return `已邀${invited.length}人（${accepted}同意 / ${declined}拒绝）`;
  };

  const isCaptainOf = (team: WorksTeamRecord) =>
    team.captainUsername.toLowerCase() === (currentUser.username || '').toLowerCase() ||
    team.captainName === currentUser.name ||
    (Boolean(currentUser.phone) && team.captainPhone === currentUser.phone);

  const findMyMembership = (team: WorksTeamRecord) =>
    team.members.find(
      (m) =>
        m.name === currentUser.name ||
        (Boolean(currentUser.phone) && m.phone === currentUser.phone)
    );

  const myCreatedTeams = worksTeams.filter(
    (t) => t.status !== 'disbanded' && isWorksCompetition(t.competitionId) && isCaptainOf(t)
  );
  const myParticipatedTeams = worksTeams.filter(
    (t) =>
      t.status !== 'disbanded' &&
      isWorksCompetition(t.competitionId) &&
      !isCaptainOf(t) &&
      Boolean(findMyMembership(t))
  );

  const activeDetailTeam = selectedTeamId
    ? worksTeams.find(
        (t) =>
          t.id === selectedTeamId &&
          t.status !== 'disbanded' &&
          isWorksCompetition(t.competitionId)
      ) || null
    : null;

  // 解散队伍（与防护赛一致：删除当前报名记录并通知已邀请成员）
  const handleConfirmDisband = () => {
    if (!disbandConfirmTeam) return;
    const dissolvedTeam = disbandConfirmTeam;
    onUpdateWorksTeams(worksTeams.filter((t) => t.id !== dissolvedTeam.id));
    onDisbandWorksTeamNotify?.(dissolvedTeam);
    setSelectedTeamId((prev) => (prev === dissolvedTeam.id ? null : prev));
    triggerToast(
      `队伍【${dissolvedTeam.teamName}】已解散，对应报名记录已从【我的报名】中删除，并已向受邀成员发送通知。`
    );
    setDisbandConfirmTeam(null);
  };

  // 上传决赛补充材料（支持新增与移除补充附件，原初赛作品文件锁定不可改动）
  const handleFinalSupplementUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!finalSupplementModalTeam) return;
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const now = new Date();
    const ts = `2026-10-28 ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newAtts: WorksAttachmentItem[] = Array.from(files).map((file, i) => {
      const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
      return {
        id: `wfin-${Date.now()}-${i}`,
        slot: 'finalSupplement',
        name: file.name,
        sizeBytes: Math.max(file.size, 1024 * 128),
        sizeLabel: formatBytesReadable(Math.max(file.size, 1024 * 128)),
        ext: extMatch ? extMatch[1] : 'file',
        uploadedAt: ts,
      };
    });

    onUpdateWorksTeams(
      worksTeams.map((t) =>
        t.id === finalSupplementModalTeam.id
          ? {
              ...t,
              finalSupplementAttachments: [
                ...(t.finalSupplementAttachments || []),
                ...newAtts,
              ],
              updatedAt: ts,
            }
          : t
      )
    );
    triggerToast(`已成功新增 ${newAtts.length} 份决赛补充材料（原有初赛作品文件保持锁定未修改）。`);
    e.target.value = '';
  };

  const handleDemoAddFinalSupplement = () => {
    if (!finalSupplementModalTeam) return;
    const currentTeam =
      worksTeams.find((t) => t.id === finalSupplementModalTeam.id) || finalSupplementModalTeam;
    const ts = '2026-10-28 16:45:00';
    const demoFile: WorksAttachmentItem = {
      id: `wfin-demo-${Date.now()}`,
      slot: 'finalSupplement',
      name: `全国总决赛补充演示PPT与现场答辩讲稿_${
        (currentTeam.finalSupplementAttachments?.length || 0) + 1
      }.pptx`,
      sizeBytes: 19400000,
      sizeLabel: '18.5 MB',
      ext: 'pptx',
      uploadedAt: ts,
    };
    onUpdateWorksTeams(
      worksTeams.map((t) =>
        t.id === currentTeam.id
          ? {
              ...t,
              finalSupplementAttachments: [
                ...(t.finalSupplementAttachments || []),
                demoFile,
              ],
              updatedAt: ts,
            }
          : t
      )
    );
    triggerToast('已新增决赛补充材料附件（原有初赛作品文件保持锁定不可修改）。');
  };

  const handleRemoveFinalSupplement = (teamId: string, attId: string) => {
    const ts = '2026-10-28 16:48:00';
    onUpdateWorksTeams(
      worksTeams.map((t) =>
        t.id === teamId
          ? {
              ...t,
              finalSupplementAttachments: (t.finalSupplementAttachments || []).filter(
                (a) => a.id !== attId
              ),
              updatedAt: ts,
            }
          : t
      )
    );
    triggerToast('已移除该份决赛补充材料。');
  };

  // 我参与的：同意 / 拒绝邀请
  const handleRespondInvite = (
    team: WorksTeamRecord,
    decision: 'accepted' | 'declined',
    reason?: string
  ) => {
    onUpdateWorksTeams(
      worksTeams.map((t) => {
        if (t.id !== team.id) return t;
        return {
          ...t,
          members: t.members.map((m) =>
            m.name === currentUser.name ||
            (Boolean(currentUser.phone) && m.phone === currentUser.phone)
              ? {
                  ...m,
                  confirmStatus: decision,
                  declineReason: decision === 'declined' ? reason || '时间冲突' : undefined,
                }
              : m
          ),
        };
      })
    );
    triggerToast(
      decision === 'accepted'
        ? `您已同意加入作品赛队伍【${team.teamName}】！`
        : `您已拒绝队伍【${team.teamName}】的入队邀请。`
    );
  };

  // 共用弹窗渲染（详情页 & 列表页均可直接唤起“补充修改”/“解散队伍”/“拒绝邀请”）
  const renderSharedModals = () => {
    const activeSuppTeam = finalSupplementModalTeam
      ? worksTeams.find((t) => t.id === finalSupplementModalTeam.id) || finalSupplementModalTeam
      : null;

    return (
      <>
        {/* 解散队伍二次确认弹窗 */}
        {disbandConfirmTeam && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-red-600 text-white font-extrabold text-sm flex items-center justify-between">
                <span>确认解散作品赛队伍</span>
                <button
                  type="button"
                  onClick={() => setDisbandConfirmTeam(null)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs text-slate-600">
                <p className="text-sm font-bold text-slate-900">
                  确定解散队伍【{disbandConfirmTeam.teamName}】吗？
                </p>
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-1 leading-relaxed">
                  <div>1. 解散后，该队伍的报名记录将从“我的报名”中直接删除；</div>
                  <div>2. 系统将同步通知所有拟邀请队员与指导教师队伍已解散。</div>
                </div>
                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setDisbandConfirmTeam(null)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDisband}
                    className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  >
                    确认解散
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 决赛补充修改弹窗 */}
        {activeSuppTeam && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
                <div className="font-extrabold text-sm flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  <span>补充修改 · 决赛补充材料（{activeSuppTeam.teamName}）</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFinalSupplementModalTeam(null)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-medium leading-relaxed">
                  规则说明：为保障评审公平性，初赛已提交的 4 类原作品文件已永久锁定不可删除或替换；此处仅支持对
                  <strong>决赛补充材料</strong>进行新增或调整（如总决赛答辩 PPT、最新测试报告或补充演示材料）。
                </div>

                <div className="p-5 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 text-center space-y-3">
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => finalUploadRef.current?.click()}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>选择新增补充文件</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDemoAddFinalSupplement}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-700 text-xs font-bold cursor-pointer"
                    >
                      [演示辅助] 一键追加答辩PPT
                    </button>
                  </div>
                  <input
                    ref={finalUploadRef}
                    type="file"
                    multiple
                    onChange={handleFinalSupplementUpload}
                    className="hidden"
                  />
                  <p className="text-[11px] text-slate-500">
                    支持 PDF / PPTX / DOCX / MP4 / ZIP 等常见格式
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-bold text-slate-700">
                    已上传的决赛补充材料（
                    {(activeSuppTeam.finalSupplementAttachments || []).length} 份）：
                  </div>
                  {(activeSuppTeam.finalSupplementAttachments || []).length === 0 ? (
                    <div className="px-3 py-4 text-center rounded-lg bg-slate-50 border border-dashed border-slate-200 text-slate-400">
                      暂无决赛补充材料，请点击上方按钮上传
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {(activeSuppTeam.finalSupplementAttachments || []).map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 truncate">{f.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono-num">
                              {f.sizeLabel} · {f.uploadedAt}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFinalSupplement(activeSuppTeam.id, f.id)}
                            className="text-slate-400 hover:text-red-600 p-1 cursor-pointer shrink-0"
                            title="移除该补充材料"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setFinalSupplementModalTeam(null)}
                    className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    完成并保存
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 拒绝邀请弹窗 */}
        {declineModalTeam && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-900 text-white font-bold text-sm flex items-center justify-between">
                <span>确认拒绝作品赛入队邀请</span>
                <button
                  type="button"
                  onClick={() => setDeclineModalTeam(null)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <label className="block text-xs font-bold text-slate-700">
                  拒绝原因（选填）：
                </label>
                <input
                  type="text"
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="例如：本学期科研时间冲突"
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:border-[#0284C7] focus:outline-none"
                />
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setDeclineModalTeam(null)}
                    className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleRespondInvite(declineModalTeam, 'declined', declineReason);
                      setDeclineModalTeam(null);
                    }}
                    className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg cursor-pointer"
                  >
                    确认拒绝
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  // ============================================================================
  // 详情页视图（排版、横幅与双列审核流转状态区与防护赛详情页保持高度一致）
  // ============================================================================
  if (activeDetailTeam) {
    const team = activeDetailTeam;
    const isCaptain = isCaptainOf(team);
    const myMembership = findMyMembership(team);
    const auditStages = resolveWorksAuditStages(team);
    const studentMembers = team.members.filter((m) => m.role === 'member');
    const advisorMembers = team.members.filter((m) => m.role === 'advisor');

    const latestVersion =
      team.versions.length > 0 ? team.versions[team.versions.length - 1].version : null;

    return (
      <div className="space-y-5">
        {toastMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{toastMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMsg(null)}
              className="text-emerald-700 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 顶部操作返回栏（与防护赛详情页一致） */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedTeamId(null)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-[#0284C7] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回【我的报名】列表</span>
          </button>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${auditStages.regBadgeClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${auditStages.regDotClass}`} />
            <span>当前报名状态：{auditStages.regStatusLabel}</span>
          </span>
        </div>

        {/* 阶段 3~11 状态指引横幅（与防护赛详情页状态横幅体系完全一致） */}
        {auditStages.stageNumber === 3 && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-amber-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>队伍与作品已正式提交 · 当前处于「高校待审核」阶段</span>
              </div>
              <p className="text-xs text-amber-700">
                作品文件已生成锁定版本（{latestVersion || 'V1.0'}），正在等待 {team.university} 管理员完成资格与作品审核，期间不可修改。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-amber-200 text-xs font-bold text-amber-700 shrink-0">
              等待高校审核
            </span>
          </div>
        )}

        {auditStages.stageNumber === 4 && (
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-[#0369A1] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0" />
                <span>高校资格审核已通过 · 当前处于「校内评审中」阶段</span>
              </div>
              <p className="text-xs text-slate-600">
                队伍与作品信息已锁定（只能查看，不可修改）。高校管理员可根据赛制配置分配校内评审专家打分，或在评审后申报本校推荐晋级初赛名单。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-sky-200 text-xs font-bold text-[#0369A1] shrink-0">
              只能查看，不可修改
            </span>
          </div>
        )}

        {auditStages.stageNumber === 5 && (
          <div className="p-5 rounded-xl bg-red-50 border-2 border-red-300 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-red-800 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                <span>高校审核已驳回 · 请修改队伍或作品信息后点击底部【修改并重新提交】</span>
              </div>
              <span className="text-xs font-bold text-red-600">可修改并重新提交</span>
            </div>
            <p className="text-xs sm:text-sm text-red-700 leading-relaxed">
              <strong>高校审核驳回原因：</strong>
              {team.rejectReason || '作品材料或团队信息不符合高校审核要求，请修改完善后重新提交审核。'}
            </p>
          </div>
        )}

        {auditStages.stageNumber === 6 && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-indigo-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  高校已申报晋级名单{team.schoolRank ? `（校内排名：第 ${team.schoolRank} 名）` : ''} · 等待大赛秘书处初审
                </span>
              </div>
              <p className="text-xs text-indigo-700">
                {team.university} 管理员已将您的队伍列入推荐晋级初赛名单并提交至大赛秘书处，秘书处初审通过后即正式进入全国初赛评审。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-indigo-700 shrink-0">
              待秘书处初审
            </span>
          </div>
        )}

        {auditStages.stageNumber === 7 && (
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>未晋级初赛 · 本次参赛流程已终止</span>
              </div>
              <p className="text-xs text-slate-600">
                {team.university} 管理员已完成本校晋级初赛名单申报，本队伍未在本次校内推荐晋级名单中，后续晋级与评审流程已终止。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-600 shrink-0">
              只能查看，流程终止
            </span>
          </div>
        )}

        {auditStages.stageNumber === 8 && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-indigo-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>秘书处初审已通过 · 当前处于「初赛评审中」阶段</span>
              </div>
              <p className="text-xs text-indigo-700">
                您的作品已通过秘书处初审并进入全国初赛专家评审池，正由评审专家进行多维度评审打分，请静候总决赛晋级名单公布。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-indigo-700 shrink-0">
              初赛评审中
            </span>
          </div>
        )}

        {auditStages.stageNumber === 9 && (
          <div className="p-5 rounded-xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-sm font-extrabold text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>
                  待秘书处初审 · 秘书处初审驳回（待高校重报）
                </span>
              </div>
              <p className="text-xs text-amber-800">
                当前所属高校晋级申报批次正在等待 {team.university} 管理员重新修改晋级名单并再次报送，选手端无需且不可修改作品信息。
              </p>
            </div>
            <span className="text-xs font-bold text-amber-800 bg-white px-3 py-1 rounded-lg border border-amber-300 inline-flex items-center gap-1 shrink-0">
              <Lock className="w-3.5 h-3.5" />
              <span>等待高校重报，队长不可修改</span>
            </span>
          </div>
        )}

        {auditStages.stageNumber === 10 && (
          <div className="p-5 rounded-xl bg-emerald-50 border-2 border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm sm:text-base font-extrabold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>已晋级全国总决赛 · 原初赛作品已锁定，支持新增或调整决赛补充材料</span>
              </div>
              <p className="text-xs text-emerald-800">
                恭喜！您的作品已通过秘书处初赛评选并入选全国总决赛名单。您可点击下方【补充修改】按钮上传或调整现场答辩 PPT 等决赛补充材料。
              </p>
            </div>
            {isCaptain && (
              <button
                type="button"
                onClick={() => setFinalSupplementModalTeam(team)}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>补充修改</span>
              </button>
            )}
          </div>
        )}

        {auditStages.stageNumber === 11 && (
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>未晋级决赛 · 本次参赛流程已结束</span>
              </div>
              <p className="text-xs text-slate-600">
                大赛秘书处已完成全国初赛评审与决赛晋级名单公布，本作品未入选全国总决赛，当前记录已归档为只读状态。
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-600 shrink-0">
              只能查看，流程结束
            </span>
          </div>
        )}

        {/* 队员/指导教师待处理邀请操作条 */}
        {!isCaptain &&
          myMembership?.confirmStatus === 'pending' &&
          (team.status === 'inviting' || team.status === 'draft') && (
            <div className="bg-amber-50/80 rounded-xl border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-amber-900">
                队长【{team.captainName}】邀请您作为「
                {myMembership.role === 'advisor' ? '指导教师' : '参赛队员'}
                」加入本作品赛队伍，请确认响应：
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDeclineReason('');
                    setDeclineModalTeam(team);
                  }}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold cursor-pointer"
                >
                  拒绝邀请
                </button>
                <button
                  type="button"
                  onClick={() => handleRespondInvite(team, 'accepted')}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  同意加入队伍
                </button>
              </div>
            </div>
          )}

        {/* 主体详情卡片（与防护赛统一外层卡片 + 三段式状态摘要头部） */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="bg-slate-50/70 border-b border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <TeamLogoAvatar logo={team.teamLogo} teamName={team.teamName} size="lg" />
              <div className="space-y-1.5">
                {/* 报名状态 + 高校审核 + 秘书处审核 三列对齐条（与防护赛一致） */}
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${auditStages.regDotClass}`} />
                    <span className={auditStages.regColorClass}>
                      报名状态：{auditStages.regStatusLabel}
                    </span>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span>高校审核：</span>
                    <AuditStageBadgeWithTooltip
                      status={auditStages.schoolStatus}
                      customLabel={auditStages.schoolBadgeLabel}
                      rejectReason={auditStages.schoolRejectReason}
                      stageLabel="高校审核"
                    />
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span>秘书处审核：</span>
                    <AuditStageBadgeWithTooltip
                      status={auditStages.secretariatStatus}
                      customLabel={auditStages.secretariatBadgeLabel}
                      stageLabel="秘书处审核"
                      hideRejectReason
                    />
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {team.teamName}
                </h3>

                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span>赛事：</span>
                    <strong className="text-slate-700">{team.competitionTitle}</strong>
                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                      作品赛
                    </span>
                  </span>
                  <span>·</span>
                  <span>
                    所属院校：<strong className="text-[#0369A1]">{team.university}</strong>
                  </span>
                  <span>·</span>
                  <span>
                    报名截止：
                    <strong className="font-mono-num text-slate-700">
                      {resolveRegEndTime(team.competitionId)}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    赛道方向：
                    <strong className="text-[#0284C7]">{formatWorksTrackLabel(team)}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <span className="text-[11px] text-slate-400 block">我的角色</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-extrabold text-slate-800 mt-0.5">
                {isCaptain
                  ? '队长（发起人）'
                  : myMembership?.role === 'advisor'
                  ? '指导教师'
                  : '参赛队员'}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-7">
            {/* 一、赛事与队伍基本信息 */}
            <section className="space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                <Award className="w-4 h-4 text-[#0284C7]" />
                <span>一、赛事与队伍基本信息</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs">
                <div>
                  <span className="text-slate-400 block mb-1">赛事名称</span>
                  <span className="font-bold text-slate-900">{team.competitionTitle}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">队伍名称</span>
                  <span className="font-bold text-slate-900">{team.teamName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">所属院校</span>
                  <span className="font-bold text-[#0369A1]">{team.university}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">发起队长</span>
                  <span className="font-bold text-slate-800">{team.captainName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">队长联系电话</span>
                  <span className="font-mono-num font-semibold text-slate-700">
                    {maskPhone(team.captainPhone)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">队长联系邮箱</span>
                  <span className="font-mono-num font-semibold text-slate-700">
                    {maskEmail(team.captainEmail)}
                  </span>
                </div>
                <div className="sm:col-span-2 lg:col-span-3 pt-1 border-t border-slate-200/70">
                  <span className="text-slate-400 block mb-1">队伍简介</span>
                  <span className="text-slate-700 leading-relaxed">
                    {team.teamIntro || '暂未填写队伍简介'}
                  </span>
                </div>
              </div>
            </section>

            {/* 二、团队成员名单与证书打印顺位 */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0284C7]" />
                  <span>
                    二、团队成员名单与证书打印顺位（含队长共 {1 + team.members.length} 人）
                  </span>
                </h4>
                <span className="text-xs text-slate-500">{computeConfirmProgress(team)}</span>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/90 flex items-start gap-2 text-xs text-amber-900">
                <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>证书打印顺位说明：</strong>
                  队长固定排在第 1 顺位，其余参赛队员按第 2~{1 + studentMembers.length}{' '}
                  顺位依次排列；指导教师单独展示，不参与参赛队员顺位排序。
                </span>
              </div>

              {/* 1. 参赛队员（含队长固定首位） */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-700">
                  1. 参赛队员（含队长共 {1 + studentMembers.length} 人）
                </div>

                {/* 队长卡片 */}
                <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/90 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col items-center gap-1 shrink-0 mt-0.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#0284C7] text-white text-[11px] font-mono-num font-bold">
                          第 1 顺位
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-100 text-[#0369A1] text-[10px] font-bold">
                          队长
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
                          <span>{team.captainName}</span>
                          <span className="px-2 py-0.5 rounded bg-[#0284C7]/10 text-[#0369A1] text-[11px] font-bold">
                            固定首位
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs font-semibold text-[#0369A1]">
                            {team.university}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 font-mono-num">
                          手机：{maskPhone(team.captainPhone)} | 邮箱：{maskEmail(team.captainEmail)}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 shrink-0">
                      已确认（发起人）
                    </span>
                  </div>
                  <div className="pt-2 border-t border-sky-200/70 text-xs text-slate-700 flex items-start gap-1.5">
                    <span className="text-slate-500 font-bold shrink-0">分工说明：</span>
                    <span>{team.captainDivisionDesc || '暂未填写'}</span>
                  </div>
                </div>

                {/* 队员卡片 */}
                {studentMembers.map((m, idx) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex flex-col items-center gap-1 shrink-0 mt-0.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[11px] font-mono-num font-bold">
                            第 {idx + 2} 顺位
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                            队员
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
                            <span>{m.name}</span>
                            <span className="text-xs text-slate-400">·</span>
                            <span className="text-xs font-semibold text-slate-700">
                              {m.university}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 font-mono-num">
                            手机：{maskPhone(m.phone)} | 邮箱：{maskEmail(m.email)}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          m.confirmStatus === 'accepted'
                            ? 'text-emerald-700'
                            : m.confirmStatus === 'declined'
                            ? 'text-red-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {m.confirmStatus === 'accepted'
                          ? '已同意'
                          : m.confirmStatus === 'declined'
                          ? `已拒绝${m.declineReason ? `（${m.declineReason}）` : ''}`
                          : team.status === 'draft'
                          ? '拟邀请（待发通知）'
                          : '待确认'}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200/80 text-xs text-slate-700 flex items-start gap-1.5">
                      <span className="text-slate-500 font-bold shrink-0">分工说明：</span>
                      <span>{m.divisionDesc || '暂未填写'}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* 2. 指导教师（不参与顺位排序） */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">
                  2. 指导教师（共 {advisorMembers.length} 人，不参与参赛队员顺位排序）
                </div>
                {advisorMembers.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-400 text-center">
                    当前队伍暂未添加指导教师
                  </div>
                ) : (
                  <div className="space-y-2">
                    {advisorMembers.map((adv) => (
                      <div
                        key={adv.id}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="px-2 py-0.5 rounded bg-sky-100 text-[#0369A1] text-xs font-bold shrink-0">
                            指导教师
                          </span>
                          <div>
                            <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                              <span>{adv.name}</span>
                              <span className="text-xs text-slate-400">·</span>
                              <span className="text-xs font-semibold text-slate-700">
                                {adv.university}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 font-mono-num mt-0.5">
                              手机：{maskPhone(adv.phone)} | 邮箱：{maskEmail(adv.email)}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            adv.confirmStatus === 'accepted'
                              ? 'text-emerald-700'
                              : adv.confirmStatus === 'declined'
                              ? 'text-red-600'
                              : 'text-amber-600'
                          }`}
                        >
                          {adv.confirmStatus === 'accepted'
                            ? '已同意'
                            : adv.confirmStatus === 'declined'
                            ? `已拒绝${adv.declineReason ? `（${adv.declineReason}）` : ''}`
                            : team.status === 'draft'
                            ? '拟邀请（待发通知）'
                            : '待确认'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 三、赛道选择与作品核心信息 */}
            <section className="space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0284C7]" />
                <span>三、赛道选择与作品核心信息</span>
              </h4>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#0284C7] font-bold mb-0.5">作品名称</div>
                    <div className="text-sm sm:text-base font-extrabold text-slate-900">
                      {team.workTitle || '暂未填写作品名称'}
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-xs font-bold text-[#0369A1] shrink-0">
                    {formatWorksTrackLabel(team)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500">作品简介</div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                      {team.workSummary || '暂未填写作品简介'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500">核心创新点</div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                      {team.workInnovation || '暂未填写创新点'}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 四、作品文件与历史版本区 */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <FileArchive className="w-4 h-4 text-[#0284C7]" />
                  <span>四、作品文件与历史版本区</span>
                </h4>
                <span className="text-xs text-slate-500">
                  当前版本：
                  <strong className="font-mono-num text-[#0284C7]">
                    {latestVersion || '草稿未发版'}
                  </strong>
                </span>
              </div>

              {/* 4个附件槽位 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {WORKS_ATTACHMENT_SLOTS_META.map((slotMeta) => {
                  const slotFiles = team.attachments.filter((a) => a.slot === slotMeta.slot);
                  const SlotIcon =
                    slotMeta.slot === 'techDoc'
                      ? FileText
                      : slotMeta.slot === 'demoVideo'
                      ? Video
                      : slotMeta.slot === 'codePackage'
                      ? FileArchive
                      : Paperclip;
                  return (
                    <div
                      key={slotMeta.slot}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span className="flex items-center gap-1.5">
                          <SlotIcon className="w-3.5 h-3.5 text-[#0284C7]" />
                          <span>{slotMeta.label}</span>
                        </span>
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {slotFiles.length} 个文件
                        </span>
                      </div>
                      {slotFiles.length === 0 ? (
                        <div className="text-[11px] text-slate-400 py-2">暂未上传该类附件</div>
                      ) : (
                        <div className="space-y-1.5">
                          {slotFiles.map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs"
                            >
                              <span
                                className="truncate font-semibold text-slate-800"
                                title={f.name}
                              >
                                {f.name}
                              </span>
                              <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                                {f.sizeLabel}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 决赛补充材料区 */}
              {(auditStages.canSupplementFinal ||
                (team.finalSupplementAttachments?.length || 0) > 0) && (
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        决赛补充材料（原有初赛作品文件已锁定不可更改，仅支持补充修改决赛扩展材料）
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-num text-emerald-700 font-bold">
                      {team.finalSupplementAttachments?.length || 0} 份
                    </span>
                  </div>
                  {!team.finalSupplementAttachments ||
                  team.finalSupplementAttachments.length === 0 ? (
                    <div className="text-xs text-emerald-700/80">
                      暂无决赛补充材料，您可点击【补充修改】按钮上传现场答辩 PPT、演示补丁或佐证材料。
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {team.finalSupplementAttachments.map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-emerald-200/80 text-xs"
                        >
                          <span className="font-bold text-slate-800 truncate">{f.name}</span>
                          <span className="text-[11px] font-mono-num text-slate-500 shrink-0">
                            {f.sizeLabel} · {f.uploadedAt}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 历史版本记录 */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>历史提交版本记录（{team.versions.length}）</span>
                </div>
                {team.versions.length === 0 ? (
                  <div className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3 border border-slate-200/80">
                    尚未正式提交审核，首次提交后将自动生成 V1.0 锁定版本。
                  </div>
                ) : (
                  <div className="space-y-2">
                    {team.versions.map((v) => (
                      <div
                        key={v.version}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="px-2 py-0.5 rounded bg-[#0284C7] text-white font-mono-num font-bold text-[11px]">
                            {v.version}
                          </span>
                          <span className="font-semibold text-slate-800">{v.summary}</span>
                        </div>
                        <div className="text-[11px] font-mono-num text-slate-500">
                          含 {v.fileCount} 份附件 · {v.submittedAt}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 五、审核流转与双列状态记录（与防护赛“三段式审核”对齐） */}
            <section className="space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0284C7]" />
                <span>五、审核流转与阶段状态记录</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="text-[11px] text-slate-400 font-semibold">1. 报名提交</div>
                  <div className="font-bold text-slate-800">{auditStages.regStatusLabel}</div>
                  <div className="text-[11px] font-mono-num text-slate-500">
                    {team.submittedAt ? `提交于 ${team.submittedAt}` : `更新于 ${team.updatedAt}`}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="text-[11px] text-slate-400 font-semibold">2. 高校审核</div>
                  <div>
                    <AuditStageBadgeWithTooltip
                      status={auditStages.schoolStatus}
                      customLabel={auditStages.schoolBadgeLabel}
                      rejectReason={auditStages.schoolRejectReason}
                      stageLabel="高校审核"
                    />
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500">
                    {team.schoolAuditedAt
                      ? `审核时间：${team.schoolAuditedAt}`
                      : auditStages.schoolStatus === 'pending'
                      ? '等待高校管理员审核'
                      : '尚未进入高校审核'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="text-[11px] text-slate-400 font-semibold">3. 秘书处审核</div>
                  <div>
                    <AuditStageBadgeWithTooltip
                      status={auditStages.secretariatStatus}
                      customLabel={auditStages.secretariatBadgeLabel}
                      stageLabel="秘书处审核"
                      hideRejectReason
                    />
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500">
                    {team.secretariatAuditedAt
                      ? `审核时间：${team.secretariatAuditedAt}`
                      : auditStages.secretariatStatus === 'pending'
                      ? '高校已报送，待秘书处初审'
                      : auditStages.stageNumber === 7
                      ? '未进高校名单，流程已终止'
                      : '尚未进入秘书处审核'}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* 底部动态操作区（严格对齐 11 阶段按钮策略与防护赛布局） */}
        {isCaptain && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            {auditStages.stageNumber === 1 && (
              <>
                <span className="text-xs text-slate-500">
                  当前队伍处于「组建中（草稿）」状态，可解散队伍或继续编辑后发出邀请。
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDisbandConfirmTeam(team)}
                    className="px-4 py-2 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>解散队伍</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditWorksTeam(team)}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>继续编辑</span>
                  </button>
                </div>
              </>
            )}

            {auditStages.stageNumber === 2 && (
              <>
                <span className="text-xs text-slate-500">
                  当前队伍处于「邀请中」状态，可解散队伍或前往编辑页面调整成员/作品后正式提交高校审核。
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDisbandConfirmTeam(team)}
                    className="px-4 py-2 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>解散队伍</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditWorksTeam(team)}
                    className="px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>编辑</span>
                  </button>
                </div>
              </>
            )}

            {auditStages.stageNumber === 5 && (
              <>
                <span className="text-xs text-red-600 font-semibold">
                  当前队伍已被高校审核驳回，可解散队伍或点击【修改并重新提交】完善材料后再次提交审核。
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDisbandConfirmTeam(team)}
                    className="px-4 py-2 rounded-lg bg-white hover:bg-red-50 border border-red-200 text-red-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>解散队伍</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditWorksTeam(team)}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>修改并重新提交</span>
                  </button>
                </div>
              </>
            )}

            {auditStages.stageNumber === 10 && (
              <>
                <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>恭喜晋级全国总决赛！原初赛作品已锁定，支持点击【补充修改】调整决赛补充材料。</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFinalSupplementModalTeam(team)}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>补充修改</span>
                </button>
              </>
            )}

            {(auditStages.stageNumber === 3 ||
              auditStages.stageNumber === 4 ||
              auditStages.stageNumber === 6 ||
              auditStages.stageNumber === 8 ||
              auditStages.stageNumber === 9) && (
              <span className="text-xs font-bold text-amber-700 inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-amber-600" />
                <span>
                  {auditStages.stageNumber === 9
                    ? '当前批次正等待所属高校重新申报晋级名单，队伍与作品信息处于锁定状态（不可修改）。'
                    : '作品当前处于审核/评审流转中，页面仅提供查看，不可修改或解散队伍。'}
                </span>
              </span>
            )}

            {(auditStages.stageNumber === 7 || auditStages.stageNumber === 11) && (
              <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-slate-400" />
                <span>
                  当前队伍处于「{auditStages.regStatusLabel}」状态，参赛流程已终止，记录已归档为只读模式。
                </span>
              </span>
            )}
          </div>
        )}

        {renderSharedModals()}
      </div>
    );
  }

  // ============================================================================
  // 列表视图（二级 Tab：我发起的 | 我参与的 —— 与防护赛报名列表完全一致的 8 列表格排版）
  // ============================================================================
  const pendingParticipatedWorksCount = myParticipatedTeams.filter(
    (t) =>
      findMyMembership(t)?.confirmStatus === 'pending' &&
      (t.status === 'inviting' || t.status === 'draft')
  ).length;

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-emerald-600 hover:text-emerald-900 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 二级 Tab：我发起的 | 我参与的（与防护赛报名保持完全一致的交互与样式） */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('created')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'created'
                ? 'bg-[#0284C7] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            我发起的（{myCreatedTeams.length}）
          </button>
          <button
            type="button"
            onClick={() => setSubTab('participated')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
              subTab === 'participated'
                ? 'bg-[#0284C7] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>我参与的（{myParticipatedTeams.length}）</span>
            {pendingParticipatedWorksCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-num ${
                  subTab === 'participated'
                    ? 'bg-white text-[#0284C7]'
                    : 'bg-red-500 text-white'
                }`}
              >
                {pendingParticipatedWorksCount}待处理
              </span>
            )}
          </button>
        </div>

        <span className="text-xs text-slate-400">当前展示：作品赛报名记录</span>
      </div>

      {subTab === 'created' ? (
        /* ------------------------------------------------------------------
           我发起的（队长视角 —— 已删除“赛道及作品”列，报名状态后新增“高校审核”与“秘书处审核”两列，8列与防护赛完全对齐）
           ------------------------------------------------------------------ */
        myCreatedTeams.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            您尚未作为队长发起任何作品赛报名，请前往「赛事目录 → 赛事详情页」点击【立即报名】创建队伍。
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3.5 px-4">赛事名称</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">报名截止时间</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">成员确认进度</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">报名状态</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">高校审核</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">秘书处审核</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm bg-white">
                {myCreatedTeams.map((team) => {
                  const auditStages = resolveWorksAuditStages(team);

                  return (
                    <tr key={team.id} className="hover:bg-sky-50/40 transition-colors">
                      {/* 1. 赛事名称 */}
                      <td className="py-3.5 px-4 align-middle max-w-xs xl:max-w-md 2xl:max-w-lg">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {team.competitionTitle}
                        </div>
                        <div className="mt-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border bg-indigo-50 text-indigo-700 border-indigo-200">
                            作品赛
                          </span>
                        </div>
                      </td>

                      {/* 2. 队伍名称 + LOGO + 简介 */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="flex items-center gap-2.5">
                          <TeamLogoAvatar
                            logo={team.teamLogo}
                            teamName={team.teamName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-extrabold text-slate-900 whitespace-nowrap">
                              {team.teamName}
                            </div>
                            {team.teamIntro ? (
                              <div
                                className="text-[11px] text-slate-500 max-w-[180px] xl:max-w-[260px] truncate mt-0.5"
                                title={team.teamIntro}
                              >
                                {team.teamIntro}
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                                更新于 {team.updatedAt}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 3. 报名截止时间 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap font-mono-num text-xs text-slate-600">
                        {resolveRegEndTime(team.competitionId)}
                      </td>

                      {/* 4. 成员确认进度 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <span className="font-mono-num text-xs font-bold text-slate-800">
                          {computeConfirmProgress(team)}
                        </span>
                      </td>

                      {/* 5. 报名状态 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 text-xs">
                          <span className={`w-2 h-2 rounded-full ${auditStages.regDotClass}`} />
                          <span className={auditStages.regColorClass}>
                            {auditStages.regStatusLabel}
                          </span>
                        </div>
                      </td>

                      {/* 6. 高校审核 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <AuditStageBadgeWithTooltip
                          status={auditStages.schoolStatus}
                          customLabel={auditStages.schoolBadgeLabel}
                          rejectReason={auditStages.schoolRejectReason}
                          stageLabel="高校审核"
                        />
                      </td>

                      {/* 7. 秘书处审核（前台列表不展示驳回说明小图标） */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <AuditStageBadgeWithTooltip
                          status={auditStages.secretariatStatus}
                          customLabel={auditStages.secretariatBadgeLabel}
                          stageLabel="秘书处审核"
                          hideRejectReason
                        />
                      </td>

                      {/* 8. 操作（严格对应 11 阶段按钮规范） */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        {team.status === 'draft' && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditWorksTeam(team)}
                              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                            >
                              继续编辑
                            </button>
                          </div>
                        )}

                        {team.status === 'inviting' && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditWorksTeam(team)}
                              className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer"
                            >
                              编辑
                            </button>
                          </div>
                        )}

                        {team.status === 'rejected' && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditWorksTeam(team)}
                              className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                            >
                              修改并重新提交
                            </button>
                          </div>
                        )}

                        {team.status === 'finalist' && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                            <button
                              type="button"
                              onClick={() => setFinalSupplementModalTeam(team)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              补充修改
                            </button>
                          </div>
                        )}

                        {team.status !== 'draft' &&
                          team.status !== 'inviting' &&
                          team.status !== 'rejected' &&
                          team.status !== 'finalist' && (
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                              查看详情
                            </button>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* ------------------------------------------------------------------
           我参与的（队员/指导教师视角 —— 与防护赛“我参与的”表格列完全一致）
           ------------------------------------------------------------------ */
        myParticipatedTeams.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            暂无作为队员或指导教师受邀参与的作品赛队伍记录。
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3.5 px-4">赛事名称</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">队伍名称</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">报名截止时间</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">发起队长 / 所属院校</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">受邀角色</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">当前状态</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm bg-white">
                {myParticipatedTeams.map((team) => {
                  const auditStages = resolveWorksAuditStages(team);
                  const myMem = findMyMembership(team);
                  const isPendingInvite =
                    myMem?.confirmStatus === 'pending' &&
                    (team.status === 'inviting' || team.status === 'draft');

                  return (
                    <tr
                      key={team.id}
                      onClick={() => setSelectedTeamId(team.id)}
                      className={`transition-colors cursor-pointer ${
                        isPendingInvite
                          ? 'bg-amber-50/40 hover:bg-amber-50/80'
                          : 'hover:bg-sky-50/40'
                      }`}
                    >
                      {/* 1. 赛事名称 */}
                      <td className="py-3.5 px-4 align-middle max-w-xs xl:max-w-sm">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {team.competitionTitle}
                        </div>
                        <div className="mt-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border bg-indigo-50 text-indigo-700 border-indigo-200">
                            作品赛
                          </span>
                        </div>
                      </td>

                      {/* 2. 队伍名称 */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="flex items-center gap-2.5">
                          <TeamLogoAvatar
                            logo={team.teamLogo}
                            teamName={team.teamName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-extrabold text-slate-900 whitespace-nowrap">
                              {team.teamName}
                            </div>
                            <div
                              className="text-[11px] text-slate-500 max-w-[200px] xl:max-w-[260px] truncate mt-0.5"
                              title={team.workTitle || team.teamIntro}
                            >
                              {team.workTitle || team.teamIntro || `更新于 ${team.updatedAt}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 3. 报名截止时间 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap font-mono-num text-xs text-slate-600">
                        {resolveRegEndTime(team.competitionId)}
                      </td>

                      {/* 4. 发起队长 / 所属院校 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <div className="text-xs font-bold text-slate-800">
                          {team.captainName}（{maskPhone(team.captainPhone)}）
                        </div>
                        <div className="text-xs text-[#0369A1] font-semibold mt-0.5">
                          {team.university}
                        </div>
                      </td>

                      {/* 5. 受邀角色 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap text-xs font-semibold text-slate-700">
                        {myMem?.role === 'advisor' ? '指导教师' : '参赛队员'}
                      </td>

                      {/* 6. 当前状态 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap text-xs">
                        {isPendingInvite ? (
                          <span className="font-extrabold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded">
                            ● 待处理邀请
                          </span>
                        ) : myMem?.confirmStatus === 'declined' ? (
                          <span className="font-bold text-red-600">● 已拒绝邀请</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${auditStages.regDotClass}`} />
                            <span className={auditStages.regColorClass}>
                              {auditStages.regStatusLabel}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* 7. 操作 */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTeamId(team.id);
                          }}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            isPendingInvite
                              ? 'bg-amber-500 hover:bg-amber-600 text-white'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {isPendingInvite ? '处理邀请' : '查看详情'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {renderSharedModals()}
    </div>
  );
};
