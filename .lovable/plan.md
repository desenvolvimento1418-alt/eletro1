## Aprovação Digital de Orçamento pelo Cliente

Fluxo: profissional cria → gera link seguro → cliente acessa, visualiza e aprova/reprova → status atualiza automaticamente no painel.

### 1. Banco de dados (migração)

**Alterações em `budgets`:**
- `share_token` (text, único, indexado) — token aleatório de 32+ bytes
- `token_expires_at` (timestamptz, opcional)
- `token_revoked` (boolean, default false)
- `viewed_at` (timestamptz)
- `rejected_at` (timestamptz)
- `rejection_reason` (text)
- `decided_by` (text: 'client' | 'professional')
- Novos status permitidos: `pendente`, `visualizado`, `reprovado`, `expirado`, `cancelado` (já existem `rascunho`, `enviado`, `aprovado`, `finalizado`)

**Nova tabela `budget_events`** (histórico imutável):
- `budget_id`, `user_id`, `event_type` (created, sent, viewed, approved, rejected, revoked, new_version, cancelled), `metadata` (jsonb), `created_at`
- RLS: dono lê/escreve tudo; INSERTs públicos permitidos apenas via server function (não expor tabela ao anon)

**Política pública de leitura por token:**
- Não abrir SELECT `TO anon` na tabela `budgets` diretamente. Todo acesso do cliente passa por server functions públicas (`/api/public/...` ou `createServerFn` sem auth) usando o cliente publishable com policies restritas OU usando `supabaseAdmin` após validar token.
- Escolha: usar `supabaseAdmin` dentro de handlers públicos, validando `share_token` antes de qualquer read/write. Mais simples e seguro (não vaza dados via PostgREST).

### 2. Server functions / rotas públicas

`src/routes/api/public/budget-share/$token.ts`:
- **GET**: valida token (não revogado, não expirado), marca `viewed_at` + status `visualizado` se ainda `enviado`, insere evento `viewed`, retorna orçamento + itens + profile + client (só campos seguros).
- **POST /approve**: valida token, garante status ainda decidível, seta `status='aprovado'`, `approved_at`, `decided_by='client'`, evento `approved`. Bloqueia se já decidido.
- **POST /reject**: idem, com `rejection_reason` opcional.

Server functions autenticadas (`src/lib/budget-share.functions.ts`):
- `generateShareToken(budgetId, expiresInDays?)` — cria token, seta status `enviado`, evento `sent`.
- `revokeShareToken(budgetId)` — `token_revoked=true`, evento `revoked`.
- `cancelBudget(budgetId)` — status `cancelado`.

### 3. Frontend — painel profissional

**`src/components/budget/BudgetShareDialog.tsx`** (novo):
- Botão "🔗 Gerar link para o cliente" no `BudgetDetailHeader`
- Exibe URL, copiar, WhatsApp, e-mail, validade opcional, revogar
- Substitui os botões "Marcar enviado" / "Marcar aprovado" (removidos — status vira automático)

**`BudgetDetailHeader.tsx`**: adicionar botão Compartilhar/Gerar Link e Cancelar; remover marcação manual de aprovado. Editar mantém, mas se orçamento já foi enviado e sofrer alteração relevante → cria nova versão (função `createNewVersion` reaproveitando `duplicateBudget`, invalidando token anterior).

**`src/routes/_authenticated/budgets/index.tsx`**: adicionar filtros por status, busca, e cartões-resumo (total, pendentes, aprovados, reprovados, expirados, cancelados). Realtime via `supabase.channel` na tabela `budgets`.

**Histórico**: nova aba/seção no detalhe do orçamento mostrando `budget_events`.

### 4. Frontend — página pública do cliente

**`src/routes/budget-share.$token.tsx`** (rota pública, top-level, sem `_authenticated`):
- `head()` com noindex
- Loader chama server fn pública que valida e retorna dados
- Renderiza: logo/nome profissional, cliente, nº orçamento, datas, obra, itens (materiais eletricista com preços; materiais cliente sem preços), total, pagamento, observações
- Botões "Aprovar" / "Não aprovar" com modal de confirmação
- Modal de reprovação com motivos pré-definidos + campo livre
- Tela de sucesso pós-decisão; se já decidido, mostra status final
- Se expirado/revogado/cancelado: mensagem clara

### 5. Segurança
- Token: `crypto.randomUUID()` + `randomBytes(24).toString('base64url')` (>=32 chars)
- Validação server-side em toda chamada pública
- Decisão gravada uma vez: verificar status antes de aceitar
- Cliente nunca vê `user_id` ou dados de outros orçamentos
- RLS mantém isolamento na app autenticada

### 6. Versionamento automático
- Ao editar campos financeiros de orçamento com status ≠ `rascunho`/`cancelado`: bloquear edição direta e sugerir "Criar nova versão". Nova versão = duplicar + `version+1` + status `rascunho` + evento `new_version`. Versão anterior mantém histórico e fica bloqueada.

### Arquivos afetados (resumo)

Novos: migração SQL, `src/lib/budget-share.functions.ts`, `src/routes/api/public/budget-share.$token.ts` (+ approve/reject), `src/routes/budget-share.$token.tsx`, `src/components/budget/BudgetShareDialog.tsx`, `src/components/budget/BudgetHistoryPanel.tsx`, `src/components/budget/BudgetRejectDialog.tsx` (público).

Editados: `BudgetDetailHeader.tsx`, `useBudgetDetail.ts`, `budgets/index.tsx`, `__root.tsx` (realtime opcional).

### Fora de escopo
- Envio real de e-mail (deixar como `mailto:` por ora, integração SMTP futura)
- Notificações push
- Cron de expiração automática (usar checagem lazy no acesso; job pode vir depois)

Confirma que posso implementar tudo acima?
