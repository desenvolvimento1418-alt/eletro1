import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Search, Plus, ArrowLeft, Loader2 } from "lucide-react";
import { brl } from "@/lib/format";
import { useCatalogPicker, CatalogOption } from "@/hooks/useCatalogPicker";
import { ManualItem, ManualItemKind, makeManualItem } from "@/lib/takeoff/manual-adjustments";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: ManualItemKind;
  onConfirm: (item: ManualItem) => void;
}

type Stage = "list" | "form";

export function CatalogItemPickerDialog({ open, onOpenChange, kind, onConfirm }: Props) {
  const { services, materials } = useCatalogPicker();
  const query = kind === "service" ? services : materials;

  const [stage, setStage] = useState<Stage>("list");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<ManualItem>(() => makeManualItem(kind));

  const options = useMemo(() => {
    const list = query.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (o) =>
        o.name.toLowerCase().includes(term) ||
        (o.category ?? "").toLowerCase().includes(term)
    );
  }, [query.data, search]);

  const reset = () => {
    setStage("list");
    setSearch("");
    setDraft(makeManualItem(kind));
  };

  const close = () => {
    onOpenChange(false);
    setTimeout(reset, 200);
  };

  const pickCatalog = (o: CatalogOption) => {
    setDraft({
      ...makeManualItem(kind),
      description: o.name,
      unit: o.unit || (kind === "service" ? "serv" : "un"),
      unitPrice: o.price,
      category: o.category || (kind === "service" ? "Mão de obra" : "Diversos"),
      details: [o.description, o.brand].filter(Boolean).join(" · ") || undefined,
      catalogId: o.id,
    });
    setStage("form");
  };

  const startCustom = () => {
    setDraft({ ...makeManualItem(kind), description: "" });
    setStage("form");
  };

  const confirm = () => {
    if (!draft.description.trim()) return;
    onConfirm({ ...draft, description: draft.description.trim() });
    close();
  };

  const isCatalog = Boolean(draft.catalogId);
  const noun = kind === "service" ? "serviço" : "material";

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">
            {stage === "list"
              ? `Adicionar ${noun}`
              : isCatalog
              ? `Ajustar ${noun} do cadastro`
              : `Criar ${noun} personalizado`}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {stage === "list"
              ? `Selecione um ${noun} já cadastrado no sistema ou crie um personalizado.`
              : "Confira e ajuste quantidade, valor e observação antes de incluir."}
          </DialogDescription>
        </DialogHeader>

        {stage === "list" ? (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Buscar ${noun}...`}
                className="pl-9 h-10"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={startCustom}
              className="w-full h-11 gap-2 border-dashed font-bold"
            >
              <Plus className="h-4 w-4" /> Criar {noun} personalizado
            </Button>

            <div className="rounded-xl border divide-y max-h-[46vh] overflow-y-auto">
              {query.isLoading ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Carregando cadastro...
                </div>
              ) : options.length === 0 ? (
                <div className="py-6 text-center text-xs italic text-muted-foreground">
                  Nenhum {noun} encontrado no cadastro.
                </div>
              ) : (
                options.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => pickCatalog(o)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left hover:bg-muted/50"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-tight">{o.name}</span>
                      {o.category && (
                        <span className="block text-[11px] text-muted-foreground">{o.category}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-bold">{brl(o.price)}</span>
                      <span className="block text-[10px] uppercase text-muted-foreground">
                        /{o.unit}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Nome do {noun}</Label>
              <Input
                autoFocus={!isCatalog}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder={kind === "service" ? "Ex.: Instalação de tomada" : "Ex.: Cabo 2,5mm²"}
                className="h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Descrição / informações adicionais</Label>
              <Textarea
                value={draft.details ?? ""}
                onChange={(e) => setDraft({ ...draft, details: e.target.value })}
                rows={2}
                placeholder="Detalhes do serviço, escopo, condições..."
                className="text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Qtd</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.quantity}
                  onChange={(e) =>
                    setDraft({ ...draft, quantity: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Unidade</Label>
                <Input
                  value={draft.unit}
                  onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">
                  {kind === "service" ? "Mão de obra" : "Valor un."}
                </Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.unitPrice}
                  onChange={(e) =>
                    setDraft({ ...draft, unitPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Observações</Label>
              <Textarea
                value={draft.notes ?? ""}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                rows={2}
                placeholder="Observação que aparecerá na memória de cálculo"
                className="text-sm"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border bg-muted/30 px-3 py-2">
              <span className="text-xs font-bold uppercase text-muted-foreground">Total</span>
              <span className="text-sm font-black">
                {brl(Math.round(draft.quantity * draft.unitPrice * 100) / 100)}
              </span>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStage("list")}
                className="h-11 gap-2"
              >
                <ArrowLeft className="h-4 w-4" /> Voltar
              </Button>
              <Button
                type="button"
                onClick={confirm}
                disabled={!draft.description.trim()}
                className="h-11 flex-1 font-bold"
              >
                Adicionar ao orçamento
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
