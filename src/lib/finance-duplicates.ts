/**
 * Detecção de duplicidades em lançamentos financeiros.
 *
 * Um lançamento é considerado "possível duplicidade" quando compartilha:
 * mesmo projeto (ou orçamento), mesmo valor, mesma data, mesma forma de
 * pagamento e mesma origem/evento (observação normalizada).
 */

export type MovementKind = "payment" | "expense";

export type MovementRow = {
  id: string;
  amount: number | string;
  method?: string | null;
  category?: string | null;
  description?: string | null;
  notes?: string | null;
  paid_at?: string | null;
  spent_at?: string | null;
  project_id?: string | null;
  budget_id?: string | null;
  client_id?: string | null;
  created_at?: string | null;
};

export const movementDate = (row: MovementRow) => String(row.paid_at ?? row.spent_at ?? "").slice(0, 10);
export const movementAmount = (row: MovementRow) => Math.round((Number(row.amount) || 0) * 100) / 100;

/** Texto do evento/origem, sem marcações internas e sem acentuação de caixa. */
export const movementEvent = (row: MovementRow) =>
  String(row.notes ?? row.description ?? "")
    .replace(/#encerramento/gi, "")
    .trim()
    .toLowerCase();

const scope = (row: MovementRow) => row.project_id ?? `budget:${row.budget_id ?? "none"}`;
const kindKey = (row: MovementRow) => String(row.method ?? row.category ?? "").toLowerCase();

/** Assinatura usada para agrupar registros equivalentes. */
export function movementSignature(row: MovementRow) {
  return [scope(row), movementAmount(row).toFixed(2), movementDate(row), kindKey(row), movementEvent(row)].join("|");
}

export type DuplicateGroup = {
  signature: string;
  kind: MovementKind;
  rows: MovementRow[];
  amount: number;
  date: string;
  total: number;
};

/** Agrupa registros com a mesma assinatura (2 ou mais = possível duplicidade). */
export function findDuplicateGroups(rows: MovementRow[], kind: MovementKind): DuplicateGroup[] {
  const map = new Map<string, MovementRow[]>();
  for (const row of rows) {
    const sig = movementSignature(row);
    const list = map.get(sig) ?? [];
    list.push(row);
    map.set(sig, list);
  }
  return [...map.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([signature, list]) => {
      const sorted = [...list].sort((a, b) => String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")));
      return {
        signature,
        kind,
        rows: sorted,
        amount: movementAmount(sorted[0]!),
        date: movementDate(sorted[0]!),
        total: movementAmount(sorted[0]!) * sorted.length,
      };
    })
    .sort((a, b) => b.rows.length - a.rows.length);
}

/**
 * Registros semelhantes a um novo lançamento (usado no alerta preventivo).
 * Considera o mesmo escopo, o mesmo valor e uma data próxima (mesmo dia).
 */
export function findSimilarPayments(
  existing: MovementRow[],
  candidate: { amount: number; method?: string | null; paid_at: string; notes?: string | null; id?: string },
): MovementRow[] {
  const amount = Math.round((Number(candidate.amount) || 0) * 100) / 100;
  const date = String(candidate.paid_at ?? "").slice(0, 10);
  return existing.filter((row) => {
    if (candidate.id && row.id === candidate.id) return false;
    if (movementAmount(row) !== amount) return false;
    if (movementDate(row) !== date) return false;
    const m = String(candidate.method ?? "").toLowerCase();
    return !m || !row.method || String(row.method).toLowerCase() === m;
  });
}
