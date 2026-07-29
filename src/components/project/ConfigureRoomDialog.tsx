import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { X, Minus, Plus, Zap, Lightbulb, Check, ChevronsUpDown } from "lucide-react";

export interface RoomConfigData {
  name: string;
  area: number;
  outletsCount: number;
  outletType: string;
  lightsCount: number;
  lightType: string;
  distanceToBoard: number;
}

export interface ConfigureRoomDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: any;
  onSubmit: (data: RoomConfigData) => void;
  isEditing?: boolean;
}

export const ROOM_PRESETS = [
  "Sala de estar",
  "Sala de jantar",
  "Quarto",
  "Suíte",
  "Quarto infantil",
  "Escritório",
  "Cozinha",
  "Banheiro",
  "Lavabo",
  "Área de serviço",
  "Lavanderia",
  "Garagem",
  "Varanda",
  "Sacada",
  "Corredor",
  "Hall de entrada",
  "Despensa",
  "Área externa",
  "Jardim",
  "Depósito",
  "Quadro elétrico",
  "Outro",
];

function getRoomEmoji(name: string) {
  const n = (name || "").toLowerCase();
  if (n.includes("quarto") || n.includes("suíte") || n.includes("dormitório") || n.includes("infantil")) return "🛏️";
  if (n.includes("cozinha") || n.includes("copa")) return "🍳";
  if (n.includes("banheiro") || n.includes("lavabo")) return "🚿";
  if (n.includes("sala") || n.includes("estar") || n.includes("jantar") || n.includes("jogos")) return "🛋️";
  if (n.includes("serviço") || n.includes("lavanderia")) return "🧺";
  if (n.includes("garagem") || n.includes("varanda") || n.includes("sacada") || n.includes("gourmet")) return "🚗";
  if (n.includes("escritório") || n.includes("office") || n.includes("atelier")) return "🖥️";
  if (n.includes("jardim") || n.includes("externa")) return "🌳";
  if (n.includes("hall") || n.includes("corredor")) return "🚪";
  if (n.includes("despensa") || n.includes("depósito") || n.includes("closet")) return "📦";
  return "🏠";
}

const OUTLET_OPTIONS = [
  { value: "tug", label: "Tomada Simples (1 módulo)" },
  { value: "tomada_dupla", label: "Tomada Dupla (2 módulos)" },
  { value: "tomada_tripla", label: "Tomada Tripla (3 módulos)" },
  { value: "tomada_quadrupla", label: "Tomada Quádrupla (4 módulos)" },
  { value: "tue", label: "TUE (Tomada Específica)" },
  { value: "chuveiro", label: "Chuveiro Elétrico" },
  { value: "ar_condicionado", label: "Ar-condicionado" },
  { value: "cooktop", label: "Cooktop / Indução" },
  { value: "forno", label: "Forno Elétrico" },
  { value: "microondas", label: "Micro-ondas" },
  { value: "maquina_lavar", label: "Máquina de Lavar" },
];

const LIGHT_OPTIONS = [
  { value: "iluminacao", label: "Iluminação Geral (Teto/Plafon)" },
  { value: "spot", label: "Spot / Fita LED" },
  { value: "luminaria", label: "Luminária / Pendente" },
];

export function ConfigureRoomDialog({
  open,
  onOpenChange,
  initialData,
  onSubmit,
  isEditing = false,
}: ConfigureRoomDialogProps) {
  const [selectedPreset, setSelectedPreset] = useState("Quarto");
  const [customName, setCustomName] = useState("");
  const [comboOpen, setComboOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [area, setArea] = useState(12);
  const [outletsCount, setOutletsCount] = useState(3);
  const [outletType, setOutletType] = useState("tug");
  const [lightsCount, setLightsCount] = useState(2);
  const [lightType, setLightType] = useState("iluminacao");
  const [distanceToBoard, setDistanceToBoard] = useState(10);

  useEffect(() => {
    if (open) {
      setSearchQuery("");
      if (initialData?.name) {
        const match = ROOM_PRESETS.find(
          (p) => p.toLowerCase() === initialData.name.toLowerCase() && p !== "Outro"
        );
        if (match) {
          setSelectedPreset(match);
          setCustomName("");
        } else {
          setSelectedPreset("Outro");
          setCustomName(initialData.name);
        }
      } else {
        setSelectedPreset("Quarto");
        setCustomName("");
      }

      if (initialData?.area) {
        setArea(Number(initialData.area));
      } else {
        setArea(12);
      }
    }
  }, [open, initialData]);

  const effectiveName = selectedPreset === "Outro" ? customName.trim() : selectedPreset;
  const roomEmoji = getRoomEmoji(effectiveName || "Cômodo");

  const getMultiplier = (type: string) => {
    if (type === "tomada_dupla") return 2;
    if (type === "tomada_tripla") return 3;
    if (type === "tomada_quadrupla") return 4;
    return 1;
  };

  const moduleMultiplier = getMultiplier(outletType);
  const totalModules = outletsCount * moduleMultiplier;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = selectedPreset === "Outro" ? customName.trim() : selectedPreset;
    if (!finalName) return;

    onSubmit({
      name: finalName,
      area,
      outletsCount,
      outletType,
      lightsCount,
      lightType,
      distanceToBoard,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6 bg-slate-50/90 border-none rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b-0 space-y-0 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{roomEmoji}</span>
            <div>
              <DialogTitle className="text-xl font-bold text-slate-800">
                Configurar {effectiveName ? effectiveName.split(" ")[0] : "Cômodo"}
              </DialogTitle>
              <p className="text-xs text-slate-400 font-medium">
                Pontos e tomadas serão gerados automaticamente
              </p>
            </div>
          </div>
          <DialogClose asChild>
            <button className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition">
              <X className="h-4 w-4" />
            </button>
          </DialogClose>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1 overflow-y-auto flex-1 pr-1">
          {/* Campo Tipo de Cômodo com Dropdown Filtrável + Outro */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-700">Tipo de cômodo</Label>
            <Popover open={comboOpen} onOpenChange={setComboOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={comboOpen}
                  className="w-full justify-between bg-white border-slate-200/80 rounded-2xl h-10 text-sm font-medium hover:bg-slate-50 focus-visible:ring-blue-500 shadow-sm"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span>{roomEmoji}</span>
                    <span className="truncate">
                      {selectedPreset === "Outro" && customName
                        ? `${customName} (Personalizado)`
                        : selectedPreset || "Selecione ou digite..."}
                    </span>
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0 z-50 bg-white rounded-2xl shadow-lg border border-slate-200" align="start">
                <Command>
                  <CommandInput
                    placeholder="Buscar ou digitar tipo de cômodo..."
                    value={searchQuery}
                    onValueChange={setSearchQuery}
                  />
                  <CommandList className="max-h-56 overflow-y-auto p-1">
                    <CommandEmpty className="p-3 text-xs text-center text-slate-500">
                      Nenhum cômodo predefinido encontrado.
                      {searchQuery.trim() && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="mt-2 w-full text-xs font-bold rounded-xl"
                          onClick={() => {
                            setSelectedPreset("Outro");
                            setCustomName(searchQuery.trim());
                            setComboOpen(false);
                          }}
                        >
                          Usar "{searchQuery.trim()}" como nome do cômodo
                        </Button>
                      )}
                    </CommandEmpty>
                    <CommandGroup>
                      {ROOM_PRESETS.map((preset) => {
                        const isSelected = selectedPreset === preset;
                        return (
                          <CommandItem
                            key={preset}
                            value={preset}
                            onSelect={() => {
                              setSelectedPreset(preset);
                              if (preset !== "Outro") {
                                setCustomName("");
                              }
                              setComboOpen(false);
                            }}
                            className="flex items-center justify-between text-xs cursor-pointer py-2 px-3 rounded-xl hover:bg-slate-100"
                          >
                            <span className="flex items-center gap-2">
                              <span>{getRoomEmoji(preset)}</span>
                              <span className="font-medium">{preset}</span>
                            </span>
                            {isSelected && <Check className="h-4 w-4 text-blue-600" />}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {/* Campo Digite o Nome do Cômodo quando Outro estiver selecionado */}
            {selectedPreset === "Outro" && (
              <div className="space-y-1 pt-1 animate-in fade-in duration-200">
                <Label className="text-xs font-bold text-slate-700">Digite o nome do cômodo*</Label>
                <Input
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="bg-white border-slate-200/80 rounded-2xl h-10 text-sm font-medium focus-visible:ring-blue-500 shadow-sm"
                  placeholder="Ex.: Sala de jogos, Atelier, Espaço gourmet, Closet..."
                  autoFocus
                  required
                />
              </div>
            )}
          </div>

          {/* Tamanho do ambiente */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700">Tamanho do ambiente</span>
              <span className="font-extrabold text-blue-600 text-sm">{area} m²</span>
            </div>
            <Slider
              value={[area]}
              onValueChange={(val) => setArea(val[0])}
              min={2}
              max={60}
              step={1}
              className="py-1"
            />
          </div>

          {/* Quantidade & Tipo de tomadas */}
          <div className="space-y-2 p-3 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-blue-600" /> Tomadas (Conjuntos)
              </Label>
              <span className="text-xs font-bold text-blue-600">
                {outletsCount} conjunto(s) ({totalModules} módulos)
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <button
                type="button"
                onClick={() => setOutletsCount(Math.max(0, outletsCount - 1))}
                className="h-9 w-9 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center transition"
              >
                <Minus className="h-4 w-4 stroke-[3]" />
              </button>

              <div className="flex-1 text-center">
                <span className="text-2xl font-black text-blue-600">{outletsCount}</span>
                <span className="text-[10px] text-slate-400 font-bold block">
                  {outletsCount === 1 ? "conjunto" : "conjuntos"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setOutletsCount(outletsCount + 1)}
                className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 flex items-center justify-center transition"
              >
                <Plus className="h-4 w-4 stroke-[3]" />
              </button>
            </div>

            {outletsCount > 0 && (
              <div className="pt-1 space-y-1.5">
                <Label className="text-[11px] font-semibold text-slate-500 block">Tipo / Modelo de Tomada</Label>
                <Select value={outletType} onValueChange={setOutletType}>
                  <SelectTrigger className="bg-slate-50 border-slate-200 rounded-xl h-9 text-xs font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OUTLET_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value} className="text-xs">
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="p-2 rounded-xl bg-blue-50/70 border border-blue-100 text-[11px] text-blue-800 flex justify-between items-center font-medium">
                  <span>Total de saídas/módulos:</span>
                  <span className="font-bold text-xs">{outletsCount} × {moduleMultiplier} = {totalModules} módulo(s)</span>
                </div>
              </div>
            )}
          </div>

          {/* Quantidade & Tipo de Iluminação */}
          <div className="space-y-2 p-3 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Lightbulb className="h-4 w-4 text-amber-500" /> Iluminação
              </Label>
              <span className="text-xs font-bold text-amber-600">{lightsCount} unid.</span>
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <button
                type="button"
                onClick={() => setLightsCount(Math.max(0, lightsCount - 1))}
                className="h-9 w-9 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center transition"
              >
                <Minus className="h-4 w-4 stroke-[3]" />
              </button>

              <div className="flex items-center justify-center gap-1 min-w-[3rem]">
                {lightsCount === 0 ? (
                  <span className="text-slate-300 font-bold text-sm">0</span>
                ) : (
                  Array.from({ length: Math.min(lightsCount, 4) }).map((_, i) => (
                    <span key={i} className="text-amber-500 text-lg">💡</span>
                  ))
                )}
                {lightsCount > 4 && (
                  <span className="text-xs font-bold text-amber-600">+{lightsCount - 4}</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setLightsCount(lightsCount + 1)}
                className="h-9 w-9 rounded-full bg-amber-100 text-amber-700 hover:bg-amber-200 flex items-center justify-center transition"
              >
                <Plus className="h-4 w-4 stroke-[3]" />
              </button>
            </div>

            {lightsCount > 0 && (
              <div className="pt-1">
                <Label className="text-[11px] font-semibold text-slate-500 block mb-1">Tipo de Iluminação</Label>
                <Select value={lightType} onValueChange={setLightType}>
                  <SelectTrigger className="bg-slate-50 border-slate-200 rounded-xl h-9 text-xs font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LIGHT_OPTIONS.map((l) => (
                      <SelectItem key={l.value} value={l.value} className="text-xs">
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Distância até o quadro */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700">Distância até o quadro (QDF)</span>
              <span className="font-extrabold text-slate-800 text-sm">{distanceToBoard}m</span>
            </div>
            <Slider
              value={[distanceToBoard]}
              onValueChange={(val) => setDistanceToBoard(val[0])}
              min={1}
              max={50}
              step={1}
              className="py-1"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-2 shrink-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="rounded-full h-11 px-6 bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold text-xs"
            >
              Voltar
            </Button>
            <Button
              type="submit"
              className="rounded-full h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20"
            >
              {isEditing ? "Salvar" : "Adicionar Cômodo"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}