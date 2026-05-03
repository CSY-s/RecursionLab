const factorialInput = document.querySelector("#factorialInput");
const factorialBtn = document.querySelector("#factorialBtn");
const stackBoard = document.querySelector("#stackBoard");
const lessonVideo = document.querySelector(".lesson-video");
const watchProgress = document.querySelector("#watchProgress");
const watchProgressBar = document.querySelector("#watchProgressBar");
const checklistItems = document.querySelectorAll(".class-checklist input");
const savedHint = document.querySelector("#savedHint");
const checklistKey = "recursionClassChecklist";

function factorial(n) {
  return n <= 1 ? 1 : n * factorial(n - 1);
}

function renderStack() {
  const n = Math.max(1, Math.min(6, Number(factorialInput.value || 4)));
  factorialInput.value = n;
  const calls = [];
  const returns = [];

  for (let i = n; i >= 1; i -= 1) {
    calls.push(`factorial(${i})`);
  }

  for (let i = 1; i <= n; i += 1) {
    returns.push(`factorial(${i}) = ${factorial(i)}`);
  }

  stackBoard.innerHTML = `
    <div>
      <strong>递：压入调用栈</strong>
      ${calls.map((item) => `<span>${item}</span>`).join("")}
    </div>
    <div>
      <strong>归：逐层返回值</strong>
      ${returns.map((item) => `<span>${item}</span>`).join("")}
    </div>
  `;
}

factorialBtn.addEventListener("click", renderStack);
renderStack();

function updateWatchProgress() {
  if (!lessonVideo.duration) {
    return;
  }

  const progress = Math.min(100, Math.round((lessonVideo.currentTime / lessonVideo.duration) * 100));
  watchProgress.textContent = `${progress}%`;
  watchProgressBar.style.width = `${progress}%`;
}

function loadChecklist() {
  const saved = JSON.parse(localStorage.getItem(checklistKey) || "[]");
  checklistItems.forEach((item, index) => {
    item.checked = Boolean(saved[index]);
  });
}

function saveChecklist() {
  const state = [...checklistItems].map((item) => item.checked);
  localStorage.setItem(checklistKey, JSON.stringify(state));
  savedHint.textContent = state.every(Boolean) ? "课堂任务已全部完成。" : "学习清单已保存。";
}

lessonVideo.addEventListener("timeupdate", updateWatchProgress);
lessonVideo.addEventListener("loadedmetadata", updateWatchProgress);
checklistItems.forEach((item) => item.addEventListener("change", saveChecklist));
loadChecklist();
