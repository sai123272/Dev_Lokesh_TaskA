import { NextResponse } from "next/server";
import faqs from "@/data/faqs.json";
import { scoreAndRank, buildSummary, makeSnippet } from "@/lib/search";


export const runtime = "nodejs"; // ensure Node runtime for JSON import


export async function POST(req: Request) {
try {
const { query } = (await req.json()) as { query?: string };
const q = (query ?? "").trim();
if (!q) {
return NextResponse.json(
{ error: "Query cannot be empty" },
{ status: 400 }
);
}


const ranked = scoreAndRank(q, faqs as any);
const top = ranked.slice(0, 3);


if (top.length === 0) {
return NextResponse.json({ results: [], message: "No matches found. Try different keywords or check your spelling." });
}


const results = top.map((item) => ({
id: item.id,
title: item.title,
snippet: makeSnippet(q, `${item.title}. ${item.body}`),
score: item.__score,
}));


const sources = results.map((r) => r.id);
const summary = buildSummary(results as any);


return NextResponse.json({ results, summary, sources });
} catch (err) {
return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
}
}