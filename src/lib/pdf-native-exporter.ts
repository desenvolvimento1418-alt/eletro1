import { toast } from "sonner";

export interface NativePDFExportOptions {
  htmlContent: string;
  fileName: string;
  title?: string;
}

/**
 * Converte HTML formatado em um arquivo PDF nativo e dispara o download direto no cliente
 */
export async function downloadNativePDF({
  htmlContent,
  fileName,
  title = "Documento",
}: NativePDFExportOptions): Promise<void> {
  const loadingToast = toast.loading(`Gerando arquivo PDF de ${title}...`);

  try {
    // Dynamically import html2pdf if available
    const html2pdfModule = await import("html2pdf.js");
    const html2pdf = html2pdfModule.default || html2pdfModule;

    // Create a temporary container for rendering
    const element = document.createElement("div");
    element.innerHTML = htmlContent;
    element.style.width = "210mm";
    element.style.padding = "0";
    element.style.margin = "0";
    element.style.boxSizing = "border-box";

    document.body.appendChild(element);

    const opt: any = {
      margin: [10, 10, 10, 10] as [number, number, number, number], // top, left, bottom, right in mm
      filename: fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        logging: false,
      },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"] },
    };

    await html2pdf().set(opt).from(element).save();

    document.body.removeChild(element);
    toast.dismiss(loadingToast);
    toast.success(`PDF de "${title}" baixado com sucesso!`);
  } catch (err: any) {
    console.warn("Native html2pdf rendering fallback triggered:", err);

    // Fallback using direct iframe/window Blob print method if library fails
    try {
      const blob = new Blob([htmlContent], { type: "text/html" });
      const blobUrl = URL.createObjectURL(blob);
      const win = window.open(blobUrl, "_blank");

      if (win) {
        win.document.write(htmlContent);
        win.document.close();
        setTimeout(() => {
          win.print();
        }, 500);
        toast.dismiss(loadingToast);
        toast.success(`Documento pronto para salvar em PDF.`);
      } else {
        throw new Error("Janela bloqueada pelo navegador.");
      }
    } catch (fallbackErr: any) {
      toast.dismiss(loadingToast);
      toast.error(`Não foi possível gerar o PDF: ${fallbackErr.message || err.message}`);
    }
  }
}