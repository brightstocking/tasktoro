import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { readCollection, create, writeCollection } from "@/lib/db";
import type { Project } from "@/lib/types";

export async function GET() {
  const projects = readCollection<Project>("projects");
  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const project: Project = {
    id: uuidv4(),
    name: body.name || "",
    propertyAddress: body.propertyAddress || "",
    clientName: body.clientName || "",
    clientEmail: body.clientEmail || "",
    clientPhone: body.clientPhone || "",
    status: body.status || "active",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  create("projects", project);
  return NextResponse.json(project, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const projects = readCollection<Project>("projects");
  const index = projects.findIndex((p) => p.id === body.id);
  if (index === -1) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  projects[index] = {
    ...projects[index],
    ...body,
    updatedAt: new Date().toISOString(),
  };
  writeCollection("projects", projects);
  return NextResponse.json(projects[index]);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID required" }, { status: 400 });
  }
  const projects = readCollection<Project>("projects");
  const filtered = projects.filter((p) => p.id !== id);
  writeCollection("projects", filtered);
  return NextResponse.json({ success: true });
}
