(function (global) {
const DEFAULT_ITEMS = [
  { id: "mat_001", nome: "Corrente Aço", precoUnitario: 0.5699, categoria: "MATERIAL", ativo: true },
  { id: "mat_002", nome: "Corrente Bolinhas", precoUnitario: 0.2503, categoria: "MATERIAL", ativo: true },
  { id: "mat_003", nome: "Argola 4mm", precoUnitario: 0.09895, categoria: "MATERIAL", ativo: true },
  { id: "mat_004", nome: "Hama Beads 5mm PB", precoUnitario: 0.03648, categoria: "MATERIAL", ativo: true },
  { id: "mat_005", nome: "Hama Beads 5mm Color", precoUnitario: 0.03648, categoria: "MATERIAL", ativo: true },
  { id: "mat_006", nome: "Hama Beads 2,5mm PB", precoUnitario: 0.012495, categoria: "MATERIAL", ativo: true },
  { id: "mat_007", nome: "Hama Beads 2,5mm Color", precoUnitario: 0.01299, categoria: "MATERIAL", ativo: true },
  { id: "emb_001", nome: "Envelope A5", precoUnitario: 0.60808, categoria: "EMBALAGEM", ativo: true },
  { id: "emb_002", nome: "Envelope A4", precoUnitario: 0.30796, categoria: "EMBALAGEM", ativo: true },
  { id: "emb_003", nome: "Saquinho", precoUnitario: 0.0665, categoria: "EMBALAGEM", ativo: true },
  { id: "emb_004", nome: "Caixa G (31x22x10)", precoUnitario: 2.8848, categoria: "EMBALAGEM", ativo: true },
  { id: "emb_005", nome: "Caixa M (26x16x3)", precoUnitario: 1.4025, categoria: "EMBALAGEM", ativo: true },
  { id: "emb_006", nome: "Lacre", precoUnitario: 0.3248, categoria: "EMBALAGEM", ativo: true },
  { id: "emb_007", nome: "Plástico bolha", precoUnitario: 0.06225, categoria: "EMBALAGEM", ativo: true },
  { id: "emb_008", nome: "Cartão de Visita", precoUnitario: 1, categoria: "EMBALAGEM", ativo: true },
];

function requireNonnegative(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`${name} deve ser um número finito igual ou maior que zero.`);
  }
}

function readRow(row, index) {
  if (!row || typeof row !== "object" || Array.isArray(row)) {
    throw new Error(`A linha ${index + 1} deve ser um objeto válido.`);
  }

  const unitPrice = row.unitPrice === undefined ? row.price : row.unitPrice;
  requireNonnegative(unitPrice, `O preço unitário da linha ${index + 1}`);
  requireNonnegative(row.quantity, `A quantidade da linha ${index + 1}`);

  return { unitPrice, quantity: row.quantity };
}

function checkedResult(value, name) {
  if (!Number.isFinite(value)) {
    throw new Error(`${name} excede o limite numérico permitido.`);
  }
  return value;
}

function calculateKeychain(parameters = {}) {
  if (!parameters || typeof parameters !== "object" || Array.isArray(parameters)) {
    throw new Error("Os parâmetros do cálculo são inválidos.");
  }
  const { materials, minutes, costPerMinute, marginPercent, feePercent } = parameters;
  if (!Array.isArray(materials)) {
    throw new Error("A lista de materiais é inválida.");
  }
  requireNonnegative(minutes, "minutes");
  requireNonnegative(costPerMinute, "costPerMinute");
  requireNonnegative(marginPercent, "marginPercent");
  requireNonnegative(feePercent, "feePercent");
  if (feePercent >= 100) {
    throw new Error("A taxa da plataforma deve ser menor que 100%.");
  }

  const materialCost = checkedResult(materials.reduce((sum, row, index) => {
    const { unitPrice, quantity } = readRow(row, index);
    return checkedResult(sum + unitPrice * quantity, "materialCost");
  }, 0), "materialCost");
  const laborCost = checkedResult(minutes * costPerMinute, "laborCost");
  const productionCost = checkedResult(materialCost + laborCost, "productionCost");
  const profit = checkedResult(productionCost * (marginPercent / 100), "profit");
  const finalPrice = checkedResult(
    (productionCost + profit) / (1 - feePercent / 100),
    "finalPrice",
  );

  const priceInCents = Math.ceil(
    finalPrice * 100 - Number.EPSILON * Math.max(1, finalPrice * 100) * 4,
  );
  const wholeCents = Math.floor(priceInCents / 100) * 100;
  const suggestedCents = wholeCents + (wholeCents + 90 < priceInCents ? 190 : 90);
  const suggestedPrice = suggestedCents / 100;

  return {
    materialCost,
    laborCost,
    productionCost,
    profit,
    finalPrice,
    suggestedPrice: checkedResult(suggestedPrice, "suggestedPrice"),
  };
}

function calculatePackaging(rows) {
  if (!Array.isArray(rows)) {
    throw new Error("A lista de embalagens é inválida.");
  }

  const calculatedRows = rows.map((row, index) => {
    const { unitPrice, quantity } = readRow(row, index);
    const rowTotal = checkedResult(unitPrice * quantity, `Row ${index + 1} total`);
    return { ...row, rowTotal, total: rowTotal };
  });
  const total = checkedResult(
    calculatedRows.reduce((sum, row) => checkedResult(sum + row.rowTotal, "total"), 0),
    "total",
  );

  return {
    rows: calculatedRows,
    rowTotals: calculatedRows.map((row) => row.rowTotal),
    total,
  };
}

global.PixelsArtStudioDomain = {
  DEFAULT_ITEMS,
  calculateKeychain,
  calculatePackaging,
};
})(window);
