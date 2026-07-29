import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Wrench, Package, History, RotateCcw, Pencil } from "lucide-react";
import { brl } from "@/lib/format";
import { TakeoffItem } from "@/lib/takeoff/takeoff-types";
import { CatalogItemPickerDialog } from "./CatalogItemPickerDialog";
import {
  ManualAdjustments,
  ManualItem,
  ManualItemKind,
  MANUAL_ACTION_LABELS,
  EMPTY_MANUAL,
  applyManualAdjustments,
  itemKey,
  makeHistoryEvent,
  pushHistory,
  sanitizeManualAdjustments,
} from "@/lib/takeoff/manual-adjustments";


interface Props {
  /** Itens automáticos, ANTES da aplicação dos ajustes manuais. */
  autoItems: TakeoffItem[];
  manual: ManualAdjustments | null | undefined;
  onChange: (manual: ManualAdjustments) => void;
  /** Exibe colunas de preço (valor unitário / total). */
  showPrices?: boolean;
}

export function ManualTakeoffEditor({
  autoItems,
  manual,
  onChange,
  showPrices = true,
}: Props) {
  const m = sanitizeManualAdjustments(manual ?? EMPTY_MANUAL);
  const [showHistory, setShowHistory] = useState(false);
  const [pickerKind, setPickerKind] = useState<ManualItemKind | null>(null);


  const finalItems = applyManualAdjustments(autoItems, m);
  const services = finalItems.filter((i) => i.kind === "service");
  const materials = finalItems.filter((i) => i.kind === "material");

  const removedKeys = Object.entries(m.overrides)
    .filter(([, v]) => v.removed)
    .map(([k]) => k);

  const patchAuto = (item: TakeoffItem, patch: Record<string, any>) => {
    const key = itemKey(item);
    const next: ManualAdjustments = {
      ...m,
      overrides: { ...m.overrides, [key]: { ...m.overrides[key], ...patch } },
      history: pushHistory(
        m,
        makeHistoryEvent(
          patch.removed ? "removed" : "edited",
          item.kind,
          item.description,
          patch.removed
            ? undefined
            : Object.entries(patch)
                .map(([k, v]) => `${k}: ${v}`)
                .join(", ")
        )
      ),
    };
    onChange(next);
  };

  const restoreAuto = (key: string, kind: ManualItemKind, description: string) => {
    const overrides = { ...m.overrides };
    delete overrides[key];
    onChange({
      ...m,
      overrides,
      history: pushHistory(m, makeHistoryEvent("restored", kind, description)),
    });
  };

  const patchManual = (id: string, patch: Record<string, any>) => {
    onChange({
      ...m,
      added: m.added.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  };

  const addManual = (item: ManualItem) => {
    onChange({
      ...m,
      added: [...m.added, item],
      history: pushHistory(
        m,
        makeHistoryEvent(
          "added",
          item.kind,
          item.description,
          item.catalogId ? "Selecionado do cadastro do sistema" : "Item personalizado"
        )
      ),
    });
  };


  const removeManual = (id: string) => {
    const target = m.added.find((a) => a.id === id);
    onChange({
      ...m,
      added: m.added.filter((a) => a.id !== id),
      history: target
        ? pushHistory(m, makeHistoryEvent("removed", target.kind, target.description))
        : m.history,
    });
  };

  const renderRows = (list: TakeoffItem[], kind: ManualItemKind) =>
    list.map((it, idx) => {
      const isManual = it.origin === "manual";
      const key = itemKey({ kind: it.kind, description: it.description });
      return (
        <tr key={`${kind}-${it.manualId ?? it.description}-${idx}`} className="hover:bg-muted/30">
          <td className="py-2 px-3 font-semibold text-foreground">
            {isManual ? (
              <Input
                value={it.description}
                onChange={(e) => patchManual(it.manualId!, { description: e.target.value })}
                className="h-8 text-xs"
              />
            ) : (
              <>
                {it.description}
                {it.edited && (
                  <span className="ml-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-amber-600">
                    <Pencil className="h-2.5 w-2.5" /> alterado
                  </span>
                )}
              </>
            )}
            {isManual && (
              <>
                <span className="mt-0.5 block text-[10px] font-bold uppercase text-primary">
                  {m.added.find((a) => a.id === it.manualId)?.catalogId
                    ? "Do cadastro do sistema"
                    : "Serviço personalizado"}
                </span>
                <Input
                  value={m.added.find((a) => a.id === it.manualId)?.notes ?? ""}
                  onChange={(e) => patchManual(it.manualId!, { notes: e.target.value })}
                  placeholder="Observação"
                  className="mt-1 h-7 text-[11px]"
                />
              </>
            )}
          </td>

          <td className="py-2 px-2 text-center">
            <Input
              type="number"
              step="0.01"
              min={0}
              value={it.quantity}
              onChange={(e) => {
                const quantity = Math.max(0, Number(e.target.value) || 0);
                isManual
                  ? patchManual(it.manualId!, { quantity })
                  : patchAuto(it, { quantity });
              }}
              className="h-8 w-20 text-center text-xs mx-auto"
            />
          </td>
          <td className="py-2 px-2 text-center">
            <Input
              value={it.unit}
              onChange={(e) =>
                isManual
                  ? patchManual(it.manualId!, { unit: e.target.value })
                  : patchAuto(it, { unit: e.target.value })
              }
              className="h-8 w-16 text-center text-xs mx-auto"
            />
          </td>
          {showPrices && (
            <td className="py-2 px-2 text-right">
              <Input
                type="number"
                step="0.01"
                min={0}
                value={it.unitPrice}
                onChange={(e) => {
                  const unitPrice = Math.max(0, Number(e.target.value) || 0);
                  isManual
                    ? patchManual(it.manualId!, { unitPrice })
                    : patchAuto(it, { unitPrice });
                }}
                className="h-8 w-24 text-right text-xs ml-auto"
              />
            </td>
          )}
          {showPrices && (
            <td className="py-2 px-2 text-right font-bold whitespace-nowrap">
              {brl(it.totalPrice)}
            </td>
          )}
          <td className="py-2 px-2 text-right">
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              aria-label="Excluir item"
              onClick={() =>
                isManual ? removeManual(it.manualId!) : patchAuto(it, { removed: true })
              }
            >
              <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
            </Button>
          </td>
        </tr>
      );
    });

  const colSpan = showPrices ? 6 : 4;

  const section = (
    title: string,
    icon: React.ReactNode,
    list: TakeoffItem[],
    kind: ManualItemKind,
    total: number,
    accent: string
  ) => (
    <div className="space-y-2">
      <div className="flex justify-between items-center px-1">
        <span className={`text-xs font-black uppercase flex items-center gap-1.5 ${accent}`}>
          {icon} {title}
        </span>
        {showPrices && (
          <span className="text-[11px] font-bold text-muted-foreground">{brl(total)}</span>
        )}
      </div>
      <div className="overflow-x-auto border rounded-xl">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-muted/60 text-muted-foreground font-bold uppercase border-b">
              <th className="py-2.5 px-3">{kind === "service" ? "Serviço" : "Material / Insumo"}</th>
              <th className="py-2.5 px-2 text-center">Qtd</th>
              <th className="py-2.5 px-2 text-center">Un.</th>
              {showPrices && <th className="py-2.5 px-2 text-right">Valor Un.</th>}
              {showPrices && <th className="py-2.5 px-2 text-right">Total</th>}
              <th className="py-2.5 px-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="py-3 px-3 text-center text-muted-foreground italic">
                  Nenhum item. Adicione manualmente abaixo.
                </td>
              </tr>
            ) : (
              renderRows(list, kind)
            )}
          </tbody>
        </table>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={() => setPickerKind(kind)}
        className="w-full h-10 text-xs font-bold gap-2 border-dashed"
      >
        <Plus className="h-3.5 w-3.5" />
        {kind === "service" ? "Adicionar Serviço" : "Adicionar Material"}
      </Button>

    </div>
  );

  const servicesTotal = services.reduce((s, i) => s + i.totalPrice, 0);
  const materialsTotal = materials.reduce((s, i) => s + i.totalPrice, 0);

  return (
    <Card>
      <CardHeader className="pb-3 border-b bg-muted/20">
        <CardTitle className="text-base font-bold">Ajuste Manual de Serviços e Materiais</CardTitle>
        <CardDescription className="text-xs">
          O sistema sugere automaticamente com base no levantamento, mas você decide o que será
          cobrado: edite quantidades, unidades e valores, exclua ou adicione itens.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 space-y-5">
        {section(
          "Serviços Executados",
          <Wrench className="h-3.5 w-3.5" />,
          services,
          "service",
          servicesTotal,
          "text-primary"
        )}

        {section(
          "Materiais",
          <Package className="h-3.5 w-3.5" />,
          materials,
          "material",
          materialsTotal,
          "text-amber-700"
        )}

        {removedKeys.length > 0 && (
          <div className="rounded-xl border border-dashed p-3 space-y-2">
            <span className="text-[11px] font-black uppercase text-muted-foreground">
              Itens removidos ({removedKeys.length})
            </span>
            <ul className="space-y-1">
              {removedKeys.map((k) => {
                const [kind, ...rest] = k.split("::");
                const desc = rest.join("::");
                return (
                  <li key={k} className="flex items-center justify-between gap-2 text-xs">
                    <span className="line-through text-muted-foreground truncate">{desc}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-[11px] gap-1 shrink-0"
                      onClick={() => restoreAuto(k, kind as ManualItemKind, desc)}
                    >
                      <RotateCcw className="h-3 w-3" /> Restaurar
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="rounded-xl border">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold"
          >
            <span className="flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" /> Histórico de alterações manuais
            </span>
            <span className="text-muted-foreground">{m.history.length}</span>
          </button>
          {showHistory && (
            <ul className="border-t divide-y max-h-64 overflow-y-auto">
              {m.history.length === 0 ? (
                <li className="px-3 py-2 text-xs text-muted-foreground italic">
                  Nenhuma alteração manual registrada.
                </li>
              ) : (
                m.history.map((h) => (
                  <li key={h.id} className="px-3 py-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold">
                        {MANUAL_ACTION_LABELS[h.action]} · {h.description}
                      </span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {new Date(h.at).toLocaleString("pt-BR")}
                      </span>
                    </div>
                    {h.detail && (
                      <div className="text-[11px] text-muted-foreground">{h.detail}</div>
                    )}
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        <CatalogItemPickerDialog
          key={pickerKind ?? "none"}
          open={pickerKind !== null}

          onOpenChange={(v) => !v && setPickerKind(null)}
          kind={pickerKind ?? "service"}
          onConfirm={(item) => {
            addManual(item);
            setPickerKind(null);
          }}
        />
      </CardContent>
    </Card>
  );
}

