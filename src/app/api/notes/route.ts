import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { readCollection, create, writeCollection } from "@/lib/db";
import type { Note } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");

  let notes = readCollection<Note>("notes");
  if (projectId) notes = notes.filter((n) => n.projectId === projectId);

  return NextResponse.json(notes);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const note: Note = {
    id: uuidv4(),
    projectId: body.projectId || "",
    content: body.content || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  create("notes", note);
  return NextResponse.json(note, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const notes = readCollection<Note>("notes");
  const index = notes.findIndex((n) => n.id === body.id);
  if (index === -1) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  notes[index] = {
    ...notes[index],
    ...body,
    updatedAt: new Date().toISOString(),
  };
  writeCollection("notes", notes);
  return NextResponse.json(notes[index]);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID required" }, { status: 400 });
  }
  const notes = readCollection<Note>("notes");
  const filtered = notes.filter((n) => n.id !== id);
  writeCollection("notes", filtered);
  return NextResponse.json({ success: true });
}
