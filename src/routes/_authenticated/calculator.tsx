import { createFileRoute } from "@tanstack/react-router";
import { Calculator, Zap, Compass, Lightbulb, Activity, BookOpen, Building2, DollarSign, Cpu, ShieldCheck, ShoppingCart, Shield } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import { CableBreakerTab } from "@/components/calculator/CableBreakerTab";
import { ConduitTab } from "@/components/calculator/ConduitTab";
import { LumensTab } from "@/components/calculator/LumensTab";
import { KvaTab } from "@/components/calculator/KvaTab";
import { NbrGuideTab } from "@/components/calculator/NbrGuideTab";
import { QuickEstimateTab } from "@/components/calculator/QuickEstimateTab";
import { HourlyRateTab } from "@/components/calculator/HourlyRateTab";
import { MotorSolarTab } from "@/components/calculator/MotorSolarTab";
import { InspectionChecklistTab } from "@/components/calculator/InspectionChecklistTab";
import { MaterialQuotationTab } from "@/components/calculator/MaterialQuotationTab";
import { GroundingTab } from "@/components/calculator/GroundingTab";
import { PricingTab } from "@/components/calculator/PricingTab";

export const Route = createFileRoute("/_authenticated/calculator")({
  head: () => ({ meta: [{ title: "Calculadora & Guia NBR 5410 — Ajuda Eletricista Pro" }] }),
  component: ElectricalCalculatorPage,
});

function ElectricalCalculatorPage() {
  return (
    <div className="space-y-4 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Calculator className="h-6 w-6 text-primary" /> Calculadora & Guia Técnico NBR 5410
        </h1>
        <p className="text-sm text-muted-foreground">
          Ferramentas de dimensionamento elétrico, precificação de mão de obra, cotação de fornecedores, iluminação, aterramento, estimativa por m², motores, vistoria e guia de normas.
        </p>
      </div>

      <Tabs defaultValue="estimativa" className="space-y-3">
        <div className="overflow-x-auto pb-1 no-print">
          <TabsList className="inline-flex h-auto p-1 gap-1 min-w-max bg-muted/80 rounded-xl">
            <TabsTrigger value="estimativa" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <Building2 className="h-3.5 w-3.5 text-primary" /> Estimativa
            </TabsTrigger>
            <TabsTrigger value="cotacao" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <ShoppingCart className="h-3.5 w-3.5 text-primary" /> Cotador
            </TabsTrigger>
            <TabsTrigger value="precificacao" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <DollarSign className="h-3.5 w-3.5 text-primary" /> Precificação
            </TabsTrigger>
            <TabsTrigger value="diaria" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <DollarSign className="h-3.5 w-3.5 text-primary" /> Hora / Diária
            </TabsTrigger>
            <TabsTrigger value="dimensionamento" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <Zap className="h-3.5 w-3.5 text-primary" /> Cabos & Disj.
            </TabsTrigger>
            <TabsTrigger value="eletroduto" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <Compass className="h-3.5 w-3.5 text-primary" /> Eletroduto
            </TabsTrigger>
            <TabsTrigger value="aterramento" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" /> Aterramento & DPS
            </TabsTrigger>
            <TabsTrigger value="motores" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <Cpu className="h-3.5 w-3.5 text-primary" /> Motores / Solar
            </TabsTrigger>
            <TabsTrigger value="lumens" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <Lightbulb className="h-3.5 w-3.5 text-primary" /> Lúmens
            </TabsTrigger>
            <TabsTrigger value="kva" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <Activity className="h-3.5 w-3.5 text-primary" /> Carga kVA
            </TabsTrigger>
            <TabsTrigger value="vistoria" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Vistoria
            </TabsTrigger>
            <TabsTrigger value="guias" className="text-xs flex items-center gap-1.5 px-3 py-1.5">
              <BookOpen className="h-3.5 w-3.5 text-primary" /> Guia NBR
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="estimativa" className="pt-1">
          <QuickEstimateTab />
        </TabsContent>

        <TabsContent value="cotacao" className="pt-1">
          <MaterialQuotationTab />
        </TabsContent>

        <TabsContent value="precificacao" className="pt-1">
          <PricingTab />
        </TabsContent>

        <TabsContent value="diaria" className="pt-1">
          <HourlyRateTab />
        </TabsContent>

        <TabsContent value="dimensionamento" className="pt-1">
          <CableBreakerTab />
        </TabsContent>

        <TabsContent value="eletroduto" className="pt-1">
          <ConduitTab />
        </TabsContent>

        <TabsContent value="aterramento" className="pt-1">
          <GroundingTab />
        </TabsContent>

        <TabsContent value="motores" className="pt-1">
          <MotorSolarTab />
        </TabsContent>

        <TabsContent value="lumens" className="pt-1">
          <LumensTab />
        </TabsContent>

        <TabsContent value="kva" className="pt-1">
          <KvaTab />
        </TabsContent>

        <TabsContent value="vistoria" className="pt-1">
          <InspectionChecklistTab />
        </TabsContent>

        <TabsContent value="guias" className="pt-1">
          <NbrGuideTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}