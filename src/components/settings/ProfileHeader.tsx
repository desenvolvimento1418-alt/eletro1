import { UserCheck } from "lucide-react";

export function ProfileHeader() {
  return (
    <div>
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <UserCheck className="h-6 w-6 text-primary" /> Perfil Profissional & Empresa
      </h1>
      <p className="text-sm text-muted-foreground">
        Estes dados, registro do conselho técnico e logomarca aparecem automaticamente no cabeçalho das propostas comerciais, orçamentos e relatórios PDF.
      </p>
    </div>
  );
}