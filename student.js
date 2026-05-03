const form = document.querySelector("#quizForm");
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
    q1: data.get("q1"),
    q2: data.get("q2"),
    q3: data.get("q3"),
    q4: data.get("q4"),
    q5: (data.get("q5") || "").trim(),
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
  if (!answers.q1 || !answers.q2 || !answers.q3 || !answers.q4 || !answers.q5) {
    formHint.textContent = "请完成全部题目后再提交。";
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
  submitBtn.textContent = "生成中...";
  formHint.textContent = "正在提交到后端并生成 AI 反馈。";

  try {
    const response = await fetch("/api/submissions", {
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
    formHint.textContent = "已提交，老师端可以看到你的预习情况。";
  } catch (error) {
    formHint.textContent = "提交失败，请确认后端服务已启动。";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "提交并生成 AI 反馈";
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
