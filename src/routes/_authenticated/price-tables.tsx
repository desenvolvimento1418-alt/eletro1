import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Tag, Download, History, Package, Wrench } from "lucide-react";
import { toast } from "sonner";
import { brl } from "@/lib/format";
import { PriceTableImporter } from "@/components/settings/PriceTableImporter";
import { ParsedRow, PriceTableKind, RoundingRule } from "@/lib/price-table-import";

import { MyPricesTab } from "@/components/price-tables/MyPricesTab";
import { MarketReferenceTab } from "@/components/price-tables/MarketReferenceTab";
import { ImportHistoryTab, ImportHistoryRecord } from "@/components/price-tables/ImportHistoryTab";

export const Route = createFileRoute("/_authenticated/price-tables")({
  head: () => ({ meta: [{ title: "Tabela de Preços — Ajuda Eletricista Pro" }] }),
  component: PriceTablesPage,
});

function PriceTablesPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("meus_precos");
  const [q, setQ] = useState("");

  const [importHistory, setImportHistory] = useState<ImportHistoryRecord[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("price_import_history");
      if (saved) {
        try {
          setImportHistory(JSON.parse(saved));
        } catch {}
      }
    }
  }, []);

  const saveHistory = (records: ImportHistoryRecord[]) => {
    setImportHistory(records);
    if (typeof window !== "undefined") {
      localStorage.setItem("price_import_history", JSON.stringify(records));
    }
  };

  const materials = useQuery({
    queryKey: ["materials"],
    queryFn: async () => (await supabase.from("materials").select("*").order("name")).data ?? [],
  });

  const services = useQuery({
    queryKey: ["services"],
    queryFn: async () => (await supabase.from("services").select("*").order("name")).data ?? [],
  });

  const processImport = async ({
    fileName,
    rows,
    tableKind,
  }: {
    fileName: string;
    rows: ParsedRow[];
    tableKind: PriceTableKind;
    roundingRule: RoundingRule;
  }) => {
    const user = (await supabase.auth.getUser()).data.user!;
    const insertedItemIds: { type: "material" | "service"; id: string }[] = [];
    const previousPrices: { type: "material" | "service"; id: string; prevPrice: number }[] = [];

    let createdCount = 0;
    let updatedCount = 0;

    for (const r of rows) {
      if (r.action === "create") {
        if (r.kind === "material") {
          const { data, error } = await supabase
            .from("materials")
            .insert({
              user_id: user.id,
              name: r.name,
              category: r.category,
              unit: r.unit,
              price: r.calculatedPrice,
              active: true,
            })
            .select("id")
            .single();

          if (!error && data) {
            insertedItemIds.push({ type: "material", id: data.id });
            createdCount++;
          }
        } else {
          const { data, error } = await supabase
            .from("services")
            .insert({
              user_id: user.id,
              name: r.name,
              category: r.category,
              unit: r.unit,
              price: r.calculatedPrice,
              active: true,
            })
            .select("id")
            .single();

          if (!error && data) {
            insertedItemIds.push({ type: "service", id: data.id });
            createdCount++;
          }
        }
      } else if (r.action === "update" && r.matchedExistingId) {
        if (r.matchedPrevPrice !== undefined) {
          previousPrices.push({
            type: r.kind,
            id: r.matchedExistingId,
            prevPrice: r.matchedPrevPrice,
          });
        }

        const table = r.kind === "material" ? "materials" : "services";
        await supabase
          .from(table)
          .update({ price: r.calculatedPrice })
          .eq("id", r.matchedExistingId);

        updatedCount++;
      }
    }

    const newRecord: ImportHistoryRecord = {
      id: String(Date.now()),
      fileName,
      date: new Date().toISOString(),
      totalRecords: rows.length,
      createdCount,
      updatedCount,
      tableKind,
      insertedItemIds,
      previousPrices,
    };

    saveHistory([newRecord, ...importHistory]);
    qc.invalidateQueries({ queryKey: ["materials"] });
    qc.invalidateQueries({ queryKey: ["services"] });
    setActiveTab("meus_precos");
  };

  const handleUndoImport = async (record: ImportHistoryRecord) => {
    try {
      for (const item of record.insertedItemIds) {
        const table = item.type === "material" ? "materials" : "services";
        await supabase.from(table).delete().eq("id", item.id);
      }

      for (const item of record.previousPrices) {
        const table = item.type === "material" ? "materials" : "services";
        await supabase.from(table).update({ price: item.prevPrice }).eq("id", item.id);
      }

      const nextHistory = importHistory.filter((h) => h.id !== record.id);
      saveHistory(nextHistory);

      qc.invalidateQueries({ queryKey: ["materials"] });
      qc.invalidateQueries({ queryKey: ["services"] });
      toast.success(`Importação "${record.fileName}" desfeita com sucesso! Restaurados os preços anteriores.`);
    } catch (e: any) {
      toast.error(`Erro ao desfazer importação: ${e.message}`);
    }
  };

  const deleteHistoryRecord = (id: string) => {
    saveHistory(importHistory.filter((h) => h.id !== id));
    toast.info("Registro de histórico removido.");
  };

  const matList = materials.data ?? [];
  const svcList = services.data ?? [];

  const filteredMaterials = matList.filter((m) =>
    m.name.toLowerCase().includes(q.toLowerCase()) || (m.category && m.category.toLowerCase().includes(q.toLowerCase()))
  );

  const filteredServices = svcList.filter((s) =>
    s.name.toLowerCase().includes(q.toLowerCase()) || (s.category && s.category.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Tag className="h-6 w-6 text-primary" /> Tabela de Preços & Importação
          </h1>
          <p className="text-sm text-muted-foreground">
            Gerencie e importe suas tabelas de preços em Excel/CSV de serviços, materiais e referências de mercado.
          </p>
        </div>

        <Button onClick={() => setActiveTab("importar")} className="gap-2">
          <Download className="h-4 w-4" /> 📥 Importar Preços por Excel
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-6 gap-1 h-auto p-1">
          <TabsTrigger value="meus_precos" className="text-xs">
            💰 Meus Preços
          </TabsTrigger>
          <TabsTrigger value="materiais" className="text-xs">
            <Package className="h-3.5 w-3.5 mr-1" /> Materiais ({matList.length})
          </TabsTrigger>
          <TabsTrigger value="servicos" className="text-xs">
            <Wrench className="h-3.5 w-3.5 mr-1" /> Serviços ({svcList.length})
          </TabsTrigger>
          <TabsTrigger value="referencia" className="text-xs">
            📊 Referência Mercado
          </TabsTrigger>
          <TabsTrigger value="historico" className="text-xs">
            <History className="h-3.5 w-3.5 mr-1" /> Histórico ({importHistory.length})
          </TabsTrigger>
          <TabsTrigger value="importar" className="text-xs font-bold text-primary">
            📥 Importar Excel
          </TabsTrigger>
        </TabsList>

        <TabsContent value="meus_precos">
          <MyPricesTab
            query={q}
            onQueryChange={setQ}
            filteredServices={filteredServices}
            filteredMaterials={filteredMaterials}
          />
        </TabsContent>

        <TabsContent value="materiais" className="space-y-3 pt-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Catálogo de Materiais</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {matList.map((m) => (
                  <div key={m.id} className="p-3 flex justify-between items-center text-xs">
                    <div>
                      <div className="font-bold">{m.name}</div>
                      <div className="text-muted-foreground">{m.category} · {m.brand || "Generico"}</div>
                    </div>
                    <div className="font-bold text-primary text-sm">{brl(m.price)} / {m.unit}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="servicos" className="space-y-3 pt-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Tabela de Mão de Obra</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {svcList.map((s) => (
                  <div key={s.id} className="p-3 flex justify-between items-center text-xs">
                    <div>
                      <div className="font-bold">{s.name}</div>
                      <div className="text-muted-foreground">{s.category}</div>
                    </div>
                    <div className="font-bold text-primary text-sm">{brl(s.price)} / {s.unit}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="referencia">
          <MarketReferenceTab />
        </TabsContent>

        <TabsContent value="historico">
          <ImportHistoryTab
            importHistory={importHistory}
            onUndoImport={handleUndoImport}
            onDeleteRecord={deleteHistoryRecord}
          />
        </TabsContent>

        <TabsContent value="importar" className="pt-2">
          <PriceTableImporter
            existingMaterials={matList}
            existingServices={svcList}
            onImportConfirm={processImport}
            onCancel={() => setActiveTab("meus_precos")}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}