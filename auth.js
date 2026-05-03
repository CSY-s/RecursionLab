const roleHome = {
  student: "./process-student.html",
  teacher: "./process-teacher.html",
};

const authRoot = document.querySelector("[data-allow-role]");
const currentUser = JSON.parse(sessionStorage.getItem("recursionUser") || "null");

if (authRoot) {
  const allowedRoles = authRoot.dataset.allowRole.split(",").map((item) => item.trim());

  if (!currentUser) {
    window.location.replace("./login.html");
  } else if (!allowedRoles.includes(currentUser.role)) {
    window.location.replace(roleHome[currentUser.role] || "./login.html");
  }
}
