import { supabase } from "@/integrations/supabase/client";
import { generateProjectTakeoff, TakeoffConfig } from "@/lib/project-takeoff";
import { resolveServiceEntries } from "@/lib/takeoff/service-entries";
import { sanitizeManualAdjustments } from "@/lib/takeoff/manual-adjustments";

/**
 * Engine central: busca o estado ATUAL exato do projeto no banco de dados,
 * elimina eventuais pontos órfãos de cômodos excluídos e reconstrói o orçamento
 * completamente do zero, garantindo que não existam acúmulos ou itens duplicados.
 */
export async function generateBudgetFromProject(
  projectId: string,
  supplyConfig?: TakeoffConfig
): Promise<string> {
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp.user;
  if (!user) throw new Error("Sessão expirada.");

  // 1. Buscar estado atual do projeto, cômodos e pontos do banco de dados
  // IMPORTANTE: materiais e serviços usam o mesmo catálogo compartilhado
  // carregado na tela do projeto. Não filtrar por user_id aqui, pois isso
  // pode eliminar os itens padrão do catálogo e gerar um levantamento vazio.
  const [
    { data: project },
    { data: rooms },
    { data: rawPoints },
    { data: catalogMaterials },
    { data: catalogServices },
  ] = await Promise.all([
    supabase.from("projects").select("*, clients(*)").eq("id", projectId).single(),
    supabase.from("rooms").select("*").eq("project_id", projectId),
    supabase.from("electrical_points").select("*").eq("project_id", projectId),
    supabase.from("materials").select("*"),
    supabase.from("services").select("*"),
  ]);

  if (!project) throw new Error("Projeto não encontrado.");

  // Limpeza preventiva: deletar do banco quaisquer pontos órfãos cujo room_id não exista mais em rooms
  const validRoomIds = new Set((rooms ?? []).map((r) => r.id));
  const orphanPointIds = (rawPoints ?? [])
    .filter((pt) => pt.room_id && !validRoomIds.has(pt.room_id))
    .map((pt) => pt.id);

  if (orphanPointIds.length > 0) {
    await supabase.from("electrical_points").delete().in("id", orphanPointIds);
  }

  const validPoints = (rawPoints ?? []).filter(
    (pt) => !pt.room_id || validRoomIds.has(pt.room_id)
  );

  // 2. Executar o levantamento do zero com os dados VÁLIDOS do projeto
  // Mesclando config recebido com service_type e checklist já salvos no projeto
  const mergedConfig: TakeoffConfig = {
    defaultMode: "electrician",
    ...(supplyConfig || {}),
    serviceType: supplyConfig?.serviceType ?? (project as any).service_type ?? "instalacao_nova",
    checklist: supplyConfig?.checklist ?? (project as any).checklist ?? {},
    services: resolveServiceEntries({
      services: supplyConfig?.services,
      checklist: supplyConfig?.checklist ?? (project as any).checklist,
      serviceType: supplyConfig?.serviceType,
      projectServiceType: (project as any).service_type,
    }),
    manual: sanitizeManualAdjustments(
      supplyConfig?.manual ?? (project as any).checklist?.manual
    ),
  };

  const takeoff = generateProjectTakeoff(
    project,
    rooms ?? [],
    validPoints,
    catalogMaterials ?? [],
    catalogServices ?? [],
    mergedConfig
  );

  // A Lista de Compra é um resultado técnico do levantamento e NÃO depende de
  // os materiais serem cobrados. Persistimos um snapshot no projeto para que
  // ele continue disponível no orçamento mesmo quando o cliente fornece tudo.
  const purchaseList = takeoff.items
    .filter((it) => it.kind === "material")
    .map((it) => ({
      ref_id: it.ref_id || null,
      description: it.description,
      unit: it.unit,
      quantity: it.quantity,
      category: it.category || "Geral",
      supplied_by: it.supplied_by || mergedConfig.itemOverrides?.[it.description] || mergedConfig.defaultMode,
    }));

  const currentChecklist = ((project as any).checklist ?? {}) as Record<string, any>;
  const { error: purchaseListSaveError } = await supabase
    .from("projects")
    .update({
      checklist: {
        ...currentChecklist,
        purchase_list: purchaseList,
      },
    } as any)
    .eq("id", projectId);

  if (purchaseListSaveError) {
    // Não bloqueia a geração do orçamento; os budget_items continuam sendo a
    // fonte financeira. A lista técnica é um recurso complementar persistido.
    console.warn("Não foi possível persistir o snapshot da lista de compra:", purchaseListSaveError);
  }

  const modeDescription =
    supplyConfig?.defaultMode === "client"
      ? "Materiais fornecidos pelo cliente."
      : "Materiais fornecidos pelo eletricista.";

  // 3. Verificar se já existe um orçamento em rascunho para este projeto para LIMPAR E SUBSTITUIR
  const { data: existingDraft } = await supabase
    .from("budgets")
    .select("id, version")
    .eq("project_id", projectId)
    .eq("status", "rascunho")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let budgetId: string;
  let versionToUse: number;

  if (existingDraft) {
    budgetId = existingDraft.id;
    versionToUse = existingDraft.version || 1;

    // APAGAR COMPLETAMENTE todos os itens antigos do orçamento em rascunho antes de re-inserir os novos
    await supabase.from("budget_items").delete().eq("budget_id", budgetId);

    // Atualizar resumo do orçamento rascunho com os novos totais calculados
    const { error: uErr } = await supabase
      .from("budgets")
      .update({
        materials_total: takeoff.materialsTotal,
        services_total: takeoff.servicesTotal,
        grand_total: takeoff.grandTotal,
        observations: `Orçamento gerado com base na NBR 5410. ${modeDescription} Total de condutores: ${takeoff.summary.totalCableMeters}m (+10% margem).`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", budgetId);

    if (uErr) throw uErr;
  } else {
    // Descobrir próxima versão caso o orçamento anterior já esteja aprovado/enviado
    const { data: prev } = await supabase
      .from("budgets")
      .select("version")
      .eq("project_id", projectId)
      .order("version", { ascending: false })
      .limit(1);

    versionToUse = (prev?.[0]?.version ?? 0) + 1;

    const { data: newBudget, error: bErr } = await supabase
      .from("budgets")
      .insert({
        user_id: user.id,
        project_id: projectId,
        client_id: project.client_id || null,
        title: `Orçamento Técnico — ${project.name}`,
        version: versionToUse,
        status: "rascunho",
        kind: "projeto",
        materials_total: takeoff.materialsTotal,
        services_total: takeoff.servicesTotal,
        grand_total: takeoff.grandTotal,
        observations: `Orçamento gerado com base na NBR 5410. ${modeDescription} Total de condutores: ${takeoff.summary.totalCableMeters}m (+10% margem).`,
      })
      .select("id")
      .single();

    if (bErr || !newBudget) throw bErr ?? new Error("Falha ao criar orçamento.");
    budgetId = newBudget.id;
  }

  // 4. Inserir os novos itens calculados a partir da fonte da verdade
  const rows = takeoff.items.map((it, idx) => {
    const isClient = it.kind === "material" && it.supplied_by === "client";
    const unitPrice = isClient ? 0 : it.unitPrice;
    const total = isClient ? 0 : it.totalPrice;

    return {
      user_id: user.id,
      budget_id: budgetId,
      item_kind: it.kind,
      ref_id: it.ref_id || null,
      description: it.calculationMemory
        ? `${it.description} [${it.calculationMemory}]`
        : it.description,
      unit: it.unit,
      quantity: it.quantity,
      unit_price: unitPrice,
      total: total,
      supplied_by: it.supplied_by,
      origin: "auto",
      sort_order: idx,
    };
  });

  if (rows.length > 0) {
    const { error: iErr } = await supabase.from("budget_items").insert(rows);
    if (iErr) throw iErr;
  }

  await supabase.from("project_history").insert({
    user_id: user.id,
    project_id: projectId,
    action: "orcamento_gerado",
    details: `v${versionToUse} · ${rows.length} itens · Total R$ ${takeoff.grandTotal.toFixed(2)} (${takeoff.summary.totalCableMeters}m cabos)`,
  });

  return budgetId;
}

export async function recalcBudgetTotals(budgetId: string) {
  const { data: items } = await supabase.from("budget_items").select("*").eq("budget_id", budgetId);
  const { data: b } = await supabase.from("budgets").select("*").eq("id", budgetId).single();
  if (!b) return;

  let mats = 0, svcs = 0, matsCharged = 0;
  (items ?? []).forEach((it) => {
    const qty = Number(it.quantity || 0);
    const price = Number(it.unit_price || 0);
    const total = isNaN(qty * price) ? 0 : qty * price;
    if (it.item_kind === "material") {
      mats += total;
      if (it.supplied_by !== "client") matsCharged += total;
    } else {
      svcs += total;
    }
  });

  const extraCost = Number(b.extra_cost || 0);
  const subtotal = matsCharged + svcs + (isNaN(extraCost) ? 0 : extraCost);
  const discountVal = Number(b.discount_value || 0);
  const safeDiscountVal = isNaN(discountVal) ? 0 : discountVal;

  const disc = b.discount_type === "percentual"
    ? subtotal * (safeDiscountVal / 100)
    : safeDiscountVal;

  const grand = Math.max(0, isNaN(subtotal - disc) ? 0 : subtotal - disc);

  const cleanMats = isNaN(matsCharged) ? 0 : matsCharged;
  const cleanSvcs = isNaN(svcs) ? 0 : svcs;
  const cleanGrand = isNaN(grand) ? 0 : grand;

  const { error } = await supabase.from("budgets").update({
    materials_total: cleanMats,
    services_total: cleanSvcs,
    grand_total: cleanGrand,
  }).eq("id", budgetId);

  if (error) {
    console.error("Erro ao recalcular totais do orçamento:", error);
  }
}
