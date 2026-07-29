import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_MATERIALS, DEFAULT_SERVICES } from "@/lib/catalog-defaults";

export interface CatalogOption {
  id: string;
  name: string;
  unit: string;
  price: number;
  category?: string | null;
  description?: string | null;
  brand?: string | null;
}

function normalize(rows: any[] | null | undefined): CatalogOption[] {
  return (rows ?? []).map((r) => ({
    id: String(r.id),
    name: String(r.name ?? ""),
    unit: String(r.unit ?? "un"),
    price: Number(r.price) || 0,
    category: r.category ?? null,
    description: r.description ?? null,
    brand: r.brand ?? null,
  }));
}

/**
 * Catálogo de serviços/materiais do sistema (mesma base usada no orçamento).
 * Se o usuário ainda não cadastrou nada, usamos a tabela padrão do sistema
 * para não bloquear o uso no campo.
 */
export function useCatalogPicker() {
  const services = useQuery({
    queryKey: ["catalog-picker-services"],
    staleTime: 60_000,
    queryFn: async (): Promise<CatalogOption[]> => {
      const { data } = await supabase
        .from("services")
        .select("*")
        .order("name");
      const rows = normalize(data);
      if (rows.length > 0) return rows;
      return DEFAULT_SERVICES.map((s, i) => ({
        id: `default-svc-${i}`,
        name: s.name,
        unit: s.unit,
        price: s.price,
        category: s.category,
      }));
    },
  });

  const materials = useQuery({
    queryKey: ["catalog-picker-materials"],
    staleTime: 60_000,
    queryFn: async (): Promise<CatalogOption[]> => {
      const { data } = await supabase
        .from("materials")
        .select("*")
        .order("name");
      const rows = normalize(data);
      if (rows.length > 0) return rows;
      return DEFAULT_MATERIALS.map((m, i) => ({
        id: `default-mat-${i}`,
        name: m.name,
        unit: m.unit,
        price: m.price,
        category: m.category,
        brand: m.brand,
      }));
    },
  });

  return { services, materials };
}
