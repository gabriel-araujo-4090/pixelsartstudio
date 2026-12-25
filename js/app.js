(function (global) {
const { calculateKeychain, calculatePackaging } = global.PixelsArtStudioDomain;
const {
  loadItems,
  exportBackup,
  importBackup,
  parseBackup
} = global.PixelsArtStudioStorage;

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const unitMoney = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 6
});
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

let items = [];
let keychainRows = [];
let packagingRows = [];
let adminCategory = 'MATERIAL';
let editingId = null;
let toastTimer;
let catalogService = null;
let activeGroupId = null;
let activeRole = null;

const keychainContainer = $('#keychain-rows');
const packagingContainer = $('#packaging-rows');
const adminList = $('#admin-list');
const dialog = $('#item-dialog');

function showToast(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2800);
}

function showError(selector, message) {
  const element = $(selector);
  if (!element) return;
  element.textContent = message;
  element.hidden = !message;
}

function activeItems(category) {
  return items.filter(item => item.categoria === category && item.ativo);
}

function itemById(id) {
  return items.find(item => item.id === id);
}

function readNonnegative(rawValue, label) {
  if (typeof rawValue !== 'string' || rawValue.trim() === '') {
    throw new Error(`Informe ${label}.`);
  }
  const value = Number(rawValue);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${label} deve ser um número igual ou maior que zero.`);
  }
  return value;
}

function renderLineRows(container, rows, category, onChange, onRemove) {
  const available = activeItems(category);
  container.replaceChildren();

  rows.forEach((row, index) => {
    const line = document.createElement('div');
    line.className = 'line-item';

    const itemLabel = document.createElement('label');
    itemLabel.append(document.createTextNode(category === 'MATERIAL' ? 'Material' : 'Embalagem'));
    const select = document.createElement('select');
    select.setAttribute('aria-label', category === 'MATERIAL' ? 'Selecionar material' : 'Selecionar embalagem');

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = available.length ? 'Selecione...' : 'Cadastre um item';
    select.append(placeholder);

    const usedElsewhere = new Set(rows.filter((_, rowIndex) => rowIndex !== index).map(other => other.id).filter(Boolean));
    available.filter(item => !usedElsewhere.has(item.id) || item.id === row.id).forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.nome;
      option.selected = item.id === row.id;
      select.append(option);
    });
    select.addEventListener('change', () => onChange(index, { ...row, id: select.value || null }));
    itemLabel.append(select);
    line.append(itemLabel);

    const priceLabel = document.createElement('label');
    priceLabel.className = 'line-price';
    priceLabel.append(document.createTextNode('Preço unitário'));
    const price = document.createElement('span');
    price.className = 'line-value';
    price.textContent = itemById(row.id)?.precoUnitario != null
      ? unitMoney.format(itemById(row.id).precoUnitario)
      : '—';
    priceLabel.append(price);
    line.append(priceLabel);

    const quantityLabel = document.createElement('label');
    quantityLabel.className = 'line-quantity';
    quantityLabel.append(document.createTextNode('Quantidade'));
    const quantity = document.createElement('input');
    quantity.type = 'number';
    quantity.min = '0';
    quantity.step = 'any';
    quantity.value = row.quantity;
    quantity.setAttribute('aria-label', `Quantidade de ${itemById(row.id)?.nome || (category === 'MATERIAL' ? 'material' : 'embalagem')}`);
    quantity.addEventListener('input', () => onChange(index, { ...row, quantity: quantity.value }, false));
    quantityLabel.append(quantity);
    line.append(quantityLabel);

    const costLabel = document.createElement('label');
    costLabel.className = 'line-cost';
    costLabel.append(document.createTextNode('Custo total'));
    const cost = document.createElement('span');
    cost.className = 'line-value';
    const selected = itemById(row.id);
    const amount = Number(row.quantity);
    cost.textContent = selected && Number.isFinite(amount) && amount >= 0
      ? unitMoney.format(selected.precoUnitario * amount)
      : '—';
    costLabel.append(cost);
    line.append(costLabel);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'icon-button remove-line';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Remover item');
    remove.addEventListener('click', () => onRemove(index));
    line.append(remove);

    container.append(line);
  });
}

function renderKeychainRows(rebuild = true) {
  if (rebuild) {
    renderLineRows(keychainContainer, keychainRows, 'MATERIAL', (index, row, rerender = true) => {
      keychainRows[index] = row;
      renderKeychainRows(rerender);
      updateKeychain();
    }, index => {
      keychainRows.splice(index, 1);
      renderKeychainRows();
      updateKeychain();
    });
  }
}

function renderPackagingRows(rebuild = true) {
  if (rebuild) {
    renderLineRows(packagingContainer, packagingRows, 'EMBALAGEM', (index, row, rerender = true) => {
      packagingRows[index] = row;
      renderPackagingRows(rerender);
      updatePackaging();
    }, index => {
      packagingRows.splice(index, 1);
      renderPackagingRows();
      updatePackaging();
    });
  }
}

function updateLineCosts(container, rows) {
  rows.forEach((row, index) => {
    const target = $('.line-cost .line-value', container.children[index]);
    const price = itemById(row.id)?.precoUnitario;
    const quantity = Number(row.quantity);
    target.textContent = price != null && Number.isFinite(quantity) && quantity >= 0
      ? unitMoney.format(price * quantity)
      : '—';
  });
}

function updateKeychain() {
  updateLineCosts(keychainContainer, keychainRows);
  try {
    const materials = keychainRows.filter(row => row.id).map(row => {
      const item = itemById(row.id);
      return {
        unitPrice: item?.precoUnitario,
        quantity: readNonnegative(row.quantity, `a quantidade de ${item?.nome || 'material'}`)
      };
    });
    const feePercent = readNonnegative($('#fee').value, 'a taxa da plataforma');
    if (feePercent >= 100) {
      throw new Error('A taxa da plataforma deve ser menor que 100%.');
    }
    const result = calculateKeychain({
      materials,
      minutes: readNonnegative($('#minutes').value, 'o tempo de produção'),
      costPerMinute: readNonnegative($('#cost-per-minute').value, 'o custo por minuto'),
      marginPercent: readNonnegative($('#margin').value, 'a margem de lucro'),
      feePercent
    });
    showError('#keychain-error', '');
    $('#materials-cost').textContent = money.format(result.materialCost);
    $('#labor-cost').textContent = money.format(result.laborCost);
    $('#production-cost').textContent = money.format(result.productionCost);
    $('#profit').textContent = money.format(result.profit);
    $('#final-price').textContent = money.format(result.finalPrice);
    $('#suggested-price').textContent = money.format(result.suggestedPrice);
  } catch (error) {
    showError('#keychain-error', error.message || 'Revise os valores informados.');
    ['#materials-cost', '#labor-cost', '#production-cost', '#profit', '#final-price', '#suggested-price']
      .forEach(selector => { $(selector).textContent = '—'; });
  }
}

function updatePackaging() {
  updateLineCosts(packagingContainer, packagingRows);
  try {
    const rows = packagingRows.filter(row => row.id).map(row => {
      const item = itemById(row.id);
      return {
        unitPrice: item?.precoUnitario,
        quantity: readNonnegative(row.quantity, `a quantidade de ${item?.nome || 'embalagem'}`)
      };
    });
    const result = calculatePackaging(rows);
    showError('#packaging-error', '');
    $('#packaging-total').textContent = money.format(result.total);
  } catch (error) {
    showError('#packaging-error', error.message || 'Revise as quantidades informadas.');
    $('#packaging-total').textContent = '—';
  }
}

function renderAdmin() {
  if (!adminList) return;
  adminList.replaceChildren();
  const filtered = items.filter(item => item.categoria === adminCategory);
  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Nenhum item cadastrado nesta categoria.';
    adminList.append(empty);
    return;
  }
  filtered.forEach(item => {
    const row = document.createElement('div');
    row.className = 'admin-row';
    const name = document.createElement('span');
    name.className = 'admin-name';
    name.textContent = item.nome;
    const price = document.createElement('span');
    price.className = 'admin-price';
    price.textContent = unitMoney.format(item.precoUnitario);
    const status = document.createElement('span');
    status.className = `status-pill${item.ativo ? '' : ' inactive'}`;
    status.textContent = item.ativo ? 'Ativo' : 'Inativo';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'edit-button';
    edit.textContent = 'Editar';
    edit.disabled = activeRole !== 'owner';
    edit.addEventListener('click', () => openItemDialog(item));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'edit-button';
    remove.textContent = 'Excluir';
    remove.disabled = activeRole !== 'owner';
    remove.addEventListener('click', async () => {
      if (!confirm(`Excluir "${item.nome}"? Esta ação será confirmada pelo servidor.`)) return;
      try {
        await catalogService.remove(item);
        items = await catalogService.load(activeGroupId);
        renderAdmin();
        refreshCalculators();
        showToast('Item excluído.');
      } catch (error) {
        showError('#admin-error', error.message || 'Não foi possível excluir o item.');
      }
    });
    row.append(name, price, status, edit, remove);
    adminList.append(row);
  });
}

function refreshCalculators() {
  if (keychainContainer) {
    keychainRows.forEach(row => {
      if (row.id && !itemById(row.id)?.ativo) row.id = null;
    });
    renderKeychainRows();
    updateKeychain();
  }
  if (packagingContainer) {
    packagingRows.forEach(row => {
      if (row.id && !itemById(row.id)?.ativo) row.id = null;
    });
    renderPackagingRows();
    updatePackaging();
  }
}

async function persistItems(nextItems, successMessage) {
  try {
    if (activeRole !== 'owner') throw new Error('Somente o proprietário pode alterar o catálogo.');
    const current = editingId ? items.find(item => item.id === editingId) : null;
    if (current) {
      const next = nextItems.find(item => item.id === editingId);
      await catalogService.update({ ...current, nome: next.nome, precoUnitario: next.precoUnitario, ativo: next.ativo });
    } else {
      const next = nextItems.find(item => !items.some(currentItem => currentItem.id === item.id));
      await catalogService.create(activeGroupId, next);
    }
    items = await catalogService.load(activeGroupId);
    renderAdmin();
    refreshCalculators();
    showError('#admin-error', '');
    if (successMessage) showToast(successMessage);
    return true;
  } catch (error) {
    showError('#admin-error', error.message || 'Não foi possível salvar os dados neste navegador.');
    return false;
  }
}

function openItemDialog(item = null) {
  editingId = item?.id || null;
  $('#dialog-title').textContent = item ? 'Editar item' : 'Novo item';
  $('#dialog-eyebrow').textContent = item ? 'ATUALIZAR CADASTRO' : 'NOVO CADASTRO';
  $('#item-name').value = item?.nome || '';
  $('#item-price').value = item?.precoUnitario ?? '';
  $('#item-active').checked = item?.ativo ?? true;
  showError('#dialog-error', '');
  try {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      showDialogFallback();
    }
  } catch (error) {
    showDialogFallback();
    showError('#dialog-error', `A janela de cadastro abriu em modo compatível. Detalhe: ${error.message}`);
  }
  $('#item-name').focus();
}

function showDialogFallback() {
  dialog.classList.add('fallback-open');
  document.body.classList.add('dialog-fallback-open');
  dialog.setAttribute('open', '');
}

function closeItemDialog() {
  if (typeof dialog.close === 'function' && dialog.open) {
    dialog.close();
  } else {
    dialog.removeAttribute('open');
  }
  dialog.classList.remove('fallback-open');
  document.body.classList.remove('dialog-fallback-open');
}

function initKeychainPage() {
  if (!keychainContainer) return;
  $('#add-material').addEventListener('click', () => {
    const chosen = new Set(keychainRows.map(row => row.id).filter(Boolean));
    const next = activeItems('MATERIAL').find(item => !chosen.has(item.id));
    keychainRows.push({ id: next?.id || null, quantity: '1' });
    renderKeychainRows();
    updateKeychain();
  });
  ['#minutes', '#cost-per-minute', '#margin', '#fee'].forEach(selector => {
    $(selector).addEventListener('input', updateKeychain);
  });
  renderKeychainRows();
  updateKeychain();
}

function initPackagingPage() {
  if (!packagingContainer) return;
  $('#add-packaging').addEventListener('click', () => {
    const chosen = new Set(packagingRows.map(row => row.id).filter(Boolean));
    const next = activeItems('EMBALAGEM').find(item => !chosen.has(item.id));
    packagingRows.push({ id: next?.id || null, quantity: '1' });
    renderPackagingRows();
    updatePackaging();
  });
  renderPackagingRows();
  updatePackaging();
}

function initMaterialsPage() {
  if (!adminList) return;
  if (activeRole !== 'owner') {
    $('#add-item').disabled = true;
  }
  $$('.tab').forEach(tab => tab.addEventListener('click', () => {
    adminCategory = tab.dataset.category;
    $$('.tab').forEach(other => {
      const active = other === tab;
      other.classList.toggle('active', active);
      other.setAttribute('aria-selected', String(active));
    });
    renderAdmin();
  }));
  $('#add-item').addEventListener('click', () => openItemDialog());
  $('#close-dialog').addEventListener('click', closeItemDialog);
  $('#cancel-dialog').addEventListener('click', closeItemDialog);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeItemDialog();
  });
  dialog.addEventListener('close', () => {
    dialog.classList.remove('fallback-open');
    document.body.classList.remove('dialog-fallback-open');
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && dialog.classList.contains('fallback-open')) {
      closeItemDialog();
    }
  });
  $('#item-form').addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('#item-name').value.trim();
    const price = Number($('#item-price').value);
    if (!name || !Number.isFinite(price) || price < 0) {
      showError('#dialog-error', 'Informe um nome e um preço válido, igual ou maior que zero.');
      return;
    }
    let nextItems;
    if (editingId) {
      nextItems = items.map(item => item.id === editingId
        ? { ...item, nome: name, precoUnitario: price, ativo: $('#item-active').checked }
        : item);
    } else {
      nextItems = [...items, {
        id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        nome: name,
        precoUnitario: price,
        categoria: adminCategory,
        ativo: $('#item-active').checked
      }];
    }
    if (await persistItems(nextItems, editingId ? 'Item atualizado.' : 'Item cadastrado.')) closeItemDialog();
  });
  $('#export-backup').addEventListener('click', () => {
    try {
      const file = new Blob([JSON.stringify({ version: 1, items }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'pixels-art-studio-backup.json';
      link.click();
      URL.revokeObjectURL(url);
      showToast('Backup exportado.');
    } catch (error) {
      showError('#admin-error', error.message || 'Não foi possível exportar o backup.');
    }
  });
  $('#import-backup').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!confirm('Importar este arquivo adicionará ou atualizará cadastros remotos no grupo atual. Os registros existentes serão preservados por padrão. Deseja continuar?')) {
      event.target.value = '';
      return;
    }
    try {
      const backupItems = parseBackup(await file.text());
      if (activeRole !== 'owner') throw new Error('Somente o proprietário pode importar cadastros.');
      const byCategoryAndId = new Map(items.map(item => [`${item.categoria}:${item.id}`, item]));
      for (const imported of backupItems) {
        const key = `${imported.categoria}:${imported.id}`;
        if (!byCategoryAndId.has(key)) {
          await catalogService.create(activeGroupId, imported);
        }
      }
      items = await catalogService.load(activeGroupId);
      renderAdmin();
      refreshCalculators();
      showError('#admin-error', '');
      showToast('Backup importado com sucesso.');
    } catch (error) {
      showError('#admin-error', error.message || 'O arquivo não é um backup válido. Os dados atuais foram mantidos.');
    } finally {
      event.target.value = '';
    }
  });
  $('#reset-data').addEventListener('click', () => {
    showError('#admin-error', 'A restauração de dados locais foi desativada. Use um backup ou altere os cadastros remotos.');
  });
  renderAdmin();
}

async function initializeRemoteCatalog() {
  try {
    const access = global.PixelsArtStudioAccess;
    if (!access) throw new Error('A sessão autenticada não está disponível.');
    activeGroupId = access.groupId;
    activeRole = access.role;

    const supabaseUrl = new URL('./supabase.js', document.currentScript.src).href;
    const catalogUrl = new URL('./catalog-service.js', document.currentScript.src).href;
    const [{ supabase }, catalogModule] = await Promise.all([
      import(supabaseUrl),
      import(catalogUrl)
    ]);
    catalogService = catalogModule.createCatalogService(supabase);
    items = await catalogService.load(activeGroupId);

    const localItems = loadItems();
    if (items.length === 0 && localItems && localItems.length > 0 && activeRole === 'owner') {
      if (confirm(`Encontrados ${localItems.length} itens locais. Importar este catálogo para o grupo compartilhado?`)) {
        for (const imported of localItems) {
          await catalogService.create(activeGroupId, imported);
        }
        items = await catalogService.load(activeGroupId);
        showToast('Catálogo local importado.');
      }
    }

    catalogService.subscribe(activeGroupId, async () => {
      try {
        items = await catalogService.load(activeGroupId);
        renderAdmin();
        refreshCalculators();
      } catch (error) {
        showError('#app-error', `Não foi possível reconciliar alterações remotas: ${error.message}`);
      }
    });
  } catch (error) {
    showError('#app-error', `Não foi possível carregar o catálogo remoto: ${error.message || 'erro de conexão.'}`);
    ['#add-material', '#add-packaging', '#add-item'].forEach(selector => {
      const button = $(selector);
      if (button) button.disabled = true;
    });
    return;
  }

  initKeychainPage();
  initPackagingPage();
  initMaterialsPage();
}

void initializeRemoteCatalog();
})(window);
