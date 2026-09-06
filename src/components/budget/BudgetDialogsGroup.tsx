import { AddItemDialog } from "@/components/budget/AddItemDialog";
import { EditBudgetModal } from "@/components/budget/EditBudgetModal";
import { ShoppingListDialog } from "@/components/budget/ShoppingListDialog";
import { ReceiptDialog } from "@/components/budget/ReceiptDialog";
import { WarrantyDialog } from "@/components/budget/WarrantyDialog";
import { ContractDialog } from "@/components/budget/ContractDialog";
import { toast } from "sonner";

interface BudgetDialogsGroupProps {
  budget: any;
  profile: any;
  clients: any[];
  mats: any[];
  svcs: any[];
  addOpen: "material" | "service" | "custom" | null;
  setAddOpen: (v: "material" | "service" | "custom" | null) => void;
  addForm: any;
  setAddForm: (v: any) => void;
  onAddItem: () => void;
  editHeaderOpen: boolean;
  setEditHeaderOpen: (v: boolean) => void;
  editHeaderForm: any;
  setEditHeaderForm: (v: any) => void;
  onUpdateHeader: (e: React.FormEvent) => void;
  isSavingHeader: boolean;
  shoppingListOpen: boolean;
  setShoppingListOpen: (v: boolean) => void;
  shoppingListText: string;
  shoppingListMaterialCount: number;
  shoppingListClientName?: string | null;
  receiptOpen: boolean;
  setReceiptOpen: (v: boolean) => void;
  warrantyOpen: boolean;
  setWarrantyOpen: (v: boolean) => void;
  contractOpen: boolean;
  setContractOpen: (v: boolean) => void;
}

export function BudgetDialogsGroup({
  budget,
  profile,
  clients,
  mats,
  svcs,
  addOpen,
  setAddOpen,
  addForm,
  setAddForm,
  onAddItem,
  editHeaderOpen,
  setEditHeaderOpen,
  editHeaderForm,
  setEditHeaderForm,
  onUpdateHeader,
  isSavingHeader,
  shoppingListOpen,
  setShoppingListOpen,
  shoppingListText,
  shoppingListMaterialCount,
  shoppingListClientName,
  receiptOpen,
  setReceiptOpen,
  warrantyOpen,
  setWarrantyOpen,
  contractOpen,
  setContractOpen,
}: BudgetDialogsGroupProps) {
  if (!budget) return null;

  return (
    <>
      <AddItemDialog
        kind={addOpen}
        addForm={addForm}
        mats={mats}
        svcs={svcs}
        onFormChange={setAddForm}
        onSubmit={onAddItem}
        onClose={() => setAddOpen(null)}
      />

      <EditBudgetModal
        open={editHeaderOpen}
        onOpenChange={setEditHeaderOpen}
        form={editHeaderForm}
        onFormChange={setEditHeaderForm}
        onSubmit={onUpdateHeader}
        isSaving={isSavingHeader}
        clients={clients}
      />

      <ShoppingListDialog
        open={shoppingListOpen}
        onOpenChange={setShoppingListOpen}
        shoppingListText={shoppingListText}
        materialCount={shoppingListMaterialCount}
        clientName={shoppingListClientName}
        onCopy={() => {
          navigator.clipboard.writeText(shoppingListText);
          toast.success("Lista de materiais copiada!");
        }}
        onSendWhatsapp={() => {
          const phone = budget.clients?.whatsapp?.replace(/\D/g, "") || budget.clients?.phone?.replace(/\D/g, "") || "";
          const url = phone
            ? `https://wa.me/${phone}?text=${encodeURIComponent(shoppingListText)}`
            : `https://wa.me/?text=${encodeURIComponent(shoppingListText)}`;
          window.open(url, "_blank");
        }}
      />

      <ReceiptDialog
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        profile={profile}
        clientName={budget.clients?.name}
        budgetTitle={budget.title}
        grandTotal={budget.grand_total}
      />

      <WarrantyDialog
        open={warrantyOpen}
        onOpenChange={setWarrantyOpen}
        profile={profile}
        clientName={budget.clients?.name}
        budgetTitle={budget.title}
        createdDate={budget.created_at}
      />

      <ContractDialog
        open={contractOpen}
        onOpenChange={setContractOpen}
        profile={profile}
        client={budget.clients}
        budgetTitle={budget.title}
        grandTotal={budget.grand_total}
        paymentTerms={budget.payment_terms}
        observations={budget.observations}
      />
    </>
  );
}
