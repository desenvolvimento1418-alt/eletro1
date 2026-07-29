import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Zap,
  Star,
  Shield,
  DollarSign,
  Check,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Circuit, CircuitSizingKey, SizingOptionDetail } from "@/lib/circuit-calculator";

interface ProjectCircuitSizingViewProps {
  circuits: Circuit[];
  selectedSizingMap: Record<string, CircuitSizingKey>;
  onSelectSizing: (circuitId: string, key: CircuitSizingKey) => void;
  onConfirmAndContinue?: () => void;
}

export function ProjectCircuitSizingView({
  circuits,
  selectedSizingMap,
  onSelectSizing,
  onConfirmAndContinue,
}: ProjectCircuitSizingViewProps) {
  const [activeCircuitIndex, setActiveCircuitIndex] = useState(0);

  if (circuits.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-muted-foreground">
          Nenhum circuito cadastrado para dimensionamento. Cadastre cômodos e pontos primeiro.
        </CardContent>
      </Card>
    );
  }

  const currentCircuit = circuits[activeCircuitIndex] || circuits[0];
  const sizingOptions = currentCircuit.sizingOptions;

  const currentSelectedKey =
    selectedSizingMap[currentCircuit.id] ||
    selectedSizingMap[currentCircuit.code] ||
    currentCircuit.selectedSizingKey ||
    "recomendado";

  const selectedDetail: SizingOptionDetail | undefined = sizingOptions?.[currentSelectedKey];

  const handleChooseOption = (key: CircuitSizingKey) => {
    onSelectSizing(currentCircuit.id, key);
  };

  const handleNextCircuit = () => {
    if (activeCircuitIndex < circuits.length - 1) {
      setActiveCircuitIndex(activeCircuitIndex + 1);
    } else if (onConfirmAndContinue) {
      onConfirmAndContinue();
    }
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto pb-6">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Definição do Circuito</h1>
        <p className="text-xs text-slate-500 font-medium">Escolha o dimensionamento ideal</p>
      </div>

      {/* Circuit Selector Pills (If multiple circuits exist) */}
      {circuits.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-print">
          {circuits.map((c, idx) => {
            const isSelected = idx === activeCircuitIndex;
            return (
              <button
                key={c.id}
                onClick={() => setActiveCircuitIndex(idx)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <span>{c.code}</span>
                <span className="opacity-80 font-normal truncate max-w-[100px]">{c.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Circuit Header Card */}
      <div className="p-4 rounded-3xl bg-slate-100/80 border border-slate-200/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-full bg-slate-200 flex items-center justify-center text-slate-800 shrink-0">
            <Zap className="h-5 w-5 fill-slate-800" />
          </div>
          <div>
            <h2 className="font-extrabold text-slate-900 text-base leading-tight">
              {currentCircuit.name}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {currentCircuit.type} · {currentCircuit.powerW.toLocaleString("pt-BR")} VA · {currentCircuit.voltage} V
            </p>
          </div>
        </div>

        {circuits.length > 1 && (
          <div className="flex items-center gap-1 text-slate-400">
            <button
              disabled={activeCircuitIndex === 0}
              onClick={() => setActiveCircuitIndex(activeCircuitIndex - 1)}
              className="p-1 rounded-full hover:bg-slate-200 disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="text-xs font-bold text-slate-600">
              {activeCircuitIndex + 1}/{circuits.length}
            </span>
            <button
              disabled={activeCircuitIndex === circuits.length - 1}
              onClick={() => setActiveCircuitIndex(activeCircuitIndex + 1)}
              className="p-1 rounded-full hover:bg-slate-200 disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Section Subtitle */}
      <div>
        <h3 className="font-bold text-slate-900 text-sm">Escolha o critério de dimensionamento</h3>
        <p className="text-xs text-slate-400 font-normal">
          Todas as opções viáveis estão de acordo com a NBR 5410.
        </p>
      </div>

      {/* 3 Option Cards */}
      {sizingOptions && (
        <div className="space-y-3">
          {/* 1. Mais econômico */}
          <SizingCard
            option={sizingOptions.economico}
            icon={<DollarSign className="h-4 w-4 text-amber-600" />}
            iconBg="bg-amber-100"
            isSelected={currentSelectedKey === "economico"}
            onSelect={() => handleChooseOption("economico")}
            footerBg="bg-amber-50/80 text-amber-900"
            badgeBg="bg-slate-100 text-slate-600 border-slate-200"
          />

          {/* 2. Recomendado (MAIS USADO) */}
          <SizingCard
            option={sizingOptions.recomendado}
            icon={<Star className="h-4 w-4 text-blue-600 fill-blue-600" />}
            iconBg="bg-blue-100"
            isSelected={currentSelectedKey === "recomendado"}
            onSelect={() => handleChooseOption("recomendado")}
            footerBg="bg-blue-100/60 text-blue-900"
            badgeBg="bg-blue-600 text-white"
            isPrimaryRecommended
          />

          {/* 3. Mais seguro */}
          <SizingCard
            option={sizingOptions.seguro}
            icon={<Shield className="h-4 w-4 text-emerald-600" />}
            iconBg="bg-emerald-100"
            isSelected={currentSelectedKey === "seguro"}
            onSelect={() => handleChooseOption("seguro")}
            footerBg="bg-emerald-50/80 text-emerald-900"
            badgeBg="bg-slate-100 text-slate-600 border-slate-200"
          />
        </div>
      )}

      {/* Verificações para a opção selecionada */}
      {selectedDetail && (
        <div className="p-4 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3">
          <h4 className="font-bold text-slate-900 text-sm">
            Verificações para a opção selecionada (
            <span className="text-blue-600">{selectedDetail.title}</span>)
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Tabela de métricas */}
            <div className="md:col-span-2 space-y-2 text-xs">
              <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                <span className="text-slate-600 font-medium">Corrente de projeto (Ib)</span>
                <div className="flex items-center gap-1.5 font-bold font-mono">
                  <span>{selectedDetail.ib} A</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px]">
                    OK
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                <span className="text-slate-600 font-medium">Disjuntor escolhido (In)</span>
                <div className="flex items-center gap-1.5 font-bold font-mono">
                  <span>{selectedDetail.breakerA} A</span>
                  {selectedDetail.checks.in.warning ? (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                      ATENÇÃO
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px]">
                      OK
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                <span className="text-slate-600 font-medium">
                  Capacidade do cabo (Iz) - {selectedDetail.cableGauge} mm²
                </span>
                <div className="flex items-center gap-1.5 font-bold font-mono">
                  <span>{selectedDetail.ampacityIz} A</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px]">
                    OK
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center pb-1">
                <span className="text-slate-600 font-medium">Queda de tensão</span>
                <div className="flex items-center gap-1.5 font-bold font-mono">
                  <span>{selectedDetail.voltageDropPercent}%</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px]">
                    OK
                  </span>
                </div>
              </div>
            </div>

            {/* Status Card Lateral */}
            <div
              className={`p-3.5 rounded-2xl flex flex-col items-center justify-center text-center space-y-1 ${
                selectedDetail.hasRestrictions
                  ? "bg-amber-50/80 border border-amber-200/80"
                  : "bg-emerald-50/80 border border-emerald-200/80"
              }`}
            >
              {selectedDetail.hasRestrictions ? (
                <>
                  <AlertTriangle className="h-7 w-7 text-amber-500" />
                  <span className="text-[10px] text-amber-700 font-semibold uppercase tracking-wider block">
                    Situação
                  </span>
                  <span className="font-extrabold text-amber-900 text-sm block">Com restrições</span>
                  <span className="text-[10px] text-amber-700 leading-tight block">
                    Verifique as condições de instalação.
                  </span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-7 w-7 text-emerald-600" />
                  <span className="text-[10px] text-emerald-700 font-semibold uppercase tracking-wider block">
                    Situação
                  </span>
                  <span className="font-extrabold text-emerald-900 text-sm block">Aprovado</span>
                  <span className="text-[10px] text-emerald-700 leading-tight block">
                    Opção totalmente segura e NBR 5410.
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Action Button */}
      <Button
        onClick={handleNextCircuit}
        className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer flex items-center justify-center gap-2"
      >
        <span>
          {activeCircuitIndex < circuits.length - 1
            ? "Confirmar opção e ir para o próximo circuito"
            : "Confirmar opção e continuar"}
        </span>
        <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

function SizingCard({
  option,
  icon,
  iconBg,
  isSelected,
  onSelect,
  footerBg,
  badgeBg,
  isPrimaryRecommended,
}: {
  option: SizingOptionDetail;
  icon: React.ReactNode;
  iconBg: string;
  isSelected: boolean;
  onSelect: () => void;
  footerBg: string;
  badgeBg: string;
  isPrimaryRecommended?: boolean;
}) {
  return (
    <div
      onClick={onSelect}
      className={`relative p-4 rounded-3xl border-2 transition cursor-pointer select-none space-y-3 bg-white ${
        isSelected
          ? "border-blue-600 bg-blue-50/20 ring-2 ring-blue-500/20 shadow-md"
          : "border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/50"
      }`}
    >
      {/* Radio Circle Top Right */}
      <div className="absolute top-4 right-4">
        <div
          className={`h-6 w-6 rounded-full border-2 flex items-center justify-center transition ${
            isSelected ? "border-blue-600 bg-blue-600" : "border-slate-300 bg-white"
          }`}
        >
          {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
        </div>
      </div>

      {/* Card Header Title + Badge */}
      <div className="flex items-center gap-2.5 pr-8">
        <div className={`h-8 w-8 rounded-full ${iconBg} flex items-center justify-center shrink-0`}>
          {icon}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-extrabold text-slate-900 text-base leading-none">
              {option.title}
            </h4>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-tight ${badgeBg}`}
            >
              {option.badgeText}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium mt-0.5">{option.subtitle}</p>
        </div>
      </div>

      {/* Metrics Row (Cabo x Disjuntor + Bullets) */}
      <div className="flex items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-4 shrink-0">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Cabo</span>
            <span className="text-xl font-black text-slate-900 leading-none">
              {option.cableGauge} mm²
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Disjuntor</span>
            <span className="text-xl font-black text-slate-900 leading-none">
              {option.breakerA} A
            </span>
          </div>
        </div>

        {/* Bullet points */}
        <div className="space-y-1 text-xs min-w-0 flex-1 pl-2 border-l border-slate-100">
          {option.bullets.map((b, idx) => (
            <div key={idx} className="flex items-center gap-1.5 text-slate-600 truncate">
              {b.isCheck ? (
                <div className="h-3.5 w-3.5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </div>
              ) : (
                <div className="h-3.5 w-3.5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-2.5 w-2.5" />
                </div>
              )}
              <span className="text-[11px] font-medium truncate">{b.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Footer Box */}
      <div className={`p-2.5 rounded-2xl text-[11px] font-medium leading-relaxed ${footerBg}`}>
        {option.footerNote}
      </div>
    </div>
  );
}