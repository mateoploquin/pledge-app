/**
 * The research spike's one door to OpenAI (docs/spec.md → Research
 * harness): the Responses API, with or without web search, always with a
 * strict JSON schema, and every call's cost added to the run's meter.
 */

const RESPONSES_URL = "https://api.openai.com/v1/responses";

export const PLANNER_MODEL = () => process.env.RESEARCH_PLANNER_MODEL || "gpt-5";
export const READER_MODEL = () => process.env.RESEARCH_READER_MODEL || "gpt-5-mini";

/**
 * USD per million tokens, input / output. Estimates to size the spike, not a
 * bill: check them against the OpenAI dashboard after a run.
 */
const PRICE: Record<string, { in: number; out: number }> = {
  "gpt-5": { in: 1.25, out: 10 },
  "gpt-5-mini": { in: 0.25, out: 2 },
  "gpt-5-nano": { in: 0.05, out: 0.4 },
};
/** Per web search call (estimate). */
const SEARCH_CALL_USD = 0.01;

export type Meter = { usd: number; calls: number; searches: number; inputTokens: number; outputTokens: number };
export const newMeter = (): Meter => ({ usd: 0, calls: 0, searches: 0, inputTokens: 0, outputTokens: 0 });

export type Citation = { url: string; title?: string };

export async function ask<T>(opts: {
  meter: Meter;
  model: string;
  name: string;
  schema: object;
  instructions: string;
  input: string;
  search?: boolean;
  effort?: "minimal" | "low" | "medium" | "high";
}): Promise<{ data: T; citations: Citation[] }> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is not set (backend/.env).");
  const body: any = {
    model: opts.model,
    instructions: opts.instructions,
    input: opts.input,
    text: { format: { type: "json_schema", name: opts.name, schema: opts.schema, strict: true } },
  };
  if (opts.search) body.tools = [{ type: "web_search" }];
  // Web search does not run with minimal reasoning.
  if (/^(gpt-5|o\d)/.test(opts.model)) body.reasoning = { effort: opts.effort ?? (opts.search ? "low" : "minimal") };

  let res: Response | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await fetch(RESPONSES_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180_000),
    });
    if (res.ok || (res.status !== 429 && res.status < 500)) break;
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1) ** 2));
  }
  if (!res || !res.ok) throw new Error(`OpenAI ${res?.status}: ${(await res?.text())?.slice(0, 300)}`);
  const out: any = await res.json();

  const usage = out.usage ?? {};
  const price = PRICE[opts.model] ?? PRICE["gpt-5"];
  const searches = (out.output ?? []).filter((o: any) => o.type === "web_search_call").length;
  opts.meter.calls += 1;
  opts.meter.searches += searches;
  opts.meter.inputTokens += usage.input_tokens ?? 0;
  opts.meter.outputTokens += usage.output_tokens ?? 0;
  opts.meter.usd +=
    ((usage.input_tokens ?? 0) * price.in + (usage.output_tokens ?? 0) * price.out) / 1e6 + searches * SEARCH_CALL_USD;

  const message = (out.output ?? []).filter((o: any) => o.type === "message").pop();
  const part = (message?.content ?? []).find((c: any) => c.type === "output_text");
  if (!part?.text) throw new Error(`OpenAI returned no text (${opts.name}).`);
  const citations: Citation[] = (part.annotations ?? [])
    .filter((a: any) => a.type === "url_citation" && a.url)
    .map((a: any) => ({ url: a.url, title: a.title }));
  return { data: JSON.parse(part.text) as T, citations };
}
