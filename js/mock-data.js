/* 权限管理升级 Demo · mock 数据 + 演示数据存储
 * 纯数据：初始数据（INITIAL）+ 浏览器 localStorage 读写 + 重置。
 * 数据之间靠 id 互相关联，引用关系见 docs/permission-demo-plan.md 第 7 节。
 * UMD：浏览器挂 window.DEMO；Node 可 require（localStorage 不存在时退化为内存存储，供测试用）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DEMO = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STORAGE_KEY = 'permission-demo-state';
  var DATA_VERSION = 20; // 数据版本：seed 结构变更时 +1，旧 localStorage 缓存自动失效（v20：清理 ACC-LI 历史遗留的超级管理员角色分配，超级管理员仅由平台创建）

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /* ── 组织类型 ── */
  var ORG_TYPES = [
    { id: 'OT-ORG',    name: '院校' },
    { id: 'OT-CAMPUS', name: '校区' },
    { id: 'OT-COLLEGE',name: '学院' },
    { id: 'OT-DEPT',   name: '系' },
    { id: 'OT-ROOM',   name: '教研室' },
    { id: 'OT-DIV',    name: '部门' },
    { id: 'OT-MAJORDEPT', name: '专业部' }
  ];

  /* ── 组织树 ── */
  var ORGS = [
    { id: 'ORG-ROOT', name: '某职业技术学院', code: 'ORG-ROOT', typeId: 'OT-ORG', parentId: null, sort: 0, status: 'enabled', desc: '根节点（院校）' },
    { id: 'ORG-EAST', name: '东校区', code: 'CMP-EAST', typeId: 'OT-CAMPUS', parentId: 'ORG-ROOT', sort: 1, status: 'enabled', desc: '' },
    { id: 'ORG-TOURISM', name: '旅游学院', code: 'COL-TOURISM', typeId: 'OT-COLLEGE', parentId: 'ORG-EAST', sort: 1, status: 'enabled', desc: '' },
    { id: 'ORG-TOUR-DEPT', name: '旅游管理系', code: 'DEP-TOUR', typeId: 'OT-DEPT', parentId: 'ORG-TOURISM', sort: 1, status: 'enabled', desc: '' },
    { id: 'ORG-GUIDE-ROOM', name: '导游教研室', code: 'ROOM-GUIDE', typeId: 'OT-ROOM', parentId: 'ORG-TOUR-DEPT', sort: 1, status: 'enabled', desc: '' },
    { id: 'ORG-HOTEL', name: '酒店学院', code: 'COL-HOTEL', typeId: 'OT-COLLEGE', parentId: 'ORG-EAST', sort: 2, status: 'enabled', desc: '' },
    { id: 'ORG-WEST', name: '西校区', code: 'CMP-WEST', typeId: 'OT-CAMPUS', parentId: 'ORG-ROOT', sort: 2, status: 'enabled', desc: '' },
    { id: 'ORG-VOCATIONAL', name: '中职部', code: 'DIV-VOC', typeId: 'OT-DIV', parentId: 'ORG-WEST', sort: 1, status: 'enabled', desc: '' },
    { id: 'ORG-TOUR-MAJOR-DEPT', name: '旅游专业部', code: 'MAJOR-TOUR', typeId: 'OT-MAJORDEPT', parentId: 'ORG-VOCATIONAL', sort: 1, status: 'enabled', desc: '' },
    { id: 'ORG-CONTINUING', name: '继续教育部', code: 'DIV-CONT', typeId: 'OT-DIV', parentId: 'ORG-WEST', sort: 2, status: 'enabled', desc: '' },
    { id: 'ORG-BASE-DEPT', name: '公共基础部', code: 'DIV-BASE', typeId: 'OT-DIV', parentId: 'ORG-ROOT', sort: 3, status: 'enabled', desc: '' }
  ];

  /* ── 专业（教务数据，不挂组织；组织只管人员） ── */
  var MAJORS = [
    { id: 'MAJOR-TOURISM', name: '旅游管理' },
    { id: 'MAJOR-GUIDE', name: '导游' },
    { id: 'MAJOR-HOTEL', name: '酒店管理与数字化运营' },
    { id: 'MAJOR-TOUR-SVC', name: '旅游服务与管理（中职）' }
  ];
  // 示例学生的所属组织：按学生实际所在的学院 / 教研室
  var STUDENT_ORG = { 'MAJOR-TOURISM': 'ORG-TOUR-DEPT', 'MAJOR-GUIDE': 'ORG-GUIDE-ROOM', 'MAJOR-HOTEL': 'ORG-HOTEL', 'MAJOR-TOUR-SVC': 'ORG-TOUR-MAJOR-DEPT' };

  /* ── 课程（挂到专业，用于教学范围的课程维度） ── */
  var COURSES = [
    { id: 'CRS-T1', name: '旅游学概论',   majorId: 'MAJOR-TOURISM' },
    { id: 'CRS-T2', name: '导游业务',     majorId: 'MAJOR-TOURISM' },
    { id: 'CRS-T3', name: '旅游市场营销', majorId: 'MAJOR-TOURISM' },
    { id: 'CRS-G1', name: '导游基础知识', majorId: 'MAJOR-GUIDE' },
    { id: 'CRS-G2', name: '导游服务技能', majorId: 'MAJOR-GUIDE' },
    { id: 'CRS-H1', name: '前厅服务与管理', majorId: 'MAJOR-HOTEL' },
    { id: 'CRS-H2', name: '客房服务与管理', majorId: 'MAJOR-HOTEL' },
    { id: 'CRS-H3', name: '酒店英语',     majorId: 'MAJOR-HOTEL' },
    { id: 'CRS-S1', name: '旅游服务礼仪', majorId: 'MAJOR-TOUR-SVC' },
    { id: 'CRS-S2', name: '景区讲解',     majorId: 'MAJOR-TOUR-SVC' }
  ];

  /* ── 基地（不进组织树，挂在组织节点下，见 5.5） ── */
  var BASES = [
    { id: 'BASE-HOTEL', name: '某酒店基地', orgId: 'ORG-HOTEL' },
    { id: 'BASE-SCENIC', name: '某景区基地', orgId: 'ORG-TOURISM' }
  ];

  /* ── 年级（全校通用，不挂组织） ── */
  var GRADES = [
    { id: 'G-2023', name: '2023级', graduated: true },
    { id: 'G-2024', name: '2024级', graduated: false },
    { id: 'G-2025', name: '2025级', graduated: false },
    { id: 'G-2026', name: '2026级', graduated: false }
  ];

  /* ── 班级（每个专业在每个年级下 1~2 个班） ── */
  var KLASSES = [
    { id: 'K-T23-1', name: '旅游管理 2023级 1班', majorId: 'MAJOR-TOURISM', gradeId: 'G-2023' },
    { id: 'K-T24-1', name: '旅游管理 2024级 1班', majorId: 'MAJOR-TOURISM', gradeId: 'G-2024' },
    { id: 'K-T25-1', name: '旅游管理 2025级 1班', majorId: 'MAJOR-TOURISM', gradeId: 'G-2025' },
    { id: 'K-T26-1', name: '旅游管理 2026级 1班', majorId: 'MAJOR-TOURISM', gradeId: 'G-2026' },
    { id: 'K-T26-2', name: '旅游管理 2026级 2班', majorId: 'MAJOR-TOURISM', gradeId: 'G-2026' },
    { id: 'K-G23-1', name: '导游 2023级 1班', majorId: 'MAJOR-GUIDE', gradeId: 'G-2023' },
    { id: 'K-G24-1', name: '导游 2024级 1班', majorId: 'MAJOR-GUIDE', gradeId: 'G-2024' },
    { id: 'K-G25-1', name: '导游 2025级 1班', majorId: 'MAJOR-GUIDE', gradeId: 'G-2025' },
    { id: 'K-G26-1', name: '导游 2026级 1班', majorId: 'MAJOR-GUIDE', gradeId: 'G-2026' },
    { id: 'K-H23-1', name: '酒店管理与数字化运营 2023级 1班', majorId: 'MAJOR-HOTEL', gradeId: 'G-2023' },
    { id: 'K-H24-1', name: '酒店管理与数字化运营 2024级 1班', majorId: 'MAJOR-HOTEL', gradeId: 'G-2024' },
    { id: 'K-H25-1', name: '酒店管理与数字化运营 2025级 1班', majorId: 'MAJOR-HOTEL', gradeId: 'G-2025' },
    { id: 'K-H26-1', name: '酒店管理与数字化运营 2026级 1班', majorId: 'MAJOR-HOTEL', gradeId: 'G-2026' },
    { id: 'K-S23-1', name: '旅游服务与管理（中职） 2023级 1班', majorId: 'MAJOR-TOUR-SVC', gradeId: 'G-2023' },
    { id: 'K-S24-1', name: '旅游服务与管理（中职） 2024级 1班', majorId: 'MAJOR-TOUR-SVC', gradeId: 'G-2024' },
    { id: 'K-S25-1', name: '旅游服务与管理（中职） 2025级 1班', majorId: 'MAJOR-TOUR-SVC', gradeId: 'G-2025' },
    { id: 'K-S26-1', name: '旅游服务与管理（中职） 2026级 1班', majorId: 'MAJOR-TOUR-SVC', gradeId: 'G-2026' }
  ];

  /* ── 学生（确定性生成，保证学号/手机号/身份证唯一，便于脱敏可测） ── */
  var SURNAMES = ['张','李','王','刘','陈','杨','赵','黄','周','吴','徐','孙','马','朱','胡','郭','何','高','林','罗','郑','梁','谢','宋','唐','许','韩','冯','邓','曹'];
  var GIVEN = ['伟','芳','娜','敏','静','磊','军','洋','勇','艳','杰','娟','涛','明','超','秀英','霞','平','刚','桂英','文','辉','力','俊','昊','雨','辰','一','诺','欣'];
  var ADDR_PREFIX = ['北京市朝阳区','上海市浦东新区','广州市天河区','深圳市南山区','杭州市西湖区'];

  function pad(n, w) { return String(n).padStart(w, '0'); }

  var seq = 0;
  var STUDENTS = [];
  KLASSES.forEach(function (k) {
    var grade = GRADES.find(function (g) { return g.id === k.gradeId; });
    var count = (k.id === 'K-H25-1') ? 8 : 6;   // 酒店管理 2025 级 1 班 8 人（含 5 名实习生）
    for (var i = 0; i < count; i++) {
      seq++;
      var intern = null;
      if (k.id === 'K-H25-1') {
        if (i < 3) intern = 'BASE-HOTEL';        // 3 人在某酒店基地实习
        else if (i < 5) intern = 'BASE-SCENIC';  // 2 人在某景区基地实习
      }
      STUDENTS.push({
        id: 'STU-' + k.id.slice(2) + '-' + pad(i + 1, 2),
        name: SURNAMES[(seq * 7) % SURNAMES.length] + GIVEN[(seq * 11) % GIVEN.length],
        sno: String(20230000 + seq),
        phone: '138' + String(10000000 + seq * 3).slice(-8),
        idCard: '110101' + String(19900101 + seq) + String(1000 + seq).slice(-4),
        address: ADDR_PREFIX[seq % ADDR_PREFIX.length] + '幸福路' + ((seq % 99) + 1) + '号',
        klassId: k.id,
        orgId: STUDENT_ORG[k.majorId],
        status: grade.graduated ? '已毕业' : '在读',
        scores: [
          { course: '旅游学概论', score: 60 + (seq * 7) % 40 },
          { course: '导游业务', score: 60 + (seq * 11) % 40 }
        ],
        internshipBaseId: intern
      });
    }
  });

  // 演示学生林同学：导游 2024级 1班（与教师端任务中心的课程计划一致）
  STUDENTS.find(function (s) { return s.id === 'STU-G24-1-01'; }).name = '林同学';

  /* ── 作业（每班按课程生成 3 条；在读可提交，已毕业全部已提交） ── */
  var HOMEWORKS = [];
  STUDENTS.forEach(function (s, i) {
    var k = KLASSES.find(function (x) { return x.id === s.klassId; });
    var cs = COURSES.filter(function (c) { return c.majorId === k.majorId; }).slice(0, 3);
    var graduated = GRADES.find(function (g) { return g.id === k.gradeId; }).graduated;
    cs.forEach(function (c, ci) {
      var submitted = graduated ? true : ((i + ci) % 3 !== 0);
      HOMEWORKS.push({
        id: 'HW-' + pad(i + 1, 4) + '-' + ci,
        studentId: s.id,
        klassId: k.id,
        courseId: c.id,
        title: c.name + ' · 第' + (ci + 1) + '次作业',
        desc: '结合《' + c.name + '》本次课内容，完成课后练习并整理学习小结。',
        due: '2026-11-' + pad(10 + ci * 7, 2) + ' 23:59',
        submitted: submitted,
        submittedAt: submitted ? '2026-11-0' + (ci + 1) + ' 1' + (i % 9) + ':' + pad((i * 7 + ci * 13) % 60, 2) : ''
      });
    });
  });

  /* ── 权限点（操作级；code 格式「模块:资源:动作」） ── */
  var PERMISSIONS = [
    { id: 'P-ORG-NODE-VIEW',     code: 'org:node:view',            name: '组织节点查看',   module: '组织', resource: '节点', action: '查看' },
    { id: 'P-ORG-NODE-EDIT',     code: 'org:node:edit',            name: '组织节点维护',   module: '组织', resource: '节点', action: '编辑' },
    { id: 'P-ACCOUNT-VIEW',      code: 'org:account:view',         name: '账号查看',       module: '组织', resource: '账号', action: '查看' },
    { id: 'P-ACCOUNT-EDIT',      code: 'org:account:edit',         name: '账号维护',       module: '组织', resource: '账号', action: '编辑' },
    { id: 'P-ACCOUNT-ASSIGN',    code: 'org:account:assign',       name: '账号分配角色',   module: '组织', resource: '账号', action: '分配角色' },
    { id: 'P-TEACH-SCOPE-GRANT', code: 'org:teachingScope:grant',  name: '教学范围授予',   module: '组织', resource: '教学范围', action: '授予' },
    { id: 'P-ROLE-DEFINE',       code: 'org:role:define',          name: '角色定义',       module: '组织', resource: '角色', action: '定义' },
    { id: 'P-AUDIT-VIEW',        code: 'org:audit:view',           name: '审计查看',       module: '组织', resource: '审计', action: '查看' },
    { id: 'P-STUDENT-INFO-VIEW', code: 'student:info:view',        name: '学生信息查看',   module: '学生', resource: '学生信息', action: '查看' },
    { id: 'P-STUDENT-SCORE-VIEW',code: 'student:score:view',       name: '学生成绩查看',   module: '学生', resource: '学生成绩', action: '查看' },
    { id: 'P-IDCARD-PLAIN',      code: 'student:idcard:plain',     name: '身份证明文',     module: '学生', resource: '身份证明文', action: '查看' },
    { id: 'P-PROFILE-VIEW',      code: 'teaching:profile:view',    name: '教师档案查看',   module: '教研', resource: '教师档案', action: '查看' },
    { id: 'P-CONTENT-VIEW',      code: 'teaching:content:view',    name: '内容查看',       module: '教研', resource: '内容', action: '查看' },
    { id: 'P-CONTENT-AUDIT',     code: 'teaching:content:audit',   name: '课程内容审核',   module: '教研', resource: '内容', action: '审核发布' },
    { id: 'P-INTERN-VIEW',       code: 'intern:task:view',         name: '实习任务查看',   module: '实践', resource: '实习任务', action: '查看' },
    { id: 'P-RESOURCE-SHARE',    code: 'resource:share',           name: '内容共享',       module: '资源', resource: '内容共享', action: '发起' },
    { id: 'P-SCHOOLPUB-PUBLISH', code: 'resource:schoolpub:publish', name: '发布到校本资源库', module: '资源', resource: '校本资源库', action: '发布' },
    { id: 'P-SCHOOLPUB-VIEW',    code: 'resource:schoolpub:view',  name: '校本资源库查看复制', module: '资源', resource: '校本资源库', action: '查看复制' },
    { id: 'P-MEMBER-MANAGE',     code: 'org:member:manage',        name: '组织成员管理',   module: '组织', resource: '成员', action: '管理' },
    { id: 'P-ACCOUNT-CREATE',    code: 'account:account:create',   name: '账号新建',       module: '组织', resource: '账号', action: '新建' },
    { id: 'P-ASSESS-VIEW',       code: 'major:assess:view',        name: '专业建设测评查看', module: '专业建设', resource: '专业建设测评', action: '查看' },
    { id: 'P-ASSESS-RUN',        code: 'major:assess:run',         name: '发起专业建设测评', module: '专业建设', resource: '专业建设测评', action: '发起' },
    { id: 'P-EDU-MANAGE',        code: 'edu:base:manage',          name: '教务管理与课程计划维护', module: '教务', resource: '教务管理', action: '维护' },
    { id: 'P-TEACH-QUALITY',     code: 'teach:quality:view',       name: '教学达成分析查看与改进处理', module: '教学达成分析', resource: '教学达成 / 课程改进建议', action: '查看处理' },
    { id: 'P-LAB-MANAGE',        code: 'edu:lab:manage',           name: '实训资源维护',   module: '教务', resource: '实训资源', action: '维护' },
    { id: 'P-GRAPH-SUGGEST',     code: 'graph:suggest:review',     name: '图谱建议审核', module: '图谱中心', resource: '图谱建议', action: '审核发布' },
    { id: 'P-PLATFORM-SCHOOL-VIEW',   code: 'platform:school:view',   name: '院校查看',     module: '平台', resource: '院校', action: '查看' },
    { id: 'P-PLATFORM-SCHOOL-CREATE', code: 'platform:school:create', name: '院校创建',     module: '平台', resource: '院校', action: '创建' },
    { id: 'P-PLATFORM-SCHOOL-EDIT',   code: 'platform:school:edit',   name: '院校编辑',     module: '平台', resource: '院校', action: '编辑' },
    { id: 'P-PLATFORM-ACCOUNT-MANAGE',code: 'platform:account:manage',name: '院校账号开通', module: '平台', resource: '院校账号', action: '开通' },
    { id: 'P-PLATFORM-STAFF-MANAGE',  code: 'platform:staff:manage',  name: '平台账号管理', module: '平台', resource: '平台账号', action: '维护' },
    { id: 'P-PLATFORM-DATA-VIEW',     code: 'platform:data:view',     name: '平台数据查看', module: '平台', resource: '平台数据', action: '查看' },
    { id: 'P-PLATFORM-AUDIT-VIEW',    code: 'platform:audit:view',    name: '平台审计查看', module: '平台', resource: '审计日志', action: '查看' },
    { id: 'P-PLATFORM-DICT-EDIT',     code: 'platform:dict:edit',     name: '全局字典维护', module: '平台', resource: '全局字典', action: '维护' },
    { id: 'P-PLATFORM-MENU-MANAGE',   code: 'platform:menu:manage',   name: '默认菜单维护', module: '平台', resource: '默认菜单', action: '维护' },
    { id: 'P-PLATFORM-TENANT-GRANT',  code: 'platform:tenant:grant',  name: '院校功能与配额授权', module: '平台', resource: '院校功能与配额', action: '授权' },
    { id: 'P-PLATFORM-GRAPH-TPL',     code: 'platform:graph-template:manage', name: '图谱模板维护', module: '平台', resource: '图谱模板', action: '维护' }
  ];

  /* ── 角色（type：内置 / 预设 / 部门模板 / 自定义；key 供权限模块判定用） ── */
  var ROLES = [
    { id: 'R-PLATFORM', key: 'platform', portal: 'platform', name: '平台超级管理员', type: '内置', status: '启用', aiQuota: 0,
      description: '平台内部使用：创建院校、开通院校管理员账号、查看平台数据', createdBy: '系统', createdAt: '2026-11-22', permissionIds: [
      'platform:school:view','platform:school:create','platform:school:edit','platform:account:manage','platform:staff:manage','platform:data:view',
      'platform:audit:view','platform:dict:edit','platform:tenant:grant','platform:menu:manage','platform:graph-template:manage' ] },
    { id: 'R-SUPER', key: 'super', portal: 'admin', name: '管理员', type: '内置',     status: '启用', aiQuota: 200,
      description: '系统内置的院校管理员角色，覆盖本校管理功能与数据', createdBy: '系统', createdAt: '2024-09-01', permissionIds: [
      'org:node:view','org:node:edit','org:account:view','org:account:edit','org:account:assign','org:teachingScope:grant',
      'org:role:define','org:audit:view','student:info:view','student:score:view','student:idcard:plain','teaching:profile:view',
      'teaching:content:view','teaching:content:audit','intern:task:view','resource:share','resource:schoolpub:publish','resource:schoolpub:view','org:member:manage','account:account:create',
      'major:assess:view','major:assess:run','graph:suggest:review','edu:base:manage','edu:lab:manage','teach:quality:view' ] },
    { id: 'R-ORG-ADMIN', key: 'orgAdmin', portal: 'admin', name: '组织管理员', type: '预设', status: '启用', aiQuota: 100,
      description: '负责本单位组织、账号与基础数据的日常维护', createdBy: '超管', createdAt: '2024-09-10', permissionIds: [
      'org:node:view','org:node:edit','org:account:view','org:account:edit','org:account:assign','org:teachingScope:grant',
      'org:audit:view','student:info:view','student:score:view','teaching:profile:view','teaching:content:view','teaching:content:audit',
      'intern:task:view','resource:share','resource:schoolpub:publish','resource:schoolpub:view','org:member:manage','account:account:create',
      'major:assess:view','major:assess:run','graph:suggest:review','edu:base:manage','edu:lab:manage','teach:quality:view' ] },
    { id: 'R-MAJOR-LEAD', key: 'majorLead', portal: 'admin', name: '专业负责人', type: '预设', status: '启用', aiQuota: 50,
      description: '负责本专业教学与人才培养相关的查看与协作', createdBy: '超管', createdAt: '2024-09-10', permissionIds: [
      'teaching:profile:view','teaching:content:view','student:score:view','resource:share','resource:schoolpub:view','graph:suggest:review','major:assess:view','teach:quality:view' ] },
    { id: 'R-TEACHER', key: 'teacher', portal: 'teacher', name: '教师', type: '预设', status: '启用', aiQuota: 30,
      description: '授课教师，可查看所带班级学生与备课资源', createdBy: '超管', createdAt: '2024-09-10', permissionIds: [
      'student:info:view','student:score:view','teaching:profile:view','resource:share','resource:schoolpub:view' ] },
    { id: 'R-HEAD-TEACHER', key: 'headTeacher', portal: 'admin', name: '班主任', type: '预设', status: '启用', aiQuota: 30,
      description: '负责本班学生信息与成绩管理', createdBy: '超管', createdAt: '2024-09-10', permissionIds: [
      'student:info:view','student:score:view' ] },
    { id: 'R-COUNSELOR', key: 'counselor', portal: 'admin', name: '辅导员', type: '预设', status: '启用', aiQuota: 30,
      description: '负责所辖学生日常事务与实习任务跟进', createdBy: '超管', createdAt: '2024-09-10', permissionIds: [
      'student:info:view','student:score:view','intern:task:view' ] },
    { id: 'R-STUDENT', key: 'student', portal: 'student', name: '学生', type: '预设', status: '启用', aiQuota: 0,
      description: '学生角色，查看本人信息与成绩', createdBy: '超管', createdAt: '2024-09-10', permissionIds: [
      'student:info:view','student:score:view' ] },
    { id: 'R-ACADEMIC', key: 'academic', portal: 'admin', name: '教务', type: '部门模板', status: '启用', aiQuota: 100,
      description: '教务管理，负责教学安排、成绩与课程内容', createdBy: '超管', createdAt: '2024-10-15', permissionIds: [
      'org:account:view','org:teachingScope:grant','org:audit:view','student:info:view','student:score:view','teaching:profile:view',
      'teaching:content:view','teaching:content:audit','resource:share','resource:schoolpub:publish','resource:schoolpub:view',
      'major:assess:view','major:assess:run','edu:base:manage','teach:quality:view' ] },
    { id: 'R-STUDENT-AFFAIRS', key: 'studentAffairs', portal: 'admin', name: '学工', type: '部门模板', status: '启用', aiQuota: 50,
      description: '学生工作管理，负责学生信息与实习任务', createdBy: '超管', createdAt: '2024-10-15', permissionIds: [
      'org:account:view','org:audit:view','student:info:view','student:score:view','intern:task:view' ] },
    { id: 'R-SUPERVISOR', key: 'supervisor', portal: 'admin', name: '督导', type: '部门模板', status: '启用', aiQuota: 50,
      description: '教学督导，负责课程内容与教师档案的督导查看', createdBy: '超管', createdAt: '2024-10-15', permissionIds: [
      'org:audit:view','teaching:profile:view','student:score:view','teaching:content:view' ] },
    { id: 'R-INFO', key: 'info', portal: 'admin', name: '信息中心', type: '部门模板', status: '启用', aiQuota: 50,
      description: '信息化运维，负责账号与审计相关维护', createdBy: '超管', createdAt: '2024-10-15', permissionIds: [
      'org:account:view','org:account:edit','org:audit:view','account:account:create' ] },
    { id: 'R-ENTERPRISE', key: 'enterprise', portal: 'teacher', name: '企业导师', type: '自定义', status: '启用', aiQuota: 50,
      description: '企业导师，负责实习学生与实习任务管理', createdBy: '超管', createdAt: '2025-03-20', permissionIds: [
      'student:info:view','student:score:view','intern:task:view','resource:share','resource:schoolpub:view' ] },
    { id: 'R-SECRETARY', key: 'secretary', portal: 'admin', name: '学院秘书', type: '自定义', status: '启用', aiQuota: 30,
      description: '学院级成员与账号协作管理，仅限本学院范围', createdBy: '超管', createdAt: '2026-10-16', permissionIds: [
      'org:node:view','org:account:view','org:member:manage' ] }
  ];

  /* ── 账号 ── */
  var ACCOUNTS = [
    { id: 'ACC-PLATFORM', name: '平台超管', orgId: null, kind: '平台管理员', status: '正常', studentId: null, phone: '13800000000', lastLoginAt: '2026-11-22 09:00', createdAt: '2026-11-22 08:00:01', createdBy: '系统', updatedAt: '2026-11-22 09:00', updatedBy: '系统' },
    { id: 'ACC-PLATFORM-OPS', name: '林运营', orgId: null, kind: '平台管理员', status: '正常', studentId: null, phone: '13800000031', lastLoginAt: '2026-11-22 14:20', createdAt: '2026-11-22 09:15:12', createdBy: '平台超管', updatedAt: '2026-11-22 14:20', updatedBy: '平台超管' },
    { id: 'ACC-PLATFORM-AUDIT', name: '周审计', orgId: null, kind: '平台管理员', status: '正常', studentId: null, phone: '13800000032', lastLoginAt: '2026-11-21 10:05', createdAt: '2026-11-22 10:30:25', createdBy: '平台超管', updatedAt: '2026-11-21 10:05', updatedBy: '平台超管' },
    { id: 'ACC-SUPER', name: '超管',     orgId: 'ORG-ROOT',       kind: '管理员', platformProvisioned: true, status: '正常', studentId: null, phone: '13800000001', lastLoginAt: '2026-10-12 08:45', createdAt: '2024-09-01 09:00:00', createdBy: '系统',     updatedAt: '2026-10-12 08:45', updatedBy: '系统' },
    { id: 'ACC-ZHANG', name: '张校管',   orgId: 'ORG-ROOT',       kind: '管理员',   status: '正常', studentId: null, phone: '13800000002', lastLoginAt: '2026-10-12 09:10', createdAt: '2024-09-05 10:12:08', createdBy: '系统',     updatedAt: '2026-10-11 18:22', updatedBy: '超管' },
    { id: 'ACC-LIU',   name: '刘院管',   orgId: 'ORG-TOURISM',    kind: '管理员',   status: '正常', studentId: null, phone: '13800000003', lastLoginAt: '2026-10-11 16:30', createdAt: '2024-09-06 11:20:15', createdBy: '系统',     updatedAt: '2026-10-10 10:05', updatedBy: '张校管' },
    { id: 'ACC-CHEN',  name: '陈双管',   orgId: 'ORG-EAST',       kind: '管理员',   status: '正常', studentId: null, phone: '13800000004', lastLoginAt: '2026-10-11 14:20', createdAt: '2024-09-07 14:05:32', createdBy: '系统',     updatedAt: '2026-10-09 11:40', updatedBy: '张校管' },
    { id: 'ACC-LI',    name: '李老师',   orgId: 'ORG-HOTEL',      kind: '教师',     status: '正常', studentId: null, phone: '13800000005', lastLoginAt: '2026-10-12 07:55', createdAt: '2024-09-08 09:30:10', createdBy: '系统',     updatedAt: '2026-10-08 09:12', updatedBy: '刘院管' },
    { id: 'ACC-WANG',  name: '王老师',   orgId: 'ORG-BASE-DEPT',  partOrgIds: ['ORG-TOURISM'], kind: '教师',     status: '正常', studentId: null, phone: '13800000006', lastLoginAt: '2026-10-11 20:15', createdAt: '2024-09-09 15:42:18', createdBy: '系统',     updatedAt: '2026-10-07 15:33', updatedBy: '刘院管' },
    { id: 'ACC-HE',    name: '何老师',   orgId: 'ORG-TOUR-DEPT',  kind: '教师',     status: '正常', studentId: null, phone: '13800000007', lastLoginAt: '2026-10-10 11:02', createdAt: '2024-09-10 08:45:22', createdBy: '系统',     updatedAt: '2026-10-06 10:00', updatedBy: '张校管' },
    { id: 'ACC-MA',    name: '马老师',   orgId: 'ORG-HOTEL',      kind: '教师',     status: '正常', studentId: null, phone: '13800000008', lastLoginAt: '2026-10-09 08:30', createdAt: '2024-09-11 16:10:05', createdBy: '系统',     updatedAt: '2026-10-05 16:48', updatedBy: '张校管' },
    { id: 'ACC-ZHAO',  name: '赵辅导员', orgId: 'ORG-TOURISM',    kind: '辅导员',   status: '正常', studentId: null, phone: '13800000009', lastLoginAt: '2026-10-12 06:40', createdAt: '2024-09-12 10:08:44', createdBy: '系统',     updatedAt: '2026-10-04 14:21', updatedBy: '刘院管' },
    { id: 'ACC-XU',    name: '许院管',   orgId: 'ORG-TOURISM',    kind: '管理员',   status: '正常', studentId: null, phone: '13800000010', lastLoginAt: '2026-10-08 17:05', createdAt: '2024-09-13 13:25:36', createdBy: '系统',     updatedAt: '2026-10-03 09:55', updatedBy: '张校管' },
    { id: 'ACC-SUN',   name: '孙班主任', orgId: 'ORG-TOUR-MAJOR-DEPT', kind: '班主任', status: '正常', studentId: null, phone: '13800000011', lastLoginAt: '2026-10-07 13:18', createdAt: '2024-09-14 09:50:12', createdBy: '系统', updatedAt: '2026-10-02 08:10', updatedBy: '刘院管' },
    { id: 'ACC-ZHOU',  name: '周教务',   orgId: 'ORG-ROOT',       kind: '教务',     status: '正常', studentId: null, phone: '13800000012', lastLoginAt: '2026-10-11 09:00', createdAt: '2024-09-15 11:05:48', createdBy: '系统',     updatedAt: '2026-10-01 15:45', updatedBy: '张校管' },
    { id: 'ACC-WU',    name: '吴学工',   orgId: 'ORG-ROOT',       kind: '学工',     status: '正常', studentId: null, phone: '13800000013', lastLoginAt: '2026-10-10 19:30', createdAt: '2024-09-16 14:33:20', createdBy: '系统',     updatedAt: '2026-09-30 11:20', updatedBy: '张校管' },
    { id: 'ACC-ZHENG', name: '郑督导',   orgId: 'ORG-ROOT',       kind: '督导',     status: '正常', studentId: null, phone: '13800000014', lastLoginAt: '2026-10-09 10:45', createdAt: '2024-09-17 08:20:17', createdBy: '系统',     updatedAt: '2026-09-29 16:05', updatedBy: '张校管' },
    { id: 'ACC-QIAN',  name: '钱信息',   orgId: 'ORG-ROOT',       kind: '信息中心', status: '正常', studentId: null, phone: '13800000015', lastLoginAt: '2026-10-08 14:00', createdAt: '2024-09-18 17:12:09', createdBy: '系统',     updatedAt: '2026-09-28 09:30', updatedBy: '张校管' },
    { id: 'ACC-FENG',  name: '冯导师',   orgId: 'ORG-HOTEL', baseId: 'BASE-HOTEL', kind: '企业导师', status: '正常', studentId: null, phone: '13800000016', lastLoginAt: '2026-10-05 10:30', createdAt: '2024-09-19 10:40:55', createdBy: '系统', updatedAt: '2026-09-27 14:15', updatedBy: '张校管' },
    { id: 'ACC-GRAD',  name: '已毕业学生', orgId: 'ORG-TOUR-DEPT', kind: '学生',   status: '正常', studentId: 'STU-T23-1-01', phone: '13800000017', lastLoginAt: '2025-06-30 12:00', createdAt: '2024-09-20 09:15:00', createdBy: '系统', updatedAt: '2025-07-01 09:00', updatedBy: '系统' },
    { id: 'ACC-STU',   name: '林同学',     orgId: 'ORG-GUIDE-ROOM', kind: '学生',   status: '正常', studentId: 'STU-G24-1-01', phone: '13800000020', lastLoginAt: '2026-10-20 09:30', createdAt: '2024-09-20 14:28:33', createdBy: '系统', updatedAt: '2026-10-20 09:30', updatedBy: '系统' },
    { id: 'ACC-STOP',  name: '停用老师', orgId: 'ORG-HOTEL',      kind: '教师',     status: '停用', studentId: null, phone: '13800000018', lastLoginAt: '2026-01-15 09:00', createdAt: '2024-09-21 16:05:41', createdBy: '系统',     updatedAt: '2026-02-10 10:00', updatedBy: '刘院管' },
    { id: 'ACC-QIN',   name: '秦秘书',   orgId: 'ORG-TOURISM',    kind: '管理员',   status: '正常', studentId: null, phone: '13800000019', lastLoginAt: null, createdAt: '2026-10-16 11:30:00', createdBy: '系统', updatedAt: '2026-10-16', updatedBy: '系统' },
    { id: 'ACC-S2-ADMIN', name: '王敏', orgId: 'ORG-ROOT', kind: '管理员', platformProvisioned: true, status: '正常', studentId: null, phone: '13800000102', lastLoginAt: '2026-11-22 10:20', createdAt: '2026-06-15 10:00:00', createdBy: '平台超管', updatedAt: '2026-11-22 10:20', updatedBy: '平台超管' },
    { id: 'ACC-S3-ADMIN', name: '陈涛', orgId: 'ORG-ROOT', kind: '管理员', platformProvisioned: true, status: '正常', studentId: null, phone: '13800000103', lastLoginAt: '2026-11-20 14:05', createdAt: '2026-07-28 09:30:00', createdBy: '平台超管', updatedAt: '2026-11-20 14:05', updatedBy: '平台超管' },
    { id: 'ACC-S5-ADMIN', name: '赵磊', orgId: 'ORG-ROOT', kind: '管理员', platformProvisioned: true, status: '正常', studentId: null, phone: '13800000105', lastLoginAt: '2026-10-19 09:00', createdAt: '2026-10-15 14:00:00', createdBy: '平台超管', updatedAt: '2026-10-19 09:00', updatedBy: '平台超管' }
  ];

  /* ── 角色分配（一条 = 角色 + 数据范围 + 教学范围 + 额外权限点） ── */
  var ASSIGNMENTS = [
    { id: 'A-24', accountId: 'ACC-PLATFORM', roleId: 'R-PLATFORM', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-28', accountId: 'ACC-PLATFORM-OPS', roleId: 'R-PLATFORM', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-29', accountId: 'ACC-PLATFORM-AUDIT', roleId: 'R-PLATFORM', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-01', accountId: 'ACC-SUPER', roleId: 'R-SUPER', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-02', accountId: 'ACC-ZHANG', roleId: 'R-ORG-ADMIN', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-03', accountId: 'ACC-LIU', roleId: 'R-ORG-ADMIN', scopeOrgIds: ['ORG-TOURISM'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-04', accountId: 'ACC-CHEN', roleId: 'R-ORG-ADMIN', scopeOrgIds: ['ORG-TOURISM'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-05', accountId: 'ACC-CHEN', roleId: 'R-ORG-ADMIN', scopeOrgIds: ['ORG-HOTEL'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-06', accountId: 'ACC-LI', roleId: 'R-ORG-ADMIN', scopeOrgIds: ['ORG-HOTEL'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-07', accountId: 'ACC-LI', roleId: 'R-TEACHER', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: ['K-T26-1'], courseIds: ['CRS-T1', 'CRS-T3'] }, extraPermIds: [] },
    { id: 'A-08', accountId: 'ACC-WANG', roleId: 'R-TEACHER', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: ['K-T26-1', 'K-H26-1'], courseIds: ['CRS-T1', 'CRS-T2', 'CRS-H1', 'CRS-H2'] }, extraPermIds: [] },
    { id: 'A-30', accountId: 'ACC-HE', roleId: 'R-MAJOR-LEAD', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: ['MAJOR-GUIDE'], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-09', accountId: 'ACC-HE', roleId: 'R-TEACHER', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: ['K-T25-1'], courseIds: ['CRS-T1', 'CRS-T2'] }, extraPermIds: [] },
    { id: 'A-10', accountId: 'ACC-MA', roleId: 'R-TEACHER', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: ['K-H25-1'], courseIds: ['CRS-H2', 'CRS-H3'] }, extraPermIds: [] },
    { id: 'A-11', accountId: 'ACC-ZHAO', roleId: 'R-COUNSELOR', scopeOrgIds: ['ORG-TOURISM'], scopeGrades: { 'ORG-TOURISM': ['G-2026'] }, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-12', accountId: 'ACC-XU', roleId: 'R-ORG-ADMIN', scopeOrgIds: ['ORG-TOURISM'], scopeGrades: { 'ORG-TOURISM': ['G-2026'] }, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-13', accountId: 'ACC-SUN', roleId: 'R-HEAD-TEACHER', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: ['K-S25-1'], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-14', accountId: 'ACC-ZHOU', roleId: 'R-ACADEMIC', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-15', accountId: 'ACC-WU', roleId: 'R-STUDENT-AFFAIRS', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-16', accountId: 'ACC-ZHENG', roleId: 'R-SUPERVISOR', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-17', accountId: 'ACC-QIAN', roleId: 'R-INFO', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-18', accountId: 'ACC-FENG', roleId: 'R-ENTERPRISE', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-19', accountId: 'ACC-GRAD', roleId: 'R-STUDENT', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-20', accountId: 'ACC-STOP', roleId: 'R-TEACHER', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: ['K-H26-1'], courseIds: ['CRS-H1'] }, extraPermIds: [] },
    { id: 'A-21', accountId: 'ACC-QIN', roleId: 'R-SECRETARY', scopeOrgIds: ['ORG-TOURISM'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-23', accountId: 'ACC-STU', roleId: 'R-STUDENT', scopeOrgIds: [], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-25', accountId: 'ACC-S2-ADMIN', roleId: 'R-SUPER', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-26', accountId: 'ACC-S3-ADMIN', roleId: 'R-SUPER', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] },
    { id: 'A-27', accountId: 'ACC-S5-ADMIN', roleId: 'R-SUPER', scopeOrgIds: ['ORG-ROOT'], scopeGrades: {}, scopeClassIds: [], teachingScope: { majorIds: [], classIds: [], courseIds: [] }, extraPermIds: [] }
  ];

  /* ── 演示身份（下拉用；停用老师不进下拉） ── */
  var DEMO_IDENTITIES = [
    { id: 'D-00', label: '平台超管', accountId: 'ACC-PLATFORM' },
    { id: 'D-00a', label: '林运营（平台）', accountId: 'ACC-PLATFORM-OPS' },
    { id: 'D-00b', label: '周审计（平台）', accountId: 'ACC-PLATFORM-AUDIT' },
    { id: 'D-01', label: '超管',     accountId: 'ACC-SUPER' },
    { id: 'D-02', label: '张校管',   accountId: 'ACC-ZHANG' },
    { id: 'D-03', label: '刘院管',   accountId: 'ACC-LIU' },
    { id: 'D-04', label: '陈双管',   accountId: 'ACC-CHEN' },
    { id: 'D-05', label: '李老师',   accountId: 'ACC-LI' },
    { id: 'D-06', label: '王老师',   accountId: 'ACC-WANG' },
    { id: 'D-07', label: '何老师',   accountId: 'ACC-HE' },
    { id: 'D-08', label: '马老师',   accountId: 'ACC-MA' },
    { id: 'D-09', label: '赵辅导员', accountId: 'ACC-ZHAO' },
    { id: 'D-10', label: '许院管',   accountId: 'ACC-XU' },
    { id: 'D-11', label: '孙班主任', accountId: 'ACC-SUN' },
    { id: 'D-12', label: '周教务',   accountId: 'ACC-ZHOU' },
    { id: 'D-13', label: '吴学工',   accountId: 'ACC-WU' },
    { id: 'D-14', label: '郑督导',   accountId: 'ACC-ZHENG' },
    { id: 'D-15', label: '钱信息',   accountId: 'ACC-QIAN' },
    { id: 'D-16', label: '冯导师',   accountId: 'ACC-FENG' },
    { id: 'D-17', label: '已毕业学生', accountId: 'ACC-GRAD' },
    { id: 'D-18', label: '停用老师', accountId: 'ACC-STOP' },
    { id: 'D-19', label: '秦秘书', accountId: 'ACC-QIN' },
    { id: 'D-20', label: '林同学', accountId: 'ACC-STU' },
    { id: 'D-21', label: '江南旅院·管理员', accountId: 'ACC-S2-ADMIN' },
    { id: 'D-22', label: '海港旅院·管理员', accountId: 'ACC-S3-ADMIN' },
    { id: 'D-23', label: '北方旅院·管理员', accountId: 'ACC-S5-ADMIN' }
  ];

  /* ── 教师档案（简单档案，组织随账号） ── */
  var TEACHER_PROFILES = [
    { id: 'TP-LI',   accountId: 'ACC-LI',   title: '酒店学院专任教师' },
    { id: 'TP-WANG', accountId: 'ACC-WANG', title: '公共基础部专任教师' },
    { id: 'TP-HE',   accountId: 'ACC-HE',   title: '旅游管理系专任教师' },
    { id: 'TP-MA',   accountId: 'ACC-MA',   title: '酒店学院专任教师' }
  ];

  /* ── 资源（每位教师 3 份 + 1 份学情分析） ── */
  var RESOURCES = [
    { id: 'RES-W1', title: '《旅游英语情景对话》课件', type: '课件',     ownerId: 'ACC-WANG', orgId: 'ORG-BASE-DEPT', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-W2', title: '《跨文化服务》教案',       type: '教案',     ownerId: 'ACC-WANG', orgId: 'ORG-BASE-DEPT', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-W3', title: '《导游基础知识》题库',     type: '题库',     ownerId: 'ACC-WANG', orgId: 'ORG-BASE-DEPT', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-W4', title: '酒店管理 2026级 1班学情分析', type: '学情分析', ownerId: 'ACC-WANG', orgId: 'ORG-BASE-DEPT', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-M1', title: '《客房服务流程》课件',     type: '课件',     ownerId: 'ACC-MA', orgId: 'ORG-HOTEL', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-M2', title: '《前厅服务》图集素材',     type: '素材',     ownerId: 'ACC-MA', orgId: 'ORG-HOTEL', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-M3', title: '《酒店英语》教案',         type: '教案',     ownerId: 'ACC-MA', orgId: 'ORG-HOTEL', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-M4', title: '酒店管理 2025级 1班学情分析', type: '学情分析', ownerId: 'ACC-MA', orgId: 'ORG-HOTEL', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-H1', title: '《导游词创作》课件',       type: '课件',     ownerId: 'ACC-HE', orgId: 'ORG-TOUR-DEPT', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-H2', title: '《导游业务》题库',         type: '题库',     ownerId: 'ACC-HE', orgId: 'ORG-TOUR-DEPT', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-H3', title: '《旅游服务礼仪》教案',     type: '教案',     ownerId: 'ACC-HE', orgId: 'ORG-TOUR-DEPT', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-H4', title: '旅游管理 2025级 1班学情分析', type: '学情分析', ownerId: 'ACC-HE', orgId: 'ORG-TOUR-DEPT', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-L1', title: '《酒店运营管理》教案',     type: '教案',     ownerId: 'ACC-LI', orgId: 'ORG-HOTEL', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-L2', title: '《酒店服务规范》素材',     type: '素材',     ownerId: 'ACC-LI', orgId: 'ORG-HOTEL', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-L3', title: '《酒店收益管理》题库',     type: '题库',     ownerId: 'ACC-LI', orgId: 'ORG-HOTEL', shared: false, shareTargets: [], recommended: false, published: false },
    { id: 'RES-L4', title: '旅游管理 2026级 1班学情分析', type: '学情分析', ownerId: 'ACC-LI', orgId: 'ORG-HOTEL', shared: false, shareTargets: [], recommended: false, published: false }
  ];

  /* ── 内容审核（占位页用，5~6 条，每条挂所属组织） ── */
  var CONTENTS = [
    { id: 'CONT-01', title: '《旅游服务礼仪》课程标准', type: '课程内容', orgId: 'ORG-TOUR-DEPT', status: '待审核' },
    { id: 'CONT-02', title: '《导游业务》教材',         type: '教材',     orgId: 'ORG-GUIDE-ROOM', status: '待审核' },
    { id: 'CONT-03', title: '旅游管理专业人才培养方案', type: '人培方案', orgId: 'ORG-TOUR-DEPT', status: '待审核' },
    { id: 'CONT-04', title: '《酒店前厅服务》课程标准', type: '课程内容', orgId: 'ORG-HOTEL', status: '待审核' },
    { id: 'CONT-05', title: '《客房服务与管理》教材',   type: '教材',     orgId: 'ORG-HOTEL', status: '待审核' },
    { id: 'CONT-06', title: '酒店管理专业人才培养方案', type: '人培方案', orgId: 'ORG-HOTEL', status: '待审核' }
  ];

  /* ── 审计日志（初始为空） ── */
  var AUDITS = [];

  var INITIAL = {
    orgTypes: ORG_TYPES,
    orgs: ORGS,
    bases: BASES,
    majors: MAJORS,
    courses: COURSES,
    grades: GRADES,
    klasses: KLASSES,
    students: STUDENTS,
    homeworks: HOMEWORKS,
    permissions: PERMISSIONS,
    roles: ROLES,
    accounts: ACCOUNTS,
    assignments: ASSIGNMENTS,
    demoIdentities: DEMO_IDENTITIES,
    teacherProfiles: TEACHER_PROFILES,
    resources: RESOURCES,
    contents: CONTENTS,
    audits: AUDITS,
    __version: DATA_VERSION
  };

  /* ── 存储（localStorage，Node 下退化为内存） ── */
  var memState = null;

  function saveState(state) {
    memState = clone(state);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    }
    return clone(state);
  }

  function loadState() {
    if (typeof localStorage !== 'undefined') {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.__version === DATA_VERSION) { memState = parsed; return clone(memState); }
          localStorage.removeItem(STORAGE_KEY); // 数据版本不符（seed 有更新），丢弃旧缓存
        }
      } catch (e) {}
    }
    if (memState) return clone(memState);
    memState = clone(INITIAL);
    return clone(memState);
  }

  function resetDemoData() {
    memState = null;
    if (typeof localStorage !== 'undefined') {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    }
    return clone(INITIAL);
  }

  /* ── 数据改动（页面用，演示改动跨页面保留） ── */
  function addAudit(state, actorId, action, object, before, after, result) {
    var rec = { id: 'AUD-' + pad(state.audits.length + 1, 4), ts: new Date().toISOString(),
      actorId: actorId, action: action, object: object, before: JSON.stringify(before == null ? null : before),
      after: JSON.stringify(after == null ? null : after), result: result };
    state.audits.push(rec);
    return rec;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    INITIAL: INITIAL,
    clone: clone,
    saveState: saveState,
    loadState: loadState,
    resetDemoData: resetDemoData,
    getState: loadState,
    addAudit: addAudit
  };
}));
