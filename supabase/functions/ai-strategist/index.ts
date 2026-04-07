import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { data } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const communityContext = data.community_context || '';
    const contextBlock = communityContext
      ? `\n\nCommunity background (provided by the owner):\n${communityContext}\n\nUse this context to tailor your advice to their specific niche, audience, and goals.`
      : '';

    const churnInfo = data.churn_pct != null
      ? `\n\nLatest monthly churn rate: ${data.churn_pct.toFixed(1)}%. Monthly revenue data is also included — use it to assess revenue health and churn trends.`
      : '';

    const systemPrompt = `You are a strategic advisor for Skool community owners. Given the daily metrics and recent trends, provide actionable insights.${contextBlock}${churnInfo}

Return a JSON object with exactly these 4 keys:
- "main_insight": A 2-3 sentence strategic observation about the community's current state
- "biggest_risk": The most critical risk or threat to address right now (1-2 sentences)
- "best_next_move": The single most impactful action to take (1-2 sentences)
- "deprioritize": Something the owner should stop worrying about or deprioritize (1-2 sentences)

Be specific, data-driven, and actionable. Reference actual numbers from the data.`;

    const userPrompt = `Here's today's community data:\n${JSON.stringify(data, null, 2)}\n\nProvide your strategic analysis as JSON.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "provide_insights",
              description: "Provide strategic insights for the community owner",
              parameters: {
                type: "object",
                properties: {
                  main_insight: { type: "string" },
                  biggest_risk: { type: "string" },
                  best_next_move: { type: "string" },
                  deprioritize: { type: "string" },
                },
                required: ["main_insight", "biggest_risk", "best_next_move", "deprioritize"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "provide_insights" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Add funds in Settings > Workspace > Usage." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const result = await response.json();
    const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      const insights = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(insights), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("No tool call in response");
  } catch (e) {
    console.error("strategist error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
