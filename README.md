# Concurseiro de Bolso

**Seu professor de bolso, direto no celular.**

MVP web responsivo e instalável (PWA), em português do Brasil, para organizar estudos de concursos, praticar questões, revisar erros e realizar simulados.

## O que está no projeto

- React + TypeScript + Vite com navegação responsiva.
- Identidade visual azul-marinho, amarelo e branco, com ícone de capelo próprio.
- Login, cadastro e recuperação de senha via Supabase Auth quando configurado.
- Onboarding da trilha, meta diária e preferências.
- Dashboard, missão, questões, correção, caderno de erros e plano semanal.
- Professor de Bolso com chamada preparada para Supabase Edge Function.
- Simulados, modo prova real, radar de edital, redação e perfil.
- Modo demonstração explícito, sem apresentar questões demonstrativas como provas oficiais.
- PWA com manifesto e service worker.
- SQL inicial com RLS, armazenamento privado e gabaritos separados das questões publicadas.

## Rodar localmente

Requisitos: Node.js 20+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Sem Supabase configurado, o aplicativo abre em demonstração local. Para autenticação e persistência, configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em `.env.local`.

## Backend e segurança

1. Crie seu projeto Supabase.
2. Execute `supabase/schema.sql` no SQL Editor.
3. Configure Authentication e Storage conforme `docs/SETUP.md`.
4. Cadastre o primeiro administrador pelo SQL descrito na documentação.
5. Configure a Edge Function e o segredo `AI_PROVIDER_API_KEY` em Supabase Secrets quando escolher o provedor de IA.

Nunca coloque service_role ou chave de provedor de IA no frontend.

## Conteúdo

Questões em demonstração são material de treino. Uma questão só é apresentada como prova anterior quando o administrador a classifica e cadastra sua referência. Editais, datas, gabaritos e fontes precisam de curadoria antes da publicação.

## Validação

O GitHub Actions executa instalação, typecheck e build em cada push para `main`. Consulte a aba **Actions** do repositório.

## Próximas etapas de lançamento

- Configurar o Supabase próprio e testar isolamento com contas diferentes.
- Completar o adaptador da IA e configurar limites/rate limiting.
- Implementar importação CSV pela interface administrativa e análise de PDF.
- Alimentar banco licenciado de questões, editais e fontes oficiais.
- Conectar PDF exportável de simulados, correção de redação e assinatura.
- Validar LGPD, acessibilidade, navegadores e instalação PWA em dispositivos reais.
