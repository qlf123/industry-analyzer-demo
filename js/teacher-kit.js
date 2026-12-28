/* 教师端业务页共用：mock 数据（本机存储，三个页面共享）+ 抽屉 / 弹窗 / 表单 / 轻提示
   知识体系取自 assess-data.js，页面需先引入它 */
(function (root) {
  'use strict';
  var KEY = 'teacherDemo.v1';

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmt(d, withTime) {
    d = d instanceof Date ? d : new Date(d);
    var s = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    return withTime === false ? s : s + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  // 今天发生的事：把 0:00–24:00 按比例压到「现在之前」，保证不会出现未来时间且先后顺序不变
  function today(h, m) { var d = new Date(), now = d.getHours() * 60 + d.getMinutes(), t = Math.floor((h * 60 + (m || 0)) * Math.max(now - 5, 0) / 1440); d.setHours(Math.floor(t / 60), t % 60, 0, 0); return fmt(d); }
  function hoursLater(n) { var d = new Date(Date.now() + n * 3600e3); d.setMinutes(0, 0, 0); return fmt(d); }
  function daysAgo(n, h, m) { var d = new Date(); d.setDate(d.getDate() - n); d.setHours(h || 9, m || 0, 0, 0); return fmt(d); }
  function uid(p) { return (p || 'X') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ── 知识体系（导游专业，来自 assess-data.js）：课程 › 任务 › 技能，以及已确认的能力—技能映射 ── */
  var KN = null;
  function kn() {
    if (KN) return KN;
    var A = root.ASSESS_DATA || { knowledge: {}, mappings: {}, graph: { abilities: [] }, confirmedStatuses: [], countedTypes: [] };
    KN = { course: {}, task: {}, skill: {}, abl: {}, map: {}, customKp: {} };
    ((A.knowledge['MAJOR-GUIDE'] || {}).courses || []).forEach(function (c) {
      KN.course[c.id] = c;
      c.tasks.forEach(function (t) { t.courseId = c.id; KN.task[t.id] = t; t.skills.forEach(function (x) { x.taskId = t.id; KN.skill[x.id] = x; }); });
    });
    A.graph.abilities.forEach(function (x) { KN.abl[x.id] = x; });
    (A.mappings['MAJOR-GUIDE'] || []).forEach(function (m) {
      if (A.confirmedStatuses.indexOf(m.status) >= 0 && A.countedTypes.indexOf(m.type) >= 0) (KN.map[m.skill] = KN.map[m.skill] || []).push(m);
    });
    return KN;
  }
  function skillName(id) { var x = kn().skill[id]; return x ? x.name : id; }
  /* 知识点维度（2026-11-19 两维独立）：技能、知识点是两个正交的统计维度，知识点不按「挂在哪个技能下」推导。
     课程匹配的知识点全集 = 课程计划关联知识体系里所有技能下的知识点平铺并集（宿主不体现） */
  function courseKps(st, p) {
    var out = [], seen = {};
    planTasks(st, p).forEach(function (t) { (t.skills || []).forEach(function (x) { (x.kps || []).forEach(function (k) { if (!seen[k.id]) { seen[k.id] = 1; out.push(k); } }); }); });
    return out;
  }
  // 按知识点 id 在知识体系里查详情（发布快照缺失时兜底用）；自定义知识点先查注册表
  function kpById(id) {
    var K = kn(), out = null;
    if (K.customKp && K.customKp[id]) return K.customKp[id];
    Object.keys(K.skill).some(function (sid) { return (K.skill[sid].kps || []).some(function (k) { if (k.id === id) { out = k; return true; } return false; }); });
    return out;
  }
  /* 自定义节点（2026-11-19）：老师在备课资源里可以不选所属课程，从可见知识体系挑技能 / 知识点，
     也可以自己输入名称新增（st.customNodes）。自定义节点注册进 kn() 的运行时索引，但不进任何标准课程树——
     因此 skillName / kpById / 发布快照 / 学情都能解析，stdSkillMap / stdKpMap 判定下自动算「拓展」。 */
  function registerCustomNodes(st) {
    var K = kn(), cn = st && st.customNodes;
    K.customKp = K.customKp || {};
    Object.keys(K.customKp).forEach(function (id) { delete K.customKp[id]; });
    Object.keys(K.skill).forEach(function (id) { if (K.skill[id].custom) delete K.skill[id]; });   // 自定义技能删掉后不残留在运行时索引
    if (!cn) return;
    Object.keys(cn.skill || {}).forEach(function (id) {
      var n = cn.skill[id];
      K.skill[id] = { id: id, name: n.name, custom: 1, kps: [], require: n.name, result: '达到「' + n.name + '」要求' };
    });
    Object.keys(cn.kp || {}).forEach(function (id) {
      var n = cn.kp[id];
      K.customKp[id] = { id: id, name: n.name, type: n.type || '', core: n.core || '', custom: 1 };
    });
  }
  /* 拓展技能 / 拓展知识点（2026-11-19）：备课资源关联出来的技能、知识点可能不属于本课程关联的标准知识体系，
     这类记为拓展——统计时与标准的一起统计、界面上用「拓展」标记区分。判定基准 = 课程关联知识体系树内的技能 / 知识点全集 */
  function stdSkillMap(st, p) { var m = {}; planTasks(st, p).forEach(function (t) { (t.skills || []).forEach(function (x) { m[x.id] = 1; }); }); return m; }
  function stdKpMap(st, p) { var m = {}; planTasks(st, p).forEach(function (t) { (t.skills || []).forEach(function (x) { (x.kps || []).forEach(function (k) { m[k.id] = 1; }); }); }); return m; }
  // 「拓展」小徽标（橙色）：非本课程标准体系的技能 / 知识点用
  function extTag() { return '<span style="font-size:10px;color:#B54708;background:#FFFAEB;border:1px solid #FDB022;border-radius:5px;padding:0 4px;margin-left:5px;white-space:nowrap;line-height:15px;display:inline-block;vertical-align:1px" title="不属于本课程标准知识体系，备课资源关联带出，统计时一并统计、单独标记">拓展</span>'; }
  /* 任务考查的知识点（平铺）：优先发布时的快照 task.kpSnap（新口径为数组；存量按技能存的对象，平铺后按 id 去重），
     再按发布勾选的 kpIds 过滤；无快照的存量任务按 kpIds 查知识体系，连 kpIds 也没有的按技能匹配并集（最老存量） */
  function taskKps(task) {
    if (!task) return [];
    var ids = task.kpIds && task.kpIds.length ? task.kpIds : null, snap = task.kpSnap, flat = [];
    if (snap && typeof snap === 'object') {
      if (Array.isArray(snap)) flat = snap.slice();
      else Object.keys(snap).forEach(function (sid) { (snap[sid] || []).forEach(function (k) { flat.push(k); }); });   // 存量：按技能 sid 存的对象快照
    }
    if (flat.length || ids) {
      var out = [], seen = {};
      flat.forEach(function (k) { if (k && k.id && !seen[k.id] && (!ids || ids.indexOf(k.id) >= 0)) { seen[k.id] = 1; out.push(k); } });
      if (out.length) return out;
      if (ids) { var arr = []; ids.forEach(function (id) { var k = kpById(id); if (k) arr.push(k); }); return arr; }
    }
    return kpsUnion(taskSids(task));
  }
  // 课程匹配的知识点（平铺并集，按 id 去重）——备课资源层配置知识点仍按所选技能匹配带出（宿主不体现）
  function kpsUnion(skillIds) {
    var out = [], seen = {};
    (skillIds || []).forEach(function (sid) { ((kn().skill[sid] || {}).kps || []).forEach(function (k) { if (!seen[k.id]) { seen[k.id] = 1; out.push(k); } }); });
    return out;
  }
  /* 知识点掌握（只用于学情分析和补训，不进证据、不汇总到能力）：
     演示用 AI 标注——按该技能的评价等级和提交内容，标出没体现的知识点；老师确认评价时可改。 */
  function hash(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }
  /* 知识点快照：发布任务时把勾选的考查知识点（名称、类型、核心内容）平铺存进任务（task.kpSnap，按知识点维度、不按技能分组）；
     之后学生作答、AI 初评、老师评价、学情都按快照，知识体系后来改了也不影响已发布的任务。
     没有快照的存量任务按知识体系实时取（再按 kpIds 过滤） */
  function taskSids(task) {
    var out = [];
    ((task && task.skillIds) || []).concat(((task && task.criteria) || []).map(function (x) { return x.sid; })).forEach(function (sid) { if (sid && out.indexOf(sid) < 0) out.push(sid); });
    return out;
  }
  function snapKps(task, ext) {
    // ext：{ kpid: 1 } 拓展知识点表（发布时按课程标准体系判定传入）；存量快照没有 ext 字段，视为标准
    return taskKps(task).map(function (k) { var o = { id: k.id, name: k.name, type: k.type || '', core: k.core || '' }; if (ext && ext[k.id]) o.ext = 1; return o; });
  }
  /* AI 标注知识点（任务级、两维独立）：按 AI 整体等级和提交内容，标出各考查知识点是否体现；老师确认评价时可改。
     allowIds：只在这些知识点里标（一般传 task.kpIds，taskKps 已按它过滤，兼容调用方自选范围） */
  function aiKpMarks(task, grade, student, allowIds) {
    var ks = taskKps(task), out = {};
    if (allowIds && allowIds.length) ks = ks.filter(function (k) { return allowIds.indexOf(k.id) >= 0; });
    ks.forEach(function (k, i) {
      var miss = grade === '需改进' ? (hash(student + k.id) % 2 === 0 || i === 0) : grade === '合格' ? (ks.length > 1 && hash(student + k.id) % 3 === 0) : false;
      out[k.id] = miss ? 'miss' : 'ok';
    });
    return out;
  }
  /* 老师确认评价里的知识点标注（提交级，两维独立）：新数据存 sb.teacher.kpMarks；
     存量评价只有逐技能 items[].kps，按知识点 id 取并集兼容读取。allowIds 有则只保留这些 */
  function kpMarksOf(sub, task, allowIds) {
    var m = null;
    if (sub && sub.teacher) {
      if (sub.teacher.kpMarks && Object.keys(sub.teacher.kpMarks).length) m = Object.assign({}, sub.teacher.kpMarks);
      else { m = {}; ((sub.teacher.items) || []).forEach(function (it) { Object.keys(it.kps || {}).forEach(function (id) { if (m[id] == null) m[id] = it.kps[id]; }); }); }
    }
    if (!m) return {};
    if (!allowIds || !allowIds.length) return m;
    var out = {}; Object.keys(m).forEach(function (k) { if (allowIds.indexOf(k) >= 0) out[k] = m[k]; }); return out;
  }
  /* AI 初评的知识点标注（提交级）：新数据存 sb.ai.kpMarks；存量从 ai.items[].kps 并集兼容读取；没有返回 null（由调用方演示生成） */
  function aiKpMarksOf(sub, task, allowIds) {
    var m = null;
    if (sub && sub.ai) {
      if (sub.ai.kpMarks && Object.keys(sub.ai.kpMarks).length) m = Object.assign({}, sub.ai.kpMarks);
      else { m = {}; ((sub.ai.items) || []).forEach(function (it) { Object.keys(it.kps || {}).forEach(function (id) { if (m[id] == null) m[id] = it.kps[id]; }); }); }
    }
    if (!m || !Object.keys(m).length) return null;
    if (!allowIds || !allowIds.length) return m;
    var out = {}; Object.keys(m).forEach(function (k) { if (allowIds.indexOf(k) >= 0) out[k] = m[k]; }); return out;
  }
  function kpCount(kpIds, task) { return task ? taskKps(task).length : (kpIds || []).length; }
  // 知识点判定依据：发布时为每个考查知识点定一条「体现了什么算掌握」，默认取知识体系里该知识点的核心内容，老师可改；
  // 任务里存了（task.kpCrit）以任务为准，存量任务没有则用默认
  function kpCritDefault(k) { return k.core ? '作答中体现：' + k.core : '作答中能正确运用「' + k.name + '」'; }
  function kpCrit(task, k) { return (task && task.kpCrit && task.kpCrit[k.id]) || kpCritDefault(k); }
  // 判定依据列表（只读）：平铺，每个考查知识点一行（两维独立，不按技能分组）
  function kpCritHTML(task) {
    var ks = task ? taskKps(task) : [];
    if (!ks.length) return '';
    return ks.map(function (k) {
      return '<div style="font-size:12.5px;line-height:1.7;padding:2px 0 2px 10px;border-left:2px solid var(--rule)"><b style="font-weight:600">' + esc(k.name) + '</b>' + (k.ext ? extTag() : '') + '：<span style="color:var(--ink-2)">' + esc(kpCrit(task, k)) + '</span></div>';
    }).join('');
  }
  // 考查知识点展示：平铺 chips（按 id 去重，不体现宿主），知识点标类型，拓展知识点带「拓展」徽标，悬停看核心内容；task 为已发布任务（快照/勾选口径）
  function kpHTML(kpIds, task) {
    var flat = taskKps(task || { kpIds: kpIds });
    if (!flat.length) return '<span style="color:var(--muted);font-size:12px">没有考查知识点</span>';
    return '<div style="font-size:12.5px;line-height:1.9">' + flat.map(function (k) {
      return '<span title="' + esc(k.core || '') + '" style="display:inline-block;border:1px solid var(--rule);border-radius:6px;padding:0 7px;margin:0 6px 4px 0;background:var(--card)">' + esc(k.name) + (k.type ? '<small style="color:var(--muted);margin-left:4px">' + esc(k.type) + '</small>' : '') + (k.ext ? extTag() : '') + '</span>';
    }).join('') + '</div>';
  }

  /* ── 图谱中心（graph/）新建的课程级知识体系：建课次时可选用；选用时导入一份到本机数据（st.gks），之后与预置知识体系同样使用 ── */
  function graphSystems(courseName) {
    var list = [];
    try { list = JSON.parse(localStorage.getItem('ks_systems_v2') || '[]'); } catch (e) {}
    return list.filter(function (s) { return s.range === '课程' && s.relObject === courseName && s.buildStatus === 'built' && s.tree; });
  }
  function gksFrom(s) {
    var cid = 'GKS-' + s.id, c = { id: cid, name: s.relObject, ksName: s.name, source: '图谱中心', category: '', tasks: [] }, ti = 0;
    var clean = function (n) { return String(n).replace(/^(技能|达标依据)：/, ''); };
    (function walk(n) {
      if (n.type === 'task') {
        ti++;
        var t = { id: cid + '-T' + ti, name: n.name, courseId: cid, skills: [] }, si = 0;
        (n.children || []).forEach(function (ch) {
          if (ch.type !== 'skill') return;
          si++;
          var std = (ch.children || []).find(function (x) { return x.type === 'criterion' || x.type === 'standard'; });
          t.skills.push({ id: t.id + '-S' + si, name: clean(ch.name), taskId: t.id, require: clean(ch.name), result: std ? clean(std.name) : '达到该技能要求，内容完整、表述准确' });
        });
        if (t.skills.length) c.tasks.push(t);   // 没有技能的任务不能用于建课次（无法生成评价标准）
        return;
      }
      (n.children || []).forEach(walk);
    })(s.tree);
    return c;
  }
  function registerGks(c) {
    var K = kn();
    K.course[c.id] = c;
    c.tasks.forEach(function (t) { K.task[t.id] = t; t.skills.forEach(function (x) { K.skill[x.id] = x; }); });
  }
  function importGks(st, s) { var c = gksFrom(s); (st.gks = st.gks || {})[s.id] = c; registerGks(c); return c; }
  /* 课程计划对应的知识体系：以课程上记录的关联为准（预置知识体系的课程，或图谱中心为这门课建的课程知识体系 GKS-…） */
  function eduCourse(st, p) { return st.edu ? st.edu.courses.filter(function (c) { return c.id === p.eduCourseId; })[0] : null; }
  function planKsId(st, p) { var ec = eduCourse(st, p); return ec ? (ec.ks || '') : (p.courseId || ''); }
  function ensureKs(st, ks) {
    if (!ks || kn().course[ks] || ks.indexOf('GKS-') !== 0) return;
    if (st.gks && st.gks[ks.slice(4)]) { registerGks(st.gks[ks.slice(4)]); return; }
    var list = []; try { list = JSON.parse(localStorage.getItem('ks_systems_v2') || '[]'); } catch (e) {}
    var s = list.filter(function (x) { return 'GKS-' + x.id === ks && x.buildStatus === 'built' && x.tree; })[0];
    if (s) importGks(st, s);   // 选用时导入一份，之后图谱中心的修改不影响已建课次
  }
  function planTasks(st, p) { var ks = planKsId(st, p); ensureKs(st, ks); return ((kn().course[ks] || { tasks: [] }).tasks).slice(); }
  // 课程计划的三种情况：linked 已关联知识体系；unlinked 专业课未关联；public 公共基础课（默认不计入技能达成，关联了知识体系则按已关联处理）
  function planKind(st, p) {
    if (planKsId(st, p)) return 'linked';
    var ec = eduCourse(st, p);
    return ec && (ec.type === '公共基础课程' || ec.type === '公共基础课') ? 'public' : 'unlinked';
  }
  /* 课程计划的班级：2026-11-19 起支持多班（可不选专业，给跨专业的多个班一起排课）。
     存量单班 classId 在 load() v14 迁移为 classIds 数组；班级 / 学生 / 专业的取法全链路统一走这组助手 */
  function planClassIds(st, p) { return (p && p.classIds && p.classIds.length ? p.classIds : (p && p.classId ? [p.classId] : [])); }
  function planCls(st, p) { return planClassIds(st, p).map(function (id) { return st.classes.filter(function (c) { return c.id === id; })[0]; }).filter(Boolean); }
  function planStus(st, p) { return planCls(st, p).reduce(function (a, c) { return a.concat(c.students || []); }, []); }   // 合班学生 = 各班并集（与课次 stuOf 同口径）
  function planClsTxt(st, p) { return planCls(st, p).map(function (c) { return c.name; }).join('、'); }
  function planMajors(st, p) {   // 计划涉及的专业 id（按班级推导，去重）；跨专业合班返回多个
    var out = [], seen = {};
    planCls(st, p).forEach(function (c) { if (c.majorId && !seen[c.majorId]) { seen[c.majorId] = 1; out.push(c.majorId); } });
    return out;
  }

  /* ── 评价标准：每个评价项对应一个技能，分优秀 / 合格 / 需改进三档 ── */
  var GRADES = ['优秀', '合格', '需改进'];
  // 演示用 AI 生成：优秀取技能的达成结果，合格取技能要求
  function genCriteria(skillIds) {
    return skillIds.map(function (id) {
      var x = kn().skill[id] || { name: id, require: '', result: '' };
      return { sid: id, name: x.name, levels: { '优秀': x.result, '合格': '基本做到：' + x.require, '需改进': '未做到上述要求，关键环节缺失或有明显错误' } };
    });
  }
  // 整体等级：全部优秀为优秀；需改进超过一半为需改进；其余为合格
  function overall(items) {
    var g = items.map(function (x) { return x.grade; });
    if (!g.length) return '';
    if (g.every(function (x) { return x === '优秀'; })) return '优秀';
    return g.filter(function (x) { return x === '需改进'; }).length * 2 > g.length ? '需改进' : '合格';
  }
  var AI_REASON = { '优秀': '内容完整，达到该项的达成结果要求。', '合格': '基本做到，细节和依据还需完善。', '需改进': '缺少该项要求的内容，或有明显错误。' };
  function gradeItems(crit, grades) { return crit.map(function (c, i) { return { sid: c.sid, grade: grades[i] || grades[grades.length - 1] }; }); }
  function aiItems(crit, grades) { return gradeItems(crit, grades).map(function (x) { x.reason = AI_REASON[x.grade]; return x; }); }
  /* 证据：老师确认「通过」后，每个评价项记一条「学生 × 技能」 */
  function addEvidence(st, c, s) {
    (s.teacher.items || []).forEach(function (x) {
      st.evidence.push({ id: uid('E'), student: s.student, sid: x.sid, grade: x.grade, tid: c.id, planId: c.planId, subAt: s.at, by: st.teacher, at: s.teacher.at });
    });
  }
  /* v28 演示数据对齐：能力靠技能支撑，学生需对核心岗位主要能力的「直接支撑技能」有评价，
     能力达成率才合理。给林同学补一批技能评价证据（挂已有课次，幂等）。
     判定仍按「知识点都掌握 或 技能判定达成」——这里补的是技能达成那一半条件。 */
  var ASSESS_ALIGN = [
    { sid: 'K5c2684c7eb', grade: '合格' }, { sid: 'K686469b824', grade: '合格' },
    { sid: 'Kb5b0960816', grade: '合格' }, { sid: 'Kc33e7f99f2', grade: '合格' },
    { sid: 'K19c7bc0713', grade: '合格' }, { sid: 'Kfccbd37b1e', grade: '合格' },
    { sid: 'K3ac9eced41', grade: '合格' }, { sid: 'K2202f14e1a', grade: '合格' },
    { sid: 'Kad5881e015', grade: '合格' }, { sid: 'K60f3e5285e', grade: '合格' },
    { sid: 'K127f665c3c', grade: '合格' }, { sid: 'K0827d2d360', grade: '需改进' }
  ];
  function seedAssessAlign(st) {
    if (!st || !st.evidence) return false;
    var who = '林同学', c = (st.courses || []).find(function (x) { return x.id === 'CRS3'; });
    var tid = c ? c.id : 'CRS3', planId = c ? c.planId : 'CP1', ch = false;
    ASSESS_ALIGN.forEach(function (x, i) {
      if (st.evidence.some(function (e) { return e.student === who && e.sid === x.sid; })) return;
      var at = daysAgo(2 + (i % 4), 21, 30 + i);
      st.evidence.push({ id: uid('E'), student: who, sid: x.sid, grade: x.grade, tid: tid, planId: planId, subAt: at, by: st.teacher, at: at });
      ch = true;
    });
    return ch;
  }
  /* v29 演示「拓展收获」：给林同学补 体系内拓展技能 + 自定义技能/知识点 的达成数据（幂等）。
     ① 体系内拓展技能：把已达成的「顾问式销售与异议处理」标进 CRS10 任务 skillExt
     ② 自定义技能/知识点：注册进 customNodes，并补技能达成证据、知识点掌握标注 */
  var EXT_GAIN_DEMO = { sid: 'K0e5419532e', csName: '研学安全应急预案制定', ckName: '研学旅行安全管理规范' };
  function seedExtGainDemo(st) {
    if (!st || !st.evidence) return false;
    var who = '林同学', ch = false, d = EXT_GAIN_DEMO;
    var c10 = (st.courses || []).find(function (x) { return x.id === 'CRS10'; });
    var c3 = (st.courses || []).find(function (x) { return x.id === 'CRS3'; });
    // ① 体系内拓展技能：CRS10 所有发布任务的 skillExt 加上已达成的顾问式销售技能
    pubsOf(c10).forEach(function (p) {
      if (!p.task) return;
      p.task.skillExt = p.task.skillExt || [];
      if (p.task.skillExt.indexOf(d.sid) < 0) { p.task.skillExt.push(d.sid); ch = true; }
    });
    // ② 自定义技能 + 知识点注册
    var cn = st.customNodes = st.customNodes || { skill: {}, kp: {} };
    cn.skill = cn.skill || {}; cn.kp = cn.kp || {};
    var csId, ckId;
    Object.keys(cn.skill).some(function (id) { if (cn.skill[id].name === d.csName) { csId = id; return true; } });
    Object.keys(cn.kp).some(function (id) { if (cn.kp[id].name === d.ckName) { ckId = id; return true; } });
    if (!csId) { csId = uid('CUS'); cn.skill[csId] = { name: d.csName, desc: '研学活动中的安全预案制定与应急处置（老师自定义）' }; ch = true; }
    if (!ckId) { ckId = uid('CUK'); cn.kp[ckId] = { name: d.ckName, type: '方法', core: '研学旅行安全管理的要求与规范（老师自定义）' }; ch = true; }
    registerCustomNodes(st);
    // 自定义技能达成证据
    if (!st.evidence.some(function (e) { return e.student === who && e.sid === csId; })) {
      var at = daysAgo(2, 21, 55);
      st.evidence.push({ id: uid('E'), student: who, sid: csId, grade: '合格', tid: 'CRS10', planId: 'CP4', subAt: at, by: st.teacher, at: at });
      ch = true;
    }
    // 知识点掌握：自定义 + 体系内拓展，都加到 CRS10 的 kpSnap，并在林同学的已评分提交里标 ok
    // （CRS10 林同学有 teacher 评价；CRS3 那条只有「已提交」无评价，不能用）
    var extKpId = 'Pa4943e91e5', extKpName = '全国旅游地理与交通网络';   // 一个体系内拓展知识点
    function addKps(t) {
      if (!t) return;
      var snap = t.kpSnap = t.kpSnap || [];
      if (!snap.some(function (k) { return k.id === ckId; })) { snap.push({ id: ckId, name: d.ckName, type: '方法', core: cn.kp[ckId].core, custom: 1 }); ch = true; }
      if (!snap.some(function (k) { return k.id === extKpId; })) { snap.push({ id: extKpId, name: extKpName, type: '概念', ext: 1, core: '全国主要旅游城市分布与交通干线网络' }); ch = true; }
    }
    pubsOf(c10).forEach(function (p) { addKps(p.task); });
    addKps(c10 && c10.publish && c10.publish.task);   // kpView 读 publish 镜像，需同步
    var sb = ((c10 && c10.submissions) || []).find(function (x) { return x.student === who && x.teacher; });
    if (sb) {
      sb.teacher.kpMarks = sb.teacher.kpMarks || {};
      if (sb.teacher.kpMarks[ckId] == null) { sb.teacher.kpMarks[ckId] = 'ok'; ch = true; }
      if (sb.teacher.kpMarks[extKpId] == null) { sb.teacher.kpMarks[extKpId] = 'ok'; ch = true; }
    }
    return ch;
  }

  // 演示「一个课次发布多次任务」：给「客户咨询与接待」追加第二次发布（学生端按课次分组、卡内逐条列出）
  function seedSecondPub(st) {
    var c = (st.courses || []).find(function (x) { return x.id === 'CRS2'; });
    if (!c || !c.publish || !c.publish.task) return false;
    var pubs = (c.publishes && c.publishes.length) ? c.publishes : [Object.assign({}, c.publish, { id: 'PB01' })], added = false;
    if (!pubs.some(function (p) { return p.id === 'PB02'; })) {
      var t2 = Object.assign({}, pubs[0].task, { name: '客户异议处理与回访记录', desc: '针对一位对行程报价有异议的客户，完成一次异议处理与回访沟通演练，提交处理记录：异议点、处理思路和回访要点。', due: daysAgo(-2, 18, 0) });
      pubs.push({ id: 'PB02', at: today(15, 30), classIds: pubs[0].classIds, fileIds: [], adds: [], task: t2, feedback: true });
      added = true;
    }
    if (added || !c.publishes) { c.publishes = pubs; c.publish = Object.assign({}, pubs[pubs.length - 1]); }
    return added;
  }
  /* ── mock 数据 ── */
  var TERM = '2026-2027 第一学期';
  // 每个成功生成的资源文件 = 1 星：补齐演示数据里漏记的备课成长值，保证「生成资源数 = 备课成长值」
  function seedResGrowthAlign(st) {
    var g = st.growth || (st.growth = []), has = function (id) { return g.some(function (x) { return x.id === id; }); };
    var resHas = function (id) { return (st.resources || []).some(function (r) { return r.id === id; }); };
    if (resHas('RES7') && !has('G-RES7')) g.push({ id: 'G-RES7', at: daysAgo(3, 8, 40), type: '备课', target: '《客户需求分析与行程主题定位》备课资源包', desc: '生成课件、教案、图片', stars: 3, ref: { kind: 'res', id: 'RES7' } });
    if (resHas('RES2') && !has('G-RES2-IMG')) g.push({ id: 'G-RES2-IMG', at: daysAgo(1, 15, 25), type: '备课', target: '《策划方案呈现与营销推广》备课资源包 · 图片', desc: '生成图片素材成功', stars: 1, ref: { kind: 'res', id: 'RES2' } });
    st.growth = g;
  }
  function seed() {
    var stu1 = ['张晓雨', '李嘉豪', '王思琪'], stu2 = ['陈子轩', '刘雨涵', '赵一鸣', '孙佳怡'];
    var files = function (base, types) {
      var all = {
        '课件': { name: base + '_课件.pptx', size: '32.5 MB' }, '教案': { name: base + '_教案.docx', size: '22.3 KB' },
        '图片': { name: base + '_图片1.png', size: '1.1 MB' }, '情景互动游戏': { name: base + '_游戏.docx', size: '22.5 KB' },
        '视频': { name: base + '_讲解视频.mp4', size: '48.2 MB' }
      };
      return types.map(function (t) { return { id: uid('F'), type: t, name: all[t].name, size: all[t].size }; });
    };
    var K = kn(), sk = function (tid) { return ((K.task[tid] || {}).skills || []).map(function (x) { return x.id; }); };
    var kw = function (tid) { return sk(tid).map(skillName).join(' › '); };
    // 文件级标注（2026-11-20）：seed 时把包的技能标注写到每个文件上，包级仍保留并集（发布链路读它）
    // 2026-11-25：AI 生成的资源同时带知识点（技能与知识点是两个维度，但都由资源本身标注）
    var kpIdsOf = function (ids) {
      var out = [], seen = {};
      (ids || []).forEach(function (sid) { (((K.skill || {})[sid] || {}).kps || []).forEach(function (k) { if (!seen[k.id]) { seen[k.id] = 1; out.push(k.id); } }); });
      return out;
    };
    var tagFiles = function (res) {
      var kp = (res.kpIds && res.kpIds.length ? res.kpIds : kpIdsOf(res.skillIds)).slice();
      res.kpIds = kp.slice();
      (res.files || []).forEach(function (f) { f.skillIds = (res.skillIds || []).slice(); f.kpIds = kp.slice(); });
      return res;
    };
    // 知识体系任务：旅行策划 / 旅行社经营与管理
    var T_THEME = 'T92182239a1', T_ROUTE = 'T882fe6be5b', T_PROMO = 'T41f49eb1dc', T_RECEIVE = 'T4683a72cc3', T_SALE = 'T692a377f02', T_ADMIN = 'T9b6539bf94';
    var T_GUIDE = 'T32b70c3195', T_EMERG = 'Teb4a82849c';   // 导游业务：导览讲解 / 问题与突发事件处理
    var R1 = tagFiles({ id: 'RES1', name: '《客户咨询与接待》备课资源包', status: '已完成', createdAt: daysAgo(2, 10, 7), skillIds: sk(T_RECEIVE), knowledge: kw(T_RECEIVE), files: files('客户咨询与接待', ['课件', '教案', '图片', '情景互动游戏']) });
    var R2 = tagFiles({ id: 'RES2', name: '《策划方案呈现与营销推广》备课资源包', status: '已完成', createdAt: daysAgo(1, 15, 18), skillIds: sk(T_PROMO), knowledge: kw(T_PROMO), files: files('策划方案呈现与营销推广', ['课件', '教案', '图片', '情景互动游戏']) });
    var R3 = tagFiles({ id: 'RES3', name: '《旅行线路规划与资源整合》备课资源包', status: '已完成', createdAt: daysAgo(3, 14, 20), skillIds: sk(T_ROUTE), knowledge: kw(T_ROUTE), files: files('旅行线路规划与资源整合', ['课件', '教案', '图片', '视频']) });
    var R4 = tagFiles({ id: 'RES4', name: '《旅行社基层管理》备课资源包', status: '生成中', createdAt: today(9, 30), skillIds: sk(T_ADMIN), knowledge: kw(T_ADMIN), files: files('旅行社基层管理', ['图片']) });
    var R5 = tagFiles({ id: 'RES5', name: '《策划方案呈现与营销推广》课件', status: '生成失败', createdAt: daysAgo(1, 15, 26), skillIds: sk(T_PROMO), knowledge: kw(T_PROMO), files: [] });
    var R6 = tagFiles({ id: 'RES6', name: '《旅行社产品推荐与销售》备课资源包', status: '已完成', createdAt: daysAgo(34, 9, 40), skillIds: sk(T_SALE), knowledge: kw(T_SALE), files: files('旅行社产品推荐与销售', ['课件', '教案']) });
    var R7 = tagFiles({ id: 'RES7', name: '《客户需求分析与行程主题定位》备课资源包', status: '已完成', createdAt: daysAgo(3, 8, 30), skillIds: sk(T_THEME), knowledge: kw(T_THEME), files: files('客户需求分析与行程主题定位', ['课件', '教案', '图片']) });
    var R8 = tagFiles({ id: 'RES8', name: '《导游业务·导览讲解与应急处置》备课资源包', status: '已完成', createdAt: daysAgo(12, 9, 30), skillIds: sk(T_GUIDE).concat(sk(T_EMERG)), knowledge: kw(T_GUIDE) + ' › ' + kw(T_EMERG), files: files('导游业务', ['课件', '教案', '视频']) });
    // 学习记录按文件记：{ 学生: { 文件id: 学习时间 } }
    var L = function (R, types, at) { var m = {}; R.files.forEach(function (f) { if (types.indexOf(f.type) >= 0) m[f.id] = at; }); return m; };
    var sub = function (st, extra) { return Object.assign({ student: st, status: '未提交', modes: [], at: '', files: [], ai: null, teacher: null }, extra || {}); };
    // 课次的情景任务：评价标准按课次对应任务的技能生成
    var task = function (tid, o) { return Object.assign({ on: true, ai: true, needTeacher: true, skillIds: sk(tid), criteria: genCriteria(sk(tid)) }, o); };
    var AI = function (t, grades, txt) { return Object.assign({ result: overall(gradeItems(t.criteria, grades)), items: aiItems(t.criteria, grades) }, txt); };
    // 任务整体评价三档（优秀/合格/需改进），技能级（items）两档（合格=达成、需改进=未达成）：mock 可写「优秀」，落库 items 归一为合格（2026-12-03 口径）
    var TE = function (t, grades, comment, at, result) { var it = gradeItems(t.criteria, grades); return { items: it.map(function (x) { return Object.assign({}, x, { grade: x.grade === '优秀' ? '合格' : x.grade }); }), grade: overall(it), comment: comment, result: result || '通过', at: at }; };
    var good = { summary: '按要求完成了任务，主要内容齐全。', highlights: '结构清楚，关键要素都有涉及。', problems: '部分内容缺少依据或数据来源。', advice: '补充关键数据的来源，结论部分再精炼一些。' };

    var tk2 = task(T_RECEIVE, { name: '门店客户咨询接待记录', desc: '以一位咨询周边游的客户为对象，完成一次门店咨询接待演练，提交接待记录：客户需求要点、推荐思路和接待礼仪自查。', modes: ['文字', '语音', '图片', '文档'], due: daysAgo(0, 18, 0) });
    var tk3 = task(T_ROUTE, { name: '三日游线路设计与报价', desc: '设计一条本地三日游线路，完成成本核算与报价单。', modes: ['文档'], due: daysAgo(-1, 18, 0) });
    var tk4 = task(T_PROMO, { name: '线路推介方案', desc: '为一条本地线路制作推介方案：主题包装、三条卖点和一份新媒体推广计划。', modes: ['文字', '图片', '文档'], due: hoursLater(6) });
    var tk5 = task(T_ROUTE, { name: '本地一日游线路设计', desc: '设计一条本地一日游线路，写明行程安排、交通方式、餐饮安排与报价，报价需列出成本构成。', modes: ['文字', '文档'], due: daysAgo(1, 23, 0) });
    var tk6 = task(T_SALE, { name: '本地旅行社产品调查', desc: '调查本地两家旅行社的主打产品和销售方式，比较两者在产品组合和销售话术上的差异。', modes: ['文字', '文档'], due: daysAgo(30, 18, 0) });
    var tk7 = task(T_THEME, { name: '大学生周末短途产品策划', desc: '为大学生群体设计一款周末短途产品，包括客群分析、主题定位、行程亮点和宣传语。', modes: ['文字', '图片', '文档'], due: daysAgo(1, 0, 0) });
    var tk9 = task(T_GUIDE, { name: '景区导览讲解演练', desc: '以本市一处景区为对象，录制一段 5 分钟的导览讲解，并写出讲解提纲和针对亲子游客的调整方案。', modes: ['语音', '文档'], due: daysAgo(9, 18, 0) });
    var tk10 = task(T_EMERG, { name: '带团突发事件处置预案', desc: '针对游客中暑和游客投诉两种情形，写出现场处置步骤、沟通话术和事后报告要点。', modes: ['文字', '文档'], due: daysAgo(4, 18, 0) });
    var tk8 = task(T_ROUTE, { name: '三日游线路设计与报价', desc: '设计一条本地三日游线路，完成成本核算与报价单。', modes: ['文档'], due: daysAgo(-1, 18, 0) });
    var base = function (id, planId, ktask, name, o) { return Object.assign({ id: id, planId: planId, ktask: ktask, skillIds: sk(ktask), name: name, major: '导游', source: '自建课次', term: TERM, status: '已发布', resIds: [], publish: null, publishes: [], submissions: [], feedbacks: [], learn: {} }, o); };
    var courses = [
      base('CRS1', 'CP2', T_ADMIN, '旅行社基层管理', { classIds: ['CL1'], start: daysAgo(-6, 9, 0), end: daysAgo(-6, 11, 0), status: '未发布', createdAt: today(8, 40) }),
      base('CRS2', 'CP2', T_RECEIVE, '客户咨询与接待', { classIds: ['CL1'], start: today(14, 0), end: today(16, 0), resIds: ['RES1'], createdAt: daysAgo(1, 14, 42),
        publish: { at: today(12, 1), classIds: ['CL1'], fileIds: R1.files.slice(0, 2).map(function (f) { return f.id; }), task: tk2, feedback: true },
        submissions: [sub('林同学', { status: '已退回', modes: ['文字'], at: today(12, 30), files: [{ type: '文字', name: '文字提交', size: '14 字', text: '客户想去海边，我推荐了海岛三日游。' }], ai: AI(tk2, ['合格', '需改进'], { summary: '只写了推荐结果，没有记录客户需求。', highlights: '接待用语礼貌。', problems: '没有问清出行人数、预算、时间等需求。', advice: '补充需求询问的过程和记录。' }), teacher: TE(tk2, ['合格', '需改进'], '需求挖掘不够：没有问清出行人数、预算和时间，请补充接待记录后重新提交。', today(13, 20), '退回修改') }),
          sub(stu1[0], { status: '已提交', modes: ['图片', '文字', '文档', '语音'], at: today(15, 36), files: [{ type: '图片', name: '接待演练现场.jpeg', size: '1.1 MB' }, { type: '语音', name: '语音汇报_15:36.wav', size: '151.9 KB' }, { type: '文档', name: '门店客户咨询接待记录.docx', size: '37.9 KB' }, { type: '文字', name: '文字说明', size: '115 字', text: '客户为三口之家，预算 3000 元，想在国庆假期去海边。我先确认了出行时间、孩子年龄和住宿要求，推荐了两条海滨线路并说明了差别，最后约定第二天回访。' }], ai: AI(tk2, ['合格', '合格'], good) }),
          sub(stu1[1], { status: '已退回', modes: ['文字'], at: today(12, 50), files: [{ type: '文字', name: '文字说明', size: '86 字', text: '客户问有没有便宜的周边游，我介绍了店里的两条线路，客户说再考虑。' }], ai: AI(tk2, ['合格', '需改进'], { summary: '记录了接待过程，但没有挖掘需求。', highlights: '接待流程完整。', problems: '没有了解客户的预算和偏好。', advice: '用开放式提问了解客户需求。' }), teacher: TE(tk2, ['合格', '需改进'], '请补充对客户需求的询问和记录后重新提交。', today(13, 0), '退回修改') }),
          sub(stu1[2], { status: '超时未交' })],
        feedbacks: [{ student: stu1[1], at: today(17, 10), scores: { '讲授内容': 4, '教学方式': 4, '互动体验': 3, '学习收获': 4 }, text: '接待演练很实用，希望多练几次。', read: false }],
        learn: { '张晓雨': L(R1, ['课件', '教案'], today(13, 10)), '李嘉豪': L(R1, ['课件'], today(12, 20)) } }),
      base('CRS3', 'CP1', T_ROUTE, '三日游线路规划与成本', { classIds: ['CL1'], start: daysAgo(1, 14, 0), end: daysAgo(1, 16, 0), resIds: ['RES3'], createdAt: daysAgo(2, 9, 12),
        publish: { at: daysAgo(1, 15, 24), classIds: ['CL1'], fileIds: R3.files.map(function (f) { return f.id; }), task: tk3, feedback: true },
        submissions: [sub('林同学', { status: '已提交', modes: ['文字', '文档'], at: daysAgo(1, 21, 5), files: [{ type: '文字', name: '文字提交', size: '38 字', text: '设计了“古城文化三日游”，第一天古城墙与博物馆，第二天非遗工坊体验，第三天湿地公园，人均报价 980 元。' }, { type: '文档', name: '三日游线路方案_林同学.docx', size: '55KB' }], ai: AI(tk3, ['合格', '需改进'], { summary: '线路设计完整，报价缺少成本明细。', highlights: '三天主题清楚，节奏合理。', problems: '报价只给了总价，没有列出交通、住宿、门票、餐饮等成本。', advice: '补充成本明细表，说明报价构成。' }) }),
          sub(stu1[0], { status: '已评分', modes: ['文档'], at: daysAgo(1, 20, 10), files: [{ type: '文档', name: '张晓雨_三日游线路方案.docx', size: '48 KB' }], ai: AI(tk3, ['优秀', '合格'], good), teacher: TE(tk3, ['优秀', '优秀'], '线路设计有亮点，成本核算清楚。', daysAgo(1, 21, 30)) }),
          sub(stu1[1], { status: '已评分', modes: ['文档'], at: daysAgo(1, 20, 11), files: [{ type: '文档', name: '李嘉豪_三日游线路方案.docx', size: '48 KB' }], ai: AI(tk3, ['合格', '需改进'], good), teacher: TE(tk3, ['合格', '需改进'], '行程合理；成本只列了交通和住宿，门票和餐饮没有核算。', daysAgo(1, 21, 31)) }),
          sub(stu1[2], { status: '已评分', modes: ['文档'], at: daysAgo(1, 20, 12), files: [{ type: '文档', name: '王思琪_三日游线路方案.docx', size: '48 KB' }], ai: AI(tk3, ['合格', '合格'], good), teacher: TE(tk3, ['合格', '合格'], '整体完成，注意淡旺季差异。', daysAgo(1, 21, 32)) })],
        feedbacks: [{ student: '张晓雨', at: daysAgo(1, 17, 2), scores: { '讲授内容': 5, '教学方式': 4, '互动体验': 4, '学习收获': 5 }, text: '成本核算讲得很清楚。', read: true }],
        learn: { '林同学': L(R3, ['课件'], daysAgo(1, 19, 40)), '张晓雨': L(R3, ['课件', '教案', '图片', '视频'], daysAgo(1, 16, 30)), '李嘉豪': L(R3, ['课件', '视频'], daysAgo(1, 17, 0)) } }),
      base('CRS4', 'CP1', T_PROMO, '策划方案呈现与推广', { classIds: ['CL1'], start: today(8, 0), end: today(10, 0), resIds: ['RES2'], createdAt: daysAgo(1, 16, 0),
        publish: { at: today(9, 20), classIds: ['CL1'], fileIds: R2.files.filter(function (f) { return f.type !== '图片'; }).map(function (f) { return f.id; }), task: tk4, feedback: true },
        submissions: [sub('林同学'), sub(stu1[0], { status: '已提交', modes: ['文档'], at: today(10, 40), files: [{ type: '文档', name: '线路推介方案_张晓雨.docx', size: '41KB' }], ai: AI(tk4, ['合格', '合格'], good) }), sub(stu1[1]), sub(stu1[2])],
        feedbacks: [], learn: { '张晓雨': L(R2, ['课件', '教案'], today(10, 0)) } }),
      base('CRS5', 'CP1', T_ROUTE, '一日游线路设计', { classIds: ['CL1'], start: daysAgo(2, 14, 0), end: daysAgo(2, 16, 0), resIds: ['RES3'], createdAt: daysAgo(3, 9, 0),
        publish: { at: daysAgo(2, 14, 27), classIds: ['CL1'], fileIds: R3.files.filter(function (f) { return f.type === '课件' || f.type === '图片'; }).map(function (f) { return f.id; }), task: tk5, feedback: false },
        submissions: [sub('林同学', { status: '超时未交' }), sub(stu1[0], { status: '已评分', modes: ['文档'], at: daysAgo(1, 20, 0), files: [{ type: '文档', name: '一日游线路_张晓雨.docx', size: '36KB' }], ai: AI(tk5, ['合格', '需改进'], good), teacher: TE(tk5, ['合格', '需改进'], '行程合理，报价缺少门票明细，成本核算不完整。', today(8, 50)) }),
          sub(stu1[1], { status: '超时未交' }), sub(stu1[2], { status: '已提交', modes: ['文字'], at: daysAgo(1, 22, 30), files: [{ type: '文字', name: '文字提交', size: '96 字', text: '上午古城墙骑行，中午老街小吃，下午博物馆参观，人均报价 158 元，含大巴、门票与午餐。' }], ai: AI(tk5, ['合格', '合格'], good) })],
        feedbacks: [], learn: { '张晓雨': L(R3, ['课件', '图片'], daysAgo(1, 19, 0)) } }),
      base('CRS6', 'CP2', T_SALE, '旅行社产品推荐与销售', { classIds: ['CL1'], start: daysAgo(33, 14, 0), end: daysAgo(33, 16, 0), resIds: ['RES6'], createdAt: daysAgo(34, 9, 0),
        publish: { at: daysAgo(33, 16, 0), classIds: ['CL1'], fileIds: R6.files.map(function (f) { return f.id; }), task: tk6, feedback: true },
        submissions: [sub('林同学', { status: '已评分', modes: ['文档'], at: daysAgo(31, 21, 0), files: [{ type: '文档', name: '本地旅行社产品调查_林同学.docx', size: '52KB' }], ai: AI(tk6, ['合格', '合格'], good), teacher: TE(tk6, ['合格', '合格'], '调查对象和比较维度清楚，建议补充销售话术的具体例子。', daysAgo(29, 10, 0)) }),
          sub(stu1[0], { status: '已评分', modes: ['文档'], at: daysAgo(31, 20, 0), files: [{ type: '文档', name: '本地旅行社产品调查_张晓雨.docx', size: '58KB' }], ai: AI(tk6, ['优秀', '优秀'], good), teacher: TE(tk6, ['优秀', '优秀'], '数据翔实，比较有深度。', daysAgo(29, 10, 5)) }),
          sub(stu1[1], { status: '已评分', modes: ['文字'], at: daysAgo(30, 17, 0), files: [{ type: '文字', name: '文字提交', size: '120 字', text: '两家旅行社分别以出境游和研学游为主，前者门店销售为主，后者主要通过学校渠道。' }], ai: AI(tk6, ['合格', '优秀'], good), teacher: TE(tk6, ['合格', '优秀'], '结论清楚，产品组合可以分析得更具体。', daysAgo(29, 10, 10)) }),
          sub(stu1[2], { status: '已评分', modes: ['文档'], at: daysAgo(30, 15, 0), files: [{ type: '文档', name: '本地旅行社产品调查_王思琪.docx', size: '47KB' }], ai: AI(tk6, ['合格', '需改进'], good), teacher: TE(tk6, ['合格', '需改进'], '产品比较完成，销售话术部分缺少分析。', daysAgo(29, 10, 15)) })],
        feedbacks: [{ student: '林同学', at: daysAgo(31, 21, 20), overall: 5, scores: { '讲授内容': 5, '教学方式': 4, '互动体验': 4, '学习收获': 5 }, tags: ['内容清楚易懂', '学习资源有帮助'], text: '', read: true }],
        learn: { '林同学': L(R6, ['课件', '教案'], daysAgo(32, 20, 10)), '张晓雨': L(R6, ['课件', '教案'], daysAgo(32, 19, 0)) } }),
      base('CRS7', 'CP1', T_THEME, '客户需求分析与主题定位', { classIds: ['CL1'], start: daysAgo(2, 9, 0), end: daysAgo(2, 11, 0), resIds: ['RES7'], createdAt: daysAgo(3, 8, 0),
        publish: { at: daysAgo(2, 10, 0), classIds: ['CL1'], fileIds: R7.files.filter(function (f) { return f.type === '图片' || f.type === '教案'; }).map(function (f) { return f.id; }), task: tk7, feedback: true },
        submissions: [sub('林同学', { status: '已评分', modes: ['文字', '文档'], at: daysAgo(2, 15, 29), evalSeen: false,
            files: [{ type: '文字', name: '文字提交', size: '61 字', text: '“青春山海周末游”：周六海滨栈道徒步、渔村午餐，周日灯塔公园打卡后返程。人均成本 268 元，报价 328 元。' }, { type: '文档', name: '大学生周末短途产品策划_林同学.docx', size: '45KB' }],
            ai: AI(tk7, ['优秀', '合格'], good), teacher: TE(tk7, ['优秀', '优秀'], '客群分析有数据，主题包装贴合大学生。下一步可以补充一个雨天备选方案。', today(9, 30)) }),
          sub(stu1[0], { status: '已提交', modes: ['文档'], at: daysAgo(2, 20, 0), files: [{ type: '文档', name: '产品策划_张晓雨.docx', size: '50KB' }], ai: AI(tk7, ['合格', '合格'], good) }), sub(stu1[1], { status: '超时未交' }), sub(stu1[2], { status: '超时未交' })],
        feedbacks: [], learn: { '林同学': L(R7, ['图片', '教案'], daysAgo(2, 11, 20)) } }),
      base('CRS8', 'CP3', T_ROUTE, '三日游线路规划与成本', { classIds: ['CL2'], start: daysAgo(1, 9, 0), end: daysAgo(1, 11, 0), resIds: ['RES3'], createdAt: daysAgo(2, 9, 30),
        publish: { at: daysAgo(1, 10, 30), classIds: ['CL2'], fileIds: R3.files.map(function (f) { return f.id; }), task: tk8, feedback: true },
        submissions: [sub(stu2[0], { status: '已提交', modes: ['文档'], at: today(10, 5), files: [{ type: '文档', name: '陈子轩_三日游线路方案.docx', size: '52 KB' }], ai: AI(tk8, ['合格', '合格'], good) }),
          sub(stu2[1], { status: '已提交', modes: ['文档'], at: today(10, 6), files: [{ type: '文档', name: '刘雨涵_三日游线路方案.docx', size: '50 KB' }], ai: AI(tk8, ['优秀', '合格'], good) }), sub(stu2[2]), sub(stu2[3])],
        feedbacks: [
          { student: '陈子轩', at: daysAgo(1, 18, 30), scores: { '讲授内容': 4, '教学方式': 3, '互动体验': 3, '学习收获': 4 }, text: '小组讨论时间有点短。', read: true },
          { student: '刘雨涵', at: today(9, 12), scores: { '讲授内容': 4, '教学方式': 4, '互动体验': 3, '学习收获': 4 }, text: '', read: false }],
        learn: { '陈子轩': L(R3, ['课件'], daysAgo(1, 18, 0)), '刘雨涵': L(R3, ['课件', '教案', '视频'], today(9, 0)) } })
    ];
    courses.push(
      base('CRS9', 'CP4', T_GUIDE, '规范化导览讲解', { classIds: ['CL1'], start: daysAgo(11, 9, 0), end: daysAgo(11, 11, 0), resIds: ['RES8'], createdAt: daysAgo(12, 10, 0),
        publish: { at: daysAgo(11, 11, 10), classIds: ['CL1'], fileIds: R8.files.map(function (f) { return f.id; }), task: tk9, feedback: false },
        submissions: [sub('林同学', { status: '已评分', modes: ['语音', '文档'], at: daysAgo(10, 20, 15), files: [{ type: '语音', name: '古城墙导览讲解.wav', size: '4.2 MB' }, { type: '文档', name: '导览讲解提纲_林同学.docx', size: '38KB' }], ai: AI(tk9, ['合格', '合格'], good), teacher: TE(tk9, ['合格', '优秀'], '讲解流程规范，亲子调整方案有新意；讲解节奏可以再放慢一些。', daysAgo(9, 10, 0)) }),
          sub(stu1[0], { status: '已评分', modes: ['语音', '文档'], at: daysAgo(10, 19, 0), files: [{ type: '文档', name: '导览讲解提纲_张晓雨.docx', size: '41KB' }], ai: AI(tk9, ['优秀', '合格'], good), teacher: TE(tk9, ['优秀', '优秀'], '讲解生动，互动设计好。', daysAgo(9, 10, 5)) }),
          sub(stu1[1], { status: '已评分', modes: ['文档'], at: daysAgo(10, 21, 0), files: [{ type: '文档', name: '导览讲解提纲_李嘉豪.docx', size: '30KB' }], ai: AI(tk9, ['合格', '合格'], good), teacher: TE(tk9, ['合格', '合格'], '提纲完整，缺少现场互动设计。', daysAgo(9, 10, 10)) }),
          sub(stu1[2], { status: '已评分', modes: ['语音', '文档'], at: daysAgo(10, 18, 30), files: [{ type: '文档', name: '导览讲解提纲_王思琪.docx', size: '35KB' }], ai: AI(tk9, ['需改进', '合格'], good), teacher: TE(tk9, ['需改进', '合格'], '讲解顺序有跳跃，请按服务流程重新梳理。', daysAgo(9, 10, 15)) })],
        feedbacks: [], learn: { '林同学': L(R8, ['课件', '视频'], daysAgo(11, 19, 0)), '张晓雨': L(R8, ['课件', '教案', '视频'], daysAgo(11, 18, 0)) } }),
      base('CRS10', 'CP4', T_EMERG, '导游突发事件应急处置', { classIds: ['CL1'], start: daysAgo(6, 14, 0), end: daysAgo(6, 16, 0), resIds: ['RES8'], createdAt: daysAgo(7, 9, 0),
        publish: { at: daysAgo(6, 16, 5), classIds: ['CL1'], fileIds: R8.files.filter(function (f) { return f.type !== '视频'; }).map(function (f) { return f.id; }), task: tk10, feedback: false },
        submissions: [sub('林同学', { status: '已评分', modes: ['文字', '文档'], at: daysAgo(5, 21, 0), files: [{ type: '文字', name: '文字提交', size: '72 字', text: '游客中暑：移到阴凉处、补充淡盐水、冷敷降温，严重时拨打 120 并报告旅行社；投诉：先倾听安抚，记录诉求，在授权内提出补偿方案。' }, { type: '文档', name: '突发事件处置预案_林同学.docx', size: '44KB' }], ai: AI(tk10, ['合格', '合格'], good), teacher: TE(tk10, ['合格', '合格'], '处置步骤正确，投诉沟通话术可以更具体。', daysAgo(4, 9, 30)) }),
          sub(stu1[0], { status: '已评分', modes: ['文档'], at: daysAgo(5, 20, 0), files: [{ type: '文档', name: '突发事件处置预案_张晓雨.docx', size: '47KB' }], ai: AI(tk10, ['优秀', '合格'], good), teacher: TE(tk10, ['优秀', '合格'], '投诉处理思路清楚，中暑处置补充一下报告流程。', daysAgo(4, 9, 35)) }),
          sub(stu1[1], { status: '已退回', modes: ['文字'], at: daysAgo(5, 22, 0), files: [{ type: '文字', name: '文字提交', size: '20 字', text: '中暑就送医院，投诉就让游客找旅行社。' }], ai: AI(tk10, ['需改进', '需改进'], { summary: '处置步骤过于简单。', highlights: '—', problems: '缺少现场处置和沟通过程。', advice: '按任务要求写出具体步骤和话术。' }), teacher: TE(tk10, ['需改进', '需改进'], '缺少现场处置步骤和沟通话术，请补充后重新提交。', daysAgo(4, 9, 40), '退回修改') }),
          sub(stu1[2], { status: '已评分', modes: ['文档'], at: daysAgo(5, 19, 0), files: [{ type: '文档', name: '突发事件处置预案_王思琪.docx', size: '40KB' }], ai: AI(tk10, ['合格', '需改进'], good), teacher: TE(tk10, ['合格', '需改进'], '投诉处理到位，中暑处置缺少报告环节。', daysAgo(4, 9, 45)) })],
        feedbacks: [], learn: { '林同学': L(R8, ['课件', '教案'], daysAgo(6, 19, 0)) } })
    );
    var growth = [
      { id: uid('G'), at: daysAgo(4, 9, 45), type: '评价学生任务', target: '《带团突发事件处置预案》学生任务评价', desc: '完成学生任务评价，当前进度：4/4', stars: 5, ref: { kind: 'course', id: 'CRS10' } },
      { id: uid('G'), at: daysAgo(9, 10, 15), type: '评价学生任务', target: '《景区导览讲解演练》学生任务评价', desc: '完成学生任务评价，当前进度：4/4', stars: 5, ref: { kind: 'course', id: 'CRS9' } },
      { id: uid('G'), at: daysAgo(12, 10, 5), type: '备课', target: '《导游业务·导览讲解与应急处置》备课资源包', desc: '生成课件、教案、视频', stars: 3, ref: { kind: 'res', id: 'RES8' } },
      { id: uid('G'), at: today(15, 21), type: '备课', target: '《旅行社基层管理》备课资源包 · 图片', desc: '生成图片素材成功', stars: 1, ref: { kind: 'res', id: 'RES4' } },
      { id: uid('G'), at: today(12, 1), type: '发布学习内容', target: '《客户咨询与接待》发布学习内容', desc: '同时发布学习资源 + 情景任务', stars: 5, ref: { kind: 'course', id: 'CRS2' } },
      { id: uid('G'), at: daysAgo(1, 21, 40), type: '评价学生任务', target: '《三日游线路设计与报价》学生任务评价', desc: '完成学生任务评价，当前进度：3/4', stars: 3.75, ref: { kind: 'course', id: 'CRS3' } },
      { id: uid('G'), at: daysAgo(1, 15, 26), type: '备课', target: '《策划方案呈现与营销推广》备课资源包 · 课件', desc: '生成课件成功', stars: 1, ref: { kind: 'res', id: 'RES2' } },
      { id: 'G-RES2-IMG', at: daysAgo(1, 15, 25), type: '备课', target: '《策划方案呈现与营销推广》备课资源包 · 图片', desc: '生成图片素材成功', stars: 1, ref: { kind: 'res', id: 'RES2' } },
      { id: uid('G'), at: daysAgo(1, 15, 24), type: '发布学习内容', target: '《三日游线路规划与成本》发布学习内容', desc: '同时发布学习资源 + 情景任务', stars: 5, ref: { kind: 'course', id: 'CRS3' } },
      { id: uid('G'), at: daysAgo(1, 15, 23), type: '备课', target: '《策划方案呈现与营销推广》备课资源包 · 情景互动游戏', desc: '生成情景互动游戏成功', stars: 1, ref: { kind: 'res', id: 'RES2' } },
      { id: uid('G'), at: daysAgo(1, 15, 20), type: '备课', target: '《策划方案呈现与营销推广》备课资源包 · 教案', desc: '生成教案成功', stars: 1, ref: { kind: 'res', id: 'RES2' } },
      { id: uid('G'), at: daysAgo(2, 10, 15), type: '备课', target: '《客户咨询与接待》备课资源包', desc: '生成课件、教案、图片、情景互动游戏', stars: 4, ref: { kind: 'res', id: 'RES1' } },
      { id: uid('G'), at: daysAgo(3, 14, 30), type: '备课', target: '《旅行线路规划与资源整合》备课资源包', desc: '生成课件、教案、图片、视频', stars: 4, ref: { kind: 'res', id: 'RES3' } },
      { id: 'G-RES7', at: daysAgo(3, 8, 40), type: '备课', target: '《客户需求分析与行程主题定位》备课资源包', desc: '生成课件、教案、图片', stars: 3, ref: { kind: 'res', id: 'RES7' } },
      { id: uid('G'), at: daysAgo(1, 19, 0), type: '学生课程反馈', target: '《三日游线路规划与成本》学生课程反馈', desc: '课程反馈均分 4.0 分', stars: 2, ref: { kind: 'course', id: 'CRS3' } },
      { id: uid('G'), at: daysAgo(34, 10, 0), type: '备课', target: '《旅行社产品推荐与销售》备课资源包', desc: '生成课件、教案', stars: 2, ref: { kind: 'res', id: 'RES6' } },
      { id: uid('G'), at: daysAgo(33, 16, 0), type: '发布学习内容', target: '《旅行社产品推荐与销售》发布学习内容', desc: '同时发布学习资源 + 情景任务', stars: 5, ref: { kind: 'course', id: 'CRS6' } },
      { id: uid('G'), at: daysAgo(40, 9, 0), type: '评价学生任务', target: '《旅游市场调研》学生任务评价', desc: '完成学生任务评价，当前进度：4/4', stars: 5, ref: null }
    ];
    var st = {
      v: 6, teacher: '李老师', gks: {},
      classes: [{ id: 'CL1', name: '导游 2024级 1班', major: '导游', students: ['林同学'].concat(stu1) }, { id: 'CL2', name: '导游 2024级 2班', major: '导游', students: stu2 }],
      // 管理端课程计划（班级 × 课程 × 授课教师 × 学期），课程已关联知识体系课程
      plans: [
        { id: 'CP1', courseId: 'C6a16162d72', course: '旅行策划', classIds: ['CL1'], teacher: '李老师', term: TERM },
        { id: 'CP2', courseId: 'C5f2ef49d1e', course: '旅行社经营与管理', classIds: ['CL1'], teacher: '李老师', term: TERM },
        { id: 'CP3', courseId: 'C6a16162d72', course: '旅行策划', classIds: ['CL2'], teacher: '李老师', term: TERM },
        { id: 'CP4', courseId: 'C7b923953d1', course: '导游业务', classIds: ['CL1'], teacher: '何老师', term: TERM },
        // 研学旅行管理与服务：预置知识体系里没有这门课，由老师在图谱中心建课程知识体系后再建课次
        { id: 'CP5', courseId: 'C-YX', course: '研学旅行管理与服务', classIds: ['CL1'], teacher: '何老师', term: TERM }
      ],
      majors: ['导游'],
      terms: [TERM, '2025-2026 第二学期'],
      resources: [R4, R2, R5, R3, R7, R1, R8, R6],
      courses: courses,
      evidence: [],
      growth: growth,
      plan: { stage: '', cycle: '', direction: '', support: '', updatedAt: '' },
      archives: {}, base: null, stuGrowth: {}
    };
    courses.forEach(function (c) { c.submissions.forEach(function (s) { if (s.teacher && s.teacher.result === '通过') addEvidence(st, c, s); }); });
    seedStuGrowth(st);
    return st;
  }
  /* 学生成长记录由学习 / 提交 / 评价 / 反馈数据生成，规则见 STU_STAR */
  var STU_STAR = { learn: 1, submit: 2, submitLate: 1, feedback: 1, grade: { '优秀': 5, '合格': 3, '需改进': 1 } };
  function seedStuGrowth(st) {
    st.courses.forEach(function (c) {
      if (!c.publish) return;
      var fname = {}; st.resources.forEach(function (r) { r.files.forEach(function (f) { fname[f.id] = f.name; }); });
      Object.keys(c.learn || {}).forEach(function (who) { Object.keys(c.learn[who]).forEach(function (fid) { addStuGrowth(st, who, { at: c.learn[who][fid], type: '学习资源', target: fname[fid], desc: '学习资源完成', stars: STU_STAR.learn, tid: c.id }); }); });
      c.submissions.forEach(function (x) {
        var pk = pubsOf(c).find(function (pp) { return pp.id === x.taskId; }) || c.publish;
        var tk = (pk && pk.task) || (c.publish && c.publish.task);
        if (!tk) return;
        var first = (x.history && x.history[0]) || (x.at ? x : null);
        if (first) addStuGrowth(st, x.student, { at: first.at, type: '提交任务', target: tk.name, desc: first.late ? '超时提交情景任务' : '正常提交情景任务', stars: first.late ? STU_STAR.submitLate : STU_STAR.submit, tid: c.id });
        if (x.teacher && x.teacher.result === '通过') addStuGrowth(st, x.student, { at: x.teacher.at, type: '老师评价', target: tk.name, desc: '老师评价：' + x.teacher.grade, stars: STU_STAR.grade[x.teacher.grade], tid: c.id });
      });
      c.feedbacks.forEach(function (f) { addStuGrowth(st, f.student, { at: f.at, type: '课程反馈', target: c.name, desc: '提交课程反馈', stars: STU_STAR.feedback, tid: c.id }); });
    });
    Object.keys(st.stuGrowth).forEach(function (k) { st.stuGrowth[k].sort(function (a, b) { return a.at < b.at ? 1 : -1; }); });
  }
  function addStuGrowth(st, who, rec) { (st.stuGrowth[who] = st.stuGrowth[who] || []).unshift(Object.assign({ id: uid('G'), at: fmt(new Date()) }, rec)); }
  // 演示数据：CP4「导游业务」补两条学生课程反馈（一条未读），用于课堂首页待办 / 课程反馈汇总 / 学生页的反馈链路演示（2026-11-25）
  function seedFbDemo(st) {
    var c = (st.courses || []).filter(function (x) { return x.id === 'CRS9'; })[0];
    if (!c) return;
    if (c.publish) c.publish.feedback = true;
    c.feedbacks = c.feedbacks || [];
    if (!c.feedbacks.length) {
      c.feedbacks.push({ student: '张晓雨', at: daysAgo(9, 17, 20), scores: { '讲授内容': 5, '教学方式': 4, '互动体验': 4, '学习收获': 5 }, text: '讲解示范很清楚，希望多给每个人练习的机会。', read: false });
      c.feedbacks.push({ student: '王思琪', at: daysAgo(9, 18, 5), scores: { '讲授内容': 4, '教学方式': 4, '互动体验': 3, '学习收获': 4 }, text: '应急案例很实用，想再练一次。', read: true });
    }
  }
  /* 岗位能力地图演示（2026-12-17）：导游首个能力项「游客生活服务与特殊需求照料」四种状态各有样例：
     ① 个性化服务与应急处置 → 待学习但有任务：挂到已发布任务 CRS10（带团突发事件处置预案）；
     ② 酒店入住协助沟通 → 未达成：给林同学补一次「需改进」证据（来源 CRS3）；
     食宿服务安排与监督保持待学习且无任务。幂等：只补缺，不覆盖已有数据。 */
  function seedPosgapDemo(st) {
    if (!root.ASSESS_DATA) return false;
    var ch = false, c10 = (st.courses || []).filter(function (c) { return c.id === 'CRS10'; })[0];
    if (c10) pubsOf(c10).forEach(function (p) {
      var t = p && p.task; if (!t) return;
      if (!Array.isArray(t.skillIds)) t.skillIds = [];
      if (t.skillIds.indexOf('Kc69011be28') < 0) { t.skillIds.push('Kc69011be28'); ch = true; }
    });
    st.evidence = st.evidence || [];
    if (!st.evidence.some(function (e) { return e.student === '林同学' && e.sid === 'K6a0dddbfeb'; })) {
      st.evidence.push({ id: uid('E'), student: '林同学', sid: 'K6a0dddbfeb', grade: '需改进', tid: 'CRS3', planId: 'CP1', subAt: daysAgo(3, 20, 30), by: st.teacher, at: daysAgo(2, 10, 15) });
      ch = true;
    }
    return ch;
  }
  /* 演示数据（2026-12-24）：CP3「旅行策划 · 导游 2024级 2班」全部课次排到未来、恢复默认课次名称。
     所有排课与课次（含已发布、待审核）按 +14 天整体平移，保留节次、周内分布与课次审核的冲突演示关系；
     课次名统一「旅行策划 · 第 N 次课」，按上课时间顺序重新编号 1..N，并同步审核单文案。幂等：标记 demoCp3Future */
  function seedCp3Future(st) {
    if (st.demoCp3Future) return false;
    var p = (st.plans || []).filter(function (x) { return x.id === 'CP3' && x.course === '旅行策划'; })[0];
    if (!p) return false;
    var SHIFT = 14;
    var shift = function (s) {
      if (!s) return s;
      var d = new Date(String(s).replace(' ', 'T'));
      d.setDate(d.getDate() + SHIFT);
      return fmt(d);
    };
    (p.slots || []).forEach(function (sl) {
      if (sl.disabled) return;
      sl.start = shift(sl.start);
      sl.end = shift(sl.end);
      delete sl.name;
    });
    var mine = (st.courses || []).filter(function (c) { return c.planId === 'CP3' && !c.disabled; });
    mine.forEach(function (c) { c.start = shift(c.start); c.end = shift(c.end); });
    // 按时间顺序编号 1..N；同一时间的审核冲突对，教务排课在前、老师自建在后
    var items = (p.slots || []).filter(function (sl) { return !sl.disabled; }).map(function (sl) { return { kind: 'slot', ref: sl, start: sl.start }; })
      .concat(mine.filter(function (c) { return !c.slotId; }).map(function (c) { return { kind: 'course', ref: c, start: c.start }; }));
    items.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : (a.kind === 'slot' ? -1 : 1); });
    var slotName = {}, courseName = {};
    items.forEach(function (it, i) {
      var nm = p.course + ' · 第 ' + (i + 1) + ' 次课';
      if (it.kind === 'slot') { it.ref.no = i + 1; slotName[it.ref.id] = nm; }
      else courseName[it.ref.id] = nm;
    });
    mine.forEach(function (c) {
      c.name = slotName[c.slotId] || courseName[c.id] || c.name;
      c.autoName = true;
    });
    (st.lessonReqs || []).filter(function (q) { return q.planId === 'CP3'; }).forEach(function (q) {
      var c = mine.filter(function (x) { return x.id === q.courseId; })[0];
      if (c) q.course = c.name;
      var tt = String(q.time || '').split('–');
      if (tt[0]) q.time = shift(tt[0]) + (tt[1] ? '–' + tt[1] : '');
      if (q.conflictId) {
        var oc = mine.filter(function (x) { return x.id === q.conflictId; })[0];
        if (oc) q.conflict = planClsTxt(st, p) + ' 这时有《' + p.course + '》（' + oc.start.slice(5, 16) + '–' + oc.end.slice(11) + '）';
      }
    });
    st.demoCp3Future = true;
    return true;
  }
  /* 演示数据（2026-12-24）：CP3「旅行策划 · 导游 2024级 2班」回到「教务刚排完课」的干净状态。
     只保留教务排课生成的课次：清除老师自建课次（含已发布、待审核）及其课次审核单、由这些课次产生的学生成长记录；
     剩余排课课次全部未发布、时间在未来、名称「旅行策划 · 第 N 次课」按时间顺序重编号 1..N，
     且不关联任何备课资源 / 知识体系任务 / 技能 / 发布内容 / 提交 / 反馈 / 学习记录。幂等：标记 demoCp3Fresh */
  function seedCp3FreshScheduled(st) {
    if (st.demoCp3Fresh) return false;
    var p = (st.plans || []).filter(function (x) { return x.id === 'CP3' && x.course === '旅行策划'; })[0];
    if (!p) return false;
    var dead = {};
    st.courses = (st.courses || []).filter(function (c) {
      if (c.planId !== 'CP3') return true;
      if (c.source === '排课' && c.slotId) return true;
      dead[c.id] = 1;
      return false;
    });
    st.lessonReqs = (st.lessonReqs || []).filter(function (q) {
      return q.planId !== 'CP3' && !dead[q.courseId] && !dead[q.conflictId];
    });
    Object.keys(st.stuGrowth || {}).forEach(function (who) {
      st.stuGrowth[who] = (st.stuGrowth[who] || []).filter(function (g) { return !dead[g.tid]; });
    });
    var slots = (p.slots || []).slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    slots.forEach(function (sl, i) {
      var no = i + 1;
      sl.no = no; delete sl.name; delete sl.disabled; delete sl.demoConflict;
      var c = (st.courses || []).filter(function (x) { return x.planId === 'CP3' && x.slotId === sl.id; })[0];
      if (!c) return;   // 课次缺失时 syncSessions 会按排课自动补一个未发布空壳
      c.name = p.course + ' · 第 ' + no + ' 次课'; c.autoName = true; c.status = '未发布';
      c.start = sl.start; c.end = sl.end;
      delete c.disabled; delete c.demoConflict; delete c.swappedIn; delete c.remedy;
      c.resIds = []; c.ktask = ''; c.ktasks = []; c.skillIds = []; c.skillsFrom = '';
      c.publish = null; c.publishes = []; c.submissions = []; c.feedbacks = []; c.learn = {};
    });
    st.demoCp3Fresh = true;
    return true;
  }
  var DATA_V = 31;   // 当前演示数据版本（load 迁移链的终点）
  function load() {
    // 演示数据去重：清掉 seed 误生成的「同老师/同班同时间」排课空壳（含其 slot），保证课表不再出现冲突课次；幂等
    // 技能级评价归一为两档（合格=达成/需改进=未达成）：存量 items/evidence 里的「优秀」改「合格」，任务整体 grade 三档不动；幂等
    function normSkillGrades(s) {
      var chg = false;
      var two = function (g) { return g === '优秀' ? '合格' : g; };
      (s.evidence || []).forEach(function (e) { if (e.grade === '优秀') { e.grade = '合格'; chg = true; } });
      (s.courses || []).forEach(function (c) { (c.submissions || []).forEach(function (sb) {
        if (sb.teacher && sb.teacher.items) sb.teacher.items.forEach(function (x) { if (x.grade === '优秀') { x.grade = '合格'; chg = true; } });
      }); });
      return chg;
    }
    function finish(s) {
      registerCustomNodes(s);
      var c = seedDisabledConflict(s), a = seedAuditReqs(s), d = dedupeLessonConflicts(s), n = normSkillGrades(s), p = seedSecondPub(s), sa = seedAssessAlign(s), eg = seedExtGainDemo(s), pg = seedPosgapDemo(s), cf = seedCp3Future(s), fs = seedCp3FreshScheduled(s);
      var bump = (s.v || 0) < DATA_V; if (bump) s.v = DATA_V;
      if (c || a || d || n || p || sa || eg || pg || cf || fs || bump) save(s);
      return s;
    }
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      /* v17→v22 统一迁移（v13–v16 分支升到 v17 后也走这里，避免落穿到重置路径） */
      var upFrom17 = function (st) {
        Object.keys(st.gks || {}).forEach(function (k) { registerGks(st.gks[k]); });
        migratePubs(st); seedKpSnap(st); seedKpMarks(st); seedExtEvals(st); seedExtSkills(st); seedFbDemo(st); fillResKpIds(st);
        st.v = 23; save(st); return finish(st);
      };
      if (s && s.v === 31) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); return finish(s); }   // 已是最新版：直接用，切勿走到下面重置演示数据
      if (s && s.v === 30) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedCp3FreshScheduled(s); s.v = 31; save(s); return finish(s); }   // v31：CP3 回到教务刚排完课的干净状态
      if (s && s.v === 29) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedCp3Future(s); s.v = 30; save(s); return finish(s); }   // v30：CP3 课次全部排到未来 + 默认课次名
      if (s && s.v === 28) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); s.v = 29; save(s); return finish(s); }   // v29：拓展收获演示数据
      if (s && s.v === 27) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); s.v = 28; save(s); return finish(s); }   // v28：能力-技能评价数据对齐
      if (s && s.v === 26) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedSecondPub(s); s.v = 27; save(s); return finish(s); }   // v27：演示一课次多次发布
      if (s && s.v === 25) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedResGrowthAlign(s); s.v = 26; save(s); return finish(s); }   // v26：补齐漏记的备课成长值，保证「生成资源数 = 备课成长值」
      if (s && s.v === 24) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedAuditReqs(s); s.v = 25; save(s); return finish(s); }   // v25：演示「老师自建课次与教务排课冲突 → 课次审核」
      if (s && s.v === 23) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedDisabledConflict(s); s.v = 24; save(s); return finish(s); }   // v24：演示「启用停用课次冲突提示」
      if (s && s.v === 22) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); fillResKpIds(s); s.v = 23; save(s); return finish(s); }   // v23：AI 资源补知识点标注
      if (s && s.v === 21) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedExtSkills(s); fillResKpIds(s); s.v = 23; save(s); return finish(s); }   // v22：拓展技能补进发布快照（教学拓展列表口径对齐）
      if (s && s.v === 20) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedExtEvals(s); seedExtSkills(s); seedFbDemo(s); fillResKpIds(s); s.v = 23; save(s); return finish(s); }   // v20 拓展评价 → v23
      if (s && s.v === 19) { return upFrom17(Object.assign(s, { v: 17 })); }   // v19 → v22
      if (s && s.v === 18) { return upFrom17(Object.assign(s, { v: 17 })); }   // v18 多次发布 → v22
      if (s && s.v === 17) { return upFrom17(s); }   // v17 → v22
      if (s && s.v === 16) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); migrateAssetFields(s); seedAssetDemo(s); s.v = 17; save(s); return upFrom17(s); }   // v17：备课资源文件补知识属性 → 继续 v18→v22
      if (s && s.v === 15) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); seedExtDemo(s); migrateAssetFields(s); seedAssetDemo(s); s.v = 17; save(s); return upFrom17(s); }   // v16 演示拓展 → v17 → v22
      if (s && s.v === 14) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); migrateResFileTags(s); seedExtDemo(s); migrateAssetFields(s); seedAssetDemo(s); s.v = 17; save(s); return upFrom17(s); }   // v15 资源文件级标注 → v17 → v22
      if (s && s.v === 13) { Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); repairEduKs(s); seedKsDemo(s); migratePlanMulti(s); migrateResFileTags(s); seedExtDemo(s); migrateAssetFields(s); seedAssetDemo(s); s.v = 17; save(s); return upFrom17(s); }   // v14→v17：多班 + 文件级标注 + 演示拓展 + 知识属性 → 继续 v18→v22
      if (s && s.v === 6) { seedEdu(s); s.v = 7; }   // 补上管理端教务基础数据，原有数据保留
      if (s && s.v === 7) { seedCourseType(s); s.v = 8; save(s); }   // 补上课程类型与公共基础课
      if (s && s.v === 8) { seedMajorLevel(s); s.v = 9; save(s); }   // 专业树补第三层
      if (s && s.v === 9) { seedStudents(s); s.v = 10; save(s); }   // 学生档案
      if (s && s.v === 10) { syncSessions(s); s.v = 11; save(s); }   // 排课自动生成课次
      if (s && s.v === 11) { var ch1 = seedLabs(s), ch2 = seedPeriods(s), ch3 = seedKpSnap(s); if (ch1 || ch2 || ch3) save(s); Object.keys(s.gks || {}).forEach(function (k) { registerGks(s.gks[k]); }); s.v = 12; save(s); }
      if (s && s.v === 12) { migrateCourseType(s); s.v = 13; save(s); }   // 课程类型细分为五类，旧值自动映射（落到上面 v13 分支继续走完到 v22）
    } catch (e) {}
    var s2 = seed(); seedEdu(s2); seedCourseType(s2); seedMajorLevel(s2); seedStudents(s2); syncSessions(s2); seedLabs(s2); seedPeriods(s2); seedKpSnap(s2); seedKsDemo(s2); seedExtDemo(s2); migrateAssetFields(s2); seedAssetDemo(s2); migratePubs(s2); seedKpMarks(s2); seedExtEvals(s2); seedExtSkills(s2); seedFbDemo(s2); s2.v = 23; save(s2); return finish(s2);
  }
  /* v14 迁移：课程计划支持多班——存量 classId 单班转 classIds 数组 */
  function migratePlanMulti(st) {
    (st.plans || []).forEach(function (p) { if (!p.classIds || !p.classIds.length) p.classIds = p.classId ? [p.classId] : []; delete p.classId; });
  }
  /* 资源标注：文件是标注主体（f.skillIds / f.kpIds）；包级 skillIds/kpIds = 包内文件并集（发布/学情读包级不变）。
     syncResTags 重算包级并集，保持两者一致（2026-11-20 文件级下沉） */
  function syncResTags(r) {
    if (!r) return;
    var sk = [], kp = [];
    (r.files || []).forEach(function (f) {
      (f.skillIds || []).forEach(function (id) { if (sk.indexOf(id) < 0) sk.push(id); });
      (f.kpIds || []).forEach(function (id) { if (kp.indexOf(id) < 0) kp.push(id); });
    });
    r.skillIds = sk; r.kpIds = kp; r.knowledge = sk.map(skillName).join(' › ');
    return r;
  }
  /* v15 迁移：资源标注下沉到文件——存量包级 skillIds/kpIds 复制到包内每个文件，之后包级由 syncResTags 重算 */
  function migrateResFileTags(st) {
    (st.resources || []).forEach(function (r) {
      var sk = (r.skillIds || []).slice(), kp = (r.kpIds || []).slice();
      (r.files || []).forEach(function (f) {
        if (!f.skillIds) f.skillIds = sk.slice();
        if (!f.kpIds) f.kpIds = kp.slice();
      });
    });
  }
  /* v23：AI 生成的备课资源应同时标注知识点（2026-11-25）。技能与知识点是两个维度，
     但资源在生成时就该带上两方面的标注；历史数据知识点为空时按资源自身技能对应的知识点补齐（仅补空，不覆盖已有） */
  function fillResKpIds(st) {
    var K = kn();
    function kpOf(ids) {
      var out = [], seen = {};
      (ids || []).forEach(function (sid) { ((K.skill[sid] || {}).kps || []).forEach(function (k) { if (!seen[k.id]) { seen[k.id] = 1; out.push(k.id); } }); });
      return out;
    }
    (st.resources || []).forEach(function (r) {
      if (!(r.kpIds || []).length) r.kpIds = kpOf(r.skillIds);
      (r.files || []).forEach(function (f) {
        if (!(f.kpIds || []).length) f.kpIds = kpOf((f.skillIds || []).length ? f.skillIds : r.skillIds);
      });
    });
  }
  /* v17：备课资源文件补知识属性（统一资源池 P0）。不新增实体，只在现有 file 上扩字段；
     默认 kbOn=false（不自动进知识库），已有值原样保留 */
  var KB_CAT = { '课件': 'text', '教案': 'text', '图片': 'image', '视频': 'av', '情景互动游戏': 'av' };
  function ensureAssetFile(f) {
    if (!f) return f;
    if (typeof f.kbOn !== 'boolean') f.kbOn = false;
    if (!f.kbStatus) f.kbStatus = 'waiting';       // waiting=待处理（已加入知识库、尚未建立索引）
    if (!f.kbCat) f.kbCat = KB_CAT[f.type] || 'text';
    if (!Array.isArray(f.kbTags)) f.kbTags = [];
    if (!Array.isArray(f.kbSegs)) f.kbSegs = [];
    if (typeof f.kbHits !== 'number') f.kbHits = 0;
    if (!Array.isArray(f.kbSharedTo)) f.kbSharedTo = [];
    if (!f.kbDocId) f.kbDocId = '';                // 从知识库引入时记录原文档 id，用于去重
    return f;
  }
  function migrateAssetFields(st) {
    (st.resources || []).forEach(function (r) { (r.files || []).forEach(ensureAssetFile); });
  }
  /* v17 演示：把「策划方案呈现与营销推广」课件标成已加入知识库，便于在两个页面看到同一份文件；幂等 */
  function seedAssetDemo(st) {
    var r = (st.resources || []).filter(function (x) { return x.id === 'RES2'; })[0];
    var f = r && r.files && r.files[0];
    if (!f) return;
    ensureAssetFile(f);
    if (f.kbOn) return;
    f.kbOn = true; f.kbStatus = 'available'; f.kbHits = 4; f.kbTags = ['备课资源'];
    f.kbSegs = ['《策划方案呈现与营销推广》课件：围绕方案结构、呈现逻辑与推广渠道整理。', '方案呈现要点：目标客群、产品卖点、行程亮点与报价策略。', '营销推广要点：线上渠道触达、门店咨询转化与客户跟进。'];
  }
  /* v16 演示数据：给 CP1「三日游线路规划与成本」已发布任务挂 4 个客源地体系的技能并标记拓展，
     用于展示学情「标准要求 6 项 / 教学覆盖 10 项（标准 6 · 拓展 4）」；幂等，重复执行不重复添加 */
  function seedExtDemo(st) {
    var c = (st.courses || []).filter(function (x) { return x.id === 'CRS3'; })[0];
    if (!c || !c.publish || !c.publish.task) return;
    var t = c.publish.task, add = ['K56ba45cbb1', 'K2bdb710e81', 'K959b9f831b', 'Keed9766b76'];
    t.skillIds = t.skillIds || []; t.skillExt = t.skillExt || [];
    add.forEach(function (id) { if (t.skillIds.indexOf(id) < 0) t.skillIds.push(id); if (t.skillExt.indexOf(id) < 0) t.skillExt.push(id); });
    c.skillIds = t.skillIds.slice();
  }
  /* 课程类型细分迁移：旧两分类映射到新五分类（专业课默认归入专业核心课程） */
  function migrateCourseType(st) {
    var MAP = { '专业课': '专业核心课程', '公共基础课': '公共基础课程' };
    st.edu.courses.forEach(function (c) { if (MAP[c.type]) c.type = MAP[c.type]; });
  }
  /* v18 迁移：一课次多次发布 —— c.publish → c.publishes[0]，submissions 补 taskId 指向所属发布；c.publish 保留为最近一次镜像 */
  function migratePubs(st) {
    (st.courses || []).forEach(function (c, i) {
      if (c.publish && (!c.publishes || !c.publishes.length)) c.publishes = [Object.assign({}, c.publish, { id: 'PB0' + i })];   // 注意 publishes 可能是 []（seed base 默认），不能只用真值判断
      if (!c.publishes) c.publishes = [];
      (c.submissions || []).forEach(function (sb) { if (!sb.taskId) sb.taskId = c.publishes.length ? c.publishes[0].id : ''; });
    });
  }
  /* 课次的全部发布（新数据读 publishes[]，旧数据兜底 c.publish 单元素）；发布文件并集用 pubFileIds */
  function pubsOf(c) { return (c && c.publishes && c.publishes.length) ? c.publishes : (c && c.publish ? [c.publish] : []); }
  function pubFileIds(c) { var ids = []; pubsOf(c).forEach(function (p) { (p.fileIds || []).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); }); }); return ids; }
  /* v19 演示：给存量评价补知识点标注（sb.teacher.kpMarks / sb.ai.kpMarks），让管理端「教学达成率-知识点」有数。
     等级来源：老师评价用 sb.teacher.grade，AI 初评用 sb.ai.result；标注按 aiKpMarks 确定性生成（同一学生×知识点结果稳定）。
     幂等：已有标注（kpMarksOf/aiKpMarksOf 非空，含 items[].kps 兼容路径）不覆盖；任务无考查知识点则跳过 */
  function seedKpMarks(st) {
    if (!root.ASSESS_DATA) return false;
    var ch = false;
    (st.courses || []).forEach(function (c) {
      var pubs = pubsOf(c), byId = {}; pubs.forEach(function (p) { byId[p.id] = p; });
      (c.submissions || []).forEach(function (sb) {
        var p = byId[sb.taskId] || pubs[0], t = p && p.task;
        if (!t || !t.on || !taskKps(t).length) return;
        if (sb.teacher && sb.teacher.grade && !Object.keys(kpMarksOf(sb, t)).length) {
          var mk = aiKpMarks(t, sb.teacher.grade, sb.student);
          if (Object.keys(mk).length) { sb.teacher.kpMarks = mk; ch = true; }
        }
        if (sb.ai && sb.ai.result && !aiKpMarksOf(sb, t)) {
          var mk2 = aiKpMarks(t, sb.ai.result, sb.student);
          if (Object.keys(mk2).length) { sb.ai.kpMarks = mk2; ch = true; }
        }
      });
    });
    return ch;
  }
  /* v20 演示：补拓展考查的评价数据，让「教学达成分析」达成趋势 6 线真正拉开（此前拓展技能零评价证据、拓展知识点 0 个）。
     ① 拓展技能证据：李老师在 CP1（三日游线路规划与成本）拓展融入「导游基础知识」内容——区域概况与历史文化解读、
        旅游资源评估与整合（不在课程标准、也不在任何已发布任务快照 → 达成率拆分计入拓展），
        对 CRS3 已交的 3 名学生单独评价 6 对证据（证据按 planId+student+sid 判重）；
     ② 拓展知识点：给 CRS3 / CRS5 已发布任务快照追加 2 个拓展知识点（旅游地理与交通网络、旅游景观分类与审美，
        ext:1），并给最近一次评价落在这些课次的学生（张晓雨·CRS5、李嘉豪 / 王思琪·CRS3）补知识点标注（只补缺）。
     幂等：重复执行不重复添加、不覆盖已有标注。 */
  function seedExtEvals(st) {
    if (!root.ASSESS_DATA) return false;
    var ch = false;
    var EXT_SK = ['K42effc8c6d', 'K043162d940'];   // 导游基础知识：区域概况与历史文化深度解读 / 旅游资源评估与整合
    var EXT_KP = [
      { id: 'Pa4943e91e5', name: '全国旅游地理与交通网络', type: '概念', core: '掌握全国主要旅游城市分布、铁路/航空/公路干线网络及区域可达性' },
      { id: 'P159253246e', name: '旅游景观分类与审美特征', type: '原理', core: '理解地文、水域、生物、天象、遗址、建筑、人文活动等资源的审美价值与组合规律' }
    ];
    var EV = [
      { student: '张晓雨', grades: ['优秀', '合格'], d: 27 },   // 10 月底拓展专题练习第一期（让拓展线跨两个月份、能画出折线）
      { student: '李嘉豪', grades: ['合格', '需改进'], d: 1 },
      { student: '王思琪', grades: ['需改进', '合格'], d: 1 }
    ];
    if (!st.evidence) st.evidence = [];
    var hasEv = function (pl, stu, sid) { return st.evidence.some(function (e) { return e.planId === pl && e.student === stu && e.sid === sid; }); };
    EV.forEach(function (x, i) {
      EXT_SK.forEach(function (sid, j) {
        if (hasEv('CP1', x.student, sid)) return;
        st.evidence.push({ id: uid('E'), student: x.student, sid: sid, grade: x.grades[j], tid: 'CRS3', planId: 'CP1', subAt: daysAgo(x.d, 21, 45 + i), by: st.teacher, at: daysAgo(x.d, 22, 10 + i * 2 + j) });
        ch = true;
      });
    });
    (st.courses || []).forEach(function (c) {
      if (c.id !== 'CRS3' && c.id !== 'CRS5') return;
      pubsOf(c).forEach(function (p) {
        var t = p && p.task; if (!t || !t.on) return;
        if (!Array.isArray(t.kpSnap)) t.kpSnap = snapKps(t);
        EXT_KP.forEach(function (k) {
          if (!t.kpSnap.some(function (x) { return x.id === k.id; })) { t.kpSnap.push(Object.assign({ ext: 1 }, k)); ch = true; }
          if (t.kpIds && t.kpIds.length && t.kpIds.indexOf(k.id) < 0) { t.kpIds.push(k.id); ch = true; }
        });
      });
    });
    var MARKS = { CRS3: { '李嘉豪': { 'Pa4943e91e5': 'miss', 'P159253246e': 'ok' }, '王思琪': { 'Pa4943e91e5': 'miss', 'P159253246e': 'miss' } }, CRS5: { '张晓雨': { 'Pa4943e91e5': 'ok', 'P159253246e': 'ok' } } };
    (st.courses || []).forEach(function (c) {
      var mk = MARKS[c.id]; if (!mk) return;
      (c.submissions || []).forEach(function (sb) {
        var m = mk[sb.student]; if (!m || !sb.teacher || !sb.teacher.kpMarks) return;
        Object.keys(m).forEach(function (k) { if (sb.teacher.kpMarks[k] == null) { sb.teacher.kpMarks[k] = m[k]; ch = true; } });
      });
    });
    return ch;
  }
  /* v21 修正：v20 只给拓展技能补了评价证据、没把它们写进 CRS3 的发布任务快照 skillIds，
     导致「已教」（teachScope 按发布快照统计）不含这 2 项、拓展列表漏掉它们，而拓展达成率又按证据算到了它们
     （口径不自洽）。此迁移把 2 项拓展技能补进 CRS3 发布任务快照（幂等，只补缺），
     使「拓展列表 = 拓展达成率的证据来源」完全对齐。 */
  function seedExtSkills(st) {
    var EXT_SK = ['K42effc8c6d', 'K043162d940'];
    var ch = false;
    (st.courses || []).forEach(function (c) {
      if (c.id !== 'CRS3') return;
      pubsOf(c).forEach(function (p) {
        var t = p && p.task; if (!t) return;
        if (!Array.isArray(t.skillIds)) t.skillIds = [];
        EXT_SK.forEach(function (sid) {
          if (t.skillIds.indexOf(sid) < 0) { t.skillIds.push(sid); ch = true; }
        });
      });
    });
    return ch;
  }
  /* 存量数据修复：旧版本种子的专业课没有写 ks（以前 load 每次重置掩盖了这一点），
     加载时按课程名从知识体系回填（幂等，只补空的专业课程，公共课程/已关联/手动新增的不动） */
  function repairEduKs(st) {
    try {
      var E = st.edu; if (!E || !E.courses) return;
      var K = kn(), byName = {};
      Object.keys(K.course).forEach(function (id) { byName[K.course[id].name] = id; });
      var changed = false;
      E.courses.forEach(function (c) {
        if (c.ks || c.ksHold || !c.type || c.type === '公共基础课程' || c.type === '公共基础课') return;
        var id = byName[c.name];
        if (id) { c.ks = id; c.ksVia = '预置'; c.ksBy = '专业负责人'; changed = true; }
      });
      if (changed) save(st);
    } catch (e) {}
  }
  /* 演示数据：留 3 门导游专业课未关联（ksHold 防止被 repairEduKs 回填），
     图谱中心「匹配课程」弹框里能看到「按名称匹配，待确认」，点「确认关联」真实写回 3 门；
     确认关联时清除 ksHold，之后行为与普通课程一致 */
  function seedKsDemo(st) {
    try {
      var E = st.edu; if (!E || !E.courses || E.ksDemo) return;
      var NAMES = ['模拟导游', '导游词创作与讲解', '导游英语'], n = 0;
      E.courses.forEach(function (c) {
        if (NAMES.indexOf(c.name) >= 0 && c.type && c.type !== '公共基础课程' && c.type !== '公共基础课') {
          c.ks = ''; c.ksName = ''; c.ksVia = ''; c.ksFrom = ''; c.ksBy = ''; c.ksAt = ''; c.ksHold = true; n++;
        }
      });
      E.ksDemo = true;
      if (n) save(st);
    } catch (e) {}
  }
  /* 实训资源（校内：实训室 / 设备 / 软件）：管理端「教务管理 › 实训资源管理」维护；能力测评的实训条件差距读这里。
     首次从能力测评原来预置的本校校内实训资源导入；校外基地第一阶段不在这里管 */
  function seedLabs(st) {
    if (!st.edu || st.edu.labs) return false;
    var A = root.ASSESS_DATA, base = (((A || {}).plans || {})['MAJOR-GUIDE'] || {}).labs || [], n = 0;
    st.edu.labs = base.filter(function (l) { return (l.kind || '校内') === '校内'; }).map(function (l) {
      return { id: 'LAB' + (++n), name: l.name, type: /机房|实训室/.test(l.name) ? '实训室' : '设备', conds: (l.conds || []).slice(), seats: l.seats || '', location: '', owner: '', desc: '', status: '启用', by: '超管', at: '2026-08-20 10:00' };
    });
    return true;
  }
  /* 课程类型：公共基础课程 / 专业基础课程 / 专业核心课程 / 专业拓展课程 / 其他（公共基础课程默认不计入技能达成）；预置两门公共基础课程，并给「大学英语」建一个课程计划 */
  function seedCourseType(st) {
    var E = st.edu;
    E.courses.forEach(function (c) { if (!c.type) c.type = '专业核心课程'; if (c.ks && !c.ksVia) { c.ksVia = '预置'; c.ksBy = '专业负责人'; } });
    if (E.courses.some(function (c) { return c.type === '公共基础课程'; })) return;
    var n = E.courses.length;
    E.courses.push({ id: 'EC' + (++n), name: '大学英语', code: 'GG001', majorId: '', type: '公共基础课程', desc: '全校公共基础课程', status: '启用', ks: '', by: '超管', at: '2026-08-20 10:05' });
    E.courses.push({ id: 'EC' + (++n), name: '思想道德与法治', code: 'GG002', majorId: '', type: '公共基础课程', desc: '全校公共基础课程', status: '启用', ks: '', by: '超管', at: '2026-08-20 10:06' });
    var en = E.courses[E.courses.length - 2], slots = [];
    for (var i = -2; i <= 3; i++) { var d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 1 + 7 * i); var day = fmt(d, false); slots.push({ id: uid('SL'), start: day + ' 10:00', end: day + ' 12:00' }); }
    st.plans.push({ id: 'CP6', courseId: '', eduCourseId: en.id, course: en.name, classIds: ['CL1'], teacher: '王老师', term: TERM, status: '启用', by: '超管', at: '2026-08-25 10:00', slots: slots });
  }

  /* ── 管理端教务基础数据 + 课程计划排课 ──
     edu.majors（树）/ grades / terms / courses（课程，可关联知识体系课程）；plans[].slots 为管理端排好的上课时间，老师建课次时从中选 */
  /* 节次时间：学校在「教务管理 › 节次时间管理」配置（edu.periods，按开始时间排序，第 N 节 = 第 N 行）；
     排课选「第 X 节 到 第 Y 节」，时间按配置带出；课表按节次分行，跨节的课跨行显示 */
  var DEF_PERIODS = [['08:00', '08:45'], ['08:55', '09:40'], ['10:00', '10:45'], ['10:55', '11:40'], ['14:00', '14:45'], ['14:55', '15:40'], ['16:00', '16:45'], ['16:55', '17:40'], ['19:00', '19:45'], ['19:55', '20:40']];
  // 存量已发布任务补知识点快照（按当前知识体系）；知识体系数据没加载的页面不补，下次在有数据的页面补
  function seedKpSnap(st) {
    if (!root.ASSESS_DATA) return false;
    var ch = false;
    (st.courses || []).forEach(function (c) { pubsOf(c).forEach(function (p) { var t = p.task; if (t && t.on && !t.kpSnap) { t.kpSnap = snapKps(t); ch = true; } }); });
    return ch;
  }
  function seedPeriods(st) {
    if (!st.edu || (st.edu.periods && st.edu.periods.length)) return false;
    st.edu.periods = DEF_PERIODS.map(function (x) { return { start: x[0], end: x[1] }; });
    // 首次启用节次：未发布课次对应的排课对齐到节次时间（已发布的不动）
    var pub = {}; (st.courses || []).forEach(function (c) { if (c.slotId && c.status === '已发布') pub[c.slotId] = 1; });
    (st.plans || []).forEach(function (p) { (p.slots || []).forEach(function (sl) {
      if (pub[sl.id]) return;
      var sp = periodSpan(st, sl.start, sl.end), t = periodTime(st, sl.start.slice(0, 10), sp[0], sp[1]);
      sl.pa = sp[0]; sl.pb = sp[1]; sl.start = t.start; sl.end = t.end;
    }); });
    syncSessions(st); return true;
  }
  function periods(st) {
    var ps = st && st.edu && st.edu.periods && st.edu.periods.length ? st.edu.periods : DEF_PERIODS.map(function (x) { return { start: x[0], end: x[1] }; });
    return ps.slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  }
  // 一段上课时间落在哪几节：与时间有重叠的节次 → [起, 止]（从 1 计）；都不重叠时取开始时间之后最近的一节
  function periodSpan(st, start, end) {
    var ps = periods(st), s = String(start).slice(11, 16), e = String(end || start).slice(11, 16), a = 0, b = 0;
    ps.forEach(function (p, i) { if (p.start < e && p.end > s) { if (!a) a = i + 1; b = i + 1; } });
    if (!a) { ps.some(function (p, i) { if (p.start >= s) { a = b = i + 1; return true; } }); if (!a) a = b = ps.length; }
    return [a, b];
  }
  function periodText(a, b) { return a === b ? '第' + a + '节' : '第' + a + '–' + b + '节'; }
  // 某天第 a 到 b 节的起止时间
  function periodTime(st, day, a, b) { var ps = periods(st); return { start: day + ' ' + ps[a - 1].start, end: day + ' ' + ps[b - 1].end }; }
  function periodOf(start) { return periodSpan(load(), start, start)[0]; }
  // 课次弹窗：切换「按节次 / 自定义时间段」两套时间输入的显示（内联 onchange 用）；
  // 用 style.display 而非 hidden 属性——.ff 的 display 规则会覆盖 [hidden] 的 UA 样式
  function switchTmode(sel) {
    var isC = sel.value === 'c', box = sel.closest('.fgrid') || document;
    [].slice.call(box.querySelectorAll('[data-perrow]')).forEach(function (x) { x.style.display = isC ? 'none' : ''; });
    [].slice.call(box.querySelectorAll('[data-custrow]')).forEach(function (x) { x.style.display = isC ? '' : 'none'; });
  }
  /* 周课表网格：行 = 学校配置的节次，列 = 7 天；items: [{start, end, html, ct}]（ct=1 自定义时间课次，排序靠后），
     跨节的课跨行显示，同一天同一段的课放在一起。
     2026-12-03 方案D：本周存在完全早于首节 / 晚于末节的课次时，网格首尾动态补「首节前 / 末节后」行（琥珀虚线、略矮，副标题为时间锚点）；落在节次间隙的时间仍就近映射节次行；无超界课时网格与原先完全一致。
     2026-12-03 方案G：同一格超过 2 张卡时只显示前 2 张 + 「还有 N 次 ›」折叠角标（常规课在前、自定义靠后、组内按开始时间升序），点角标由全局委托弹该时段课次列表 */
  var ttGroups = [];
  function ttGrid(st, days, today, items) {
    var ps = periods(st), wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'], keys = days.map(function (d) { return fmt(d, false); });
    var first = ps[0], last = ps[ps.length - 1];
    var hasEarly = items.some(function (it) { return String(it.end || it.start).slice(11, 16) <= first.start; });
    var hasLate = items.some(function (it) { return String(it.start).slice(11, 16) >= last.end; });
    var eo = hasEarly ? 1 : 0, lateRow = 2 + eo + ps.length;
    var rows = ['auto'];
    if (hasEarly) rows.push('minmax(44px,auto)');
    rows.push('repeat(' + ps.length + ',minmax(52px,auto))');
    if (hasLate) rows.push('minmax(44px,auto)');
    var h = '<div class="tt" style="grid-template-rows:' + rows.join(' ') + '"><div class="th" style="grid-row:1;grid-column:1">节次</div>';
    keys.forEach(function (k, j) { h += '<div class="th' + (k === today ? ' today' : '') + '" style="grid-row:1;grid-column:' + (j + 2) + '">' + wd[days[j].getDay()] + '<small>' + k.slice(5) + (k === today ? ' · 今天' : '') + '</small></div>'; });
    var edge = function (label, sub, r) {
      h += '<div class="ph" style="grid-row:' + r + ';grid-column:1;background:var(--warn-bg,#FAEEDA);border:1px dashed var(--warn,#BA7517)">' + label + '<br><span style="font-size:10.5px">' + sub + '</span></div>';
      keys.forEach(function (k, j) { h += '<div class="cell' + (k === today ? ' today' : '') + '" style="grid-row:' + r + ';grid-column:' + (j + 2) + '"></div>'; });
    };
    if (hasEarly) edge('首节前', first.start + ' 前', 2);
    ps.forEach(function (p, i) {
      var r = 2 + eo + i;
      h += '<div class="ph" style="grid-row:' + r + ';grid-column:1">第' + (i + 1) + '节<br><span class="mono" style="font-size:10.5px">' + p.start + '–' + p.end + '</span></div>';
      keys.forEach(function (k, j) { h += '<div class="cell' + (k === today ? ' today' : '') + '" style="grid-row:' + r + ';grid-column:' + (j + 2) + '"></div>'; });
    });
    if (hasLate) edge('末节后', last.end + ' 后', lateRow);
    var g = {}, order = [];
    items.slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; }).forEach(function (it) {
      var j = keys.indexOf(String(it.start).slice(0, 10)); if (j < 0) return;
      var s = String(it.start).slice(11, 16), e = String(it.end || it.start).slice(11, 16), pl;
      if (e <= first.start) pl = ['e', 0, 0];
      else if (s >= last.end) pl = ['l', 0, 0];
      else pl = ['p'].concat(periodSpan(st, it.start, it.end));
      var k = j + '|' + pl.join('|');
      if (!g[k]) { g[k] = { j: j, pl: pl, arr: [] }; order.push(k); }
      g[k].arr.push(it);
    });
    ttGroups = [];
    var MAXC = 2;
    order.forEach(function (k) { var x = g[k];
      x.arr.sort(function (a, b) { return (b.ct ? 0 : 1) - (a.ct ? 0 : 1) || (a.start < b.start ? -1 : 1); });
      var r1 = x.pl[0] === 'e' ? 2 : x.pl[0] === 'l' ? lateRow : 1 + eo + x.pl[1];
      var r2 = x.pl[0] === 'e' ? 3 : x.pl[0] === 'l' ? lateRow + 1 : 2 + eo + x.pl[2];
      var html = x.arr.slice(0, MAXC).map(function (it) { return it.html; }).join('');
      if (x.arr.length > MAXC) {
        ttGroups.push({ label: (x.pl[0] === 'e' ? '首节前' : x.pl[0] === 'l' ? '末节后' : periodText(x.pl[1], x.pl[2])) + ' · ' + wd[days[x.j].getDay()] + '（' + x.arr.length + ' 次课）', arr: x.arr });
        html += '<button type="button" class="tt-more" data-ttmore="' + (ttGroups.length - 1) + '">还有 ' + (x.arr.length - MAXC) + ' 次 ›</button>';
      }
      h += '<div class="tt-ev" style="grid-row:' + r1 + ' / ' + r2 + ';grid-column:' + (x.j + 2) + (x.arr.length > MAXC ? ';z-index:3' : '') + '">' + html + '</div>';
    });
    return h + '</div>';
  }
  // 「还有 N 次 ›」全局委托：弹该时段课次列表（列表内为原卡片段落，teacher-tasks 的 data-ttc 委托、course-plan 的只读卡都可直接复用）
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ttmore]'); if (!b) return;
    var g = ttGroups[+b.getAttribute('data-ttmore')]; if (!g) return;
    modal({ title: g.label, width: 380, body: g.arr.map(function (it) { return it.html; }).join('') });
  });
  var PERIODS = DEF_PERIODS;
  // 上课地点：院校维护一套，排课时选填（只存 id，改名后各页面跟着变）
  var DEF_PLACES = [
    { id: 'PL1', name: '导游实训楼 302', type: '校内实训室', seats: 60, status: '启用', desc: '' },
    { id: 'PL2', name: '模拟旅行社（实训楼 205）', type: '校内实训室', seats: 40, status: '启用', desc: '' },
    { id: 'PL3', name: '3D 模拟导游实训室', type: '校内实训室', seats: 30, status: '启用', desc: '' },
    { id: 'PL4', name: '旅游规划实训室', type: '校内实训室', seats: 45, status: '启用', desc: '' },
    { id: 'PL5', name: '多媒体教室 A201', type: '普通教室', seats: 120, status: '启用', desc: '' }
  ];
  function places(st) {
    var e = st.edu || (st.edu = {});
    if (!e.places) e.places = DEF_PLACES.map(function (x) { return Object.assign({}, x); });
    else e.places.forEach(function (p) {   // 旧数据没有容纳人数：按同名示例地点补上
      if (p.seats == null) { var d = DEF_PLACES.filter(function (x) { return x.id === p.id; })[0]; if (d) p.seats = d.seats; }
    });
    return e.places;
  }
  function placeName(st, id) { var p = places(st).filter(function (x) { return x.id === id; })[0]; return p ? p.name : ''; }
  function seedEdu(st) {
    if (st.edu) return;
    var by = '超管', at = '2026-08-05 16:06';
    var majors = [
      { id: 'M1', name: '旅游类', code: 'ZY001', parentId: null, status: '启用', desc: '旅游大类专业群', by: by, at: at },
      { id: 'M2', name: '导游', code: 'ZY001001', parentId: 'M1', status: '启用', desc: '专业代码 540102', by: by, at: at },
      { id: 'M3', name: '旅行社经营与管理', code: 'ZY001002', parentId: 'M1', status: '启用', desc: '', by: by, at: '2026-08-05 16:09' },
      { id: 'M4', name: '酒店管理与数字化运营', code: 'ZY001003', parentId: 'M1', status: '启用', desc: '', by: by, at: '2026-08-05 16:09' }
    ];
    var grades = ['2023', '2024', '2025', '2026'].map(function (y) { return { id: 'GR' + y, name: y + '级', code: y, status: '启用', by: by, at: '2026-08-18 15:48' }; });
    var terms = [
      { id: 'TM1', year: '2026-2027', term: '第一学期', start: '2026-09-01', end: '2027-01-31', status: '启用', by: by, at: '2026-08-05 16:20' },
      { id: 'TM0', year: '2025-2026', term: '第二学期', start: '2026-02-23', end: '2026-07-10', status: '启用', by: by, at: '2026-01-10 09:00' },
      { id: 'TM2', year: '2026-2027', term: '第二学期', start: '2027-02-22', end: '2027-07-09', status: '停用', by: by, at: '2026-08-05 16:22' }
    ];
    // 课程：知识体系里导游专业的课程都建为课程并关联；研学旅行管理与服务暂未关联（老师可在图谱中心为它建课程知识体系）
    var K = kn(), n = 0, courses = Object.keys(K.course).map(function (id) {
      n++; return { id: 'EC' + n, name: K.course[id].name, code: 'COURSE' + pad3(n), majorId: 'M2', desc: K.course[id].category ? K.course[id].category + '课程' : '', status: '启用', ks: id, by: by, at: '2026-08-20 10:00' };
    });
    courses.push({ id: 'EC' + (++n), name: '研学旅行管理与服务', code: 'COURSE' + pad3(n), majorId: 'M2', desc: '专业拓展课程', status: '启用', ks: '', by: by, at: '2026-10-20 14:00' });
    st.edu = { majors: majors, grades: grades, terms: terms, courses: courses };
    st.classes.forEach(function (c) { c.majorId = 'M2'; c.gradeId = 'GR2024'; c.status = '启用'; c.desc = c.desc || ''; c.by = by; c.at = '2026-08-20 09:30'; });
    st.classes.push({ id: 'CL3', name: '导游 2025级 1班', major: '导游', majorId: 'M2', gradeId: 'GR2025', status: '启用', desc: '', students: [], by: by, at: '2026-08-20 09:31' });
    st.classes.push({ id: 'CL4', name: '旅行社经营与管理 2024级 1班', major: '旅行社经营与管理', majorId: 'M3', gradeId: 'GR2024', status: '启用', desc: '', students: [], by: by, at: '2026-08-20 09:32' });
    // 课程计划：关联课程、状态，并把已建课次的时间作为已排课时间，再往后排几次未建课次的课
    st.plans.forEach(function (p) {
      var ec = courses.filter(function (c) { return c.name === p.course; })[0];
      p.eduCourseId = ec ? ec.id : ''; p.status = '启用'; p.by = by; p.at = '2026-08-25 10:00';
      var own = st.courses.filter(function (c) { return c.planId === p.id && c.source !== '补训课次'; });
      p.slots = own.map(function (c) { return { id: uid('SL'), start: c.start, end: c.end }; });
      var last = own.reduce(function (m, c) { return c.start > m ? c.start : m; }, daysAgo(7, 8, 0));
      var base = new Date(last.replace(' ', 'T')), pp = [1, 3, 5, 7][(p.id.charCodeAt(2) || 0) % 4], per = [DEF_PERIODS[pp - 1][0], DEF_PERIODS[pp][1]];
      for (var i = 1; i <= 3; i++) {
        var d = new Date(base); d.setDate(d.getDate() + 7 * i);
        var day = fmt(d, false); p.slots.push({ id: uid('SL'), start: day + ' ' + per[0], end: day + ' ' + per[1] });
      }
      p.slots.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    });
  }
  /* 专业树层级不限：补一个第三层专业方向，并在它下面建一个班级 */
  function seedMajorLevel(st) {
    var E = st.edu;
    if (E.majors.some(function (m) { return m.id === 'M5'; })) return;
    E.majors.push({ id: 'M5', name: '研学旅行方向', code: 'ZY001001001', parentId: 'M2', status: '启用', desc: '导游专业下设方向', by: '超管', at: '2026-08-05 16:12' });
    if (!st.classes.some(function (c) { return c.id === 'CL5'; })) st.classes.push({ id: 'CL5', name: '导游（研学旅行方向）2025级 1班', major: '研学旅行方向', majorId: 'M5', gradeId: 'GR2025', status: '启用', desc: '', students: [], by: '超管', at: '2026-08-20 09:33' });
  }
  /* ── 排课 → 课次：管理端每排一次课，教师端就有一个课次（source '排课'，带 slotId）──
     未发布的课次跟着排课改时间、随排课删除；已发布的锁定（管理端不能再改这次排课）。
     名称默认「课程名 · 第 N 次课」，N 是排课的稳定编号（slot.no）：删除中间课次不重排、新增取最大+1；老师没改过名称（autoName）的只随课程改名 / 编号初次分配更新。老师另建的课次 source '自建课次'，不带 slotId */
  /* 课程计划状态（不再手动停用，按课次自动算）：未排课 / 进行中 / 已结束 */
  function planState(st, p) {
    var ls = st.courses.filter(function (c) { return c.planId === p.id; });
    if (!ls.length) return '未排课';
    var now = new Date();
    return ls.some(function (c) { return new Date(String(c.end).replace(' ', 'T')) >= now; }) ? '进行中' : '已结束';
  }
  /* 时间冲突：同一天、同班级（任一班级占用即冲突）或同一授课老师、时间段重叠（排课生成的课次、老师另建的额外课次、补训课次都算）；
     classIds 可传数组（多班计划）或单个班级 id；except：自己（编辑时），可为单个课次或课次数组（用于跳过已查过的冲突继续找）；返回冲突的课次和它的课程计划 */
  function lessonConflict(st, classIds, teacher, start, end, except) {
    var ids = Array.isArray(classIds) ? classIds : [classIds], hit = null, day = String(start).slice(0, 10);
    st.courses.forEach(function (c) {
      // 已停用的课次时间已释放，不参与冲突判定（2026-11-19 课次停用/启用）
      if (hit || c === except || c.disabled || (except && except.indexOf && except.indexOf(c) >= 0) || String(c.start).slice(0, 10) !== day || !(c.start < end && c.end > start)) return;
      var q = st.plans.filter(function (x) { return x.id === c.planId; })[0]; if (!q) return;
      if (planClassIds(st, q).some(function (id) { return ids.indexOf(id) >= 0; }) || q.teacher === teacher) hit = { c: c, p: q };
    });
    return hit;
  }
  function syncSessions(st) {
    var changed = false;
    st.plans.forEach(function (p) {
      var slots = (p.slots || []).slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      // 稳定编号（2026-11-18 方案A）：编号是「教学次序标识」，存到 slot.no；旧数据没有 no 的按时间顺序补一次并持久化，名称不变。
      // 排课删除后编号不重排（出现空缺）；新增排课取最大编号+1（course-plan 分配）
      var mx = slots.reduce(function (a, s) { return Math.max(a, s.no || 0); }, 0);
      slots.forEach(function (sl) { if (!sl.no) { sl.no = ++mx; changed = true; } });
      var clsArr = planCls(st, p), cl = clsArr[0] || {};   // 多班合班时课次班级 = 全部班，major 沿用第一个班（仅展示用）
      slots.forEach(function (sl, i) {
        // 已停用的排课：时间已释放，不生成 / 不同步 / 不认领课次（2026-11-19 课次停用/启用）
        if (sl.disabled) return;
        var name = sl.name || (p.course + ' · 第 ' + sl.no + ' 次课');
        var c = st.courses.filter(function (x) { return x.planId === p.id && x.slotId === sl.id; })[0];
        // 旧数据：老师按已排时间建的课次，按开始时间认领；待教务审核的冲突课次不算（时间重叠 ≠ 同一次课）；
        // 自建课次、停用课次、审核替换顶替进来的课次（swappedIn）不被认领——它们不是这次排课
        if (!c) { c = st.courses.filter(function (x) { return x.planId === p.id && !x.slotId && x.source !== '补训课次' && x.source !== '自建课次' && !x.disabled && !x.swappedIn && x.status !== '待审核' && x.start === sl.start; })[0]; if (c) { c.slotId = sl.id; c.source = '排课'; changed = true; } }
        if (!c) {
          st.courses.push({ id: uid('CRS'), planId: p.id, slotId: sl.id, source: '排课', autoName: !sl.name, name: name, ktask: '', skillIds: [], classIds: planClassIds(st, p), major: cl.major || '', term: p.term, place: sl.place || '',
            start: sl.start, end: sl.end, status: '未发布', resIds: [], createdAt: fmt(new Date()), publish: null, publishes: [], submissions: [], feedbacks: [], learn: {} });
          changed = true; return;
        }
        if (c.status !== '已发布') {
          if (c.start !== sl.start || c.end !== sl.end) { c.start = sl.start; c.end = sl.end; changed = true; }
          if (c.autoName && c.name !== name) { c.name = name; changed = true; }
          if (c.place !== (sl.place || '')) { c.place = sl.place || ''; changed = true; }   // 排课地点变了，未发布课次跟着变
        }
      });
    });
    // 排课删掉了：未发布的课次一起删除
    for (var i = st.courses.length - 1; i >= 0; i--) {
      var c = st.courses[i];
      if (c.source !== '排课' || c.status === '已发布') continue;
      var p = st.plans.filter(function (x) { return x.id === c.planId; })[0];
      if (!p || !(p.slots || []).some(function (sl) { return sl.id === c.slotId; })) { st.courses.splice(i, 1); changed = true; }
    }
    return changed;
  }
  /* ── 课次技能从备课资源自动补上 ──
     课次还没有技能（或技能本来就是从资源补的，skillsFrom '资源'）时，取它关联的备课资源记下的技能；
     老师在「编辑」里改过技能后不再自动变；已发布、补训课次、公共基础课不动。老师确认发布即确认这些技能 */
  /* ── 演示数据去重：同一老师（或同一班级）同一时间段只保留一个课次（2026-12-03）──
     seed 时 seedEdu 会把已建课次的时间复制成 slots，syncSessions 又按这些 slots 生成一条同时间的排课空壳；
     不同课程计划的未来排课也可能撞到同一节次，于是出现「同一老师同一时间两门课」这种业务上不会出现的数据。
     只清理 未发布、无提交/发布/反馈/学习记录、非待审核、非停用/顶替 的排课空壳，并同步移除其 slot，
     否则 syncSessions 下次加载又会生成回来；有业务数据或老师自建的课次一律保留。幂等：无冗余时不写库。 */
  /* 演示数据（2026-12-07）：给 CP1 加一条「已停用」的教务排课，时间与现有启用课次完全重叠，用于演示「启用时冲突提示」。
     幂等：已有标记 sl.demoConflict 就跳过；课次与 slot 都 disabled，dedupeLessonConflicts 会跳过 disabled 课次，不会被清。 */
  function seedDisabledConflict(st) {
    var p = (st.plans || []).filter(function (x) { return x.id === 'CP1'; })[0];
    if (!p || !(p.slots || []).length) return false;
    if ((p.slots || []).some(function (s) { return s.demoConflict; })) return false;
    var src = p.slots.filter(function (s) { return !s.disabled; })[0];
    if (!src) return false;
    var sl = { id: uid('SL'), start: src.start, end: src.end, no: 0, disabled: true, demoConflict: true };
    p.slots.push(sl);
    p.slots.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    var c = { id: uid('CRS'), planId: 'CP1', ktask: (st.courses.filter(function (x) { return x.planId === 'CP1'; })[0] || {}).ktask || '',
      name: '客户接待与服务礼仪（备用排课·演示）', major: '导游', source: '排课', term: p.term, status: '未发布',
      classIds: (p.classIds || []).slice(), slotId: sl.id, start: sl.start, end: sl.end, disabled: true, demoConflict: true,
      skillIds: [], resIds: [], publish: null, publishes: [], submissions: [], feedbacks: [], learn: {}, createdAt: '2026-12-07 17:00', autoName: false };
    st.courses.push(c);
    return true;
  }
  /* 演示数据（2026-12-08）：老师自建课次与教务排课冲突、提交教务审核的待办（「课程计划 › 课次审核」默认列表）。
     每条 = 一条教务排课（未发布，审核通过时可停用）+ 老师自建课次（待审核）+ 审核单；
     时间取未来 30 天内同班级 / 同老师都没有课的空档（含该计划已有排课），避免与演示数据其他课次撞车。
     幂等：已有 demoAudit 审核单就跳过。 */
  function seedAuditReqs(st) {
    if (!st.plans || !st.courses) return false;
    st.lessonReqs = st.lessonReqs || [];
    if (st.lessonReqs.some(function (q) { return q.demoAudit; })) return false;
    // win = 教务排课时间段（第 X–Y 节），tw = 老师自建课次时间段（与排课有重叠，老师不想改时间）
    var CASES = [
      { planId: 'CP1', name: '客户需求复盘与咨询演练', at: daysAgo(1, 19, 20), from: 3, win: ['14:00', '15:40'], tw: ['14:00', '16:00'] },
      { planId: 'CP4', name: '景区导览模拟带团（补练）', at: daysAgo(1, 21, 8), from: 5, win: ['10:00', '11:40'], tw: ['10:00', '12:00'] },
      { planId: 'CP3', name: '线路方案点评与优化', at: daysAgo(0, 9, 12), from: 8, win: ['16:00', '17:40'], tw: ['16:00', '18:00'] }
    ];
    var made = 0, usedDay = {};
    CASES.forEach(function (cs) {
      var p = st.plans.filter(function (x) { return x.id === cs.planId; })[0];
      if (!p) return;
      var ids = planClassIds(st, p), tm = null;
      for (var k = cs.from; k <= cs.from + 27 && !tm; k++) {
        var d = new Date(); d.setDate(d.getDate() + k);
        if (d.getDay() === 0 || d.getDay() === 6) continue;   // 跳过周末
        var day = fmt(d, false), s0 = day + ' ' + cs.win[0], e0 = day + ' ' + cs.win[1];
        if (usedDay[day]) continue;   // 三条演示分散在不同天
        if (lessonConflict(st, ids, p.teacher, s0, e0)) continue;   // 同班或同老师这天这个时段已有课
        if ((p.slots || []).some(function (sl) { return !sl.disabled && String(sl.start).slice(0, 10) === day && sl.start < e0 && sl.end > s0; })) continue;
        tm = { start: s0, end: e0 }; usedDay[day] = 1;
      }
      if (!tm) return;
      var no = (p.slots || []).reduce(function (a, s2) { return Math.max(a, s2.no || 0); }, 0) + 1;
      var sl = { id: uid('SL'), start: tm.start, end: tm.end, no: no };
      p.slots = p.slots || []; p.slots.push(sl); p.slots.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      var cls = ids.slice(), major = (planCls(st, p)[0] || {}).major || '';
      var admin = { id: uid('CRS'), planId: p.id, slotId: sl.id, source: '排课', autoName: true, name: p.course + ' · 第 ' + no + ' 次课',
        ktask: '', skillIds: [], classIds: cls, major: major, term: p.term, start: tm.start, end: tm.end, status: '未发布',
        resIds: [], createdAt: tm.start.slice(0, 10) + ' 08:30', publish: null, publishes: [], submissions: [], feedbacks: [], learn: {} };
      var day2 = tm.start.slice(0, 10);
      var te = { id: uid('CRS'), planId: p.id, source: '自建课次', name: cs.name, classIds: cls.slice(), major: major, term: p.term,
        start: day2 + ' ' + cs.tw[0], end: day2 + ' ' + cs.tw[1], status: '待审核', ktask: '', ktasks: [], skillIds: [], resIds: [],
        createdAt: cs.at, publish: null, publishes: [], submissions: [], feedbacks: [], learn: {} };
      st.courses.push(admin, te);
      st.lessonReqs.push({ id: uid('LRQ'), demoAudit: true, courseId: te.id, planId: p.id, course: te.name, teacher: p.teacher,
        klass: planClsTxt(st, p), time: te.start.slice(0, 16) + '–' + te.end.slice(11),
        conflict: planClsTxt(st, p) + ' 这时有《' + p.course + '》（' + tm.start.slice(5, 16) + '–' + tm.end.slice(11) + '）',
        conflictId: admin.id, status: '待审核', at: cs.at });
      made++;
    });
    return made > 0;
  }
  function dedupeLessonConflicts(st) {
    var plans = st.plans || [], courses = st.courses || [];
    var planOf = function (c) { return plans.filter(function (p) { return p.id === c.planId; })[0]; };
    var classesOf = function (c) { return planClassIds(st, planOf(c)); };
    var teacherOf = function (c) { var p = planOf(c); return p ? p.teacher : ''; };
    var hasData = function (c) {
      return c.status === '已发布' || !!c.publish || (c.publishes || []).length > 0 ||
        (c.submissions || []).length > 0 || (c.feedbacks || []).length > 0 || Object.keys(c.learn || {}).length > 0;
    };
    var isShell = function (c) {
      // 被课次审核单引用的排课不是空壳：它是审核单里「原冲突排课」，通过时要停用、驳回后也要留着
      if (audited[c.id]) return false;
      return c.source === '排课' && c.autoName && !c.disabled && c.status !== '待审核' && !c.swappedIn && !hasData(c);
    };
    var audited = {};
    (st.lessonReqs || []).forEach(function (q) { if (q.conflictId) audited[q.conflictId] = 1; });
    var drop = {}, cs = courses.filter(function (c) { return !c.disabled && c.start && c.end; });
    var conflict = function (a, b) {
      if (String(a.start).slice(0, 10) !== String(b.start).slice(0, 10)) return false;
      if (!(a.start < b.end && b.start < a.end)) return false;
      var ta = teacherOf(a), tb = teacherOf(b);
      var cls = classesOf(a), sameCls = cls.some(function (id) { return classesOf(b).indexOf(id) >= 0; });
      return (ta && ta === tb) || sameCls;
    };
    // 反复扫描：卷入冲突的排课空壳全部清除；冲突双方都是真实课次（已发布/自建）时不动，避免误删演示数据
    var pass = true;
    while (pass) {
      pass = false;
      var live = cs.filter(function (c) { return !drop[c.id]; });
      for (var i = 0; i < live.length; i++) {
        for (var j = i + 1; j < live.length; j++) {
          var a = live[i], b = live[j];
          if (!conflict(a, b)) continue;
          var sa = isShell(a), sb = isShell(b);
          if (!sa && !sb) continue;
          if (sa) { drop[a.id] = 1; pass = true; }
          if (sb) { drop[b.id] = 1; pass = true; }
        }
      }
    }
    var ids = Object.keys(drop);
    if (!ids.length) return false;
    st.courses = courses.filter(function (c) {
      if (!drop[c.id]) return true;
      var p = planOf(c);
      if (p && p.slots && c.slotId) p.slots = p.slots.filter(function (sl) { return sl.id !== c.slotId; });
      return false;
    });
    return true;
  }
  function fillSkillsFromRes(st, c) {
    if (!c || c.status === '已发布' || c.remedy) return false;
    var p = st.plans.filter(function (x) { return x.id === c.planId; })[0];
    if (!p || planKind(st, p) === 'public') return false;
    if ((c.skillIds || []).length && c.skillsFrom !== '资源') return false;
    var K = kn(), out = [];
    (c.resIds || []).forEach(function (id) { var r = st.resources.filter(function (x) { return x.id === id; })[0]; ((r && r.skillIds) || []).forEach(function (s) { if (K.skill[s] && out.indexOf(s) < 0) out.push(s); }); });
    c.skillIds = out; c.skillsFrom = out.length ? '资源' : '';
    return true;
  }
  /* ── 学生档案（教务 › 学生管理）──
     edu.students：学号、姓名、班级、学籍状态（在读 / 休学 / 毕业）、所属组织、联系方式、账号是否开通；
     班级的 students（姓名名单）只含在读学生，由 syncRoster 按档案生成，任务发布、学情都读它 */
  function seedStudents(st) {
    var E = st.edu;
    if (E.students) return;
    var by = '超管', at = '2026-08-20 10:30', n = 0, out = [];
    function add(name, classId, status, extra) {
      n++;
      var cl = st.classes.filter(function (c) { return c.id === classId; })[0] || {}, yr = String(cl.gradeId || 'GR2024').slice(2);
      out.push(Object.assign({ id: 'ST' + n, sno: yr + '0101' + ('0' + n).slice(-2), name: name, classId: classId, status: status, orgId: 'ORG-GUIDE-ROOM',
        phone: '139' + String(20260000 + n * 37).slice(-8), idCard: '330102' + (2004 + (n % 3)) + '0' + (1 + n % 9) + '1' + (n % 9) + ('00' + n).slice(-3) + 'X', account: true, by: by, at: at }, extra || {}));
    }
    if (!st.classes.some(function (c) { return c.id === 'CL6'; })) st.classes.push({ id: 'CL6', name: '导游 2023级 1班', major: '导游', majorId: 'M2', gradeId: 'GR2023', status: '启用', desc: '已毕业班级', students: [], by: by, at: '2026-08-20 09:34' });
    st.classes.forEach(function (c) { (c.students || []).forEach(function (nm) { add(nm, c.id, '在读'); }); });
    add('周子墨', 'CL2', '休学', { desc: '2026-09 因病休学一年' });
    add('吴思远', 'CL3', '在读', { account: false });
    add('郑可欣', 'CL3', '在读', { account: false });
    add('钱一凡', 'CL6', '毕业');
    add('冯晓彤', 'CL6', '毕业', { account: false });
    E.students = out;
    syncRoster(st);
  }
  // 班级名单 = 该班在读学生（保留档案顺序）
  function syncRoster(st) {
    st.classes.forEach(function (c) { c.students = st.edu.students.filter(function (s) { return s.classId === c.id && s.status === '在读'; }).map(function (s) { return s.name; }); });
  }
  // 学生是否已有学习记录（已提交的任务、反馈、证据、成长记录）
  function studentHasRecords(st, name) {
    return st.courses.some(function (c) { return (c.submissions || []).some(function (x) { return x.student === name && x.status !== '未提交'; }) || (c.feedbacks || []).some(function (x) { return x.student === name; }); }) ||
      (st.evidence || []).some(function (e) { return e.student === name; }) || !!((st.stuGrowth || {})[name] || []).length;
  }
  /* ── 专业树（层级不限）── */
  function majorOf(E, id) { return E.majors.filter(function (m) { return m.id === id; })[0]; }
  // 从最上层到该节点的链
  function majorChain(E, id) { var out = [], m = majorOf(E, id), guard = 0; while (m && guard++ < 50) { out.unshift(m); m = m.parentId ? majorOf(E, m.parentId) : null; } return out; }
  function majorPath(E, id) { var c = majorChain(E, id); return c.length ? c.map(function (m) { return m.name; }).join(' › ') : ''; }
  function majorTop(E, id) { return majorChain(E, id)[0] || null; }
  // 该节点及其全部下级的 id
  function majorSubIds(E, id) {
    var out = [id], i = 0;
    while (i < out.length) { var p = out[i++]; E.majors.forEach(function (m) { if (m.parentId === p && out.indexOf(m.id) < 0) out.push(m.id); }); }
    return out;
  }
  // 按树的顺序（先序）展开，附带层级 depth
  function majorTree(E) {
    var out = [];
    (function walk(pid, d) { E.majors.filter(function (m) { return (m.parentId || null) === pid; }).forEach(function (m) { out.push({ m: m, depth: d }); walk(m.id, d + 1); }); })(null, 0);
    return out;
  }
  function pad3(n) { return ('00' + n).slice(-3); }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  /* ── 期间 ── */
  function periodRange(p) {
    var now = new Date(), a = new Date(now), b = new Date(now);
    if (p === 'week') { var d = (now.getDay() + 6) % 7; a.setDate(now.getDate() - d); a.setHours(0, 0, 0, 0); b = new Date(a); b.setDate(a.getDate() + 7); }
    else if (p === 'month') { a = new Date(now.getFullYear(), now.getMonth(), 1); b = new Date(now.getFullYear(), now.getMonth() + 1, 1); }
    else if (p === 'year') { a = new Date(2026, 8, 1); b = new Date(2027, 7, 1); }
    else { a = new Date(2026, 8, 1); b = new Date(2027, 1, 1); }
    return { a: a, b: b, label: p === 'term' ? TERM + ' 2026-09-01 ~ 2027-01-31' : fmt(a, false) + ' ~ ' + fmt(new Date(b - 864e5), false) };
  }
  function inRange(s, r) { var d = new Date(String(s).replace(' ', 'T')); return d >= r.a && d < r.b; }
  function addGrowth(st, rec) { st.growth.unshift(Object.assign({ id: uid('G'), at: fmt(new Date()) }, rec)); }

  /* ── 轻提示 ── */
  var toastT = 0;
  function toast(msg) {
    var t = document.getElementById('tkToast');
    if (!t) { t = document.createElement('div'); t.id = 'tkToast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2200);
  }

  /* ── 抽屉（可叠加） ── */
  var stack = [];
  function drawer(o) {
    var sc = document.createElement('div'); sc.className = 'tdr-scrim';
    var el = document.createElement('div'); el.className = 'tdr'; el.style.width = 'min(' + (o.width || 720) + 'px, 96vw)';
    el.innerHTML = '<div class="tdr-h"><b>' + esc(o.title) + '</b>' + (o.sub ? '<span class="sub">' + esc(o.sub) + '</span>' : '') + (o.tag || '') +
      '<span class="sp"></span><button class="x" type="button" data-tk-close aria-label="关闭">✕</button></div><div class="tdr-b"></div>' + (o.foot ? '<div class="tdr-f"></div>' : '');
    var z = 480 + stack.length * 20; sc.style.zIndex = z; el.style.zIndex = z + 1;   // 后打开的抽屉 / 弹窗叠在上面
    document.body.appendChild(sc); document.body.appendChild(el);
    var api = { el: el, body: el.querySelector('.tdr-b'), foot: el.querySelector('.tdr-f'), close: close, onClose: o.onClose };
    function close() { var i = stack.indexOf(api); if (i >= 0) stack.splice(i, 1); sc.remove(); el.remove(); if (api.onClose) api.onClose(); }
    sc.addEventListener('click', close);
    el.querySelector('[data-tk-close]').addEventListener('click', close);
    if (o.body != null) api.body.innerHTML = o.body;
    if (o.foot) api.foot.innerHTML = o.foot;
    stack.push(api); return api;
  }
  function modal(o) {
    var sc = document.createElement('div'); sc.className = 'tmd-scrim';
    sc.innerHTML = '<div class="tmd" style="width:min(' + (o.width || 560) + 'px,100%)"><div class="tmd-h"><b>' + esc(o.title) + '</b><button class="x" type="button" data-tk-close aria-label="关闭">✕</button></div>' +
      '<div class="tmd-b">' + (o.body || '') + '</div><div class="tmd-f">' + (o.foot || '') + '</div></div>';
    sc.style.zIndex = 480 + stack.length * 20 + 10;
    document.body.appendChild(sc);
    var api = { el: sc, body: sc.querySelector('.tmd-b'), foot: sc.querySelector('.tmd-f'), close: close };
    function close() { var i = stack.indexOf(api); if (i >= 0) stack.splice(i, 1); sc.remove(); }
    sc.addEventListener('click', function (e) { if (e.target === sc) close(); });
    sc.querySelector('[data-tk-close]').addEventListener('click', close);
    stack.push(api); return api;
  }
  function confirmBox(msg, ok) {
    var m = modal({ title: '确认', width: 400, body: '<p style="font-size:13px;margin:4px 0 8px">' + esc(msg) + '</p>', foot: '<button class="btn-s" data-c>取消</button><button class="btn" data-o style="height:32px">确定</button>' });
    m.foot.querySelector('[data-c]').onclick = m.close;
    m.foot.querySelector('[data-o]').onclick = function () { m.close(); ok(); };
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stack.length) stack[stack.length - 1].close(); });

  /* ── 表单引擎 ──
     字段：{k, label, type:text|number|date|datetime|select|textarea|switch|chips|files, options, req, ai, full, ph, accept, max} */
  function fieldHTML(f, v) {
    var id = 'f_' + f.k, req = f.req ? ' req' : '';
    var head = '<span class="lh"><span class="' + req + '">' + esc(f.label) + '</span><span class="sp"></span>' + (f.ai ? '<button type="button" class="ai-btn" data-ai="' + f.k + '">AI润色</button>' : '') + '</span>';
    var body;
    // 带搜索的下拉：options 可以是字符串，或 {v, sub}（sub 为辅助说明，参与搜索）；值写在隐藏的 data-f 上，配合 bindSearchSelect 使用
    if (f.type === 'searchselect') body = '<div class="ss" data-ss><input type="hidden" data-f="' + f.k + '" value="' + esc(v || '') + '">' +
      '<input class="ss-in" id="' + id + '" type="text" autocomplete="off" placeholder="' + esc(f.ph || '输入关键字搜索') + '" value="' + esc(v || '') + '">' +
      '<div class="ss-dd" hidden>' + f.options.map(function (o) { var x = typeof o === 'string' ? { v: o } : o; return '<button type="button" data-ssv="' + esc(x.v) + '" data-sst="' + esc(x.v + ' ' + (x.sub || '')) + '">' + esc(x.v) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join('') + '<div class="ss-empty" hidden>没有匹配的选项</div></div></div>';
    else if (f.type === 'select') body = '<select id="' + id + '" data-f="' + f.k + '"><option value="">请选择</option>' + f.options.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    else if (f.type === 'textarea') body = '<textarea id="' + id + '" data-f="' + f.k + '" placeholder="' + esc(f.ph || '请输入') + '" maxlength="' + (f.max || 500) + '">' + esc(v || '') + '</textarea>';
    else if (f.type === 'switch') body = '<span class="lh"><button type="button" class="sw" data-f="' + f.k + '" data-sw aria-pressed="' + (!!v) + '"></button><span class="note" style="font-size:12px;color:var(--muted)">' + esc(f.ph || '') + '</span></span>';
    else if (f.type === 'chips') body = '<div class="chips2" data-f="' + f.k + '" data-chips>' + f.options.map(function (o) { return '<button type="button" aria-pressed="' + ((v || []).indexOf(o) >= 0) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
    else if (f.type === 'files') body = '<div data-f="' + f.k + '" data-files>' + (f.ro ? '' : '<label class="upl">' + esc(f.upLabel || '点击上传' + (f.ph ? '，' + esc(f.ph) : '')) + '<input type="file" multiple hidden' + (f.accept ? ' accept="' + f.accept + '"' : '') + '></label>') + '<div class="flist">' + (v || []).map(function (x) { return fileRow(x, f.ro); }).join('') + '</div></div>';
    else body = '<input id="' + id + '" data-f="' + f.k + '" type="' + (f.type === 'datetime' ? 'datetime-local' : f.type || 'text') + '" value="' + esc(f.type === 'datetime' && v ? String(v).replace(' ', 'T') : v || '') + '" placeholder="' + esc(f.ph || '请输入') + '">';
    return '<div class="ff' + (f.full || f.type === 'textarea' || f.type === 'files' || f.type === 'chips' ? ' full' : '') + '">' + head + body + '</div>';
  }
  function fileRow(x, ro) { return '<div class="fitem" data-file="' + esc(x.name) + '"><span class="fi" style="background:#7f63d8">' + esc((x.name.split('.').pop() || 'F').slice(0, 3).toUpperCase()) + '</span><span class="fn">' + esc(x.name) + '<small>' + esc(x.size || '') + '</small></span>' + (ro ? '' : '<button type="button" class="lk del" data-rmfile>删除</button>') + '</div>'; }
  /* 带搜索的下拉：点开列出全部，输入即过滤（名称和辅助说明都参与），↑↓ 选择、回车确定、Esc 关闭；
     只能选列表里的项，输入了列表外的内容失焦后恢复原选择；选中后在隐藏的 data-f 上触发 change */
  function bindSearchSelect(root) {
    [].forEach.call(root.querySelectorAll('[data-ss]'), function (box) {
      var hid = box.querySelector('input[type=hidden]'), inp = box.querySelector('.ss-in'), dd = box.querySelector('.ss-dd'), cur = -1;
      var opts = function () { return [].slice.call(dd.querySelectorAll('[data-ssv]')).filter(function (b) { return !b.hidden; }); };
      function place() { var r = inp.getBoundingClientRect(); dd.style.left = r.left + 'px'; dd.style.top = (r.bottom + 4) + 'px'; dd.style.width = Math.max(r.width, 320) + 'px'; }
      function filter(q) {
        q = (q || '').trim().toLowerCase(); var n = 0;
        [].forEach.call(dd.querySelectorAll('[data-ssv]'), function (b) { var on = !q || b.getAttribute('data-sst').toLowerCase().indexOf(q) >= 0; b.hidden = !on; b.classList.toggle('sel', b.getAttribute('data-ssv') === hid.value); if (on) n++; });
        dd.querySelector('.ss-empty').hidden = n > 0; cur = -1; mark();
      }
      function mark() { opts().forEach(function (b, i) { b.classList.toggle('on', i === cur); }); var o = opts()[cur]; if (o) o.scrollIntoView({ block: 'nearest' }); }
      function open() { if (inp.disabled) return; place(); dd.hidden = false; filter(inp.value === hid.value ? '' : inp.value); }
      function close() { dd.hidden = true; }
      function pick(v) { var ch = hid.value !== v; hid.value = v; inp.value = v; close(); if (ch) hid.dispatchEvent(new Event('change', { bubbles: true })); }
      inp.addEventListener('focus', function () { inp.select(); open(); });
      inp.addEventListener('click', open);
      inp.addEventListener('input', function () { if (dd.hidden) { place(); dd.hidden = false; } filter(inp.value); });
      inp.addEventListener('keydown', function (e) {
        var l = opts();
        if (e.key === 'ArrowDown') { e.preventDefault(); if (dd.hidden) open(); cur = Math.min(cur + 1, l.length - 1); mark(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); cur = Math.max(cur - 1, 0); mark(); }
        else if (e.key === 'Enter') { e.preventDefault(); var o = l[cur] || (l.length === 1 ? l[0] : null); if (o) pick(o.getAttribute('data-ssv')); }
        else if (e.key === 'Escape') { e.stopPropagation(); inp.value = hid.value; close(); }
      });
      inp.addEventListener('blur', function () { setTimeout(function () { if (!dd.hidden) close(); if (inp.value !== hid.value) { if (!inp.value.trim()) pick(''); else inp.value = hid.value; } }, 150); });
      dd.addEventListener('mousedown', function (e) { e.preventDefault(); var b = e.target.closest('[data-ssv]'); if (b) pick(b.getAttribute('data-ssv')); });
      var sc = box.closest('.tmd-b, .tdr-b'); if (sc) sc.addEventListener('scroll', function () { if (!dd.hidden) place(); });
      window.addEventListener('resize', function () { if (!dd.hidden) place(); });
    });
  }
  function formHTML(fields, v) { v = v || {}; return '<div class="fgrid">' + fields.map(function (f) { return fieldHTML(f, v[f.k]); }).join('') + '</div>'; }
  function bindForm(root) {
    root.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-sw]'))) { t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') !== 'true'); t.dispatchEvent(new Event('change', { bubbles: true })); return; }
      if ((t = e.target.closest('[data-chips] button'))) { t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') !== 'true'); return; }
      if ((t = e.target.closest('[data-rmfile]'))) { t.closest('.fitem').remove(); return; }
      if ((t = e.target.closest('[data-ai]'))) {
        var ta = root.querySelector('[data-f="' + t.getAttribute('data-ai') + '"]');
        if (!ta.value.trim()) { toast('请先填写内容，再用 AI 润色'); return; }
        ta.value = polish(ta.value); toast('已润色，可继续修改'); return;
      }
    });
    root.addEventListener('change', function (e) {
      if (e.target.type === 'file') {
        var box = e.target.closest('[data-files]').querySelector('.flist');
        [].forEach.call(e.target.files, function (f) { box.insertAdjacentHTML('beforeend', fileRow({ name: f.name, size: f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.ceil(f.size / 1024) + ' KB' })); });
        e.target.value = '';
      }
    });
  }
  // 演示用的 AI 润色：整理标点与分句
  function polish(s) {
    var t = s.trim().replace(/\s+/g, ' ').replace(/,/g, '，').replace(/;/g, '；').replace(/([^。！？])$/, '$1。');
    return t.split(/(?<=[。！？])/).map(function (x) { return x.trim(); }).filter(Boolean).join('');
  }
  function readForm(root, fields) {
    var v = {}, bad = [];
    fields.forEach(function (f) {
      var el = root.querySelector('[data-f="' + f.k + '"]'); if (!el) return;
      var val;
      if (f.type === 'switch') val = el.getAttribute('aria-pressed') === 'true';
      else if (f.type === 'chips') val = [].map.call(el.querySelectorAll('button[aria-pressed="true"]'), function (b) { return b.textContent; });
      else if (f.type === 'files') val = [].map.call(el.querySelectorAll('.fitem'), function (x) { return { name: x.getAttribute('data-file'), size: (x.querySelector('small') || {}).textContent || '' }; });
      else val = (el.value || '').trim();
      if (f.type === 'datetime' && val) val = val.replace('T', ' ');
      v[f.k] = val;
      var empty = f.type === 'chips' || f.type === 'files' ? !val.length : f.type === 'switch' ? false : !val;
      if (el.classList) el.classList.toggle('err', !!(f.req && empty));
      if (f.req && empty) bad.push(f.label);
    });
    return { v: v, bad: bad };
  }

  var FT_COLOR = { '课件': '#7f63d8', '教案': '#10b981', '图片': '#0ea5e9', '情景互动游戏': '#f59e0b', '视频': '#ef4444', '文档': '#ef4444', '语音': '#0ea5e9', '文字': '#7f63d8' };
  root.TK = { load: load, save: save, reset: function () { localStorage.removeItem(KEY); }, fmt: fmt, uid: uid, esc: esc, TERM: TERM,
    periodRange: periodRange, inRange: inRange, addGrowth: addGrowth, addStuGrowth: addStuGrowth, STU_STAR: STU_STAR, toast: toast, drawer: drawer, modal: modal, confirm: confirmBox, pubsOf: pubsOf, pubFileIds: pubFileIds,
    formHTML: formHTML, bindForm: bindForm, bindSearchSelect: bindSearchSelect, readForm: readForm, fileRow: fileRow, FT_COLOR: FT_COLOR,
    TERM: TERM, PERIODS: PERIODS, places: places, placeName: placeName, DEF_PLACES: DEF_PLACES, periodOf: periodOf, periods: periods, periodSpan: periodSpan, periodText: periodText, periodTime: periodTime, switchTmode: switchTmode, ttGrid: ttGrid,
    kn: kn, skillName: skillName, registerCustomNodes: registerCustomNodes, kpsUnion: kpsUnion, courseKps: courseKps, kpById: kpById, kpCount: kpCount, kpHTML: kpHTML, kpCrit: kpCrit, kpCritDefault: kpCritDefault, kpCritHTML: kpCritHTML, taskKps: taskKps, snapKps: snapKps, aiKpMarks: aiKpMarks, aiKpMarksOf: aiKpMarksOf, kpMarksOf: kpMarksOf, stdSkillMap: stdSkillMap, stdKpMap: stdKpMap, extTag: extTag, graphSystems: graphSystems, importGks: importGks, planTasks: planTasks, planKind: planKind, planKsId: planKsId, eduCourse: eduCourse, ensureKs: ensureKs, planClassIds: planClassIds, planCls: planCls, planStus: planStus, planClsTxt: planClsTxt, planMajors: planMajors,
    syncRoster: syncRoster, syncSessions: syncSessions, planState: planState, lessonConflict: lessonConflict, fillSkillsFromRes: fillSkillsFromRes, syncResTags: syncResTags, ensureAssetFile: ensureAssetFile, studentHasRecords: studentHasRecords, majorPath: majorPath, majorTop: majorTop, majorSubIds: majorSubIds, majorTree: majorTree, majorChain: majorChain, GRADES: GRADES, genCriteria: genCriteria, overall: overall, addEvidence: addEvidence };
})(window);
