const loginRole = document.querySelector("#loginRole");
const logoutBtn = document.querySelector("#logoutBtn");
const user = JSON.parse(sessionStorage.getItem("recursionUser") || "null");

if (!user) {
  window.location.href = "./login.html";
} else {
  loginRole.textContent = `${user.label}已登录`;
  document.querySelectorAll("[data-role-card]").forEach((card) => {
    card.hidden = card.dataset.roleCard !== user.role;
  });
}

logoutBtn.addEventListener("click", () => {
  sessionStorage.removeItem("recursionUser");
  window.location.href = "./login.html";
});
