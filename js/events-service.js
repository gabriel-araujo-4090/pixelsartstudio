export function createEventsService(supabase) {
  function failOnError(result, label) {
    if (result.error) throw new Error(`${label}: ${result.error.message}`);
    return result.data;
  }

  function mapProduct(row) {
    return {
      id: row.id,
      nome: row.name,
      precoUnitario: Number(row.unit_price),
      quantidadeInicial: row.initial_quantity,
      quantidadeDisponivel: row.available_quantity
    };
  }

  function mapEvent(row, products, sales, saleItems) {
    const eventSales = sales.filter(sale => sale.event_id === row.id).map(sale => ({
      id: sale.id,
      dataHora: sale.sold_at,
      total: Number(sale.total),
      itens: saleItems.filter(item => item.sale_id === sale.id).map(item => ({
        produtoId: item.event_product_id || item.id,
        nomeProduto: item.product_name,
        quantidade: item.quantity,
        precoUnitario: Number(item.sale_unit_price),
        precoUnitarioOriginal: Number(item.list_unit_price),
        subtotal: Number(item.subtotal)
      }))
    }));

    return {
      id: row.id,
      _legacyId: row.legacy_id || null,
      _remote: true,
      data: row.event_date,
      produtos: products.filter(product => product.event_id === row.id && !product.removed_at).map(mapProduct),
      vendas: eventSales,
      concluido: row.status === "completed",
      concluidoEm: row.completed_at
    };
  }

  async function fetchAll(queryFactory, label) {
    const pageSize = 500;
    const rows = [];
    for (let start = 0; ; start += pageSize) {
      const result = await queryFactory().range(start, start + pageSize - 1);
      rows.push(...(failOnError(result, label) || []));
      if (!result.data || result.data.length < pageSize) return rows;
    }
  }

  async function load(groupId) {
    const [eventRows, productRows, sales, saleItems] = await Promise.all([
      fetchAll(() => supabase.from("events")
        .select("id,group_id,event_date,status,completed_at,legacy_id").eq("group_id", groupId)
        .order("completed_at", { ascending: false }).order("id", { ascending: true }), "Não foi possível carregar os eventos"),
      fetchAll(() => supabase.from("event_products")
        .select("id,group_id,event_id,name,unit_price,initial_quantity,available_quantity,removed_at")
        .eq("group_id", groupId)
        .is("removed_at", null).order("id", { ascending: true }), "Não foi possível carregar o estoque"),
      fetchAll(() => supabase.from("event_sales")
        .select("id,group_id,event_id,sold_at,total").eq("group_id", groupId)
        .order("sold_at", { ascending: true }).order("id", { ascending: true }), "Não foi possível carregar as vendas"),
      fetchAll(() => supabase.from("event_sale_items")
        .select("id,group_id,event_id,sale_id,event_product_id,product_name,quantity,list_unit_price,sale_unit_price,subtotal")
        .eq("group_id", groupId)
        .order("id", { ascending: true }), "Não foi possível carregar os itens vendidos")
    ]);
    const current = eventRows.find(event => event.status === "in_progress") || null;
    const history = eventRows.filter(event => event.status === "completed")
      .sort((a, b) => Date.parse(b.completed_at) - Date.parse(a.completed_at));

    return {
      current: current ? mapEvent(current, productRows || [], sales || [], saleItems || []) : null,
      history: history.map(event => mapEvent(event, productRows || [], sales || [], saleItems || []))
    };
  }

  async function createCurrentEvent(groupId) {
    const existing = await load(groupId);
    if (existing.current) return existing.current;

    const result = await supabase.from("events")
      .insert({ group_id: groupId })
      .select("*")
      .single();
    if (result.error && result.error.code !== "23505") {
      throw new Error(`Não foi possível criar o evento atual: ${result.error.message}`);
    }
    const refreshed = await load(groupId);
    if (!refreshed.current) throw new Error("O banco não retornou o evento atual após criá-lo.");
    return refreshed.current;
  }

  async function updateDate(groupId, eventId, date) {
    const result = await supabase.from("events").update({
      event_date: date || null,
      updated_at: new Date().toISOString()
    }).eq("group_id", groupId).eq("id", eventId).eq("status", "in_progress").select("id").maybeSingle();
    failOnError(result, "Não foi possível salvar a data do evento");
    if (!result.data) throw new Error("O evento foi alterado em outro dispositivo. Recarregue os dados.");
  }

  async function addProduct(groupId, eventId, product) {
    const result = await supabase.from("event_products").insert({
      group_id: groupId,
      event_id: eventId,
      name: product.nome,
      unit_price: product.precoUnitario,
      initial_quantity: product.quantidade,
      available_quantity: product.quantidade
    }).select("id").single();
    failOnError(result, "Não foi possível cadastrar o produto");
  }

  async function updateProduct(groupId, eventId, productId, values) {
    const result = await supabase.from("event_products").update({
      name: values.nome,
      unit_price: values.precoUnitario,
      available_quantity: values.quantidade,
      updated_at: new Date().toISOString()
    }).eq("group_id", groupId).eq("event_id", eventId).eq("id", productId)
      .is("removed_at", null).select("id").maybeSingle();
    failOnError(result, "Não foi possível atualizar o produto");
    if (!result.data) throw new Error("O produto não foi encontrado ou o evento foi alterado.");
  }

  async function removeProduct(groupId, eventId, productId) {
    const result = await supabase.from("event_products").update({
      removed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).eq("group_id", groupId).eq("event_id", eventId).eq("id", productId)
      .is("removed_at", null).select("id").maybeSingle();
    failOnError(result, "Não foi possível remover o produto");
    if (!result.data) throw new Error("O produto não foi encontrado ou já foi removido.");
  }

  async function replaceStock(groupId, eventId, products) {
    const result = await supabase.rpc("pixelsart_replace_event_stock", {
      p_group_id: groupId,
      p_event_id: eventId,
      p_products: products.map(product => ({
        name: product.nome,
        unit_price: product.precoUnitario,
        quantity: product.quantidadeDisponivel
      }))
    });
    failOnError(result, "Não foi possível substituir o estoque");
  }

  async function registerSale(groupId, eventId, items, requestId) {
    const result = await supabase.rpc("pixelsart_register_event_sale", {
      p_group_id: groupId,
      p_event_id: eventId,
      p_request_id: requestId,
      p_items: items.map(item => ({
        product_id: item.produtoId,
        quantity: item.quantidade,
        sale_unit_price: item.precoUnitario
      }))
    });
    return failOnError(result, "Não foi possível registrar a venda");
  }

  async function completeEvent(groupId, eventId) {
    const result = await supabase.rpc("pixelsart_complete_event", {
      p_group_id: groupId,
      p_event_id: eventId
    });
    failOnError(result, "Não foi possível concluir o evento");
    return createCurrentEvent(groupId);
  }

  async function importLegacyEvent(groupId, event) {
    const result = await supabase.rpc("pixelsart_import_legacy_event_snapshot", {
      p_group_id: groupId,
      p_snapshot: event
    });
    return failOnError(result, "Não foi possível importar o evento local");
  }

  return {
    load,
    createCurrentEvent,
    updateDate,
    addProduct,
    updateProduct,
    removeProduct,
    replaceStock,
    registerSale,
    completeEvent,
    importLegacyEvent
  };
}
