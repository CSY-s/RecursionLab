const aiUser = JSON.parse(sessionStorage.getItem("recursionUser") || "null");

if (aiUser) {
  const widget = document.createElement("section");
  widget.className = "global-ai-widget";
  widget.innerHTML = `
    <button class="global-ai-toggle" type="button" aria-expanded="false">AI</button>
    <div class="global-ai-panel" hidden>
      <header>
        <div>
          <strong>${aiUser.role === "teacher" ? "AI 教学助手" : "AI 学习助手"}</strong>
          <span>${aiUser.role === "teacher" ? "教学建议 / 学情分析" : "递归答疑 / 学习提示"}</span>
        </div>
        <button class="global-ai-close" type="button">×</button>
      </header>
      <div class="global-ai-messages">
        <div class="global-ai-message ai">
          ${aiUser.role === "teacher"
            ? "可以问我：这节课怎么根据学情调整导入？如何设计分层练习？"
            : "可以问我：递归边界是什么？调用栈怎么看？汉诺塔怎么拆？"}
        </div>
      </div>
      <form class="global-ai-form">
        <input type="text" placeholder="${aiUser.role === "teacher" ? "输入教学问题..." : "输入学习问题..."}" />
        <button class="primary-button" type="submit">发送</button>
      </form>
    </div>
  `;

  document.body.appendChild(widget);

  const toggle = widget.querySelector(".global-ai-toggle");
  const close = widget.querySelector(".global-ai-close");
  const panel = widget.querySelector(".global-ai-panel");
  const form = widget.querySelector(".global-ai-form");
  const input = widget.querySelector("input");
  const messages = widget.querySelector(".global-ai-messages");

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  }

  function appendMessage(type, text) {
    const message = document.createElement("div");
    message.className = `global-ai-message ${type}`;
    message.textContent = text;
    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
  }

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  close.addEventListener("click", () => setOpen(false));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();

    if (!question) {
      return;
    }

    appendMessage("user", question);
    input.value = "";

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-User-Role": aiUser.role,
        },
        body: JSON.stringify({ question }),
      });

      if (!response.ok) {
        throw new Error("AI request failed");
      }

      const data = await response.json();
      appendMessage("ai", data.answer || "我暂时没有生成有效回答。");
    } catch (error) {
      appendMessage("ai", "AI 助手暂时不可用，请确认后端服务已启动，或稍后再试。");
    }
  });
}
