import { supabase } from "@/integrations/supabase/client";

export type ProjectPresetKey = "apt_2q" | "casa_3q" | "kitnet" | "comercial";

export const PROJECT_PRESETS = [
  {
    key: "apt_2q",
    title: "Apartamento 2 Quartos (~60m²)",
    description: "Sala, Cozinha, Quarto 1, Quarto 2, Banheiro e Área de Serviço com pontos NBR 5410",
    rooms: [
      {
        name: "Sala de Estar / Jantar",
        area: 18,
        points: [
          { point_type: "iluminacao", quantity: 2, name: "Luminária Teto (100VA)", power_w: 100 },
          { point_type: "tug", quantity: 4, name: "TUG Tomada Geral", power_w: 100 },
          { point_type: "ar_condicionado", quantity: 1, name: "TUE Ar-condicionado 9000 BTU", power_w: 1200 },
        ],
      },
      {
        name: "Cozinha",
        area: 10,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Luminária Teto (100VA)", power_w: 100 },
          { point_type: "tug", quantity: 4, name: "TUG Bancada / Eletros (600VA)", power_w: 600 },
          { point_type: "cooktop", quantity: 1, name: "TUE Cooktop / Forno", power_w: 3000 },
          { point_type: "microondas", quantity: 1, name: "TUE Micro-ondas", power_w: 1400 },
        ],
      },
      {
        name: "Quarto Principal",
        area: 12,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Luminária Teto (100VA)", power_w: 100 },
          { point_type: "tug", quantity: 3, name: "TUG Tomada Geral", power_w: 100 },
          { point_type: "ar_condicionado", quantity: 1, name: "TUE Ar-condicionado 9000 BTU", power_w: 1200 },
        ],
      },
      {
        name: "Quarto 2",
        area: 10,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Luminária Teto (100VA)", power_w: 100 },
          { point_type: "tug", quantity: 3, name: "TUG Tomada Geral", power_w: 100 },
        ],
      },
      {
        name: "Banheiro Social",
        area: 4,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Luminária Teto (100VA)", power_w: 100 },
          { point_type: "tug", quantity: 1, name: "TUG Lavatório (600VA)", power_w: 600 },
          { point_type: "chuveiro", quantity: 1, name: "TUE Chuveiro Elétrico 220V", power_w: 5500 },
        ],
      },
      {
        name: "Área de Serviço",
        area: 5,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Luminária Teto (100VA)", power_w: 100 },
          { point_type: "tug", quantity: 2, name: "TUG Lavanderia (600VA)", power_w: 600 },
          { point_type: "maquina_lavar", quantity: 1, name: "TUE Máquina de Lavar", power_w: 1500 },
        ],
      },
    ],
  },
  {
    key: "casa_3q",
    title: "Casa 3 Quartos com Suíte (~100m²)",
    description: "Salas, Suíte, 2 Quartos, Banheiro Social, Cozinha, Varanda e Garagem",
    rooms: [
      {
        name: "Sala de Estar",
        area: 20,
        points: [
          { point_type: "iluminacao", quantity: 2, name: "Painel LED / Plafon", power_w: 100 },
          { point_type: "tug", quantity: 5, name: "TUG TV e Som", power_w: 100 },
          { point_type: "ar_condicionado", quantity: 1, name: "TUE Ar-condicionado 12000 BTU", power_w: 1600 },
        ],
      },
      {
        name: "Cozinha",
        area: 12,
        points: [
          { point_type: "iluminacao", quantity: 2, name: "Painel LED Teto", power_w: 100 },
          { point_type: "tug", quantity: 5, name: "TUG Bancada (600VA)", power_w: 600 },
          { point_type: "cooktop", quantity: 1, name: "TUE Cooktop Indução", power_w: 4000 },
          { point_type: "forno", quantity: 1, name: "TUE Forno Elétrico", power_w: 2500 },
        ],
      },
      {
        name: "Suíte Casal",
        area: 15,
        points: [
          { point_type: "iluminacao", quantity: 2, name: "Luz Central + Spots", power_w: 100 },
          { point_type: "tug", quantity: 4, name: "TUG Cabeceira / Geral", power_w: 100 },
          { point_type: "ar_condicionado", quantity: 1, name: "TUE Ar-condicionado 12000 BTU", power_w: 1600 },
        ],
      },
      {
        name: "Banheiro Suíte",
        area: 4.5,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Plafon LED", power_w: 100 },
          { point_type: "tug", quantity: 1, name: "TUG Espelho (600VA)", power_w: 600 },
          { point_type: "chuveiro", quantity: 1, name: "TUE Chuveiro Turbo 220V", power_w: 6800 },
        ],
      },
      {
        name: "Quarto 2",
        area: 12,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Luminária Teto", power_w: 100 },
          { point_type: "tug", quantity: 3, name: "TUG Tomada Geral", power_w: 100 },
          { point_type: "ar_condicionado", quantity: 1, name: "TUE Ar-condicionado 9000 BTU", power_w: 1200 },
        ],
      },
      {
        name: "Quarto 3 / Escritório",
        area: 10,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Luminária Teto", power_w: 100 },
          { point_type: "tug", quantity: 4, name: "TUG Computador / Desk", power_w: 100 },
        ],
      },
      {
        name: "Banheiro Social",
        area: 4,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Plafon LED", power_w: 100 },
          { point_type: "tug", quantity: 1, name: "TUG Lavatório (600VA)", power_w: 600 },
          { point_type: "chuveiro", quantity: 1, name: "TUE Chuveiro 220V", power_w: 5500 },
        ],
      },
      {
        name: "Garagem / Varanda",
        area: 22,
        points: [
          { point_type: "iluminacao", quantity: 2, name: "Refletor / Arandela LED", power_w: 100 },
          { point_type: "tug", quantity: 2, name: "TUG Externa (IP44)", power_w: 100 },
          { point_type: "portao", quantity: 1, name: "TUE Portão Eletrônico", power_w: 400 },
        ],
      },
    ],
  },
  {
    key: "kitnet",
    title: "Kitnet / Studio (~30m²)",
    description: "Ambiente integrado, Banheiro e Cozinha compacta",
    rooms: [
      {
        name: "Ambiente Integrado (Quarto/Sala)",
        area: 20,
        points: [
          { point_type: "iluminacao", quantity: 2, name: "Painel LED Teto", power_w: 100 },
          { point_type: "tug", quantity: 5, name: "TUGs Gerais", power_w: 100 },
          { point_type: "ar_condicionado", quantity: 1, name: "TUE Ar-condicionado 9000 BTU", power_w: 1200 },
        ],
      },
      {
        name: "Cozinha Compacta",
        area: 6,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Plafon LED", power_w: 100 },
          { point_type: "tug", quantity: 3, name: "TUG Bancada (600VA)", power_w: 600 },
          { point_type: "cooktop", quantity: 1, name: "TUE Cooktop / Geladeira", power_w: 2000 },
        ],
      },
      {
        name: "Banheiro",
        area: 3.5,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Luminária Teto", power_w: 100 },
          { point_type: "tug", quantity: 1, name: "TUG Lavatório", power_w: 600 },
          { point_type: "chuveiro", quantity: 1, name: "TUE Chuveiro 220V", power_w: 5500 },
        ],
      },
    ],
  },
  {
    key: "comercial",
    title: "Sala Comercial / Escritório (~50m²)",
    description: "Recepção, Sala de Atendimento, Banheiro e Copa",
    rooms: [
      {
        name: "Recepção / Espera",
        area: 15,
        points: [
          { point_type: "iluminacao", quantity: 2, name: "Painel LED Embutir", power_w: 100 },
          { point_type: "tug", quantity: 4, name: "TUG Balcão / TV", power_w: 100 },
        ],
      },
      {
        name: "Sala Principal / Workstation",
        area: 25,
        points: [
          { point_type: "iluminacao", quantity: 4, name: "Painéis LED 60x60 (500 lux)", power_w: 100 },
          { point_type: "tug", quantity: 8, name: "TUG Estações de Trabalho", power_w: 100 },
          { point_type: "ar_condicionado", quantity: 1, name: "TUE Ar Split Commercial 18000 BTU", power_w: 2200 },
        ],
      },
      {
        name: "Copa / Café",
        area: 6,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Plafon LED", power_w: 100 },
          { point_type: "tug", quantity: 3, name: "TUG Cafeteira/Micro-ondas (600VA)", power_w: 600 },
        ],
      },
      {
        name: "Banheiro",
        area: 4,
        points: [
          { point_type: "iluminacao", quantity: 1, name: "Plafon LED", power_w: 100 },
          { point_type: "tug", quantity: 1, name: "TUG Secador de Mãos / Espelho", power_w: 600 },
        ],
      },
    ],
  },
];

export async function applyPresetToProject(projectId: string, presetKey: ProjectPresetKey) {
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp.user;
  if (!user) throw new Error("Sessão expirada.");

  const preset = PROJECT_PRESETS.find((p) => p.key === presetKey);
  if (!preset) throw new Error("Modelo não encontrado.");

  for (const r of preset.rooms) {
    const { data: room, error: rErr } = await supabase
      .from("rooms")
      .insert({
        project_id: projectId,
        user_id: user.id,
        name: r.name,
        area: r.area,
      })
      .select("id")
      .single();

    if (rErr || !room) continue;

    const pointRows = r.points.map((pt) => ({
      project_id: projectId,
      room_id: room.id,
      user_id: user.id,
      point_type: pt.point_type,
      name: pt.name,
      quantity: pt.quantity,
      power_w: pt.power_w,
    }));

    if (pointRows.length > 0) {
      await supabase.from("electrical_points").insert(pointRows);
    }
  }

  await supabase.from("project_history").insert({
    user_id: user.id,
    project_id: projectId,
    action: "modelo_aplicado",
    details: `Modelo pronto "${preset.title}" aplicado com ${preset.rooms.length} ambientes.`,
  });
}