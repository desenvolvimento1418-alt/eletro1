import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { PDFExportSections } from "@/lib/pdf/pdf-types";

interface ExportSectionCheckboxesProps {
  sections: PDFExportSections;
  onToggleSection: (key: keyof PDFExportSections) => void;
}

export function ExportSectionCheckboxes({
  sections,
  onToggleSection,
}: ExportSectionCheckboxesProps) {
  return (
    <div className="space-y-2 p-3 bg-muted/30 rounded-xl border">
      <span className="text-xs font-bold text-foreground block mb-1">
        Seções incluídas no documento PDF:
      </span>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="sec_cover"
            checked={sections.cover}
            onCheckedChange={() => onToggleSection("cover")}
          />
          <Label htmlFor="sec_cover" className="cursor-pointer">1. Capa do Projeto</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="sec_settings"
            checked={sections.settings}
            onCheckedChange={() => onToggleSection("settings")}
          />
          <Label htmlFor="sec_settings" className="cursor-pointer">2. Configurações e Premissas</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="sec_memorial"
            checked={sections.circuitsMemorial}
            onCheckedChange={() => onToggleSection("circuitsMemorial")}
          />
          <Label htmlFor="sec_memorial" className="cursor-pointer">3. Memorial dos Circuitos</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="sec_materials"
            checked={sections.materialsList}
            onCheckedChange={() => onToggleSection("materialsList")}
          />
          <Label htmlFor="sec_materials" className="cursor-pointer">4. Lista de Materiais</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="sec_breakers"
            checked={sections.breakersDiagram}
            onCheckedChange={() => onToggleSection("breakersDiagram")}
          />
          <Label htmlFor="sec_breakers" className="cursor-pointer">5. Disjuntores DIN</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="sec_unifilar"
            checked={sections.singleLineDiagram}
            onCheckedChange={() => onToggleSection("singleLineDiagram")}
          />
          <Label htmlFor="sec_unifilar" className="cursor-pointer">6. Diagrama Unifilar</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="sec_budget"
            checked={sections.finalBudget}
            onCheckedChange={() => onToggleSection("finalBudget")}
          />
          <Label htmlFor="sec_budget" className="cursor-pointer">7. Orçamento & Proposta</Label>
        </div>
      </div>
    </div>
  );
}