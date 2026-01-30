export type TaskType = "order" | "visit" | "call" | "do";

export interface Project {
  id: string;
  name: string;
  propertyAddress: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  status: "active" | "completed" | "on-hold";
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  type: TaskType;
  date: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  projectId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  projectId: string;
  content: string;
  sender: "user" | "client";
  createdAt: string;
}

export interface UploadedFile {
  id: string;
  projectId: string;
  filename: string;
  originalName: string;
  type: "image" | "document";
  annotations?: string; // JSON string of canvas annotations
  createdAt: string;
}
