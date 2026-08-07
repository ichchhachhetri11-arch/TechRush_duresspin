import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = "/";
  const response = NextResponse.redirect(url);

  response.cookies.delete("session_token");
  response.cookies.delete("admin_session_token");

  return response;
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = "/";
  const response = NextResponse.redirect(url);

  response.cookies.delete("session_token");
  response.cookies.delete("admin_session_token");

  return response;
}
