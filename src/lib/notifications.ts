import { supabase } from "@/integrations/supabase/client";

export interface NotificationPayload {
  eventType: "viewed" | "approved" | "rejected";
  budgetId: string;
  budgetTitle: string;
  clientName?: string;
  clientPhone?: string;
  grandTotal: number;
  reason?: string;
}

export async function dispatchBudgetNotification(
  userId: string,
  payload: NotificationPayload
): Promise<void> {
  try {
    // 1. Fetch user's profile info selecting only standard columns
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, company_name")
      .eq("id", userId)
      .maybeSingle();

    let webhookUrl: string | undefined = undefined;
    if (typeof window !== "undefined") {
      webhookUrl = localStorage.getItem("profile_webhook_url") || undefined;
    }

    const company = profile?.company_name || profile?.full_name || "Ajuda Eletricista Pro";

    // Build event text
    let eventTitle = "";
    if (payload.eventType === "viewed") {
      eventTitle = `👀 O cliente ${payload.clientName || "Cliente"} VISUALIZOU a proposta "${payload.budgetTitle}".`;
    } else if (payload.eventType === "approved") {
      eventTitle = `✅ APROVADO! O cliente ${payload.clientName || "Cliente"} APROVOU o orçamento "${payload.budgetTitle}" no valor de R$ ${payload.grandTotal.toFixed(2)}.`;
    } else if (payload.eventType === "rejected") {
      eventTitle = `❌ REPROVADO. O cliente ${payload.clientName || "Cliente"} NÃO APROVOU a proposta "${payload.budgetTitle}". ${payload.reason ? `Motivo: ${payload.reason}` : ""}`;
    }

    const jsonPayload = {
      event: `budget.${payload.eventType}`,
      timestamp: new Date().toISOString(),
      company,
      budgetId: payload.budgetId,
      budgetTitle: payload.budgetTitle,
      clientName: payload.clientName,
      clientPhone: payload.clientPhone,
      grandTotal: payload.grandTotal,
      rejectionReason: payload.reason || null,
      message: eventTitle,
    };

    let dispatchStatus = "logged_only";

    // 2. Dispatch Webhook HTTP POST request if configured
    if (webhookUrl && webhookUrl.startsWith("http")) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(jsonPayload),
        });
        dispatchStatus = "sent";
      } catch (httpErr) {
        console.warn("Falha no disparo do webhook:", httpErr);
        dispatchStatus = "failed";
      }
    }

    // 3. Save to notification_logs table in Supabase if table is present
    try {
      await (supabase as any).from("notification_logs").insert({
        user_id: userId,
        budget_id: payload.budgetId,
        event_type: payload.eventType,
        recipient: payload.clientName || "Cliente",
        channel: webhookUrl ? "webhook" : "system",
        status: dispatchStatus,
        response_payload: jsonPayload as any,
      });
    } catch {
      // Ignora erro se a tabela de logs ainda não estiver migrada no ambiente
    }
  } catch (err) {
    console.error("Erro no manipulador de notificações:", err);
  }
}