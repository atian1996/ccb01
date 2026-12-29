import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import type {
  CaptainTeamRecord,
  CtfRoleType,
} from './TeamRegistrationSystem';
import type {
  WorksMemberItem,
  WorksTeamRecord,
  WorksTrackType,
} from '../data/worksCompetitionData';
import { getWorksCurrentDateTimeString } from '../data/worksCompetitionData';

export type FinalRosterImportMode = 'defense' | 'works';

interface DownloadTemplateOptions {
  mode: FinalRosterImportMode;
  competitionTitle: string;
  defaultUniversity?: string;
}

const DEFENSE_SHEET1_HEADERS = [
  '校内排名',
  '队伍名称*',
  '队伍简介',
  '所属高校*',
  '院校所在地',
  '所属赛区',
  '队长姓名*',
  '队长学号',
  '队长手机号*',
  '队长邮箱',
  '队长身份证号',
  '队长学历',
  '队长队内角色',
  '队长院校',
  '队长专业',
  '参赛人数',
  '指导教师汇总',
  '队员汇总',
  '高校审核人',
  '高校审核时间',
  '秘书处审核人',
  '终审通过时间',
  '报名创建时间',
];

const DEFENSE_SHEET2_HEADERS = [
  '所属队伍*',
  '成员姓名*',
  '队内身份*',
  '所在院校*',
  '院系/专业',
  '学号/工号',
  '学历',
  '队内角色',
  '手机号*',
  '邮箱',
  '身份证号',
  '确认状态',
];

const WORKS_SHEET1_HEADERS = [
  '队伍名称*',
  '队伍简介',
  '所属高校*',
  '院校所在地',
  '所属赛区',
  '赛道类型*',
  '命题方向/关键词',
  '作品名称*',
  '作品简介',
  '核心创新点',
  '校赛得分',
  '校内排名',
  '初赛得分',
  '初赛排名',
  '队长姓名*',
  '队长学号',
  '队长手机号*',
  '队长邮箱',
  '队长分工说明',
  '指导教师汇总',
  '队员汇总',
  '作品提交编号',
  '电子回执编号',
  '高校审核时间',
  '晋级决赛时间',
  '报名创建时间',
];

const WORKS_SHEET2_HEADERS = [
  '所属队伍*',
  '成员姓名*',
  '队内身份*',
  '所在院校*',
  '学号/工号',
  '手机号*',
  '邮箱',
  '成员分工说明',
  '确认状态',
];

export function downloadFinalRosterTemplate({
  mode,
  competitionTitle,
  defaultUniversity = '北京航空航天大学',
}: DownloadTemplateOptions) {
  const wb = XLSX.utils.book_new();
  const safeTitle = competitionTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 40);

  if (mode === 'defense') {
    const sample1 = [
      {
        校内排名: 1,
        '队伍名称*': '历史导入示例-天穹护航队',
        队伍简介: '聚焦红蓝对抗、应急响应与云原生靶场防御的历史获奖战队。',
        '所属高校*': defaultUniversity,
        院校所在地: '北京市',
        所属赛区: '华北赛区',
        '队长姓名*': '张明远',
        队长学号: '2022101001',
        '队长手机号*': '13800138001',
        队长邮箱: 'zhangmy@buaa.edu.cn',
        队长身份证号: '110108200305121234',
        队长学历: '硕士',
        队长队内角色: 'Web手/Pwn手',
        队长院校: defaultUniversity,
        队长专业: '网络空间安全',
        参赛人数: 3,
        指导教师汇总: '李教授(13900139001)',
        队员汇总: '王小航(13800138002)；赵思远(13800138003)',
        高校审核人: '高校管理员',
        高校审核时间: '2025-11-10 14:20:00',
        秘书处审核人: '秘书处管理员',
        终审通过时间: '2025-11-15 16:30:00',
        报名创建时间: '2025-10-20 09:00:00',
      },
    ];
    const sample2 = [
      {
        '所属队伍*': '历史导入示例-天穹护航队',
        '成员姓名*': '张明远',
        '队内身份*': '队长',
        '所在院校*': defaultUniversity,
        '院系/专业': '网络空间安全',
        '学号/工号': '2022101001',
        学历: '硕士',
        队内角色: 'Web手/Pwn手',
        '手机号*': '13800138001',
        邮箱: 'zhangmy@buaa.edu.cn',
        身份证号: '110108200305121234',
        确认状态: '已确认',
      },
      {
        '所属队伍*': '历史导入示例-天穹护航队',
        '成员姓名*': '王小航',
        '队内身份*': '队员',
        '所在院校*': defaultUniversity,
        '院系/专业': '计算机科学与技术',
        '学号/工号': '2022101002',
        学历: '本科',
        队内角色: '逆向手/杂项手',
        '手机号*': '13800138002',
        邮箱: 'wangxh@buaa.edu.cn',
        身份证号: '110108200406181235',
        确认状态: '已确认',
      },
      {
        '所属队伍*': '历史导入示例-天穹护航队',
        '成员姓名*': '赵思远',
        '队内身份*': '队员',
        '所在院校*': defaultUniversity,
        '院系/专业': '信息安全',
        '学号/工号': '2022101003',
        学历: '本科',
        队内角色: '密码学手',
        '手机号*': '13800138003',
        邮箱: 'zhaosy@buaa.edu.cn',
        身份证号: '110108200407221236',
        确认状态: '已确认',
      },
      {
        '所属队伍*': '历史导入示例-天穹护航队',
        '成员姓名*': '李教授',
        '队内身份*': '指导教师',
        '所在院校*': defaultUniversity,
        '院系/专业': '网络空间安全学院',
        '学号/工号': 'T2015008',
        学历: '博士及以上',
        队内角色: '指导教师',
        '手机号*': '13900139001',
        邮箱: 'liprof@buaa.edu.cn',
        身份证号: '110108198001011237',
        确认状态: '已确认',
      },
    ];
    const guides = [
      { 字段分组: '说明', 填写要求: '带 * 号的列为必填项；导入时可保留或删除第 2 行示例数据。' },
      { 字段分组: 'Sheet1-队伍汇总', 填写要求: '每行代表一支已通过终审的历史参赛队伍，覆盖列表与详情全部字段。' },
      { 字段分组: 'Sheet2-成员明细', 填写要求: '通过“所属队伍*”与 Sheet1 关联；“队内身份*”填：队长 / 队员 / 指导教师。' },
      { 字段分组: '队内角色枚举', 填写要求: '支持 Web手、逆向手、Pwn手、密码学手、杂项手、取证手（亦兼容 Web/Pwn/Reverse/Crypto/Misc），多角色用“/”分隔。' },
      { 字段分组: '时间格式', 填写要求: '推荐 YYYY-MM-DD HH:mm:ss，如 2025-11-15 16:30:00。' },
    ];

    const ws1 = XLSX.utils.json_to_sheet(sample1, { header: DEFENSE_SHEET1_HEADERS });
    ws1['!cols'] = DEFENSE_SHEET1_HEADERS.map((h) => ({ wch: Math.max(14, h.length * 2 + 4) }));
    const ws2 = XLSX.utils.json_to_sheet(sample2, { header: DEFENSE_SHEET2_HEADERS });
    ws2['!cols'] = DEFENSE_SHEET2_HEADERS.map((h) => ({ wch: Math.max(14, h.length * 2 + 4) }));
    const ws3 = XLSX.utils.json_to_sheet(guides);
    ws3['!cols'] = [{ wch: 22 }, { wch: 76 }];

    XLSX.utils.book_append_sheet(wb, ws1, 'Sheet1-最终参赛队伍汇总');
    XLSX.utils.book_append_sheet(wb, ws2, 'Sheet2-成员与指导教师明细');
    XLSX.utils.book_append_sheet(wb, ws3, '填写说明');
    XLSX.writeFile(wb, `${safeTitle}_防护赛最终参赛队伍导入模板.xlsx`);
    return;
  }

  const sample1 = [
    {
      '队伍名称*': '历史导入示例-星火大模型队',
      队伍简介: '专注大模型对抗安全评测与隐私防护的高校联合研发团队。',
      '所属高校*': defaultUniversity,
      院校所在地: '北京市',
      所属赛区: '华北赛区',
      '赛道类型*': '命题挑战赛',
      '命题方向/关键词': '大模型红蓝对抗与内容安全',
      '作品名称*': '面向多智能体的自适应提示注入免疫网关',
      作品简介: '构建轻量化多智能体语义检测与运行时策略阻断框架，实现越狱攻击实时拦截。',
      核心创新点: '1. 双层语义意图校验；2. 零侵入 MCP 协议网关；3. 在线对抗样本自蒸馏。',
      校赛得分: 91.5,
      校内排名: 1,
      初赛得分: 93.8,
      初赛排名: 2,
      '队长姓名*': '陈子轩',
      队长学号: '2022202001',
      '队长手机号*': '13800138111',
      队长邮箱: 'chenzx@buaa.edu.cn',
      队长分工说明: '整体架构设计与网关核心实现',
      指导教师汇总: '周教授(13900139111)',
      队员汇总: '林若曦(13800138112)；黄宇航(13800138113)',
      作品提交编号: 'WK2025-1008-001',
      电子回执编号: 'RC2025-1008-001',
      高校审核时间: '2025-11-12 10:15:00',
      晋级决赛时间: '2025-11-28 18:00:00',
      报名创建时间: '2025-10-18 09:30:00',
    },
  ];
  const sample2 = [
    {
      '所属队伍*': '历史导入示例-星火大模型队',
      '成员姓名*': '陈子轩',
      '队内身份*': '队长',
      '所在院校*': defaultUniversity,
      '学号/工号': '2022202001',
      '手机号*': '13800138111',
      邮箱: 'chenzx@buaa.edu.cn',
      成员分工说明: '整体架构设计与网关核心实现',
      确认状态: '已确认',
    },
    {
      '所属队伍*': '历史导入示例-星火大模型队',
      '成员姓名*': '林若曦',
      '队内身份*': '队员',
      '所在院校*': defaultUniversity,
      '学号/工号': '2022202002',
      '手机号*': '13800138112',
      邮箱: 'linrx@buaa.edu.cn',
      成员分工说明: '对抗数据集构建与评测实验',
      确认状态: '已确认',
    },
    {
      '所属队伍*': '历史导入示例-星火大模型队',
      '成员姓名*': '黄宇航',
      '队内身份*': '队员',
      '所在院校*': defaultUniversity,
      '学号/工号': '2022202003',
      '手机号*': '13800138113',
      邮箱: 'huangyh@buaa.edu.cn',
      成员分工说明: '前端可视化控制台与演示录像',
      确认状态: '已确认',
    },
    {
      '所属队伍*': '历史导入示例-星火大模型队',
      '成员姓名*': '周教授',
      '队内身份*': '指导教师',
      '所在院校*': defaultUniversity,
      '学号/工号': 'T2013019',
      '手机号*': '13900139111',
      邮箱: 'zhouprof@buaa.edu.cn',
      成员分工说明: '',
      确认状态: '已确认',
    },
  ];
  const guides = [
    { 字段分组: '说明', 填写要求: '带 * 号的列为必填项；导入时支持 .xlsx / .xls 文件。' },
    { 字段分组: 'Sheet1-最终决赛名单', 填写要求: '每行代表一支已晋级决赛的历史作品赛队伍，覆盖列表与详情全部字段。' },
    { 字段分组: 'Sheet2-成员与指导教师明细', 填写要求: '通过“所属队伍*”与 Sheet1 关联；“队内身份*”填：队长 / 队员 / 指导教师。' },
    { 字段分组: '赛道类型枚举', 填写要求: '仅支持：命题挑战赛 / 自由作品赛。' },
    { 字段分组: '得分与排名', 填写要求: '校赛得分、初赛得分填 0~100 数值，排名填正整数。' },
  ];

  const ws1 = XLSX.utils.json_to_sheet(sample1, { header: WORKS_SHEET1_HEADERS });
  ws1['!cols'] = WORKS_SHEET1_HEADERS.map((h) => ({ wch: Math.max(14, h.length * 2 + 4) }));
  const ws2 = XLSX.utils.json_to_sheet(sample2, { header: WORKS_SHEET2_HEADERS });
  ws2['!cols'] = WORKS_SHEET2_HEADERS.map((h) => ({ wch: Math.max(14, h.length * 2 + 4) }));
  const ws3 = XLSX.utils.json_to_sheet(guides);
  ws3['!cols'] = [{ wch: 24 }, { wch: 76 }];

  XLSX.utils.book_append_sheet(wb, ws1, 'Sheet1-最终决赛名单汇总');
  XLSX.utils.book_append_sheet(wb, ws2, 'Sheet2-成员与指导教师明细');
  XLSX.utils.book_append_sheet(wb, ws3, '填写说明');
  XLSX.writeFile(wb, `${safeTitle}_作品赛最终决赛名单导入模板.xlsx`);
}

function getCellText(row: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const val = row[k];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
    const clean = k.replace('*', '');
    const valClean = row[clean];
    if (valClean !== undefined && valClean !== null && String(valClean).trim() !== '') {
      return String(valClean).trim();
    }
  }
  return '';
}

function parseCtfRoles(raw: string): CtfRoleType[] {
  const valid: CtfRoleType[] = ['Web手', '逆向手', 'Pwn手', '密码学手', '杂项手', '取证手'];
  if (!raw) return ['Web手'];
  const tokens = raw
    .split(/[/、,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const aliasMap: Record<string, CtfRoleType> = {
    web: 'Web手',
    'web手': 'Web手',
    reverse: '逆向手',
    rev: '逆向手',
    '逆向': '逆向手',
    '逆向手': '逆向手',
    pwn: 'Pwn手',
    'pwn手': 'Pwn手',
    crypto: '密码学手',
    '密码学': '密码学手',
    '密码学手': '密码学手',
    misc: '杂项手',
    '杂项': '杂项手',
    '杂项手': '杂项手',
    forensics: '取证手',
    ics: '取证手',
    '取证': '取证手',
    '取证手': '取证手',
  };
  const matched = tokens
    .map((tok) => aliasMap[tok.toLowerCase()] || valid.find((v) => v === tok))
    .filter((v): v is CtfRoleType => Boolean(v));
  return matched.length > 0 ? Array.from(new Set(matched)) : ['Web手'];
}

function parseSummaryPeople(
  raw: string
): { name: string; phone: string; email?: string }[] {
  if (!raw) return [];
  return raw
    .split(/[；;、\n]+/)
    .map((seg) => seg.trim())
    .filter(Boolean)
    .map((seg) => {
      const m = seg.match(/^([^(（]+)(?:[(（]([^)）]+)[)）])?/);
      const name = (m?.[1] || seg).trim();
      const extra = (m?.[2] || '').trim();
      const phoneMatch = extra.match(/1\d{10}/);
      return {
        name,
        phone: phoneMatch ? phoneMatch[0] : '',
      };
    })
    .filter((p) => p.name.length > 0);
}

interface ParsedRowError {
  rowIndex: number;
  teamName: string;
  reason: string;
}

interface FinalRosterImportModalProps {
  open: boolean;
  mode: FinalRosterImportMode;
  competitionId: string;
  competitionTitle: string;
  existingTeamNames: string[];
  adminName: string;
  defaultUniversity?: string;
  onClose: () => void;
  onConfirmImportDefense?: (teams: CaptainTeamRecord[], fileName: string) => void;
  onConfirmImportWorks?: (teams: WorksTeamRecord[], fileName: string) => void;
}

export const FinalRosterImportModal: React.FC<FinalRosterImportModalProps> = ({
  open,
  mode,
  competitionId,
  competitionTitle,
  existingTeamNames,
  adminName,
  defaultUniversity = '北京航空航天大学',
  onClose,
  onConfirmImportDefense,
  onConfirmImportWorks,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<ParsedRowError[]>([]);
  const [totalParsedRows, setTotalParsedRows] = useState(0);
  const [defensePreviewTeams, setDefensePreviewTeams] = useState<CaptainTeamRecord[]>([]);
  const [worksPreviewTeams, setWorksPreviewTeams] = useState<WorksTeamRecord[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  if (!open) return null;

  const isDefense = mode === 'defense';
  const validCount = isDefense ? defensePreviewTeams.length : worksPreviewTeams.length;

  const resetState = () => {
    setUploadedFileName('');
    setParseError(null);
    setRowErrors([]);
    setTotalParsedRows(0);
    setDefensePreviewTeams([]);
    setWorksPreviewTeams([]);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const parseExcelFile = async (file: File) => {
    resetState();
    setUploadedFileName(file.name);
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setParseError('仅支持上传 .xlsx、.xls 或 .csv 格式的 Excel 模板文件。');
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setParseError('Excel 文件为空，未检测到有效工作表。');
        return;
      }

      const sheet1 = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[firstSheetName],
        { defval: '' }
      );
      const sheet2Name = workbook.SheetNames[1];
      const sheet2 =
        sheet2Name && !sheet2Name.includes('说明')
          ? XLSX.utils.sheet_to_json<Record<string, unknown>>(
              workbook.Sheets[sheet2Name],
              { defval: '' }
            )
          : [];

      const nonEmptyRows = sheet1.filter((r) =>
        Object.values(r).some((v) => String(v ?? '').trim() !== '')
      );
      if (nonEmptyRows.length === 0) {
        setParseError('第一个工作表没有检测到任何队伍数据行。');
        return;
      }

      setTotalParsedRows(nonEmptyRows.length);
      const existingSet = new Set(existingTeamNames.map((n) => n.trim().toLowerCase()));
      const seenInFile = new Set<string>();
      const errors: ParsedRowError[] = [];
      const nowTs = getWorksCurrentDateTimeString();

      // Index Sheet2 rows by team name
      const membersByTeam = new Map<string, Record<string, unknown>[]>();
      sheet2.forEach((row) => {
        const tn = getCellText(row, '所属队伍*', '所属队伍');
        if (!tn) return;
        const arr = membersByTeam.get(tn) || [];
        arr.push(row);
        membersByTeam.set(tn, arr);
      });

      if (isDefense) {
        const built: CaptainTeamRecord[] = [];
        nonEmptyRows.forEach((row, idx) => {
          const excelRowNo = idx + 2;
          const teamName = getCellText(row, '队伍名称*');
          const university = getCellText(row, '所属高校*');
          const captainName = getCellText(row, '队长姓名*');
          const captainPhone = getCellText(row, '队长手机号*');

          const missing: string[] = [];
          if (!teamName) missing.push('队伍名称');
          if (!university) missing.push('所属高校');
          if (!captainName) missing.push('队长姓名');
          if (!captainPhone) missing.push('队长手机号');

          if (missing.length > 0) {
            errors.push({
              rowIndex: excelRowNo,
              teamName: teamName || '(空)',
              reason: `缺少必填字段：${missing.join('、')}`,
            });
            return;
          }

          const normName = teamName.toLowerCase();
          if (existingSet.has(normName)) {
            errors.push({
              rowIndex: excelRowNo,
              teamName,
              reason: '当前赛事中已存在同名队伍，已跳过防重',
            });
            return;
          }
          if (seenInFile.has(normName)) {
            errors.push({
              rowIndex: excelRowNo,
              teamName,
              reason: 'Excel 文件内存在重复队伍名称',
            });
            return;
          }
          seenInFile.add(normName);

          const detailRows = membersByTeam.get(teamName) || [];
          const memberItems: CaptainTeamRecord['members'] = [];
          const advisorItems: CaptainTeamRecord['advisors'] = [];

          if (detailRows.length > 0) {
            detailRows.forEach((dr, mIdx) => {
              const roleStr = getCellText(dr, '队内身份*');
              const name = getCellText(dr, '成员姓名*');
              if (!name) return;
              const isAdvisor = roleStr.includes('指导') || roleStr.includes('教师');
              const isCaptain = roleStr.includes('队长');
              if (isCaptain) return;
              const entry = {
                id: `imp-def-m-${Date.now()}-${idx}-${mIdx}`,
                name,
                university: getCellText(dr, '所在院校*') || university,
                phone: getCellText(dr, '手机号*') || '13800000000',
                email: getCellText(dr, '邮箱') || `${name}@edu.cn`,
                role: isAdvisor ? ('advisor' as const) : ('member' as const),
                ctfRoles: isAdvisor ? undefined : parseCtfRoles(getCellText(dr, '队内角色')),
                isVerified: true,
                confirmStatus: 'accepted' as const,
              };
              if (isAdvisor) {
                advisorItems.push(entry);
              } else {
                memberItems.push(entry);
              }
            });
          } else {
            parseSummaryPeople(getCellText(row, '队员汇总')).forEach((p, mIdx) => {
              memberItems.push({
                id: `imp-def-ms-${Date.now()}-${idx}-${mIdx}`,
                name: p.name,
                university,
                phone: p.phone || '13800000000',
                email: `${p.name}@edu.cn`,
                role: 'member',
                ctfRoles: ['Web手'],
                isVerified: true,
                confirmStatus: 'accepted',
              });
            });
            parseSummaryPeople(getCellText(row, '指导教师汇总')).forEach((p, aIdx) => {
              advisorItems.push({
                id: `imp-def-as-${Date.now()}-${idx}-${aIdx}`,
                name: p.name,
                university,
                phone: p.phone || '13900000000',
                email: `${p.name}@edu.cn`,
                role: 'advisor',
                isVerified: true,
                confirmStatus: 'accepted',
              });
            });
          }

          const schoolAuditAt = getCellText(row, '高校审核时间') || nowTs;
          const finalApprovedAt = getCellText(row, '终审通过时间') || nowTs;
          const createdAt = getCellText(row, '报名创建时间') || nowTs;
          const captainEmail = getCellText(row, '队长邮箱') || `${captainName}@edu.cn`;
          const captainUni = getCellText(row, '队长院校') || university;
          const schoolRankRaw = Number(getCellText(row, '校内排名'));

          built.push({
            id: `team-def-imp-${Date.now()}-${idx}`,
            competitionId,
            competitionTitle,
            subTrackName: '默认赛道',
            teamName,
            teamIntro: getCellText(row, '队伍简介') || '由历史数据批量导入的最终参赛队伍。',
            university,
            captainName,
            captainUniversity: captainUni,
            captainPhone,
            captainEmail,
            captainVerified: true,
            captainCtfRoles: parseCtfRoles(getCellText(row, '队长队内角色')),
            captainOrderIndex: 0,
            status: 'approved',
            members: memberItems,
            advisors: advisorItems,
            schoolAuditStatus: 'approved',
            schoolAuditedAt: schoolAuditAt,
            advancementStatus: 'advanced',
            schoolRank:
              Number.isFinite(schoolRankRaw) && schoolRankRaw > 0 ? schoolRankRaw : undefined,
            advancementSubmittedAt: schoolAuditAt,
            secretariatAuditStatus: 'approved',
            secretariatAuditedAt: finalApprovedAt,
            createdAt,
            updatedAt: finalApprovedAt,
          });
        });

        setDefensePreviewTeams(built);
        setRowErrors(errors);
        return;
      }

      // Works mode
      const builtWorks: WorksTeamRecord[] = [];
      nonEmptyRows.forEach((row, idx) => {
        const excelRowNo = idx + 2;
        const teamName = getCellText(row, '队伍名称*');
        const university = getCellText(row, '所属高校*');
        const workTitle = getCellText(row, '作品名称*');
        const trackRaw = getCellText(row, '赛道类型*');
        const captainName = getCellText(row, '队长姓名*');
        const captainPhone = getCellText(row, '队长手机号*');

        const missing: string[] = [];
        if (!teamName) missing.push('队伍名称');
        if (!university) missing.push('所属高校');
        if (!workTitle) missing.push('作品名称');
        if (!captainName) missing.push('队长姓名');
        if (!captainPhone) missing.push('队长手机号');

        if (missing.length > 0) {
          errors.push({
            rowIndex: excelRowNo,
            teamName: teamName || '(空)',
            reason: `缺少必填字段：${missing.join('、')}`,
          });
          return;
        }

        const normName = teamName.toLowerCase();
        if (existingSet.has(normName)) {
          errors.push({
            rowIndex: excelRowNo,
            teamName,
            reason: '当前赛事中已存在同名队伍，已跳过防重',
          });
          return;
        }
        if (seenInFile.has(normName)) {
          errors.push({
            rowIndex: excelRowNo,
            teamName,
            reason: 'Excel 文件内存在重复队伍名称',
          });
          return;
        }
        seenInFile.add(normName);

        const trackType: WorksTrackType =
          trackRaw.includes('自由') ? '自由作品赛' : '命题挑战赛';
        const directionOrKeyword = getCellText(row, '命题方向/关键词');
        const detailRows = membersByTeam.get(teamName) || [];
        const members: WorksMemberItem[] = [];

        if (detailRows.length > 0) {
          detailRows.forEach((dr, mIdx) => {
            const roleStr = getCellText(dr, '队内身份*');
            const name = getCellText(dr, '成员姓名*');
            if (!name || roleStr.includes('队长')) return;
            members.push({
              id: `imp-wk-m-${Date.now()}-${idx}-${mIdx}`,
              name,
              phone: getCellText(dr, '手机号*') || '13800000000',
              email: getCellText(dr, '邮箱') || `${name}@edu.cn`,
              university: getCellText(dr, '所在院校*') || university,
              studentOrStaffId: getCellText(dr, '学号/工号') || undefined,
              role: roleStr.includes('指导') || roleStr.includes('教师') ? 'advisor' : 'member',
              divisionDesc: getCellText(dr, '成员分工说明') || undefined,
              confirmStatus: 'accepted',
            });
          });
        } else {
          parseSummaryPeople(getCellText(row, '队员汇总')).forEach((p, mIdx) => {
            members.push({
              id: `imp-wk-ms-${Date.now()}-${idx}-${mIdx}`,
              name: p.name,
              phone: p.phone || '13800000000',
              email: `${p.name}@edu.cn`,
              university,
              role: 'member',
              confirmStatus: 'accepted',
            });
          });
          parseSummaryPeople(getCellText(row, '指导教师汇总')).forEach((p, aIdx) => {
            members.push({
              id: `imp-wk-as-${Date.now()}-${idx}-${aIdx}`,
              name: p.name,
              phone: p.phone || '13900000000',
              email: `${p.name}@edu.cn`,
              university,
              role: 'advisor',
              confirmStatus: 'accepted',
            });
          });
        }

        const schoolScoreRaw = Number(getCellText(row, '校赛得分'));
        const prelimScoreRaw = Number(getCellText(row, '初赛得分'));
        const schoolRankRaw = Number(getCellText(row, '校内排名'));
        const prelimRankRaw = Number(getCellText(row, '初赛排名'));
        const schoolScore = Number.isFinite(schoolScoreRaw) && schoolScoreRaw > 0 ? schoolScoreRaw : undefined;
        const prelimScore = Number.isFinite(prelimScoreRaw) && prelimScoreRaw > 0 ? prelimScoreRaw : undefined;
        const createdAt = getCellText(row, '报名创建时间') || nowTs;
        const schoolAuditedAt = getCellText(row, '高校审核时间') || nowTs;
        const finalAt = getCellText(row, '晋级决赛时间') || nowTs;
        const submissionCode =
          getCellText(row, '作品提交编号') || `WKIMP-${new Date().getFullYear()}-${String(idx + 1).padStart(3, '0')}`;
        const receiptNo =
          getCellText(row, '电子回执编号') || `RCIMP-${new Date().getFullYear()}-${String(idx + 1).padStart(3, '0')}`;
        const workSummary =
          getCellText(row, '作品简介') || '由历史数据批量导入的最终决赛作品简介。';
        const workInnovation =
          getCellText(row, '核心创新点') || '历史导入作品，详见归档证明材料。';
        const capDivDesc = getCellText(row, '队长分工说明');
        const divisionParts = [
          capDivDesc ? `${captainName}：${capDivDesc}` : '',
          ...members
            .filter((m) => m.role === 'member' && m.divisionDesc)
            .map((m) => `${m.name}：${m.divisionDesc}`),
        ].filter(Boolean);

        builtWorks.push({
          id: `team-wk-imp-${Date.now()}-${idx}`,
          competitionId,
          competitionTitle,
          teamName,
          teamIntro: getCellText(row, '队伍简介') || '历史数据批量导入的决赛晋级战队。',
          university,
          captainName,
          captainUsername: `imp_${captainPhone.slice(-6) || idx}`,
          captainPhone,
          captainEmail: getCellText(row, '队长邮箱') || `${captainName}@edu.cn`,
          captainStudentId: getCellText(row, '队长学号') || undefined,
          captainDivisionDesc: capDivDesc || undefined,
          members,
          memberDivisionText: divisionParts.join('；'),
          trackType,
          propositionDirection:
            trackType === '命题挑战赛' ? directionOrKeyword || '综合安全创新' : undefined,
          freeTrackKeyword:
            trackType === '自由作品赛' && directionOrKeyword
              ? { primary: '综合安全', secondary: directionOrKeyword }
              : undefined,
          workTitle,
          workSummary,
          workInnovation,
          attachments: [],
          finalSupplementAttachments: [],
          versions: [
            {
              version: 'V1.0',
              submissionCode,
              receiptNo,
              submittedAt: finalAt,
              actionType: 'initial_submit',
              actionLabel: '历史数据导入',
              operatorName: adminName,
              workTitle,
              workSummary,
              workInnovation,
              trackLabel:
                trackType === '命题挑战赛'
                  ? `命题挑战赛 · ${directionOrKeyword || '综合安全创新'}`
                  : `自由作品赛${directionOrKeyword ? ` · ${directionOrKeyword}` : ''}`,
              attachmentNames: [],
              attachmentItems: [],
              summary: '由管理员通过 Excel 模板导入历史最终决赛名单。',
              fileCount: 0,
            },
          ],
          status: 'finalist',
          schoolAuditedAt,
          advancementSubmittedAt: schoolAuditedAt,
          secretariatAuditStatus: 'approved',
          secretariatAuditedAt: finalAt,
          submittedAt: finalAt,
          createdAt,
          updatedAt: finalAt,
          schoolAssignedExperts:
            schoolScore !== undefined
              ? [
                  {
                    expertId: `imp-se-${idx}`,
                    expertName: '历史校赛评审汇总',
                    expertUniversity: university,
                    expertTitle: '历史导入成绩',
                    status: 'scored',
                    scoresByDimension: {},
                    totalScore: schoolScore,
                    comment: '历史 Excel 导入校赛最终平均分',
                    scoredAt: schoolAuditedAt,
                  },
                ]
              : [],
          prelimAssignedExperts:
            prelimScore !== undefined
              ? [
                  {
                    expertId: `imp-pe-${idx}`,
                    expertName: '历史初赛评审汇总',
                    expertUniversity: '全国专家委员会',
                    expertTitle: '历史导入成绩',
                    status: 'scored',
                    scoresByDimension: {},
                    totalScore: prelimScore,
                    comment: '历史 Excel 导入初赛最终平均分',
                    scoredAt: finalAt,
                  },
                ]
              : [],
          schoolRank:
            Number.isFinite(schoolRankRaw) && schoolRankRaw > 0 ? schoolRankRaw : undefined,
          prelimRank:
            Number.isFinite(prelimRankRaw) && prelimRankRaw > 0 ? prelimRankRaw : undefined,
          isPromotedToPrelim: true,
          isFinalistSelected: true,
        });
      });

      setWorksPreviewTeams(builtWorks);
      setRowErrors(errors);
    } catch (err) {
      setParseError(
        `解析 Excel 文件失败：${err instanceof Error ? err.message : '请确认文件格式与模板一致'}`
      );
    }
  };

  const handleConfirm = () => {
    if (isDefense && defensePreviewTeams.length > 0) {
      onConfirmImportDefense?.(defensePreviewTeams, uploadedFileName);
      handleClose();
      return;
    }
    if (!isDefense && worksPreviewTeams.length > 0) {
      onConfirmImportWorks?.(worksPreviewTeams, uploadedFileName);
      handleClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[75] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-gradient-to-r from-[#072A47] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileSpreadsheet className="w-5 h-5 shrink-0 text-sky-200" />
            <div className="min-w-0">
              <h3 className="text-base font-extrabold truncate">
                导入历史数据 — {isDefense ? '最终参赛队伍清单' : '最终决赛名单'}
              </h3>
              <p className="text-[11px] text-sky-100 truncate mt-0.5">
                目标赛事：{competitionTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-white/80 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5 text-xs">
          {/* 1. 下载模板提示条 */}
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 text-slate-700 leading-relaxed max-w-xl">
              <div className="font-extrabold text-[#0369A1]">
                第一步：下载标准 Excel 导入模板（覆盖列表与详情全部字段）
              </div>
              <div className="text-[11px] text-slate-600">
                模板内置「Sheet1 队伍汇总」「Sheet2 成员与指导教师明细」「填写说明」三个工作表，支持批量导入已终审 / 已晋级决赛的历史队伍。
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadFinalRosterTemplate({
                  mode,
                  competitionTitle,
                  defaultUniversity,
                })
              }
              className="px-4 py-2 rounded-xl bg-white hover:bg-sky-100 border border-sky-300 text-[#0284C7] font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>下载 Excel 模板</span>
            </button>
          </div>

          {/* 2. 上传区域 */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void parseExcelFile(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-[#0284C7] bg-sky-50/80'
                : 'border-slate-300 bg-slate-50/60 hover:border-[#0284C7] hover:bg-sky-50/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void parseExcelFile(f);
                e.target.value = '';
              }}
            />
            <Upload className="w-8 h-8 mx-auto text-[#0284C7] mb-2" />
            <div className="text-sm font-extrabold text-slate-800">
              {uploadedFileName
                ? `已选择文件：${uploadedFileName}`
                : '点击选择或拖拽上传填写完成的 Excel 文件'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              支持 .xlsx / .xls / .csv；系统将自动校验必填项、重复队伍及关联成员明细
            </div>
          </div>

          {parseError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {/* 3. 解析统计汇总 */}
          {totalParsedRows > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">解析总行数</div>
                <div className="text-xl font-extrabold font-mono-num text-slate-900 mt-0.5">
                  {totalParsedRows}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] text-emerald-700">校验通过可导入</div>
                <div className="text-xl font-extrabold font-mono-num text-emerald-700 mt-0.5">
                  {validCount}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] text-amber-800">异常 / 跳过行数</div>
                <div className="text-xl font-extrabold font-mono-num text-amber-700 mt-0.5">
                  {rowErrors.length}
                </div>
              </div>
            </div>
          )}

          {/* 4. 错误行明细 */}
          {rowErrors.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 overflow-hidden">
              <div className="px-4 py-2.5 bg-amber-100/70 border-b border-amber-200 text-amber-900 font-extrabold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>以下行未通过校验（导入时将自动跳过）：</span>
              </div>
              <div className="max-h-36 overflow-y-auto divide-y divide-amber-100">
                {rowErrors.map((err, i) => (
                  <div key={`${err.rowIndex}-${i}`} className="px-4 py-2 flex items-center gap-3">
                    <span className="font-mono-num font-bold text-amber-800 shrink-0">
                      第 {err.rowIndex} 行
                    </span>
                    <span className="font-bold text-slate-800 shrink-0">{err.teamName}</span>
                    <span className="text-amber-900">{err.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. 可导入预览表 */}
          {validCount > 0 && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-extrabold text-slate-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>预览即将导入的数据（共 {validCount} 支队伍）</span>
              </div>
              <div className="overflow-x-auto max-h-56">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-600 whitespace-nowrap">
                      <th className="py-2.5 px-3">队伍名称</th>
                      <th className="py-2.5 px-3">所属高校</th>
                      {!isDefense && <th className="py-2.5 px-3">作品名称 / 赛道</th>}
                      <th className="py-2.5 px-3">队长 / 手机</th>
                      <th className="py-2.5 px-3">成员数 / 指导教师</th>
                      <th className="py-2.5 px-3">{isDefense ? '终审时间' : '初赛分 / 晋级时间'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isDefense
                      ? defensePreviewTeams.map((t) => (
                          <tr key={t.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-bold text-slate-900">{t.teamName}</td>
                            <td className="py-2.5 px-3 text-slate-700">{t.university}</td>
                            <td className="py-2.5 px-3">
                              <span className="font-semibold text-slate-800">{t.captainName}</span>
                              <span className="text-slate-400 font-mono-num ml-1.5">
                                {t.captainPhone}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-slate-600">
                              {1 + t.members.length} 人 / {t.advisors.length} 位导师
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-slate-500">
                              {t.secretariatAuditedAt}
                            </td>
                          </tr>
                        ))
                      : worksPreviewTeams.map((t) => (
                          <tr key={t.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-bold text-slate-900">{t.teamName}</td>
                            <td className="py-2.5 px-3 text-slate-700">{t.university}</td>
                            <td className="py-2.5 px-3 max-w-xs">
                              <div className="font-bold text-slate-800 truncate">{t.workTitle}</div>
                              <div className="text-[11px] text-indigo-600">
                                {t.trackType}
                                {t.propositionDirection ? ` · ${t.propositionDirection}` : ''}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-semibold text-slate-800">{t.captainName}</span>
                              <span className="text-slate-400 font-mono-num ml-1.5">
                                {t.captainPhone}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-slate-600">
                              {1 + t.members.filter((m) => m.role === 'member').length} 人 /{' '}
                              {t.members.filter((m) => m.role === 'advisor').length} 位导师
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-slate-500">
                              {t.prelimAssignedExperts[0]?.totalScore !== undefined
                                ? `${t.prelimAssignedExperts[0].totalScore} 分 · `
                                : ''}
                              {t.secretariatAuditedAt}
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-500">
            导入后将自动写入系统操作审计日志，并在当前清单中实时生效。
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              disabled={validCount === 0}
              onClick={handleConfirm}
              className="px-5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-300 text-white text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed"
            >
              确认导入{validCount > 0 ? `（${validCount} 支）` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
