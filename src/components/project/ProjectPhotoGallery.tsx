import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
const supabase = supabaseClient as any;
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Camera, Image as ImageIcon, Trash2, Plus, Upload, Eye, Tag, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { dateBR } from "@/lib/format";
import { ACCEPT_ATTR, uploadImage, validateImageFile } from "@/lib/image-upload";

export interface ProjectPhoto {
  id: string;
  user_id: string;
  project_id?: string | null;
  room_id?: string | null;
  step_key?: string | null;
  category: "antes" | "durante" | "depois" | "problema" | "vistoria";
  photo_url: string;
  caption?: string | null;
  created_at: string;
}

interface ProjectPhotoGalleryProps {
  projectId?: string;
  roomId?: string;
  stepKey?: string;
  title?: string;
  description?: string;
}

const CATEGORY_LABELS = {
  antes: { label: "Antes", bg: "bg-amber-100 text-amber-800 border-amber-300" },
  durante: { label: "Durante a Obra", bg: "bg-blue-100 text-blue-800 border-blue-300" },
  depois: { label: "Depois / Concluído", bg: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  problema: { label: "Problema Encontrado", bg: "bg-red-100 text-red-800 border-red-300" },
  vistoria: { label: "Vistoria Técnica", bg: "bg-purple-100 text-purple-800 border-purple-300" },
};

export function ProjectPhotoGallery({
  projectId,
  roomId,
  stepKey,
  title = "Registro Fotográfico da Obra",
  description = "Anexe fotos de evidência, problemas identificados e o comparativo Antes x Depois.",
}: ProjectPhotoGalleryProps) {
  const qc = useQueryClient();
  const [openUpload, setOpenUpload] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<ProjectPhoto | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("todos");

  const [category, setCategory] = useState<"antes" | "durante" | "depois" | "problema" | "vistoria">("antes");
  const [caption, setCaption] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Fetch photos
  const { data: photos = [], isLoading } = useQuery({
    queryKey: ["project-photos", projectId, roomId, stepKey],
    queryFn: async () => {
      let query = supabase.from("project_photos").select("*").order("created_at", { ascending: false });

      if (projectId) query = query.eq("project_id", projectId);
      if (roomId) query = query.eq("room_id", roomId);
      if (stepKey) query = query.eq("step_key", stepKey);

      const { data, error } = await query;
      if (error) {
        console.error("Erro ao buscar fotos:", error);
        return [];
      }
      return (data ?? []) as ProjectPhoto[];
    },
  });

  const deletePhotoMutation = useMutation({
    mutationFn: async (photoId: string) => {
      const { error } = await supabase.from("project_photos").delete().eq("id", photoId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-photos"] });
      setPreviewPhoto(null);
      toast.success("Foto removida do registro.");
    },
    onError: (e: any) => toast.error(`Erro ao remover foto: ${e.message}`),
  });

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
    reader.onloadend = () => {
      setFilePreviewUrl(reader.result as string);
    };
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

      const { error: insertErr } = await supabase.from("project_photos").insert({
        user_id: user.id,
        project_id: projectId || null,
        room_id: roomId || null,
        step_key: stepKey || "general",
        category,
        photo_url: url,
        storage_path: path,
        caption: caption.trim() || null,
      });

      if (insertErr) throw insertErr;

      qc.invalidateQueries({ queryKey: ["project-photos"] });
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

  const filteredPhotos = photos.filter(
    (p) => filterCategory === "todos" || p.category === filterCategory
  );

  return (
    <Card className="no-print">
      <CardHeader className="pb-3 border-b bg-muted/20">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Camera className="h-5 w-5 text-primary" /> {title}
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">{description}</CardDescription>
          </div>

          <Button size="sm" onClick={() => setOpenUpload(true)} className="gap-1.5 font-semibold text-xs">
            <Plus className="h-4 w-4" /> Anexar Foto
          </Button>
        </div>

        {/* Filter Pills */}
        {photos.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-3">
            <button
              onClick={() => setFilterCategory("todos")}
              className={`text-xs px-2.5 py-1 rounded-full font-semibold transition ${
                filterCategory === "todos"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-muted"
              }`}
            >
              Todas ({photos.length})
            </button>
            {Object.entries(CATEGORY_LABELS).map(([catKey, catMeta]) => {
              const count = photos.filter((p) => p.category === catKey).length;
              if (count === 0) return null;
              return (
                <button
                  key={catKey}
                  onClick={() => setFilterCategory(catKey)}
                  className={`text-xs px-2.5 py-1 rounded-full font-semibold transition ${
                    filterCategory === catKey
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-muted"
                  }`}
                >
                  {catMeta.label} ({count})
                </button>
              );
            })}
          </div>
        )}
      </CardHeader>

      <CardContent className="p-4">
        {isLoading ? (
          <p className="text-xs text-muted-foreground text-center py-6">Carregando fotos...</p>
        ) : filteredPhotos.length === 0 ? (
          <div className="text-center py-8 space-y-2 border-2 border-dashed rounded-xl bg-muted/20 p-4">
            <ImageIcon className="h-10 w-10 text-muted-foreground/50 mx-auto" />
            <p className="text-xs font-medium text-muted-foreground">Nenhuma foto registrada neste módulo.</p>
            <Button size="sm" variant="outline" onClick={() => setOpenUpload(true)} className="text-xs mt-2">
              <Camera className="h-3.5 w-3.5 mr-1" /> Registrar Primeira Foto
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredPhotos.map((photo) => {
              const catMeta = CATEGORY_LABELS[photo.category] || CATEGORY_LABELS.antes;

              return (
                <div
                  key={photo.id}
                  onClick={() => setPreviewPhoto(photo)}
                  className="group relative border rounded-xl overflow-hidden bg-card hover:shadow-md transition cursor-pointer flex flex-col justify-between"
                >
                  <div className="aspect-video w-full bg-slate-900 relative overflow-hidden">
                    <img
                      src={photo.photo_url}
                      alt={photo.caption || "Registro Fotográfico"}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span
                      className={`absolute top-2 left-2 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border shadow-xs ${catMeta.bg}`}
                    >
                      {catMeta.label}
                    </span>
                  </div>

                  <div className="p-2 space-y-1 bg-card">
                    {photo.caption ? (
                      <p className="text-xs font-semibold text-foreground line-clamp-2 leading-tight">
                        {photo.caption}
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground italic">Sem legenda</p>
                    )}
                    <span className="text-[10px] text-muted-foreground font-mono block">
                      {dateBR(photo.created_at)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Modal Upload de Fotos */}
      <Dialog open={openUpload} onOpenChange={setOpenUpload}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5 text-primary" /> Anexar Registro Fotográfico
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-bold">Categoria da Foto</Label>
              <Select
                value={category}
                onValueChange={(val: any) => setCategory(val)}
              >
                <SelectTrigger className="mt-1 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="antes">📷 Antes (Estado Inicial)</SelectItem>
                  <SelectItem value="durante">🛠️ Durante a Obra (Execução)</SelectItem>
                  <SelectItem value="depois">✅ Depois (Finalizado / Concluído)</SelectItem>
                  <SelectItem value="problema">⚠️ Problema / Inconformidade NBR</SelectItem>
                  <SelectItem value="vistoria">📋 Vistoria Técnica</SelectItem>
                </SelectContent>
              </Select>
            </div>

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

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept={ACCEPT_ATTR}
                  capture="environment"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept={ACCEPT_ATTR}
                  onChange={handleFileSelect}
                  className="hidden"
                />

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
              <Label className="text-xs font-bold">Legenda / Observação Técnica</Label>
              <Input
                placeholder="Ex: Fiação antiga sem aterramento no quadro da cozinha..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setOpenUpload(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={uploading || (!selectedFile && !filePreviewUrl)}>
                {uploading ? "Enviando..." : "Salvar Foto"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Visualização em Tela Cheia */}
      {previewPhoto && (
        <Dialog open={!!previewPhoto} onOpenChange={() => setPreviewPhoto(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                <span className="text-sm font-bold truncate">
                  {CATEGORY_LABELS[previewPhoto.category]?.label || "Foto"} · {dateBR(previewPhoto.created_at)}
                </span>
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3">
              <div className="w-full max-h-[60vh] overflow-hidden rounded-xl bg-black border flex items-center justify-center">
                <img
                  src={previewPhoto.photo_url}
                  alt={previewPhoto.caption || "Visualização de Foto"}
                  className="max-h-[60vh] object-contain w-auto mx-auto"
                />
              </div>

              {previewPhoto.caption && (
                <div className="p-3 bg-muted/50 rounded-lg border text-xs font-medium text-foreground">
                  {previewPhoto.caption}
                </div>
              )}
            </div>

            <DialogFooter className="flex justify-between items-center sm:justify-between pt-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (confirm("Deseja realmente apagar esta foto do projeto?")) {
                    deletePhotoMutation.mutate(previewPhoto.id);
                  }
                }}
                disabled={deletePhotoMutation.isPending}
                className="gap-1 text-xs"
              >
                <Trash2 className="h-4 w-4" /> Excluir Foto
              </Button>

              <Button variant="outline" size="sm" onClick={() => setPreviewPhoto(null)}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}