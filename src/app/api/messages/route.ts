import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { readCollection, create } from "@/lib/db";
import type { Message } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");

  let messages = readCollection<Message>("messages");
  if (projectId) messages = messages.filter((m) => m.projectId === projectId);

  messages.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  return NextResponse.json(messages);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const message: Message = {
    id: uuidv4(),
    projectId: body.projectId || "",
    content: body.content || "",
    sender: body.sender || "user",
    createdAt: new Date().toISOString(),
  };
  create("messages", message);
  return NextResponse.json(message, { status: 201 });
}
