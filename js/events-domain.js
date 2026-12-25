(function (global) {
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

  function fail(message) {
    throw new Error(message);
  }

  function requireObject(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      fail(`${label} deve ser um objeto válido.`);
    }
  }

  function requireText(value, label) {
    if (typeof value !== "string" || value.trim() === "") {
      fail(`${label} deve ser preenchido.`);
    }
    return value.trim();
  }

  function requirePrice(value, label) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      fail(`${label} deve ser um número finito igual ou maior que zero.`);
    }
    return value;
  }

  function requireInteger(value, label, minimum) {
    if (!Number.isInteger(value) || value < minimum) {
      fail(`${label} deve ser um número inteiro igual ou maior que ${minimum}.`);
    }
    return value;
  }

  function createId(prefix) {
    const random = global.crypto && typeof global.crypto.randomUUID === "function"
      ? global.crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
    return `${prefix}_${random}`;
  }

  function assertEditable(event) {
    requireObject(event, "O evento");
    if (event.concluido !== false) {
      fail("Eventos concluídos são somente para consulta e exportação.");
    }
  }

  function validateNameAvailable(products, name, ignoredId) {
    const normalized = name.trim().toLocaleLowerCase();
    if (products.some((product) =>
      product.id !== ignoredId && product.nome.trim().toLocaleLowerCase() === normalized
    )) {
      fail(`Já existe um produto chamado "${name}".`);
    }
  }

  function productValues(values) {
    requireObject(values, "Os dados do produto");
    return {
      nome: requireText(values.nome, "O nome do produto"),
      precoUnitario: requirePrice(values.precoUnitario, "O preço unitário"),
      quantidade: requireInteger(values.quantidade, "A quantidade", 0),
    };
  }

  function createEvent() {
    return {
      id: createId("evt"),
      data: null,
      produtos: [],
      vendas: [],
      concluido: false,
      concluidoEm: null,
    };
  }

  function setEventDate(event, date) {
    assertEditable(event);
    if (date !== null && (typeof date !== "string" || !isValidDate(date))) {
      fail("A data do evento deve estar no formato AAAA-MM-DD.");
    }
    event.data = date;
    return event;
  }

  function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }

  function addProduct(event, values) {
    assertEditable(event);
    if (!Array.isArray(event.produtos)) fail("A lista de produtos do evento é inválida.");
    const input = productValues(values);
    validateNameAvailable(event.produtos, input.nome);
    const product = {
      id: createId("prod"),
      nome: input.nome,
      precoUnitario: input.precoUnitario,
      quantidadeInicial: input.quantidade,
      quantidadeDisponivel: input.quantidade,
    };
    event.produtos.push(product);
    return product;
  }

  function updateProduct(event, productId, values) {
    assertEditable(event);
    if (!Array.isArray(event.produtos)) fail("A lista de produtos do evento é inválida.");
    const product = event.produtos.find((item) => item.id === productId);
    if (!product) fail("O produto não foi encontrado neste evento.");
    const input = productValues(values);
    validateNameAvailable(event.produtos, input.nome, productId);
    product.nome = input.nome;
    product.precoUnitario = input.precoUnitario;
    product.quantidadeDisponivel = input.quantidade;
    return product;
  }

  function removeProduct(event, productId) {
    assertEditable(event);
    if (!Array.isArray(event.produtos)) fail("A lista de produtos do evento é inválida.");
    const index = event.produtos.findIndex((item) => item.id === productId);
    if (index < 0) fail("O produto não foi encontrado neste evento.");
    return event.produtos.splice(index, 1)[0];
  }

  function registerSale(event, items) {
    assertEditable(event);
    if (!Array.isArray(event.produtos) || !Array.isArray(event.vendas)) {
      fail("Os dados de estoque ou vendas do evento são inválidos.");
    }
    if (!Array.isArray(items) || items.length === 0) {
      fail("A venda deve conter ao menos um produto.");
    }

    const quantities = new Map();
    const groupedItems = new Map();
    items.forEach((item, index) => {
      requireObject(item, `O item ${index + 1} da venda`);
      if (typeof item.produtoId !== "string" || item.produtoId.trim() === "") {
        fail(`O identificador do produto no item ${index + 1} é inválido.`);
      }
      const quantity = requireInteger(item.quantidade, `A quantidade do item ${index + 1}`, 1);
      quantities.set(item.produtoId, (quantities.get(item.produtoId) || 0) + quantity);
      const product = event.produtos.find((entry) => entry.id === item.produtoId);
      if (!product) fail(`O produto "${item.produtoId}" não existe no estoque atual.`);
      const unitPrice = own(item, "precoUnitario")
        ? requirePrice(item.precoUnitario, `O preço do item ${index + 1}`)
        : requirePrice(product.precoUnitario, `O preço de "${product.nome}"`);
      if (unitPrice > product.precoUnitario) {
        fail(`O preço da venda de "${product.nome}" não pode superar o preço unitário.`);
      }
      const key = `${item.produtoId}\u0000${unitPrice}`;
      const grouped = groupedItems.get(key) || { product, quantity: 0, unitPrice };
      grouped.quantity += quantity;
      groupedItems.set(key, grouped);
    });

    const saleItems = [];
    quantities.forEach((quantity, productId) => {
      const product = event.produtos.find((item) => item.id === productId);
      if (!product) fail(`O produto "${productId}" não existe no estoque atual.`);
      requireInteger(product.quantidadeDisponivel, `O saldo de "${product.nome}"`, 0);
      if (quantity > product.quantidadeDisponivel) {
        fail(`A quantidade vendida de "${product.nome}" excede o saldo disponível.`);
      }
    });

    groupedItems.forEach(({ product, quantity, unitPrice }) => {
      const subtotal = quantity * unitPrice;
      if (!Number.isFinite(subtotal)) fail("O subtotal da venda excede o limite numérico permitido.");
      saleItems.push({
        product,
        line: {
          produtoId: product.id,
          nomeProduto: product.nome,
          quantidade: quantity,
          precoUnitario: unitPrice,
          subtotal,
        },
      });
    });

    const total = saleItems.reduce((sum, item) => sum + item.line.subtotal, 0);
    if (!Number.isFinite(total)) fail("O total da venda excede o limite numérico permitido.");
    const sale = {
      id: createId("venda"),
      dataHora: new Date().toISOString(),
      itens: saleItems.map((item) => item.line),
      total,
    };
    saleItems.forEach((item) => {
      item.product.quantidadeDisponivel -= item.line.quantidade;
    });
    event.vendas.push(sale);
    return sale;
  }

  function completeEvent(event) {
    assertEditable(event);
    if (!event.data) fail("Informe a data do evento antes de concluí-lo.");
    if (!isValidDate(event.data)) fail("A data do evento é inválida.");
    const completed = JSON.parse(JSON.stringify(event));
    completed.concluido = true;
    completed.concluidoEm = new Date().toISOString();
    return completed;
  }

  function parsePrice(value, label) {
    if (typeof value === "number") return requirePrice(value, label);
    if (typeof value !== "string" || value.trim() === "") fail(`${label} é inválido.`);
    const text = value.trim();
    if (!/^(?:\d+(?:[,.]\d+)?|[,.]\d+)$/.test(text)) fail(`${label} é inválido.`);
    return requirePrice(Number(text.replace(",", ".")), label);
  }

  function parseQuantity(value, label) {
    let parsed = value;
    if (typeof value === "string" && /^\d+$/.test(value.trim())) parsed = Number(value.trim());
    return requireInteger(parsed, label, 0);
  }

  function normalizeImportedProducts(rows) {
    if (!Array.isArray(rows)) fail("O arquivo deve conter uma lista de produtos.");
    const names = new Set();
    return rows.map((row, index) => {
      requireObject(row, `O produto ${index + 1}`);
      const nome = requireText(row.nome, `O nome do produto ${index + 1}`);
      const normalizedName = nome.toLocaleLowerCase();
      if (names.has(normalizedName)) fail(`O nome "${nome}" está duplicado no arquivo.`);
      names.add(normalizedName);
      const precoUnitario = parsePrice(row.precoUnitario, `O preço do produto ${index + 1}`);
      const quantityField = own(row, "quantidadeDisponivel") ? "quantidadeDisponivel" : "quantidade";
      if (!own(row, quantityField)) fail(`A quantidade do produto ${index + 1} não foi informada.`);
      const quantidade = parseQuantity(row[quantityField], `A quantidade do produto ${index + 1}`);
      return {
        id: createId("prod"),
        nome,
        precoUnitario,
        quantidadeInicial: quantidade,
        quantidadeDisponivel: quantidade,
      };
    });
  }

  function parseCsv(content) {
    const text = content.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;
    let closedQuote = false;
    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      if (quoted) {
        if (char === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i += 1;
          } else {
            quoted = false;
            closedQuote = true;
          }
        } else {
          field += char;
        }
      } else if (char === '"' && field === "") {
        if (closedQuote) fail("O CSV contém aspas em posição inválida.");
        quoted = true;
      } else if (char === ";") {
        row.push(field);
        field = "";
        closedQuote = false;
      } else if (char === "\n" || char === "\r") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        closedQuote = false;
        if (char === "\r" && text[i + 1] === "\n") i += 1;
      } else if (char === '"') {
        fail("O CSV contém aspas em posição inválida.");
      } else if (closedQuote) {
        fail("O CSV contém caracteres após o fechamento de aspas.");
      } else {
        field += char;
      }
    }
    if (quoted) fail("O CSV contém um campo entre aspas não terminado.");
    row.push(field);
    rows.push(row);

    const nonblankRows = rows.filter((cells) => cells.some((cell) => cell.trim() !== ""));
    if (nonblankRows.length < 1) fail("O CSV está vazio.");
    const header = nonblankRows[0].map((cell) => cell.trim());
    const templateHeader = ["nome", "precoUnitario", "quantidade"];
    const stockHeader = ["nome", "precoUnitario", "quantidadeInicial", "quantidadeVendida", "quantidadeDisponivel"];
    let expectedHeader;
    if (header.length === templateHeader.length && header.every((cell, i) => cell === templateHeader[i])) {
      expectedHeader = templateHeader;
    } else if (header.length === stockHeader.length && header.every((cell, i) => cell === stockHeader[i])) {
      expectedHeader = stockHeader;
    } else {
      fail("O cabeçalho CSV deve ser o modelo de produtos ou o cabeçalho de estoque exportado.");
    }

    const records = nonblankRows.slice(1).map((cells, index) => {
      if (cells.length !== expectedHeader.length) {
        fail(`A linha ${index + 2} do CSV tem quantidade incorreta de campos.`);
      }
      const record = {};
      expectedHeader.forEach((key, column) => { record[key] = cells[column].trim(); });
      return record;
    });
    return normalizeImportedProducts(records);
  }

  function parseJson(content) {
    let parsed;
    try {
      parsed = typeof content === "string" ? JSON.parse(content.replace(/^\uFEFF/, "")) : content;
    } catch (error) {
      fail(`O JSON de importação é inválido: ${error.message}`);
    }
    requireObject(parsed, "O JSON de importação");
    if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.produtos)) {
      fail("O JSON deve conter schemaVersion 1 e uma lista produtos.");
    }
    if (parsed.tipo === "vendas-evento") {
      fail("Arquivos de vendas não podem ser importados como estoque.");
    }
    if (own(parsed, "tipo") && parsed.tipo !== "estoque-evento") {
      fail("O tipo de arquivo JSON não é compatível com estoque.");
    }
    if (own(parsed, "evento") && (!parsed.evento || typeof parsed.evento !== "object" || Array.isArray(parsed.evento))) {
      fail("Os dados do evento no JSON são inválidos.");
    }
    return normalizeImportedProducts(parsed.produtos);
  }

  function parseImport(content, format) {
    if (format !== "csv" && format !== "json") fail("O formato de importação deve ser CSV ou JSON.");
    if (format === "csv" && typeof content !== "string") fail("O conteúdo CSV deve ser texto.");
    return format === "csv" ? parseCsv(content) : parseJson(content);
  }

  function escapeCsv(value) {
    const text = String(value);
    return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function csvPrice(value) {
    const text = String(value);
    if (!/[eE]/.test(text)) return text.replace(".", ",");
    const parts = text.toLowerCase().split("e");
    const exponent = Number(parts[1]);
    const numberParts = parts[0].split(".");
    const digits = numberParts.join("");
    const decimalPosition = numberParts[0].length + exponent;
    let expanded;
    if (decimalPosition <= 0) {
      expanded = `0.${"0".repeat(-decimalPosition)}${digits}`;
    } else if (decimalPosition >= digits.length) {
      expanded = `${digits}${"0".repeat(decimalPosition - digits.length)}`;
    } else {
      expanded = `${digits.slice(0, decimalPosition)}.${digits.slice(decimalPosition)}`;
    }
    return expanded.replace(".", ",");
  }

  function quantitySold(event, product) {
    return event.vendas.reduce((sum, sale) => sum + sale.itens.reduce((lineSum, item) =>
      lineSum + (item.produtoId === product.id ? item.quantidade : 0), 0), 0);
  }

  function exportEvent(event, kind, format) {
    requireObject(event, "O evento");
    if (!Array.isArray(event.produtos) || !Array.isArray(event.vendas)) {
      fail("Os dados de estoque ou vendas do evento são inválidos.");
    }
    if (kind !== "estoque" && kind !== "vendas") fail("O tipo de exportação deve ser estoque ou vendas.");
    if (format !== "csv" && format !== "json") fail("O formato de exportação deve ser CSV ou JSON.");

    const eventId = requireText(event.id, "O identificador do evento");
    const eventData = event.data === null ? null : event.data;
    const filenameBase = `evento-${eventId}-${kind}`;
    let content;
    let mimeType;
    if (format === "json") {
      const payload = {
        schemaVersion: 1,
        tipo: kind === "estoque" ? "estoque-evento" : "vendas-evento",
        evento: { id: eventId, data: eventData },
      };
      if (kind === "estoque") {
        payload.produtos = event.produtos.map((product) => ({
          nome: product.nome,
          precoUnitario: product.precoUnitario,
          quantidadeInicial: product.quantidadeInicial,
          quantidadeVendida: quantitySold(event, product),
          quantidadeDisponivel: product.quantidadeDisponivel,
        }));
      } else {
        payload.vendas = event.vendas.map((sale) => ({
          idVenda: sale.id,
          dataHora: sale.dataHora,
          itens: sale.itens.map((item) => ({
            nomeProduto: item.nomeProduto,
            quantidade: item.quantidade,
            precoUnitarioOriginal: item.precoUnitarioOriginal === undefined
              ? item.precoUnitario
              : item.precoUnitarioOriginal,
            precoUnitario: item.precoUnitario,
            subtotal: item.subtotal,
          })),
          total: sale.total,
        }));
      }
      content = JSON.stringify(payload, null, 2);
      mimeType = "application/json;charset=utf-8";
    } else {
      const lines = [];
      if (kind === "estoque") {
        lines.push("nome;precoUnitario;quantidadeInicial;quantidadeVendida;quantidadeDisponivel");
        event.produtos.forEach((product) => {
          lines.push([
            product.nome,
            csvPrice(product.precoUnitario),
            product.quantidadeInicial,
            quantitySold(event, product),
            product.quantidadeDisponivel,
          ].map(escapeCsv).join(";"));
        });
      } else {
        lines.push("idVenda;dataHora;nomeProduto;quantidade;precoUnitarioOriginal;precoUnitario;subtotal");
        event.vendas.forEach((sale) => {
          sale.itens.forEach((item) => {
            lines.push([
              sale.id,
              sale.dataHora,
              item.nomeProduto,
              item.quantidade,
              csvPrice(item.precoUnitarioOriginal === undefined
                ? item.precoUnitario
                : item.precoUnitarioOriginal),
              csvPrice(item.precoUnitario),
              csvPrice(item.subtotal),
            ].map(escapeCsv).join(";"));
          });
        });
      }
      content = `\uFEFF${lines.join("\r\n")}`;
      mimeType = "text/csv;charset=utf-8";
    }
    return { content, mimeType, fileName: `${filenameBase}.${format}` };
  }

  global.PixelsArtStudioEventsDomain = {
    createEvent,
    setEventDate,
    addProduct,
    updateProduct,
    removeProduct,
    registerSale,
    completeEvent,
    parseImport,
    exportEvent,
  };
})(window);
