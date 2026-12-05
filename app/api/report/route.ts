import { NextResponse } from "next/server";
import { getSession, provisioningClient } from "@/lib/auth";
import { readReport, reportCsv } from "@/lib/reports";
import { isUuid } from "@/lib/validation";
import type { ReportContent, Totals } from "@/lib/types";

const problem = (error: string, status: number) => NextResponse.json({ error }, { status });
const model = "gemini-2.5-flash-lite";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return problem("Sign in to generate a report.", 401);
  if (request.headers.get("sec-fetch-site") === "cross-site") return problem("Invalid request origin.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return problem("Expected JSON.", 415);
  const input = await request.json().catch(() => null);
  if (!isUuid(input?.operation)) return problem("Select a valid operation.", 400);
  const scope = session.profile.role === "staff" ? session.profile.assigned_purok : input.scope;
  if (typeof scope !== "string" || !scope.trim() || scope.length > 80) return problem("Select a purok for staff review.", 400);
  const key = process.env.GEMINI_API_KEY;
  const admin = provisioningClient();
  if (!key || !admin) return problem("Report generation needs the Gemini API key and Supabase server key.", 503);

  const { data, error } = await session.db.rpc("report_totals", { target: input.operation, purok_scope: scope });
  if (error) return problem("Could not calculate report totals.", 500);
  if (!data) return problem("The operation is unavailable.", 404);
  const totals = data as Totals;
  let narrative: string | undefined;
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "Write a concise simulated relief distribution summary in plain English. Use only the provided aggregate totals. Household figures are scoped to one purok. All stock figures are shared across the operation. Never infer eligibility, identifiers, reasons, interview findings or additional numbers." }] },
        contents: [{ parts: [{ text: JSON.stringify(totals) }] }],
        generationConfig: { maxOutputTokens: 650, temperature: 0.2, thinkingConfig: { thinkingBudget: 0 } }
      })
    });
    if (!response.ok) {
      const message = response.status === 404
        ? "Gemini 2.5 Flash-Lite is unavailable for this key. Ask your administrator to check model access."
        : "Gemini could not generate the report. Try again or ask your administrator to check the key.";
      return problem(message, 502);
    }
    const result = await response.json();
    const candidate = result.candidates?.[0];
    if (candidate?.finishReason === "STOP") {
      narrative = candidate.content?.parts?.filter((part: { thought?: boolean; text?: unknown }) => !part.thought && typeof part.text === "string")
        .map((part: { text: string }) => part.text).join("\n").trim();
    }
  } catch {
    return problem("Gemini did not respond in time. Try again.", 502);
  }
  if (!narrative || narrative.length > 6000) return problem("Gemini did not return a complete draft.", 502);
  const content: ReportContent = { narrative, scope, totals };
  const { error: saveError } = await admin.from("report_drafts").insert({
    operation_id: input.operation, draft_text: JSON.stringify(content)
  });
  return saveError ? problem("The generated draft could not be saved.", 500) : NextResponse.json({ saved: true }, { status: 201 });
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return problem("Sign in to export a report.", 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!isUuid(id)) return problem("Select a valid draft.", 400);
  const { data, error } = await session.db.from("report_drafts").select("draft_text, generated_at, verified_at").eq("id", id).maybeSingle();
  if (error) return problem("Could not load the report.", 500);
  if (!data) return problem("Report unavailable.", 404);
  if (!data.verified_at) return problem("A staff member must verify the report before export.", 409);
  return new Response(reportCsv(readReport(data.draft_text), data.generated_at, data.verified_at), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="relieftrack-${id}.csv"`,
      "Cache-Control": "private, no-store"
    }
  });
}
