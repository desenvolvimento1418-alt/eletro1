import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Target, Trophy, Pencil, Check } from "lucide-react";
import { brl } from "@/lib/format";

interface SalesGoalWidgetProps {
  currentSales: number;
}

export function SalesGoalWidget({ currentSales }: SalesGoalWidgetProps) {
  const [goal, setGoal] = useState<number>(15000);
  const [editing, setEditing] = useState(false);
  const [inputVal, setInputVal] = useState("15000");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedGoal = localStorage.getItem("monthly_sales_goal");
      if (savedGoal) {
        const parsed = Number(savedGoal);
        if (!isNaN(parsed) && parsed > 0) {
          setGoal(parsed);
          setInputVal(String(parsed));
        }
      }
    }
  }, []);

  const handleSave = () => {
    const val = Number(inputVal);
    if (!isNaN(val) && val > 0) {
      setGoal(val);
      if (typeof window !== "undefined") {
        localStorage.setItem("monthly_sales_goal", String(val));
      }
    }
    setEditing(false);
  };

  const percent = Math.min(100, Math.round((currentSales / goal) * 100));

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader className="py-3 flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" /> Meta de Vendas do Mês
        </CardTitle>
        {!editing ? (
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => {
              setInputVal(String(goal));
              setEditing(true);
            }}
            title="Alterar meta"
          >
            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        ) : (
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="h-7 w-28 text-xs text-right"
            />
            <Button size="icon" className="h-7 w-7" onClick={handleSave}>
              <Check className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        <div className="flex justify-between items-end">
          <div>
            <div className="text-2xl font-extrabold text-foreground">{brl(currentSales)}</div>
            <div className="text-xs text-muted-foreground">
              faturados de <span className="font-semibold">{brl(goal)}</span> pretendidos
            </div>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-primary">{percent}%</span>
          </div>
        </div>

        <Progress value={percent} className="h-2.5" />

        {percent >= 100 && (
          <div className="p-2 rounded bg-success/10 text-success text-xs font-semibold flex items-center justify-center gap-1.5">
            <Trophy className="h-4 w-4 text-amber-500 fill-amber-500" /> Parabéns! Meta mensal atingida com sucesso!
          </div>
        )}
      </CardContent>
    </Card>
  );
}