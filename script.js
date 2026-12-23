const root = document.documentElement;
const toggle = document.querySelector(".theme-toggle");
const label = document.querySelector(".theme-label");

function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === "dark";
  toggle.setAttribute("aria-pressed", String(dark));
  toggle.setAttribute(
    "aria-label",
    `Switch to ${dark ? "light" : "dark"} mode`,
  );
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

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const seasonPicker = document.querySelector(".season-picker");
if (seasonPicker) {
  const results = document.querySelectorAll(".season-results");

  function showSeason(season) {
    for (const result of results) {
      result.hidden = result.dataset.season !== season;
    }
  }

  showSeason(seasonPicker.querySelector("input:checked").value);
  seasonPicker.addEventListener("change", (event) => showSeason(event.target.value));
  seasonPicker.hidden = false;
}
