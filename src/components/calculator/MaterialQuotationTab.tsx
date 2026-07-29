import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Plus, Trash2, ClipboardCheck, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { brl } from "@/lib/format";

interface QuotationItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  supplierAPrice: number;
  supplierBPrice: number;
}

export function MaterialQuotationTab() {
  const [supplierAName, setSupplierAName] = useState("Atacado Elétrico A");
  const [supplierBName, setSupplierBName] = useState("Distribuidora B");
  const [markupPercent, setMarkupPercent] = useState<number>(25);

  const [items, setItems] = useState<QuotationItem[]>([
    {
      id: "1",
      name: "Cabo Flexível 2,5mm² (Rolo 100m)",
      quantity: 2,
      unit: "rolo",
      supplierAPrice: 220.0,
      supplierBPrice: 205.0,
    },
    {
      id: "2",
      name: "Disjuntor DIN Monopolar 20A",
      quantity: 8,
      unit: "un",
      supplierAPrice: 14.5,
      supplierBPrice: 15.9,
    },
    {
      id: "3",
      name: "Quadro de Distribuição 12/16 disjuntores",
      quantity: 1,
      unit: "un",
      supplierAPrice: 85.0,
      supplierBPrice: 92.0,
    },
    {
      id: "4",
      name: "Caixa 4x2 PVC Amarela (Pacote 10un)",
      quantity: 3,
      unit: "pacote",
      supplierAPrice: 22.0,
      supplierBPrice: 20.0,
    },
  ]);

  const [newItem, setNewItem] = useState({
    name: "",
    quantity: 1,
    unit: "un",
    supplierAPrice: 0,
    supplierBPrice: 0,
  });

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name.trim()) {
      toast.error("Informe o nome do item.");
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        ...newItem,
      },
    ]);
    setNewItem({ name: "", quantity: 1, unit: "un", supplierAPrice: 0, supplierBPrice: 0 });
    toast.success("Item adicionado à cotação.");
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const totalSupplierA = items.reduce((sum, it) => sum + it.quantity * it.supplierAPrice, 0);
  const totalSupplierB = items.reduce((sum, it) => sum + it.quantity * it.supplierBPrice, 0);

  const cheapestTotal = Math.min(totalSupplierA, totalSupplierB);
  const bestSupplierName = cheapestTotal === totalSupplierA ? supplierAName : supplierBName;
  const savings = Math.abs(totalSupplierA - totalSupplierB);

  const finalPriceToClient = cheapestTotal * (1 + markupPercent / 100);
  const profitAmount = finalPriceToClient - cheapestTotal;

  const buildSummaryText = () => {
    let txt = "COMPARATIVO DE COTAÇÃO DE MATERIAIS\n\n";
    txt += supplierAName + ": " + brl(totalSupplierA) + "\n";
    txt += supplierBName + ": " + brl(totalSupplierB) + "\n";
    txt += "Melhor opção: " + bestSupplierName + " (Economia de " + brl(savings) + ")\n\n";
    txt += "LISTA DE MATERIAIS:\n";
    items.forEach((it, idx) => {
      txt += (idx + 1) + ". " + it.quantity + "x " + it.unit + " - " + it.name + "\n";
    });
    return txt;
  };

  const copySummary = () => {
    navigator.clipboard.writeText(buildSummaryText());
    toast.success("Cotação copiada para a área de transferência!");
  };

  const sendWhatsapp = () => {
    window.open("https://wa.me/?text=" + encodeURIComponent(buildSummaryText()), "_blank");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" /> Cotador de Materiais & Margem de Lucro
          </CardTitle>
          <CardDescription>
            Compare orçamentos entre 2 fornecedores e calcule a margem de lucro ao repassar materiais para o cliente
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">Fornecedor A</Label>
              <Input
                value={supplierAName}
                onChange={(e) => setSupplierAName(e.target.value)}
                placeholder="Ex.: Loja A"
              />
            </div>
            <div>
              <Label className="text-xs">Fornecedor B</Label>
              <Input
                value={supplierBName}
                onChange={(e) => setSupplierBName(e.target.value)}
                placeholder="Ex.: Distribuidora B"
              />
            </div>
            <div>
              <Label className="text-xs">Sua Margem no Material (%)</Label>
              <Input
                type="number"
                min="0"
                max="200"
                value={markupPercent}
                onChange={(e) => setMarkupPercent(Number(e.target.value))}
              />
            </div>
          </div>

          <form onSubmit={addItem} className="p-3 bg-muted/40 rounded-lg border space-y-2">
            <Label className="text-xs font-semibold">Adicionar item para cotação</Label>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <div className="sm:col-span-2">
                <Input
                  placeholder="Nome do material / cabo / disjuntor"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                />
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Qtd"
                  min="1"
                  value={newItem.quantity}
                  onChange={(e) => setNewItem({ ...newItem, quantity: Number(e.target.value) })}
                  className="w-20"
                />
                <Input
                  placeholder="Un"
                  value={newItem.unit}
                  onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                  className="w-20"
                />
              </div>
              <div>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Preço R$"
                  value={newItem.supplierAPrice || ""}
                  onChange={(e) => setNewItem({ ...newItem, supplierAPrice: Number(e.target.value) })}
                />
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Preço R$"
                  value={newItem.supplierBPrice || ""}
                  onChange={(e) => setNewItem({ ...newItem, supplierBPrice: Number(e.target.value) })}
                />
                <Button type="submit" size="icon" className="shrink-0">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </form>

          <div className="overflow-x-auto border rounded-md">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/60 text-muted-foreground font-semibold uppercase">
                  <th className="py-2 px-3 text-left">Item / Material</th>
                  <th className="py-2 px-2 text-center w-16">Qtd</th>
                  <th className="py-2 px-3 text-right">{supplierAName} (Un)</th>
                  <th className="py-2 px-3 text-right">{supplierAName} (Total)</th>
                  <th className="py-2 px-3 text-right">{supplierBName} (Un)</th>
                  <th className="py-2 px-3 text-right">{supplierBName} (Total)</th>
                  <th className="py-2 px-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((it) => {
                  const totA = it.quantity * it.supplierAPrice;
                  const totB = it.quantity * it.supplierBPrice;
                  const isAcheaper = totA <= totB;

                  return (
                    <tr key={it.id} className="hover:bg-muted/30">
                      <td className="py-2 px-3 font-medium">{it.name}</td>
                      <td className="py-2 px-2 text-center font-mono">
                        {it.quantity} {it.unit}
                      </td>
                      <td className="py-2 px-3 text-right">{brl(it.supplierAPrice)}</td>
                      <td className={isAcheaper ? "py-2 px-3 text-right text-success font-bold" : "py-2 px-3 text-right font-semibold"}>
                        {brl(totA)}
                      </td>
                      <td className="py-2 px-3 text-right">{brl(it.supplierBPrice)}</td>
                      <td className={!isAcheaper ? "py-2 px-3 text-right text-success font-bold" : "py-2 px-3 text-right font-semibold"}>
                        {brl(totB)}
                      </td>
                      <td className="py-2 px-2 text-center">
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => removeItem(it.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-muted/80 font-bold border-t">
                  <td colSpan={2} className="py-2.5 px-3">TOTAL DA COTAÇÃO</td>
                  <td colSpan={2} className="py-2.5 px-3 text-right text-foreground">
                    {brl(totalSupplierA)}
                  </td>
                  <td colSpan={2} className="py-2.5 px-3 text-right text-foreground">
                    {brl(totalSupplierB)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 pt-2">
            <div className="p-3.5 rounded-lg bg-success/10 border border-success/30 space-y-1 text-xs">
              <span className="font-bold text-success uppercase block">Fornecedor Mais Barato</span>
              <div className="text-lg font-black text-foreground">{bestSupplierName}</div>
              <p className="text-muted-foreground">
                Custo total: <b>{brl(cheapestTotal)}</b> (Economia de <span className="text-success font-bold">{brl(savings)}</span>)
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-primary/10 border border-primary/30 space-y-1 text-xs">
              <span className="font-bold text-primary uppercase block">Preço Final ao Cliente (+{markupPercent}% Margem)</span>
              <div className="text-lg font-black text-primary">{brl(finalPriceToClient)}</div>
              <p className="text-muted-foreground">
                Seu lucro no fornecimento de material: <b className="text-success">{brl(profitAmount)}</b>
              </p>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={copySummary} className="flex-1 text-xs">
              <ClipboardCheck className="h-4 w-4" /> Copiar Cotação
            </Button>
            <Button size="sm" onClick={sendWhatsapp} className="flex-1 text-xs">
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}