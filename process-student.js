const scrollButtons = document.querySelectorAll("[data-scroll-target]");

scrollButtons.forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(`#${button.dataset.scrollTarget}`)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
});
