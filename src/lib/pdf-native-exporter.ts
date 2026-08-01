/**
 * Compatibilidade: mantém a API antiga apontando para o serviço central de PDF.
 * Prefira importar de "@/lib/pdf/pdf-service".
 */
import {
  generatePdfDocument,
  generatePdfFromElement,
  buildPrintableHTML,
  safePdfFileName,
} from "@/lib/pdf/pdf-service";

export { buildPrintableHTML, safePdfFileName };
export * from "@/lib/pdf/pdf-service";

export interface NativePDFExportOptions {
  htmlContent: string;
  fileName: string;
  title?: string;
}

export async function downloadNativePDF({ htmlContent, fileName, title }: NativePDFExportOptions): Promise<void> {
  await generatePdfDocument({ html: htmlContent, fileName, title });
}

export async function downloadHTMLFragmentAsPDF(
  bodyHtml: string,
  fileName: string,
  options?: { title?: string; css?: string }
): Promise<void> {
  await generatePdfDocument({ html: bodyHtml, fileName, ...options });
}

export async function downloadElementAsPDF(
  elementId: string,
  fileName: string,
  options?: { title?: string; css?: string }
): Promise<void> {
  await generatePdfFromElement(elementId, fileName, options);
}
