export type PhotoCategory =
  | "antes"
  | "durante"
  | "depois"
  | "quadro"
  | "entrada"
  | "ambiente"
  | "problema"
  | "vistoria";

export interface PhotoCategoryMeta {
  key: PhotoCategory;
  label: string;
  emoji: string;
  bg: string;
}

export const PHOTO_CATEGORIES: PhotoCategoryMeta[] = [
  { key: "antes", label: "Antes da obra", emoji: "📷", bg: "bg-amber-100 text-amber-800 border-amber-300" },
  { key: "durante", label: "Durante a execução", emoji: "🛠️", bg: "bg-blue-100 text-blue-800 border-blue-300" },
  { key: "depois", label: "Depois da obra", emoji: "✅", bg: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  { key: "quadro", label: "Quadro elétrico", emoji: "🔌", bg: "bg-indigo-100 text-indigo-800 border-indigo-300" },
  { key: "entrada", label: "Entrada de energia", emoji: "⚡", bg: "bg-cyan-100 text-cyan-800 border-cyan-300" },
  { key: "ambiente", label: "Ambientes", emoji: "🏠", bg: "bg-slate-100 text-slate-800 border-slate-300" },
  { key: "problema", label: "Inconsistências encontradas", emoji: "⚠️", bg: "bg-red-100 text-red-800 border-red-300" },
  { key: "vistoria", label: "Vistoria técnica", emoji: "📋", bg: "bg-purple-100 text-purple-800 border-purple-300" },
];

export const CATEGORY_MAP: Record<string, PhotoCategoryMeta> = Object.fromEntries(
  PHOTO_CATEGORIES.map((c) => [c.key, c])
);

export function categoryMeta(key?: string | null): PhotoCategoryMeta {
  return (key && CATEGORY_MAP[key]) || PHOTO_CATEGORIES[0];
}

export const STEP_LABELS: Record<string, string> = {
  campo: "Modo Campo / Levantamento",
  levantamento: "Levantamento",
  checklist: "Checklist",
  vistoria: "Checklist de Vistoria",
  execucao: "Diário de Campo / Execução",
  general: "Geral",
};

export function stepLabel(key?: string | null): string {
  if (!key) return "Geral";
  return STEP_LABELS[key] || key;
}

export interface WorkPhoto {
  id: string;
  user_id: string;
  project_id?: string | null;
  client_id?: string | null;
  budget_id?: string | null;
  room_id?: string | null;
  room_name?: string | null;
  step_key?: string | null;
  category: string;
  photo_url: string;
  storage_path?: string | null;
  caption?: string | null;
  draft_key?: string | null;
  created_at: string;
}
