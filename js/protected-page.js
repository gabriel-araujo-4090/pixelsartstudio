const scriptsByPage = {
  inicio: ["domain.js", "storage.js", "app.js"],
  chaveiros: ["domain.js", "storage.js", "app.js"],
  embalagens: ["domain.js", "storage.js", "app.js"],
  materiais: ["domain.js", "storage.js", "app.js"],
  eventos: ["domain.js", "storage.js", "events-domain.js", "events-storage.js", "events-app.js"]
};

function showPageError(message) {
  const error = document.getElementById("app-error");
  if (error) {
    error.textContent = message;
    error.hidden = false;
  }
  document.documentElement.classList.remove("auth-pending");
}

function loadScript(source) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL(source, document.baseURI).href;
    if (source.endsWith("/events-app.js")) script.type = "module";
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Não foi possível carregar ${source}.`));
    document.body.append(script);
  });
}

async function initializeProtectedPage() {
  try {
    const { requireAuthenticatedSession } = await import("./auth-guard.js");
    const access = await requireAuthenticatedSession();
    if (!access) return;
    window.PixelsArtStudioAccess = access;

    const pageScripts = scriptsByPage[document.body.dataset.page];
    if (!pageScripts) throw new Error("A página solicitada não está configurada.");

    const scriptDirectory = document.body.dataset.page === "inicio" ? "js/" : "../js/";
    for (const script of pageScripts) {
      await loadScript(`${scriptDirectory}${script}`);
    }
    if (document.body.dataset.page !== "eventos") {
      await loadScript(`${scriptDirectory}events-domain.js`);
      await loadScript(`${scriptDirectory}events-storage.js`);
    }
    await loadScript(`${scriptDirectory}browser-data-backup.js`);

    document.documentElement.classList.remove("auth-pending");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    showPageError(`Não foi possível carregar a aplicação: ${message}`);
  }
}

void initializeProtectedPage();
