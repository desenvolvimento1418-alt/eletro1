import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, PieChart, Pie } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { brl } from "@/lib/format";

interface DashboardChartsProps {
  statusData: { name: string; value: number; color: string }[];
  financialData: { name: string; amount: number; fill: string }[];
}

export function DashboardCharts({ statusData, financialData }: DashboardChartsProps) {
  const totalBudgets = statusData.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Distribuição de Orçamentos por Status</CardTitle>
        </CardHeader>
        <CardContent>
          {totalBudgets === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">Nenhum orçamento cadastrado.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={45}
                    paddingAngle={3}
                    label={({ name, value }) => (value > 0 ? `${name}: ${value}` : "")}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => [`${value} orçamento(s)`, "Quantidade"]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Valores Propostos vs. Aprovados</CardTitle>
        </CardHeader>
        <CardContent>
          {financialData.every((d) => d.amount === 0) ? (
            <p className="text-sm text-muted-foreground text-center py-10">Sem valores registrados.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financialData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <XAxis dataKey="name" />
                  <YAxis tickFormatter={(val) => `R$${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`} />
                  <Tooltip formatter={(value: number) => [brl(value), "Valor"]} />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                    {financialData.map((entry, index) => (
                      <Cell key={`cell-bar-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}