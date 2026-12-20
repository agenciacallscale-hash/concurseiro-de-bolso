import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "https://example.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return Response.json({ error: "Método não permitido." }, { status: 405, headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return Response.json({ error: "Autenticação obrigatória." }, { status: 401, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) {
    return Response.json({ error: "Função não configurada." }, { status: 500, headers: corsHeaders });
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) {
    return Response.json({ error: "Sessão inválida." }, { status: 401, headers: corsHeaders });
  }

  let body: { message?: string; subject?: string; level?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Corpo JSON inválido." }, { status: 400, headers: corsHeaders });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 6000) {
    return Response.json({ error: "Envie uma dúvida de até 6.000 caracteres." }, { status: 400, headers: corsHeaders });
  }

  // Configure AI_PROVIDER_API_KEY as an Edge Function secret, never in browser code.
  // Connect a provider SDK here, with request quotas, moderation, logging and plan checks.
  const providerKey = Deno.env.get("AI_PROVIDER_API_KEY");
  if (!providerKey) {
    return Response.json({
      error: "Professor de IA ainda não configurado. O restante do app continua disponível.",
      configured: false,
    }, { status: 503, headers: corsHeaders });
  }

  // Deliberately do not guess a provider endpoint/model. Add the chosen provider here.
  return Response.json({
    error: "Chave detectada. Falta configurar o adaptador do provedor de IA escolhido.",
    configured: true,
  }, { status: 501, headers: corsHeaders });
});