const preTotal = document.querySelector("#preTotal");
const preAverage = document.querySelector("#preAverage");
const reviewTotal = document.querySelector("#reviewTotal");
const reviewAverage = document.querySelector("#reviewAverage");
const preAdvice = document.querySelector("#preAdvice");
const reviewAdvice = document.querySelector("#reviewAdvice");
const combinedAdvice = document.querySelector("#combinedAdvice");
const refreshBtn = document.querySelector("#refreshBtn");
const decisionGrid = document.querySelector("#decisionGrid");

function scoreText(total, score) {
  return total ? `${score}%` : "--";
}

function buildCombinedAdvice(pre, review) {
  if (!pre.total && !review.total) {
    return "暂无学情数据。可先引导学生完成课前预习，再使用课中全过程界面开展可视化教学。";
  }

  const preWeak = pre.topWeakPoint || "课前整体较稳";
  const reviewWeak = review.topWeakPoint || "课后整体较稳";
  const classFocus =
    pre.averageScore < 66
      ? "课中先重建递归三要素，尤其要把边界条件讲透。"
      : pre.averageScore < 86
        ? "课中重点放慢阶乘调用栈的“归”过程，并穿插即时提问。"
        : "课中可提高挑战度，增加汉诺塔树形拆解和代码迁移任务。";
  const afterFocus =
    review.averageScore && review.averageScore < 66
      ? "课后需要安排补救练习，建议从递归求和和调用栈表格开始。"
      : "课后可继续推送分层任务，鼓励学生用 AI 进行自我纠错和知识图谱梳理。";

  return `
    <div class="feedback-content">
      <p>课前主要薄弱点：${preWeak}；课后主要待巩固点：${reviewWeak}。</p>
      <ul>
        <li>课中调整：${classFocus}</li>
        <li>课后跟进：${afterFocus}</li>
        <li>教学闭环：用课前数据定重点，用课中可视化破难点，用课后评测做分层辅导。</li>
      </ul>
    </div>
  `;
}

function renderDecisionCards(pre, review) {
  const weakPoint = pre.topWeakPoint || review.topWeakPoint || "整体较稳";
  const needsRepair = (pre.averageScore && pre.averageScore < 66) || (review.averageScore && review.averageScore < 66);
  const middleLevel =
    (pre.averageScore && pre.averageScore < 86) || (review.averageScore && review.averageScore < 86);

  const intro = weakPoint === "整体较稳"
    ? "可用镜子嵌套快速导入，直接进入阶乘调用栈演示。"
    : `建议围绕“${weakPoint}”设计导入提问，先暴露学生已有理解。`;
  const activity = needsRepair
    ? "安排 5 分钟同伴互讲：每人说清一个边界条件和一次返回。"
    : middleLevel
      ? "用 factorial(4) 做全班调用栈追踪，再让学生补全返回链。"
      : "增加汉诺塔 n=4 拆解挑战，鼓励学生解释递归树。";
  const tier = needsRepair
    ? "基础层补递归求和模板，提升层做十进制转二进制，拓展层分析汉诺塔。"
    : "基础层做调用栈表格，提升层完成代码改错，拓展层尝试国产语言实现。";

  decisionGrid.innerHTML = `
    <div><strong>导入建议</strong><p>${intro}</p></div>
    <div><strong>课中活动</strong><p>${activity}</p></div>
    <div><strong>分层任务</strong><p>${tier}</p></div>
  `;
}

async function loadProcessData() {
  refreshBtn.disabled = true;
  refreshBtn.textContent = "刷新中...";

  try {
    const [preResponse, reviewResponse] = await Promise.all([
      fetch("/api/dashboard", { headers: { "X-User-Role": "teacher" } }),
      fetch("/api/review-dashboard", { headers: { "X-User-Role": "teacher" } }),
    ]);

    const pre = await preResponse.json();
    const review = await reviewResponse.json();

    preTotal.textContent = pre.total;
    preAverage.textContent = scoreText(pre.total, pre.averageScore);
    reviewTotal.textContent = review.total;
    reviewAverage.textContent = scoreText(review.total, review.averageScore);

    preAdvice.textContent = pre.total
      ? `课前薄弱点集中在“${pre.topWeakPoint || "整体较稳"}”，建议据此调整课堂导入。`
      : "先发布微视频片段与预习任务，收集递归三要素、边界条件和汉诺塔拆解中的薄弱点。";

    reviewAdvice.textContent = review.total
      ? `课后待巩固点集中在“${review.topWeakPoint || "整体较稳"}”，建议开展${review.reviewTask || "分层练习"}。`
      : "课后依托分层练习与评测报告，完成知识迁移和二次辅导。";

    combinedAdvice.className = "";
    combinedAdvice.innerHTML = buildCombinedAdvice(pre, review);
    renderDecisionCards(pre, review);
  } catch (error) {
    combinedAdvice.className = "empty-state";
    combinedAdvice.textContent = "无法连接后端服务，请确认 server.js 正在运行。";
  } finally {
    refreshBtn.disabled = false;
    refreshBtn.textContent = "刷新学情";
  }
}

refreshBtn.addEventListener("click", loadProcessData);
loadProcessData();
