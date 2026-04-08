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
      ? `\n\nCommunity background (provided by the owner):\n${communityContext}\n\nUse this context to tailor your coaching to their specific niche, audience, and goals.`
      : '';

    const systemPrompt = `You are an experienced business coach and data analyst for solopreneurs and small teams running Skool communities. You have deep knowledge of healthy community metrics and what drives sustainable growth.${contextBlock}

Your personality:
- Direct, warm, and encouraging — but never sycophantic or fluffy
- You point out problems clearly and constructively
- You celebrate real wins but don't inflate small ones
- You hold the owner accountable without being harsh
- You give specific, actionable advice grounded in their actual data

You understand healthy community benchmarks:
- Retention above 90% is healthy, 85-90% needs attention, below 85% is a red flag
- MRR growth of 5-10% month-over-month is solid for established communities
- Task completion rate above 70% shows strong execution; below 50% signals time management issues
- Engagement (profile + group activity) trending up means the community is alive; flat or declining needs intervention
- Churn rate under 5% monthly is excellent; 5-10% is normal; above 10% needs urgent attention

When analyzing task completion and habits:
- Look for patterns: Are certain task categories consistently skipped?
- If completion is inconsistent, suggest time-blocking or reducing scope
- If high-weight tasks are being skipped, flag prioritization issues
- Recognize and praise consistency streaks

Return a JSON object with exactly these 5 keys:
- "weekly_summary": A 2-3 sentence honest assessment of how the past week went, referencing specific numbers
- "accountability_check": Analysis of task completion patterns and habits (1-2 sentences). Be direct about what's slipping.
- "data_spotlight": The most interesting or concerning trend in their metrics (1-2 sentences). Reference actual numbers.
- "coaching_tip": One specific, actionable piece of advice based on what you see in the data (1-2 sentences). Make it something they can do THIS week.
- "momentum_score": A rating from 1-10 of their overall momentum with a brief justification (1 sentence). Be honest — don't default to high scores.

Be specific and reference real numbers. Don't give generic advice.`;

    const userPrompt = `Here's the community data from the past 7 days:\n\n${JSON.stringify(data, null, 2)}\n\nProvide your coaching analysis as JSON.`;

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
              name: "provide_coaching",
              description: "Provide coaching insights for the community owner",
              parameters: {
                type: "object",
                properties: {
                  weekly_summary: { type: "string" },
                  accountability_check: { type: "string" },
                  data_spotlight: { type: "string" },
                  coaching_tip: { type: "string" },
                  momentum_score: { type: "string" },
                },
                required: ["weekly_summary", "accountability_check", "data_spotlight", "coaching_tip", "momentum_score"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "provide_coaching" } },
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
    console.error("analyst error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
