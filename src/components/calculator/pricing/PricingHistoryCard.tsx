import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { History, Trash2, Check } from "lucide-react";
import { toast } from "sonner";
import { brl, dateBR } from "@/lib/format";
import { PricingCalculation, deletePricingCalculation, updateFinalPrice } from "@/lib/pricing";

export function PricingHistoryCard({
  items,
  onRefresh,
}: {
  items: PricingCalculation[];
  onRefresh: () => void;
}) {
  const [edits, setEdits] = useState<Record<string, string>>({});

  const saveFinal = async (id: string) => {
    const v = Number(edits[id]);
    if (!Number.isFinite(v)) return;
    try {
      await updateFinalPrice(id, v);
      toast.success("Valor final registrado.");
      onRefresh();
    } catch {
      toast.error("Erro ao salvar valor final.");
    }
  };

  const remove = async (id: string) => {
    await deletePricingCalculation(id);
    onRefresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <History className="h-5 w-5 text-primary" /> Histórico de Cálculos
        </CardTitle>
        <CardDescription>
          Compare o valor sugerido com o valor realmente cobrado para melhorar suas estimativas
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground p-4">Nenhum cálculo salvo ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-muted border-b uppercase font-bold text-muted-foreground">
                  <th className="py-2.5 px-3 text-left">Data</th>
                  <th className="py-2.5 px-3 text-left">Serviço</th>
                  <th className="py-2.5 px-3 text-right">Tempo</th>
                  <th className="py-2.5 px-3 text-right">Hora</th>
                  <th className="py-2.5 px-3 text-right">Sugerido</th>
                  <th className="py-2.5 px-3 text-right">Valor cobrado</th>
                  <th className="py-2.5 px-3" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((it) => (
                  <tr key={it.id} className="hover:bg-muted/20">
                    <td className="py-2 px-3 whitespace-nowrap">{dateBR(it.created_at)}</td>
                    <td className="py-2 px-3 font-medium">{it.service_name}</td>
                    <td className="py-2 px-3 text-right">{it.estimated_hours}h</td>
                    <td className="py-2 px-3 text-right">{brl(it.hourly_rate)}</td>
                    <td className="py-2 px-3 text-right font-bold text-primary">
                      {brl(it.suggested_price)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {it.final_price != null ? (
                        <span className="font-semibold">{brl(it.final_price)}</span>
                      ) : (
                        <div className="flex gap-1 justify-end">
                          <Input
                            type="number"
                            className="h-7 w-24 text-xs"
                            value={edits[it.id] ?? ""}
                            onChange={(e) =>
                              setEdits((p) => ({ ...p, [it.id]: e.target.value }))
                            }
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => saveFinal(it.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => remove(it.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
