export const brl = (n: number | null | undefined) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(n ?? 0));

export const num = (n: number | string | null | undefined, d = 2) =>
  Number(n ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

export const dateBR = (v: string | Date | null | undefined) => {
  if (!v) return "";
  const d = typeof v === "string" ? new Date(v) : v;
  return d.toLocaleDateString("pt-BR");
};

export const STATUS_LABELS: Record<string, string> = {
  rascunho: "Rascunho",
  em_elaboracao: "Em elaboração",
  levantamento: "Levantamento",
  dimensionamento: "Dimensionamento",
  orcamento: "Orçamento",
  enviado: "Enviado ao cliente",
  visualizado: "Visualizado pelo cliente",
  em_negociacao: "Em negociação",
  revisao_solicitada: "Revisão solicitada",
  pendente: "Pendente de aprovação",
  aprovado: "Aprovado",
  assinado: "Assinado",
  recusado: "Reprovado",
  reprovado: "Reprovado",
  expirado: "Expirado",
  em_execucao: "Em execução",
  finalizado: "Finalizado",
  concluido: "Concluído",
  cancelado: "Cancelado",
};


export const PROPERTY_TYPES = [
  { value: "residencial", label: "Residencial" },
  { value: "comercial", label: "Comercial" },
  { value: "industrial", label: "Industrial" },
  { value: "condominio", label: "Condomínio" },
  { value: "area_externa", label: "Área externa" },
  { value: "outro", label: "Outro" },
];

export const POINT_TYPES = [
  { value: "iluminacao", label: "Iluminação" },
  { value: "luminaria", label: "Luminária" },
  { value: "spot", label: "Spot / LED" },
  { value: "interruptor_simples", label: "Interruptor simples" },
  { value: "interruptor_paralelo", label: "Interruptor paralelo" },
  { value: "tug", label: "Tomada simples (1 módulo)" },
  { value: "tomada_dupla", label: "Tomada dupla (2 módulos)" },
  { value: "tomada_tripla", label: "Tomada tripla (3 módulos)" },
  { value: "tomada_quadrupla", label: "Tomada quádrupla (4 módulos)" },
  { value: "tue", label: "TUE (tomada específica)" },
  { value: "chuveiro", label: "Chuveiro" },
  { value: "forno", label: "Forno" },
  { value: "cooktop", label: "Cooktop" },
  { value: "microondas", label: "Micro-ondas" },
  { value: "ar_condicionado", label: "Ar-condicionado" },
  { value: "maquina_lavar", label: "Máquina de lavar" },
  { value: "aquecedor", label: "Aquecedor" },
  { value: "portao", label: "Portão" },
  { value: "motor", label: "Motor / Bomba" },
  { value: "outro", label: "Outro" },
];

export function getOutletModuleMultiplier(pointType: string): number {
  switch (pointType) {
    case "tug":
    case "tomada_simples":
      return 1;
    case "tomada_dupla":
      return 2;
    case "tomada_tripla":
      return 3;
    case "tomada_quadrupla":
      return 4;
    default:
      return 1;
  }
}
export const dateTimeBR = (v: string | Date | null | undefined) => {
  if (!v) return "";
  const d = typeof v === "string" ? new Date(v) : v;
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
