/* 互动课堂原型（2026-12-25）：教师端控制台 / 公共屏 / 学生端接收端共用的一份课堂会话态。
   只写 classroom.live.v1，不写 teacherDemo.v1 与 permission-demo-state（不影响现有任务链路）。
   双端同步靠 localStorage 的 storage 事件（同浏览器双标签演示），真实实时通道不在本期。 */
(function (root) {
  'use strict';
  var KEY = 'classroom.live.v1';
  var DEMO_KEY = 'teacherDemo.v1';

  function now() {
    var d = new Date(), p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function readDemo() {
    try { return JSON.parse(localStorage.getItem(DEMO_KEY) || 'null') || {}; } catch (e) { return {}; }
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function on(fn) {
    root.addEventListener('storage', function (e) { if (e.key === KEY) fn(load()); });
  }
  function find(arr, id) { return (arr || []).filter(function (x) { return x.id === id; })[0]; }

  /* 课次信息：只读演示数据，不调用 TK.load()（避免触发迁移写入） */
  function info(courseId) {
    var S = readDemo(), c = find(S.courses, courseId);
    if (!c) return null;
    var p = find(S.plans, c.planId) || {};
    var cids = (c.classIds || []).length ? c.classIds : (p.classIds || []);
    var cls = (S.classes || []).filter(function (x) { return cids.indexOf(x.id) >= 0; });
    var students = [];
    cls.forEach(function (x) { (x.students || []).forEach(function (n) { if (students.indexOf(n) < 0) students.push(n); }); });
    var res = [];
    (c.resIds || []).forEach(function (rid) {
      var r = find(S.resources, rid);
      if (!r) return;
      (r.files || []).forEach(function (f) {
        if (['课件', '图片', '视频', '情景互动游戏'].indexOf(f.type) < 0) return;
        res.push({ fileId: f.id, resId: r.id, resName: r.name, knowledge: r.knowledge || '', type: f.type, name: f.name, size: f.size });
      });
    });
    return {
      courseId: c.id, lessonName: c.name, courseName: p.course || c.name, planId: c.planId,
      className: cls.map(function (x) { return x.name; }).join('、'),
      start: c.start, end: c.end, students: students, resources: res,
      teacher: p.teacher || '李老师'
    };
  }

  /* 讲授型资源：原型不解析文件，按资源标注生成 4 页示意内容（三端共用同一份） */
  function pages(file, inf) {
    if (!file) return [];
    var base = (file.resName || '').replace('备课资源包', '').replace(/^《|》$/g, '') || (inf && inf.lessonName) || '本课';
    var kws = (file.knowledge || '').split(' › ').filter(Boolean);
    if (file.type === '情景互动游戏') {
      return [
        { t: base + ' · 情境任务', lines: ['结合本课情境，读题后选出最合适的处理方式', '先独立思考，再提交你的选择', '老师会实时看到全班的作答分布'], tag: '互动资源' },
        { t: '情境说明', lines: [((inf && inf.courseName) || '本课') + ' · ' + ((inf && inf.lessonName) || ''), '围绕「' + (kws[0] || '本课技能') + '」展开', '完成后可继续听讲或提出疑问'], tag: '互动资源' }
      ];
    }
    var k1 = kws[0] || '核心概念', k2 = kws[1] || '关键步骤';
    return [
      { t: base, lines: [(inf ? inf.courseName + ' · ' + inf.lessonName : '本课内容'), '本课目标：理解' + k1 + '，能完成' + k2, '课堂资源：' + file.name], tag: file.type },
      { t: '一、' + k1, lines: ['先看一个真实工作情境，明确要解决的问题', '把' + k1 + '拆成可执行的几个动作', '对照教材与备课资料确认关键口径'], tag: file.type },
      { t: '二、' + k2, lines: ['按步骤完成一次完整演练', '注意常见误区与易漏环节', '有疑问可举手标记「没听懂」'], tag: file.type },
      { t: '三、课堂小结', lines: [k1 + '与' + k2 + '的关系', '下课前完成随堂互动，检验掌握情况', '课后仍按原有任务提交与评价'], tag: file.type }
    ];
  }

  /* 从「情景互动游戏」资源生成一道随堂题 */
  function quizFor(file, inf) {
    var base = ((file && file.resName) || '').replace('备课资源包', '').replace(/^《|》$/g, '') || '本课情境';
    var kws = ((file && file.knowledge) || '').split(' › ').filter(Boolean);
    return {
      id: 'Q-' + (file ? file.fileId : '1'),
      q: '在「' + base + '」情境中，处理' + (kws[0] || '这一步') + '时最先应该做什么？',
      opts: ['先确认目标与关键信息，再按流程推进', '直接按以往经验开始执行', '等老师给出完整答案后再动手'],
      on: true, answers: {}, at: now()
    };
  }

  function record(s, type, who, text) {
    s.records = s.records || [];
    s.records.unshift({ at: now(), type: type, who: who || '', text: text || '' });
    if (s.records.length > 80) s.records.length = 80;
  }

  function seed(courseId) {
    var inf = info(courseId);
    if (!inf) return null;
    var first = inf.resources.filter(function (f) { return f.type !== '情景互动游戏'; })[0] || inf.resources[0] || null;
    var s = {
      v: 1, courseId: courseId, courseName: inf.courseName, lessonName: inf.lessonName,
      className: inf.className, teacher: inf.teacher, start: inf.start, end: inf.end,
      live: true, startedAt: now(), resources: inf.resources, students: inf.students,
      fileId: first ? first.fileId : null, page: 1,
      quiz: null, hands: {}, records: []
    };
    record(s, '开始上课', inf.teacher, '进入课堂：' + inf.courseName + ' · ' + inf.lessonName);
    save(s);
    return s;
  }

  function file(s, id) {
    return (s && s.resources || []).filter(function (f) { return f.fileId === (id || (s && s.fileId)); })[0] || null;
  }
  function pageCount(s) { return pages(file(s), s).length || 1; }
  function page(s) {
    var ps = pages(file(s), s), i = Math.max(1, Math.min((s && s.page) || 1, ps.length));
    return ps[i - 1] || null;
  }
  function answerCount(s) { return Object.keys((s && s.quiz && s.quiz.answers) || {}).length; }
  function handList(s) { return Object.keys((s && s.hands) || {}).filter(function (k) { return s.hands[k]; }); }

  root.CL = {
    KEY: KEY, DEMO_KEY: DEMO_KEY, now: now, load: load, save: save, clear: clear, on: on,
    info: info, pages: pages, quizFor: quizFor, record: record, seed: seed,
    file: file, pageCount: pageCount, page: page, answerCount: answerCount, handList: handList,
    readDemo: readDemo
  };
})(window);
