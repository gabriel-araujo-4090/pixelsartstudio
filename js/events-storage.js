(function (global) {
  const STORAGE_KEY = "pixelsArtStudio.events.v1";

  function fail(message) {
    throw new Error(message);
  }

  function requireObject(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      fail(`${label} deve ser um objeto válido.`);
    }
  }

  function requireKeys(value, expected, label) {
    const keys = Object.keys(value).sort();
    const wanted = expected.slice().sort();
    if (keys.length !== wanted.length || keys.some((key, index) => key !== wanted[index])) {
      fail(`${label} contém campos ausentes ou não reconhecidos.`);
    }
  }

  function requireId(value, label) {
    if (typeof value !== "string" || value.trim() === "") fail(`${label} é inválido.`);
  }

  function requireName(value, label) {
    if (typeof value !== "string" || value.trim() === "") fail(`${label} deve ser preenchido.`);
  }

  function requirePrice(value, label) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      fail(`${label} deve ser um número finito igual ou maior que zero.`);
    }
  }

  function requireInteger(value, label, minimum) {
    if (!Number.isInteger(value) || value < minimum) {
      fail(`${label} deve ser um inteiro igual ou maior que ${minimum}.`);
    }
  }

  function requireDate(value, label, nullable) {
    if (nullable && value === null) return;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      fail(`${label} deve estar no formato AAAA-MM-DD.`);
    }
    const parsed = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      fail(`${label} é inválida.`);
    }
  }

  function requireDateTime(value, label, nullable) {
    if (nullable && value === null) return;
    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/.test(value) ||
        Number.isNaN(Date.parse(value))) {
      fail(`${label} deve ser uma data/hora ISO 8601 válida.`);
    }
    requireDate(value.slice(0, 10), label, false);
  }

  function validateProduct(product, index, ids, names) {
    requireObject(product, `O produto ${index + 1}`);
    requireKeys(product, ["id", "nome", "precoUnitario", "quantidadeInicial", "quantidadeDisponivel"], `O produto ${index + 1}`);
    requireId(product.id, `O identificador do produto ${index + 1}`);
    if (ids.has(product.id)) fail(`O identificador do produto "${product.id}" está duplicado.`);
    ids.add(product.id);
    requireName(product.nome, `O nome do produto ${index + 1}`);
    const normalizedName = product.nome.trim().toLocaleLowerCase();
    if (names.has(normalizedName)) fail(`O nome do produto "${product.nome}" está duplicado.`);
    names.add(normalizedName);
    requirePrice(product.precoUnitario, `O preço do produto "${product.nome}"`);
    requireInteger(product.quantidadeInicial, `A quantidade inicial de "${product.nome}"`, 0);
    requireInteger(product.quantidadeDisponivel, `A quantidade disponível de "${product.nome}"`, 0);
  }

  function validateSale(sale, index, saleIds) {
    requireObject(sale, `A venda ${index + 1}`);
    requireKeys(sale, ["id", "dataHora", "itens", "total"], `A venda ${index + 1}`);
    requireId(sale.id, `O identificador da venda ${index + 1}`);
    if (saleIds.has(sale.id)) fail(`O identificador da venda "${sale.id}" está duplicado.`);
    saleIds.add(sale.id);
    requireDateTime(sale.dataHora, `A data/hora da venda ${index + 1}`, false);
    if (!Array.isArray(sale.itens) || sale.itens.length === 0) {
      fail(`A venda ${index + 1} deve conter ao menos um item.`);
    }
    const total = sale.itens.reduce((sum, item, itemIndex) => {
      requireObject(item, `O item ${itemIndex + 1} da venda ${index + 1}`);
      requireKeys(item, ["produtoId", "nomeProduto", "quantidade", "precoUnitario", "subtotal"], `O item ${itemIndex + 1} da venda ${index + 1}`);
      requireId(item.produtoId, `O identificador do produto no item ${itemIndex + 1}`);
      requireName(item.nomeProduto, `O nome do produto no item ${itemIndex + 1}`);
      requireInteger(item.quantidade, `A quantidade do item ${itemIndex + 1}`, 1);
      requirePrice(item.precoUnitario, `O preço do item ${itemIndex + 1}`);
      requirePrice(item.subtotal, `O subtotal do item ${itemIndex + 1}`);
      const expectedSubtotal = item.quantidade * item.precoUnitario;
      if (!Number.isFinite(expectedSubtotal) || item.subtotal !== expectedSubtotal) {
        fail(`O subtotal do item ${itemIndex + 1} da venda ${index + 1} é inconsistente.`);
      }
      return sum + item.subtotal;
    }, 0);
    requirePrice(sale.total, `O total da venda ${index + 1}`);
    if (!Number.isFinite(total) || sale.total !== total) {
      fail(`O total da venda ${index + 1} é inconsistente.`);
    }
  }

  function validateEvent(event, label, completedExpected) {
    requireObject(event, label);
    requireKeys(event, ["id", "data", "produtos", "vendas", "concluido", "concluidoEm"], label);
    requireId(event.id, `O identificador de ${label}`);
    requireDate(event.data, `A data de ${label}`, true);
    if (!Array.isArray(event.produtos)) fail(`A lista de produtos de ${label} é inválida.`);
    if (!Array.isArray(event.vendas)) fail(`A lista de vendas de ${label} é inválida.`);
    if (typeof event.concluido !== "boolean" || event.concluido !== completedExpected) {
      fail(`O status de conclusão de ${label} é inválido.`);
    }
    if (completedExpected) {
      requireDateTime(event.concluidoEm, `A data de conclusão de ${label}`, false);
      if (event.data === null) fail(`${label} concluído não pode estar sem data.`);
    } else if (event.concluidoEm !== null) {
      fail(`O evento em andamento não pode ter data de conclusão.`);
    }

    const productIds = new Set();
    const names = new Set();
    event.produtos.forEach((product, index) => validateProduct(product, index, productIds, names));
    const saleIds = new Set();
    event.vendas.forEach((sale, index) => validateSale(sale, index, saleIds));
  }

  function validateState(state) {
    requireObject(state, "O estado de eventos");
    requireKeys(state, ["current", "history"], "O estado de eventos");
    validateEvent(state.current, "o evento atual", false);
    if (!Array.isArray(state.history)) fail("O histórico de eventos deve ser uma lista.");
    if (state.history.length > 2) fail("O histórico pode conter no máximo dois eventos concluídos.");
    const eventIds = new Set([state.current.id]);
    let previousCompletion = Infinity;
    state.history.forEach((event, index) => {
      validateEvent(event, `o evento concluído ${index + 1}`, true);
      if (eventIds.has(event.id)) fail(`O identificador de evento "${event.id}" está duplicado.`);
      eventIds.add(event.id);
      const completedAt = Date.parse(event.concluidoEm);
      if (completedAt > previousCompletion) fail("O histórico não está ordenado do mais recente para o mais antigo.");
      previousCompletion = completedAt;
    });
    return state;
  }

  function getStorage() {
    try {
      if (typeof global.localStorage === "undefined" || global.localStorage === null) {
        fail("O armazenamento local não está disponível neste navegador.");
      }
      return global.localStorage;
    } catch (error) {
      if (error instanceof Error && error.message === "O armazenamento local não está disponível neste navegador.") {
        throw error;
      }
      fail(`Não foi possível acessar o armazenamento local: ${error.message}`);
    }
  }

  function newEvent() {
    const domain = global.PixelsArtStudioEventsDomain;
    if (domain && typeof domain.createEvent === "function") return domain.createEvent();
    const random = global.crypto && typeof global.crypto.randomUUID === "function"
      ? global.crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
    return {
      id: `evt_${random}`,
      data: null,
      produtos: [],
      vendas: [],
      concluido: false,
      concluidoEm: null,
    };
  }

  function hasStoredState() {
    return getStorage().getItem(STORAGE_KEY) !== null;
  }

  function load() {
    const storage = getStorage();
    let stored;
    try {
      stored = storage.getItem(STORAGE_KEY);
    } catch (error) {
      fail(`Não foi possível ler os eventos salvos: ${error.message}`);
    }

    if (stored === null) return { current: newEvent(), history: [] };
    let parsed;
    try {
      parsed = JSON.parse(stored);
    } catch (error) {
      fail(`Os eventos salvos contêm JSON inválido: ${error.message}`);
    }
    try {
      validateState(parsed);
    } catch (error) {
      fail(`Os eventos salvos são inválidos: ${error.message}`);
    }
    return JSON.parse(JSON.stringify(parsed));
  }

  function save(state) {
    const validatedState = validateState(state);
    try {
      getStorage().setItem(STORAGE_KEY, JSON.stringify(validatedState));
    } catch (error) {
      fail(`Não foi possível restaurar os eventos no armazenamento local: ${error.message}`);
    }
    return JSON.parse(JSON.stringify(validatedState));
  }

  function parseBackup(json) {
    let backup = json;
    if (typeof json === "string") {
      try {
        backup = JSON.parse(json.replace(/^\uFEFF/, ""));
      } catch (error) {
        fail(`O backup de eventos contém JSON inválido: ${error.message}`);
      }
    }
    if (!backup || typeof backup !== "object" || Array.isArray(backup) ||
        backup.version !== 1 || Object.keys(backup).length !== 2 ||
        !Object.prototype.hasOwnProperty.call(backup, "state")) {
      fail("O backup de eventos não possui uma versão ou estrutura válida.");
    }
    return JSON.parse(JSON.stringify(validateState(backup.state)));
  }

  global.PixelsArtStudioEventsStorage = { load, hasStoredState, save, parseBackup };
})(window);
