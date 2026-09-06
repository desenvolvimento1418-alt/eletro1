import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { normalizeSupplyMode } from "@/lib/supply-mode";
import { useBudgetDetail } from "@/hooks/useBudgetDetail";
import { cancelBudget } from "@/lib/budget-share";
import { toast } from "sonner";

import { BudgetDetailHeader } from "@/components/budget/BudgetDetailHeader";
import { BudgetHeaderInfo } from "@/components/budget/BudgetHeaderInfo";
import { BudgetItemsSection } from "@/components/budget/BudgetItemsSection";
import { BudgetFinancialSummary } from "@/components/budget/BudgetFinancialSummary";
import { BudgetSignatureBlock } from "@/components/budget/BudgetSignatureBlock";
import { BudgetCalculationMemory } from "@/components/budget/BudgetCalculationMemory";
import { BudgetTermsAndNotes } from "@/components/budget/BudgetTermsAndNotes";
import { BudgetDialogsGroup } from "@/components/budget/BudgetDialogsGroup";
import { BudgetShareDialog } from "@/components/budget/BudgetShareDialog";
import { BudgetHistoryPanel } from "@/components/budget/BudgetHistoryPanel";
import { BudgetVersionsPanel } from "@/components/budget/BudgetVersionsPanel";
import { Button } from "@/components/ui/button";
import { Camera, CalendarDays, ClipboardList } from "lucide-react";
import { ScheduleWorkDialog } from "@/components/schedule/ScheduleWorkDialog";
import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
import { useCreateServiceOrder } from "@/hooks/useServiceOrders";

export const Route = createFileRoute("/_authenticated/budgets/$id")({
  head: () => ({ meta: [{ title: "Orçamento — Ajuda Eletricista Pro" }] }),
  component: BudgetDetail,
});

function BudgetDetail() {
  const { id } = Route.useParams();
  const bData = useBudgetDetail(id);
  const qc = useQueryClient();
  const [shareOpen, setShareOpen] = useState(false);
  const [photosOpen, setPhotosOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const createOS = useCreateServiceOrder();
  const navigate = useNavigate();

  useEffect(() => {
    const ch = supabase
      .channel(`budget-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "budgets", filter: `id=eq.${id}` },
        () => {
          qc.invalidateQueries({ queryKey: ["budget", id] });
          qc.invalidateQueries({ queryKey: ["budget-events", id] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id, qc]);

  const { budget: b } = bData;
  if (!b) return <div className="p-4 text-sm text-muted-foreground">Carregando orçamento...</div>;

  return (
    <div className="space-y-4">
      <BudgetDetailHeader
        budget={b}
        locked={bData.locked}
        showCalculationMemory={bData.showCalculationMemory}
        onToggleCalculationMemory={() => bData.setShowCalculationMemory(!bData.showCalculationMemory)}
        onOpenEdit={bData.openEditHeader}
        onDelete={() => {
          if (confirm(`Excluir permanentemente o orçamento \"${b.title}\"?`)) {
            bData.deleteBudget.mutate();
          }
        }}
        onOpenShoppingList={() => bData.setShoppingListOpen(true)}
        onOpenReceipt={() => bData.setReceiptOpen(true)}
        onOpenWarranty={() => bData.setWarrantyOpen(true)}
        onOpenContract={() => bData.setContractOpen(true)}
        onDuplicate={() => bData.duplicateBudget.mutate()}
        isDuplicating={bData.duplicateBudget.isPending}
        onOpenShare={() => setShareOpen(true)}
        onCancel={async () => {
          if (!confirm("Cancelar este orçamento? O link do cliente será revogado.")) return;
          try {
            await cancelBudget(id);
            qc.invalidateQueries({ queryKey: ["budget", id] });
            qc.invalidateQueries({ queryKey: ["budget-events", id] });
            qc.invalidateQueries({ queryKey: ["budgets"] });
            toast.success("Orçamento cancelado.");
          } catch (e: any) {
            toast.error(e.message);
          }
        }}
        onCreateNewVersion={() => {
          if (!confirm("Criar uma nova versão em rascunho? O link atual será invalidado.")) return;
          bData.createNewVersion.mutate();
        }}
        isCreatingNewVersion={bData.createNewVersion.isPending}
      />

      <BudgetShareDialog open={shareOpen} onOpenChange={setShareOpen} budget={b} />
      <BudgetVersionsPanel budgetId={id} />
      <BudgetHistoryPanel budgetId={id} />

      {bData.showCalculationMemory && <BudgetCalculationMemory items={bData.items} />}

      <div className="print-area space-y-4">
        <BudgetHeaderInfo
          profile={bData.profile}
          client={b.clients}
          project={b.projects}
          title={b.title}
          createdAt={b.created_at}
          validityDays={b.validity_days ?? 15}
        />

        <BudgetItemsSection
          title="Materiais"
          items={bData.materials}
          locked={bData.locked}
          onUpdate={(itemId, patch) => bData.updItem.mutate({ itemId, patch })}
          onDelete={(itemId) => bData.delItem.mutate(itemId)}
          onAdd={() => bData.setAddOpen("material")}
          supplyMode={normalizeSupplyMode((b as any).material_supply_mode)}
          isMaterial
        />

        <BudgetItemsSection
          title="Mão de obra"
          items={bData.services}
          locked={bData.locked}
          onUpdate={(itemId, patch) => bData.updItem.mutate({ itemId, patch })}
          onDelete={(itemId) => bData.delItem.mutate(itemId)}
          onAdd={() => bData.setAddOpen("service")}
        />

        <BudgetItemsSection
          title="Outros itens"
          items={bData.customs}
          locked={bData.locked}
          onUpdate={(itemId, patch) => bData.updItem.mutate({ itemId, patch })}
          onDelete={(itemId) => bData.delItem.mutate(itemId)}
          onAdd={() => bData.setAddOpen("custom")}
        />

        <BudgetFinancialSummary
          budget={b}
          items={bData.items}
          locked={bData.locked}
          onUpdateBudget={(patch) => bData.updateBudget.mutate(patch)}
        />

        <BudgetTermsAndNotes
          paymentTerms={b.payment_terms ?? ""}
          observations={b.observations ?? ""}
          locked={bData.locked}
          onUpdatePaymentTerms={(val) => bData.updateBudget.mutate({ payment_terms: val })}
          onUpdateObservations={(val) => bData.updateBudget.mutate({ observations: val })}
          electricianMaterials={bData.electricianMaterials}
          clientMaterials={bData.clientMaterials}
        />

        <BudgetSignatureBlock
          companyName={bData.profile?.company_name || bData.profile?.full_name}
          clientName={b.clients?.name}
          signatureData={(b as any).signature_data}
          signatureName={(b as any).signature_name}
          signedAt={(b as any).signed_at}
          signatureIp={(b as any).signature_ip}
          status={b.status}
        />
      </div>

      <div className="no-print space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={() => setPhotosOpen((v) => !v)}>
            <Camera className="h-4 w-4" /> 📷 {photosOpen ? "Ocultar fotos da vistoria" : "Ver fotos da vistoria"}
          </Button>
          {["aprovado", "assinado"].includes(String(b.status)) && (
            <Button size="sm" className="gap-2 text-xs" onClick={() => setScheduleOpen(true)}>
              <CalendarDays className="h-4 w-4" /> Agendar Obra
            </Button>
          )}
          {["aprovado", "assinado"].includes(String(b.status)) && (
            <Button
              size="sm"
              variant="secondary"
              className="gap-2 text-xs"
              disabled={createOS.isPending}
              onClick={() =>
                createOS.mutate(
                  {
                    budgetId: b.id,
                    projectId: (b as any).project_id ?? null,
                    clientId: (b as any).client_id ?? null,
                  },
                  { onSuccess: (os: { id: string }) => navigate({ to: "/service-orders/$id", params: { id: os.id } }) }
                )
              }
            >
              <ClipboardList className="h-4 w-4" /> Gerar Ordem de Serviço
            </Button>
          )}
        </div>

        <ScheduleWorkDialog
          open={scheduleOpen}
          onOpenChange={setScheduleOpen}
          prefill={{
            title: b.title,
            project_id: (b as any).project_id ?? null,
            budget_id: b.id,
            client_id: (b as any).client_id ?? null,
            address: (b as any).projects?.address ?? b.clients?.address ?? null,
          }}
        />
        {photosOpen && (
          <WorkPhotosSection
            projectId={(b as any).project_id ?? undefined}
            clientId={(b as any).client_id ?? undefined}
            budgetId={b.id}
            showAll
            allowUpload={false}
            allowPdfSelection
            title="Fotos da Vistoria"
            description="Imagens do levantamento vinculadas a este orçamento. Selecione fotos para gerar o anexo do PDF."
          />
        )}
      </div>

      <BudgetDialogsGroup
        budget={b}
        profile={bData.profile}
        clients={bData.clients}
        mats={bData.mats}
        svcs={bData.svcs}
        addOpen={bData.addOpen}
        setAddOpen={bData.setAddOpen}
        addForm={bData.addForm}
        setAddForm={bData.setAddForm}
        onAddItem={() => bData.addItem.mutate()}
        editHeaderOpen={bData.editHeaderOpen}
        setEditHeaderOpen={bData.setEditHeaderOpen}
        editHeaderForm={bData.editHeaderForm}
        setEditHeaderForm={bData.setEditHeaderForm}
        onUpdateHeader={(e) => {
          e.preventDefault();
          bData.updateBudget.mutate({
            title: bData.editHeaderForm.title,
            client_id: bData.editHeaderForm.client_id || null,
            status: bData.editHeaderForm.status,
            validity_days: Number(bData.editHeaderForm.validity_days),
          });
        }}
        isSavingHeader={bData.updateBudget.isPending}
        shoppingListOpen={bData.shoppingListOpen}
        setShoppingListOpen={bData.setShoppingListOpen}
        shoppingListText={bData.buildShoppingListText()}
        shoppingListMaterialCount={bData.technicalMaterialCount}
        shoppingListClientName={b.clients?.name}
        receiptOpen={bData.receiptOpen}
        setReceiptOpen={bData.setReceiptOpen}
        warrantyOpen={bData.warrantyOpen}
        setWarrantyOpen={bData.setWarrantyOpen}
        contractOpen={bData.contractOpen}
        setContractOpen={bData.setContractOpen}
      />
    </div>
  );
}
