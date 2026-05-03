const totalCount = document.querySelector("#totalCount");
const averageScore = document.querySelector("#averageScore");
const topWeakPoint = document.querySelector("#topWeakPoint");
const reviewTask = document.querySelector("#reviewTask");
const teacherFeedback = document.querySelector("#teacherFeedback");
const submissionRows = document.querySelector("#submissionRows");
const refreshBtn = document.querySelector("#refreshBtn");

function formatTime(value) {
  return new Date(value).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderRows(submissions) {
  if (!submissions.length) {
    submissionRows.innerHTML = '<tr><td colspan="6">暂无数据</td></tr>';
    return;
  }

  submissionRows.innerHTML = submissions
    .map(
      (item) => `
        <tr>
          <td>${item.name}</td>
          <td>${item.className}</td>
          <td>${item.score}%</td>
          <td>${item.level}</td>
          <td>${item.wrongConcepts.length ? item.wrongConcepts.join("、") : "整体较稳"}</td>
          <td>${formatTime(item.createdAt)}</td>
        </tr>
      `,
    )
    .join("");
}

async function loadDashboard() {
  refreshBtn.disabled = true;
  refreshBtn.textContent = "刷新中...";

  try {
    const response = await fetch("/api/review-dashboard", {
      headers: { "X-User-Role": "teacher" },
    });
    if (!response.ok) {
      throw new Error("获取失败");
    }

    const data = await response.json();
    totalCount.textContent = data.total;
    averageScore.textContent = data.total ? `${data.averageScore}%` : "--";
    topWeakPoint.textContent = data.topWeakPoint || "待生成";
    reviewTask.textContent = data.reviewTask || "--";
    teacherFeedback.innerHTML = data.teacherFeedback || "等待学生提交课后复习。";
    teacherFeedback.className = data.total ? "" : "empty-state";
    renderRows(data.submissions);
  } catch (error) {
    teacherFeedback.className = "empty-state";
    teacherFeedback.textContent = "无法连接后端服务，请确认 server.js 正在运行。";
  } finally {
    refreshBtn.disabled = false;
    refreshBtn.textContent = "刷新数据";
  }
}

refreshBtn.addEventListener("click", loadDashboard);
loadDashboard();
setInterval(loadDashboard, 15000);
