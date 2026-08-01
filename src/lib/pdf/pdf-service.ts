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

export function buildPrintableHTML(bodyHtml: string, options?: { title?: string; css?: string }): string {
  if (isFullDocument(bodyHtml)) return bodyHtml;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${options?.title ?? "Documento"}</title>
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
 * Gera o PDF integralmente em memória e só então inicia o download.
 * Sem preview interno em nenhuma plataforma (desktop, Android, iOS e PWA).
 */
export async function generatePdfDocument(input: PdfDocumentInput): Promise<void> {
  const label = input.title ?? "Documento";
  const fileName = safePdfFileName(input.fileName);
  const loadingToast = toast.loading(`Gerando PDF de ${label}...`);

  // superfície de renderização fora da tela (não é preview)
  const element = document.createElement("div");
  element.innerHTML = buildPrintableHTML(input.html, { title: label, css: input.css });
  element.setAttribute("aria-hidden", "true");
  element.style.cssText =
    "position:fixed;left:-10000px;top:0;width:210mm;padding:0;margin:0;box-sizing:border-box;background:#fff;z-index:-1;";
  document.body.appendChild(element);

  try {
    const mod = await import("html2pdf.js");
    const html2pdf: any = (mod as any).default || mod;

    const blob: Blob = await html2pdf()
      .set({
        margin: [10, 10, 10, 10],
        filename: fileName,
        image: { type: "jpeg", quality: 0.92 },
        html2canvas: {
          scale: Math.min(2, (globalThis.devicePixelRatio || 1) > 1 ? 2 : 1.5),
          useCORS: true,
          letterRendering: true,
          logging: false,
          backgroundColor: "#ffffff",
          imageTimeout: 20000,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: input.orientation ?? "portrait",
          compress: true,
        },
        pagebreak: { mode: ["css", "legacy"], avoid: ["tr", "img", "figure", ".card", ".avoid-break"] },
      })
      .from(element)
      .outputPdf("blob");

    downloadBlob(blob, fileName);
    toast.dismiss(loadingToast);
    toast.success(`PDF "${fileName}" baixado. Abra no seu visualizador de PDF.`);
  } catch (err) {
    console.error("[pdf-service] Falha ao gerar PDF:", { fileName, title: label, error: err });
    toast.dismiss(loadingToast);
    toast.error(PDF_ERROR_MESSAGE);
    throw err;
  } finally {
    element.remove(); // libera o DOM temporário
  }
}

/** Gera o PDF a partir do conteúdo de um elemento do DOM. */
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
  await generatePdfDocument({ html, fileName, ...options });
}

/** Gera vários PDFs em sequência (aguarda cada arquivo ficar pronto). */
export async function generatePdfBatch(docs: PdfDocumentInput[]): Promise<void> {
  for (const doc of docs) {
    await generatePdfDocument(doc);
  }
}
