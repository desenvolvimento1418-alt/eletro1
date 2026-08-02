import { brl, dateBR } from "@/lib/format";
import { expenseCategoryLabel, type ExpenseRow, type PaymentRow } from "@/lib/finance";
import type { BusinessKpis, MonthlySeries } from "@/lib/finance-business";
import type { ProjectFinance } from "@/hooks/useFinanceOverview";

const esc = (v: unknown) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const CSS = `
  .doc { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; font-size: 12px; line-height: 1.5; }
  .doc h1 { font-size: 19px; color: #1e3a8a; margin: 0 0 2px; }
  .doc h2 { font-size: 13px; color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin: 16px 0 8px; text-transform: uppercase; letter-spacing: .04em; }
  .head { display: flex; justify-content: space-between; gap: 16px; border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; }
  .logo { max-height: 60px; max-width: 150px; object-fit: contain; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; font-size: 11px; }
  th { background: #f1f5f9; }
  td.num, th.num { text-align: right; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
  .card { border: 1px solid #cbd5e1; border-radius: 4px; padding: 8px; }
  .card b { display: block; font-size: 15px; }
  .card span { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
  .muted { color: #64748b; font-style: italic; }
  .foot { margin-top: 16px; border-top: 1px solid #cbd5e1; padding-top: 6px; font-size: 10px; color: #64748b; }
`;

export type FinanceReportKind = "geral" | "fluxo" | "receber" | "pagar" | "lucro";

export const FINANCE_REPORTS: { value: FinanceReportKind; label: string; description: string }[] = [
  { value: "geral", label: "Relatório financeiro geral", description: "Indicadores, obras e resumo do negócio." },
  { value: "fluxo", label: "Fluxo de caixa", description: "Entradas, saídas e saldo do período." },
  { value: "receber", label: "Contas a receber", description: "Saldos pendentes por cliente e obra." },
  { value: "pagar", label: "Contas a pagar", description: "Despesas lançadas e categorias." },
  { value: "lucro", label: "Lucro por período", description: "Receita, despesas e lucro mês a mês." },
];

export type FinanceReportContext = {
  profile: any;
  periodLabel: string;
  kpis: BusinessKpis;
  works: ProjectFinance[];
  payments: PaymentRow[];
  expenses: ExpenseRow[];
  monthly: MonthlySeries[];
};

const header = (ctx: FinanceReportContext, title: string) => `
  <div class="head">
    <div>
      ${ctx.profile?.logo_url ? `<img class="logo" src="${esc(ctx.profile.logo_url)}" />` : ""}
      <div><strong>${esc(ctx.profile?.company_name || ctx.profile?.full_name || "Serviços Elétricos")}</strong></div>
      ${ctx.profile?.phone ? `<div>${esc(ctx.profile.phone)}</div>` : ""}
    </div>
    <div style="text-align:right">
      <h1>${esc(title)}</h1>
      <div>${esc(ctx.periodLabel)}</div>
      <div class="muted">Emitido em ${dateBR(new Date())}</div>
    </div>
  </div>`;

const card = (label: string, value: string) => `<div class="card"><b>${esc(value)}</b><span>${esc(label)}</span></div>`;

const foot = `<div class="foot">Documento gerado automaticamente pelo sistema de gestão.</div>`;

const kpiCards = (k: BusinessKpis) => `
  <div class="cards">
    ${card("Faturamento", brl(k.revenue))}
    ${card("Recebido", brl(k.received))}
    ${card("Pendente", brl(k.pending))}
    ${card("Despesas", brl(k.expenses))}
    ${card("Lucro estimado", brl(k.profit))}
    ${card("Margem", `${k.margin}%`)}
    ${card("Obras", String(k.worksCount))}
    ${card("Clientes", String(k.clientsCount))}
    ${card("Ticket médio", brl(k.averageTicket))}
  </div>`;

const worksTable = (works: ProjectFinance[]) => `
  <table>
    <thead><tr><th>Cliente</th><th>Obra</th><th class="num">Contratado</th><th class="num">Recebido</th><th class="num">Pendente</th><th>Status</th></tr></thead>
    <tbody>
      ${works
        .map(
          (w) => `<tr>
            <td>${esc(w.clientName)}</td>
            <td>${esc(w.projectName)}</td>
            <td class="num">${brl(w.contracted)}</td>
            <td class="num">${brl(w.received)}</td>
            <td class="num">${brl(w.pending)}</td>
            <td>${esc(w.status.label)}</td>
          </tr>`,
        )
        .join("")}
    </tbody>
  </table>`;

/** HTML dos relatórios da Área Financeira. */
export function buildFinanceBusinessReportHTML(kind: FinanceReportKind, ctx: FinanceReportContext): string {
  const meta = FINANCE_REPORTS.find((r) => r.value === kind)!;
  const active = ctx.works.filter((w) => w.contracted > 0 || w.received > 0);
  let body = "";

  if (kind === "geral") {
    body = `
      <h2>Indicadores</h2>${kpiCards(ctx.kpis)}
      <h2>Obras</h2>${active.length ? worksTable(active) : '<p class="muted">Nenhuma obra com valores.</p>'}
      <h2>Destaques</h2>
      <p>Cliente que mais gera receita: <strong>${esc(ctx.kpis.topClient?.name ?? "—")}</strong>${ctx.kpis.topClient ? ` (${brl(ctx.kpis.topClient.amount)})` : ""}</p>
      <p>Serviço mais rentável: <strong>${esc(ctx.kpis.topService?.name ?? "—")}</strong>${ctx.kpis.topService ? ` (${brl(ctx.kpis.topService.profit)})` : ""}</p>`;
  } else if (kind === "fluxo") {
    body = `
      <h2>Resumo</h2>
      <div class="cards">${card("Entradas", brl(ctx.kpis.received))}${card("Saídas", brl(ctx.kpis.expenses))}${card("Saldo", brl(ctx.kpis.received - ctx.kpis.expenses))}</div>
      <h2>Entradas</h2>
      ${
        ctx.payments.length
          ? `<table><thead><tr><th>Data</th><th>Observação</th><th class="num">Valor</th></tr></thead><tbody>
              ${ctx.payments.map((p) => `<tr><td>${dateBR(p.paid_at)}</td><td>${esc(p.notes ?? "-")}</td><td class="num">${brl(Number(p.amount))}</td></tr>`).join("")}
            </tbody></table>`
          : '<p class="muted">Nenhum recebimento no período.</p>'
      }
      <h2>Saídas</h2>
      ${
        ctx.expenses.length
          ? `<table><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th class="num">Valor</th></tr></thead><tbody>
              ${ctx.expenses.map((e) => `<tr><td>${dateBR(e.spent_at)}</td><td>${esc(expenseCategoryLabel(e.category))}</td><td>${esc(e.description)}</td><td class="num">${brl(Number(e.amount))}</td></tr>`).join("")}
            </tbody></table>`
          : '<p class="muted">Nenhuma despesa no período.</p>'
      }`;
  } else if (kind === "receber") {
    const pending = active.filter((w) => w.pending > 0).sort((a, b) => b.pending - a.pending);
    body = `
      <h2>Saldos em aberto</h2>
      <div class="cards">${card("Total pendente", brl(ctx.kpis.pending))}${card("Obras em aberto", String(pending.length))}${card("Recebido", brl(ctx.kpis.received))}</div>
      ${pending.length ? worksTable(pending) : '<p class="muted">Nenhum saldo pendente. 🎉</p>'}`;
  } else if (kind === "pagar") {
    body = `
      <h2>Despesas</h2>
      <div class="cards">${card("Total de despesas", brl(ctx.kpis.expenses))}${card("Lançamentos", String(ctx.expenses.length))}</div>
      ${
        ctx.expenses.length
          ? `<table><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th class="num">Valor</th></tr></thead><tbody>
              ${ctx.expenses.map((e) => `<tr><td>${dateBR(e.spent_at)}</td><td>${esc(expenseCategoryLabel(e.category))}</td><td>${esc(e.description)}</td><td class="num">${brl(Number(e.amount))}</td></tr>`).join("")}
            </tbody></table>`
          : '<p class="muted">Nenhuma despesa lançada.</p>'
      }`;
  } else {
    body = `
      <h2>Lucro por mês</h2>
      <table>
        <thead><tr><th>Mês</th><th class="num">Recebido</th><th class="num">Despesas</th><th class="num">Lucro</th><th class="num">Obras</th></tr></thead>
        <tbody>
          ${ctx.monthly
            .map(
              (m) =>
                `<tr><td>${esc(m.name)}</td><td class="num">${brl(m.received)}</td><td class="num">${brl(m.expenses)}</td><td class="num">${brl(m.profit)}</td><td class="num">${m.works}</td></tr>`,
            )
            .join("")}
        </tbody>
      </table>
      <h2>Resultado do período</h2>
      <div class="cards">${card("Faturamento", brl(ctx.kpis.revenue))}${card("Lucro estimado", brl(ctx.kpis.profit))}${card("Margem", `${ctx.kpis.margin}%`)}</div>`;
  }

  return `<style>${CSS}</style><div class="doc">${header(ctx, meta.label)}${body}${foot}</div>`;
}
