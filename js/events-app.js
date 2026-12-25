import { createEventsService } from './events-service.js';
import { supabase } from './supabase.js';

await (async function (global) {
  'use strict';

  const domain = global.PixelsArtStudioEventsDomain;
  const storage = global.PixelsArtStudioEventsStorage;
  const $ = (selector, root = document) => root.querySelector(selector);
  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' });
  let state;
  let eventsService;
  let activeGroupId;
  let canEdit = false;
  let currentIsRemote = false;
  let editingProductId = null;
  let pendingSaleRequestId = null;
  let toastTimer;

  const productDialog = $('#product-dialog');
  const saleDialog = $('#sale-dialog');

  function showError(selector, message) {
    const element = $(selector);
    if (!element) return;
    element.textContent = message || '';
    element.hidden = !message;
  }

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2800);
  }

  async function reloadRemote(successMessage) {
    try {
      const loaded = await eventsService.load(activeGroupId);
      state = loaded;
      currentIsRemote = Boolean(state.current);
      if (!state.current) state.current = domain.createEvent();
      renderAll();
      showError('#app-error', '');
      if (successMessage) showToast(successMessage);
      return true;
    } catch (error) {
      showError('#app-error', `A alteração pode não ter sido carregada do servidor: ${error.message || 'erro de conexão.'}`);
      return false;
    }
  }

  async function performRemote(action, successMessage, errorSelector = '#app-error') {
    if (!canEdit || !currentIsRemote) {
      showError(errorSelector, 'Somente o proprietário pode alterar um evento compartilhado.');
      return false;
    }
    try {
      await action();
      await reloadRemote();
      if (successMessage) showToast(successMessage);
      return true;
    } catch (error) {
      showError(errorSelector, error.message || 'Não foi possível salvar os dados no servidor.');
      return false;
    }
  }

  function requireActiveEvent() {
    if (!state.current) throw new Error('Não há um evento em andamento disponível.');
    if (state.current.concluido) throw new Error('Este evento foi concluído e está disponível apenas para consulta.');
  }

  function isCompleted(event) {
    return Boolean(event && event.concluido);
  }

  function eventDateLabel(event) {
    if (!event || !event.data) return 'Data não informada';
    const date = new Date(`${event.data}T00:00:00`);
    return Number.isNaN(date.getTime()) ? String(event.data) : dateFormatter.format(date);
  }

  function safeCount(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }

  function hasValidMoneyPrecision(value) {
    return Math.abs(value * 100000000 - Math.round(value * 100000000)) <= 0.000001;
  }

  function soldByProduct(event, productId) {
    return (event.vendas || []).reduce((total, sale) => total + (sale.itens || []).reduce((sum, item) => {
      return sum + (item.produtoId === productId ? safeCount(item.quantidade) : 0);
    }, 0), 0);
  }

  function makeButton(label, className, action, ariaLabel) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    if (ariaLabel) button.setAttribute('aria-label', ariaLabel);
    button.addEventListener('click', action);
    return button;
  }

  function renderInventory() {
    const body = $('#inventory-list');
    body.replaceChildren();
    const products = state.current.produtos || [];
    $('#inventory-empty').hidden = products.length > 0;
    products.forEach(product => {
      const row = document.createElement('tr');
      const name = document.createElement('th');
      name.scope = 'row';
      name.className = 'event-product-name';
      name.textContent = product.nome;
      const price = document.createElement('td');
      price.textContent = money.format(safeCount(product.precoUnitario));
      const initial = document.createElement('td');
      initial.textContent = String(safeCount(product.quantidadeInicial));
      const sold = document.createElement('td');
      sold.textContent = String(soldByProduct(state.current, product.id));
      const available = document.createElement('td');
      available.className = 'event-available';
      available.textContent = String(safeCount(product.quantidadeDisponivel));
      const actions = document.createElement('td');
      actions.className = 'event-row-actions';
      if (!isCompleted(state.current) && canEdit && currentIsRemote) {
        actions.append(
          makeButton('Editar', 'edit-button', () => openProductDialog(product), `Editar ${product.nome}`),
          makeButton('Remover', 'edit-button event-remove-button', () => removeProduct(product), `Remover ${product.nome}`)
        );
      }
      row.append(name, price, initial, sold, available, actions);
      body.append(row);
    });
  }

  function renderSales() {
    const container = $('#sales-history');
    container.replaceChildren();
    const sales = [...(state.current.vendas || [])].reverse();
    $('#sales-empty').hidden = sales.length > 0;
    sales.forEach(sale => {
      const article = document.createElement('article');
      article.className = 'sale-record';
      const heading = document.createElement('div');
      heading.className = 'sale-record-heading';
      const date = document.createElement('time');
      date.textContent = sale.dataHora ? new Date(sale.dataHora).toLocaleString('pt-BR') : 'Data não informada';
      const total = document.createElement('strong');
      total.textContent = money.format(safeCount(sale.total));
      heading.append(date, total);
      const list = document.createElement('ul');
      (sale.itens || []).forEach(item => {
        const line = document.createElement('li');
        const itemText = document.createElement('span');
        itemText.textContent = `${item.nomeProduto} · ${safeCount(item.quantidade)} × ${money.format(safeCount(item.precoUnitario))}`;
        const subtotal = document.createElement('strong');
        subtotal.textContent = money.format(safeCount(item.subtotal));
        line.append(itemText, subtotal);
        list.append(line);
      });
      article.append(heading, list);
      container.append(article);
    });
  }

  function availableProducts() {
    return (state.current.produtos || []).filter(product => safeCount(product.quantidadeDisponivel) > 0);
  }

  function renderSaleLines() {
    const container = $('#sale-lines');
    container.replaceChildren();
    const available = availableProducts();
    const availableUnits = available.reduce((total, product) => total + safeCount(product.quantidadeDisponivel), 0);
    const availabilityText = available.length
      ? `${availableUnits} ${availableUnits === 1 ? 'unidade disponível' : 'unidades disponíveis'} em ${available.length} ${available.length === 1 ? 'produto' : 'produtos'}`
      : 'Nenhuma unidade disponível para venda.';
    $('#sale-availability').textContent = availabilityText;
    $('#sale-dialog-availability').textContent = availabilityText;
    const isLocked = isCompleted(state.current) || !canEdit || !currentIsRemote;
    $('#open-sale-dialog').disabled = isLocked || available.length === 0;
    $('#add-sale-line').disabled = isLocked || available.length === 0;
    $('#save-sale').disabled = isLocked || available.length === 0;
    $('#sale-form').classList.toggle('is-locked', isLocked);
    if (!container.children.length) addSaleLine();
    updateSaleTotal();
  }

  function addSaleLine() {
    const container = $('#sale-lines');
    const available = availableProducts();
    const isLocked = isCompleted(state.current) || !canEdit || !currentIsRemote;
    const line = document.createElement('div');
    line.className = 'sale-line';

    const productLabel = document.createElement('label');
    productLabel.append(document.createTextNode('Produto'));
    const select = document.createElement('select');
    select.className = 'sale-product-select';
    select.setAttribute('aria-label', 'Produto da venda');
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = available.length ? 'Selecione um produto' : 'Estoque sem saldo';
    select.append(placeholder);
    const alreadySelected = new Set([...container.querySelectorAll('.sale-product-select')].map(control => control.value).filter(Boolean));
    available.filter(product => !alreadySelected.has(product.id)).forEach(product => {
      const option = document.createElement('option');
      option.value = product.id;
      option.textContent = `${product.nome} · ${safeCount(product.quantidadeDisponivel)} disponíveis`;
      select.append(option);
    });
    productLabel.append(select);

    const priceLabel = document.createElement('label');
    const price = document.createElement('output');
    price.className = 'sale-line-price';
    price.textContent = '—';
    const priceAction = makeButton('$↓', 'sale-price-action', () => {
      priceEditor.hidden = !priceEditor.hidden;
      priceAction.setAttribute('aria-expanded', String(!priceEditor.hidden));
      if (!priceEditor.hidden) priceEditor.focus();
    }, 'Alterar o preço desta linha da venda');
    priceAction.setAttribute('aria-expanded', 'false');
    const priceHeading = document.createElement('span');
    priceHeading.className = 'sale-price-heading';
    priceHeading.append(document.createTextNode('Preço unitário'), priceAction);
    const priceEditor = document.createElement('input');
    priceEditor.className = 'sale-price-editor';
    priceEditor.type = 'number';
    priceEditor.min = '0';
    priceEditor.step = 'any';
    priceEditor.inputMode = 'decimal';
    priceEditor.setAttribute('aria-label', 'Preço promocional nesta venda');
    priceEditor.hidden = true;
    priceLabel.append(priceHeading, price, priceEditor);

    const quantityLabel = document.createElement('label');
    quantityLabel.append(document.createTextNode('Quantidade'));
    const quantity = document.createElement('input');
    quantity.className = 'sale-quantity-input';
    quantity.type = 'number';
    quantity.min = '1';
    quantity.step = '1';
    quantity.value = '1';
    quantity.inputMode = 'numeric';
    quantity.setAttribute('aria-label', 'Quantidade vendida');
    quantityLabel.append(quantity);

    const remove = makeButton('×', 'icon-button', () => {
      line.remove();
      if (!container.children.length) addSaleLine();
      refreshSaleProductChoices();
      updateSaleTotal();
    }, 'Remover produto da venda');
    remove.classList.add('remove-sale-line');
    line.append(productLabel, priceLabel, quantityLabel, remove);
    container.append(line);
    select.addEventListener('change', () => {
      const selected = available.find(product => product.id === select.value);
      price.textContent = selected ? money.format(safeCount(selected.precoUnitario)) : '—';
      priceEditor.value = selected ? String(selected.precoUnitario) : '';
      quantity.max = selected ? String(selected.quantidadeDisponivel) : '';
      refreshSaleProductChoices();
      updateSaleTotal();
    });
    quantity.addEventListener('input', updateSaleTotal);
    priceEditor.addEventListener('input', updateSaleTotal);
    select.disabled = isLocked || available.length === 0;
    quantity.disabled = isLocked || available.length === 0;
    remove.disabled = isLocked;
  }

  function refreshSaleProductChoices() {
    const container = $('#sale-lines');
    const selectedIds = [...container.querySelectorAll('.sale-product-select')].map(select => select.value).filter(Boolean);
    container.querySelectorAll('.sale-product-select').forEach(select => {
      const currentValue = select.value;
      const products = availableProducts().filter(product => !selectedIds.includes(product.id) || product.id === currentValue);
      select.replaceChildren();
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = products.length ? 'Selecione um produto' : 'Nenhum outro produto disponível';
      select.append(placeholder);
      products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = `${product.nome} · ${safeCount(product.quantidadeDisponivel)} disponíveis`;
        option.selected = product.id === currentValue;
        select.append(option);
      });
    });
  }

  function updateSaleTotal() {
    let total = 0;
    $('#sale-lines').querySelectorAll('.sale-line').forEach(line => {
      const product = (state.current.produtos || []).find(item => item.id === $('.sale-product-select', line).value);
      const quantity = Number($('.sale-quantity-input', line).value);
      const priceEditor = $('.sale-price-editor', line);
      const unitPrice = !priceEditor.hidden && priceEditor.value !== ''
        ? Number(priceEditor.value)
        : safeCount(product && product.precoUnitario);
      if (product && Number.isFinite(quantity) && quantity > 0 && Number.isFinite(unitPrice) && unitPrice >= 0) {
        total += unitPrice * quantity;
      }
    });
    $('#sale-total').textContent = money.format(total);
  }

  function renderCurrentEvent() {
    const event = state.current;
    const editable = canEdit && currentIsRemote && !isCompleted(event);
    $('#event-date').value = event.data || '';
    $('#event-date').disabled = !editable;
    $('#event-status').textContent = isCompleted(event) ? 'Concluído · somente consulta' : 'Em andamento';
    $('#event-status').classList.toggle('is-completed', isCompleted(event));
    $('#complete-event').disabled = !editable;
    $('#complete-event').textContent = isCompleted(event) ? 'Evento concluído' : 'Concluir evento';
    $('#add-product').disabled = !editable;
    $('#import-file').disabled = !editable;
    $('#import-file').closest('.file-button').classList.toggle('is-disabled', !editable);
    renderInventory();
    renderSales();
    renderSaleLines();
    renderExportOptions();
  }

  function renderExportOptions() {
    const select = $('#export-event');
    const previous = select.value;
    select.replaceChildren();
    const currentOption = document.createElement('option');
    currentOption.value = 'current';
    currentOption.textContent = `${isCompleted(state.current) ? 'Evento atual (concluído)' : 'Evento em andamento'} · ${eventDateLabel(state.current)}`;
    select.append(currentOption);
    (state.history || []).forEach((event, index) => {
      const option = document.createElement('option');
      option.value = `history:${event.id}`;
      option.textContent = `Histórico ${index + 1} · ${eventDateLabel(event)}`;
      select.append(option);
    });
    if ([...select.options].some(option => option.value === previous)) select.value = previous;
  }

  function renderHistory() {
    const container = $('#completed-events');
    container.replaceChildren();
    const history = state.history || [];
    $('#completed-empty').hidden = history.length > 0;
    history.forEach((event, index) => {
      const card = document.createElement('article');
      card.className = 'completed-event-card';
      const details = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = `${index === 0 ? 'Mais recente' : `Evento ${index + 1}`} · ${eventDateLabel(event)}`;
      const summary = document.createElement('p');
      summary.textContent = `${(event.produtos || []).length} produtos · ${(event.vendas || []).length} vendas`;
      details.append(title, summary);
      const actions = document.createElement('div');
      actions.className = 'completed-event-actions';
      actions.append(
        makeButton('Visualizar', 'button button-secondary', () => showHistoryDetails(event), `Visualizar evento de ${eventDateLabel(event)}`),
        makeButton('Exportar', 'button button-quiet', () => {
          $('#export-event').value = `history:${event.id}`;
          $('#transfer-title').scrollIntoView({ behavior: 'smooth', block: 'center' });
          $('#export-kind').focus();
        }, `Exportar evento de ${eventDateLabel(event)}`)
      );
      card.append(details, actions);
      container.append(card);
    });
  }

  function showHistoryDetails(event) {
    const details = $('#history-details');
    details.replaceChildren();
    details.hidden = false;
    const heading = document.createElement('div');
    heading.className = 'history-details-heading';
    const title = document.createElement('h3');
    title.textContent = `Evento de ${eventDateLabel(event)}`;
    const close = makeButton('Fechar', 'button button-quiet', () => { details.hidden = true; }, 'Fechar detalhes do evento');
    heading.append(title, close);
    const stockTitle = document.createElement('h4');
    stockTitle.textContent = 'Estoque final';
    const stockList = document.createElement('ul');
    (event.produtos || []).forEach(product => {
      const item = document.createElement('li');
      item.textContent = `${product.nome} · inicial ${safeCount(product.quantidadeInicial)} · vendida ${soldByProduct(event, product.id)} · disponível ${safeCount(product.quantidadeDisponivel)} · ${money.format(safeCount(product.precoUnitario))}`;
      stockList.append(item);
    });
    const salesTitle = document.createElement('h4');
    salesTitle.textContent = 'Vendas registradas';
    const salesList = document.createElement('ul');
    (event.vendas || []).forEach(sale => {
      const item = document.createElement('li');
      const products = (sale.itens || []).map(line => `${line.nomeProduto} × ${safeCount(line.quantidade)}`).join(', ');
      item.textContent = `${sale.dataHora ? new Date(sale.dataHora).toLocaleString('pt-BR') : 'Data não informada'} · ${products} · ${money.format(safeCount(sale.total))}`;
      salesList.append(item);
    });
    if (!(event.produtos || []).length) stockList.append(createEmptyListItem('Nenhum produto no estoque final.'));
    if (!(event.vendas || []).length) salesList.append(createEmptyListItem('Nenhuma venda registrada.'));
    details.append(heading, stockTitle, stockList, salesTitle, salesList);
    details.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function createEmptyListItem(text) {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }

  function renderAll() {
    renderCurrentEvent();
    renderHistory();
  }

  function openProductDialog(product = null) {
    if (isCompleted(state.current) || !canEdit || !currentIsRemote) return;
    editingProductId = product ? product.id : null;
    $('#product-dialog-title').textContent = product ? 'Editar produto' : 'Novo produto';
    $('#product-dialog-eyebrow').textContent = product ? 'ATUALIZAR ESTOQUE' : 'NOVO PRODUTO';
    $('#product-name').value = product ? product.nome : '';
    $('#product-price').value = product ? product.precoUnitario : '';
    $('#product-quantity').value = product ? product.quantidadeDisponivel : '';
    $('#product-quantity-label').firstChild.textContent = product ? 'Quantidade disponível' : 'Quantidade inicial';
    showError('#product-error', '');
    openDialog(productDialog);
    $('#product-name').focus();
  }

  function openDialog(dialog) {
    try {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
        if (dialog.open) return;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showError('#app-error', `Não foi possível abrir a janela de diálogo nativa: ${message}`);
    }
    dialog.setAttribute('open', '');
    dialog.classList.add('fallback-open');
    document.body.classList.add('dialog-fallback-open');
  }

  function closeDialog(dialog) {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    dialog.classList.remove('fallback-open');
    document.body.classList.remove('dialog-fallback-open');
  }

  async function removeProduct(product) {
    if (!confirm(`Remover “${product.nome}” do estoque? As vendas já registradas serão preservadas.`)) return;
    try {
      requireActiveEvent();
      domain.removeProduct(JSON.parse(JSON.stringify(state.current)), product.id);
      await performRemote(
        () => eventsService.removeProduct(activeGroupId, state.current.id, product.id),
        'Produto removido do estoque.'
      );
    } catch (error) {
      showError('#app-error', error.message || 'Não foi possível remover o produto.');
    }
  }

  function validateProductForm() {
    const name = $('#product-name').value.trim();
    const priceRaw = $('#product-price').value;
    const quantityRaw = $('#product-quantity').value;
    const price = Number(priceRaw);
    const quantity = Number(quantityRaw);
    if (!name) throw new Error('Informe o nome do produto.');
    if (priceRaw === '' || !Number.isFinite(price) || price < 0) throw new Error('O preço deve ser um número igual ou maior que zero.');
    if (!hasValidMoneyPrecision(price)) {
      throw new Error('O preço pode ter no máximo oito casas decimais.');
    }
    if (quantityRaw === '' || !Number.isInteger(quantity) || quantity < 0) throw new Error('A quantidade deve ser um número inteiro igual ou maior que zero.');
    const editedProduct = (state.current.produtos || []).find(product => product.id === editingProductId);
    if (editedProduct && quantity > editedProduct.quantidadeInicial) {
      throw new Error('A quantidade disponível não pode superar a quantidade inicial.');
    }
    const duplicate = (state.current.produtos || []).some(product =>
      product.id !== editingProductId && product.nome.trim().toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'));
    if (duplicate) throw new Error('Já existe um produto com esse nome no estoque.');
    return { nome: name, precoUnitario: price, quantidade: quantity };
  }

  function bindProductDialog() {
    $('#product-form').addEventListener('submit', async event => {
      event.preventDefault();
      try {
        requireActiveEvent();
        if (!canEdit || !currentIsRemote) throw new Error('Somente o proprietário pode alterar o evento.');
        const product = validateProductForm();
        const saved = editingProductId
          ? await performRemote(
            () => eventsService.updateProduct(activeGroupId, state.current.id, editingProductId, product),
            'Produto atualizado.',
            '#product-error'
          )
          : await performRemote(
            () => eventsService.addProduct(activeGroupId, state.current.id, product),
            'Produto cadastrado.',
            '#product-error'
          );
        if (saved) closeDialog(productDialog);
      } catch (error) {
        showError('#product-error', error.message || 'Revise os dados do produto.');
      }
    });
    $('#add-product').addEventListener('click', () => openProductDialog());
    $('#close-product-dialog').addEventListener('click', () => closeDialog(productDialog));
    $('#cancel-product-dialog').addEventListener('click', () => closeDialog(productDialog));
    productDialog.addEventListener('click', event => {
      if (event.target === productDialog) closeDialog(productDialog);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && productDialog.classList.contains('fallback-open')) closeDialog(productDialog);
    });
  }

  function bindSales() {
    $('#open-sale-dialog').addEventListener('click', () => {
      if (isCompleted(state.current) || !canEdit || !currentIsRemote || availableProducts().length === 0) return;
      showError('#sale-error', '');
      renderSaleLines();
      openDialog(saleDialog);
      $('.sale-product-select').focus();
    });
    $('#close-sale-dialog').addEventListener('click', () => closeDialog(saleDialog));
    $('#cancel-sale-dialog').addEventListener('click', () => closeDialog(saleDialog));
    saleDialog.addEventListener('click', event => {
      if (event.target === saleDialog) closeDialog(saleDialog);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && saleDialog.classList.contains('fallback-open')) closeDialog(saleDialog);
    });
    $('#add-sale-line').addEventListener('click', () => {
      if (isCompleted(state.current) || !canEdit || !currentIsRemote) return;
      const selectedCount = [...$('#sale-lines').querySelectorAll('.sale-product-select')].filter(select => select.value).length;
      if (selectedCount >= availableProducts().length) {
        showError('#sale-error', 'Todos os produtos disponíveis já estão nesta venda.');
        return;
      }
      showError('#sale-error', '');
      addSaleLine();
    });
    $('#sale-form').addEventListener('submit', async event => {
      event.preventDefault();
      try {
        requireActiveEvent();
        if (!canEdit || !currentIsRemote) throw new Error('Somente o proprietário pode registrar vendas.');
        const items = [];
        $('#sale-lines').querySelectorAll('.sale-line').forEach(line => {
          const produtoId = $('.sale-product-select', line).value;
          const rawQuantity = $('.sale-quantity-input', line).value;
          if (!produtoId) throw new Error('Selecione um produto para cada linha da venda.');
          const quantidade = Number(rawQuantity);
          if (rawQuantity === '' || !Number.isInteger(quantidade) || quantidade <= 0) throw new Error('Informe uma quantidade inteira maior que zero.');
          const product = state.current.produtos.find(item => item.id === produtoId);
          if (!product) throw new Error('Um produto selecionado não está mais no estoque.');
          if (quantidade > safeCount(product.quantidadeDisponivel)) throw new Error(`O saldo disponível de ${product.nome} é ${product.quantidadeDisponivel}.`);
          const priceEditor = $('.sale-price-editor', line);
          if (!priceEditor.hidden && priceEditor.value === '') {
            throw new Error(`Informe um preço válido para ${product.nome}.`);
          }
          const precoUnitario = priceEditor.hidden ? product.precoUnitario : Number(priceEditor.value);
          if (!Number.isFinite(precoUnitario) || precoUnitario < 0) {
            throw new Error(`Informe um preço válido para ${product.nome}.`);
          }
          if (!hasValidMoneyPrecision(precoUnitario)) {
            throw new Error('O preço pode ter no máximo oito casas decimais.');
          }
          items.push({ produtoId, quantidade, precoUnitario });
        });
        if (!items.length) throw new Error('Adicione ao menos um produto à venda.');
        domain.registerSale(JSON.parse(JSON.stringify(state.current)), items);
        showError('#sale-error', '');
        if (!pendingSaleRequestId) {
          pendingSaleRequestId = global.crypto && typeof global.crypto.randomUUID === 'function'
            ? global.crypto.randomUUID()
            : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
              const random = Math.random() * 16 | 0;
              return (character === 'x' ? random : (random & 3 | 8)).toString(16);
            });
        }
        const saved = await performRemote(
          () => eventsService.registerSale(activeGroupId, state.current.id, items, pendingSaleRequestId),
          'Venda registrada e saldo atualizado.',
          '#sale-error'
        );
        if (saved) {
          pendingSaleRequestId = null;
          closeDialog(saleDialog);
        }
      } catch (error) {
        showError('#sale-error', error.message || 'Não foi possível registrar a venda.');
      }
    });
  }

  function bindDate() {
    $('#event-date').addEventListener('change', async () => {
      try {
        requireActiveEvent();
        if (!canEdit || !currentIsRemote) throw new Error('Somente o proprietário pode alterar o evento.');
        const date = $('#event-date').value || null;
        domain.setEventDate(JSON.parse(JSON.stringify(state.current)), date);
        const saved = await performRemote(
          () => eventsService.updateDate(activeGroupId, state.current.id, date),
          'Data do evento salva.'
        );
        if (!saved) $('#event-date').value = state.current.data || '';
      } catch (error) {
        $('#event-date').value = state.current.data || '';
        showError('#app-error', error.message || 'Não foi possível salvar a data do evento.');
      }
    });
  }

  function bindCompletion() {
    $('#complete-event').addEventListener('click', async () => {
      try {
        requireActiveEvent();
        if (!canEdit || !currentIsRemote) throw new Error('Somente o proprietário pode concluir o evento.');
        if (!state.current.data) throw new Error('Informe a data do evento antes de concluí-lo.');
        if (!confirm(`Concluir o evento de ${eventDateLabel(state.current)}? O estoque e as vendas ficarão disponíveis somente para consulta e exportação.`)) return;
        domain.completeEvent(JSON.parse(JSON.stringify(state.current)));
        await performRemote(
          () => eventsService.completeEvent(activeGroupId, state.current.id),
          'Evento concluído. A tela está pronta para o próximo evento.'
        );
      } catch (error) {
        showError('#app-error', error.message || 'Não foi possível concluir o evento.');
      }
    });
  }

  function readFile(file) {
    if (typeof file.text === 'function') return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
      reader.readAsText(file, 'UTF-8');
    });
  }

  function bindImport() {
    $('#import-file').addEventListener('change', async event => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      showError('#import-error', '');
      try {
        requireActiveEvent();
        const format = /\.json$/i.test(file.name) || file.type === 'application/json' ? 'json'
          : /\.csv$/i.test(file.name) || file.type === 'text/csv' ? 'csv' : '';
        if (!format) throw new Error('Escolha um arquivo CSV ou JSON.');
        const content = await readFile(file);
        const parsedProducts = domain.parseImport(content, format);
        if (!Array.isArray(parsedProducts)) throw new Error('O arquivo não contém uma lista de produtos válida.');
        if (!confirm(`Importar ${parsedProducts.length} ${parsedProducts.length === 1 ? 'produto' : 'produtos'} substituirá todo o estoque atual. As vendas anteriores serão preservadas. Deseja continuar?`)) return;
        const saved = await performRemote(
          () => eventsService.replaceStock(activeGroupId, state.current.id, parsedProducts),
          'Estoque importado com sucesso.',
          '#import-error'
        );
        if (saved) showError('#import-error', '');
      } catch (error) {
        showError('#import-error', error.message || 'Não foi possível importar o arquivo. O estoque atual foi mantido.');
      } finally {
        event.target.value = '';
      }
    });
  }

  function selectedExportEvent() {
    const value = $('#export-event').value;
    if (value === 'current') return state.current;
    if (value.startsWith('history:')) {
      const id = value.slice('history:'.length);
      const event = (state.history || []).find(item => String(item.id) === id);
      if (event) return event;
    }
    throw new Error('Selecione um evento disponível para exportação.');
  }

  function downloadExport(fileData, format) {
    if (!fileData || typeof fileData.content !== 'string') throw new Error('A geração do arquivo não retornou conteúdo válido.');
    let content = fileData.content;
    if (format === 'csv' && !content.startsWith('\uFEFF')) content = `\uFEFF${content}`;
    const blob = new Blob([content], { type: fileData.mimeType || (format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8') });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileData.fileName || `evento-${format}.${format}`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function bindExport() {
    $('#export-event-data').addEventListener('click', () => {
      showError('#export-error', '');
      try {
        const event = selectedExportEvent();
        const format = $('#export-format').value;
        const result = domain.exportEvent(event, $('#export-kind').value, format);
        downloadExport(result, format);
        showToast('Arquivo exportado.');
      } catch (error) {
        showError('#export-error', error.message || 'Não foi possível gerar o arquivo.');
      }
    });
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

  async function migrateLocalEvents(localState, remoteState) {
    const remoteLegacyIds = new Set([
      remoteState.current && remoteState.current._legacyId,
      ...(remoteState.history || []).map(event => event._legacyId)
    ].filter(Boolean));
    const localCompleted = (localState.history || []).filter(isCompleted);
    const pendingCompleted = localCompleted.filter(event => !remoteLegacyIds.has(event.id));
    const localCurrent = localState.current && hasEventData(localState.current)
      ? localState.current
      : null;
    const currentAlreadyImported = localCurrent && remoteLegacyIds.has(localCurrent.id);
    const pendingCurrent = localCurrent && !currentAlreadyImported ? localCurrent : null;
    const importCurrent = pendingCurrent && (!remoteState.current || isEmptyRemoteEvent(remoteState.current));
    const skippedCurrent = pendingCurrent && Boolean(remoteState.current) && !isEmptyRemoteEvent(remoteState.current);
    const candidates = [...pendingCompleted, ...(importCurrent ? [pendingCurrent] : [])];

    if (!candidates.length) {
      if (skippedCurrent) {
        showError('#app-error', 'O grupo já possui um evento em andamento. O evento local foi preservado neste navegador e não foi importado.');
      }
      return;
    }

    const localSales = candidates.reduce((count, event) => count + (event.vendas || []).length, 0);
    const preview = [
      `Prévia da migração de eventos deste navegador:`,
      `${candidates.length} evento(s), ${(candidates.reduce((count, event) => count + (event.produtos || []).length, 0))} produto(s) e ${localSales} venda(s).`,
      `${(remoteState.history || []).length} evento(s) concluído(s) já existem no grupo e serão preservados.`,
      skippedCurrent ? 'O evento local em andamento não será importado porque já existe um evento em andamento no grupo.' : '',
      'Os dados locais não serão apagados.'
    ].filter(Boolean).join('\n');
    if (!confirm(`${preview}\n\nImportar os eventos locais?`)) return;

    for (const event of candidates) {
      await eventsService.importLegacyEvent(activeGroupId, event);
    }
    showToast(`${candidates.length} evento(s) local(is) importado(s).`);
  }

  function disableApplication(message) {
    showError('#app-error', message);
    ['#event-date', '#add-product', '#open-sale-dialog', '#add-sale-line', '#save-sale', '#complete-event', '#import-file', '#export-event-data']
      .forEach(selector => {
        const control = $(selector);
        if (control) control.disabled = true;
      });
  }

  async function initialize() {
    if (!domain || !storage) {
      disableApplication('A Gestão de Eventos não pode ser carregada: os módulos de eventos não foram encontrados.');
      return;
    }
    try {
      const access = global.PixelsArtStudioAccess;
      if (!access || !access.groupId) throw new Error('A sessão autenticada e o grupo não estão disponíveis.');
      activeGroupId = access.groupId;
      canEdit = access.role === 'owner';
      eventsService = createEventsService(supabase);

      let localState = null;
      let migrationReadError = '';
      try {
        if (storage.hasStoredState()) localState = storage.load();
      } catch (error) {
        migrationReadError = `Não foi possível validar os dados locais para migração: ${error.message}`;
      }

      let remoteState = await eventsService.load(activeGroupId);
      let migrationError = '';
      if (localState && canEdit) {
        try {
          await migrateLocalEvents(localState, remoteState);
        } catch (error) {
          migrationError = `A migração local não foi concluída: ${error.message}. Os dados locais foram preservados.`;
        }
      } else if (localState && !canEdit) {
        migrationError = 'Há dados locais neste navegador; somente o proprietário do grupo pode migrá-los.';
      }
      remoteState = await eventsService.load(activeGroupId);

      if (!remoteState.current && canEdit) {
        await eventsService.createCurrentEvent(activeGroupId);
        remoteState = await eventsService.load(activeGroupId);
      }
      state = remoteState;
      currentIsRemote = Boolean(state.current);
      if (!state.current) state.current = domain.createEvent();
      if (!Array.isArray(state.history)) state.history = [];

      bindProductDialog();
      bindSales();
      bindDate();
      bindCompletion();
      bindImport();
      bindExport();
      renderAll();
      if (!canEdit) {
        $('#event-status').textContent = currentIsRemote
          ? 'Consulta · somente leitura'
          : 'Aguardando evento do proprietário';
      }
      if (migrationReadError) showError('#app-error', migrationReadError);
      else if (migrationError) showError('#app-error', migrationError);
      else if (!currentIsRemote) {
        showError('#app-error', 'Ainda não há evento em andamento para este grupo. Um proprietário poderá criá-lo.');
      }
    } catch (error) {
      disableApplication(`Não foi possível carregar os eventos compartilhados: ${error.message || 'erro de conexão.'}`);
    }
  }

  await initialize();
})(window);
