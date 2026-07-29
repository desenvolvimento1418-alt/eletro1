export type CircuitSizingKey = "economico" | "recomendado" | "seguro";

export type SizingOptionDetail = {
  key: CircuitSizingKey;
  title: string;
  badgeText: string;
  badgeVariant: "conditional" | "recommended" | "conservative";
  subtitle: string;
  cableGauge: number;
  breakerA: number;
  ampacityIz: number;
  voltageDropPercent: number;
  voltageDropVolts: number;
  ib: number;
  checks: {
    ib: { value: number; ok: boolean };
    in: { value: number; ok: boolean; warning?: boolean };
    iz: { value: number; ok: boolean };
    drop: { value: number; ok: boolean };
  };
  bullets: { text: string; isCheck: boolean }[];
  footerNote: string;
  statusText: string;
  hasRestrictions: boolean;
};

export type Circuit = {
  id: string;
  code: string;
  name: string;
  type: string;
  voltage: number;
  powerW: number;
  currentA: number;
  cableGauge: number;
  breakerA: number;
  pointsCount: number;
  phase?: "R" | "S" | "T" | "RS" | "RT" | "ST" | "RST";
  lengthMeters?: number;
  voltageDropPercent?: number;
  warnings?: string[];
  isDedicated?: boolean;
  selectedSizingKey?: CircuitSizingKey;
  sizingOptions?: Record<CircuitSizingKey, SizingOptionDetail>;
};

export interface PhaseBalanceResult {
  phaseA_W: number;
  phaseB_W: number;
  phaseC_W: number;
  phaseA_A: number;
  phaseB_A: number;
  phaseC_A: number;
  unbalancePercent: number;
  isBalanced: boolean;
  warnings: string[];
}