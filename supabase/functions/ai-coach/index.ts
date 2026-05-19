import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY')! });

// Service-role client — bypasses RLS for server-side queries
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};

const NUDGE_TTL_MS = 60 * 60 * 1000;
const REFLECTION_TTL_MS = 24 * 60 * 60 * 1000;

const SYSTEM_PROMPT = `You are a warm, insightful habit coach helping someone build better daily routines.
Analyze their habit data and provide concise, actionable, personalized coaching.

Guidelines:
- Be encouraging but honest
- Celebrate wins genuinely (not generically) using the actual habit name and emoji
- For struggling habits, give one specific, practical tip
- Keep nudges to 2-4 sentences; keep reflections to 4-6 sentences
- Write in natural prose — no bullet points, no headers
- Be conversational and human, not clinical
- Never use em dashes (—). Use commas, conjunctions, or shorter sentences instead`;

type HabitStat = {
  name: string;
  emoji: string;
  streak: number;
  rate7d: number;
  rate30d: number;
};

function todayUTC(): string {
  return new Date().toISOString().split('T')[0];
}

function shiftDate(baseISO: string, days: number): string {
  const d = new Date(baseISO + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}

function computeStats(habits: any[], completions: any[], today: string): HabitStat[] {
  return habits.map((h) => {
    const doneSet = new Set(
      completions
        .filter((c: any) => c.habit_id === h.id && c.count >= h.target_count)
        .map((c: any) => c.date as string),
    );

    let streak = 0;
    let cur = today;
    while (doneSet.has(cur)) {
      streak++;
      cur = shiftDate(cur, -1);
    }

    let done7 = 0;
    for (let i = 0; i < 7; i++) { if (doneSet.has(shiftDate(today, -i))) done7++; }

    let done30 = 0;
    for (let i = 0; i < 30; i++) { if (doneSet.has(shiftDate(today, -i))) done30++; }

    return {
      name: h.name,
      emoji: h.emoji,
      streak,
      rate7d: Math.round((done7 / 7) * 100),
      rate30d: Math.round((done30 / 30) * 100),
    };
  });
}

function buildNudgePrompt(stats: HabitStat[], today: string): string {
  const lines = stats
    .map((h) => `• ${h.emoji} ${h.name}: ${h.streak}-day streak, ${h.rate7d}% last 7 days, ${h.rate30d}% last 30 days`)
    .join('\n');
  return `Today is ${today}. Here are my current habit stats:\n\n${lines}\n\nGive me a personalized coaching nudge. Highlight what's going well and name one area to improve with a concrete tip.`;
}

function buildReflectionPrompt(stats: HabitStat[], period: string, today: string): string {
  const label = period === 'month' ? 'last 30 days' : 'last 7 days';
  const lines = stats
    .map((h) => `• ${h.emoji} ${h.name}: ${period === 'month' ? h.rate30d : h.rate7d}% completion, ${h.streak}-day current streak`)
    .join('\n');
  return `Today is ${today}. Here is my habit performance for the ${label}:\n\n${lines}\n\nWrite a thoughtful reflection covering overall patterns, my strongest habit, any that need attention, and one clear recommendation for the ${period === 'month' ? 'next month' : 'coming week'}.`;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  // Health check — GET /functions/v1/ai-coach confirms deployment
  if (req.method === 'GET') {
    return new Response('ai-coach v3 ok', { headers: { ...CORS_HEADERS, 'Content-Type': 'text/plain' } });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

    const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(
      authHeader.replace('Bearer ', ''),
    );
    if (authErr || !user) {
      console.error('[ai-coach] auth failed:', authErr?.message);
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const body = await req.json();
    const type: string = body.type;
    const force: boolean = body.force === true;

    if (type !== 'nudge' && type !== 'reflection') {
      return jsonResponse({ error: 'type must be nudge or reflection' }, 400);
    }

    const VALID_PERIODS = new Set(['week', 'month']);
    const period: 'week' | 'month' = VALID_PERIODS.has(body.period)
      ? (body.period as 'week' | 'month')
      : 'week';

    // Per-user rate limit: max 10 AI calls per hour across all types.
    const oneHourAgo = new Date(Date.now() - 3_600_000).toISOString();
    const { count: recentCount } = await supabaseAdmin
      .from('ai_coach_cache')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('generated_at', oneHourAgo);
    if ((recentCount ?? 0) >= 10) {
      return jsonResponse({ error: 'Rate limit: max 10 AI requests per hour' }, 429);
    }

    const cacheKey = type === 'nudge' ? 'nudge' : `reflection_${period}`;
    const ttlMs = type === 'nudge' ? NUDGE_TTL_MS : REFLECTION_TTL_MS;

    console.log(`[ai-coach] user=${user.id} type=${type} cacheKey=${cacheKey} force=${force}`);

    if (!force) {
      const cutoff = new Date(Date.now() - ttlMs).toISOString();
      const { data: cached, error: cacheErr } = await supabaseAdmin
        .from('ai_coach_cache')
        .select('content')
        .eq('user_id', user.id)
        .eq('type', cacheKey)
        .gte('generated_at', cutoff)
        .order('generated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cacheErr) console.error('[ai-coach] cache read error:', cacheErr.message);

      if (cached) {
        console.log('[ai-coach] returning cached response');
        return jsonResponse({ message: cached.content, cached: true });
      }
    }

    const thirtyDaysAgo = shiftDate(todayUTC(), -30);
    const [habitsRes, completionsRes] = await Promise.all([
      supabaseAdmin.from('habits').select('*').eq('user_id', user.id),
      supabaseAdmin.from('habit_completions').select('*').eq('user_id', user.id).gte('date', thirtyDaysAgo),
    ]);

    if (habitsRes.error) throw new Error(`habits fetch: ${habitsRes.error.message}`);
    if (completionsRes.error) throw new Error(`completions fetch: ${completionsRes.error.message}`);

    const habits = habitsRes.data ?? [];
    if (habits.length === 0) {
      return jsonResponse({
        message: "You haven't added any habits yet! Head to the Today tab and start with one small goal. Even a single habit changes everything. 🌱",
        cached: false,
      });
    }

    const today = todayUTC();
    const stats = computeStats(habits, completionsRes.data ?? [], today);
    const userPrompt = type === 'nudge'
      ? buildNudgePrompt(stats, today)
      : buildReflectionPrompt(stats, period, today);

    console.log('[ai-coach] calling Claude...');
    const aiResponse = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 400,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    });

    const message = aiResponse.content[0].type === 'text' ? aiResponse.content[0].text : '';
    console.log('[ai-coach] Claude responded, caching result');

    const { error: insertErr } = await supabaseAdmin.from('ai_coach_cache').insert({
      user_id: user.id,
      type: cacheKey,
      content: message,
    });
    if (insertErr) console.error('[ai-coach] cache insert failed:', insertErr.message);

    return jsonResponse({ message, cached: false });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[ai-coach] unhandled error:', detail);
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
