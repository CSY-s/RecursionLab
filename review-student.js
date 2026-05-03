const form = document.querySelector("#reviewForm");
const submitBtn = document.querySelector("#submitBtn");
const formHint = document.querySelector("#formHint");
const progressText = document.querySelector("#progressText");
const progressBar = document.querySelector("#progressBar");
const resetBtn = document.querySelector("#resetBtn");
const prevQuestionBtn = document.querySelector("#prevQuestionBtn");
const nextQuestionBtn = document.querySelector("#nextQuestionBtn");
const questionItems = [...document.querySelectorAll(".question-item")];
const resultPanel = document.querySelector("#resultPanel");
const scoreText = document.querySelector("#scoreText");
const scoreRing = document.querySelector("#scoreRing");
const studentFeedback = document.querySelector("#studentFeedback");
const loggedInUser = JSON.parse(sessionStorage.getItem("recursionUser") || "null");
let currentQuestionIndex = 0;

function getAnswers() {
  const data = new FormData(form);
  return {
    r1: data.get("r1"),
    r2: data.get("r2"),
    r3: data.get("r3"),
    r4: data.get("r4"),
    r5: (data.get("r5") || "").trim(),
  };
}

function updateProgress() {
  const answers = getAnswers();
  const completed = Object.values(answers).filter(Boolean).length;
  progressText.textContent = `${completed}/5`;
  progressBar.style.width = `${(completed / 5) * 100}%`;
}

function showQuestion(index) {
  currentQuestionIndex = Math.max(0, Math.min(questionItems.length - 1, index));
  questionItems.forEach((item, itemIndex) => {
    item.classList.toggle("active", itemIndex === currentQuestionIndex);
  });

  prevQuestionBtn.disabled = currentQuestionIndex === 0;
  nextQuestionBtn.disabled = currentQuestionIndex === questionItems.length - 1;
  submitBtn.hidden = currentQuestionIndex !== questionItems.length - 1;
  formHint.textContent = `第 ${currentQuestionIndex + 1} / ${questionItems.length} 题`;
}

function validate(answers) {
  if (!answers.r1 || !answers.r2 || !answers.r3 || !answers.r4 || !answers.r5) {
    formHint.textContent = "请完成全部复习题后再提交。";
    return false;
  }

  formHint.textContent = "";
  return true;
}

function renderResult(data) {
  const degree = Math.round((data.score / 100) * 360);
  resultPanel.hidden = false;
  scoreText.textContent = `${data.score}%`;
  scoreRing.style.background = `conic-gradient(var(--green) ${degree}deg, #e9ddc3 ${degree}deg)`;
  studentFeedback.innerHTML = data.studentFeedback;
  resultPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("change", updateProgress);
form.addEventListener("input", updateProgress);

prevQuestionBtn.addEventListener("click", () => showQuestion(currentQuestionIndex - 1));
nextQuestionBtn.addEventListener("click", () => showQuestion(currentQuestionIndex + 1));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const answers = getAnswers();

  if (!validate(answers)) {
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "提交中...";
  formHint.textContent = "正在提交课后复习并生成巩固建议。";

  try {
    const response = await fetch("/api/review-submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: loggedInUser?.name || loggedInUser?.username || "学生",
        className: loggedInUser?.className || "未填写",
        answers,
      }),
    });

    if (!response.ok) {
      throw new Error("提交失败");
    }

    const data = await response.json();
    renderResult(data);
    formHint.textContent = "已提交，老师端可以看到你的课后巩固情况。";
  } catch (error) {
    formHint.textContent = "提交失败，请确认后端服务已启动。";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "提交课后复习";
  }
});

resetBtn.addEventListener("click", () => {
  form.reset();
  resultPanel.hidden = true;
  formHint.textContent = "";
  updateProgress();
  showQuestion(0);
});

updateProgress();
showQuestion(0);
