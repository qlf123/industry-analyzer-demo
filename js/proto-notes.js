/* 原型标注（2026-11-26）：给研发看的实现状态说明，不参与业务功能。
   展示方式：标注贴在目标位置本身（模块标题、操作按钮旁），不遮挡页面内容；
   右下角只保留全局「标注」开关，状态存本地，开一次全站生效。
   汇总页：proto-notes.html　维护：只改下面的 NOTES，不要改业务页面。 */
(function (root) {
  'use strict';

  var STATUS = {
    done: { t: '本期实现', c: '#059669', bg: '#d1fae5' },
    doing: { t: '实现中', c: '#1d4ed8', bg: '#dbeafe' },
    design: { t: '设计中', c: '#b45309', bg: '#fef3c7' },
    off: { t: '本期不做', c: '#6b7280', bg: '#f3f4f6' }
  };
  var RULE = { t: '规则', c: '#1e40af', bg: '#e0e7ff' };

  /* ── 标注清单（唯一维护处）──
     page：页面文件名；target：徽标贴靠的目标元素选择器（模块标题、按钮等）；
     where：默认插在目标元素后面，'prepend' 表示插到目标容器内部最前面（用于没有标题的页面）；
     status：done / doing / design / off；prio：P0 / P1 / P2；note：一句话说明（研发视角） */
  var NOTES = [
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心', target: '.tk-h h2',
      status: 'design', prio: 'P1', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      note: '整个模块处于设计阶段：页面内容只示意信息结构与交互，具体口径（成长星、教研贡献、统计周期）待 PRD 评审后确定，暂不进入开发排期。'
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心', target: '.top .sp',
      status: 'design', prio: 'P1', open: 'student-growth.html?u=ACC-STU&pn=1',
      note: '整个模块处于设计阶段：成长星、技能达成、知识点掌握等展示方式仅示意，统计口径与激励规则待定，暂不进入开发排期。'
    },
    {
      page: 'workbench.html', portal: '教师端', module: '工作台', target: '.wb', where: 'prepend',
      status: 'design', prio: 'P1', open: 'workbench.html?u=ACC-HE&pn=1',
      note: '整个模块处于设计阶段：首页发起、任务过程、资源包结果的信息结构与交互仅为示意，待 PRD 评审后确定，暂不进入开发排期。'
    },
    {
      page: 'workbench.html', portal: '教师端', module: '工作台 · 任务列表', target: '#lnav .ltasks .lth', where: 'append',
      status: 'design', prio: 'P1', open: 'workbench.html?u=ACC-HE&pn=1',
      note: '任务列表处于设计阶段：任务分组、状态与置顶/重命名等操作口径待定，当前仅示意位置与信息密度。'
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 成长值概览', target: '.big .k', where: 'append', kind: 'rule',
      title: '成长星计算口径', prd: 'PRD 成长值规则（章节待补）', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '计星行为共五类：备课、发布学习内容、评价学生任务、学生课程反馈、教研贡献，分别计入对应维度。',
        '成长星按行为发生时间归入所选统计周期（本周 / 本月 / 本学期 / 本学年），切换周期只改统计范围，不改历史记录。',
        '教研贡献只统计本人提交的记录，他人提交不计入个人成长星。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '我的课程 · 教学进度', target: '.mc .mc-big', where: 'append', kind: 'rule',
      title: '「已上 / 总课次」怎么算', open: 'teacher-tasks.html?t=courses&u=ACC-HE&pn=1',
      items: [
        '分母 = 有效课次：该课程计划下全部课次，排除待教务审核、已驳回、已停用的课次。',
        '分子 = 已下课的有效课次：下课时间已过即计入，与是否发布学习内容无关，也不依赖老师手动标记。',
        '同页每张课程卡片都按这个口径计算，进度条长度 = 已上 / 有效课次。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '我的课程 · 技能达成率', target: '.mc .mc-kv span', where: 'append', kind: 'rule',
      title: '技能达成率怎么算', prd: 'PRD 学情统计口径（章节待补）', open: 'teacher-tasks.html?t=courses&u=ACC-HE&pn=1',
      items: [
        '技能达成率 = 达成人次 ÷（老师已下发的技能数 × 班级人数）。',
        '老师下发过的技能才进入分母；老师没下发过的技能（无论什么课，包括公共基础课）全部不计入，卡片上正常展示百分比而不是隐藏。',
        '已下发技能中，学生未提交、被退回后未重交的，按未达成处理：计入分母，不计入达成人次。',
        '还没教的已下发技能也计入分母，学生这部分视为未达成。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '我的课程 · 知识点掌握率', target: '.mc .mc-kv + .mc-bar + .mc-kv span', where: 'append', kind: 'rule',
      title: '知识点掌握率怎么算', prd: 'PRD 学情统计口径（章节待补）', open: 'teacher-tasks.html?t=courses&u=ACC-HE&pn=1',
      items: [
        '知识点掌握率 = 掌握人次 ÷（老师已下发的知识点数 × 班级人数），按全班逐生判断后汇总。',
        '老师下发过的知识点才进入分母；无论什么课（包括公共基础课），老师没下发过的知识点全部不计入。',
        '每名学生对已下发的知识点，取最近一次老师确认的评价（含退回）判断是否掌握。',
        '最近一次评价没考查到的已下发知识点记为未评价，进退分母但按未掌握处理。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '学情 · 学生明细', target: '.stu-detail-card .blk-t', where: 'append',
      status: 'design', prio: 'P1', open: 'teacher-tasks.html?t=courses&u=ACC-HE&pn=1',
      note: '学情中的学生明细处于设计阶段：当前按未达成多的排前、点行展开逐项明细，排序规则、默认筛选维度、导出字段、点击「查看提交」跳转详情还是弹窗等口径均待定。'
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '我的课程 · 待处理', target: '.mc .mc-body .mc-col:nth-of-type(3) .mc-h', where: 'append', kind: 'rule',
      title: '三个待处理数字怎么算', open: 'teacher-tasks.html?t=courses&u=ACC-HE&pn=1',
      items: [
        '「次课内容还没下发」= 上课开始时间已过、内容仍未发布的有效课次；这些课次已按下课时间计入教学进度，补发只影响学生能否收到内容。',
        '「份作业待评价」= 已发布任务下学生已提交、老师还没确认的作业份数，跨课次汇总；退回待重交的不计入。',
        '「次课 3 天内上、还没发布」= 未来 3 天内开始、当前未发布的有效课次；待审核、已驳回、已停用的课次不计。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '课堂首页 · 备课资源', target: '.stats4 .stat:nth-child(1) .k', where: 'append', kind: 'rule',
      title: '「备课资源」数字怎么算', open: 'teacher-tasks.html?u=ACC-HE&pn=1',
      items: [
        '数字 = 我创建的资源包中，状态为「已完成」、且生成时间落在所选周期（本周 / 本月 / 本学期）内的数量。',
        '只数我创建的资源包，关联到我课程但由其他老师创建的不计；生成中、生成失败的不计。',
        '只统计备课资源（不含知识库文档）；资料库是所有文件的聚合，切换周期只改统计范围，不影响备课资源里的实际内容。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '课堂首页 · 发布学习内容', target: '.stats4 .stat:nth-child(2) .k', where: 'append', kind: 'rule',
      title: '「发布学习内容」数字怎么算', open: 'teacher-tasks.html?u=ACC-HE&pn=1',
      items: [
        '数字 = 所选周期（本周 / 本月 / 本学期）内发布过学习内容的次数。',
        '按实际发布次数计：同一课次多次发布，每次落在该周期内的都各算 1 次；只下发资料、没布置情景任务也算发布。',
        '每次发布按各自的发布时间归属周期；切换周期重新统计，历史发布记录不受影响。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '课堂首页 · 待评价作业', target: '.stats4 .stat:nth-child(3) .k', where: 'append', kind: 'rule',
      title: '「待评价作业」数字怎么算', open: 'teacher-tasks.html?u=ACC-HE&pn=1',
      items: [
        '数字 = 我负责的课次里，学生已提交、老师还没确认的作业份数之和，按学生提交时间落在所选周期（本周 / 本月 / 本学期）内计。',
        '只统计布置了情景任务的课次；只下发资料、没有任务的课次不计。',
        '被退回、等学生重交的不计入，重交后重新变为待评价；切换周期按提交时间重新统计，历史记录不丢失。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '课堂首页 · 待查看课程反馈', target: '.stats4 .stat:nth-child(4) .k', where: 'append', kind: 'rule',
      title: '「待查看课程反馈」数字怎么算', open: 'teacher-tasks.html?u=ACC-HE&pn=1',
      items: [
        '数字 = 我负责的课次里，学生提交、老师还没读的课程反馈条数之和（按条计，同一学生多次反馈算多条），按学生提交时间落在所选周期内计。',
        '在课程空间查看反馈（停留 3 秒）或点「全部标已读」后，数字随之减少；切换周期按反馈提交时间重新统计。',
        '学生提交反馈的前提是该课次已开启「学生课程反馈」，未开启的课次没有反馈可统计。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '课堂首页 · 今天的课', target: '.hm-col .hm-card .blk-t', where: 'append', kind: 'rule',
      title: '「今天的课」数字怎么算', open: 'teacher-tasks.html?u=ACC-HE&pn=1',
      items: [
        '数字 = 开始时间为今天的课次数，列表按开始时间排序。',
        '今天没有课时数字为 0，列表改为展示未来最近 3 次课，并在时间前带上日期。',
        '「今天」按浏览器本地日期判定，与页面右上角的统计周期无关。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '课堂首页 · 待办', target: '.hm-grid > .hm-card > .blk-t', where: 'append', kind: 'rule',
      title: '待办分组数字怎么算', open: 'teacher-tasks.html?u=ACC-HE&pn=1',
      items: [
        '每组右侧数字 = 该类型待办的总条数，不是当前显示的条数；每组默认显示 3 条，超过 3 条才出现「查看更多」。',
        '三类口径：过期＝开课时间已过且内容未下发（不含待审核）；评价＝已提交待确认的作业份数；反馈＝未读反馈条数。',
        '数字随处理实时变化：发布后过期项消失、评价确认后评价项减少、反馈读完后反馈项减少。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '资料库 · 删除规则', target: '.rs-head span:last-child', where: 'append', kind: 'rule',
      title: '文件与资源包的删除规则', prd: 'PRD 资料库（章节待补）', open: 'teacher-tasks.html?t=res&u=ACC-HE&pn=1',
      items: [
        '文件级保护顺序：① 先查这个文件是否随任一发布记录下发过（历史 pubs 并集），下发过是终态、不可解除，提示「这个文件已下发给学生，不能删除」；② 未下发再查所属资源包是否关联课次，有关联提示「文件已关联课次，不能删除，请先解除与课次的关联」（未下发的资料可在课次详情解除关联）。两项都通过才允许单独删。',
        '资源包级保护顺序：① 先查包内任一文件是否被下发过，下发过是终态、不可解除，提示「资源包内有文件已下发给学生，不能删除」；② 未下发再查包是否关联课次，有关联提示「资源包已关联课次，不能删除，请先解除与课次的关联」。两项都通过才允许删除。',
        '知识库文档：只读，资料库里不提供删除入口，只能去知识库源端处理。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '资料库 · 自定义重名提示', target: '.rs-head span:last-child', where: 'append', kind: 'rule',
      title: '自定义技能/知识点重名处理', prd: 'PRD 资料库（章节待补）', open: 'teacher-tasks.html?t=res&u=ACC-HE&pn=1',
      items: [
        '同名允许共存（2026-12-03 定稿）：已选项里已有同名时，自定义录入 / 勾选体系节点 / 发布弹窗平铺勾选 / 面板全选四条入口都弹确认框（说明两项各来自哪个体系、会同时保留并用角标区分），老师点「确定」才添加，点「取消」不加；跨体系同名同样放行。',
        '自定义输入的名称与知识体系已有节点同名（含跨体系）：不直接创建——下拉面板内出现常驻提示条「知识体系已有同名《X》（来自《体系名》）…」（warn 样式，不自动消失，不用 toast），同时自动切到对应体系、清空搜索、展开树、滚动定位并高亮同名节点；高亮与提示条同生命周期，不定时消失。',
        '提示条带两个按钮：「选用已有节点」= 勾选体系同名项并收起提示（只加体系项）；「仍要创建」= 创建自定义节点。两种都只处理当前这一次；之后若再添加同名项（含跨体系），走上面的确认框，确认后可共存。',
        '任一操作即收起提示条并去掉高亮：点了按钮 / 修改自定义输入 / 切换体系 / 搜索 / 勾选取消勾选节点 / 关闭面板。',
        '同名项用来源角标区分：技能取节点 path 的体系段，知识点从知识体系树反查所属体系名（知识点对象本身不带体系名）；同一视图里出现同名才显示角标，资料库列表列不显示。',
        '上传/编辑资源与发布学习内容弹窗的考查技能/知识点自定义输入走同一套交互。'
      ]
    },
    {
      page: 'teacher-tasks.html', portal: '教师端', module: '发布任务 · AI评价要求', target: '[data-aireqbox] .lh', where: 'append', kind: 'rule',
      title: 'AI评价要求与逐项评判依据怎么分', prd: 'PRD 第五批（章节待补）', open: 'teacher-tasks.html?u=ACC-HE&pn=1',
      items: [
        '两者分开生成、分开存：AI评价要求是一份整体要求（≤500字，AI生成或老师手输），只写整体完成度、等级口径与评语要求，不罗列技能/知识点名称、不写逐项判定细则。',
        '逐项评判依据由知识体系结构化带出：技能取节点的分档描述（criteria），知识点取核心内容（kpSnap），发布时固化进任务，作为 AI 初评逐项判定的输入，不占 500 字。',
        '开启 AI 初评时校验依据齐备：任一勾选技能无分档描述、任一勾选知识点无核心内容（通常是自定义项），拦截发布并提示「缺少判定依据，请移除该项或换用体系已有项」；只校验本次发布的任务，存量已发布任务不追溯、不回填。',
        '整体等级保留三档（优秀 / 合格 / 需改进），与老师确认时的两档展示（达成 / 未达成）并存：AI 初评列显示细粒度三档供老师参考，老师确认后的学习证据按两档统计。'
      ]
    }
  ];

  var KEY = 'protoNotes.on';
  var POS_KEY = 'protoNotes.pos';

  function loadPos() {
    try {
      var s = localStorage.getItem(POS_KEY);
      if (!s) return null;
      var p = JSON.parse(s);
      if (typeof p.left === 'number' && typeof p.top === 'number') return p;
    } catch (e) {}
    return null;
  }
  function savePos(left, top) {
    try { localStorage.setItem(POS_KEY, JSON.stringify({ left: left, top: top })); } catch (e) {}
  }
  function applyPos(btn, p) {
    if (p) {
      btn.style.right = 'auto';
      btn.style.bottom = 'auto';
      btn.style.left = p.left + 'px';
      btn.style.top = p.top + 'px';
    }
  }
  function clampPos(btn, left, top) {
    var w = btn.offsetWidth || 120, h = btn.offsetHeight || 34;
    var maxL = window.innerWidth - w - 4;
    var maxT = window.innerHeight - h - 4;
    return { left: Math.max(4, Math.min(left, maxL)), top: Math.max(4, Math.min(top, maxT)) };
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function file() { var a = location.pathname.split('/'); return a[a.length - 1] || 'index.html'; }
  function notesOf(f) { return NOTES.filter(function (n) { return n.page === f; }); }
  function inSub() { return location.pathname.indexOf('/platform/') >= 0 || location.pathname.indexOf('/graph/') >= 0; }
  function st(n) { return STATUS[n.status] || STATUS.design; }

  var CSS = '' +
    '.pn-toggle{position:fixed;right:16px;bottom:16px;z-index:9000;font:inherit;font-size:12px;display:inline-flex;align-items:center;gap:6px;padding:6px 10px 6px 6px;border:1px solid var(--rule, #e5e7eb);border-radius:18px;background:var(--card, #fff);color:var(--ink-2, #4b5563);box-shadow:0 2px 10px rgba(0,0,0,.08);user-select:none;touch-action:none}' +
    '.pn-toggle .pn-drag{width:14px;height:14px;display:inline-grid;place-items:center;color:#9ca3af;font-size:11px;cursor:grab;line-height:1;flex:0 0 auto}' +
    '.pn-toggle.pn-dragging .pn-drag{cursor:grabbing}' +
    '.pn-toggle:hover{border-color:var(--brand, #4f46e5);color:var(--brand-ink, #3730a3)}' +
    '.pn-toggle:hover .pn-drag{color:var(--brand-ink, #3730a3)}' +
    '.pn-toggle::before{content:"";width:7px;height:7px;border-radius:50%;background:#b45309;margin-left:2px}' +
    '.pn-toggle[aria-pressed="true"]{background:var(--brand, #4f46e5);border-color:var(--brand, #4f46e5);color:#fff}' +
    '.pn-toggle[aria-pressed="true"]::before{background:#fff}' +
    '.pn-toggle[aria-pressed="true"] .pn-drag{color:rgba(255,255,255,.7)}' +
    '.pn-badge{font-family:var(--mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace)!important;font-size:10px!important;font-weight:400!important;letter-spacing:.02em!important;line-height:15px!important;padding:0 5px!important;margin-left:6px;border:1px dashed var(--pn-c, #b45309)!important;border-radius:3px!important;color:var(--pn-c, #b45309)!important;background:var(--pn-bg, #fef3c7)!important;background-image:repeating-linear-gradient(135deg, rgba(0,0,0,.07) 0 1px, transparent 1px 5px)!important;cursor:pointer;vertical-align:2px;white-space:nowrap;flex:0 0 auto}' +
    '.pn-badge:hover{background-image:none!important;border-style:solid!important}' +
    '.pn-badge.pn-page{align-self:flex-start;margin:12px 0 0 24px;vertical-align:0;z-index:5}' +
    '.pn-badge.pn-inline{margin-left:auto;align-self:center;vertical-align:0;flex:0 0 auto}' +
    '.pn-pop{position:fixed;z-index:9500;width:300px;max-width:calc(100vw - 24px);background:#fffdf6;border:1px dashed #d3b98a;border-radius:8px;box-shadow:0 10px 26px rgba(0,0,0,.14);padding:10px 12px;font-size:12px;line-height:1.65;color:var(--ink-2, #4b5563)}' +
    '.pn-pop .pn-tag{font-family:var(--mono, ui-monospace, Menlo, monospace);font-size:9.5px;letter-spacing:.08em;color:#a16207;margin-bottom:4px}' +
    '.pn-pop .pn-h{display:flex;align-items:center;gap:6px;margin-bottom:3px;color:var(--ink, #111827);font-weight:600;font-size:12.5px}' +
    '.pn-pop .pn-meta{font-size:10.5px;color:var(--muted, #6b7280);margin-bottom:4px}' +
    '.pn-pop .pn-ul{margin:2px 0 0;padding-left:16px}' +
    '.pn-pop .pn-ul li{margin:3px 0}' +
    '.pn-pop .pn-prd{margin-top:6px;font-size:11px;color:#a16207}' +
    '.pn-pop .pn-chip{font-style:normal;font-size:10px;border-radius:4px;padding:0 5px;line-height:15px;white-space:nowrap}' +
    '.pn-pop a{display:inline-block;margin-top:6px;font-size:11px;color:var(--brand-ink, #3730a3);text-decoration:none}' +
    '.pn-pop a:hover{text-decoration:underline}';

  function ensureCss() {
    if (document.getElementById('pn-style')) return;
    var s = document.createElement('style');
    s.id = 'pn-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var on = false;
  var pageNotes = [];
  var pop = null, popFor = null, pinned = false, hideTimer = null;

  function closePop() {
    clearTimeout(hideTimer);
    if (pop) { pop.remove(); pop = null; }
    if (popFor) { popFor.setAttribute('aria-expanded', 'false'); popFor = null; }
    pinned = false;
  }

  function scheduleClose() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { if (!pinned) closePop(); }, 140);
  }

  function openPop(badge, n, side) {
    if (popFor === badge) return;
    closePop();
    var isRule = n.kind === 'rule';
    var s = isRule ? RULE : st(n);
    var body = isRule
      ? '<div class="pn-meta">' + esc(n.portal) + ' · ' + esc(n.module) + '</div>' +
        '<ul class="pn-ul">' + (n.items || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        (n.prd ? '<div class="pn-prd">PRD 参考：' + esc(n.prd) + '</div>' : '')
      : '<div class="pn-meta">' + esc(n.portal) + ' · ' + esc(n.page) + '</div><div>' + esc(n.note) + '</div>';
    pop = document.createElement('div');
    pop.className = 'pn-pop';
    pop.innerHTML = '<div class="pn-tag">' + (isRule ? '§ 原型规则' : '✎ 原型标注') + '</div>' +
      '<div class="pn-h">' + esc(isRule ? (n.title || n.module) : n.module) +
      '<i class="pn-chip" style="color:' + s.c + ';background:' + s.bg + '">' + s.t + '</i>' +
      (isRule ? '' : '<i class="pn-chip" style="color:var(--muted, #6b7280);background:var(--card-2, #f9fafb)">' + esc(n.prio) + '</i>') + '</div>' +
      body +
      '<a href="' + (inSub() ? '../' : '') + 'proto-notes.html">查看全部标注 ›</a>';
    document.body.appendChild(pop);
    badge.setAttribute('aria-expanded', 'true');
    popFor = badge;
    placePop(badge, side);
    pop.addEventListener('mouseenter', function () { clearTimeout(hideTimer); pinned = true; });
    pop.addEventListener('mouseleave', function () { pinned = false; closePop(); });
  }

  function placePop(badge, side) {
    if (!pop) return;
    var r = badge.getBoundingClientRect(), w = 300, h = pop.offsetHeight || 120;
    var left, top;
    if (side === 'side' && r.right + 8 + w <= window.innerWidth - 10) {
      left = r.right + 8;
      top = Math.min(Math.max(8, r.top - 4), window.innerHeight - h - 8);
    } else {
      left = Math.max(8, Math.min(r.left, window.innerWidth - w - 10));
      top = r.bottom + 6;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
    }
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function renderMarks(list) {
    list.forEach(function (n) {
      if (!n.target) return;
      var host = document.querySelector(n.target);
      if (!host || document.querySelector('[data-pn-mark="' + n.module + '"]')) return;
      var s = n.kind === 'rule' ? RULE : st(n);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pn-badge';
      b.setAttribute('data-pn-mark', n.module);
      b.setAttribute('aria-expanded', 'false');
      b.style.setProperty('--pn-c', s.c);
      b.style.setProperty('--pn-bg', s.bg);
      b.textContent = n.kind === 'rule' ? '§ 规则' : '✎ ' + s.t;
      b.addEventListener('mouseenter', function () { clearTimeout(hideTimer); openPop(b, n, 'below'); });
      b.addEventListener('mouseleave', function () { if (!pinned) scheduleClose(); });
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (popFor === b && pinned) closePop();
        else { pinned = true; openPop(b, n, 'below'); }
      });
      if (n.where === 'prepend') {
        b.classList.add('pn-page');
        host.insertBefore(b, host.firstChild);
      } else if (n.where === 'append') {
        b.classList.add('pn-inline');
        host.appendChild(b);
      } else {
        host.insertAdjacentElement('afterend', b);
      }
    });
  }

  function renderAll() {
    renderMarks(pageNotes);
  }

  function setState(v) {
    on = v;
    ensureCss();
    var btn = document.querySelector('.pn-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.querySelector('.pn-label').textContent = on ? '关闭标注' : '打开标注';
      btn.title = on ? '关闭标注：所有页面恢复演示状态（按住左侧抓手可拖动）' : '打开标注：所有页面显示原型标注（按住左侧抓手可拖动）';
    }
    if (!on) {
      closePop();
      document.querySelectorAll('[data-pn-mark]').forEach(function (x) { x.remove(); });
    } else {
      renderAll();
    }
    try { localStorage.setItem(KEY, on ? '1' : ''); } catch (e) {}
  }

  function ensureMarks() {
    if (!on) return;
    pageNotes.forEach(function (n) {
      if (n.target && !document.querySelector('[data-pn-mark="' + n.module + '"]')) renderMarks([n]);
    });
  }

  function init() {
    if (file() === 'proto-notes.html') return;   // 汇总页不显示开关
    ensureCss();
    pageNotes = notesOf(file());
    var force = /[?&]pn=1/.test(location.search);
    var saved = false;
    try { saved = !!localStorage.getItem(KEY); } catch (e) {}
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pn-toggle';
    btn.innerHTML = '<span class="pn-drag" aria-label="拖动" title="拖动位置">⋮⋮</span><span class="pn-label">打开标注</span>';
    btn.title = '打开标注：所有页面显示原型标注（按住左侧抓手可拖动）';
    btn.setAttribute('aria-pressed', 'false');
    document.body.appendChild(btn);

    // 应用已保存位置（覆盖默认右下角）
    applyPos(btn, loadPos());

    // 拖拽
    var dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0, threshold = 3;
    var drag = btn.querySelector('.pn-drag');
    function onDown(e) {
      var pos = btn.getBoundingClientRect();
      ox = pos.left; oy = pos.top;
      sx = (e.clientX != null ? e.clientX : e.touches && e.touches[0] && e.touches[0].clientX);
      sy = (e.clientY != null ? e.clientY : e.touches && e.touches[0] && e.touches[0].clientY);
      dragging = true; moved = false;
      btn.classList.add('pn-dragging');
      try { btn.setPointerCapture && btn.setPointerCapture(e.pointerId); } catch (e2) {}
      e.preventDefault();
    }
    function onMove(e) {
      if (!dragging) return;
      var cx = (e.clientX != null ? e.clientX : e.touches && e.touches[0] && e.touches[0].clientX);
      var cy = (e.clientY != null ? e.clientY : e.touches && e.touches[0] && e.touches[0].clientY);
      var dx = cx - sx, dy = cy - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) > threshold) moved = true;
      if (!moved) return;
      var p = clampPos(btn, ox + dx, oy + dy);
      btn.style.right = 'auto'; btn.style.bottom = 'auto';
      btn.style.left = p.left + 'px'; btn.style.top = p.top + 'px';
      e.preventDefault();
    }
    function onUp(e) {
      if (!dragging) return;
      dragging = false;
      btn.classList.remove('pn-dragging');
      if (moved) {
        var r = btn.getBoundingClientRect();
        savePos(Math.round(r.left), Math.round(r.top));
      }
    }
    drag.addEventListener('pointerdown', onDown);
    drag.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('touchend', onUp);

    // 点击切换（拖拽过则不触发）
    btn.addEventListener('click', function (e) {
      if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); return; }
      setState(!on);
    });

    window.addEventListener('resize', function () {
      var p = loadPos();
      if (p) { var c = clampPos(btn, p.left, p.top); applyPos(btn, c); savePos(c.left, c.top); }
      closePop();
    });

    if (force || saved) setState(true);
    document.addEventListener('click', function (e) {
      if (!pop) return;
      if (e.target.closest && (e.target.closest('.pn-pop') || e.target.closest('[data-pn-mark]'))) return;
      closePop();
    });
    window.addEventListener('scroll', closePop, true);
    // 页面内容重绘 / 侧栏重渲染后补回标注
    try {
      new MutationObserver(function () { ensureMarks(); }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }

  var PN = {
    notes: NOTES,
    status: STATUS,
    rule: RULE,
    init: init,
    esc: esc
  };
  root.ProtoNotes = PN;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
}(typeof window !== 'undefined' ? window : this));
