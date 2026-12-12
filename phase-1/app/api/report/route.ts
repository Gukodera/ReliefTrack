import { createProvisioningClient, getSession } from "../../../lib/auth";
import { findReport } from "../../../lib/report-data";
import { isReportId, readTotals, reportCsv, type ReportTotals } from "../../../lib/reports";

const modelUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
const privateHeaders = { "Cache-Control": "private, no-store" };

function json(data: object, status = 200) {
  return Response.json(data, { status, headers: privateHeaders });
}

function problem(error: string, status: number) {
  return json({ error }, status);
}

async function readInput(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return problem("Invalid request origin.", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return problem("Expected JSON.", 415);
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input)) return problem("Invalid report request.", 400);
  return input as Record<string, unknown>;
}

async function generateSummary(key: string, totals: ReportTotals) {
  const { households, served, unserved, packs_received, packs_distributed_shared, packs_remaining_shared } = totals;
  // A report covers one reviewable purok. Identifying labels stay in ReliefTrack.
  const aggregate = {
    households, served, unserved,
    packs_received, packs_distributed: packs_distributed_shared, packs_remaining: packs_remaining_shared,
    per_purok: [{ served, unserved }],
  };
  const householdUnit = households === 1 ? "household" : "households";
  const packUnit = packs_received === 1 ? "pack" : "packs";
  const coverageSentences = [
    `Of ${households} registered ${householdUnit} in this purok, ${served} ${served === 1 ? "was" : "were"} served and ${unserved} ${unserved === 1 ? "was" : "were"} unserved.`,
    `This purok has ${households} registered ${householdUnit}: ${served} served and ${unserved} unserved.`,
  ];
  const stockSentences = [
    `Across the operation, ${packs_distributed_shared} of ${packs_received} ${packUnit} ${packs_distributed_shared === 1 ? "was" : "were"} distributed, leaving ${packs_remaining_shared} remaining.`,
    `Operation-wide stock totals: ${packs_received} ${packUnit} received, ${packs_distributed_shared} distributed and ${packs_remaining_shared} remaining.`,
  ];
  try {
    const response = await fetch(modelUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "Write a two-sentence relief distribution summary using the allowed factual wording. Summarize coverage for one purok and shared stock for the operation. Only report the supplied totals. Never infer names, identities, causes, eligibility or recommendations." }] },
        contents: [{ parts: [{ text: JSON.stringify(aggregate) }] }],
        generationConfig: {
          maxOutputTokens: 280,
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: "object",
            properties: {
              coverage: { type: "string", enum: coverageSentences },
              stock: { type: "string", enum: stockSentences },
            },
            required: ["coverage", "stock"],
            additionalProperties: false,
          },
        },
      }),
    });
    if (!response.ok) {
      return problem(response.status === 404 || response.status === 403
        ? "Gemini 3.5 Flash-Lite is unavailable for this key. Ask an Admin to check model access."
        : "Gemini could not generate the report. Try again or ask an Admin to check the key.", 502);
    }
    const result = await response.json();
    const candidate = result.candidates?.[0];
    const parts = candidate?.content?.parts;
    if (candidate?.finishReason !== "STOP" || !Array.isArray(parts)) return problem("Gemini did not return a complete summary.", 502);
    const text = parts.filter(part => !part.thought && typeof part.text === "string").map(part => part.text).join("");
    const content = JSON.parse(text);
    if (!coverageSentences.includes(content?.coverage) || !stockSentences.includes(content?.stock)) {
      return problem("Gemini returned a summary that did not match the totals.", 502);
    }
    return content.coverage + " " + content.stock;
  } catch {
    return problem("Gemini did not return a usable summary. Try again.", 502);
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return problem("Sign in to generate a report.", 401);
  const input = await readInput(request);
  if (input instanceof Response) return input;
  if (!isReportId(input.operation)) return problem("Select a valid operation.", 400);

  const scope = session.profile.role === "staff" ? session.profile.assigned_purok : input.purok;
  if (typeof scope !== "string" || !scope.trim() || scope.length > 80) return problem("Select a purok for staff review.", 400);
  const key = process.env.GEMINI_API_KEY;
  const storage = createProvisioningClient();
  if (!key || !storage) return problem("Report generation needs the Gemini and Supabase server keys.", 503);

  const { data, error } = await session.db.rpc("report_totals", { target: input.operation, purok_scope: scope });
  if (error) return problem("Report totals could not be loaded. Check the Phase 5 database setup.", 500);
  if (!data) return problem("The operation or purok is unavailable.", 404);
  const totals = readTotals(data);
  if (!totals) return problem("The operation totals are inconsistent.", 500);

  const narrative = await generateSummary(key, totals);
  if (narrative instanceof Response) return narrative;
  const { data: draft, error: saveError } = await storage.from("report_drafts").insert({
    operation_id: input.operation,
    draft_text: JSON.stringify({ scope, narrative, totals, generated_by: session.profile.id }),
  }).select("id").single();
  if (saveError?.code === "PT409") return problem("The report purok changed. Generate the draft again.", 409);
  return saveError || !draft ? problem("The generated draft could not be saved.", 500) : json({ id: draft.id }, 201);
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return problem("Sign in to verify a report.", 401);
  if (session.profile.role !== "staff") return problem("Only staff can verify reports.", 403);
  const input = await readInput(request);
  if (input instanceof Response) return input;
  if (!isReportId(input.id)) return problem("Select a valid draft.", 400);

  const { report, error } = await findReport(session.db, input.id);
  if (error) return problem("The report could not be loaded.", 500);
  if (!report) return problem("Report unavailable.", 404);
  if (report.verified_at) return json({ id: report.id });
  const { data: verified, error: verifyError } = await session.db.rpc("verify_report", { target: report.id });
  if (verifyError) return problem("The report could not be verified.", 500);
  if (!verified) {
    const { report: current } = await findReport(session.db, report.id);
    if (!current?.verified_at) return problem("The draft is no longer available for verification.", 409);
  }
  return json({ id: report.id });
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return problem("Sign in to export a report.", 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!isReportId(id)) return problem("Select a valid draft.", 400);
  const { report, error } = await findReport(session.db, id);
  if (error) return problem("The report could not be loaded.", 500);
  if (!report) return problem("Report unavailable.", 404);
  if (!report.verified_at) return problem("A staff member must verify the report before export.", 409);
  return new Response(reportCsv(report), {
    headers: {
      ...privateHeaders,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="relieftrack-${id}.csv"`,
    },
  });
}
