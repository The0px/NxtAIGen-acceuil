// Améliorations facultatives, pilotées par des attributs data-*.
// Sans JavaScript, le site suit le thème du système et tout le contenu reste lisible.

const root = document.documentElement;
const schemeMeta = document.querySelector('meta[name="color-scheme"]');
const themeColors = document.querySelectorAll('meta[name="theme-color"]');
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Doit rester égal à --ground (styles.css) dans chaque thème.
const GROUND = { light: "#f3f5f7", dark: "#121314" };

/* Thème : système, clair ou sombre. Le choix est appliqué avant le rendu par le script du <head>. */

function readStoredScheme() {
  try {
    const saved = localStorage.getItem("theme");
    return saved === "light" || saved === "dark" ? saved : "light dark";
  } catch {
    return "light dark";
  }
}

function applyScheme(scheme) {
  schemeMeta.content = scheme;
  const resolved = scheme === "light dark" ? null : scheme;
  themeColors.forEach((meta) => {
    const media = meta.media.includes("dark") ? "dark" : "light";
    meta.content = GROUND[resolved ?? media];
  });
}

function setupTheme(control) {
  const buttons = control.querySelectorAll("[data-scheme]");
  const choiceName = { "light dark": "system", light: "light", dark: "dark" };

  function render(scheme) {
    control.dataset.choice = choiceName[scheme];
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.scheme === scheme));
    });
  }

  control.hidden = false;
  render(readStoredScheme());
  // Repère posé sans transition, puis transition armée à l'image suivante.
  requestAnimationFrame(() => requestAnimationFrame(() => (control.dataset.ready = "")));

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const scheme = button.dataset.scheme;
      try {
        if (scheme === "light dark") localStorage.removeItem("theme");
        else localStorage.setItem("theme", scheme);
      } catch {}
      applyScheme(scheme);
      render(scheme);
    });
  });

  // Un autre onglet a changé le thème.
  addEventListener("storage", (event) => {
    if (event.key !== "theme") return;
    const scheme = readStoredScheme();
    applyScheme(scheme);
    render(scheme);
  });
}

/* Pile de fenêtres : la fenêtre de l'outil survolé ou ciblé dans la liste passe devant. */

function setupStack(stack) {
  const index = document.querySelector("[data-stack-index]");
  if (!index) return;
  const rows = index.querySelectorAll("[data-stack-target]");

  function bringToFront(name) {
    stack.querySelectorAll("[data-stack-item]").forEach((win) => {
      win.toggleAttribute("data-front", win.dataset.stackItem === name);
    });
    rows.forEach((row) => row.toggleAttribute("data-active", row.dataset.stackTarget === name));
  }

  rows.forEach((row) => {
    const show = () => bringToFront(row.dataset.stackTarget);
    // Survol seulement avec une vraie souris : au doigt, le toucher ouvre déjà le lien.
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") show();
    });
    row.addEventListener("focus", show);
  });

  index.addEventListener("pointerleave", () => {
    rows.forEach((row) => row.removeAttribute("data-active"));
  });
}

/* Copier une commande, avec une confirmation lue par les lecteurs d'écran. */

function setupCopy(button) {
  if (!navigator.clipboard) return;
  const status = button.closest(".install")?.querySelector("[data-copy-status]");
  let timer;

  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
    } catch {
      if (status) status.textContent = status.dataset.fail;
      return;
    }
    button.setAttribute("data-copied", "");
    if (status) status.textContent = `${status.dataset.done} ${button.dataset.copy}`;
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.removeAttribute("data-copied");
      if (status) status.textContent = "";
    }, reducedMotion.matches ? 2500 : 1800);
  });
}

document.querySelectorAll("[data-theme-control]").forEach(setupTheme);
document.querySelectorAll("[data-stack]").forEach(setupStack);
document.querySelectorAll("[data-copy]").forEach(setupCopy);
