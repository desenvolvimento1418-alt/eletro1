import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ShieldCheck, BellRing, Webhook, Upload, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { ACCEPT_ATTR, uploadImage } from "@/lib/image-upload";

export interface ProfileFormData {
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  document: string;
  crea_cft: string;
  address: string;
  logo_url: string;
  webhook_url?: string;
  notify_whatsapp_enabled?: boolean;
}

interface ProfileFormProps {
  initialData?: Partial<ProfileFormData> | null;
  onSave: (data: ProfileFormData) => void;
  isSaving: boolean;
}

export function ProfileForm({ initialData, onSave, isSaving }: ProfileFormProps) {
  const [form, setForm] = useState<ProfileFormData>({
    full_name: "",
    company_name: "",
    phone: "",
    email: "",
    document: "",
    crea_cft: "",
    address: "",
    logo_url: "",
    webhook_url: "",
    notify_whatsapp_enabled: true,
  });

  useEffect(() => {
    if (initialData) {
      setForm({
        full_name: initialData.full_name ?? "",
        company_name: initialData.company_name ?? "",
        phone: initialData.phone ?? "",
        email: initialData.email ?? "",
        document: initialData.document ?? "",
        crea_cft: (initialData as any).crea_cft ?? "",
        address: initialData.address ?? "",
        logo_url: initialData.logo_url ?? "",
        webhook_url: (initialData as any).webhook_url ?? "",
        notify_whatsapp_enabled: (initialData as any).notify_whatsapp_enabled ?? true,
      });
    }
  }, [initialData]);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingLogo(true);
    try {
      const { url } = await uploadImage("branding", file, "logo_");
      const updated = { ...form, logo_url: url };
      setForm(updated);
      onSave(updated);
      toast.success("Logomarca enviada e salva com sucesso!");
    } catch (err: any) {
      toast.error(`Erro ao enviar a logo: ${err.message}`);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" /> Identificação Comercial e Técnica
          </CardTitle>
          <CardDescription>Preencha com exatidão para gerar documentos oficiais aos clientes</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Seu Nome Completo</Label>
                <Input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Ex.: Eng. Carlos Silva"
                />
              </div>
              <div>
                <Label>Nome Fantasia / Empresa</Label>
                <Input
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  placeholder="Ex.: Electra Soluções Elétricas"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Telefone / Celular</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(11) 99999-8888"
                />
              </div>
              <div>
                <Label>E-mail Profissional</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>CPF / CNPJ</Label>
                <Input
                  value={form.document}
                  onChange={(e) => setForm({ ...form, document: e.target.value })}
                />
              </div>
              <div>
                <Label>Nº Registro CREA / CFT</Label>
                <Input
                  value={form.crea_cft}
                  onChange={(e) => setForm({ ...form, crea_cft: e.target.value })}
                  placeholder="Ex.: CFT 1234567-SP"
                />
              </div>
            </div>

            <div>
              <Label>Logomarca da Empresa</Label>
              <div className="mt-1 flex items-center gap-3 flex-wrap">
                <div className="h-20 w-32 rounded-lg border-2 border-dashed flex items-center justify-center overflow-hidden bg-muted/30 shrink-0">
                  {form.logo_url ? (
                    <img src={form.logo_url} alt="Logomarca do profissional" className="h-full w-full object-contain" />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-muted-foreground/60" />
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept={ACCEPT_ATTR}
                    className="hidden"
                    onChange={handleLogoFile}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploadingLogo}
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4 mr-1" />
                    {uploadingLogo ? "Enviando…" : form.logo_url ? "Trocar Logo" : "Enviar Logo"}
                  </Button>
                  {form.logo_url && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setForm({ ...form, logo_url: "" })}
                    >
                      Remover
                    </Button>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Formatos aceitos: PNG, JPG, JPEG ou WEBP (máx. 10MB). A logo é usada nos orçamentos e PDFs.
              </p>
            </div>

            <div>
              <Label>Endereço Comercial / Atendimento</Label>
              <Textarea
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>

            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Salvando…" : "Salvar Perfil"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Configuração de Notificações Automáticas e Webhook */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BellRing className="h-4 w-4 text-primary" /> Notificações Automáticas & Webhook
          </CardTitle>
          <CardDescription>
            Receba avisos instantâneos via Webhook / WhatsApp (n8n, Z-API, Evolution API) quando o cliente visualizar, aprovar ou reprovar propostas.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-bold flex items-center gap-1.5">
              <Webhook className="h-4 w-4 text-primary" /> URL do Webhook (HTTP POST)
            </Label>
            <Input
              type="url"
              placeholder="https://seu-servidor-n8n.com/webhook/eletricista-pro"
              value={form.webhook_url || ""}
              onChange={(e) => setForm({ ...form, webhook_url: e.target.value })}
              className="text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              O sistema enviará um payload JSON em tempo real contendo os dados do cliente e da proposta.
            </p>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border">
            <div>
              <Label className="text-xs font-bold block">Ativar Notificações no Sistema</Label>
              <span className="text-[11px] text-muted-foreground block">
                Registrar no diário de avisos do painel a cada resposta do cliente.
              </span>
            </div>
            <Switch
              checked={form.notify_whatsapp_enabled !== false}
              onCheckedChange={(checked) => setForm({ ...form, notify_whatsapp_enabled: checked })}
            />
          </div>

          <Button type="button" onClick={handleSubmit} disabled={isSaving}>
            {isSaving ? "Salvando…" : "Salvar Configurações de Notificação"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}