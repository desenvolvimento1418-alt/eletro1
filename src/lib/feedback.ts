import { toast } from "sonner";

/**
 * Feedback visual padronizado (Toast/Snackbar discreto).
 * Não altera regra de negócio — apenas comunica o resultado ao usuário.
 */

function haptic(pattern: number | number[] = 12) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    /* ignore */
  }
}

export const feedback = {
  success(message: string, description?: string) {
    haptic(12);
    return toast.success(message, { description, duration: 2200 });
  },
  saved(what = "Registro") {
    return feedback.success(`${what} salvo`);
  },
  created(what = "Registro") {
    return feedback.success(`${what} cadastrado`);
  },
  deleted(what = "Registro") {
    haptic([8, 40, 8]);
    return toast(`${what} excluído`, { duration: 2200 });
  },
  updated(what = "Registro") {
    return feedback.success(`${what} atualizado`);
  },
  pdf(name = "PDF") {
    return feedback.success(`${name} gerado`, "Download iniciado");
  },
  photo(count = 1) {
    return feedback.success(count > 1 ? `${count} fotos enviadas` : "Foto enviada");
  },
  approved(what = "Orçamento") {
    haptic([10, 30, 10]);
    return feedback.success(`${what} aprovado`);
  },
  signed(what = "Documento") {
    haptic([10, 30, 10]);
    return feedback.success(`${what} assinado`);
  },
  error(err: unknown, fallback = "Não foi possível concluir a ação") {
    haptic([20, 40, 20]);
    const message =
      typeof err === "string"
        ? err
        : err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : fallback;
    return toast.error(message || fallback, { duration: 3500 });
  },
  info(message: string, description?: string) {
    return toast(message, { description, duration: 2500 });
  },
  loading(message: string) {
    return toast.loading(message);
  },
  dismiss(id?: string | number) {
    toast.dismiss(id);
  },
};

export { haptic };
