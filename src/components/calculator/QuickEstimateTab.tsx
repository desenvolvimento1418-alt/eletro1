import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Building2, ClipboardCheck, MessageCircle, Zap, FilePlus2 } from "lucide-react";
import { toast } from "sonner";
import { brl } from "@/lib/format";

export function QuickEstimateTab() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [area, setArea] = useState<number>(80);
  const [standard, setStandard] = useState<"economico" | "medio" | "alto">("medio");
  const [serviceType, setServiceType] = useState<"nova" | "reforma" | "troca_fiacao">("nova");
  const [creating, setCreating] = useState(false);

  // Fatores por m² conforme padrão
  const pointFactor = standard === "economico" ? 0.6 : standard === "medio" ? 0.9 : 1.3;
  
  const getPricePerM2 = () => {
    if (serviceType === "nova") {
      return standard === "economico" ? 35 : standard === "medio" ? 50 : 75;
    }
    if (serviceType === "reforma") {
      return standard === "economico" ? 45 : standard === "medio" ? 65 : 95;
    }
    return standard === "economico" ? 25 : standard === "medio" ? 38 : 55;
  };

  const pricePerM2Labor = getPricePerM2();

  const estimatedPoints = Math.round(area * pointFactor);
  const estimatedLightPoints = Math.round(estimatedPoints * 0.3);
  const estimatedTugPoints = Math.round(estimatedPoints * 0.55);
  const estimatedTuePoints = Math.max(2, Math.round(estimatedPoints * 0.15));

  // Estimativa de cabos em metros
  const estCable15 = Math.round(area * 3.5);
  const estCable25 = Math.round(area * 6.0);
  const estCable60 = Math.round(area * 1.5);

  // Estimativa financeira
  const laborTotal = area * pricePerM2Labor;
  const materialsTotalEst = laborTotal * (standard === "economico" ? 0.8 : standard === "medio" ? 1.0 : 1.2);

  const buildSummaryText = () => {
    let txt = `📐 *ESTIMATIVA PRÉVIA DE INSTALAÇÃO ELÉTRICA* 📐\n`;
    txt += `Área do Imóvel: ${area} m²\n`;
    txt += `Padrão: ${standard === "economico" ? "Econômico" : standard === "medio" ? "Médio Padrão" : "Alto Padrão"}\n`;
    txt += `Tipo de Serviço: ${serviceType === "nova" ? "Instalação Nova" : serviceType === "reforma" ? "Reforma Completa" : "Troca de Fiação"}\n\n`;
    txt += `*PREVISÃO DE PONTOS (~${estimatedPoints} pontos):*\n`;
    txt += `• Iluminação: ~${estimatedLightPoints} pontos\n`;
    txt += `• Tomadas Gerais (TUG): ~${estimatedTugPoints} pontos\n`;
    txt += `• Tomadas Específicas (TUE): ~${estimatedTuePoints} pontos\n\n`;
    txt += `*PREVISÃO DE CABOS (MÉDIA):*\n`;
    txt += `• Cabo 1,5mm²: ~${estCable15} m\n`;
    txt += `• Cabo 2,5mm²: ~${estCable25} m\n`;
    txt += `• Cabo 6,0mm²: ~${estCable60} m\n\n`;
    txt += `*FAIXA ESTIMADA DE VALORES:*\n`;
    txt += `• Mão de Obra Estimada: ${brl(laborTotal)}\n`;
    txt += `• Materiais Estimados: ${brl(materialsTotalEst)}\n`;
    txt += `*Total Estimado:* ~${brl(laborTotal + materialsTotalEst)}\n\n`;
    txt += `_Nota: Valores prévios sujeito a confirmação em visita técnica._`;
    return txt;
  };

  const copyText = () => {
    navigator.clipboard.writeText(buildSummaryText());
    toast.success("Estimativa prévia copiada para a área de transferência!");
  };

  const sendWhatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildSummaryText())}`, "_blank");
  };

  const handleConvertToBudget = async () => {
    setCreating(true);
    try {
      const user = (await supabase.auth.getUser()).data.user!;
      
      const { data: newBudget, error: bErr } = await supabase
        .from("budgets")
        .insert({
          user_id: user.id,
          title: `Orçamento por m² (${area}m² - ${standard === "economico" ? "Econômico" : standard === "medio" ? "Médio" : "Alto Padrão"})`,
          kind: "rapido",
          status: "rascunho",
          services_total: laborTotal,
          materials_total: materialsTotalEst,
          grand_total: laborTotal + materialsTotalEst,
          observations: `Estimativa prévia calculada para imóvel de ${area}m² (${standard} padrão).\nMão de obra: ${brl(laborTotal)} | Materiais estimados: ${brl(materialsTotalEst)}.`,
        })
        .select("id")
        .single();

      if (bErr || !newBudget) throw bErr ?? new Error("Erro ao gerar orçamento.");

      const budgetItems = [
        {
          user_id: user.id,
          budget_id: newBudget.id,
          item_kind: "service",
          description: `Serviço de Instalação Elétrica (${area}m² - Padrão ${standard.toUpperCase()})`,
          unit: "m²",
          quantity: area,
          unit_price: pricePerM2Labor,
          total: laborTotal,
          origin: "manual",
          sort_order: 0,
        },
        {
          user_id: user.id,
          budget_id: newBudget.id,
          item_kind: "material",
          description: `Kit Estimado de Materiais Elétricos (${estimatedPoints} pontos + cabos)`,
          unit: "conj",
          quantity: 1,
          unit_price: materialsTotalEst,
          total: materialsTotalEst,
          supplied_by: "electrician",
          origin: "manual",
          sort_order: 1,
        },
      ];

      await supabase.from("budget_items").insert(budgetItems);

      qc.invalidateQueries({ queryKey: ["budgets"] });
      toast.success("Orçamento gerado a partir da estimativa!");
      navigate({ to: "/budgets/$id", params: { id: newBudget.id } });
    } catch (e: any) {
      toast.error(e.message || "Falha ao gerar orçamento.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" /> Parâmetros da Obra
          </CardTitle>
          <CardDescription>Insira a área em m² e o perfil do imóvel para calcular a estimativa rápida</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Área Construída / Útil (m²)</Label>
            <Input
              type="number"
              min="10"
              max="2000"
              value={area}
              onChange={(e) => setArea(Number(e.target.value))}
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[45, 70, 100, 150, 250].map((m2) => (
                <button
                  key={m2}
                  type="button"
                  onClick={() => setArea(m2)}
                  className="text-xs px-2 py-0.5 rounded bg-secondary hover:bg-accent hover:text-accent-foreground"
                >
                  {m2} m²
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Padrão do Imóvel</Label>
            <Select value={standard} onValueChange={(v: any) => setStandard(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="economico">Econômico / Básico</SelectItem>
                <SelectItem value="medio">Médio Padrão (Padrão)</SelectItem>
                <SelectItem value="alto">Alto Padrão / Automação</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Tipo de Serviço Elétrico</Label>
            <Select value={serviceType} onValueChange={(v: any) => setServiceType(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nova">Instalação Nova Completa (Infra + Fiação + Acabamento)</SelectItem>
                <SelectItem value="reforma">Reforma Elétrica Completa com Adequação</SelectItem>
                <SelectItem value="troca_fiacao">Substituição de Fiação e Disjuntores Existentes</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-primary/5 border-primary/20 flex flex-col justify-between">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" /> Estimativa de Estrutura & Valores
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm flex-1 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 p-2.5 rounded bg-background border text-center">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase block">Total Pontos</span>
                <span className="text-lg font-bold text-primary">~{estimatedPoints}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase block">TUGs</span>
                <span className="text-lg font-bold text-foreground">~{estimatedTugPoints}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase block">Luz / TUE</span>
                <span className="text-lg font-bold text-foreground">~{estimatedLightPoints + estimatedTuePoints}</span>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between border-b pb-1">
                <span className="text-muted-foreground">Cabo Flexível 1,5 mm²:</span>
                <span className="font-semibold">~{estCable15} m</span>
              </div>
              <div className="flex justify-between border-b pb-1">
                <span className="text-muted-foreground">Cabo Flexível 2,5 mm²:</span>
                <span className="font-semibold">~{estCable25} m</span>
              </div>
              <div className="flex justify-between border-b pb-1">
                <span className="text-muted-foreground">Cabo Flexível 6,0 mm²:</span>
                <span className="font-semibold">~{estCable60} m</span>
              </div>
            </div>

            <div className="pt-2 border-t space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Mão de Obra Estimada:</span>
                <span className="font-semibold">{brl(laborTotal)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Materiais Estimados:</span>
                <span className="font-semibold">{brl(materialsTotalEst)}</span>
              </div>
              <div className="flex justify-between text-base font-bold pt-1 border-t text-primary">
                <span>Total Estimado:</span>
                <span>~{brl(laborTotal + materialsTotalEst)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t">
            <Button onClick={handleConvertToBudget} disabled={creating} className="w-full font-bold gap-1.5">
              <FilePlus2 className="h-4 w-4" />
              {creating ? "Gerando Orçamento..." : "Gerar Orçamento Rápido desta Estimativa"}
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={copyText} className="flex-1 text-xs">
                <ClipboardCheck className="h-3.5 w-3.5" /> Copiar
              </Button>
              <Button variant="secondary" size="sm" onClick={sendWhatsapp} className="flex-1 text-xs">
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}