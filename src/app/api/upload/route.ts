import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { readCollection, create, writeCollection } from "@/lib/db";
import type { UploadedFile } from "@/lib/types";
import fs from "fs";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const type = searchParams.get("type");

  let files = readCollection<UploadedFile>("files");
  if (projectId) files = files.filter((f) => f.projectId === projectId);
  if (type) files = files.filter((f) => f.type === type);

  return NextResponse.json(files);
}

export async function POST(req: NextRequest) {
  ensureUploadDir();

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const projectId = formData.get("projectId") as string;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const ext = path.extname(file.name);
  const filename = `${uuidv4()}${ext}`;
  const filePath = path.join(UPLOAD_DIR, filename);

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  fs.writeFileSync(filePath, buffer);

  const imageExts = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"];
  const fileType = imageExts.includes(ext.toLowerCase()) ? "image" : "document";

  const uploadedFile: UploadedFile = {
    id: uuidv4(),
    projectId: projectId || "",
    filename,
    originalName: file.name,
    type: fileType,
    createdAt: new Date().toISOString(),
  };

  create("files", uploadedFile);
  return NextResponse.json(uploadedFile, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const files = readCollection<UploadedFile>("files");
  const index = files.findIndex((f) => f.id === body.id);
  if (index === -1) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (body.annotations !== undefined) {
    files[index].annotations = body.annotations;
  }
  writeCollection("files", files);
  return NextResponse.json(files[index]);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID required" }, { status: 400 });
  }
  const files = readCollection<UploadedFile>("files");
  const file = files.find((f) => f.id === id);
  if (file) {
    const filePath = path.join(UPLOAD_DIR, file.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
  const filtered = files.filter((f) => f.id !== id);
  writeCollection("files", filtered);
  return NextResponse.json({ success: true });
}
