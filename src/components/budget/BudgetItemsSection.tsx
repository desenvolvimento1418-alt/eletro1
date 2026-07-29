import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2 } from "lucide-react";
import { brl } from "@/lib/format";
import { SupplyMode } from "@/lib/supply-mode";
import { shouldShowMaterialPrice } from "@/lib/document-pricing-rules";

interface BudgetItemsSectionProps {
  title: string;
  items: any[];
  locked: boolean;
  onUpdate: (itemId: string, patch: any) => void;
  onDelete: (itemId: string) => void;
  onAdd: () => void;
  supplyMode?: SupplyMode;
  isMaterial?: boolean;
}

export function BudgetItemsSection({
  title,
  items,
  locked,
  onUpdate,
  onDelete,
  onAdd,
  supplyMode = "electrician",
  isMaterial = false,
}: BudgetItemsSectionProps) {
  const clientSuppliedAll = isMaterial && supplyMode === "client";
  const showSuppliedBy = isMaterial;

  const isClientItem = (it: any) =>
    clientSuppliedAll || (isMaterial && (it.supplied_by ?? "electrician") === "client");

  const total = items.reduce(
    (s, x) => s + (isClientItem(x) ? 0 : Number(x.total || 0)),
    0
  );

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 py-3">
        <CardTitle className="text-base flex items-center gap-2">
          <span>{title}</span>
          <span className="text-sm font-normal text-muted-foreground">
            · {clientSuppliedAll ? "Fornecidos por conta do cliente (R$ 0,00)" : brl(total)}
          </span>
        </CardTitle>
        {!locked && (
          <Button size="sm" variant="outline" onClick={onAdd} className="no-print">
            <Plus className="h-3 w-3" /> Adicionar
          </Button>
        )}
      </CardHeader>
      <CardContent className="pt-0">
        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground">—</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="text-left py-2">Descrição</th>
                  <th className="text-right w-20">Qtd</th>
                  <th className="text-right w-16">Un</th>
                  {showSuppliedBy && <th className="text-center w-36 no-print">Fornecimento</th>}
                  <th className="text-right w-28">Preço Un.</th>
                  <th className="text-right w-28">Total</th>
                  <th className="w-8 no-print"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => {
                  const clientItem = isClientItem(it);
                  const isMat = it.item_kind === "material";

                  // Apply Central Pricing Rule
                  const showPrice = !isMat || shouldShowMaterialPrice("orcamento", it.supplied_by);

                  return (
                    <tr key={it.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="py-2 pr-2">
                        {it.description}
                        {clientItem && (
                          <span className="ml-2 text-[10px] font-semibold uppercase text-sky-700 bg-sky-100 dark:bg-sky-950 dark:text-sky-300 px-1.5 py-0.5 rounded">
                            Fornecimento por conta do cliente
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-right">
                        {locked ? (
                          it.quantity
                        ) : (
                          <Input
                            type="number"
                            step="0.01"
                            value={it.quantity}
                            onChange={(e) => onUpdate(it.id, { quantity: Number(e.target.value) })}
                            className="h-8 text-right w-20 no-print"
                          />
                        )}
                        <span className="hidden print:inline">{it.quantity}</span>
                      </td>
                      <td className="py-2 text-right text-muted-foreground">{it.unit}</td>

                      {showSuppliedBy && (
                        <td className="py-2 text-center no-print">
                          <select
                            disabled={locked}
                            value={it.supplied_by ?? "electrician"}
                            onChange={(e) => onUpdate(it.id, { supplied_by: e.target.value })}
                            className="h-8 border rounded px-1.5 text-xs bg-background font-medium"
                          >
                            <option value="electrician">Eletricista</option>
                            <option value="client">Cliente</option>
                          </select>
                        </td>
                      )}

                      <td className="py-2 text-right">
                        {!showPrice ? (
                          <span className="text-xs text-muted-foreground italic font-medium">
                            Cliente
                          </span>
                        ) : locked ? (
                          brl(it.unit_price)
                        ) : (
                          <Input
                            type="number"
                            step="0.01"
                            value={it.unit_price}
                            onChange={(e) => onUpdate(it.id, { unit_price: Number(e.target.value) })}
                            className="h-8 text-right w-24 no-print"
                          />
                        )}
                        {showPrice && <span className="hidden print:inline">{brl(it.unit_price)}</span>}
                      </td>

                      <td className="py-2 text-right font-medium">
                        {!showPrice ? (
                          <span className="text-xs text-muted-foreground italic">—</span>
                        ) : (
                          brl(it.total)
                        )}
                      </td>

                      <td className="py-2 no-print">
                        {!locked && (
                          <Button size="icon" variant="ghost" onClick={() => onDelete(it.id)}>
                            <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {clientSuppliedAll && (
          <p className="mt-3 text-xs italic text-muted-foreground border-l-2 border-primary/40 pl-3">
            Os materiais relacionados nesta seção serão fornecidos diretamente pelo cliente e servem como referência técnica para aquisição. Nenhum valor de material está sendo cobrado neste orçamento.
          </p>
        )}
      </CardContent>
    </Card>
  );
}