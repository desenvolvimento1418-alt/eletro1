import { useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
const supabase = supabaseClient as any;
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Camera, Image as ImageIcon, Trash2, Plus, Upload, Printer, CheckSquare, Square, User, MapPin, Download, Pencil, Save } from "lucide-react";
import { toast } from "sonner";
import { dateBR, dateTimeBR } from "@/lib/format";
import { ACCEPT_ATTR, uploadImage, validateImageFile } from "@/lib/image-upload";
import { PHOTO_CATEGORIES, categoryMeta, stepLabel, type WorkPhoto } from "@/lib/photo-categories";

export interface WorkPhotosSectionProps {
  projectId?: string;
  clientId?: string;
  budgetId?: string;
  /**
   * Temporary scope used while the project does not exist yet (Modo Campo).
   * Photos are stored with this key and linked to the project on save.
   */
  draftKey?: string;
  /** Room choices available before rooms exist in the database (Modo Campo) */
  roomOptions?: { id: string; name: string }[];
  /** Narrow the list to a single room (used inside room cards) */
  roomId?: string;
  /** Narrow the list to a single origin step (levantamento, checklist, execucao...) */
  stepKey?: string;
  /** When true the list ignores stepKey/roomId filters and shows every photo of the scope */
  showAll?: boolean;
  allowUpload?: boolean;
  allowPdfSelection?: boolean;
  title?: string;
  description?: string;
  defaultCategory?: string;
  /** Chamado após um upload bem-sucedido (usado na linha do tempo da obra) */
  onPhotoUploaded?: (caption: string | null) => void;
}

export function WorkPhotosSection({
  projectId,
  clientId,
  budgetId,
  draftKey,
  roomOptions,
  roomId,
  stepKey,
  showAll = false,
  allowUpload = true,
  allowPdfSelection = false,
  title = "Fotos da Obra",
  description = "Todas as fotos anexadas no levantamento, checklist e diário de campo.",
  defaultCategory = "antes",
  onPhotoUploaded,
}: WorkPhotosSectionProps) {
  const qc = useQueryClient();
  const [openUpload, setOpenUpload] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<WorkPhoto | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("todos");
  const [filterRoom, setFilterRoom] = useState<string>("todos");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [editingCaption, setEditingCaption] = useState(false);
  const [captionDraft, setCaptionDraft] = useState("");

  const [category, setCategory] = useState<string>(defaultCategory);
  const [uploadRoomId, setUploadRoomId] = useState<string>(roomId || "nenhum");
  const [caption, setCaption] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const scopeKey = [projectId, clientId, budgetId, draftKey, showAll ? "all" : roomId, showAll ? "all" : stepKey];

  const { data: photos = [], isLoading } = useQuery({
    queryKey: ["project-photos", ...scopeKey],
    enabled: Boolean(projectId || clientId || budgetId || draftKey),
    queryFn: async () => {
      let query = supabase.from("project_photos").select("*").order("created_at", { ascending: false });
      if (projectId) query = query.eq("project_id", projectId);
      else if (clientId) query = query.eq("client_id", clientId);
      else if (budgetId) query = query.eq("budget_id", budgetId);
      else if (draftKey) query = query.eq("draft_key", draftKey);

      if (!showAll && roomId) query = query.eq("room_id", roomId);
      if (!showAll && stepKey) query = query.eq("step_key", stepKey);

      const { data, error } = await query;
      if (error) {
        console.error("Erro ao buscar fotos:", error);
        return [];
      }
      return (data ?? []) as WorkPhoto[];
    },
  });


  // Rooms of the project (labels + upload picker)
  const { data: rooms = [] } = useQuery({
    queryKey: ["project-rooms-photos", projectId],
    enabled: Boolean(projectId),
    queryFn: async () => {
      const { data } = await supabase.from("rooms").select("id, name").eq("project_id", projectId);
      return (data ?? []) as { id: string; name: string }[];
    },
  });

  const { data: profile } = useQuery({
    queryKey: ["photo-uploader-profile"],
    queryFn: async () => {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return null;
      const { data } = await supabase.from("profiles").select("id, full_name, email").eq("id", user.id).maybeSingle();
      return data ?? { id: user.id, full_name: user.email, email: user.email };
    },
  });

  const roomChoices = projectId ? rooms : roomOptions ?? [];

  const roomLabel = (photo: WorkPhoto) => {
    if (photo.room_id) {
      const r = rooms.find((x) => x.id === photo.room_id);
      if (r) return r.name;
    }
    return photo.room_name || null;
  };

  const uploaderLabel = (photo: WorkPhoto) =>
    profile && profile.id === photo.user_id ? profile.full_name || profile.email || "Você" : "Profissional";

  const roomFilterOptions = useMemo(() => {
    const set = new Map<string, string>();
    photos.forEach((p) => {
      const label = roomLabel(p);
      if (label) set.set(label, label);
    });
    return Array.from(set.keys()).sort();
  }, [photos, rooms, roomOptions]);

  const filteredPhotos = photos.filter((p) => {
    if (filterCategory !== "todos" && p.category !== filterCategory) return false;
    if (filterRoom !== "todos" && roomLabel(p) !== filterRoom) return false;
    return true;
  });

  const deletePhotoMutation = useMutation({
    mutationFn: async (photo: WorkPhoto) => {
      if (photo.storage_path) {
        await supabase.storage.from("project-photos").remove([photo.storage_path]);
      }
      const { error } = await supabase.from("project_photos").delete().eq("id", photo.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-photos"] });
      setPreviewPhoto(null);
      toast.success("Foto removida do registro.");
    },
    onError: (e: any) => toast.error(`Erro ao remover foto: ${e.message}`),
  });

  const updateCaptionMutation = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: string }) => {
      const { error } = await supabase
        .from("project_photos")
        .update({ caption: value.trim() || null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["project-photos"] });
      setPreviewPhoto((p) => (p ? { ...p, caption: vars.value.trim() || null } : p));
      setEditingCaption(false);
      toast.success("Descrição atualizada.");
    },
    onError: (e: any) => toast.error(`Erro ao atualizar descrição: ${e.message}`),
  });

  const downloadPhoto = async (photo: WorkPhoto) => {
    try {
      const res = await fetch(photo.photo_url);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (photo.storage_path?.split("/").pop() || `foto-obra-${photo.id}`) as string;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    } catch {
      window.open(photo.photo_url, "_blank");
    }
  };


  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      toast.error(invalid);
      return;
    }
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setFilePreviewUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Selecione ou tire uma foto para anexar.");
      return;
    }
    setUploading(true);
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Sessão expirada. Faça login novamente.");

      const { url, path } = await uploadImage("project-photos", selectedFile, "obra_");

      // Resolve client from the project when not provided explicitly
      let resolvedClientId = clientId || null;
      if (!resolvedClientId && projectId) {
        const { data: proj } = await supabase.from("projects").select("client_id").eq("id", projectId).maybeSingle();
        resolvedClientId = proj?.client_id ?? null;
      }

      const chosenRoom = uploadRoomId && uploadRoomId !== "nenhum" ? uploadRoomId : null;
      const finalRoomName = chosenRoom ? roomChoices.find((r) => r.id === chosenRoom)?.name ?? null : null;
      // Rooms only exist in the database once the project is saved
      const finalRoomId = projectId ? chosenRoom : null;

      const { error: insertErr } = await supabase.from("project_photos").insert({
        user_id: user.id,
        project_id: projectId || null,
        client_id: resolvedClientId,
        budget_id: budgetId || null,
        draft_key: !projectId && draftKey ? draftKey : null,
        room_id: finalRoomId,
        room_name: finalRoomName,
        step_key: stepKey || "general",
        category,
        photo_url: url,
        storage_path: path,
        caption: caption.trim() || null,
      });
      if (insertErr) throw insertErr;

      qc.invalidateQueries({ queryKey: ["project-photos"] });
      onPhotoUploaded?.(caption.trim() || null);
      toast.success("Foto registrada com sucesso!");
      setOpenUpload(false);
      setSelectedFile(null);
      setFilePreviewUrl(null);
      setCaption("");
    } catch (err: any) {
      toast.error(`Erro ao salvar foto: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const selectedPhotos = filteredPhotos.filter((p) => selected[p.id]);

  const printSelection = () => {
    const list = selectedPhotos.length ? selectedPhotos : filteredPhotos;
    if (!list.length) {
      toast.error("Nenhuma foto para gerar o anexo.");
      return;
    }
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Permita pop-ups para gerar o anexo fotográfico.");
      return;
    }
    const cards = list
      .map((p) => {
        const meta = categoryMeta(p.category);
        const room = roomLabel(p);
        return `<div class="card">
          <img src="${p.photo_url}" alt="${(p.caption || "Foto da obra").replace(/"/g, "'")}" />
          <div class="meta">
            <strong>${meta.label}</strong>
            <span>${dateBR(p.created_at)}${room ? " · " + room : ""}</span>
            <span>${stepLabel(p.step_key)} · ${uploaderLabel(p)}</span>
            ${p.caption ? `<p>${p.caption}</p>` : ""}
          </div>
        </div>`;
      })
      .join("");
    win.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" />
      <title>Anexo Fotográfico da Obra</title>
      <style>
        body{font-family:system-ui,-apple-system,sans-serif;padding:24px;color:#0f172a}
        h1{font-size:18px;margin-bottom:16px}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
        .card{border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;page-break-inside:avoid}
        .card img{width:100%;height:220px;object-fit:cover;display:block;background:#0f172a}
        .meta{padding:8px;font-size:11px;display:flex;flex-direction:column;gap:2px}
        .meta p{margin:4px 0 0;font-size:11px}
      </style></head><body>
      <h1>Anexo Fotográfico da Obra (${list.length} foto${list.length > 1 ? "s" : ""})</h1>
      <div class="grid">${cards}</div>
      <script>window.onload = () => setTimeout(() => window.print(), 400);<\/script>
      </body></html>`);
    win.document.close();
  };

  return (
    <Card className="no-print">
      <CardHeader className="pb-3 border-b bg-muted/20">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Camera className="h-5 w-5 text-primary" /> 📷 {title}
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">{description}</CardDescription>
          </div>
          <div className="flex gap-2">
            {allowPdfSelection && photos.length > 0 && (
              <Button size="sm" variant="outline" onClick={printSelection} className="gap-1.5 text-xs">
                <Printer className="h-4 w-4" />
                {selectedPhotos.length ? `Anexo (${selectedPhotos.length})` : "Anexo PDF"}
              </Button>
            )}
            {allowUpload && (
              <Button size="sm" onClick={() => setOpenUpload(true)} className="gap-1.5 font-semibold text-xs">
                <Plus className="h-4 w-4" /> Anexar Foto
              </Button>
            )}
          </div>
        </div>

        {photos.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-3">
            <button
              onClick={() => setFilterCategory("todos")}
              className={`text-xs px-2.5 py-1 rounded-full font-semibold transition ${
                filterCategory === "todos" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-muted"
              }`}
            >
              Todas ({photos.length})
            </button>
            {PHOTO_CATEGORIES.map((cat) => {
              const count = photos.filter((p) => p.category === cat.key).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat.key}
                  onClick={() => setFilterCategory(cat.key)}
                  className={`text-xs px-2.5 py-1 rounded-full font-semibold transition ${
                    filterCategory === cat.key ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-muted"
                  }`}
                >
                  {cat.emoji} {cat.label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {roomFilterOptions.length > 1 && (
          <div className="pt-2 max-w-[240px]">
            <Select value={filterRoom} onValueChange={setFilterRoom}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Ambiente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os ambientes</SelectItem>
                {roomFilterOptions.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-4">
        {isLoading ? (
          <p className="text-xs text-muted-foreground text-center py-6">Carregando fotos...</p>
        ) : filteredPhotos.length === 0 ? (
          <div className="text-center py-8 space-y-2 border-2 border-dashed rounded-xl bg-muted/20 p-4">
            <ImageIcon className="h-10 w-10 text-muted-foreground/50 mx-auto" />
            <p className="text-xs font-medium text-muted-foreground">Nenhuma foto registrada até o momento.</p>
            {allowUpload && (
              <Button size="sm" variant="outline" onClick={() => setOpenUpload(true)} className="text-xs mt-2">
                <Camera className="h-3.5 w-3.5 mr-1" /> Registrar Primeira Foto
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredPhotos.map((photo) => {
              const meta = categoryMeta(photo.category);
              const room = roomLabel(photo);
              return (
                <div
                  key={photo.id}
                  className="group relative border rounded-xl overflow-hidden bg-card hover:shadow-md transition flex flex-col justify-between"
                >
                  <div
                    className="aspect-video w-full bg-slate-900 relative overflow-hidden cursor-pointer"
                    onClick={() => setPreviewPhoto(photo)}
                  >
                    <img
                      src={photo.photo_url}
                      alt={photo.caption || "Registro fotográfico da obra"}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className={`absolute top-2 left-2 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border shadow-xs ${meta.bg}`}>
                      {meta.label}
                    </span>
                  </div>

                  {allowPdfSelection && (
                    <button
                      type="button"
                      onClick={() => setSelected((s) => ({ ...s, [photo.id]: !s[photo.id] }))}
                      className="absolute top-2 right-2 bg-background/90 rounded-md p-1 border"
                      aria-label="Selecionar foto para o anexo"
                    >
                      {selected[photo.id] ? (
                        <CheckSquare className="h-4 w-4 text-primary" />
                      ) : (
                        <Square className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  )}

                  <div className="p-2 space-y-1 bg-card">
                    {photo.caption ? (
                      <p className="text-xs font-semibold text-foreground line-clamp-2 leading-tight">{photo.caption}</p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground italic">Sem descrição</p>
                    )}
                    {room && (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {room}
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <User className="h-3 w-3" /> {uploaderLabel(photo)}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono block">
                      {dateTimeBR(photo.created_at)} · {stepLabel(photo.step_key)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Upload dialog */}
      <Dialog open={openUpload} onOpenChange={setOpenUpload}>
        <DialogContent className="max-w-md max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5 text-primary" /> Anexar Registro Fotográfico
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-bold">Categoria da Foto</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PHOTO_CATEGORIES.map((c) => (
                    <SelectItem key={c.key} value={c.key}>
                      {c.emoji} {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {!roomId && roomChoices.length > 0 && (
              <div>
                <Label className="text-xs font-bold">Ambiente relacionado</Label>
                <Select value={uploadRoomId} onValueChange={setUploadRoomId}>
                  <SelectTrigger className="mt-1 h-9 text-xs">
                    <SelectValue placeholder="Selecione o ambiente" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Sem ambiente específico</SelectItem>
                    {roomChoices.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div>
              <Label className="text-xs font-bold">Selecione ou Tire a Foto</Label>
              <div className="mt-1 flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-4">
                {filePreviewUrl ? (
                  <div className="relative w-full aspect-video rounded-lg overflow-hidden border">
                    <img src={filePreviewUrl} alt="Pré-visualização da foto da obra" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="text-center py-2 space-y-1">
                    <Upload className="h-8 w-8 text-primary mx-auto mb-1" />
                    <p className="text-[10px] text-muted-foreground">Formatos JPG, JPEG, PNG ou WEBP (Máx. 10MB)</p>
                  </div>
                )}

                <input ref={cameraInputRef} type="file" accept={ACCEPT_ATTR} capture="environment" onChange={handleFileSelect} className="hidden" />
                <input ref={galleryInputRef} type="file" accept={ACCEPT_ATTR} onChange={handleFileSelect} className="hidden" />

                <div className="grid grid-cols-2 gap-2 w-full mt-3">
                  <Button type="button" variant="outline" size="sm" onClick={() => cameraInputRef.current?.click()}>
                    <Camera className="h-4 w-4 mr-1" /> Tirar Foto
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => galleryInputRef.current?.click()}>
                    <Upload className="h-4 w-4 mr-1" /> Galeria / Arquivo
                  </Button>
                </div>
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold">Descrição / Observação Técnica</Label>
              <Input
                placeholder="Ex: Fiação antiga sem aterramento no quadro da cozinha..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="mt-1 h-9 text-xs"
                maxLength={300}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setOpenUpload(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={uploading || !selectedFile}>
                {uploading ? "Enviando..." : "Salvar Foto"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Preview dialog */}
      {previewPhoto && (
        <Dialog open={!!previewPhoto} onOpenChange={() => setPreviewPhoto(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-sm font-bold truncate">
                {categoryMeta(previewPhoto.category).label} · {dateBR(previewPhoto.created_at)}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3">
              <div className="w-full max-h-[60vh] overflow-hidden rounded-xl bg-black border flex items-center justify-center">
                <img
                  src={previewPhoto.photo_url}
                  alt={previewPhoto.caption || "Visualização da foto da obra"}
                  className="max-h-[60vh] object-contain w-auto mx-auto"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                <span>📍 Ambiente: {roomLabel(previewPhoto) || "—"}</span>
                <span>🗂️ Origem: {stepLabel(previewPhoto.step_key)}</span>
                <span>👤 Anexado por: {uploaderLabel(previewPhoto)}</span>
                <span>🗓️ Data: {dateTimeBR(previewPhoto.created_at)}</span>
              </div>

              {editingCaption ? (
                <div className="flex gap-2">
                  <Input
                    value={captionDraft}
                    onChange={(e) => setCaptionDraft(e.target.value)}
                    placeholder="Descrição / observação técnica"
                    maxLength={300}
                    className="h-9 text-xs"
                  />
                  <Button
                    size="sm"
                    onClick={() => updateCaptionMutation.mutate({ id: previewPhoto.id, value: captionDraft })}
                    disabled={updateCaptionMutation.isPending}
                    className="gap-1 text-xs"
                  >
                    <Save className="h-4 w-4" /> Salvar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditingCaption(false)} className="text-xs">
                    Cancelar
                  </Button>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <div className="flex-1 p-3 bg-muted/50 rounded-lg border text-xs font-medium text-foreground">
                    {previewPhoto.caption || <span className="italic text-muted-foreground">Sem descrição</span>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1 text-xs"
                    onClick={() => {
                      setCaptionDraft(previewPhoto.caption || "");
                      setEditingCaption(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" /> Editar
                  </Button>
                </div>
              )}
            </div>

            <DialogFooter className="flex justify-between items-center sm:justify-between pt-2 gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (confirm("Deseja realmente apagar esta foto da obra?")) deletePhotoMutation.mutate(previewPhoto);
                }}
                disabled={deletePhotoMutation.isPending}
                className="gap-1 text-xs"
              >
                <Trash2 className="h-4 w-4" /> Excluir Foto
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => downloadPhoto(previewPhoto)}>
                  <Download className="h-4 w-4" /> Baixar
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPreviewPhoto(null)}>
                  Fechar
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}
