import { CheckCircle2, Circle, ArrowRight } from "lucide-react";

export interface StepDef {
  id: string;
  number: number;
  label: string;
  shortLabel: string;
}

export const PROJECT_STEPS: StepDef[] = [
  { id: "dados", number: 1, label: "Projeto & Cliente", shortLabel: "Projeto" },
  { id: "ambientes", number: 2, label: "Cômodos & Pontos", shortLabel: "Cômodos" },
  { id: "equipamentos", number: 3, label: "Equipamentos", shortLabel: "Equipamentos" },
  { id: "circuitos", number: 4, label: "Circuitos & Dimensionamento", shortLabel: "Dimensionamento" },
  { id: "diagrama", number: 5, label: "Quadro & Diagramas", shortLabel: "Quadro" },
  { id: "materiais", number: 6, label: "Lista de Materiais", shortLabel: "Materiais" },
  { id: "orcamento", number: 7, label: "Configuração do Orçamento", shortLabel: "Orçamento" },
  { id: "documentos", number: 8, label: "Revisão & Documentos", shortLabel: "Documentos" },
];

interface ProjectStepperProps {
  activeStep: string;
  onSelectStep: (stepId: string) => void;
  hasClient: boolean;
  hasRooms: boolean;
  hasPoints: boolean;
  hasCircuits: boolean;
  hasBudgets: boolean;
}

export function ProjectStepper({
  activeStep,
  onSelectStep,
  hasClient,
  hasRooms,
  hasPoints,
  hasCircuits,
  hasBudgets,
}: ProjectStepperProps) {
  const isStepDone = (stepNumber: number) => {
    if (stepNumber === 1) return hasClient;
    if (stepNumber === 2) return hasRooms && hasPoints;
    if (stepNumber === 3) return hasPoints;
    if (stepNumber === 4) return hasCircuits;
    if (stepNumber === 5) return hasCircuits;
    if (stepNumber === 6) return hasPoints;
    if (stepNumber === 7) return hasBudgets;
    if (stepNumber === 8) return hasBudgets;
    return false;
  };

  const currentStepIndex = PROJECT_STEPS.findIndex((s) => s.id === activeStep);

  return (
    <div className="no-print bg-card border rounded-2xl p-3 shadow-xs space-y-2 my-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span className="font-bold text-foreground">
          Etapa {currentStepIndex + 1} de {PROJECT_STEPS.length}:{" "}
          <span className="text-primary">{PROJECT_STEPS[currentStepIndex]?.label}</span>
        </span>
        <span className="font-mono text-[11px]">
          {Math.round(((currentStepIndex + 1) / PROJECT_STEPS.length) * 100)}% concluído
        </span>
      </div>

      <div className="flex items-center overflow-x-auto pb-1 gap-1.5 min-w-max">
        {PROJECT_STEPS.map((step, idx) => {
          const isActive = activeStep === step.id;
          const isDone = isStepDone(step.number);
          const isLast = idx === PROJECT_STEPS.length - 1;

          return (
            <div key={step.id} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectStep(step.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : isDone
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0 opacity-60" />
                )}
                <span>
                  {step.number}. {step.shortLabel}
                </span>
              </button>
              {!isLast && <ArrowRight className="h-3 w-3 text-muted-foreground/40 shrink-0" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}