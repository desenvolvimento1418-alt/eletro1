import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { generatePdfDocument, pdfFileNames } from "@/lib/pdf/pdf-service";
import { buildServiceOrderHTML } from "@/lib/service-order-pdf";
import { categoryMeta } from "@/lib/photo-categories";
import type { ServiceOrderRow } from "@/hooks/useServiceOrders";

const supabase = supabaseClient as any;

interface Props {
  order: ServiceOrderRow;
  items: any[];
  rooms: any[];
  points: any[];
}

/** Exportação da OS em PDF, com seleção das fotos que entram no documento. */
export function ServiceOrderExportDialog({ order, items, rooms, points }: Props) {
  const [open, setOpen] = useState(false);
  const [unchecked, setUnchecked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["profile-os"],
    queryFn: async () => (await supabase.from("profiles").select("*").maybeSingle()).data,
  });

  const { data: photos = [] } = useQuery({
    queryKey: ["os-photos", order.id, order.project_id, order.budget_id],
    queryFn: async () => {
      const filters = [
        order.project_id ? `project_id.eq.${order.project_id}` : null,
        order.budget_id ? `budget_id.eq.${order.budget_id}` : null,
      ].filter(Boolean);
      if (!filters.length) return [];
      const { data } = await supabase
        .from("project_photos")
        .select("id, photo_url, caption, category, room_name, created_at")
        .or(filters.join(","))
        .order("created_at");
      return (data ?? []) as any[];
    },
  });

  const selected = useMemo(() => photos.filter((p) => !unchecked[p.id]), [photos, unchecked]);

  const handleExport = async () => {
    setBusy(true);
    try {
      const html = buildServiceOrderHTML({
        order,
        profile,
        items,
        rooms,
        points,
        photos: selected.map((p) => ({
          photo_url: p.photo_url,
          caption: p.caption,
          category: categoryMeta(p.category).label,
          room_name: p.room_name,
        })),
      });
      await generatePdfDocument({
        html,
        fileName: pdfFileNames.serviceOrder(order.os_number, (order as any).client?.name),
        title: `Ordem de Serviço ${order.os_number}`,
      });
      setOpen(false);
    } catch {
      // erro já reportado pelo serviço de PDF
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <FileDown className="mr-2 h-4 w-4" /> Exportar PDF
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Exportar {order.os_number}</DialogTitle>
            <DialogDescription>
              Selecione as fotos que devem aparecer no PDF. Dados do cliente, levantamento, materiais, serviços,
              checklist e assinaturas são incluídos automaticamente.
            </DialogDescription>
          </DialogHeader>

          {photos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma foto vinculada a esta obra.</p>
          ) : (
            <div className="grid max-h-[45vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
              {photos.map((p) => (
                <label key={p.id} className="cursor-pointer space-y-1 rounded-md border p-2 text-xs">
                  <img src={p.photo_url} alt={p.caption || "Foto da obra"} className="h-24 w-full rounded object-cover" />
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={!unchecked[p.id]}
                      onCheckedChange={(v) => setUnchecked((s) => ({ ...s, [p.id]: !v }))}
                    />
                    <span className="truncate">{p.caption || categoryMeta(p.category).label}</span>
                  </div>
                </label>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleExport} disabled={busy}>
              <FileDown className="mr-2 h-4 w-4" /> {busy ? "Gerando..." : "Baixar PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
