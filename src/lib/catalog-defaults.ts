import { supabase } from "@/integrations/supabase/client";

export const DEFAULT_MATERIALS = [
  { name: "Cabo Flexível 2,5 mm² (Rolo 100m)", unit: "m", price: 2.80, category: "Condutores", brand: "Sil / Cobrecom" },
  { name: "Cabo Flexível 4,0 mm² (Rolo 100m)", unit: "m", price: 4.50, category: "Condutores", brand: "Sil / Cobrecom" },
  { name: "Cabo Flexível 6,0 mm² (Rolo 100m)", unit: "m", price: 6.90, category: "Condutores", brand: "Sil / Cobrecom" },
  { name: "Cabo Flexível 10,0 mm²", unit: "m", price: 11.50, category: "Condutores", brand: "Sil / Cobrecom" },
  { name: "Disjuntor Monopolar DIN 10A / 16A / 20A", unit: "un", price: 14.90, category: "Proteção", brand: "Steck / Tramontina" },
  { name: "Disjuntor Bipolar DIN 25A / 32A / 40A", unit: "un", price: 38.00, category: "Proteção", brand: "Steck / Tramontina" },
  { name: "Interruptor Diferencial Residual (DR) Bipolar 30mA 40A", unit: "un", price: 110.00, category: "Proteção", brand: "Steck" },
  { name: "Dispositivo de Proteção contra Surtos (DPS) 20kA / 275V", unit: "un", price: 45.00, category: "Proteção", brand: "Clamper" },
  { name: "Caixa de Passagem 4x2 PVC Amarela", unit: "un", price: 2.50, category: "Infraestrutura", brand: "Tigre / Tramontina" },
  { name: "Eletroduto Corrugado Amarelo 3/4\" (Saco 50m)", unit: "m", price: 2.20, category: "Infraestrutura", brand: "Tigre" },
  { name: "Tomada Simples 10A / 20A com Espelho (Conjunto 4x2)", unit: "un", price: 12.50, category: "Acabamento", brand: "Tramontina / Preditiva" },
  { name: "Tomada Dupla 10A com Espelho (Conjunto 4x2)", unit: "un", price: 22.00, category: "Acabamento", brand: "Tramontina" },
  { name: "Tomada Tripla 10A com Espelho (Conjunto 4x2)", unit: "un", price: 31.50, category: "Acabamento", brand: "Tramontina" },
  { name: "Tomada Quádrupla 10A com Espelho (Conjunto 4x4)", unit: "un", price: 42.00, category: "Acabamento", brand: "Tramontina" },
  { name: "Interruptor Simples com Espelho (Conjunto 4x2)", unit: "un", price: 11.00, category: "Acabamento", brand: "Tramontina" },
  { name: "Interruptor Paralelo (Three-Way) com Espelho", unit: "un", price: 14.50, category: "Acabamento", brand: "Tramontina" },
  { name: "Fita Isolante 19mm x 20m", unit: "un", price: 12.00, category: "Acessórios", brand: "3M Imperial" },
  { name: "Quadro de Distribuição de Encastre para 12/16 Disjuntores", unit: "un", price: 85.00, category: "Quadros", brand: "Steck" },
];

export const DEFAULT_SERVICES = [
  { name: "Ponto Elétrico de Iluminação (Passagem e Conexão)", unit: "pt", price: 45.00, category: "Pontos Elétricos" },
  { name: "Instalação de Tomada Simples (TUG 10A/20A)", unit: "pt", price: 50.00, category: "Pontos Elétricos" },
  { name: "Instalação de Tomada Dupla (TUG)", unit: "pt", price: 65.00, category: "Pontos Elétricos" },
  { name: "Instalação de Tomada Tripla (TUG)", unit: "pt", price: 80.00, category: "Pontos Elétricos" },
  { name: "Instalação de Tomada Quádrupla (TUG)", unit: "pt", price: 95.00, category: "Pontos Elétricos" },
  { name: "Ponto de Tomada TUE (Chuveiro / Ar / Cooktop)", unit: "pt", price: 80.00, category: "Pontos Elétricos" },
  { name: "Instalação de Chuveiro Elétrico / Ducha", unit: "un", price: 90.00, category: "Equipamentos" },
  { name: "Instalação de Luminária / Plafon / Painel LED", unit: "un", price: 40.00, category: "Iluminação" },
  { name: "Instalação de Spot Embutido ou Fita LED", unit: "un", price: 35.00, category: "Iluminação" },
  { name: "Instalação / Substituição de Ventilador de Teto", unit: "un", price: 120.00, category: "Equipamentos" },
  { name: "Montagem e Barramento de Quadro de Distribuição (QDF)", unit: "un", price: 350.00, category: "Quadros" },
  { name: "Troca ou Instalação de Disjuntor / DR / DPS", unit: "un", price: 30.00, category: "Manutenção" },
  { name: "Troca de Conjunto Tomada/Interruptor (Substituição)", unit: "un", price: 20.00, category: "Manutenção" },
  { name: "Passagem de Fiação por Metro (Infraestrutura Pronta)", unit: "m", price: 3.50, category: "Infraestrutura" },
  { name: "Instalação de Interruptor (Simples / Paralelo)", unit: "un", price: 35.00, category: "Pontos Elétricos" },
  { name: "Troca de Tomada / Interruptor", unit: "un", price: 20.00, category: "Manutenção" },
  { name: "Troca de Chuveiro Elétrico", unit: "un", price: 80.00, category: "Manutenção" },
  { name: "Instalação de Ar-Condicionado (Ponto Elétrico Dedicado)", unit: "un", price: 250.00, category: "Equipamentos" },
  { name: "Troca de Disjuntor", unit: "un", price: 30.00, category: "Manutenção" },
  { name: "Instalação de DR (Diferencial Residual)", unit: "un", price: 60.00, category: "Proteção" },
  { name: "Instalação de DPS (Protetor de Surtos)", unit: "un", price: 55.00, category: "Proteção" },
  { name: "Troca de Quadro Elétrico", unit: "un", price: 450.00, category: "Quadros" },
  { name: "Criação de Circuito Novo", unit: "un", price: 180.00, category: "Infraestrutura" },
  { name: "Visita Técnica para Diagnóstico / Inspeção", unit: "un", price: 150.00, category: "Serviços Gerais" },
];


export async function seedDefaultMaterials(userId: string) {
  const rows = DEFAULT_MATERIALS.map((m) => ({ ...m, user_id: userId, active: true }));
  const { error } = await supabase.from("materials").insert(rows);
  if (error) throw error;
  return rows.length;
}

export async function seedDefaultServices(userId: string) {
  const rows = DEFAULT_SERVICES.map((s) => ({ ...s, user_id: userId, active: true }));
  const { error } = await supabase.from("services").insert(rows);
  if (error) throw error;
  return rows.length;
}

export async function seedDefaultCompositions(userId: string) {
  // 1. Ensure catalog items exist
  let { data: mats } = await supabase.from("materials").select("id, name").eq("user_id", userId);
  if (!mats || mats.length === 0) {
    await seedDefaultMaterials(userId);
    const { data } = await supabase.from("materials").select("id, name").eq("user_id", userId);
    mats = data ?? [];
  }

  let { data: svcs } = await supabase.from("services").select("id, name").eq("user_id", userId);
  if (!svcs || svcs.length === 0) {
    await seedDefaultServices(userId);
    const { data } = await supabase.from("services").select("id, name").eq("user_id", userId);
    svcs = data ?? [];
  }

  const findMat = (pattern: string) => mats?.find((m) => m.name.toLowerCase().includes(pattern.toLowerCase()))?.id;
  const findSvc = (pattern: string) => svcs?.find((s) => s.name.toLowerCase().includes(pattern.toLowerCase()))?.id;

  const defaultRules = [
    {
      name: "Instalação de Tomada Simples",
      point_type: "tug",
      description: "Kit padrão para 1 conjunto de tomada simples",
      items: [
        { kind: "material", refId: findMat("Cabo Flexível 2,5"), qty: 12 },
        { kind: "material", refId: findMat("Caixa de Passagem 4x2"), qty: 1 },
        { kind: "material", refId: findMat("Tomada Simples"), qty: 1 },
        { kind: "service", refId: findSvc("Tomada Simples"), qty: 1 },
      ],
    },
    {
      name: "Instalação de Tomada Dupla",
      point_type: "tomada_dupla",
      description: "Kit padrão para 1 conjunto de tomada dupla",
      items: [
        { kind: "material", refId: findMat("Cabo Flexível 2,5"), qty: 14 },
        { kind: "material", refId: findMat("Caixa de Passagem 4x2"), qty: 1 },
        { kind: "material", refId: findMat("Tomada Dupla"), qty: 1 },
        { kind: "service", refId: findSvc("Tomada Dupla"), qty: 1 },
      ],
    },
    {
      name: "Instalação de Ponto de Iluminação",
      point_type: "iluminacao",
      description: "Kit padrão para 1 ponto de iluminação no teto",
      items: [
        { kind: "material", refId: findMat("Cabo Flexível 2,5"), qty: 10 },
        { kind: "material", refId: findMat("Caixa de Passagem 4x2"), qty: 1 },
        { kind: "material", refId: findMat("Interruptor Simples"), qty: 1 },
        { kind: "service", refId: findSvc("Ponto Elétrico de Iluminação"), qty: 1 },
      ],
    },
    {
      name: "Instalação de Chuveiro Elétrico (TUE)",
      point_type: "chuveiro",
      description: "Circuito dedicado 6mm² para chuveiro elétrico",
      items: [
        { kind: "material", refId: findMat("Cabo Flexível 6,0"), qty: 15 },
        { kind: "material", refId: findMat("Disjuntor Monopolar"), qty: 1 },
        { kind: "service", refId: findSvc("Ponto de Tomada TUE"), qty: 1 },
        { kind: "service", refId: findSvc("Instalação de Chuveiro"), qty: 1 },
      ],
    },
  ];

  let rulesCreated = 0;

  for (const r of defaultRules) {
    const { data: rule, error: rErr } = await supabase
      .from("composition_rules")
      .insert({
        user_id: userId,
        name: r.name,
        point_type: r.point_type,
        description: r.description,
        active: true,
      })
      .select("id")
      .single();

    if (rErr || !rule) continue;
    rulesCreated++;

    const compItems = r.items
      .filter((it) => it.refId)
      .map((it) => ({
        user_id: userId,
        rule_id: rule.id,
        item_kind: it.kind,
        material_id: it.kind === "material" ? it.refId : null,
        service_id: it.kind === "service" ? it.refId : null,
        quantity_per_point: it.qty,
      }));

    if (compItems.length > 0) {
      await supabase.from("composition_items").insert(compItems);
    }
  }

  return rulesCreated;
}