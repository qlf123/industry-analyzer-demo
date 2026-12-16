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
      page: 'workbench.html', portal: '教师端', module: '工作台 · 备课主题推荐', target: '#wbScHd', where: 'append', kind: 'rule',
      title: '推荐的 3 个备课主题从哪里来', open: 'workbench.html?u=ACC-LI&pn=1',
      items: [
        '来源是本节课所属课程的知识体系：把这门课下的任务作为候选，一个任务对应一节课的主题，共推荐 3 个。',
        '排序：没备过课的任务按课程里的任务顺序排前面，备过的排后面补位，取前 3 个；不足 3 个时只推荐这门课实际有的任务。',
        '「已备过」的记录：老师在这里为某个任务生成过资源，生成一次记一次，下次同课程进入不再优先推荐。',
        '课程没有关联知识体系时，先按老师的输入去知识体系里匹配相关任务，用匹配到的任务来推荐；实在匹配不到，才请老师自己输入备课主题。'
      ]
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
      page: 'teacher-tasks.html', portal: '教师端', module: '我的课表 · 自定义时间与同格折叠', tab: 'tt', target: '.tk-h h2', where: 'append', kind: 'rule',
      title: '自定义时间课次与一格多课怎么展示', open: 'teacher-tasks.html?t=tt&u=ACC-LI',
      items: [
        '自建课次且自定义时间段（起止不对齐节次）：卡片不显示推算的「第X节」，时间行只显示精确起止（卡片已有「自建」标签，不再加「自定义」前缀），卡片带橙色左边条。',
        '课次时间完全早于首节 / 晚于末节：网格首尾自动补「首节前 / 末节后」行（琥珀虚线，副标题为首/末节时间锚点）；落在节次间隙的时间就近落入时间最近的节次行；无超界课次的周与原网格完全一致。',
        '同一格超过 2 张卡：只显示前 2 张 + 「还有 N 次 ›」角标（常规课在前、自定义靠后、按开始时间升序），点角标弹该时段课次列表，再点单项进课次详情。',
        '该机制为格子级通用规则：老师自建课扎堆与管理端排课冲突同样生效；课程空间的班级 / 教师课表共用同一网格。'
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
      page: 'teacher-tasks.html', portal: '教师端', module: '我的课表 · 自定义重名提示', tab: 'tt', target: '[data-assessbox] .rs-pickers .rs-pk-wrap[data-rspk="sk"] > .lh > span', where: 'append', kind: 'rule',
      title: '自定义技能/知识点重名处理', prd: 'PRD 发布学习内容（章节待补）', open: 'teacher-tasks.html?t=tt&u=ACC-LI&pn=1',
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
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 成长星', target: '.big .k', where: 'append', kind: 'rule',
      title: '成长星怎么算', prd: 'PRD 成长值规则（章节待补）', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '成长星共四类来源：学习资源、提交任务、老师评价、课程反馈（来源固定，技能达成 / 知识点掌握不新增来源、不额外发星）；1 成长值 = 1 星，允许小数（后台建议保留 2 位，前端展示 1–2 位），星值不封顶；学习时长、签到不计星。',
        '计星标准：学习资源按任务计（任务资源 ≤5 个时每学 1 个 1 星，>5 个时「已学 ÷ 资源总数 × 5 星」，单任务最高 5 星）；提交任务＝正常提交 2 星、超时提交 1 星；老师评价＝优秀 5 星、合格 3 星、需改进 1 星、退回 0 星；课程反馈＝成功提交 1 星。',
        '本期成长星 = 当前周期（本周 / 本月 / 本学期 / 本学年，默认本学期）四类之和；历史累计 = 全部成长记录之和，不受时间筛选、不清零、不封顶；较上期 = 本期 − 上一同类周期。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 技能达成', target: '.sg-skill .blk-t', where: 'append', kind: 'rule',
      title: '技能达成数字怎么算', prd: 'PRD 学情统计口径（章节待补）', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '统计范围 = 累计，不随本周 / 本月切换：我收到的所有已发布任务里，老师下发过的技能去重后作为分母。',
        '已达成 = 其中只要有一次老师评价判定为「达成」即达成，后续判「未达成」也不推翻（全局去重：同一技能只有一个状态）；从未达成过的才算未达成；被退回不算判定，不产生结果，重交后以最终评价为准。注意：技能只有「达成 / 未达成」两档，「合格 / 优秀 / 需改进」是任务整体评价的三档，不用于技能。',
        '老师已下发但还没评价的技能也计入分母、按未达成算（与教师端学情口径一致）；达成率 = 已达成技能数 ÷ 已下发技能数。',
        '同一技能多次评价任一次达成即达成；明细里「来自任务 / 评价时间」取达成那次（无达成才取最近一次），与状态自洽；技能达成只做统计展示，不额外发放成长星——成长星仍只按老师评价结果计一次（优秀 5 / 合格 3 / 需改进 1）。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 知识点掌握', target: '.sg-kp .blk-t', where: 'append', kind: 'rule',
      title: '知识点掌握数字怎么算', prd: 'PRD 学情统计口径（章节待补）', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '统计范围 = 累计，不随周期切换：分母为我收到的所有已发布任务带出的知识点并集（含发布快照里的拓展项）；老师下发但还没提交的也计入分母，按未掌握算。',
        '已掌握 = 其中最近一次任务评价明确标注为「掌握」；标注「未掌握」或老师没标注（未考查）都按未掌握算，与教师端一致。',
        '掌握率 = 已掌握知识点数 ÷ 已下发知识点数；同一知识点在多个任务出现时，以最近一次任务的判定为准。',
        '退回不算判定，不改变最近一次有效判定；知识点掌握只用于学习参考，不额外发放成长星、也不计入技能达成。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 任务反馈', target: '.sg-eval .blk-t', where: 'append', kind: 'rule',
      title: '任务反馈数字怎么算', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '已评价任务 = 当前周期内老师完成最终评价的情景任务数；只算最终评价，已退回但未重新提交完成评价的不计入。',
        '优秀 / 合格 / 需改进 = 周期内最终评价为该结果的任务数；退回次数单独统计（同一任务退回两次算 2 次），退回不计入已评价任务。',
        '「老师评价成长星」= 周期内老师评价产生的星值之和，与成长值概览里的「老师评价」一致。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 学习资源', target: '.sg-res .blk-t', where: 'append', kind: 'rule',
      title: '学习资源数字怎么算', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '已学习资源 = 当前周期内首次预览或下载的资源项数（按单个资源项计，不按资源包）；同一资源重复预览 / 下载不重复计。',
        '资源成长星按任务封顶：任务资源 ≤5 个时每学 1 个 1 星；>5 个时「已学 ÷ 资源总数 × 5 星」，单任务最高 5 星，允许小数。',
        '未学习资源 = 已收到但未预览、未下载的资源项数，不受时间筛选；只统计学生可见（已发布）的资源，教案发布给学生也计入。',
        '资源下架：已获得的成长星不减少；未学习的资源下架后，学习资源总数相应减少。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 提交任务', target: '.sg-task .blk-t', where: 'append', kind: 'rule',
      title: '提交任务数字怎么算', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '已提交任务 = 当前周期内首次正式提交的情景任务数；只计首次提交，被退回后重新提交不重复计入。',
        '正常提交 = 首次提交时间 ≤ 截止时间（2 星）；超时提交 = 首次提交时间 > 截止时间（1 星）。',
        '提交成长星 = 正常提交任务数 × 2 星 + 超时提交任务数 × 1 星；退回不扣已获得的提交星，超时只影响提交星、不影响老师评价星。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 累计成长星', target: '.top .tot', where: 'append', kind: 'rule',
      title: '累计成长星怎么算', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '累计成长星 = 该学生全部历史成长记录星值之和，等于四类来源累计星之和。',
        '不受本周 / 本月 / 本学期 / 本学年切换影响，跨周、跨月、跨学期、跨学年继续累计，不清零、不封顶、允许小数。',
        '与下方「本期成长星」的区别：本期只看当前所选周期，累计看全部历史；两者口径一致，只是时间范围不同。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 来源贡献', target: '.gv .src-row:first-child .t', where: 'append', kind: 'rule',
      title: '来源贡献星数与占比怎么算', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '每行星值 = 该来源在当前周期内的成长记录星值之和；四行相加 = 本期成长星。',
        '占比 = 该来源星值 ÷ 本期成长星总数，按百分比四舍五入展示，四行占比合计可能因四舍五入不等于 100%。',
        '本期总星为 0 时，整块展示空态「当前暂无成长记录」，不展示 0% 占比。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 成长趋势', target: '.sg-trend .blk-t', where: 'append', kind: 'rule',
      title: '成长趋势数字怎么算', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '每个数据点 = 该时间段内该来源所有成长记录星值之和；四条线分别对应四类来源。',
        '横轴粒度：本周按天、本月按天（或按周）、本学期与本学年按月；还未到来的时间段不画线、不计 0。',
        '纵轴刻度最大值取 5 的整数倍，仅影响刻度显示，不改变实际星值。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 最近成长记录', target: '.sg-recent .blk-t', where: 'append', kind: 'rule',
      title: '最近成长记录怎么取', open: 'student-growth.html?u=ACC-STU&pn=1',
      items: [
        '按成长记录产生时间倒序，首页默认展示最近 5 条；完整记录进「成长明细记录」页。',
        '每条星数 = 该条成长记录的星值，允许小数；同一条记录不会重复出现。',
        '查看入口按类型跳转我的任务详情对应区域（学习资源 / 提交记录 / 老师评价 / 课程反馈）；资源已下架时提示「该资源已被下架，暂不可查看」。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 技能达成明细页', target: '.sg-skill-detail .blk-t', where: 'append', kind: 'rule',
      title: '技能达成明细页怎么读', open: 'student-growth.html?u=ACC-STU&pn=1#skills',
      items: [
        '本页是首页「技能达成情况」卡的下钻：概览三格（已下发 / 已达成 / 达成率）与首页一致，统计范围累计、不随周期切换；分母 = 全部发布任务考查技能的并集，未评价按未达成计。',
        '明细按五档筛选：达成 / 未达成（老师评价判定）、待评价（已提交待老师确认，学生无需动作）、待提交（未提交或已退回待重交，学生要动手）、全部；排序 未达成 → 待提交 → 待评价 → 达成。',
        '顶部提供课程与状态两个筛选项，叠加生效：课程为全平台统一的搜索下拉（同教师端资料库顶部，可输入关键字过滤、浮层选择，选「全部课程」清除），状态用下拉选择（括号内为当前课程范围下各档数量）。',
        '同一技能任一次老师判定达成即永久达成，后续判未达成不推翻（2026-12-07 口径）；明细行「来自任务 / 评价时间」取达成那次，从未达成过的取最近一次评价。',
        '无证据项的来源按最近一次下发任务的状态判定：已提交=待评价，未提交 / 已退回=待提交；点「去看任务」跳到对应任务详情。'
      ]
    },
    {
      page: 'student-growth.html', portal: '学生端', module: '学生成长中心 · 知识点明细页', target: '.sg-kp-detail .blk-t', where: 'append', kind: 'rule',
      title: '知识点掌握明细页怎么读', open: 'student-growth.html?u=ACC-STU&pn=1#kps',
      items: [
        '本页是首页「知识点掌握情况」卡的下钻：概览三格（已下发 / 已掌握 / 掌握率）与首页一致，统计范围累计、不随周期切换；分母 = 全部发布任务带出的知识点并集（含快照拓展项），未提交、未评价都按未掌握计。',
        '明细按五档筛选：已掌握 / 未掌握 / 待评价（已提交待老师确认）/ 待提交（尚未提交或已退回待重交，学生要动手）/ 全部；排序 未掌握 → 待提交 → 待评价 → 已掌握。知识点按每个学生最近一次老师确认的评价（含退回的那次）判定掌握，与教师端学情口径一致。',
        '顶部提供课程与状态两个筛选项，叠加生效：课程为全平台统一的搜索下拉（同教师端资料库顶部，可输入关键字过滤、浮层选择，选「全部课程」清除），状态用下拉选择（括号内为当前课程范围下各档数量）。',
        '知识点与技能是两条独立链路：知识点掌握来自提交评价里的掌握标注，不进证据、不汇总到技能达成、不额外发成长星。',
        '快照带出的拓展项（发布时未勾选、但知识体系快照里有）也保留在明细里并标「拓展」；无标注项的来源按最近一次下发任务反查，点「去看任务」跳到对应任务详情。'
      ]
    },
    /* ═══ 教师成长中心 ═══ */
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 历史累计成长星', target: '.who-sum', where: 'append', kind: 'rule',
      title: '历史累计成长星怎么算', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '历史累计成长星 = 该教师全部历史成长记录星值之和。',
        '构成：备课成长记录 + 发布学习内容成长记录 + 评价学生任务成长记录 + 学生课程反馈成长记录（四个维度之和）。',
        '不受本周 / 本月 / 本学期 / 本学年切换影响，不清零、不设上限。',
        '注意：原型当前多了「教研贡献」维度，PRD 暂未定义其计星规则，待补充。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 本期成长星', target: '.tg-growth .big .k', where: 'append', kind: 'rule',
      title: '本期成长星与「较上期」怎么算', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '本期成长星 = 当前所选周期内，四个维度成长星之和；周期由周期切换器决定（本周 / 本月 / 本学期 / 本学年）。',
        '较上期 = 本期成长星 − 上一个同周期的成长星（如选本周则上一个同周期为上一周）；为负时显示 ↘。',
        '周期切换只改统计范围，不改变任何成长记录本身；切换学期 / 学年支持翻页。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 来源贡献', target: '.tg-growth .src-row:first-of-type .t', where: 'append', kind: 'rule',
      title: '四个来源星值与占比怎么算', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '每行星值 = 该来源在当前周期内的成长记录星值之和；四行相加 = 本期成长星。',
        '占比 = 该来源星值 ÷ 本期成长星总数，按百分比四舍五入；本期总星为 0 时展示空态。',
        '「教研贡献」不计入来源贡献展示，仅在成长记录明细中保留（若产生记录）。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 备课成长计星规则', target: '.tg-growth .src-row[data-gt="备课"] .t', where: 'append', kind: 'rule',
      title: '备课成长 怎么计星', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '每成功生成一项备课资源 = +1★；适用资源类型：课件、教案、图片、视频、情景互动游戏。',
        '「一整堂课生成」不是资源类型，而是生成方式；计星统一按成功的资源项计算，不区分生成方式。',
        '写入时机：每个生成子任务状态变为 success 时立即写入；防重复约束：teacher_id + generation_task_id。失败资源重新生成成功后，产生新 task_id，按新任务正常计星。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 发布成长计星规则', target: '.tg-growth .src-row[data-gt="发布学习内容"] .t', where: 'append', kind: 'rule',
      title: '发布学习内容 怎么计星', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '星值梯度：只下发学习资源 = +2★；只布置情景任务 = +3★；资源 + 任务都有 = +5★（5:3:2 梯度，情景任务设计难度更高）。',
        '发布成长奖励的是教师完成下发行为，不是奖励学生是否学习或提交。',
        '写入时机：课程学习内容状态从 draft → published 时写入；防重复约束：teacher_id + published_course_id + growth_type=publish，同一发布只计一次。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 评价成长计星规则', target: '.tg-growth .src-row[data-gt="评价学生任务"] .t', where: 'append', kind: 'rule',
      title: '评价学生任务 怎么计星', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '评价成长按评价完成度计星，不与学生评价结果（优秀/合格/需改进）挂钩——不管学生得什么等级，老师的评价星只看是否完成了评价。',
        '公式：评价成长星 = （已完成最终评价学生数 ÷ 发布对象总人数）× 5；保留 2 位小数四舍五入。',
        '写入时机：老师确认第一个学生评价时创建一条记录，后续每完成一个学生评价更新同一条记录的星值；防重复约束：teacher_id + published_course_id + growth_type=evaluate，一个发布任务只生成一条记录。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 反馈成长计星规则', target: '.tg-growth .src-row[data-gt="学生课程反馈"] .t', where: 'append', kind: 'rule',
      title: '学生课程反馈 怎么计星', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '有效反馈定义：已提交、所属发布内容为当前老师发布、学生填了总体评分 + 四个分项评分。',
        '单条反馈贡献星 = 学生总体评分映射星值 ÷ 发布对象总人数；同一发布内容反馈成长星最高不超过 5★；同一学生对同一发布只计一次。',
        '写入时机：学生提交有效反馈后立即写入一条成长记录（时间 = 反馈提交时间）；防重复约束：teacher_id + 课程反馈ID + growth_type。',
        '同一发布内容所有反馈按「Σ 单条贡献星」求和，封顶 5★。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 成长趋势', target: '.tg-trend .blk-t', where: 'append', kind: 'rule',
      title: '成长趋势数字怎么算', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '四条线分别对应四个成长来源（备课、发布学习内容、评价学生任务、学生课程反馈）；每个数据点 = 该时间段内该来源所有成长星之和。',
        '横轴粒度：本周按天、本月按天、本学期 / 本学年按月；还未到来的时间段不画线、不计 0。',
        '纵轴刻度最大值取 5 的整数倍，仅影响刻度显示，不改变实际星值。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 备课资源统计', target: '.tg-res .blk-t', where: 'append', kind: 'rule',
      title: '备课资源卡片数字怎么算', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '生成资源数 = 所选周期内我创建的资源包中，所有已完成状态资源包内的文件数之和（课件 + 教案 + 图片 + 视频 + 情景互动游戏）。',
        '备课成长值 = 同周期内备课成长星之和；与备课维度来源贡献的星值一致。',
        '右侧环形图各扇区星值 = 按备课成长记录 target / desc 里的资源类型关键词拆分后求和；跨类型资源按出现次数均分。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 课程反馈与成长计划', target: '.tg-fb .blk-t', where: 'append', kind: 'rule',
      title: '课程反馈与成长计划 怎么算', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '课程平均分 = 所选周期内所有有效反馈的总体评分均值（4 个分项评分的算术平均）；无反馈时显示 0。',
        '薄弱维度 = 四个分项（讲授内容 / 教学方式 / 互动体验 / 学习收获）中平均分 < 3.5 的维度；多个维度同时低于 3.5 时全部列出，不做优先级判断；四个维度都低于 3.5 时显示「4 项均低于 3 分」。',
        '成长建议 = 系统根据薄弱维度自动生成；首页只展示建议数量，详细内容进「课程反馈与成长计划」页。'
      ]
    },
    {
      page: 'teacher-growth.html', portal: '教师端', module: '教师成长中心 · 最近成长记录', target: '.tg-recent .blk-t', where: 'append', kind: 'rule',
      title: '最近成长记录 怎么取', open: 'teacher-growth.html?u=ACC-HE&pn=1',
      items: [
        '按成长记录产生时间（at）倒序，首页默认展示最近 5 条；完整记录进「成长明细记录」页。',
        '过滤掉 owner 非本人的记录（如教研贡献中其他老师提交的）。',
        '每条星数 = 该条成长记录的星值，允许小数；评价成长记录星值随评价进度实时更新，所以同一条记录的星值在不同时间看可能不同。'
      ]
    },
    {
      page: 'dashboard.html', portal: '管理端', module: '数据概览', target: '.pt-l', where: 'append',
      status: 'design', prio: 'P1', open: 'dashboard.html?u=ACC-SUPER&pn=1',
      note: '整个页面处于设计阶段：前 1-5 块为线上旧版复用，第 6 块「教学效果统计」为新增设计内容，统计口径与交互细节待 PRD 评审后确定。'
    },
    {
      page: 'dashboard.html', portal: '管理端', module: '教学达成分析', target: '#body > .db-sec:nth-of-type(7) .db-st .qmark', kind: 'rule',
      title: '三组指标总口径', prd: 'PRD 数据概览·教学达成分析 §0', open: 'dashboard.html?u=ACC-SUPER&pn=1',
      items: [
        '三组指标（覆盖率 / 达成率 / 拓展）各分技能、知识点两维，两维独立计算、互不混算。',
        '全校汇总按「课程计划（老师 × 班级）」聚合：同课多师算多个计划，先累加 / 并集再相除，不做平均。',
        '模块内数值与二级详情页（教学达成详情）同源同口径；三张总览卡的口径说明可悬停名称旁的「?」查看，其余面板当前不显示「?」。',
        '本块在 PRD v2.0（首页只留三卡）基础上，于 2026-12-06 扩展了教学达成过程（原名「评价覆盖」，12-08 改名）、各专业达成对比、达成趋势三个小模块（课程达成最低已于 2026-12-07 下沉到课程明细页），PRD 需同步补齐这几块的说明。'
      ]
    },
    {
      page: 'dashboard.html', portal: '管理端', module: '教学达成分析 · 教学覆盖率', target: '#body > .db-sec:nth-of-type(7) > div:nth-of-type(2) > .panel2:nth-of-type(1) > .ph2 .qmark', kind: 'rule',
      title: '教学覆盖率怎么算', prd: '§1.1 教学覆盖率', open: 'dashboard.html?u=ACC-SUPER&pn=1',
      items: [
        '覆盖率 = |已教 ∩ 标准| ÷ |标准|，四舍五入取整；技能、知识点各算各的。',
        '标准 = 课程关联知识体系的技能 / 知识点全集；已教 = 各课次全部发布任务的考查项，同一课次多次发布取并集。',
        '只算已关联知识体系的课程计划；未关联的课不计入标准要求，标准为空时该维显示「—」。'
      ]
    },
    {
      page: 'dashboard.html', portal: '管理端', module: '教学达成分析 · 教学达成率', target: '#body > .db-sec:nth-of-type(7) > div:nth-of-type(2) > .panel2:nth-of-type(2) > .ph2 .qmark', kind: 'rule',
      title: '教学达成率怎么算', prd: '§1.2 教学达成率', open: 'dashboard.html?u=ACC-SUPER&pn=1',
      items: [
        '达成率 = 已达成人次 ÷（下发技能或知识点 × 接收学生数），四舍五入取整；未评价按未达成计，未提交 / 已提交未评价都进分母。',
        '技能：同一学生同一技能任一次证据达成即永久达成，后续「需改进」不推翻；技能只有达成 / 未达成两档（旧「优秀」已归一为达成）。',
        '知识点：取最近一次老师确认评价里的掌握标注（已掌握 / 未掌握）。',
        '标准与拓展都计入分子分母；两维口径同源但不混算，无下发时显示「—」。',
        '卡片不再显示环比，看变化趋势用下方「达成趋势」。'
      ]
    },
    {
      page: 'dashboard.html', portal: '管理端', module: '教学达成分析 · 教学拓展情况', target: '#body > .db-sec:nth-of-type(7) > div:nth-of-type(2) > .panel2:nth-of-type(3) > .ph2 .qmark', kind: 'rule',
      title: '教学拓展情况怎么算', prd: '§1.3 教学拓展情况', open: 'dashboard.html?u=ACC-SUPER&pn=1',
      items: [
        '拓展 = |已教 − 标准| 差集，统计老师在课程标准之外多教的技能项数 / 知识点个数。',
        '拓展内容不计入覆盖率分母，但计入达成率的分子分母。',
        '点「查看详情」按「类型 / 内容 / 来自课程 / 来自老师」逐条列出，按「课程 | 老师」组合去重；详情页可用时间范围 / 教师 / 课程筛选，时间范围按任务发布时间过滤。'
      ]
    },
    {
      page: 'dashboard.html', portal: '管理端', module: '教学达成分析 · 教学达成过程', target: '#body > .db-sec:nth-of-type(7) > div:nth-of-type(3) > .ph2', kind: 'rule',
      title: '教学达成过程怎么读', prd: '§1.2 / §3 明细页', open: 'dashboard.html?u=ACC-SUPER&pn=1',
      items: [
        '技能、知识点各一条漏斗，链条均为：下发 → 已提交 → 已评价 → 达成 / 掌握；知识点的「已评价」= 老师给的掌握标注（标注即评价），与技能评价同源。',
        '两条漏斗量纲不同（学生 × 技能对 / 下发知识点 × 学生），分开看、不横向比较宽度；每级百分比 = 该级 ÷ 下发，梯形宽度按同一比例绘制，不再按层级等距收窄。',
        '任务完成不是漏斗，只有两态：已提交（含已退回）/ 未提交，单位「份」，按应提交任务份数计；已退回不再单列，评价进度看漏斗的「已评价」环节。',
        '级间转化率单独标注：下发→已提交、已提交→已评价、已评价→达成 / 掌握。'
      ]
    },
    {
      page: 'dashboard.html', portal: '管理端', module: '教学达成分析 · 各专业达成对比', target: '#body > .db-sec:nth-of-type(7) > div:nth-of-type(4) > .panel2:nth-of-type(1) > .ph2', kind: 'rule',
      title: '各专业达成怎么汇总', prd: '§3 各课程达成与覆盖', open: 'dashboard.html?u=ACC-SUPER&pn=1',
      items: [
        '按专业汇总其课程计划的达成率，技能 / 知识点双条展示；按技能达成率升序取前 4 个专业，低的在前并标红。',
        '口径同本块：已达成人次 ÷（下发技能或知识点 × 接收学生数），未评价按未达成计；各专业只用本专业的课程计划计算。',
        '用于校级横向定位薄弱专业，点「详情」看课程明细。'
      ]
    },
    {
      page: 'dashboard.html', portal: '管理端', module: '教学达成分析 · 达成趋势', target: '#body > .db-sec:nth-of-type(7) > div:nth-of-type(4) > .panel2:nth-of-type(2) > .ph2', kind: 'rule',
      title: '达成趋势怎么算', prd: '§2 达成趋势', open: 'dashboard.html?u=ACC-SUPER&pn=1',
      items: [
        '概览与详情页粒度都跟随所选时间范围：学期 / 学年按月、月按天、周按天。',
        '每个刻度统计截至该刻度末的累计数据，未评价按未达成计。',
        '概览只有技能、知识点两条线；详情页「教学达成详情 → 达成趋势」拆成 6 条线（整体 / 标准 / 拓展 × 技能 / 知识点），整体 = 标准 + 拓展。'
      ]
    },
    /* 教学达成详情（2026-12-07）：详情页数据标注 */
    {
      page: 'teachReachDetail.html', portal: '管理端', module: '教学达成详情 · 页面口径', target: '#pd', kind: 'rule',
      title: '这一页的数据怎么读', prd: '§3 明细页', open: 'teachReachDetail.html?u=ACC-SUPER&p=admin&pn=1',
      items: [
        '各页签筛选不同：课程达成 = 专业 / 时间范围 / 教师；教师达成、达成趋势 = 时间范围；教学拓展 = 时间范围 / 教师 / 课程。统计卡始终是「当前时间范围的全量」，表格才是筛选后的明细。',
        '达成类指标（达成率 / 掌握率）分母 = 下发项数 × 接收学生数，未评价按未达成计；覆盖类指标（覆盖率）分母 = 课程标准项数，两者不可互相推。',
        '各页签与数据概览第 6 块同源同口径，明细页只做下钻，不另算一套数字。'
      ]
    },
    {
      page: 'teachReachDetail.html', portal: '管理端', module: '教学达成详情 · 课程达成', target: '#main .card.pad[data-ds="reachCourses"] .kpis', kind: 'rule',
      title: '课程达成表怎么算', prd: '§3.1 课程达成', open: 'teachReachDetail.html?tab=course&u=ACC-SUPER&p=admin&pn=1',
      items: [
        '覆盖组（单位「项」，只算课程标准内）：标准技能 = 课程计划关联标准技能去重数（stdSkillMap）；已教技能 = 已发布任务里命中标准技能的去重数（不含拓展）；技能覆盖率 = 已教标准项 / 标准技能。知识点同源（courseKps → 已教 ∩ 标准 / 标准）。',
        '技能达成组（单位「人次」）：应达成人次 = 下发任务技能项数 × 该计划接收学生数（含拓展项）；达成人次 = 已达成（学生 × 技能）对数；技能达成率 = 达成人次 / 应达成人次，未评价按未达成。',
        '知识点达成组同构：应掌握人次 = 下发知识点项数 × 接收学生数；掌握人次 = 已掌握对数；知识点掌握率 = 掌握人次 / 应掌握人次。',
        '两组的数不能互相验算：覆盖组分母是「课标项」，达成组分母是「下发项 × 学生」且含拓展，所以「已教 6 项」≠「应达成 48 人次 ÷ 4」。',
        '列顺序：课程计划 / 班级 / 专业 / 教师 / 学生数 → 技能（标准 · 已教 · 覆盖率）→ 技能（应达成 · 达成 · 达成率）→ 知识点（标准 · 已教 · 覆盖率）→ 知识点（应掌握 · 掌握 · 掌握率），共 17 列；表头点击排序（URL sc / sd），数值列按数值比、空值恒排末尾。',
        '「已评价覆盖」卡本期不做，评价进度看数据概览第 6 块的漏斗（已评价环节）。'
      ]
    },
    {
      page: 'teachReachDetail.html', portal: '管理端', module: '教学达成详情 · 达成趋势', target: '#main .card.pad[data-ds="reachTrend"] .kpis', kind: 'rule',
      title: '趋势的粒度和口径', prd: '§3.2 达成趋势', open: 'teachReachDetail.html?tab=trend&timeTab=semester&u=ACC-SUPER&p=admin&pn=1',
      items: [
        '粒度：周、月都按天（周 = 近 7 天；月 = 本月 1 号到月末、整月铺满，未来日期沿用当前累计值）；学期、学年按月。',
        '每个刻度是累计值：从当前时间范围起点累计到该刻度末；未评价按未达成。',
        '整体 = 标准 + 拓展；六条线均为实线、以颜色区分；按天时日期刻度全量斜排（-45°、9px），按月横排采样；悬停数据点看刻度和数值。'
      ]
    },
    {
      page: 'teachReachDetail.html', portal: '管理端', module: '教学达成详情 · 教学拓展', target: '#main .card.pad[data-ds="reachExt"] .kpis', kind: 'rule',
      title: '教学拓展怎么算', prd: '§3.4 教学拓展', open: 'teachReachDetail.html?tab=ext&u=ACC-SUPER&p=admin&pn=1',
      items: [
        '拓展 = 已教 − 标准：老师已发布任务的技能 / 知识点中，不在课程计划标准内的部分，按 id 比对（标准集 = stdSkillMap / courseKps）。',
        '时间范围按任务发布时间（publish.at）过滤，只统计该区间内发布过的任务带来的拓展；无 at 的历史数据视为在范围内。教师 / 课程筛选只过滤表格行，统计卡仍为当前时间范围全量。',
        '每条拓展项一行；来源课程、来源老师按（课程, 老师）组合去重后用「、」并列，同一课程被多位老师教过时课程名会重复出现。',
        '拓展计入达成率的分子和分母（分母 = 拓展项下发数 × 学生数），不计入覆盖率。'
      ]
    },
    {
      page: 'teachReachDetail.html', portal: '管理端', module: '教学达成详情 · 教师达成', target: '#main .card.pad[data-ds="reachTeacher"] .kpis', kind: 'rule',
      title: '教师达成的算法', prd: '§3.6 教师达成', open: 'teachReachDetail.html?tab=teacher&u=ACC-SUPER&p=admin&pn=1',
      items: [
        '本页只有时间范围筛选（专业筛选已去掉）；顶部 3 张卡：教师数 / 技能达成率 / 知识点掌握率。',
        '表头 8 列：教师 / 课程计划数 / 技能应达成人次 / 技能达成人次 / 技能达成率 / 知识点应掌握人次 / 知识点掌握人次 / 知识点掌握率；两组结构相同，单位均为「人次」，列名带主语是为了区分技能与知识点。',
        '技能组：技能应达成人次 = 该教师各计划下发技能项 × 学生数之和；技能达成率 = 技能达成人次 / 技能应达成人次。知识点组：知识点应掌握人次 = 各计划下发知识点项 × 学生数之和（kpsAgg 按「计划 × 学生」），知识点掌握人次 = 其中最近一次评价为掌握的人次。两组均按「未评价算未达成」，分子分母都含拓展项。',
        '判定口径不同：技能是同一学生同一技能任一次达成就永久达成（后续「需改进」不推翻）；知识点取该计划内最近一次评价。',
        '评价进度类指标（已评价人次 / 评价完成率）已从本页去掉，评价进度看课程达成页或数据概览的漏斗。',
        '列表只含产生过课堂评价的教师，从未评价的教师不补 0 行；需要「0 评价教师」提醒时另做。'
      ]
    },
    /* 能力测评B（2026-12-15）：学生端岗位能力测评 */
    {
      page: 'student-assess-b.html', portal: '学生端', module: '能力测评B · 评价模式', target: '.mode-tabs',
      status: 'done', prio: 'P0', open: 'student-assess-b.html?u=ACC-STU&pn=1',
      note: '「老师评价」是默认口径：只按老师确认过的技能评价换算能力等级，学生自评不参与；「我的自评（参考）」是本人在 L0–L3 里自评，只存本地、仅作参考，不写回老师评价，也不影响顶部统计和岗位卡片。'
    },
    {
      page: 'student-assess-b.html', portal: '学生端', module: '能力测评B · 顶部四格', target: '.sa-stats', kind: 'rule',
      title: '顶部四格怎么算', prd: 'PRD 能力测评（章节待补）', open: 'student-assess-b.html?u=ACC-STU&pn=1',
      items: [
        '能力项 = 本专业全部对口岗位（导游 / 旅游团队领队 / 景区讲解员 / 旅游计调）要求的能力项去重后的总数，当前演示数据为 21 项。',
        '有老师评价 / 已自评 = 其中已经能得出等级的能力项数量；已达标 = 等级不低于该能力项在岗位要求里的目标等级。',
        '达成率 = 已达标 ÷ 全部能力项，四舍五入取整；切换岗位、切换评价模式都会重算，但顶部始终是全部对口岗位的总口径，不随 02 区所选岗位收窄。'
      ]
    },
    {
      page: 'student-assess-b.html', portal: '学生端', module: '能力测评B · 岗位卡片', target: '#sa-steps', kind: 'rule',
      title: '岗位卡片怎么算', open: 'student-assess-b.html?u=ACC-STU&pn=1',
      items: [
        '每张卡显示「已达标 N / M 项能力」：M = 该岗位要求的能力项数，N = 其中当前等级达到岗位要求的数量；进度条长度 = N / M。',
        '老师评价模式按老师确认的技能评价判定，我的自评模式按本人自评判定；同一项能力只评一次、各岗位共用，所以切岗位不会丢评价。',
        '点击卡片只切换 02 区的能力清单与右侧图谱，不改变顶部四格的口径。'
      ]
    },
    {
      page: 'student-assess-b.html', portal: '学生端', module: '能力测评B · 能力项与支撑技能', target: '#sa-self', where: 'append', kind: 'rule',
      title: '能力等级怎么来、还差几项技能', prd: 'PRD 能力测评（章节待补）', open: 'student-assess-b.html?u=ACC-STU&pn=1',
      items: [
        '能力等级只看支撑技能：老师评价模式下，直接支撑技能达标后按其映射等级换算，取已达标里最高的一个；某项能力只有部分支撑技能时，必须全部达标才换算，取这些技能映射等级里最低的。',
        '技能达标 ≠ 能力达标：换算出的等级低于岗位要求时，能力仍显示「未达标」，卡片上同时给「当前 Lx / 目标 Ly」两枚等级。',
        '「还差 N 项技能」= 这项能力的全部支撑技能中，还没有老师评价或评价未通过的数量，与右侧建议卡首条数字一致。',
        '支撑技能三态：已达标（绿）/ 未达标（红，老师评过但判为需改进）/ —（灰，还没有老师评价；课程未开课、任务未提交、已提交待评都归到这里，具体原因看悬停）。',
        '自评模式不展示支撑技能区，只保留 L0–L3 自评按钮；同一项能力被多个岗位要求时，标题行右侧会直接列出其他岗位及其要求等级。'
      ]
    },
    {
      page: 'student-assess-b.html', portal: '学生端', module: '能力测评B · 右侧面板', target: '.side-tabs', where: 'append', kind: 'rule',
      title: '右侧三个页签怎么读', prd: 'PRD 能力测评（章节待补）', open: 'student-assess-b.html?u=ACC-STU&pn=1',
      items: [
        '能力图谱：按当前岗位要求的能力项画雷达图，实线为当前等级、虚线为目标等级；该岗位要求少于 3 项时不画图，改给文字提示。',
        '结论与建议：先给达标汇总与相对强项；已有等级但未达标的能力出详细建议卡（目标水平 / 支撑技能 / 学习建议 / 需补学知识点 / 学习资源），暂无等级的能力用同一套卡放在「待补齐」下，卡内首条就是「还差 N 项技能」。',
        '建议卡里「去哪里补」按优先级给：本学期有可提交任务 → 直接给任务入口；课程已开但没有任务 → 只给本学期在学课次；课程未开课 → 只给相关课程与知识点自学，不给虚假的任务入口。',
        '拓展收获：老师下发任务里关联的、但不属于课程标准体系的技能与知识点，只作展示，不参与能力达标计算。'
      ]
    },
    {
      page: 'student-tasks.html', portal: '学生端', module: '我的任务', target: '.tk-h h2', where: 'append',
      status: 'design', prio: 'P1', open: 'student-tasks.html?u=ACC-STU&pn=1',
      note: '整个模块处于设计阶段：任务列表的分组、状态与操作口径仅示意，多次发布展开、提交与评价结果的展示方式待 PRD 评审后确定，暂不进入开发排期。'
    },
    {
      page: 'student-schedule.html', portal: '学生端', module: '我的课表', target: '.crumb', where: 'append',
      status: 'design', prio: 'P1', open: 'student-schedule.html?u=ACC-STU&pn=1',
      note: '整个模块处于设计阶段：按周、按节次展示本人课次仅为示意，课次数据来源、未发布课次是否可见、点击跳转口径待 PRD 评审后确定，暂不进入开发排期。'
    },
    {
      page: 'student-resources.html', portal: '学生端', module: '我的学习资源', target: '.crumb', where: 'append',
      status: 'design', prio: 'P1', open: 'student-resources.html?u=ACC-STU&pn=1',
      note: '整个模块处于设计阶段：资源的汇总口径、已学/未学标记与筛选方式仅示意，与成长中心资源统计的关系待 PRD 评审后确定，暂不进入开发排期。'
    },
    {
      page: 'student.html', portal: '学生端', module: '我的信息', target: '.pt-t', where: 'append',
      status: 'design', prio: 'P1', open: 'student.html?u=ACC-STU&pn=1',
      note: '整个模块处于设计阶段：本人信息与作业列表的字段、结构仅示意，可修改范围与信息口径待 PRD 评审后确定，暂不进入开发排期。'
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
  // 单页多 tab 页面（teacher-tasks.html）按 URL 的 t 参数区分当前 tab，
  // 与页面内 VIEW 取值保持一致：courses/tt/eval/res 之外均视为 home（课堂首页）。
  function currentTab() {
    if (file() !== 'teacher-tasks.html') return null;
    var t = new URLSearchParams(location.search).get('t');
    return ['courses', 'tt', 'eval', 'res'].indexOf(t) >= 0 ? t : 'home';
  }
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
      if (n.tab && n.tab !== currentTab()) return;   // 单页多 tab：仅在归属 tab 注入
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
