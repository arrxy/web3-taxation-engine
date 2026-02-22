import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? "http://127.0.0.1:3000";

function jsonResponse(body: { error?: string; detail?: string }, status: number) {
  return NextResponse.json(body, { status });
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        { error: "Invalid JSON body", detail: "Expected { wallet, fyStartYear? }" },
        400
      );
    }

    const url = `${BACKEND_URL.replace(/\/$/, "")}/compliance/download`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const raw = await res.text();
      return jsonResponse(
        { error: "Compliance PDF download failed", detail: raw.slice(0, 300) || `Backend returned ${res.status}` },
        res.status >= 400 ? res.status : 502
      );
    }

    const bytes = await res.arrayBuffer();
    const headers = new Headers();
    headers.set("Content-Type", res.headers.get("Content-Type") ?? "application/pdf");
    headers.set("Content-Disposition", res.headers.get("Content-Disposition") ?? "attachment; filename=compliance-report.pdf");

    return new NextResponse(bytes, { status: 200, headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Request failed";
    console.error("[compliance/download] Error:", message);
    return jsonResponse(
      {
        error: "Cannot reach backend",
        detail: message.includes("fetch") || message.includes("ECONNREFUSED") ? `Is the backend running at ${BACKEND_URL}?` : message,
      },
      502
    );
  }
}
