import { Card, CardContent } from "@/components/ui/card";
import { dateBR } from "@/lib/format";

interface BudgetHeaderInfoProps {
  profile: any;
  client: any;
  project: any;
  title: string;
  createdAt: string;
  validityDays: number;
}

export function BudgetHeaderInfo({
  profile,
  client,
  project,
  title,
  createdAt,
  validityDays,
}: BudgetHeaderInfoProps) {
  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        {profile?.logo_url && (
          <div className="flex justify-start border-b pb-3">
            <img src={profile.logo_url} alt="Logo" className="max-h-16 object-contain" />
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <div className="p-2.5 rounded bg-muted/30 border">
            <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-1">
              Profissional / Eletricista Responsável
            </div>
            <div className="font-bold text-foreground text-base">
              {profile?.company_name || profile?.full_name || "Eletricista Pro"}
            </div>
            {profile?.crea_cft && (
              <div className="text-xs font-semibold text-primary">Registro: {profile.crea_cft}</div>
            )}
            {profile?.document && <div className="text-xs text-muted-foreground">CPF/CNPJ: {profile.document}</div>}
            {profile?.phone && <div className="text-xs">{profile.phone}</div>}
            {profile?.email && <div className="text-xs">{profile.email}</div>}
          </div>

          <div className="p-2.5 rounded bg-muted/30 border">
            <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-1">
              Cliente / Contratante
            </div>
            <div className="font-bold text-foreground text-base">{client?.name ?? "—"}</div>
            {client?.document && <div className="text-xs text-muted-foreground">CPF/CNPJ: {client.document}</div>}
            {client?.phone && <div className="text-xs">Tel: {client.phone}</div>}
            {client?.address && <div className="text-xs">{client.address}</div>}
          </div>

          <div>
            <div className="text-xs uppercase text-muted-foreground">Projeto / Identificação de Obra</div>
            <div className="font-semibold text-foreground">{project?.name ?? title}</div>
            {project?.address && <div className="text-xs text-muted-foreground">{project.address}</div>}
          </div>

          <div>
            <div className="text-xs uppercase text-muted-foreground">Data de Emissão · Validade</div>
            <div className="font-semibold">{dateBR(createdAt)} · {validityDays ?? 15} dias de validade</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}