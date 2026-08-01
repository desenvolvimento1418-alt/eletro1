import { toast } from "sonner";

export interface NativePDFExportOptions {
  htmlContent: string;
  fileName: string;
  title?: string;
}

/** Normaliza o nome do arquivo: sem acentos/espaços e sempre terminando em .pdf */
export function safePdfFileName(name: string): string {
  const base = (name || "documento")
    .replace(/\.pdf$/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  return `${base || "documento"}.pdf`;
}

/** Dispara o download de um Blob e libera a Object URL logo em seguida. */
function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  // libera a memória assim que o navegador consumir a URL
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 4000);
}

/** Monta um documento HTML completo e imprimível a partir de um fragmento. */
export function buildPrintableHTML(bodyHtml: string, options?: { title?: string; css?: string }): string {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${options?.title ?? "Documento"}</title>
<style>
  *{box-sizing:border-box}
  body{font-family:system-ui,-apple-system,sans-serif;color:#0f172a;line-height:1.5;margin:0;padding:16px;font-size:12px}
  h1,h2,h3{color:#0f172a;margin:0 0 8px}
  table{width:100%;border-collapse:collapse}
  img{max-width:100%}
  ${options?.css ?? ""}
</style></head><body>${bodyHtml}</body></html>`;
}

/**
 * Gera o PDF por completo e só então inicia o download do arquivo.
 * Não abre preview interno, modal, iframe visível ou nova aba — o arquivo
 * baixado é aberto pelo visualizador padrão do dispositivo.
 */
export async function downloadNativePDF({
  htmlContent,
  fileName,
  title = "Documento",
}: NativePDFExportOptions): Promise<void> {
  const loadingToast = toast.loading(`Gerando PDF de ${title}...`);
  const safeName = safePdfFileName(fileName);

  // container fora da tela (não é preview: apenas superfície de renderização)
  const element = document.createElement("div");
  element.innerHTML = htmlContent;
  element.setAttribute("aria-hidden", "true");
  element.style.cssText =
    "position:fixed;left:-10000px;top:0;width:210mm;padding:0;margin:0;box-sizing:border-box;background:#fff;z-index:-1;";
  document.body.appendChild(element);

  try {
    const html2pdfModule = await import("html2pdf.js");
    const html2pdf: any = (html2pdfModule as any).default || html2pdfModule;

    const opt: any = {
      margin: [10, 10, 10, 10],
      filename: safeName,
      image: { type: "jpeg", quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true, logging: false, backgroundColor: "#ffffff" },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait", compress: true },
      pagebreak: { mode: ["css", "legacy"] },
    };

    // gera o PDF integralmente em memória antes de baixar
    const worker = html2pdf().set(opt).from(element);
    const blob: Blob = await worker.outputPdf("blob");
    triggerBlobDownload(blob, safeName);

    toast.dismiss(loadingToast);
    toast.success(`PDF "${safeName}" baixado. Abra no seu visualizador de PDF.`);
  } catch (err: any) {
    toast.dismiss(loadingToast);
    toast.error(`Não foi possível gerar o PDF: ${err?.message || "erro desconhecido"}`);
    throw err;
  } finally {
    element.remove();
  }
}

/** Atalho: gera PDF a partir de um fragmento HTML (aplica o wrapper padrão). */
export async function downloadHTMLFragmentAsPDF(
  bodyHtml: string,
  fileName: string,
  options?: { title?: string; css?: string }
): Promise<void> {
  await downloadNativePDF({
    htmlContent: buildPrintableHTML(bodyHtml, options),
    fileName,
    title: options?.title,
  });
}

/** Atalho: gera PDF a partir do conteúdo de um elemento do DOM. */
export async function downloadElementAsPDF(
  elementId: string,
  fileName: string,
  options?: { title?: string; css?: string }
): Promise<void> {
  const html = document.getElementById(elementId)?.innerHTML;
  if (!html) {
    toast.error("Conteúdo do documento não encontrado.");
    return;
  }
  await downloadHTMLFragmentAsPDF(html, fileName, options);
}
