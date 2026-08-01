import { useCallback, useEffect, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Clock, CalendarDays, Wrench, History } from "lucide-react";
import {
  DEFAULT_SETTINGS,
  PricingCalculation,
  PricingSettings,
  computeHourly,
  listPricingHistory,
  loadPricingSettings,
  savePricingSettings,
} from "@/lib/pricing";
import { PricingHourlyCard } from "./pricing/PricingHourlyCard";
import { PricingDailyCard } from "./pricing/PricingDailyCard";
import { PricingServiceCard } from "./pricing/PricingServiceCard";
import { PricingHistoryCard } from "./pricing/PricingHistoryCard";

export function PricingTab() {
  const [settings, setSettings] = useState<PricingSettings>(DEFAULT_SETTINGS);
  const [history, setHistory] = useState<PricingCalculation[]>([]);
  const [saving, setSaving] = useState(false);

  const refreshHistory = useCallback(async () => {
    setHistory(await listPricingHistory());
  }, []);

  useEffect(() => {
    (async () => {
      setSettings(await loadPricingSettings());
      await refreshHistory();
    })();
  }, [refreshHistory]);

  const result = computeHourly(settings);

  const handleSave = async () => {
    setSaving(true);
    try {
      await savePricingSettings(settings, result.recommendedHour);
      toast.success("Hora técnica salva com sucesso.");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Tabs defaultValue="hora" className="space-y-3">
      <div className="overflow-x-auto pb-1 no-print">
        <TabsList className="inline-flex h-auto p-1 gap-1 min-w-max bg-muted/60 rounded-lg">
          <TabsTrigger value="hora" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" /> Hora técnica
          </TabsTrigger>
          <TabsTrigger value="diaria" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-primary" /> Diária
          </TabsTrigger>
          <TabsTrigger value="servico" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
            <Wrench className="h-3.5 w-3.5 text-primary" /> Valor do serviço
          </TabsTrigger>
          <TabsTrigger value="historico" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
            <History className="h-3.5 w-3.5 text-primary" /> Histórico
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="hora">
        <PricingHourlyCard
          settings={settings}
          onChange={setSettings}
          onSave={handleSave}
          saving={saving}
        />
      </TabsContent>

      <TabsContent value="diaria">
        <PricingDailyCard recommendedHour={result.recommendedHour} />
      </TabsContent>

      <TabsContent value="servico">
        <PricingServiceCard
          recommendedHour={result.recommendedHour}
          defaultMargin={settings.profit_margin}
          onSaved={refreshHistory}
        />
      </TabsContent>

      <TabsContent value="historico">
        <PricingHistoryCard items={history} onRefresh={refreshHistory} />
      </TabsContent>
    </Tabs>
  );
}
