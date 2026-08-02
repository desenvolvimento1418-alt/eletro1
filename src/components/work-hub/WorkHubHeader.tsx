import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, CalendarDays, Clock, MapPin, User, Timer, Phone, MessageCircle, Navigation } from "lucide-react";
import { dateBR } from "@/lib/format";
import { workStatusMeta, priorityMeta } from "@/lib/work-schedule";
import { osStatusMeta } from "@/lib/service-order";
import { fmtDuration, type TimerSummary } from "@/lib/work-timer";
import type { ProgressSummary } from "@/lib/work-hub";

type Props = {
  client: any;
  project: any;
  order: any;
  work: any;
  progress: ProgressSummary;
  timer?: TimerSummary | null;
};

export function WorkHubHeader({ client, project, order, work, progress, timer }: Props) {
  const status = work?.status ? workStatusMeta(work.status) : null;
  const osStatus = order?.status ? osStatusMeta(order.status) : null;
  const prio = work?.priority ? priorityMeta(work.priority) : order?.priority ? priorityMeta(order.priority) : null;
  const address = project?.address || work?.address || client?.address;
  const assignee = work?.assignee || order?.electrician || order?.technical_manager;
  const digits = (v: any) => String(v ?? "").replace(/\D/g, "");
  const phone = digits(client?.phone) || digits(client?.whatsapp);
  const whatsapp = digits(client?.whatsapp) || digits(client?.phone);


  return (
    <Card className="border-primary/20">
      <CardContent className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <Button asChild variant="ghost" size="sm" className="-ml-2 h-7 px-2 text-muted-foreground">
              <Link to="/schedule">
                <ArrowLeft className="h-3.5 w-3.5" /> Voltar
              </Link>
            </Button>
            <h1 className="text-xl sm:text-2xl font-bold leading-tight">{client?.name ?? "Cliente não vinculado"}</h1>
            <p className="text-sm text-muted-foreground">{project?.name ?? work?.title ?? "Obra sem projeto vinculado"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {order?.os_number && (
              <Badge variant="outline" className="font-mono">
                {order.os_number}
              </Badge>
            )}
            {status && <Badge className={status.badge}>{status.icon} {status.label}</Badge>}
            {!status && osStatus && <Badge className={osStatus.badge}>{osStatus.icon} {osStatus.label}</Badge>}
            {prio && <Badge className={prio.badge}>{prio.label}</Badge>}
          </div>
        </div>

        <div className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Info icon={CalendarDays} label="Data" value={work?.scheduled_date ? dateBR(work.scheduled_date) : "Não agendada"} />
          <Info
            icon={Clock}
            label="Horário"
            value={work?.start_time ? `${String(work.start_time).slice(0, 5)}${work.end_time ? ` – ${String(work.end_time).slice(0, 5)}` : ""}` : "—"}
          />
          <Info icon={User} label="Responsável" value={assignee || "—"} />
          <Info icon={MapPin} label="Endereço" value={address || "—"} />
        </div>

        {(phone || whatsapp || address) && (
          <div className="grid grid-cols-3 gap-2">
            <Button asChild variant="outline" size="sm" disabled={!whatsapp} className="w-full">
              {whatsapp ? (
                <a href={`https://wa.me/55${whatsapp}`} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4 text-success" /> <span className="truncate">WhatsApp</span>
                </a>
              ) : (
                <span><MessageCircle className="h-4 w-4" /> WhatsApp</span>
              )}
            </Button>
            <Button asChild variant="outline" size="sm" disabled={!phone} className="w-full">
              {phone ? (
                <a href={`tel:${phone}`}>
                  <Phone className="h-4 w-4" /> <span className="truncate">Ligar</span>
                </a>
              ) : (
                <span><Phone className="h-4 w-4" /> Ligar</span>
              )}
            </Button>
            <Button asChild variant="outline" size="sm" disabled={!address} className="w-full">
              {address ? (
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">
                  <Navigation className="h-4 w-4" /> <span className="truncate">Maps</span>
                </a>
              ) : (
                <span><Navigation className="h-4 w-4" /> Maps</span>
              )}
            </Button>
          </div>
        )}


        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-[180px] flex-1">
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>Conclusão da obra</span>
              <span className="font-semibold text-foreground">{progress.percent}%</span>
            </div>
            <Progress value={progress.percent} className="h-2" />
          </div>
          {timer && timer.state !== "idle" && (
            <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2">
              <Timer className={`h-4 w-4 ${timer.state === "running" ? "text-success animate-pulse" : "text-muted-foreground"}`} />
              <div className="leading-tight">
                <p className="font-mono text-sm font-semibold">{fmtDuration(timer.netMs)}</p>
                <p className="text-[11px] text-muted-foreground">
                  {timer.state === "running" ? "Em execução" : timer.state === "paused" ? `Pausada — ${timer.currentPauseReason ?? ""}` : "Finalizada"}
                </p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Info({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="truncate font-medium">{value}</p>
      </div>
    </div>
  );
}
