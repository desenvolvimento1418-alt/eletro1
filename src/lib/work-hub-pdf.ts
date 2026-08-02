import { brl, dateBR, dateTimeBR } from "@/lib/format";
import { parseChecklist, checkStateMeta } from "@/lib/service-order";
import { occurrenceMeta, paymentMethodLabel, type FinanceSummary, type ProgressSummary } from "@/lib/work-hub";
import { categoryMeta } from "@/lib/photo-categories";

const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const CSS = `
  .doc { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; font-size: 12px; line-height: 1.55; }
  .doc h1 { font-size: 19px; color: #1e3a8a; margin: 0 0 2px; }
  .doc h2 { font-size: 13px; color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin: 16px 0 8px; text-transform: uppercase; letter-spacing: .04em; }
  .head { display: flex; justify-content: space-between; gap: 16px; border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; }
  .logo { max-height: 60px; max-width: 150px; object-fit: contain; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; font-size: 11px; }
  th { background: #f1f5f9; }
  .muted { color: #64748b; font-style: italic; }
  .row { display: flex; gap: 6px; }
  .row .lbl { font-weight: 700; color: #475569; min-width: 130px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 24px; }
  .photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .photos img { width: 100%; height: 115px; object-fit: cover; border: 1px solid #cbd5e1; border-radius: 4px; }
  .photos figure { margin: 0; }
  .photos figcaption { font-size: 9px; color: #475569; margin-top: 2px; }
  .box { border: 1px solid #cbd5e1; border-radius: 4px; padding: 8px; white-space: pre-wrap; }
  .sig { margin-top: 30px; text-align: center; }
  .sig .line { border-top: 1px solid #0f172a; width: 60%; margin: 40px auto 4px; font-weight: 700; padding-top: 4px; }
  .foot { margin-top: 16px; border-top: 1px solid #cbd5e1; padding-top: 6px; font-size: 10px; color: #64748b; }
`;

export type HubDocContext = {
  profile: any;
  client: any;
  project: any;
  order: any;
  work: any;
  budget: any;
  materials: any[];
  services: any[];
  occurrences: any[];
  payments: any[];
  photos: any[];
  finance: FinanceSummary;
  progress: ProgressSummary;
  timeSummary?: { netMs: number; pausedMs: number; totalMs: number } | null;
};

const header = (ctx: HubDocContext, title: string) => `
  <div class="head">
    <div>
      ${ctx.profile?.logo_url ? `<img class="logo" src="${esc(ctx.profile.logo_url)}" />` : ""}
      <div><strong>${esc(ctx.profile?.company_name || ctx.profile?.full_name || "Serviços Elétricos")}</strong></div>
      ${ctx.profile?.phone ? `<div>${esc(ctx.profile.phone)}</div>` : ""}
      ${ctx.profile?.email ? `<div>${esc(ctx.profile.email)}</div>` : ""}
    </div>
    <div style="text-align:right">
      <h1>${esc(title)}</h1>
      ${ctx.order?.os_number ? `<div><strong>${esc(ctx.order.os_number)}</strong></div>` : ""}
      <div>${esc(dateBR(new Date()))}</div>
    </div>
  </div>
  <h2>Identificação</h2>
  <div class="grid2">
    <div class="row"><span class="lbl">Cliente</span><span>${esc(ctx.client?.name || "—")}</span></div>
    <div class="row"><span class="lbl">Obra</span><span>${esc(ctx.project?.name || ctx.budget?.title || "—")}</span></div>
    <div class="row"><span class="lbl">Endereço</span><span>${esc(ctx.project?.address || ctx.client?.address || "—")}</span></div>
    <div class="row"><span class="lbl">Responsável</span><span>${esc(ctx.order?.electrician || ctx.work?.assignee || ctx.profile?.full_name || "—")}</span></div>
  </div>`;

const fmtMs = (ms: number) => {
  const total = Math.max(0, Math.round(ms / 60000));
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}min`;
};

/** Relatório final da execução da obra. */
export function buildFinalReportHTML(ctx: HubDocContext): string {
  const checklist = parseChecklist(ctx.order?.execution_checklist);
  const itemsTable = (list: any[]) =>
    list.length
      ? `<table><thead><tr><th>Descrição</th><th>Un.</th><th>Qtd.</th><th>Total</th></tr></thead><tbody>${list
          .map(
            (i) =>
              `<tr><td>${esc(i.description)}</td><td>${esc(i.unit)}</td><td>${esc(i.quantity)}</td><td>${brl(i.total)}</td></tr>`
          )
          .join("")}</tbody></table>`
      : `<p class="muted">Nenhum item.</p>`;

  return `<div class="doc"><style>${CSS}</style>
    ${header(ctx, "RELATÓRIO FINAL DE OBRA")}

    <h2>Resumo da execução</h2>
    <div class="grid2">
      <div class="row"><span class="lbl">Conclusão</span><span>${ctx.progress.percent}%</span></div>
      <div class="row"><span class="lbl">Checklist</span><span>${ctx.progress.checklistDone}/${ctx.progress.checklistTotal} etapas</span></div>
      <div class="row"><span class="lbl">Serviços concluídos</span><span>${ctx.progress.servicesDone}/${ctx.progress.servicesTotal}</span></div>
      <div class="row"><span class="lbl">Data agendada</span><span>${ctx.work?.scheduled_date ? esc(dateBR(ctx.work.scheduled_date)) : "—"}</span></div>
      ${
        ctx.timeSummary
          ? `<div class="row"><span class="lbl">Tempo executado</span><span>${fmtMs(ctx.timeSummary.netMs)}</span></div>
             <div class="row"><span class="lbl">Tempo de pausas</span><span>${fmtMs(ctx.timeSummary.pausedMs)}</span></div>`
          : ""
      }
    </div>

    <h2>Serviços executados</h2>
    ${itemsTable(ctx.services)}

    <h2>Materiais aplicados</h2>
    ${itemsTable(ctx.materials)}

    <h2>Checklist técnico</h2>
    ${
      checklist.length
        ? `<table><thead><tr><th>Etapa</th><th>Situação</th><th>Observação</th></tr></thead><tbody>${checklist
            .map(
              (c) =>
                `<tr><td>${esc(c.label)}</td><td>${esc(checkStateMeta(c.state).label)}</td><td>${esc(c.note || "—")}</td></tr>`
            )
            .join("")}</tbody></table>`
        : `<p class="muted">Checklist não preenchido.</p>`
    }

    <h2>Ocorrências</h2>
    ${
      ctx.occurrences.length
        ? `<table><thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th><th>Responsável</th></tr></thead><tbody>${ctx.occurrences
            .map(
              (o) =>
                `<tr><td>${esc(dateTimeBR(o.occurred_at))}</td><td>${esc(occurrenceMeta(o.kind).label)}</td><td>${esc(
                  o.description
                )}</td><td>${esc(o.responsible || "—")}</td></tr>`
            )
            .join("")}</tbody></table>`
        : `<p class="muted">Nenhuma ocorrência registrada.</p>`
    }

    <h2>Observações técnicas</h2>
    <div class="box">${esc(ctx.order?.technical_notes || "Sem observações.")}</div>

    <h2>Financeiro</h2>
    <div class="grid2">
      <div class="row"><span class="lbl">Valor contratado</span><span>${brl(ctx.finance.contracted)}</span></div>
      <div class="row"><span class="lbl">Valor recebido</span><span>${brl(ctx.finance.received)}</span></div>
      <div class="row"><span class="lbl">Saldo pendente</span><span>${brl(ctx.finance.pending)}</span></div>
    </div>

    <div class="sig">
      ${ctx.order?.client_signature_data ? `<img src="${esc(ctx.order.client_signature_data)}" style="max-height:70px" />` : ""}
      <div class="line">${esc(ctx.order?.client_signature_name || ctx.client?.name || "Cliente")}</div>
      <div>Ciente da conclusão dos serviços</div>
    </div>

    <div class="foot">Documento emitido em ${esc(dateTimeBR(new Date()))}.</div>
  </div>`;
}

/** Relatório fotográfico (antes, durante, depois). */
export function buildPhotoReportHTML(ctx: HubDocContext): string {
  const groups = ["antes", "durante", "depois"];
  const others = ctx.photos.filter((p) => !groups.includes(p.category));

  const block = (title: string, list: any[]) =>
    list.length
      ? `<h2>${esc(title)}</h2><div class="photos">${list
          .map(
            (p) =>
              `<figure><img src="${esc(p.photo_url)}" /><figcaption>${esc(
                [p.room_name, p.caption, dateBR(p.created_at)].filter(Boolean).join(" • ")
              )}</figcaption></figure>`
          )
          .join("")}</div>`
      : "";

  return `<div class="doc"><style>${CSS}</style>
    ${header(ctx, "RELATÓRIO FOTOGRÁFICO")}
    ${groups.map((g) => block(categoryMeta(g).label, ctx.photos.filter((p) => p.category === g))).join("")}
    ${block("Outros registros", others)}
    ${ctx.photos.length === 0 ? `<p class="muted">Nenhuma foto registrada nesta obra.</p>` : ""}
    <div class="foot">Documento emitido em ${esc(dateTimeBR(new Date()))}.</div>
  </div>`;
}

/** Termo de garantia dos serviços executados. */
export function buildWarrantyHTML(ctx: HubDocContext): string {
  const months = Number(ctx.order?.warranty_months ?? 12);
  const start = ctx.order?.worker_signed_at || ctx.order?.client_signed_at || new Date().toISOString();
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);

  return `<div class="doc"><style>${CSS}</style>
    ${header(ctx, "TERMO DE GARANTIA")}

    <h2>Cobertura</h2>
    <p>
      Os serviços elétricos executados nesta obra possuem garantia de
      <strong>${months} ${months === 1 ? "mês" : "meses"}</strong>, contados a partir de
      <strong>${esc(dateBR(start))}</strong>, com validade até <strong>${esc(dateBR(end.toISOString()))}</strong>.
    </p>

    <h2>Serviços cobertos</h2>
    ${
      ctx.services.length
        ? `<ul>${ctx.services.map((s) => `<li>${esc(s.description)}</li>`).join("")}</ul>`
        : `<p class="muted">Sem serviços listados.</p>`
    }

    <h2>Condições</h2>
    <div class="box">${esc(
      ctx.order?.warranty_terms ||
        `A garantia cobre defeitos de execução dos serviços descritos acima.
Não estão cobertos: mau uso das instalações, intervenções de terceiros, sobrecarga de circuitos, descargas atmosféricas, danos causados por infiltração, materiais fornecidos pelo cliente e desgaste natural de componentes.
Para acionar a garantia, o cliente deve entrar em contato informando o número da Ordem de Serviço.`
    )}</div>

    <div class="sig">
      <div class="line">${esc(ctx.profile?.company_name || ctx.profile?.full_name || "Responsável técnico")}</div>
      <div>${esc(ctx.profile?.crea_cft || "")}</div>
    </div>

    <div class="foot">Documento emitido em ${esc(dateTimeBR(new Date()))}.</div>
  </div>`;
}

/* ------------------------ Relatório financeiro ------------------------ */

export type FinanceDocContext = {
  profile: any;
  client: any;
  project: any;
  budget: any;
  payments: any[];
  finance: { contracted: number; received: number; pending: number; percent: number; status?: { label: string } };
};

/** Relatório financeiro da obra: contratado, recebido, saldo e histórico. */
export function buildFinanceReportHTML(ctx: FinanceDocContext): string {
  const head = `
    <div class="head">
      <div>
        ${ctx.profile?.logo_url ? `<img class="logo" src="${esc(ctx.profile.logo_url)}" />` : ""}
        <div><strong>${esc(ctx.profile?.company_name || ctx.profile?.full_name || "Serviços Elétricos")}</strong></div>
        ${ctx.profile?.phone ? `<div>${esc(ctx.profile.phone)}</div>` : ""}
      </div>
      <div style="text-align:right">
        <h1>RELATÓRIO FINANCEIRO</h1>
        <div>${esc(dateTimeBR(new Date()))}</div>
      </div>
    </div>`;

  const rows = ctx.payments.length
    ? ctx.payments
        .map(
          (p) =>
            `<tr><td>${esc(dateBR(p.paid_at))}${p.paid_time ? ` ${esc(String(p.paid_time).slice(0, 5))}` : ""}</td>` +
            `<td>${esc(paymentMethodLabel(p.method))}</td><td>${brl(p.amount)}</td><td>${esc(p.notes || "—")}</td></tr>`,
        )
        .join("")
    : `<tr><td colspan="4" class="muted">Nenhum pagamento registrado.</td></tr>`;

  return `<div class="doc"><style>${CSS}</style>
    ${head}

    <h2>Identificação</h2>
    <div class="grid2">
      <div class="row"><span class="lbl">Cliente</span><span>${esc(ctx.client?.name || "—")}</span></div>
      <div class="row"><span class="lbl">Obra</span><span>${esc(ctx.project?.name || "—")}</span></div>
      <div class="row"><span class="lbl">Endereço</span><span>${esc(ctx.project?.address || "—")}</span></div>
      <div class="row"><span class="lbl">Orçamento</span><span>${esc(ctx.budget?.title || "—")}</span></div>
    </div>

    <h2>Resumo</h2>
    <div class="grid2">
      <div class="row"><span class="lbl">Valor contratado</span><span>${brl(ctx.finance.contracted)}</span></div>
      <div class="row"><span class="lbl">Valor recebido</span><span>${brl(ctx.finance.received)}</span></div>
      <div class="row"><span class="lbl">Saldo pendente</span><span>${brl(ctx.finance.pending)}</span></div>
      <div class="row"><span class="lbl">Percentual recebido</span><span>${ctx.finance.percent}%</span></div>
      ${ctx.finance.status ? `<div class="row"><span class="lbl">Situação</span><span>${esc(ctx.finance.status.label)}</span></div>` : ""}
    </div>

    <h2>Histórico de pagamentos</h2>
    <table><thead><tr><th>Data / hora</th><th>Forma</th><th>Valor</th><th>Observações</th></tr></thead><tbody>${rows}</tbody></table>

    <div class="foot">Documento emitido em ${esc(dateTimeBR(new Date()))}.</div>
  </div>`;
}
