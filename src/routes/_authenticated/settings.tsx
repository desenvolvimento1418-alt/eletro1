import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ProfileHeader } from "@/components/settings/ProfileHeader";
import { ProfileForm, ProfileFormData } from "@/components/settings/ProfileForm";
import { NotificationLogsList } from "@/components/settings/NotificationLogsList";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Perfil — Ajuda Eletricista Pro" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").maybeSingle();

      let crea_cft = "";
      let webhook_url = "";
      let notify_whatsapp_enabled = true;

      if (typeof window !== "undefined") {
        crea_cft = localStorage.getItem("profile_crea_cft") || "";
        webhook_url = localStorage.getItem("profile_webhook_url") || "";
        const savedNotify = localStorage.getItem("profile_notify_whatsapp");
        if (savedNotify !== null) notify_whatsapp_enabled = savedNotify === "true";
      }

      if (!data) {
        return {
          full_name: "",
          company_name: "",
          phone: "",
          email: "",
          document: "",
          address: "",
          logo_url: "",
          crea_cft,
          webhook_url,
          notify_whatsapp_enabled,
        };
      }

      return {
        ...data,
        crea_cft: (data as any).crea_cft || crea_cft,
        webhook_url: (data as any).webhook_url || webhook_url,
        notify_whatsapp_enabled: (data as any).notify_whatsapp_enabled ?? notify_whatsapp_enabled,
      };
    },
  });

  const saveProfile = useMutation({
    mutationFn: async (formData: ProfileFormData) => {
      const user = (await supabase.auth.getUser()).data.user!;

      if (typeof window !== "undefined") {
        localStorage.setItem("profile_crea_cft", formData.crea_cft || "");
        localStorage.setItem("profile_webhook_url", formData.webhook_url || "");
        localStorage.setItem(
          "profile_notify_whatsapp",
          formData.notify_whatsapp_enabled !== false ? "true" : "false"
        );
      }

      const dbPayload = {
        id: user.id,
        full_name: formData.full_name || null,
        company_name: formData.company_name || null,
        phone: formData.phone || null,
        email: formData.email || null,
        document: formData.document || null,
        crea_cft: formData.crea_cft || null,
        address: formData.address || null,
        logo_url: formData.logo_url || null,
        webhook_url: formData.webhook_url || null,
        notify_whatsapp_enabled: formData.notify_whatsapp_enabled !== false,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("profiles").upsert(dbPayload);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Perfil profissional salvo com sucesso!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (isLoading) {
    return <div className="p-4 text-sm text-muted-foreground">Carregando perfil...</div>;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <ProfileHeader />
      <ProfileForm
        initialData={profile as any}
        onSave={(data) => saveProfile.mutate(data)}
        isSaving={saveProfile.isPending}
      />
      <NotificationLogsList />
    </div>
  );
}