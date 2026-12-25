(function (global) {
  const catalogKey = "pixelsArtStudio.items.v1";
  const eventsKey = "pixelsArtStudio.events.v1";
  const backupFormat = "pixelsartstudio-local-data";
  const catalogStorage = global.PixelsArtStudioStorage;
  const eventsStorage = global.PixelsArtStudioEventsStorage;
  const main = document.querySelector("main");
  const scriptUrl = document.currentScript && document.currentScript.src;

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

  const clearButton = document.createElement("button");
  clearButton.type = "button";
  clearButton.className = "button button-danger";
  clearButton.textContent = "Limpar Dados Locais";

  const error = document.createElement("p");
  error.className = "error-message";
  error.setAttribute("role", "alert");
  error.hidden = true;

  const status = document.createElement("p");
  status.className = "browser-data-backup-status";
  status.setAttribute("role", "status");
  status.hidden = true;

  actions.append(exportButton, importLabel, clearButton);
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

  function hasEventData(event) {
    return Boolean(event && (
      event.data ||
      (event.produtos && event.produtos.length) ||
      (event.vendas && event.vendas.length)
    ));
  }

  function isEmptyRemoteEvent(event) {
    return Boolean(event && !event.data &&
      !(event.produtos || []).length &&
      !(event.vendas || []).length);
  }

  async function migrateBackupToRemote(data) {
    const access = global.PixelsArtStudioAccess;
    if (!access || !access.groupId) {
      throw new Error("Entre e valide sua associação ao grupo antes de importar o backup.");
    }
    if (access.role !== "owner") {
      throw new Error("Somente o proprietário do grupo pode migrar o backup para o Supabase.");
    }

    const [supabaseModule, catalogModule, eventsModule] = await Promise.all([
      import(new URL("./supabase.js", scriptUrl).href),
      import(new URL("./catalog-service.js", scriptUrl).href),
      import(new URL("./events-service.js", scriptUrl).href)
    ]);
    const catalogService = catalogModule.createCatalogService(supabaseModule.supabase);
    const eventsService = eventsModule.createEventsService(supabaseModule.supabase);
    const result = { catalogCount: 0, eventCount: 0, skippedCurrent: false };

    if (data.catalog !== null) {
      const remoteItems = await catalogService.load(access.groupId);
      const remoteItemIds = new Set(remoteItems.map(item => `${item.categoria}:${item.id}`));
      for (const item of data.catalog) {
        const key = `${item.categoria}:${item.id}`;
        if (remoteItemIds.has(key)) continue;
        await catalogService.create(access.groupId, item);
        remoteItemIds.add(key);
        result.catalogCount += 1;
      }
    }

    if (data.events !== null) {
      const remoteState = await eventsService.load(access.groupId);
      const remoteLegacyIds = new Set([
        remoteState.current && remoteState.current._legacyId,
        ...(remoteState.history || []).map(event => event._legacyId)
      ].filter(Boolean));
      const localCompleted = (data.events.history || []).filter(event => event.concluido);
      const pendingCompleted = localCompleted.filter(event => !remoteLegacyIds.has(event.id));
      const localCurrent = hasEventData(data.events.current) ? data.events.current : null;
      const currentAlreadyImported = localCurrent && remoteLegacyIds.has(localCurrent.id);
      const pendingCurrent = localCurrent && !currentAlreadyImported ? localCurrent : null;
      const importCurrent = pendingCurrent &&
        (!remoteState.current || isEmptyRemoteEvent(remoteState.current));
      result.skippedCurrent = Boolean(pendingCurrent && remoteState.current && !isEmptyRemoteEvent(remoteState.current));
      const candidates = [...pendingCompleted, ...(importCurrent ? [pendingCurrent] : [])];

      for (const event of candidates) {
        await eventsService.importLegacyEvent(access.groupId, event);
        remoteLegacyIds.add(event.id);
        result.eventCount += 1;
      }
    }

    return result;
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

  function clearLocalData() {
    const previousCatalog = global.localStorage.getItem(catalogKey);
    const previousEvents = global.localStorage.getItem(eventsKey);
    if (previousCatalog === null && previousEvents === null) return false;

    try {
      global.localStorage.removeItem(catalogKey);
      global.localStorage.removeItem(eventsKey);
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
        throw new Error(`Não foi possível concluir a limpeza: ${error.message || String(error)}. A restauração dos dados locais também falhou: ${restoreErrors.join("; ")}`);
      }
      throw error;
    }
    return true;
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

  clearButton.addEventListener("click", () => {
    reportError("");
    if (!global.confirm("Esta ação removerá somente os dados locais de catálogo e eventos deste navegador. Não apaga o Supabase nem a sessão de login. Confirme que exportou o JSON e verificou a migração remota antes de continuar. Deseja limpar os dados locais?")) return;
    try {
      if (!clearLocalData()) {
        reportStatus("Não há dados locais de catálogo ou eventos para remover.");
        return;
      }
      reportStatus("Dados locais removidos. A sessão e os dados do Supabase foram mantidos. Atualizando a tela...");
      global.setTimeout(() => global.location.reload(), 1500);
    } catch (error) {
      reportError(error.message || "Não foi possível limpar os dados locais.");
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
      const access = global.PixelsArtStudioAccess;
      if (!access || !access.groupId) {
        throw new Error("Entre e valide sua associação ao grupo antes de importar. Nenhum dado foi alterado.");
      }
      if (access.role !== "owner") {
        throw new Error("Somente o proprietário do grupo pode importar dados. Nenhum dado foi alterado.");
      }
      if (!global.confirm("O backup será restaurado neste navegador e migrado para o grupo no Supabase. Dados remotos existentes serão preservados; um evento remoto totalmente vazio poderá ser substituído pelo evento do backup. Itens e eventos já importados não serão duplicados. Deseja continuar?")) return;
      try {
        restoreBackup(backup);
      } catch (error) {
        reportError(`Não foi possível restaurar o backup local: ${error.message || String(error)}`);
        return;
      }
      let migration;
      try {
        migration = await migrateBackupToRemote(backup);
      } catch (error) {
        reportError(`O backup foi restaurado localmente, mas a migração remota não foi concluída: ${error.message || String(error)}. O backup local foi preservado; importe novamente para tentar outra vez.`);
        return;
      }
      const summary = `${migration.catalogCount} item(ns) de catálogo e ${migration.eventCount} evento(s) migrado(s) para o grupo.`;
      const conflict = migration.skippedCurrent
        ? " O evento local em andamento foi preservado neste navegador porque já existe um evento remoto com dados."
        : "";
      reportStatus(`${summary}${conflict} Atualizando a tela...`);
      global.setTimeout(() => global.location.reload(), 1500);
    } catch (error) {
      reportError(error.message || "Não foi possível importar o backup.");
    } finally {
      importInput.value = "";
    }
  });
})(window);
