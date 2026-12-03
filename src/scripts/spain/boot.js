import { createDataStore } from "./data.js";
import { initializeExplorer } from "./explorer.js";

const explorer = document.getElementById("explorer");
const atlas = document.getElementById("atlas");
const loading = document.getElementById("loading");
const message = document.getElementById("loadMessage");
const progress = document.getElementById("loadProgress");
const retry = document.getElementById("retry");
const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
const store = createDataStore(base);

async function withData(scope, render) {
  atlas.inert = true;
  explorer.setAttribute("aria-busy", "true");
  try {
    await store.load(scope, (done, total) => {
      loading.hidden = false;
      progress.max = total;
      progress.value = done;
      message.textContent = `Loading source files (${done} of ${total})…`;
    });
    render();
    atlas.hidden = false;
    loading.hidden = true;
  } catch (error) {
    const detail = document.getElementById("loadError");
    atlas.hidden = true;
    loading.hidden = false;
    message.textContent = "The explorer could not load its data.";
    detail.textContent = error.message;
    detail.hidden = false;
    retry.hidden = false;
  } finally {
    atlas.inert = false;
    explorer.removeAttribute("aria-busy");
  }
}

retry.addEventListener("click", () => window.location.reload());
withData({ mode: "official", level: "p", province: "", unit: "pct" }, () => {
  initializeExplorer(store.values, withData);
});
