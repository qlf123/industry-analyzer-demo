/* 互动课堂 · 第一种情况：讲台放映 + Gen Office Web 接入（2026-12-25）
   只写 classroom.lecture.v1；课次/资源/学生名单只读 teacherDemo.v1（复用 CL.info 的只读口径，不触发迁移写入）。
   放映型资源沿用 CL.pages 的示意页；课件 / 在线 HTML 可点击交互展示接入 Gen Office Web，在新标签页打开，
   本原型只提供点击入口，不在当前页完成交互；genBase / genUrl 可配置真实接入地址。
   同步靠 localStorage 的 storage 事件（同浏览器标签演示），真实实时通道不在本期。 */
(function (root) {
  'use strict';
  var KEY = 'classroom.lecture.v1';
  function CL() { return root.CL; }
  function now() {
    var d = new Date(), p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function on(fn) { root.addEventListener('storage', function (e) { if (e.key === KEY) fn(load()); }); }
  function commit(fn) { var s = load(); if (!s) return null; fn(s); save(s); return s; }

  /* Gen Office Web 接入口：配置真实地址后，点击入口直接在新标签页打开 Gen Office Web；
     未配置时落到接入说明页 classroom-interactive.html（同样是新标签页），便于原型演示。 */
  var GO_KEY = 'genOffice.baseUrl';
  function genBase() { try { return (localStorage.getItem(GO_KEY) || '').trim(); } catch (e) { return ''; } }
  function setGenBase(url) { try { url = (url || '').trim(); if (url) localStorage.setItem(GO_KEY, url); else localStorage.removeItem(GO_KEY); } catch (e) {} }
  function genConfigured() { return !!genBase(); }
  function genUrl(s) {
    var q = 'course=' + encodeURIComponent(s.courseId || '') +
      '&lesson=' + encodeURIComponent(s.lessonName || '') +
      '&topic=' + encodeURIComponent(topic(s).title) +
      '&go=1';
    var base = genBase();
    if (base) return base + (base.indexOf('?') >= 0 ? '&' : '?') + q;
    return 'classroom-interactive.html?' + q;
  }

  function lessonOpts() {
    var S = CL().readDemo(), out = [];
    (S.courses || []).forEach(function (c) {
      if (c.disabled || (c.resIds || []).length === 0) return;
      var p = (S.plans || []).filter(function (x) { return x.id === c.planId; })[0] || {};
      out.push({ id: c.id, label: (p.course || c.name) + ' · ' + c.name });
    });
    return out;
  }

  /* 按本次课主题匹配的「在线 HTML 互动展示」内容：情境决策 + 知识点卡。
     选项文案与点评贴合项目里真实的提交/评价数据，便于老师在大屏上讲评。 */
  var TOPICS = [
    {
      id: 'receive', match: /客户咨询|接待|需求挖掘|咨询与接待/, title: '客户咨询与接待 · 情境决策',
      sub: '门店接待情境：点击一个处理方式，看它会带来什么',
      scenes: [
        { t: '情境一 · 客户进门只说「随便看看」', desc: '一位客户在门店犹豫，只说想了解周边游，没提预算和出行时间。', opts: [
          { t: '用开放式提问确认人数、时间、预算与偏好', ok: true, why: '先明确需求再推荐，是接待流程的第一步，后续方案才有依据。' },
          { t: '直接把店里最热门的两条线路报给她', ok: false, why: '没问清需求就推荐容易错配；现有提交里「只写推荐结果、没记录客户需求」正是典型失分点。' },
          { t: '先不问，等客户自己提问题', ok: false, why: '被动等待会漏掉关键信息，接待记录也不完整。' }
        ] },
        { t: '情境二 · 客户说「预算 3000，国庆想去海边」', desc: '三口之家，孩子 8 岁，希望国庆出行、偏海滨。', opts: [
          { t: '复述并确认孩子年龄与住宿要求，给两条海滨线路说明差别', ok: true, why: '复述确认关键信息，再给可比较的选项，符合需求挖掘与方案说明。' },
          { t: '只报一条最便宜的海岛三日游', ok: false, why: '单一方案无法比较，也没回应「三口之家 / 孩子年龄」这类隐含需求。' },
          { t: '先答应下来，回头再查线路', ok: false, why: '现场没形成接待记录与约定，回访缺少依据。' }
        ] },
        { t: '情境三 · 客户说「再考虑一下」', desc: '介绍完线路，客户没有当场决定。', opts: [
          { t: '记录诉求与顾虑，约定第二天回访', ok: true, why: '形成闭环：需求有记录、跟进有时间点，是接待流程的收尾动作。' },
          { t: '反复强调优惠催促下单', ok: false, why: '施压式推销忽略客户顾虑，也不产生可用的接待记录。' },
          { t: '不再跟进，等客户自己回来', ok: false, why: '线索流失，前面的需求挖掘没有转化为后续服务。' }
        ] }
      ],
      cards: [
        { t: '接待流程四步', points: ['问候与建立信任', '开放式提问挖掘需求', '方案说明与比较', '记录诉求并约定回访'] },
        { t: '常见失分点', points: ['只写推荐结果，缺需求询问过程', '没有记录人数、预算、时间', '方案单一、缺少差别说明'] }
      ]
    },
    {
      id: 'route', match: /线路|行程|资源整合|成本|三日游|一日游|规划/,
      title: '旅行线路规划与资源整合 · 情境决策', sub: '线路设计情境：点击一个做法，看报价与节奏会出什么问题',
      scenes: [
        { t: '情境一 · 客户要「古城文化三日游，人均 980」', desc: '行程已排好，需要向客户说明这个报价。', opts: [
          { t: '把报价拆成交通、住宿、门票、餐饮、导服并说明构成', ok: true, why: '成本明细是报价的依据；现有评价里「报价只给总价，没列成本明细」是高频需改进项。' },
          { t: '只报人均 980 的总价', ok: false, why: '客户无法判断贵在哪，后续调整与比价都没有依据。' },
          { t: '按经验估一个数，细节课后补', ok: false, why: '现场讲不清成本构成，方案可信度下降。' }
        ] },
        { t: '情境二 · 三天要塞进六个景点', desc: '客户想把古城墙、博物馆、非遗工坊、湿地公园等都排进去。', opts: [
          { t: '按主题分日，控制车程与体力，留自由活动时间', ok: true, why: '主题清楚、节奏合理，是线路设计的基本要求。' },
          { t: '把全部景点排进第一天，后两天轻松些', ok: false, why: '单日强度过高、体验差，也缺少每日主题。' },
          { t: '照搬网上热门行程，不改', ok: false, why: '没有结合客群与本地资源，资源整合无从体现。' }
        ] },
        { t: '情境三 · 客户问「淡季会不会便宜」', desc: '方案要覆盖不同出行时间。', opts: [
          { t: '标注淡旺季价格差异并给出备选资源', ok: true, why: '体现资源整合与淡旺季差异意识，评价里常被点名提醒。' },
          { t: '全年一套报价，不区分', ok: false, why: '忽略淡旺季差异，报价容易失准。' },
          { t: '让客户自己查价格', ok: false, why: '没有把资源与价格口径讲清，方案不完整。' }
        ] }
      ],
      cards: [
        { t: '成本核算清单', points: ['交通 / 住宿 / 门票 / 餐饮 / 导服', '人均成本 → 报价构成', '淡旺季与备选资源'] },
        { t: '线路设计要点', points: ['每日一个主题，节奏合理', '控制车程与体力', '资源可落地、可替换'] }
      ]
    },
    {
      id: 'promo', match: /策划方案|呈现|推广|营销|推介/,
      title: '策划方案呈现与营销推广 · 情境决策', sub: '方案呈现情境：点击一个讲法，看卖点有没有讲到位',
      scenes: [
        { t: '情境一 · 面向谁讲这份方案', desc: '同一份线路策划，要给客户和给渠道方各讲一遍。', opts: [
          { t: '先分清对象，客户讲体验与价格、渠道讲组合与分成', ok: true, why: '呈现对象决定内容重点，是方案呈现的第一步。' },
          { t: '一套 PPT 讲到底，不区分对象', ok: false, why: '重点错位，客户听不懂、渠道看不到收益。' },
          { t: '只讲线路本身，不讲对象和卖点', ok: false, why: '缺少提炼，方案变成行程罗列。' }
        ] },
        { t: '情境二 · 提炼一句话卖点', desc: '「青春山海周末游」周六徒步、周日灯塔返程，人均 328 元。', opts: [
          { t: '提炼「周末两天、山海兼顾、300 元档」并说明适配人群', ok: true, why: '卖点可复述、可比较，也点明目标客群。' },
          { t: '把两天的安排逐条念一遍', ok: false, why: '没有提炼，听众抓不住差异。' },
          { t: '只强调便宜', ok: false, why: '单一价格维度，缺少主题与体验支撑。' }
        ] },
        { t: '情境三 · 选推广渠道', desc: '面向大学生的周末短途产品。', opts: [
          { t: '按客群选校园社群 / 社团渠道并给出触达理由', ok: true, why: '渠道与目标客群匹配，推广才有效。' },
          { t: '所有渠道都投一遍', ok: false, why: '没有取舍，成本与触达效率都讲不清。' },
          { t: '沿用上次的老渠道', ok: false, why: '未针对本次产品与客群做判断。' }
        ] }
      ],
      cards: [
        { t: '方案呈现结构', points: ['对象与场景', '一句话卖点', '行程 / 价格依据', '推广渠道与理由'] },
        { t: '推广要点', points: ['客群 → 渠道 → 触达理由', '卖点可复述、可比较', '避免只堆行程或只讲低价'] }
      ]
    },
    {
      id: 'theme', match: /需求分析|主题定位|客户需求|行程主题/,
      title: '客户需求分析与行程主题定位 · 情境决策', sub: '需求定位情境：点击一个判断，看主题有没有跑偏',
      scenes: [
        { t: '情境一 · 先收集哪些信息', desc: '客户只说想做一次「不一样的团队出行」。', opts: [
          { t: '先问人数构成、出行目的、预算与禁忌，再谈主题', ok: true, why: '需求维度先齐，主题定位才有依据。' },
          { t: '直接定一个热门研学主题', ok: false, why: '先定主题再套需求，容易与客群错配。' },
          { t: '只按预算高低选主题', ok: false, why: '单维度判断，忽略目的与人群特征。' }
        ] },
        { t: '情境二 · 把需求变成一个主题', desc: '一群大学生，周末、预算有限、喜欢拍照与户外。', opts: [
          { t: '定位「山海打卡周末游」，用徒步与灯塔串联', ok: true, why: '主题从需求推导而来，行程与客群一致。' },
          { t: '定位「高端疗养度假」', ok: false, why: '与预算、年龄、偏好明显冲突。' },
          { t: '不做主题，把景点列成清单', ok: false, why: '缺少定位，方案没有主线。' }
        ] },
        { t: '情境三 · 怎么验证主题', desc: '主题想好后，要不要跟客户确认。', opts: [
          { t: '用一句话主题 + 两日梗概向客户复述确认', ok: true, why: '低成本验证，避免后面全盘返工。' },
          { t: '直接做完完整方案再给客户看', ok: false, why: '验证太晚，方向错了返工成本高。' },
          { t: '不确认，按自己判断推进', ok: false, why: '需求与主题之间缺少对齐环节。' }
        ] }
      ],
      cards: [
        { t: '需求分析维度', points: ['人数与构成', '出行目的', '预算与时间', '偏好与禁忌'] },
        { t: '主题定位要点', points: ['主题由需求推导', '一句话可复述', '先梗概确认再展开'] }
      ]
    },
    {
      id: 'guide', match: /导览|讲解|导游业务|突发事件|应急|处置|投诉|中暑/,
      title: '导览讲解与应急处置 · 情境决策', sub: '带团现场情境：点击一个处置，看流程是否规范',
      scenes: [
        { t: '情境一 · 亲子团讲解节奏', desc: '古城墙导览，团里有不少小朋友。', opts: [
          { t: '按服务流程讲，放慢节奏并加入现场互动设计', ok: true, why: '流程规范 + 亲子调整 + 互动设计，是评价里的优秀项。' },
          { t: '按成人团语速一次讲完', ok: false, why: '节奏过快、缺少互动，亲子团体验差。' },
          { t: '跳过顺序，想到哪讲到哪', ok: false, why: '讲解顺序跳跃，需按服务流程重新梳理。' }
        ] },
        { t: '情境二 · 游客中暑', desc: '正午户外，一位游客头晕、出汗、面色潮红。', opts: [
          { t: '移到阴凉处、补淡盐水、冷敷降温，严重时拨 120 并报告旅行社', ok: true, why: '现场处置 + 上报流程完整，与优秀提交一致。' },
          { t: '直接送医院，其他不管', ok: false, why: '缺少现场处置与报告环节。' },
          { t: '让游客自己休息一下', ok: false, why: '没有判断与处置，风险不可控。' }
        ] },
        { t: '情境三 · 游客现场投诉', desc: '游客对住宿标准不满，情绪激动。', opts: [
          { t: '先倾听安抚、记录诉求，在授权内提出补偿方案', ok: true, why: '步骤与话术到位，处置预案可落地。' },
          { t: '让游客去找旅行社', ok: false, why: '推诿，缺少现场处置与沟通过程。' },
          { t: '马上答应全额退款', ok: false, why: '超出授权，也没有记录诉求。' }
        ] }
      ],
      cards: [
        { t: '讲解规范', points: ['按服务流程组织', '节奏与客群匹配', '设计现场互动'] },
        { t: '应急处置流程', points: ['先现场处置', '必要时求助与上报', '倾听、记录、授权内解决'] }
      ]
    },
    {
      id: 'sale', match: /产品推荐|销售|话术|异议/,
      title: '旅行社产品推荐与销售 · 情境决策', sub: '推荐情境：点击一个话术，看有没有说到点上',
      scenes: [
        { t: '情境一 · 客户没说清要什么', desc: '客户进店问「有什么适合全家人的」。', opts: [
          { t: '先问人数、时间与偏好，再匹配两条产品', ok: true, why: '需求先行、产品可比，推荐有依据。' },
          { t: '把利润最高的产品先推', ok: false, why: '以产品而非需求为起点，匹配度低。' },
          { t: '把所有产品 brochure 都给客户', ok: false, why: '没有筛选与说明，客户无法决策。' }
        ] },
        { t: '情境二 · 客户说「别家更便宜」', desc: '客户拿着别家报价来比较。', opts: [
          { t: '拆开比较包含项与保障，说明差别而非直接降价', ok: true, why: '把比较维度讲清，是异议处理的关键。' },
          { t: '立刻降价留住客户', ok: false, why: '未说明价值差异，也压缩了利润口径。' },
          { t: '说别家不正规', ok: false, why: '贬低同行，没有回应客户真实关切。' }
        ] },
        { t: '情境三 · 收尾', desc: '客户基本认可，但还没定。', opts: [
          { t: '确认出行细节并约定回访时间', ok: true, why: '形成跟进闭环，销售话术落到行动。' },
          { t: '等客户自己联系', ok: false, why: '线索流失，缺少跟进动作。' },
          { t: '反复催单', ok: false, why: '施压，忽略客户决策节奏。' }
        ] }
      ],
      cards: [
        { t: '推荐逻辑', points: ['需求 → 匹配 → 比较', '讲清包含项与差别', '落到回访动作'] },
        { t: '话术要点', points: ['用具体例子说明', '不贬低同行', '异议先回应再解释'] }
      ]
    }
  ];

  function generic(inf) {
    var kws = ((inf && inf.resources || []).map(function (f) { return f.knowledge || ''; }).join(' › ') || '本课技能').split(' › ').filter(Boolean);
    var k1 = kws[0] || '核心概念', k2 = kws[1] || '关键步骤';
    return {
      id: 'generic', title: (inf && inf.lessonName || '本课') + ' · 情境决策', sub: '结合本课知识点，点击一个处理方式看讲评',
      scenes: [
        { t: '情境一 · 接到任务先做什么', desc: '围绕「' + k1 + '」，老师给出一个真实工作情境。', opts: [
          { t: '先确认目标与关键信息，再按流程推进', ok: true, why: '明确目标与信息是' + k1 + '的第一步。' },
          { t: '直接按以往经验开始执行', ok: false, why: '跳过确认环节，容易漏关键信息。' },
          { t: '等老师给出完整答案后再动手', ok: false, why: '缺少独立判断，无法检验掌握情况。' }
        ] },
        { t: '情境二 · 关键步骤怎么走', desc: '进入「' + k2 + '」环节，出现一个常见误区。', opts: [
          { t: '按步骤完成一次完整演练并说明依据', ok: true, why: '步骤完整、依据清楚，符合' + k2 + '的要求。' },
          { t: '只做最熟悉的那一步', ok: false, why: '流程不完整，常见误区没被处理。' },
          { t: '照抄教材结论，不结合情境', ok: false, why: '没有迁移到具体工作情境。' }
        ] },
        { t: '情境三 · 讲评与小结', desc: '完成后要向全班说明做法。', opts: [
          { t: '说清' + k1 + '与' + k2 + '的关系，并指出注意点', ok: true, why: '把知识点串成结构，便于迁移。' },
          { t: '只报结果', ok: false, why: '缺少过程与依据，讲评没有信息量。' },
          { t: '跳过讲评直接下课', ok: false, why: '课堂缺少小结，掌握情况无法检验。' }
        ] }
      ],
      cards: [
        { t: '本课知识点', points: kws.slice(0, 4) },
        { t: '讲评关注点', points: ['目标与关键信息', '步骤与依据', '常见误区与注意点'] }
      ]
    };
  }

  function topicFor(inf) {
    if (!inf) return generic(null);
    // 分层匹配：课次名最贴切本次课主题 → 课程名 / 资源包名 → 知识点串兜底，避免技能名或包名里的词把主题带偏
    var layers = [
      inf.lessonName || '',
      [inf.courseName, (inf.resources || []).map(function (f) { return f.resName || ''; }).join(' ')].join(' '),
      (inf.resources || []).map(function (f) { return f.knowledge || ''; }).join(' ')
    ];
    for (var l = 0; l < layers.length; l++) {
      for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].match.test(layers[l])) return TOPICS[i];
    }
    return generic(inf);
  }
  function topic(s) {
    if (!s) return generic(null);
    return topicFor({ lessonName: s.lessonName, courseName: s.courseName, resources: s.resources });
  }
  function record(s, type, who, text) {
    s.records = s.records || [];
    s.records.unshift({ at: now(), type: type, who: who || '', text: text || '' });
    if (s.records.length > 80) s.records.length = 80;
  }

  function seed(courseId) {
    var inf = CL().info(courseId);
    if (!inf) return null;
    var first = inf.resources.filter(function (f) { return f.type !== '情景互动游戏'; })[0] || inf.resources[0] || null;
    var s = {
      v: 1, courseId: courseId, courseName: inf.courseName, lessonName: inf.lessonName,
      className: inf.className, teacher: inf.teacher, start: inf.start, end: inf.end,
      live: true, startedAt: now(), resources: inf.resources, students: inf.students,
      mode: 'slides', fileId: first ? first.fileId : null, page: 1, records: []
    };
    record(s, '开始上课', inf.teacher, '进入讲台放映：' + inf.courseName + ' · ' + inf.lessonName);
    save(s);
    return s;
  }

  root.LEC = {
    KEY: KEY, now: now, load: load, save: save, clear: clear, on: on, commit: commit,
    lessonOpts: lessonOpts, topicFor: topicFor, topic: topic,
    genBase: genBase, setGenBase: setGenBase, genConfigured: genConfigured, genUrl: genUrl,
    record: record, seed: seed, TOPICS: TOPICS
  };
})(window);
