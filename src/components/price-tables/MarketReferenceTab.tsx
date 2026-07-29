import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { brl } from "@/lib/format";

const REFERENCE_PRICES = [
  { name: "Ponto de Tomada TUG", min: 40, avg: 58.8, max: 80, sug: 60 },
  { name: "Ponto de Iluminação Simples", min: 35, avg: 48.5, max: 65, sug: 50 },
  { name: "Ponto de Chuveiro TUE", min: 70, avg: 88.0, max: 120, sug: 90 },
  { name: "Instalação de Painel LED", min: 30, avg: 42.0, max: 60, sug: 45 },
  { name: "Montagem de Quadro QDF (até 12 disj.)", min: 250, avg: 340.0, max: 450, sug: 350 },
];

export function MarketReferenceTab() {
  return (
    <div className="space-y-3 pt-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preços de Referência & Guia de Mercado</CardTitle>
          <CardDescription>
            Faixas médias praticadas para serviços elétricos residenciais e comerciais
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-muted border-b uppercase font-bold text-muted-foreground">
                  <th className="py-2.5 px-3 text-left">Serviço Elétrico</th>
                  <th className="py-2.5 px-3 text-right">Mínimo</th>
                  <th className="py-2.5 px-3 text-right">Médio</th>
                  <th className="py-2.5 px-3 text-right">Máximo</th>
                  <th className="py-2.5 px-3 text-right">Sugerido p/ Orçamento</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {REFERENCE_PRICES.map((item, idx) => (
                  <tr key={idx} className="hover:bg-muted/20">
                    <td className="py-2.5 px-3 font-medium">{item.name}</td>
                    <td className="py-2.5 px-3 text-right text-muted-foreground">{brl(item.min)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">{brl(item.avg)}</td>
                    <td className="py-2.5 px-3 text-right text-muted-foreground">{brl(item.max)}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-primary">{brl(item.sug)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}