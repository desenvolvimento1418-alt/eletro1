import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, LineChart, Line, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { brl } from "@/lib/format";
import type { MonthlySeries } from "@/lib/finance-business";

const COLORS = ["hsl(var(--primary))", "hsl(var(--destructive))", "hsl(var(--success, 142 71% 45%))"];

/** Gráficos do negócio: evolução mensal, despesas por categoria e receita por cliente. */
export function BusinessCharts({
  monthly,
  categories,
  byClient,
}: {
  monthly: MonthlySeries[];
  categories: { name: string; amount: number; percent: number }[];
  byClient: { name: string; amount: number }[];
}) {
  return (
    <div className="space-y-3">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Entradas x saídas (6 meses)</CardTitle>
        </CardHeader>
        <CardContent className="h-56 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly}>
              <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip formatter={(v: any) => brl(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar name="Entradas" dataKey="received" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
              <Bar name="Saídas" dataKey="expenses" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Evolução do lucro</CardTitle>
        </CardHeader>
        <CardContent className="h-48 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthly}>
              <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip formatter={(v: any) => brl(Number(v))} />
              <Line type="monotone" dataKey="profit" name="Lucro" stroke={COLORS[0]} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Despesas por categoria</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4 pt-0">
            {categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma despesa lançada.</p>
            ) : (
              categories.map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{c.name}</span>
                  <span className="shrink-0 font-semibold">
                    {brl(c.amount)} <span className="text-xs text-muted-foreground">({c.percent}%)</span>
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Recebimentos por cliente</CardTitle>
          </CardHeader>
          <CardContent className="h-52 p-2">
            {byClient.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">Nenhum recebimento registrado.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byClient.slice(0, 6)} layout="vertical" margin={{ left: 8, right: 8 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={90} fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v: any) => brl(Number(v))} />
                  <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                    {byClient.slice(0, 6).map((_, i) => (
                      <Cell key={i} fill={COLORS[0]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
