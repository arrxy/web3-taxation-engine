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

    const url = `${BACKEND_URL.replace(/\/$/, "")}/compliance`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const raw = await res.text();
    let data: unknown;
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      if (!res.ok) {
        return jsonResponse(
          { error: "Compliance request failed", detail: raw.slice(0, 300) || `Backend returned ${res.status}` },
          res.status >= 400 ? res.status : 502
        );
      }
      return jsonResponse(
        { error: "Invalid response", detail: "Backend did not return JSON" },
        502
      );
    }

    if (!res.ok) {
      const err = data as { message?: string; error?: string; detail?: string };
      return jsonResponse(
        {
          error: err?.message ?? err?.error ?? "Compliance request failed",
          detail: err?.detail,
        },
        res.status >= 400 ? res.status : 502
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Request failed";
    console.error("[compliance] Error:", message);
    return jsonResponse(
      {
        error: "Cannot reach backend",
        detail: message.includes("fetch") || message.includes("ECONNREFUSED") ? `Is the backend running at ${BACKEND_URL}?` : message,
      },
      502
    );
  }
}
