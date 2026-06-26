/* ===========================================================
   MockInterview — Shared Data & Utilities
   Uses localStorage for cross-page state persistence
   =========================================================== */

var MockStore = (function () {
  var STORE_KEY = "mockinterview:data";
  var SEP = "¦"; // separator for compound keys

  // Default seed data
  var SEED = {
    resumes: [
      { id: 1, name: "张明 — 高级前端工程师简历", updatedAt: "2026-06-20", size: "124 KB" },
      { id: 2, name: "张明 — 全栈开发工程师简历", updatedAt: "2026-06-15", size: "98 KB" }
    ],
    interviews: [
      { id: 1, company: "字节跳动", level: "高级", position: "前端工程师", status: "completed", score: 87, date: "2026-06-22" },
      { id: 2, company: "阿里巴巴", level: "P7", position: "全栈工程师", status: "completed", score: 82, date: "2026-06-18" },
      { id: 3, company: "腾讯", level: "T9", position: "前端工程师", status: "in_progress", score: null, date: "2026-06-23" }
    ],
    library: [
      { id: 1, category: "前端基础", tag: "JS 核心", title: "原型链与继承机制", content: "深入理解 JavaScript 原型链的工作原理，包括 __proto__ 与 prototype 的区别，以及 ES6 class 语法糖的底层实现。", source: "字节跳动面试" },
      { id: 2, category: "前端基础", tag: "浏览器", title: "浏览器渲染流程与重排重绘优化", content: "从 HTML 解析到页面渲染的完整流程，如何通过 CSS containment、will-change、分层等手段避免不必要的重排和重绘。", source: "阿里巴巴面试" },
      { id: 3, category: "框架与工程化", tag: "React", title: "React Fiber 架构与调度机制", content: "Fiber 节点的数据结构、双缓存机制、优先级调度策略（lane 模型）以及并发模式下的时间切片原理。", source: "字节跳动面试" },
      { id: 4, category: "框架与工程化", tag: "Webpack", title: "Webpack 打包优化实践", content: "代码分割（splitChunks）、Tree Shaking 原理与 sideEffects 配置、持久化缓存策略与 contenthash。", source: "腾讯面试" },
      { id: 5, category: "算法与数据结构", tag: "算法", title: "LRU 缓存实现及其变体", content: "使用哈希表+双向链表实现 O(1) 时间复杂度的 LRU 缓存，以及 LFU、ARC 等变体算法的设计思路与适用场景。", source: "阿里巴巴面试" },
      { id: 6, category: "系统设计", tag: "架构", title: "前端监控系统设计", content: "错误收集（window.onerror + unhandledrejection）、性能指标采集（FCP/LCP/CLS）、日志上报（批量+压缩）、数据聚合展示的完整方案。", source: "字节跳动面试" },
      { id: 7, category: "行为面试", tag: "软技能", title: "结构化回答「最大挑战」", content: "使用 STAR 法则（情境-任务-行动-结果）组织回答，结合具体技术案例展示问题解决能力和影响力。", source: "腾讯面试" },
      { id: 8, category: "提升建议", tag: "待加强", title: "CSS 布局与动画深度", content: "面试中 CSS Grid 高级用法和复杂动画实现（如 FLIP 动画、滚动驱动动画）回答偏弱，需要系统补强。", source: "系统自动整理" },
      { id: 9, category: "提升建议", tag: "待加强", title: "Node.js 服务端知识", content: "全栈岗位面试中对 Node.js Stream 管道、Cluster 集群模式、进程间通信和错误恢复机制的回答不够深入。", source: "阿里巴巴面试" }
    ],
    nextIds: { resume: 3, interview: 4, library: 10 }
  };

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return JSON.parse(JSON.stringify(SEED)); // deep clone seed
  }

  function save(data) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  var data = load();

  // Ensure seed structure
  if (!data.resumes) data.resumes = SEED.resumes;
  if (!data.interviews) data.interviews = SEED.interviews;
  if (!data.library) data.library = SEED.library;
  if (!data.nextIds) data.nextIds = SEED.nextIds;

  function persist() { save(data); }

  return {
    // ---- Resumes ----
    getResumes: function () { return data.resumes; },

    addResume: function (resume) {
      resume.id = data.nextIds.resume++;
      resume.updatedAt = new Date().toISOString().slice(0, 10);
      data.resumes.unshift(resume);
      persist();
      return resume;
    },

    deleteResume: function (id) {
      data.resumes = data.resumes.filter(function (r) { return r.id !== id; });
      persist();
    },

    // ---- Interviews ----
    getInterviews: function () { return data.interviews; },

    addInterview: function (interview) {
      interview.id = data.nextIds.interview++;
      interview.date = new Date().toISOString().slice(0, 10);
      interview.status = "in_progress";
      interview.score = null;
      data.interviews.unshift(interview);
      persist();
      return interview;
    },

    updateInterview: function (id, updates) {
      data.interviews = data.interviews.map(function (iv) {
        if (iv.id === id) {
          var updated = {};
          for (var k in iv) updated[k] = iv[k];
          for (var k in updates) updated[k] = updates[k];
          return updated;
        }
        return iv;
      });
      persist();
    },

    // ---- Library ----
    getLibrary: function () { return data.library; },

    updateLibraryItem: function (id, content) {
      data.library = data.library.map(function (item) {
        if (item.id === id) {
          var updated = {};
          for (var k in item) updated[k] = item[k];
          updated.content = content;
          return updated;
        }
        return item;
      });
      persist();
    },

    // ---- Session state (in-memory only, survives page nav via sessionStorage) ----
    getActiveInterview: function () {
      try {
        var raw = sessionStorage.getItem("mockinterview:activeInterview");
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },

    setActiveInterview: function (iv) {
      try {
        sessionStorage.setItem("mockinterview:activeInterview", JSON.stringify(iv));
      } catch (e) {}
    },

    clearActiveInterview: function () {
      try {
        sessionStorage.removeItem("mockinterview:activeInterview");
      } catch (e) {}
    },

    getActiveReport: function () {
      try {
        var raw = sessionStorage.getItem("mockinterview:activeReport");
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },

    setActiveReport: function (report) {
      try {
        sessionStorage.setItem("mockinterview:activeReport", JSON.stringify(report));
      } catch (e) {}
    },

    clearActiveReport: function () {
      try {
        sessionStorage.removeItem("mockinterview:activeReport");
      } catch (e) {}
    }
  };
})();
