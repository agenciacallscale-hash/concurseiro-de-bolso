# Configuração do Concurseiro de Bolso

## 1. Rodar localmente

Requisitos: Node.js 20 ou superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Sem variáveis Supabase, o app abre em modo de demonstração. Os resultados, questões e métricas locais são ilustrativos e não representam estatísticas oficiais.

## 2. Criar e conectar seu Supabase

1. Crie um projeto próprio em Supabase.
2. Abra **SQL Editor** e execute o conteúdo de `supabase/schema.sql`.
3. Em **Project Settings → API**, copie a Project URL e a chave pública publishable/anon.
4. Preencha no ambiente de desenvolvimento/hosting:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Reinicie o servidor ou faça novo deploy.
6. Em **Authentication → URL Configuration**, configure Site URL e Redirect URLs do domínio local e de produção.
7. Em **Authentication → Providers**, mantenha habilitado Email. Configure SMTP próprio antes de disponibilizar recuperação de senha em produção.
8. Teste cadastro, confirmação de e-mail, login, recuperação e isolamento de dados com duas contas diferentes.

O schema cria o perfil automaticamente a partir de `auth.users`. A chave pública pode estar no frontend porque a proteção depende de RLS. Nunca coloque a chave `service_role` no navegador.

## 3. Criar o primeiro administrador

1. Crie a conta do administrador normalmente pelo fluxo de cadastro.
2. Confirme o e-mail caso a confirmação esteja habilitada.
3. No painel Supabase → SQL Editor, execute, substituindo o e-mail:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where email = 'admin@seudominio.com'
);
```

4. Saia e entre novamente no aplicativo.

A autorização verdadeira é a política RLS e a função `public.is_admin()`, não a visibilidade do menu no frontend. Restrinja quem pode executar SQL administrativo.

## 4. Importar questões

A tabela `public.questions` armazena enunciado e alternativas. Gabarito e explicação ficam na tabela administrativa `public.question_answer_keys`. A função `public.submit_question_answer(...)` registra a resposta e devolve a correção após a entrega, sem expor as chaves aos alunos.

Fluxo recomendado:
1. Organize o CSV com colunas equivalentes a `statement`, `alternatives`, `answer_index`, `explanation`, `organization`, `role_name`, `exam_board`, `exam_year`, `source_reference`, `source_url`, `question_type`.
2. Importe pela área de Table Editor ou por script administrativo seguro.
3. Cadastre `question_type='previous_exam'` somente quando houver fonte identificável e direito de uso.
4. Mantenha `status='pending'` e `is_published=false` até revisão.
5. Após conferência, admin aprova e publica.

Não rotule questões geradas ou sem fonte como provas oficiais. Verifique licenciamento e direitos autorais antes de importar bancos de terceiros.

## 5. Configurar IA com segurança

O frontend deve chamar uma Supabase Edge Function autenticada. Faça deploy de `supabase/functions/study-assistant/index.ts` e cadastre a chave do provedor em **Supabase → Edge Functions → Secrets** (ou via CLI):

```bash
supabase secrets set AI_PROVIDER_API_KEY=...
supabase secrets set APP_ORIGIN=https://app.seudominio.com
supabase functions deploy study-assistant
```

Não adicione a chave de IA a `.env.local` com prefixo `VITE_`, a arquivos versionados ou ao bundle do navegador. Configure `APP_ORIGIN` com a origem HTTPS exata do frontend publicado para a política CORS. A função deve validar JWT, plano/limites, entrada e saída, e aplicar rate limit antes de chamar o provedor.

## 6. O que falta para lançamento

- Projeto Supabase real, URL/chave pública e teste de todas as políticas com usuários distintos.
- Configurar SMTP, domínio, links de recuperação e termos de privacidade.
- Conteúdo licenciado/revisado: questões, gabaritos, fontes oficiais, editais e alertas.
- Implementar e testar importação CSV na área administrativa.
- Conectar provedor de IA, segredo de servidor, limites, observabilidade e tratamento de erros.
- Implementar extração real de PDFs e avaliação de redação com critérios específicos por banca.
- Definir planos, checkout e webhooks de assinatura.
- Revisar regras de ranking, LGPD, retenção/eliminação de dados, acessibilidade e segurança.
- Testar instalação PWA, cache, funcionamento offline e navegadores móveis.
- Validar o app em ambiente de staging antes de receber usuários reais.

## 7. Limitações atuais do MVP

A versão inicial inclui uma experiência navegável e dados demonstrativos no browser. Sem Supabase configurado, login, progresso e respostas permanecem locais neste navegador. A função de IA é um esqueleto seguro e precisa ser configurada com um provedor antes de responder conteúdo gerado. Radar, simulados, plano e redação têm interface de demonstração até que dados e serviços reais sejam conectados.
