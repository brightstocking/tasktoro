import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { readCollection, create, writeCollection } from "@/lib/db";
import type { Task } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const type = searchParams.get("type");
  const date = searchParams.get("date");

  let tasks = readCollection<Task>("tasks");

  if (projectId) tasks = tasks.filter((t) => t.projectId === projectId);
  if (type) tasks = tasks.filter((t) => t.type === type);
  if (date) tasks = tasks.filter((t) => t.date.startsWith(date));

  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const task: Task = {
    id: uuidv4(),
    projectId: body.projectId || "",
    title: body.title || "",
    description: body.description || "",
    type: body.type || "do",
    date: body.date || new Date().toISOString().split("T")[0],
    completed: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  create("tasks", task);
  return NextResponse.json(task, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const tasks = readCollection<Task>("tasks");
  const index = tasks.findIndex((t) => t.id === body.id);
  if (index === -1) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  tasks[index] = {
    ...tasks[index],
    ...body,
    updatedAt: new Date().toISOString(),
  };
  writeCollection("tasks", tasks);
  return NextResponse.json(tasks[index]);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID required" }, { status: 400 });
  }
  const tasks = readCollection<Task>("tasks");
  const filtered = tasks.filter((t) => t.id !== id);
  writeCollection("tasks", filtered);
  return NextResponse.json({ success: true });
}
