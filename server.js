const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "submissions.json");
const REVIEW_DATA_FILE = path.join(DATA_DIR, "review-submissions.json");

const answerKey = {
  q1: "B",
  q2: "B",
  q3: "D",
  q4: "B",
};

const conceptMap = {
  q1: "递归组成理解",
  q2: "递归调用次数统计",
  q3: "递归与迭代比较",
  q4: "汉诺塔步数计算",
  q5: "递归关系填空",
};

const reviewAnswerKey = {
  r1: "A",
  r2: "A",
  r3: "A",
  r4: "A",
};

const reviewConceptMap = {
  r1: "递归代码边界条件",
  r2: "问题规模缩小与迁移应用",
  r3: "调用栈返回顺序",
  r4: "栈溢出调试",
  r5: "课后反思与调试表达",
};

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, "[]", "utf8");
  }

  if (!fs.existsSync(REVIEW_DATA_FILE)) {
    fs.writeFileSync(REVIEW_DATA_FILE, "[]", "utf8");
  }
}

function readSubmissions() {
  ensureStore();
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeSubmissions(items) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
}

function readReviewSubmissions() {
  ensureStore();
  return JSON.parse(fs.readFileSync(REVIEW_DATA_FILE, "utf8"));
}

function writeReviewSubmissions(items) {
  ensureStore();
  fs.writeFileSync(REVIEW_DATA_FILE, JSON.stringify(items, null, 2), "utf8");
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("请求体过大"));
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function isTeacherRequest(req) {
  return req.headers["x-user-role"] === "teacher";
}

function analyzeAnswers(answers) {
  const wrongConcepts = [];
  let score = 0;

  Object.entries(answerKey).forEach(([key, correctAnswer]) => {
    if (answers[key] === correctAnswer) {
      score += 18;
    } else {
      wrongConcepts.push(conceptMap[key]);
    }
  });

  const fillAnswer = String(answers.q5 || "").trim();

  if (fillAnswer === "16") {
    score += 28;
  } else {
    wrongConcepts.push(conceptMap.q5);
  }

  return {
    score,
    level: score >= 86 ? "理解扎实" : score >= 66 ? "基本掌握" : "需要强化",
    wrongConcepts,
  };
}

function analyzeReviewAnswers(answers) {
  const wrongConcepts = [];
  let score = 0;

  Object.entries(reviewAnswerKey).forEach(([key, correctAnswer]) => {
    if (answers[key] === correctAnswer) {
      score += 18;
    } else {
      wrongConcepts.push(reviewConceptMap[key]);
    }
  });

  const text = String(answers.r5 || "").toLowerCase();
  const hasReflection =
    text.length >= 12 &&
    (text.includes("调用") ||
      text.includes("返回") ||
      text.includes("栈") ||
      text.includes("边界") ||
      text.includes("调试") ||
      text.includes("汉诺塔") ||
      text.includes("不熟") ||
      text.includes("掌握"));

  if (hasReflection) {
    score += 28;
  } else {
    wrongConcepts.push(reviewConceptMap.r5);
  }

  return {
    score,
    level: score >= 86 ? "巩固充分" : score >= 66 ? "基本巩固" : "需要补救",
    wrongConcepts,
  };
}

function buildStudentFeedback(result) {
  const weakList = result.wrongConcepts.length
    ? result.wrongConcepts.join("、")
    : "暂无明显薄弱点";
  const studentTask =
    result.score >= 86
      ? "尝试画出 factorial(5) 的压栈与出栈过程，并挑战汉诺塔 n=4 的移动次数推导。"
      : result.score >= 66
        ? "重点复盘边界条件和规模缩小，用 factorial(4) 手写一遍递与归。"
        : "先回到递归三要素：自调用、规模缩小、边界条件，再用镜子嵌套图理解为什么必须停止。";

  return `
    <div class="feedback-content">
      <p><strong>${result.level}</strong>：你本次递归预习掌握度为 ${result.score}%。</p>
      <ul>
        <li>已掌握方向：能初步进入递归问题的拆解视角。</li>
        <li>需要加强：${weakList}。</li>
        <li>下一步任务：${studentTask}</li>
      </ul>
    </div>
  `;
}

function buildReviewStudentFeedback(result) {
  const weakList = result.wrongConcepts.length
    ? result.wrongConcepts.join("、")
    : "暂无明显待巩固点";
  const reviewPlan =
    result.score >= 86
      ? "尝试用递归完成十进制转二进制或猴子吃桃，并写出关键调用栈变化。"
      : result.score >= 66
        ? "用表格复盘 factorial(4) 的每层参数、返回值，再补做 1 道递归求和代码题。"
        : "先补边界条件与规模缩小，再用一段 5 行以内的递归求和代码逐行标注执行过程。";

  return `
    <div class="feedback-content">
      <p><strong>${result.level}</strong>：你本次课后复习巩固度为 ${result.score}%。</p>
      <ul>
        <li>复习状态：已经完成从概念回忆到代码判断的基础闭环。</li>
        <li>待巩固点：${weakList}。</li>
        <li>下一步复习：${reviewPlan}</li>
      </ul>
    </div>
  `;
}

function buildTeacherFeedback(summary) {
  if (!summary.total) {
    return "";
  }

  const teacherFocus =
    summary.averageScore >= 86
      ? "可缩短概念导入，增加调用栈追踪和汉诺塔拆解的拓展任务。"
      : summary.averageScore >= 66
        ? "建议用阶乘作为共同样例，放慢“归”的逐层返回演示。"
        : "建议先用镜子嵌套隐喻重建概念，再讲边界条件缺失导致无限递归。";

  return `
    <div class="feedback-content">
      <p>已有 ${summary.total} 位学生完成预习，平均掌握度为 ${summary.averageScore}%。</p>
      <ul>
        <li>课中导入：${teacherFocus}</li>
        <li>共性薄弱点：${summary.topWeakPoint || "整体较稳"}。</li>
        <li>分层建议：薄弱学生补做边界条件判断题，进阶学生完成汉诺塔或十进制转二进制递归实现。</li>
        <li>素养融入：引导学生体会化繁为简、找准边界、严谨编程的做事智慧。</li>
      </ul>
    </div>
  `;
}

function buildReviewTeacherFeedback(summary) {
  if (!summary.total) {
    return "";
  }

  const strategy =
    summary.averageScore >= 86
      ? "安排拓展挑战，鼓励学生用递归解决新问题并展示调用栈。"
      : summary.averageScore >= 66
        ? "组织一次短时错题复盘，重点讲清递归返回顺序和代码模板。"
        : "建议安排补救练习，从边界条件、规模缩小、返回值追踪三步重新搭脚手架。";

  return `
    <div class="feedback-content">
      <p>已有 ${summary.total} 位学生完成课后复习，平均巩固度为 ${summary.averageScore}%。</p>
      <ul>
        <li>课后补救策略：${strategy}</li>
        <li>共性待巩固点：${summary.topWeakPoint || "整体较稳"}。</li>
        <li>作业建议：基础层补递归求和，提升层完成十进制转二进制，拓展层分析汉诺塔调用树。</li>
        <li>后续观察：关注学生是否能独立说明“为什么这里能停、为什么这里能归”。</li>
      </ul>
    </div>
  `;
}

async function askDeepSeek(result) {
  const apiKey = process.env.ANTHROPIC_API_KEY || process.env.DEEPSEEK_API_KEY;
  if (!apiKey || typeof fetch !== "function") {
    return null;
  }

  const prompt = `
你是《递归之镜》微课的 AI 教学助手。请根据学生课前预习答题结果生成一段 HTML 片段，面向学生，包含掌握度、薄弱点、下一步预习建议。
课程重点：递归三要素、自调用、规模缩小、边界条件、调用栈、“递”与“归”、阶乘、汉诺塔。
只返回 HTML 片段，不要 Markdown 代码块。
学生结果：${JSON.stringify(result)}
`;

  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: "你输出简洁、准确、可直接渲染的中文教学反馈。" },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json();
    return payload.choices?.[0]?.message?.content || null;
  } catch (error) {
    return null;
  }
}

async function askDeepSeekForReview(result) {
  const apiKey = process.env.ANTHROPIC_API_KEY || process.env.DEEPSEEK_API_KEY;
  if (!apiKey || typeof fetch !== "function") {
    return null;
  }

  const prompt = `
你是《递归之镜》微课的 AI 课后复习助手。请根据学生课后复习答题结果生成一段 HTML 片段，面向学生，包含巩固度、待巩固点、下一步复习任务。
课程重点：递归代码模板、边界条件、调用栈返回顺序、栈溢出调试、迁移应用。
只返回 HTML 片段，不要 Markdown 代码块。
学生结果：${JSON.stringify(result)}
`;

  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: "你输出简洁、准确、可直接渲染的中文课后复习反馈。" },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json();
    return payload.choices?.[0]?.message?.content || null;
  } catch (error) {
    return null;
  }
}

function buildAssistantAnswer(question, role = "student") {
  const text = String(question || "").toLowerCase();
  const prefix =
    role === "teacher"
      ? "教师视角建议："
      : "学习提示：";

  if (text.includes("汉诺塔") || text.includes("hanoi")) {
    return `${prefix}汉诺塔的关键是把“移动 n 个盘子”拆成三个动作：先移动 n-1 个盘子，把最大盘移动到目标柱，再移动 n-1 个盘子。它不是直接解决大问题，而是把大问题变成同类的小问题。`;
  }

  if (text.includes("边界") || text.includes("停止") || text.includes("终止") || text.includes("无限")) {
    return `${prefix}边界条件是递归停止继续深入的出口。如果没有边界，函数会一直调用自己，调用栈不断增长，最终可能栈溢出。你可以把它理解成镜子嵌套里必须有一个“最里面的一层”。`;
  }

  if (text.includes("调用栈") || text.includes("压栈") || text.includes("出栈") || text.includes("返回")) {
    return `${prefix}调用栈可以分两步看：递的阶段不断压入新的函数调用，直到触达边界；归的阶段从最内层开始返回结果，再一层层交还给上一层。建议用表格记录每层的 n 和返回值。`;
  }

  if (text.includes("阶乘") || text.includes("factorial")) {
    return `${prefix}阶乘递归通常写成 factorial(n)=n*factorial(n-1)，边界是 factorial(1)=1 或 factorial(0)=1。理解时重点看 n 如何逐步变小，以及返回值如何从 1 逐层乘回来。`;
  }

  return role === "teacher"
    ? "教师视角建议：可以从学情薄弱点、课中可视化活动、课后分层任务三个方面设计教学。递归课建议优先抓住边界条件、规模缩小和调用栈返回顺序。"
    : "学习提示：你可以从递归三要素分析这个问题：第一，有没有自调用；第二，问题规模有没有变小；第三，是否有能触达的边界条件。把这三点说清楚，递归逻辑通常就清楚了一半。";
}

async function handleAssistant(req, res) {
  try {
    const payload = await readJson(req);
    const question = String(payload.question || "").trim();
    const role = req.headers["x-user-role"] === "teacher" ? "teacher" : "student";

    if (!question) {
      sendJson(res, 400, { message: "问题不能为空" });
      return;
    }

    const apiKey = process.env.ANTHROPIC_API_KEY || process.env.DEEPSEEK_API_KEY;
    if (apiKey && typeof fetch === "function") {
      try {
        const response = await fetch("https://api.deepseek.com/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "deepseek-chat",
            messages: [
              {
                role: "system",
                content:
                  role === "teacher"
                    ? "你是《递归之镜》微课的AI教学助手，面向教师提供课前学情、课中活动、课后分层辅导建议。回答简洁、可执行。"
                    : "你是《递归之镜》微课的AI学习助手，面向学生解释递归、调用栈、阶乘、汉诺塔和边界条件。回答简洁、易懂。",
              },
              { role: "user", content: question },
            ],
            temperature: 0.3,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const answer = data.choices?.[0]?.message?.content;
          if (answer) {
            sendJson(res, 200, { answer });
            return;
          }
        }
      } catch (error) {
        // Fall back to local teaching rules.
      }
    }

    sendJson(res, 200, { answer: buildAssistantAnswer(question, role) });
  } catch (error) {
    sendJson(res, 500, { message: "AI助手处理失败" });
  }
}

function summarize(submissions) {
  const total = submissions.length;
  const averageScore = total
    ? Math.round(submissions.reduce((sum, item) => sum + item.score, 0) / total)
    : 0;
  const weakCounts = new Map();

  submissions.forEach((item) => {
    item.wrongConcepts.forEach((concept) => {
      weakCounts.set(concept, (weakCounts.get(concept) || 0) + 1);
    });
  });

  const topWeakPoint = [...weakCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  const introTime = !total ? "" : averageScore >= 86 ? "4分钟" : averageScore >= 66 ? "7分钟" : "10分钟";

  return { total, averageScore, topWeakPoint, introTime };
}

function summarizeReview(submissions) {
  const total = submissions.length;
  const averageScore = total
    ? Math.round(submissions.reduce((sum, item) => sum + item.score, 0) / total)
    : 0;
  const weakCounts = new Map();

  submissions.forEach((item) => {
    item.wrongConcepts.forEach((concept) => {
      weakCounts.set(concept, (weakCounts.get(concept) || 0) + 1);
    });
  });

  const topWeakPoint = [...weakCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  const reviewTask = !total
    ? ""
    : averageScore >= 86
      ? "拓展挑战"
      : averageScore >= 66
        ? "错题复盘"
        : "补救练习";

  return { total, averageScore, topWeakPoint, reviewTask };
}

async function handleCreateSubmission(req, res) {
  try {
    const payload = await readJson(req);
    const name = String(payload.name || "").trim();
    const className = String(payload.className || "未填写").trim();
    const answers = payload.answers || {};

    if (!name) {
      sendJson(res, 400, { message: "姓名不能为空" });
      return;
    }

    const result = analyzeAnswers(answers);
    const aiFeedback = await askDeepSeek({ ...result, answers });
    const studentFeedback = aiFeedback || buildStudentFeedback(result);
    const item = {
      id: Date.now().toString(36),
      name,
      className,
      answers,
      studentFeedback,
      createdAt: new Date().toISOString(),
      ...result,
    };

    const submissions = readSubmissions();
    submissions.unshift(item);
    writeSubmissions(submissions);
    sendJson(res, 201, item);
  } catch (error) {
    sendJson(res, 500, { message: "服务器处理失败" });
  }
}

async function handleCreateReviewSubmission(req, res) {
  try {
    const payload = await readJson(req);
    const name = String(payload.name || "").trim();
    const className = String(payload.className || "未填写").trim();
    const answers = payload.answers || {};

    if (!name) {
      sendJson(res, 400, { message: "姓名不能为空" });
      return;
    }

    const result = analyzeReviewAnswers(answers);
    const aiFeedback = await askDeepSeekForReview({ ...result, answers });
    const studentFeedback = aiFeedback || buildReviewStudentFeedback(result);
    const item = {
      id: Date.now().toString(36),
      name,
      className,
      answers,
      studentFeedback,
      createdAt: new Date().toISOString(),
      ...result,
    };

    const submissions = readReviewSubmissions();
    submissions.unshift(item);
    writeReviewSubmissions(submissions);
    sendJson(res, 201, item);
  } catch (error) {
    sendJson(res, 500, { message: "服务器处理失败" });
  }
}

function handleDashboard(res) {
  const submissions = readSubmissions();
  const summary = summarize(submissions);
  sendJson(res, 200, {
    ...summary,
    teacherFeedback: buildTeacherFeedback(summary),
    submissions,
  });
}

function handleReviewDashboard(res) {
  const submissions = readReviewSubmissions();
  const summary = summarizeReview(submissions);
  sendJson(res, 200, {
    ...summary,
    teacherFeedback: buildReviewTeacherFeedback(summary),
    submissions,
  });
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, `http://localhost:${PORT}`).pathname);
  const cleanPath = urlPath === "/" ? "/login.html" : urlPath;
  const filePath = path.normalize(path.join(ROOT, cleanPath));

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const type = mimeTypes[path.extname(filePath)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "POST" && url.pathname === "/api/submissions") {
    handleCreateSubmission(req, res);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/review-submissions") {
    handleCreateReviewSubmission(req, res);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/assistant") {
    handleAssistant(req, res);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/dashboard") {
    if (!isTeacherRequest(req)) {
      sendJson(res, 403, { message: "仅教师端可访问学情数据" });
      return;
    }
    handleDashboard(res);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/review-dashboard") {
    if (!isTeacherRequest(req)) {
      sendJson(res, 403, { message: "仅教师端可访问课后学情数据" });
      return;
    }
    handleReviewDashboard(res);
    return;
  }

  if (req.method === "GET") {
    serveStatic(req, res);
    return;
  }

  sendJson(res, 405, { message: "Method not allowed" });
});

ensureStore();
server.listen(PORT, () => {
  console.log(`递归之镜服务已启动：http://localhost:${PORT}`);
  console.log(`学生端：http://localhost:${PORT}/student.html`);
  console.log(`教师端：http://localhost:${PORT}/teacher.html`);
  console.log(`课后学生端：http://localhost:${PORT}/review-student.html`);
  console.log(`课后教师端：http://localhost:${PORT}/review-teacher.html`);
});
