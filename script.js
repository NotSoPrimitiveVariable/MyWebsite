const root = document.documentElement;
const toggle = document.querySelector(".theme-toggle");
const icon = document.querySelector(".theme-icon");
const label = document.querySelector(".theme-label");

function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === "dark";
  toggle.setAttribute("aria-pressed", String(dark));
  toggle.setAttribute(
    "aria-label",
    `Switch to ${dark ? "light" : "dark"} mode`,
  );
  icon.textContent = dark ? "☀" : "☾";
  label.textContent = dark ? "Light mode" : "Dark mode";
}

const savedTheme = localStorage.getItem("resume-theme");
const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
  ? "dark"
  : "light";
setTheme(savedTheme || preferredTheme);

toggle.addEventListener("click", () => {
  const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
  localStorage.setItem("resume-theme", nextTheme);
});

document.querySelector("#year").textContent = new Date().getFullYear();
