const form = document.querySelector("#loginForm");
const username = document.querySelector("#username");
const password = document.querySelector("#password");
const loginHint = document.querySelector("#loginHint");

const accounts = {
  student: {
    username: "student",
    password: "123456",
    label: "学生",
    name: "小林",
    className: "计科 2301",
  },
  teacher: {
    username: "teacher",
    password: "123456",
    label: "教师",
    name: "李老师",
    className: "递归之镜课堂",
  },
};

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const role = new FormData(form).get("role");
  const account = accounts[role];
  const inputName = username.value.trim();
  const inputPassword = password.value.trim();

  if (inputName !== account.username || inputPassword !== account.password) {
    loginHint.textContent = "账号或密码不正确，请使用演示账号登录。";
    loginHint.classList.add("error");
    return;
  }

  sessionStorage.setItem(
    "recursionUser",
    JSON.stringify({
      role,
      label: account.label,
      username: account.username,
      name: account.name,
      className: account.className,
      loginAt: new Date().toISOString(),
    }),
  );

  window.location.href = role === "student" ? "./process-student.html" : "./process-teacher.html";
});
