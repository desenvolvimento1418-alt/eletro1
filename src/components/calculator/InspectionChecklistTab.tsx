import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ShieldCheck, AlertTriangle, ClipboardCheck, MessageCircle, FileText } from "lucide-react";
import { toast } from "sonner";
import { ProjectPhotoGallery } from "@/components/project/ProjectPhotoGallery";

type ChecklistItem = {
  id: string;
  category: string;
  label: string;
  norm: string;
};

const AUDIT_ITEMS: ChecklistItem[] = [
  { id: "qdf_id", category: "Quadro de Distribuição (QDF)", label: "Identificação e barramento dos circuitos no QDF", norm: "NBR 5410 Item 6.5.4" },
  { id: "qdf_cover", category: "Quadro de Distribuição (QDF)", label: "Tampa de proteção contra contatos diretos (Incombustível)", norm: "NBR 5410 Item 6.5.1" },
  { id: "qdf_dps", category: "Proteção contra Surtos & Choques", label: "Presença e integridade do DPS (Dispositivo de Proteção contra Surtos)", norm: "NBR 5410 Item 6.3.5" },
  { id: "qdf_dr", category: "Proteção contra Surtos & Choques", label: "Presença do DR / IDR (30mA) para áreas molhadas/externas", norm: "NBR 5410 Item 5.1.3" },
  { id: "wire_colors", category: "Condutores & Fiação", label: "Cores padronizadas (Neutro Azul Claro, PE Verde/Amarelo)", norm: "NBR 5410 Item 6.1.5" },
  { id: "wire_gauges", category: "Condutores & Fiação", label: "Bitola mínima condutores (1,5mm² Luz, 2,5mm² Tomadas)", norm: "NBR 5410 Tabela 47" },
  { id: "grounding", category: "Aterramento", label: "Condutor de Proteção (PE / Terra) distribuído em todos os pontos", norm: "NBR 5410 Item 6.4" },
  { id: "conduits", category: "Infraestrutura", label: "Taxa de ocupação dos eletrodutos (Máximo 40% ocupado)", norm: "NBR 5410 Item 6.2.11" },
  { id: "outlets_qty", category: "Pontos & Tomadas", label: "Quantidade mínima de tomadas por cômodo atingida", norm: "NBR 5410 Item 9.5.2" },
  { id: "wet_areas", category: "Locais Especiais", label: "Distância de segurança das tomadas em banheiros e lavatórios", norm: "NBR 5410 Item 9.1" },
];

export function InspectionChecklistTab() {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    qdf_id: true,
    qdf_cover: true,
    qdf_dps: false,
    qdf_dr: true,
    wire_colors: true,
    wire_gauges: true,
    grounding: false,
    conduits: true,
    outlets_qty: true,
    wet_areas: true,
  });
  const [techNotes, setTechNotes] = useState(
    "Recomendada a instalação de DPS classe II no quadro principal e substituição do aterramento no chuveiro da suíte."
  );

  const toggleItem = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const totalCount = AUDIT_ITEMS.length;
  const compliantCount = Object.values(checkedItems).filter(Boolean).length;
  const percentage = Math.round((compliantCount / totalCount) * 100);

  const buildAuditReportText = () => {
    let txt = `📋 *LAUDO / CHECKLIST DE VISTORIA ELÉTRICA (NBR 5410)* 📋\n`;
    txt += `Índice de Conformidade: *${percentage}%* (${compliantCount}/${totalCount} itens inspecionados)\n\n`;
    txt += `*RESULTADO DA INSPEÇÃO:* \n`;

    AUDIT_ITEMS.forEach((it) => {
      const ok = checkedItems[it.id];
      txt += `${ok ? "✅ CONFORME" : "❌ NÃO CONFORME"}: ${it.label} (${it.norm})\n`;
    });

    if (techNotes.trim()) {
      txt += `\n*OBSERVAÇÕES TÉCNICAS E RECOMENDAÇÕES:*\n${techNotes}\n`;
    }

    return txt;
  };

  const copyReport = () => {
    navigator.clipboard.writeText(buildAuditReportText());
    toast.success("Relatório de vistoria copiado para a área de transferência!");
  };

  const sendWhatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildAuditReportText())}`, "_blank");
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" /> Checklist de Conformidade NBR 5410
            </CardTitle>
            <CardDescription>
              Avalie os itens de segurança da instalação elétrica do imóvel
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-3">
              {AUDIT_ITEMS.map((it) => (
                <div
                  key={it.id}
                  className="flex items-start space-x-3 p-2.5 rounded-md border hover:bg-muted/40 transition cursor-pointer"
                  onClick={() => toggleItem(it.id)}
                >
                  <Checkbox
                    id={it.id}
                    checked={!!checkedItems[it.id]}
                    onCheckedChange={() => toggleItem(it.id)}
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5 text-xs flex-1">
                    <div className="flex justify-between items-center">
                      <Label
                        htmlFor={it.id}
                        className="font-semibold text-foreground cursor-pointer text-xs"
                      >
                        {it.label}
                      </Label>
                      <span className="text-[10px] text-muted-foreground font-mono bg-secondary px-1.5 py-0.5 rounded">
                        {it.norm}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground block">{it.category}</span>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <Label className="text-xs font-semibold">Observações Técnicas / Parecer do Eletricista</Label>
              <Textarea
                rows={3}
                value={techNotes}
                onChange={(e) => setTechNotes(e.target.value)}
                placeholder="Descreva pendências ou melhorias recomendadas..."
                className="text-xs mt-1"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20 flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" /> Score de Segurança
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 flex-1 flex flex-col justify-between">
            <div className="text-center space-y-2 py-4">
              <div className="text-5xl font-extrabold text-primary">{percentage}%</div>
              <p className="text-xs font-semibold text-foreground">
                {percentage >= 80 ? (
                  <span className="text-success flex items-center justify-center gap-1">
                    <ShieldCheck className="h-4 w-4" /> Instalação Segura / Conforme
                  </span>
                ) : (
                  <span className="text-destructive flex items-center justify-center gap-1">
                    <AlertTriangle className="h-4 w-4" /> Necessita Adequações Urgentes
                  </span>
                )}
              </p>
              <span className="text-xs text-muted-foreground block">
                {compliantCount} de {totalCount} requisitos verificados
              </span>
            </div>

            <div className="space-y-2 pt-4 border-t">
              <Button size="sm" variant="outline" onClick={copyReport} className="w-full text-xs">
                <ClipboardCheck className="h-3.5 w-3.5" /> Copiar Parecer Técnico
              </Button>
              <Button size="sm" onClick={sendWhatsapp} className="w-full text-xs">
                <MessageCircle className="h-3.5 w-3.5" /> Enviar Laudo no WhatsApp
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Registro Fotográfico da Vistoria */}
      <ProjectPhotoGallery
        stepKey="vistoria"
        title="Fotos da Vistoria Técnica"
        description="Anexe evidências fotográficas das inconformidades ou do estado geral dos quadros e tomadas."
      />
    </div>
  );
}