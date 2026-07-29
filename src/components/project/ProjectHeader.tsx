import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Pencil, Trash2, SlidersHorizontal, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PROPERTY_TYPES, STATUS_LABELS } from "@/lib/format";
import { ProjectProtectionSettingsDialog } from "@/components/project/ProjectProtectionSettingsDialog";
import { ExportProjectDialog } from "@/components/project/ExportProjectDialog";

interface ProjectHeaderProps {
  project: any;
  profile?: any;
  rooms?: any[];
  points?: any[];
  circuits?: any[];
  budgets?: any[];
  onOpenEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: string) => void;
}

export function ProjectHeader({
  project,
  profile,
  rooms = [],
  points = [],
  circuits = [],
  budgets = [],
  onOpenEdit,
  onDelete,
  onStatusChange,
}: ProjectHeaderProps) {
  const [configOpen, setConfigOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="no-print">
      <Link to="/projects" className="text-sm text-muted-foreground inline-flex items-center gap-1 hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> Voltar
      </Link>
      <div className="flex items-start justify-between gap-3 flex-wrap mt-1">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            {project.name}
          </h1>
          <div className="text-sm text-muted-foreground">
            {project.clients?.name ?? "Sem cliente"} · {PROPERTY_TYPES.find((t) => t.value === project.property_type)?.label} · {project.supply_type} · {project.voltage} V
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => setExportOpen(true)} title="Baixar projeto completo em PDF ou JSON">
            <Download className="h-4 w-4 mr-1 text-primary" /> Baixar Projeto
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setConfigOpen(true)} title="Configurações de Proteção do Projeto">
            <SlidersHorizontal className="h-4 w-4 mr-1 text-primary" /> Configurações
          </Button>
          <Button variant="outline" size="sm" onClick={onOpenEdit} title="Editar informações do projeto">
            <Pencil className="h-4 w-4 mr-1" /> Editar
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:bg-destructive/10"
            title="Excluir este projeto"
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4 mr-1" /> Excluir
          </Button>
          <Select value={project.status} onValueChange={onStatusChange}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["rascunho", "levantamento", "dimensionamento", "orcamento", "enviado", "aprovado", "em_execucao", "finalizado", "cancelado"].map((s) => (
                <SelectItem key={s} value={s}>{STATUS_LABELS[s] ?? s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <ProjectProtectionSettingsDialog
        open={configOpen}
        onOpenChange={setConfigOpen}
        projectName={project.name}
      />

      <ExportProjectDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        project={project}
        profile={profile}
        rooms={rooms}
        points={points}
        circuits={circuits}
        budgets={budgets}
      />
    </div>
  );
}