/* 字典数据：平台默认 sysDict.default.v1 + 院校本校 sysDict.v1
 * 平台超管维护默认字典；院校首次打开字典管理时复制一份本校字典，之后各自独立。 */
(function (root) {
  'use strict';
  var KEY = 'sysDict.v1';
  var DEFAULT_KEY = 'sysDict.default.v1';
  function seed() {
    var at = '2026-08-05 16:30', by = '管理员', n = 0;
    function cat(name, en, code, items) {
      var c = { id: 'DC' + (++n), name: name, en: en, code: code, status: '启用', by: by, at: at, items: [] }, k = 0;
      (function add(list, parentId) {
        list.forEach(function (x, i) {
          var it = { id: c.id + '-' + (++k), name: x[0], en: x[1] || '', code: x[2], order: i + 1, status: '启用', start: '', end: '', parentId: parentId, by: by, at: at };
          c.items.push(it); if (x[3]) add(x[3], it.id);
        });
      })(items, '');
      return c;
    }
    return { cats: [
      cat('办学类型', 'School Type', 'DM_BXLX', [['本科', 'Undergraduate', 'BK'], ['高职（专科）', 'Higher Vocational', 'GZ'], ['中职', 'Secondary Vocational', 'ZZ']]),
      cat('办学性质', 'School Nature', 'DM_BXXZ', [['公办', 'Public', 'GB'], ['民办', 'Private', 'MB'], ['中外合作', 'Joint Venture', 'ZWHZ'], ['其他', 'Other', 'QT']]),
      cat('所在地区', 'Region', 'DM_DQ', [['北京市', 'Beijing', '110000', [['北京市', 'Beijing', '110100']]], ['浙江省', 'Zhejiang', '330000', [['杭州市', 'Hangzhou', '330100'], ['宁波市', 'Ningbo', '330200']]], ['广东省', 'Guangdong', '440000', [['广州市', 'Guangzhou', '440100'], ['深圳市', 'Shenzhen', '440300']]], ['四川省', 'Sichuan', '510000', [['成都市', 'Chengdu', '510100']]]]),
      cat('教师职称', 'Title', 'DM_ZC', [['正高级', 'Senior', 'ZGJ'], ['副高级', 'Associate Senior', 'FGJ'], ['中级', 'Intermediate', 'ZJ'], ['初级', 'Junior', 'CJ']]),
      cat('学历', 'Education', 'DM_XL', [['博士', 'Doctor', 'BS'], ['硕士', 'Master', 'SS'], ['本科', 'Bachelor', 'BK'], ['其他', 'Other', 'QT']]),
      cat('课程类型', 'Course Type', 'DM_KCLX', [['公共基础课程', 'General Course', 'GGJCKC'], ['专业基础课程', 'Major Foundation Course', 'ZYJCKC'], ['专业核心课程', 'Major Core Course', 'ZYHXKC'], ['专业拓展课程', 'Major Extension Course', 'ZYTZKC'], ['其他', 'Others', 'QT']]),
      cat('备课资源类型', 'Resource Type', 'DM_ZYLX', [['课件', 'Courseware', 'KJ'], ['教案', 'Lesson Plan', 'JA'], ['图片', 'Image', 'TP'], ['视频', 'Video', 'SP'], ['情景互动游戏', 'Scenario Game', 'QJYX']]),
      cat('学籍状态', 'Student Status', 'DM_XJZT', [['在读', 'Enrolled', 'ZD'], ['休学', 'Suspended', 'XX'], ['毕业', 'Graduated', 'BY']]),
      placeTypeCat(++n)
    ] };
  }
  // 上课地点类型：教务排课 · 上课地点管理用，院校可在字典管理中维护
  function placeTypeCat(n) {
    var at = '2026-08-05 16:30', by = '管理员';
    var c = { id: 'DC' + n, name: '上课地点类型', en: 'Place Type', code: 'DM_SDDLX', status: '启用', by: by, at: at, items: [] };
    [['普通教室', 'Classroom', 'PTJS'], ['校内实训室', 'Training Room', 'XNSXS'], ['校外基地', 'Off-campus Base', 'XWJD']].forEach(function (x, i) {
      c.items.push({ id: c.id + '-' + (i + 1), name: x[0], en: x[1], code: x[2], order: i + 1, status: '启用', start: '', end: '', parentId: '', by: by, at: at });
    });
    return c;
  }
  // 已有字典里没有「上课地点类型」时补上（升级兼容，已有的不改）
  function ensure(D) {
    if (!D || !D.cats) return false;
    if (D.cats.some(function (c) { return c.code === 'DM_SDDLX'; })) return false;
    D.cats.push(placeTypeCat(D.cats.length + 1));
    return true;
  }
  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function save(D) { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  function saveDefault(D) { try { localStorage.setItem(DEFAULT_KEY, JSON.stringify(D)); } catch (e) {} }
  // 平台默认字典：首次初始化时优先沿用现有本校字典，保证升级前后选项一致
  function loadDefault() {
    var D = read(DEFAULT_KEY), chg = false;
    if (!D || !D.cats) { D = read(KEY) || seed(); chg = true; }
    if (ensure(D)) chg = true;
    if (chg) saveDefault(D);
    return D;
  }
  // 本校字典：不存在时从平台默认复制一份
  function load() {
    var D = read(KEY);
    if (!D || !D.cats) { D = JSON.parse(JSON.stringify(loadDefault())); save(D); return D; }
    if (ensure(D)) save(D);
    return D;
  }
  // 恢复平台默认：用最新默认字典覆盖本校字典
  function resetToDefault() {
    var D = JSON.parse(JSON.stringify(loadDefault()));
    save(D);
    return D;
  }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function usable(it) { var d = today(); return it.status === '启用' && (!it.start || it.start <= d) && (!it.end || it.end > d); }
  // 某分类下可选的字典项（启用且在有效期内）；parentName 指定时取该上级的下级，否则取顶层
  function opts(code, parentName) {
    var c = load().cats.filter(function (x) { return x.code === code; })[0];
    if (!c || c.status !== '启用') return [];
    var pid = '';
    if (parentName) { var p = c.items.filter(function (x) { return !x.parentId && x.name === parentName; })[0]; if (!p) return []; pid = p.id; }
    return c.items.filter(function (x) { return x.parentId === pid && usable(x); }).sort(function (a, b) { return a.order - b.order; }).map(function (x) { return x.name; });
  }
  // 某分类下全部字典项名称（含停用 / 已失效，用于筛选历史数据）
  function optsAll(code) {
    var c = load().cats.filter(function (x) { return x.code === code; })[0];
    if (!c) return [];
    return c.items.filter(function (x) { return !x.parentId; }).sort(function (a, b) { return a.order - b.order; }).map(function (x) { return x.name; });
  }
  root.SysDict = { KEY: KEY, DEFAULT_KEY: DEFAULT_KEY, load: load, save: save, loadDefault: loadDefault, saveDefault: saveDefault, resetToDefault: resetToDefault, opts: opts, optsAll: optsAll };
})(window);
