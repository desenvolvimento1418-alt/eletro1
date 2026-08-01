import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, UserPlus, Users, MapPin, Phone, Check, X, FolderKanban } from "lucide-react";

export type FieldClientData = {
  id: string | null;
  name: string;
  phone: string;
  email: string;
  document: string;
  address: string;
  notes: string;
};

export const EMPTY_FIELD_CLIENT: FieldClientData = {
  id: null,
  name: "",
  phone: "",
  email: "",
  document: "",
  address: "",
  notes: "",
};

interface Props {
  value: FieldClientData;
  onChange: (v: FieldClientData) => void;
}

export function FieldClientStep({ value, onChange }: Props) {
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [search, setSearch] = useState("");

  const clients = useQuery({
    queryKey: ["field-clients-picker"],
    queryFn: async () =>
      (await supabase
        .from("clients")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300)).data ?? [],
  });

  const projectCounts = useQuery({
    queryKey: ["field-client-project-counts"],
    queryFn: async () => {
      const { data } = await supabase.from("projects").select("client_id");
      const map: Record<string, number> = {};
      (data ?? []).forEach((p: any) => {
        if (p.client_id) map[p.client_id] = (map[p.client_id] ?? 0) + 1;
      });
      return map;
    },
  });

  const list = clients.data ?? [];
  const q = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!q) return list.slice(0, 6);
    return list
      .filter((c: any) =>
        [c.name, c.phone, c.whatsapp, c.document, c.address, c.city]
          .filter(Boolean)
          .some((f: string) => String(f).toLowerCase().includes(q)),
      )
      .slice(0, 25);
  }, [list, q]);

  const selectClient = (c: any) => {
    onChange({
      id: c.id,
      name: c.name ?? "",
      phone: c.phone ?? c.whatsapp ?? "",
      email: c.email ?? "",
      document: c.document ?? "",
      address: c.address ?? "",
      notes: c.notes ?? "",
    });
  };

  const clearSelection = () => onChange({ ...EMPTY_FIELD_CLIENT });

  if (value.id) {
    const count = projectCounts.data?.[value.id] ?? 0;
    return (
      <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-extrabold text-sm truncate flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" /> {value.name}
            </div>
            <div className="text-[11px] text-muted-foreground truncate">
              {value.phone || "Sem telefone"} · {value.address || "Sem endereço"}
            </div>
            {value.email && (
              <div className="text-[11px] text-muted-foreground truncate">{value.email}</div>
            )}
            {value.document && (
              <div className="text-[11px] text-muted-foreground truncate">CPF/CNPJ: {value.document}</div>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearSelection}
            className="text-[11px] font-bold gap-1 shrink-0"
          >
            <X className="h-3.5 w-3.5" /> Trocar
          </Button>
        </div>

        <Badge variant="secondary" className="text-[10px] font-bold gap-1">
          <FolderKanban className="h-3 w-3" />
          {count > 0 ? `${count} projeto(s) anterior(es)` : "Primeiro atendimento"}
        </Badge>

        {value.notes && (
          <p className="text-[11px] text-muted-foreground bg-background rounded-lg p-2 border">
            {value.notes}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode("existing")}
          className={`p-2.5 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            mode === "existing" ? "border-primary bg-primary/10 text-primary" : "border-border"
          }`}
        >
          <Users className="h-4 w-4" /> Cliente existente
        </button>
        <button
          type="button"
          onClick={() => setMode("new")}
          className={`p-2.5 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            mode === "new" ? "border-primary bg-primary/10 text-primary" : "border-border"
          }`}
        >
          <UserPlus className="h-4 w-4" /> Novo cliente
        </button>
      </div>

      {mode === "existing" ? (
        <div className="space-y-2">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, telefone, CPF/CNPJ ou endereço"
              className="h-11 text-xs rounded-xl pl-9"
            />
          </div>

          {!q && (
            <p className="text-[11px] font-bold text-muted-foreground px-1">
              Últimos clientes atendidos
            </p>
          )}

          <div className="space-y-2 max-h-[320px] overflow-y-auto">
            {clients.isLoading ? (
              <p className="text-xs text-muted-foreground p-3 text-center">Carregando…</p>
            ) : filtered.length === 0 ? (
              <div className="text-center p-4 space-y-2 border-2 border-dashed rounded-xl">
                <p className="text-xs text-muted-foreground">Nenhum cliente encontrado.</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onChange({ ...EMPTY_FIELD_CLIENT, name: search });
                    setMode("new");
                  }}
                  className="text-xs font-bold rounded-xl gap-1"
                >
                  <UserPlus className="h-4 w-4" /> Cadastrar novo
                </Button>
              </div>
            ) : (
              filtered.map((c: any) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectClient(c)}
                  className="w-full text-left p-3 rounded-xl border-2 hover:border-primary transition cursor-pointer bg-card"
                >
                  <div className="font-bold text-sm truncate">{c.name}</div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-2 truncate">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {c.phone || c.whatsapp || "—"}
                    </span>
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="h-3 w-3" /> {c.address || "—"}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <Label className="text-xs font-bold">Nome do Cliente*</Label>
            <Input
              value={value.name}
              onChange={(e) => onChange({ ...value, name: e.target.value })}
              placeholder="Ex: João da Silva"
              className="h-10 text-xs rounded-xl mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs font-bold">Telefone / WhatsApp</Label>
              <Input
                value={value.phone}
                onChange={(e) => onChange({ ...value, phone: e.target.value })}
                placeholder="(11) 99999-8888"
                className="h-10 text-xs rounded-xl mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-bold">CPF/CNPJ (opcional)</Label>
              <Input
                value={value.document}
                onChange={(e) => onChange({ ...value, document: e.target.value })}
                placeholder="000.000.000-00"
                className="h-10 text-xs rounded-xl mt-1"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-bold">E-mail</Label>
            <Input
              type="email"
              value={value.email}
              onChange={(e) => onChange({ ...value, email: e.target.value })}
              placeholder="cliente@email.com"
              className="h-10 text-xs rounded-xl mt-1"
            />
          </div>

          <div>
            <Label className="text-xs font-bold">Endereço</Label>
            <Input
              value={value.address}
              onChange={(e) => onChange({ ...value, address: e.target.value })}
              placeholder="Rua, número e bairro"
              className="h-10 text-xs rounded-xl mt-1"
            />
          </div>

          <div>
            <Label className="text-xs font-bold">Observações</Label>
            <Textarea
              value={value.notes}
              onChange={(e) => onChange({ ...value, notes: e.target.value })}
              placeholder="Informações úteis sobre o cliente"
              className="text-xs rounded-xl mt-1 min-h-[60px]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
