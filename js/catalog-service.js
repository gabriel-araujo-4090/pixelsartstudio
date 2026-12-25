export function createCatalogService(supabase) {
  let channel = null;

  function throwIfError(result, label) {
    if (result.error) throw new Error(`${label}: ${result.error.message}`);
  }

  function mapRow(row, category) {
    return {
      id: row.legacy_id || row.id,
      _remoteId: row.id,
      _version: row.version || 1,
      nome: row.name,
      precoUnitario: Number(row.unit_price),
      categoria: category,
      ativo: row.active
    };
  }

  async function load(groupId) {
    const [materials, packaging] = await Promise.all([
      supabase.from("materials").select("*").eq("group_id", groupId),
      supabase.from("packaging").select("*").eq("group_id", groupId)
    ]);
    throwIfError(materials, "Não foi possível carregar materiais");
    throwIfError(packaging, "Não foi possível carregar embalagens");

    return [
      ...(materials.data || []).map(row => mapRow(row, "MATERIAL")),
      ...(packaging.data || []).map(row => mapRow(row, "EMBALAGEM"))
    ];
  }

  async function create(groupId, item) {
    const table = item.categoria === "MATERIAL" ? "materials" : "packaging";
    const result = await supabase.from(table).insert({
      group_id: groupId,
      name: item.nome,
      unit_price: item.precoUnitario,
      active: item.ativo,
      legacy_id: item.id
    }).select("*").maybeSingle();
    throwIfError(result, "Não foi possível cadastrar o item");
    if (!result.data) throw new Error("O Supabase não confirmou o cadastro do item.");
    return mapRow(result.data, item.categoria);
  }

  async function update(item) {
    const table = item.categoria === "MATERIAL" ? "materials" : "packaging";
    const result = await supabase.from(table).update({
      name: item.nome,
      unit_price: item.precoUnitario,
      active: item.ativo
    }).eq("id", item._remoteId).eq("version", item._version).select("*").maybeSingle();
    throwIfError(result, "Não foi possível atualizar o item");
    if (!result.data) {
      throw new Error("Conflito de versão: o item foi alterado em outro dispositivo. Recarregue os dados antes de tentar novamente.");
    }
    return mapRow(result.data, item.categoria);
  }

  async function remove(item) {
    const table = item.categoria === "MATERIAL" ? "materials" : "packaging";
    const result = await supabase.from(table).delete()
      .eq("id", item._remoteId).eq("version", item._version).select("id");
    throwIfError(result, "Não foi possível excluir o item");
    if (!result.data || result.data.length === 0) {
      throw new Error("Conflito de versão: o item foi alterado em outro dispositivo. Recarregue os dados.");
    }
  }

  function subscribe(groupId, onChange) {
    unsubscribe();
    channel = supabase.channel(`catalog-${groupId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "materials", filter: `group_id=eq.${groupId}` }, onChange)
      .on("postgres_changes", { event: "*", schema: "public", table: "packaging", filter: `group_id=eq.${groupId}` }, onChange)
      .subscribe();
  }

  function unsubscribe() {
    if (channel) {
      supabase.removeChannel(channel);
      channel = null;
    }
  }

  return { load, create, update, remove, subscribe, unsubscribe };
}
