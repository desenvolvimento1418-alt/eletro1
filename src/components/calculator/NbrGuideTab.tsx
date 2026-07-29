import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle, Shield } from "lucide-react";

export function NbrGuideTab() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Cores Obrigatórias */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-success" /> Código de Cores dos Condutores (NBR 5410)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="p-2.5 rounded bg-muted/60 flex items-center justify-between">
            <span className="font-semibold text-sky-600">Condutor Neutro (N)</span>
            <span className="text-xs px-2 py-1 rounded bg-sky-100 text-sky-800 font-bold border border-sky-300">
              Azul Claro (Obrigatório)
            </span>
          </div>
          <div className="p-2.5 rounded bg-muted/60 flex items-center justify-between">
            <span className="font-semibold text-emerald-600">Proteção / Terra (PE)</span>
            <span className="text-xs px-2 py-1 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
              Verde ou Verde/Amarelo
            </span>
          </div>
          <div className="p-2.5 rounded bg-muted/60 flex items-center justify-between">
            <span className="font-semibold text-foreground">Condutor Fase (F)</span>
            <span className="text-xs px-2 py-1 rounded bg-secondary font-bold">
              Castanho, Preto, Vermelho, Cinza
            </span>
          </div>
          <div className="p-2.5 rounded bg-muted/60 flex items-center justify-between">
            <span className="font-semibold text-amber-600">Condutor Retorno (R)</span>
            <span className="text-xs px-2 py-1 rounded bg-amber-100 text-amber-800 font-bold">
              Amarelo, Branco ou Vermelho
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Mínimo de Tomadas */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" /> Mínimos de Tomadas (NBR 5410)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-muted-foreground">
          <div className="border-b pb-2">
            <b className="text-foreground text-sm block">Quartos e Salas:</b>
            Pelo menos 1 TUG para cada 5m ou fração de perímetro. Espaçamento regular.
          </div>
          <div className="border-b pb-2">
            <b className="text-foreground text-sm block">Cozinhas e Copas:</b>
            1 TUG para cada 3,5m de perímetro. As primeiras 3 tomadas sobre a bancada devem ter
            potências de 600 VA cada.
          </div>
          <div className="border-b pb-2">
            <b className="text-foreground text-sm block">Banheiros:</b>
            Pelo menos 1 TUG (mínimo 600 VA) junto ao lavatório, mantendo distância de segurança do
            box/chuveiro.
          </div>
          <div>
            <b className="text-foreground text-sm block">Varandas e Áreas Externas:</b>
            Pelo menos 1 TUG. Utilizar grau de proteção adequado (IP44 ou superior).
          </div>
        </CardContent>
      </Card>

      {/* Tabela Rápida Cabos x Disjuntores */}
      <Card className="md:col-span-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" /> Tabela Prática: Bitola de Cabo x Disjuntor Máximo
          </CardTitle>
          <CardDescription>Método B1 - Eletroduto em parede isolante (PVC 70ºC)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b text-xs text-muted-foreground uppercase bg-muted/40">
                  <th className="py-2 px-3 text-left">Seção do Cabo</th>
                  <th className="py-2 px-3 text-center">Capacidade Máx (A)</th>
                  <th className="py-2 px-3 text-center">Disjuntor Recomendado</th>
                  <th className="py-2 px-3 text-left">Aplicação Típica</th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs">
                <tr>
                  <td className="py-2 px-3 font-bold text-primary">1,5 mm²</td>
                  <td className="py-2 px-3 text-center font-mono">17.5 A</td>
                  <td className="py-2 px-3 text-center font-bold">10A a 16A</td>
                  <td className="py-2 px-3">Exclusivo Iluminação</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-primary">2,5 mm²</td>
                  <td className="py-2 px-3 text-center font-mono">24.0 A</td>
                  <td className="py-2 px-3 text-center font-bold">16A a 20A</td>
                  <td className="py-2 px-3">Tomadas Gerais (TUGs)</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-primary">4,0 mm²</td>
                  <td className="py-2 px-3 text-center font-mono">32.0 A</td>
                  <td className="py-2 px-3 text-center font-bold">25A</td>
                  <td className="py-2 px-3">Ar-condicionado, Fornos, Força Leve</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-primary">6,0 mm²</td>
                  <td className="py-2 px-3 text-center font-mono">41.0 A</td>
                  <td className="py-2 px-3 text-center font-bold">32A</td>
                  <td className="py-2 px-3">Chuveiros Elétricos (até 6800W em 220V)</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-primary">10,0 mm²</td>
                  <td className="py-2 px-3 text-center font-mono">57.0 A</td>
                  <td className="py-2 px-3 text-center font-bold">40A a 50A</td>
                  <td className="py-2 px-3">Alimentação Geral de Quadros (QDF)</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-primary">16,0 mm²</td>
                  <td className="py-2 px-3 text-center font-mono">76.0 A</td>
                  <td className="py-2 px-3 text-center font-bold">63A a 70A</td>
                  <td className="py-2 px-3">Alimentador Principal / Padrão de Entrada</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}