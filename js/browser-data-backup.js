(function (global) {
  const catalogKey = "pixelsArtStudio.items.v1";
  const eventsKey = "pixelsArtStudio.events.v1";
  const backupFormat = "pixelsartstudio-local-data";
  const catalogStorage = global.PixelsArtStudioStorage;
  const eventsStorage = global.PixelsArtStudioEventsStorage;
  const main = document.querySelector("main");

  if (!catalogStorage || !eventsStorage || !main) {
    throw new Error("Não foi possível preparar o backup local do navegador.");
  }

  const toolbar = document.createElement("section");
  toolbar.className = "browser-data-backup";

  const actions = document.createElement("div");
  actions.className = "browser-data-backup-actions";

  const exportButton = document.createElement("button");
  exportButton.type = "button";
  exportButton.className = "button button-secondary";
  exportButton.textContent = "migração - Exportar Dados do Navegador";

  const importLabel = document.createElement("label");
  importLabel.className = "button button-primary file-button";
  importLabel.append(document.createTextNode("Importar Dados do Navegador"));

  const importInput = document.createElement("input");
  importInput.type = "file";
  importInput.accept = ".json,application/json";
  importInput.setAttribute("aria-label", "Selecionar backup JSON do navegador");
  importLabel.append(importInput);

  const error = document.createElement("p");
  error.className = "error-message";
  error.setAttribute("role", "alert");
  error.hidden = true;

  const status = document.createElement("p");
  status.className = "browser-data-backup-status";
  status.setAttribute("role", "status");
  status.hidden = true;

  actions.append(exportButton, importLabel);
  toolbar.append(actions, error, status);
  main.insertBefore(toolbar, main.firstElementChild);

  function reportError(message) {
    error.textContent = message || "";
    error.hidden = !message;
    status.hidden = true;
  }

  function reportStatus(message) {
    status.textContent = message || "";
    status.hidden = !message;
    error.hidden = true;
  }

  function readFile(file) {
    if (typeof file.text === "function") return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Não foi possível ler o arquivo selecionado."));
      reader.readAsText(file, "UTF-8");
    });
  }

  function buildBackup() {
    const items = catalogStorage.loadItems();
    const catalog = items === null ? null : { version: 1, items };
    const events = eventsStorage.hasStoredState()
      ? { version: 1, state: eventsStorage.load() }
      : null;
    if (catalog === null && events === null) {
      throw new Error("Não há dados locais do aplicativo para exportar.");
    }
    return {
      format: backupFormat,
      version: 1,
      exportedAt: new Date().toISOString(),
      data: { catalog, events }
    };
  }

  function downloadBackup(backup) {
    const date = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pixelsartstudio-dados-locais-${date}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    global.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function parseBackup(json) {
    let backup;
    try {
      backup = JSON.parse(json.replace(/^\uFEFF/, ""));
    } catch (error) {
      throw new Error(`O arquivo contém JSON inválido: ${error.message}`);
    }

    if (!backup || typeof backup !== "object" || Array.isArray(backup) ||
        backup.format !== backupFormat || backup.version !== 1 ||
        !backup.data || typeof backup.data !== "object" || Array.isArray(backup.data) ||
        Object.keys(backup.data).length !== 2 ||
        !Object.prototype.hasOwnProperty.call(backup.data, "catalog") ||
        !Object.prototype.hasOwnProperty.call(backup.data, "events")) {
      throw new Error("O arquivo não é um backup válido dos dados locais do navegador.");
    }

    const catalog = backup.data.catalog === null
      ? null
      : catalogStorage.parseBackup(backup.data.catalog);
    const events = backup.data.events === null
      ? null
      : eventsStorage.parseBackup(backup.data.events);
    if (catalog === null && events === null) {
      throw new Error("O backup não contém dados locais para restaurar.");
    }
    return { catalog, events };
  }

  function restoreStorageValue(key, value) {
    if (value === null) global.localStorage.removeItem(key);
    else global.localStorage.setItem(key, value);
  }

  function restoreBackup(data) {
    const previousCatalog = global.localStorage.getItem(catalogKey);
    const previousEvents = global.localStorage.getItem(eventsKey);
    try {
      if (data.catalog !== null) catalogStorage.saveItems(data.catalog);
      if (data.events !== null) eventsStorage.save(data.events);
    } catch (error) {
      const restoreErrors = [];
      try {
        restoreStorageValue(catalogKey, previousCatalog);
      } catch (restoreError) {
        restoreErrors.push(restoreError.message || String(restoreError));
      }
      try {
        restoreStorageValue(eventsKey, previousEvents);
      } catch (restoreError) {
        restoreErrors.push(restoreError.message || String(restoreError));
      }
      if (restoreErrors.length) {
        throw new Error(`A importação falhou: ${error.message || String(error)}. Também não foi possível restaurar o estado anterior: ${restoreErrors.join("; ")}`);
      }
      throw error;
    }
  }

  exportButton.addEventListener("click", () => {
    reportError("");
    try {
      downloadBackup(buildBackup());
      reportStatus("Backup JSON baixado. Nenhum dado compartilhado foi alterado.");
    } catch (error) {
      reportError(error.message || "Não foi possível exportar os dados locais.");
    }
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files && importInput.files[0];
    if (!file) return;
    reportError("");
    try {
      if (!/\.json$/i.test(file.name) && file.type !== "application/json") {
        throw new Error("Selecione um arquivo JSON de backup.");
      }
      const backup = parseBackup(await readFile(file));
      if (!global.confirm("O backup será restaurado somente no armazenamento local deste navegador e substituirá os conjuntos de dados presentes no arquivo. O Supabase e os dados compartilhados não serão alterados. Deseja continuar?")) return;
      restoreBackup(backup);
      reportStatus("Backup restaurado somente neste navegador. Recarregue a tela para disponibilizar os dados locais.");
    } catch (error) {
      reportError(error.message || "Não foi possível importar o backup local.");
    } finally {
      importInput.value = "";
    }
  });
})(window);
