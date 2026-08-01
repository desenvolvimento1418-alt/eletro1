import { brl, dateBR, dateTimeBR } from "@/lib/format";
import { checkStateMeta, osStatusMeta, parseChecklist } from "@/lib/service-order";
import type { ServiceOrderRow } from "@/hooks/useServiceOrders";

export type OSPdfItem = {
  item_kind: string;
  description: string;
  unit: string;
  quantity: number;
  unit_price: number;
  total: number;
  origin?: string | null;
};

export type OSPdfPhoto = { photo_url: string; caption: string | null; category: string; room_name?: string | null };

export type OSPdfInput = {
  order: ServiceOrderRow;
  profile: any;
  items: OSPdfItem[];
  rooms: any[];
  points: any[];
  photos: OSPdfPhoto[];
};

const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const row = (label: string, value: unknown) =>
  value ? `<div class="row"><span class="lbl">${esc(label)}</span><span>${esc(value)}</span></div>` : "";

export function buildServiceOrderHTML({ order, profile, items, rooms, points, photos }: OSPdfInput): string {
  const client = order.client;
  const work = order.work;
  const materials = items.filter((i) => i.item_kind === "material");
  const services = items.filter((i) => i.item_kind !== "material");
  const checklist = parseChecklist(order.execution_checklist);
  const status = osStatusMeta(order.status);

  const itemsTable = (list: OSPdfItem[], showPrice: boolean) =>
    list.length
      ? `<table>
          <thead><tr><th>Descrição</th><th>Un.</th><th>Qtd.</th>${showPrice ? "<th>Valor</th><th>Total</th>" : ""}</tr></thead>
          <tbody>${list
            .map(
              (i) =>
                `<tr><td>${esc(i.description)}${i.origin === "manual" ? ' <em>(manual)</em>' : ""}</td><td>${esc(i.unit)}</td><td>${esc(
                  i.quantity
                )}</td>${showPrice ? `<td>${brl(i.unit_price)}</td><td>${brl(i.total)}</td>` : ""}</tr>`
            )
            .join("")}</tbody>
        </table>`
      : `<p class="muted">Nenhum item registrado.</p>`;

  const roomsTable = rooms.length
    ? `<table>
        <thead><tr><th>Ambiente</th><th>Área</th><th>Distância ao quadro</th><th>Pontos</th></tr></thead>
        <tbody>${rooms
          .map((r) => {
            const rp = points.filter((p) => p.room_id === r.id);
            const qty = rp.reduce((s, p) => s + (Number(p.quantity) || 0), 0);
            return `<tr><td>${esc(r.name)}</td><td>${r.area ? `${esc(r.area)} m²` : "—"}</td><td>${
              r.distance_to_panel_m ? `${esc(r.distance_to_panel_m)} m` : "—"
            }</td><td>${qty || "—"}</td></tr>`;
          })
          .join("")}</tbody>
      </table>`
    : `<p class="muted">Nenhum ambiente cadastrado.</p>`;

  const pointsList = points.length
    ? `<ul class="cols">${points
        .map(
          (p) =>
            `<li>${esc(p.name || p.point_type)} — ${esc(p.quantity)}x${p.power_w ? ` (${esc(p.power_w)} W)` : ""}</li>`
        )
        .join("")}</ul>`
    : "";

  const checklistTable = checklist.length
    ? `<table>
        <thead><tr><th>Item</th><th>Situação</th><th>Observação</th></tr></thead>
        <tbody>${checklist
          .map(
            (c) =>
              `<tr><td>${esc(c.label)}</td><td>${esc(checkStateMeta(c.state).icon)} ${esc(
                checkStateMeta(c.state).label
              )}</td><td>${esc(c.note || "—")}</td></tr>`
          )
          .join("")}</tbody>
      </table>`
    : `<p class="muted">Checklist não preenchido.</p>`;

  const photosBlock = photos.length
    ? `<div class="photos">${photos
        .map(
          (p) =>
            `<figure><img src="${esc(p.photo_url)}" /><figcaption>${esc(
              [p.category, p.room_name, p.caption].filter(Boolean).join(" • ") || "Foto da obra"
            )}</figcaption></figure>`
        )
        .join("")}</div>`
    : "";

  const totalGeral = items.reduce((s, i) => s + (Number(i.total) || 0), 0);

  return `
  <div class="os-doc">
    <style>
      .os-doc { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; font-size: 12px; line-height: 1.5; }
      .os-doc h1 { font-size: 20px; color: #1e3a8a; margin: 0; }
      .os-doc h2 { font-size: 13px; color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin: 18px 0 8px; text-transform: uppercase; letter-spacing: .04em; }
      .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; }
      .logo { max-height: 64px; max-width: 160px; object-fit: contain; }
      .os-tag { text-align: right; }
      .os-tag .num { font-size: 16px; font-weight: 800; color: #1e3a8a; }
      .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #e2e8f0; font-weight: 700; font-size: 11px; }
      .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; }
      .row { display: flex; gap: 6px; }
      .row .lbl { font-weight: 700; color: #475569; min-width: 130px; }
      table { width: 100%; border-collapse: collapse; margin-top: 6px; }
      th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; font-size: 11px; }
      th { background: #f1f5f9; }
      .muted { color: #64748b; font-style: italic; }
      .cols { columns: 2; margin: 6px 0 0 16px; padding: 0; font-size: 11px; }
      .photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
      .photos figure { margin: 0; }
      .photos img { width: 100%; height: 110px; object-fit: cover; border: 1px solid #cbd5e1; border-radius: 4px; }
      .photos figcaption { font-size: 9px; color: #475569; margin-top: 2px; }
      .notes { white-space: pre-wrap; border: 1px solid #cbd5e1; border-radius: 4px; padding: 8px; min-height: 30px; }
      .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 26px; text-align: center; }
      .sig img { max-height: 70px; }
      .sig .line { border-top: 1px solid #0f172a; margin-top: 6px; padding-top: 4px; font-weight: 700; }
      .foot { margin-top: 18px; border-top: 1px solid #cbd5e1; padding-top: 6px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
      .total { text-align: right; font-weight: 800; margin-top: 4px; }
    </style>

    <div class="head">
      <div>
        ${profile?.logo_url ? `<img class="logo" src="${esc(profile.logo_url)}" />` : ""}
        <div><strong>${esc(profile?.company_name || profile?.full_name || "Serviços Elétricos")}</strong></div>
        ${row("CNPJ/CPF", profile?.document)}
        ${row("Telefone", profile?.phone)}
        ${row("E-mail", profile?.email)}
        ${row("CREA/CFT", profile?.crea_cft)}
        ${row("Endereço", profile?.address)}
      </div>
      <div class="os-tag">
        <h1>ORDEM DE SERVIÇO</h1>
        <div class="num">${esc(order.os_number)}</div>
        <div>Emissão: ${esc(dateBR(order.issued_at))}</div>
        <div class="badge">${esc(status.icon)} ${esc(status.label)}</div>
      </div>
    </div>

    <h2>Cliente</h2>
    <div class="grid2">
      ${row("Nome", client?.name)}
      ${row("CPF/CNPJ", client?.document)}
      ${row("Telefone", client?.phone)}
      ${row("WhatsApp", client?.whatsapp)}
      ${row("E-mail", client?.email)}
      ${row("Endereço", [client?.address, client?.city, client?.state].filter(Boolean).join(", "))}
      ${row("Localização", order.location)}
    </div>

    <h2>Dados da obra</h2>
    <div class="grid2">
      ${row("Projeto", order.project?.name)}
      ${row("Tipo(s) de serviço", order.service_types)}
      ${row("Prioridade", order.priority)}
      ${row("Prazo previsto", order.due_date ? dateBR(order.due_date) : "")}
      ${row("Data agendada", work?.scheduled_date ? dateBR(work.scheduled_date) : "")}
      ${row("Horário previsto", [work?.start_time, work?.end_time].filter(Boolean).join(" às "))}
      ${row("Responsável técnico", order.technical_manager)}
      ${row("Eletricista responsável", order.electrician)}
      ${row("Equipe", order.team)}
      ${row("Orçamento", order.budget ? `${order.budget.title} (V${order.budget.version}) — ${brl(order.budget.grand_total)}` : "")}
    </div>
    ${order.service_description ? `<div class="notes" style="margin-top:8px">${esc(order.service_description)}</div>` : ""}

    <h2>Levantamento</h2>
    ${roomsTable}
    ${pointsList}

    <h2>Serviços</h2>
    ${itemsTable(services, true)}

    <h2>Materiais</h2>
    ${itemsTable(materials, true)}
    <div class="total">Total geral: ${brl(totalGeral)}</div>

    <h2>Checklist de execução</h2>
    ${checklistTable}

    ${photos.length ? `<h2>Fotos da obra</h2>${photosBlock}` : ""}

    <h2>Observações</h2>
    ${order.technical_notes ? `<p><strong>Técnicas:</strong></p><div class="notes">${esc(order.technical_notes)}</div>` : ""}
    ${order.occurrences ? `<p><strong>Ocorrências:</strong></p><div class="notes">${esc(order.occurrences)}</div>` : ""}
    ${order.pending_items ? `<p><strong>Pendências:</strong></p><div class="notes">${esc(order.pending_items)}</div>` : ""}
    ${
      !order.technical_notes && !order.occurrences && !order.pending_items
        ? `<p class="muted">Sem observações registradas.</p>`
        : ""
    }

    <div class="sigs">
      <div class="sig">
        ${order.client_signature_data ? `<img src="${esc(order.client_signature_data)}" />` : "<div style='height:70px'></div>"}
        <div class="line">${esc(order.client_signature_name || client?.name || "Cliente")}</div>
        <div>${order.client_signed_at ? esc(dateTimeBR(order.client_signed_at)) : "Cliente"}</div>
      </div>
      <div class="sig">
        ${order.worker_signature_data ? `<img src="${esc(order.worker_signature_data)}" />` : "<div style='height:70px'></div>"}
        <div class="line">${esc(order.worker_signature_name || order.electrician || profile?.full_name || "Responsável pela execução")}</div>
        <div>${order.worker_signed_at ? esc(dateTimeBR(order.worker_signed_at)) : "Responsável pela execução"}</div>
      </div>
    </div>

    <div class="foot">
      <span>${esc(order.os_number)}</span>
      <span>Documento emitido em ${esc(dateTimeBR(new Date()))}</span>
    </div>
  </div>`;
}
