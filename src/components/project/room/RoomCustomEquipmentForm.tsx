import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, X } from "lucide-react";

interface RoomCustomEquipmentFormProps {
  customName: string;
  setCustomName: (v: string) => void;
  customPower: string;
  setCustomPower: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export function RoomCustomEquipmentForm({
  customName,
  setCustomName,
  customPower,
  setCustomPower,
  onSubmit,
  onCancel,
}: RoomCustomEquipmentFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="p-3 border-2 border-dashed border-blue-400/80 rounded-2xl bg-blue-50/30 space-y-2.5"
    >
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2 space-y-1">
          <label className="text-[10px] font-bold text-slate-500 block">Nome</label>
          <Input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Ex: Aquário"
            className="bg-white h-8 text-xs rounded-xl"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-slate-500 block">Potência (W)</label>
          <Input
            type="number"
            value={customPower}
            onChange={(e) => setCustomPower(e.target.value)}
            placeholder="W"
            className="bg-white h-8 text-xs rounded-xl"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <Button
          type="submit"
          size="sm"
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-8 px-4 text-xs rounded-full shadow-xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar
        </Button>
        <button
          type="button"
          onClick={onCancel}
          className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}