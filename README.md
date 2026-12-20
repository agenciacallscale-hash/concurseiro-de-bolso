# Concurseiro de Bolso

Seu professor de bolso, direto no celular.

Aplicativo web responsivo e instalável (PWA) para organização de estudos, questões, revisões e simulados para concursos.

## Estado do projeto

Esta é a base inicial do MVP. Os dados exibidos sem backend são dados demonstrativos locais e não representam uma base oficial de provas.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Configuração

1. Copie `.env.example` para `.env.local`.
2. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para ativar os recursos de autenticação e persistência.
3. A chave de IA deve permanecer exclusivamente em segredo de servidor/Edge Function. Nunca use chave de provedor no frontend.

Consulte `docs/SETUP.md` e `supabase/schema.sql`.
