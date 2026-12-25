(function (global) {
const DEFAULT_ITEMS = global.PixelsArtStudioDomain.DEFAULT_ITEMS;

const STORAGE_KEY = "pixelsArtStudio.items.v1";
const VALID_ID = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const VALID_CATEGORIES = new Set(["MATERIAL", "EMBALAGEM"]);

function getStorage() {
  try {
    if (typeof localStorage === "undefined") {
      throw new Error("O armazenamento local não está disponível neste navegador.");
    }
    return localStorage;
  } catch (error) {
    if (error instanceof Error && error.message === "O armazenamento local não está disponível neste navegador.") {
      throw error;
    }
    throw new Error(`Não foi possível acessar o armazenamento local: ${error.message}`);
  }
}

function validateItems(items) {
  if (!Array.isArray(items)) {
    throw new Error("A lista de itens deve ser válida.");
  }

  const ids = new Set();
  return items.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`O item ${index + 1} deve ser um objeto válido.`);
    }
    const id = item.id;
    const nome = item.nome === undefined ? item.name : item.nome;
    const precoUnitario = item.precoUnitario === undefined ? item.unitPrice : item.precoUnitario;
    const categoria = item.categoria === undefined ? item.category : item.categoria;
    const ativo = item.ativo === undefined ? item.active : item.ativo;

    if (typeof id !== "string" || !VALID_ID.test(id)) {
      throw new Error(`O identificador do item ${index + 1} é inválido.`);
    }
    if (ids.has(id)) {
      throw new Error(`O identificador "${id}" está duplicado.`);
    }
    ids.add(id);
    if (typeof nome !== "string" || nome.trim().length === 0) {
      throw new Error(`O item "${id}" precisa ter um nome.`);
    }
    if (typeof precoUnitario !== "number" || !Number.isFinite(precoUnitario) || precoUnitario < 0) {
      throw new Error(`O preço unitário de "${id}" deve ser um número igual ou maior que zero.`);
    }
    if (!VALID_CATEGORIES.has(categoria)) {
      throw new Error(`A categoria do item "${id}" é inválida.`);
    }
    if (typeof ativo !== "boolean") {
      throw new Error(`O status do item "${id}" é inválido.`);
    }

    return { id, nome, precoUnitario, categoria, ativo };
  });
}

function readStoredItems(storage) {
  const storedValue = storage.getItem(STORAGE_KEY);
  if (storedValue === null) {
    return null;
  }

  let parsed;
  try {
    parsed = JSON.parse(storedValue);
  } catch (error) {
    throw new Error(`Os dados salvos contêm JSON inválido: ${error.message}`);
  }
  const validatedItems = validateItems(parsed);
  if (JSON.stringify(parsed) !== JSON.stringify(validatedItems)) {
    storage.setItem(STORAGE_KEY, JSON.stringify(validatedItems));
  }
  return validatedItems;
}

function loadItems() {
  const storage = getStorage();
  return readStoredItems(storage);
}

function saveItems(items) {
  const validatedItems = validateItems(items);
  getStorage().setItem(STORAGE_KEY, JSON.stringify(validatedItems));
  return validatedItems;
}

function exportBackup() {
  return JSON.stringify({ version: 1, items: loadItems() });
}

function importBackup(json) {
  let backup = json;
  if (typeof json === "string") {
    try {
      backup = JSON.parse(json);
    } catch (error) {
      throw new Error(`O backup contém JSON inválido: ${error.message}`);
    }
  }

  if (!backup || typeof backup !== "object" || Array.isArray(backup) ||
      backup.version !== 1 || !Array.isArray(backup.items)) {
    throw new Error("O backup deve conter uma versão válida e uma lista de itens.");
  }

  const validatedItems = validateItems(backup.items);
  getStorage().setItem(STORAGE_KEY, JSON.stringify(validatedItems));
  return validatedItems;
}

function parseBackup(json) {
  let backup = json;
  if (typeof json === "string") {
    try {
      backup = JSON.parse(json);
    } catch (error) {
      throw new Error(`O backup contém JSON inválido: ${error.message}`);
    }
  }
  if (!backup || typeof backup !== "object" || Array.isArray(backup) ||
      backup.version !== 1 || !Array.isArray(backup.items)) {
    throw new Error("O backup deve conter uma versão válida e uma lista de itens.");
  }
  return validateItems(backup.items);
}

function resetItems() {
  return saveItems(DEFAULT_ITEMS);
}

global.PixelsArtStudioStorage = {
  loadItems,
  saveItems,
  exportBackup,
  importBackup,
  parseBackup,
  resetItems,
};
})(window);
