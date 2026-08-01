import { toast } from "sonner";

/**
 * SERVIÇO CENTRAL DE GERAÇÃO DE PDF
 * ---------------------------------
 * Único ponto do sistema responsável por:
 *  1. montar o documento HTML          2. gerar o arquivo PDF (em memória)
 *  3. criar o Blob                     4. iniciar o download automático
 *  5. liberar a memória (Object URL)   6. padronizar o nome do arquivo
 *
 * Nunca abre preview interno, iframe, modal ou nova aba: o arquivo baixado
 * é aberto pelo aplicativo padrão de PDF do dispositivo (Android/iOS/desktop).
 */

export const PDF_ERROR_MESSAGE = "Não foi possível gerar o PDF. Tente novamente.";

export interface PdfDocumentInput {
  /** HTML completo ou fragmento do documento. */
  html: string;
  /** Nome do arquivo (com ou sem .pdf) — use buildPdfFileName para padronizar. */
  fileName: string;
  /** Rótulo exibido nas mensagens ao usuário. */
  title?: string;
  /** CSS extra aplicado quando o html é apenas um fragmento. */
  css?: string;
  /** Orientação da página. */
  orientation?: "portrait" | "landscape";
  /** HTML extra injetado no <head> (ex.: folhas de estilo do app). */
  headHtml?: string;
}

/** Copia as folhas de estilo do app para uso dentro do iframe de renderização. */
export function collectAppStyles(): string {
  if (typeof document === "undefined") return "";
  return Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((n) => n.outerHTML)
    .join("\n");
}

/* ------------------------------------------------------------------ */
/* Nomes de arquivo padronizados                                       */
/* ------------------------------------------------------------------ */

const slug = (v: unknown, fallback = "") =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 60) || fallback;

const stamp = (d: Date | string | number = new Date()) => {
  const date = d instanceof Date ? d : new Date(d);
  const valid = isNaN(date.getTime()) ? new Date() : date;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${valid.getFullYear()}-${p(valid.getMonth() + 1)}-${p(valid.getDate())}`;
};

/**
 * Monta o nome no padrão: `Prefixo_Referencia_Cliente_Data.pdf`
 * Ex.: Orcamento_Reforma-Sala_Maria_Silva_2026-08-01.pdf
 */
export function buildPdfFileName(opts: {
  prefix: string;
  reference?: string | null;
  client?: string | null;
  date?: Date | string | number;
}): string {
  const parts = [slug(opts.prefix, "Documento"), slug(opts.reference), slug(opts.client), stamp(opts.date)].filter(
    Boolean
  );
  return `${parts.join("_")}.pdf`;
}

/** Atalhos de nomenclatura oficial por tipo de documento. */
export const pdfFileNames = {
  budget: (client?: string | null, title?: string | null, date?: Date | string) =>
    buildPdfFileName({ prefix: "Orcamento", reference: title, client, date }),
  project: (client?: string | null, project?: string | null, date?: Date | string) =>
    buildPdfFileName({ prefix: "Projeto_Completo", reference: project, client, date }),
  serviceOrder: (osNumber?: string | null, client?: string | null, date?: Date | string) =>
    buildPdfFileName({ prefix: "OS", reference: osNumber, client, date }),
  report: (kind: string, client?: string | null, date?: Date | string) =>
    buildPdfFileName({ prefix: "Relatorio", reference: kind, client, date }),
  warranty: (client?: string | null, date?: Date | string) =>
    buildPdfFileName({ prefix: "Garantia", client, date }),
  generic: (prefix: string, reference?: string | null, client?: string | null, date?: Date | string) =>
    buildPdfFileName({ prefix, reference, client, date }),
};

/** Garante extensão .pdf e caracteres seguros em nomes já prontos. */
export function safePdfFileName(name: string): string {
  const base = String(name || "documento")
    .replace(/\.pdf$/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  return `${base || "documento"}.pdf`;
}

/* ------------------------------------------------------------------ */
/* Montagem do HTML                                                    */
/* ------------------------------------------------------------------ */

const isFullDocument = (html: string) => /<html[\s>]/i.test(html);

export function buildPrintableHTML(
  bodyHtml: string,
  options?: { title?: string; css?: string; headHtml?: string }
): string {
  if (isFullDocument(bodyHtml)) return bodyHtml;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${options?.title ?? "Documento"}</title>
${options?.headHtml ?? ""}
<style>
  *{box-sizing:border-box}
  body{font-family:system-ui,-apple-system,sans-serif;color:#0f172a;line-height:1.5;margin:0;padding:16px;font-size:12px;background:#fff}
  h1,h2,h3{color:#0f172a;margin:0 0 8px}
  table{width:100%;border-collapse:collapse}
  img{max-width:100%}
  .no-print{display:none!important}
  ${options?.css ?? ""}
</style></head><body>${bodyHtml}</body></html>`;
}

/* ------------------------------------------------------------------ */
/* Download                                                            */
/* ------------------------------------------------------------------ */

/** Dispara o download de um Blob e libera a Object URL na sequência. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url); // libera memória após o download
  }, 4000);
}

/**
 * Renderiza o HTML em um iframe isolado (sem herdar o CSS do app, que usa
 * cores oklch não suportadas por renderizadores antigos) e devolve o Blob.
 */
async function renderHtmlToPdfBlob(
  fullHtml: string,
  orientation: "portrait" | "landscape"
): Promise<Blob> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none;z-index:-1;";
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(fullHtml);
    doc.close();

    // aguarda fontes e imagens
    await new Promise<void>((resolve) => {
      if (doc.readyState === "complete") resolve();
      else iframe.addEventListener("load", () => resolve(), { once: true });
      setTimeout(resolve, 3000);
    });
    try {
      await (doc as any).fonts?.ready;
    } catch {
      /* fontes indisponíveis: segue a geração */
    });
    const imgs = Array.from(doc.images);
    await Promise.all(
      imgs.map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) return resolve();
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
            setTimeout(resolve, 15000);
          })
      )
    );

    const body = doc.body;
    body.style.background = "#ffffff";
    const height = Math.max(body.scrollHeight, doc.documentElement.scrollHeight, 1);
    iframe.style.height = `${height + 40}px`;

    const scale = Math.min(2, Math.max(1.5, globalThis.devicePixelRatio || 1));
    const canvas = await html2canvas(body, {
      scale,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      logging: false,
      imageTimeout: 20000,
      windowWidth: 794,
      width: 794,
      height,
    });

    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation, compress: true });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const contentW = pageW - margin * 2;
    const contentH = pageH - margin * 2;

    const pxPerMm = canvas.width / contentW;
    const sliceHeightPx = Math.floor(contentH * pxPerMm);

    let offset = 0;
    let page = 0;
    while (offset < canvas.height) {
      const sliceH = Math.min(sliceHeightPx, canvas.height - offset);
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = sliceH;
      const ctx = slice.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, offset, canvas.width, sliceH, 0, 0, canvas.width, sliceH);

      const data = slice.toDataURL("image/jpeg", 0.92);
      if (page > 0) pdf.addPage();
      pdf.addImage(data, "JPEG", margin, margin, contentW, sliceH / pxPerMm, undefined, "FAST");

      slice.width = 0;
      slice.height = 0;
      offset += sliceH;
      page += 1;
      if (page > 200) break; // guarda contra loops em documentos gigantes
    }

    canvas.width = 0;
    canvas.height = 0;
    return pdf.output("blob") as Blob;
  } finally {
    iframe.remove();
  }
}

/**
 * Gera o PDF integralmente em memória e só então inicia o download.
 * Sem preview interno em nenhuma plataforma (desktop, Android, iOS e PWA).
 */
export async function generatePdfDocument(input: PdfDocumentInput): Promise<void> {
  const label = input.title ?? "Documento";
  const fileName = safePdfFileName(input.fileName);
  const loadingToast = toast.loading(`Gerando PDF de ${label}...`);

  try {
    const fullHtml = buildPrintableHTML(input.html, {
      title: label,
      css: input.css,
      headHtml: input.headHtml,
    });
    const blob = await renderHtmlToPdfBlob(fullHtml, input.orientation ?? "portrait");

    downloadBlob(blob, fileName);
    toast.dismiss(loadingToast);
    toast.success(`PDF "${fileName}" baixado. Abra no seu visualizador de PDF.`);
  } catch (err) {
    console.error("[pdf-service] Falha ao gerar PDF:", { fileName, title: label, error: err });
    toast.dismiss(loadingToast);
    toast.error(PDF_ERROR_MESSAGE);
    throw err;
  }
}


/** Gera o PDF a partir do conteúdo de um elemento do DOM (mantém o estilo do app). */
export async function generatePdfFromElement(
  elementId: string,
  fileName: string,
  options?: { title?: string; css?: string; orientation?: "portrait" | "landscape" }
): Promise<void> {
  const html = document.getElementById(elementId)?.innerHTML;
  if (!html) {
    console.error("[pdf-service] Elemento não encontrado para exportação:", elementId);
    toast.error(PDF_ERROR_MESSAGE);
    return;
  }
  await generatePdfDocument({ html, fileName, headHtml: collectAppStyles(), ...options });
}

/** Gera vários PDFs em sequência (aguarda cada arquivo ficar pronto). */
export async function generatePdfBatch(docs: PdfDocumentInput[]): Promise<void> {
  for (const doc of docs) {
    await generatePdfDocument(doc);
  }
}
