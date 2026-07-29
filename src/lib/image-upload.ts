import { supabase } from "@/integrations/supabase/client";

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
export const ACCEPT_ATTR = ".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp";
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

// 10 anos — links estáveis para uso em documentos/PDF e páginas públicas
const SIGNED_URL_TTL = 60 * 60 * 24 * 365 * 10;

export function validateImageFile(file: File): string | null {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const typeOk =
    ACCEPTED_IMAGE_TYPES.includes(file.type.toLowerCase()) ||
    ["png", "jpg", "jpeg", "webp"].includes(ext);
  if (!typeOk) return "Formato inválido. Envie um arquivo PNG, JPG, JPEG ou WEBP.";
  if (file.size > MAX_IMAGE_BYTES) return "A imagem excede o tamanho máximo de 10MB.";
  return null;
}

export interface UploadedImage {
  path: string;
  url: string;
}

export async function uploadImage(
  bucket: "branding" | "project-photos",
  file: File,
  prefix = "",
): Promise<UploadedImage> {
  const invalid = validateImageFile(file);
  if (invalid) throw new Error(invalid);

  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) throw new Error("Sessão expirada. Faça login novamente.");

  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${user.id}/${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, file, { cacheControl: "3600", upsert: true, contentType: file.type || undefined });
  if (uploadError) throw uploadError;

  const { data: signed, error: signError } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL);
  if (signError || !signed?.signedUrl) throw signError || new Error("Não foi possível gerar o link da imagem.");

  return { path, url: signed.signedUrl };
}
