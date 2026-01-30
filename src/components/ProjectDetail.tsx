"use client";

import { useState, useEffect, useCallback } from "react";
import type { Project, Task, Note, UploadedFile, TaskType } from "@/lib/types";
import ImageAnnotator from "@/components/ImageAnnotator";

type Tab = "overview" | "tasks" | "notes" | "files" | "messages";

const taskTypeConfig: Record<TaskType, { label: string; icon: string; color: string }> = {
  order: { label: "Order", icon: "📦", color: "bg-order/10 text-order" },
  visit: { label: "Visit", icon: "🏗️", color: "bg-visit/10 text-visit" },
  call: { label: "Call", icon: "📞", color: "bg-call/10 text-call" },
  do: { label: "Do", icon: "✅", color: "bg-do/10 text-do" },
};

export default function ProjectDetail({
  project,
  onBack,
}: {
  project: Project;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [editingProject, setEditingProject] = useState(false);
  const [projectForm, setProjectForm] = useState(project);
  const [noteInput, setNoteInput] = useState("");
  const [annotatingFile, setAnnotatingFile] = useState<UploadedFile | null>(null);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    type: "do" as TaskType,
    date: new Date().toISOString().split("T")[0],
  });
  const [showTaskForm, setShowTaskForm] = useState(false);

  const loadData = useCallback(async () => {
    const [tasksRes, notesRes, filesRes] = await Promise.all([
      fetch(`/api/tasks?projectId=${project.id}`),
      fetch(`/api/notes?projectId=${project.id}`),
      fetch(`/api/upload?projectId=${project.id}`),
    ]);
    setTasks(await tasksRes.json());
    setNotes(await notesRes.json());
    setFiles(await filesRes.json());
  }, [project.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleUpdateProject(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/projects", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projectForm),
    });
    setEditingProject(false);
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteInput.trim()) return;
    await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, content: noteInput.trim() }),
    });
    setNoteInput("");
    loadData();
  }

  async function handleDeleteNote(id: string) {
    await fetch(`/api/notes?id=${id}`, { method: "DELETE" });
    loadData();
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList) return;
    for (let i = 0; i < fileList.length; i++) {
      const formData = new FormData();
      formData.append("file", fileList[i]);
      formData.append("projectId", project.id);
      await fetch("/api/upload", { method: "POST", body: formData });
    }
    loadData();
    e.target.value = "";
  }

  async function handleDeleteFile(id: string) {
    await fetch(`/api/upload?id=${id}`, { method: "DELETE" });
    loadData();
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...taskForm, projectId: project.id }),
    });
    setTaskForm({ title: "", description: "", type: "do", date: new Date().toISOString().split("T")[0] });
    setShowTaskForm(false);
    loadData();
  }

  async function toggleTask(task: Task) {
    await fetch("/api/tasks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, completed: !task.completed }),
    });
    loadData();
  }

  async function handleSaveAnnotations(fileId: string, annotations: string) {
    await fetch("/api/upload", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: fileId, annotations }),
    });
    loadData();
    setAnnotatingFile(null);
  }

  const images = files.filter((f) => f.type === "image");
  const documents = files.filter((f) => f.type === "document");

  if (annotatingFile) {
    return (
      <ImageAnnotator
        file={annotatingFile}
        onSave={(annotations) => handleSaveAnnotations(annotatingFile.id, annotations)}
        onClose={() => setAnnotatingFile(null)}
      />
    );
  }

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "overview", label: "Overview" },
    { key: "tasks", label: "Tasks", count: tasks.length },
    { key: "notes", label: "Notes", count: notes.length },
    { key: "files", label: "Files", count: files.length },
  ];

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-surface-alt transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-text">{project.name}</h1>
          <p className="text-sm text-text-muted">{project.propertyAddress}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key
                ? "border-brand text-brand"
                : "border-transparent text-text-muted hover:text-text"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="ml-1.5 text-xs bg-surface-alt px-1.5 py-0.5 rounded-full">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === "overview" && (
        <div className="bg-white rounded-xl border border-border p-6">
          {editingProject ? (
            <form onSubmit={handleUpdateProject} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Project Name</label>
                  <input
                    type="text"
                    value={projectForm.name}
                    onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Status</label>
                  <select
                    value={projectForm.status}
                    onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value as Project["status"] })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="on-hold">On Hold</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-text-muted mb-1">Property Address</label>
                  <input
                    type="text"
                    value={projectForm.propertyAddress}
                    onChange={(e) => setProjectForm({ ...projectForm, propertyAddress: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Client Name</label>
                  <input
                    type="text"
                    value={projectForm.clientName}
                    onChange={(e) => setProjectForm({ ...projectForm, clientName: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Client Email</label>
                  <input
                    type="email"
                    value={projectForm.clientEmail}
                    onChange={(e) => setProjectForm({ ...projectForm, clientEmail: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Client Phone</label>
                  <input
                    type="tel"
                    value={projectForm.clientPhone}
                    onChange={(e) => setProjectForm({ ...projectForm, clientPhone: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-4 py-2 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark">
                  Save
                </button>
                <button type="button" onClick={() => setEditingProject(false)} className="px-4 py-2 border border-border rounded-lg text-sm text-text-muted hover:bg-surface-alt">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div>
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-lg font-semibold">Project Details</h2>
                <button
                  onClick={() => setEditingProject(true)}
                  className="text-sm text-brand hover:text-brand-dark font-medium"
                >
                  Edit
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-medium text-text-muted uppercase mb-3">Property</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start gap-2">
                      <svg className="w-4 h-4 mt-0.5 text-text-muted shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>{project.propertyAddress || "No address"}</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-medium text-text-muted uppercase mb-3">Client</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>{project.clientName || "—"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span>{project.clientEmail || "—"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <span>{project.clientPhone || "—"}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-6 pt-6 border-t border-border grid grid-cols-3 gap-4 text-center">
                <div className="p-3 rounded-lg bg-surface-alt">
                  <div className="text-2xl font-bold text-text">{tasks.length}</div>
                  <div className="text-xs text-text-muted">Tasks</div>
                </div>
                <div className="p-3 rounded-lg bg-surface-alt">
                  <div className="text-2xl font-bold text-text">{notes.length}</div>
                  <div className="text-xs text-text-muted">Notes</div>
                </div>
                <div className="p-3 rounded-lg bg-surface-alt">
                  <div className="text-2xl font-bold text-text">{files.length}</div>
                  <div className="text-xs text-text-muted">Files</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tasks Tab */}
      {tab === "tasks" && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-text">Project Tasks</h2>
            <button
              onClick={() => setShowTaskForm(!showTaskForm)}
              className="px-3 py-1.5 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark"
            >
              + Add Task
            </button>
          </div>
          {showTaskForm && (
            <form onSubmit={handleAddTask} className="bg-white rounded-xl border border-border p-4 mb-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Task title"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                <input
                  type="date"
                  value={taskForm.date}
                  onChange={(e) => setTaskForm({ ...taskForm, date: e.target.value })}
                  className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
                <div className="flex gap-2 md:col-span-2">
                  {(Object.keys(taskTypeConfig) as TaskType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setTaskForm({ ...taskForm, type })}
                      className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border ${
                        taskForm.type === type
                          ? taskTypeConfig[type].color + " border-current"
                          : "border-border text-text-muted"
                      }`}
                    >
                      {taskTypeConfig[type].icon} {taskTypeConfig[type].label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button type="submit" className="px-3 py-1.5 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark">
                  Add
                </button>
                <button type="button" onClick={() => setShowTaskForm(false)} className="px-3 py-1.5 border border-border rounded-lg text-sm text-text-muted">
                  Cancel
                </button>
              </div>
            </form>
          )}
          <div className="space-y-2">
            {tasks.map((task) => (
              <div key={task.id} className={`bg-white rounded-lg border border-border p-3 flex items-center gap-3 ${task.completed ? "opacity-60" : ""}`}>
                <button
                  onClick={() => toggleTask(task)}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${
                    task.completed ? "bg-success border-success text-white" : "border-border hover:border-brand"
                  }`}
                >
                  {task.completed && (
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <span className={`text-sm font-medium ${task.completed ? "line-through text-text-muted" : ""}`}>{task.title}</span>
                  <div className="flex gap-2 mt-0.5 text-xs text-text-muted">
                    <span>{task.date}</span>
                    <span className={`px-1.5 py-0 rounded-full text-[10px] font-medium ${taskTypeConfig[task.type].color}`}>
                      {taskTypeConfig[task.type].icon} {taskTypeConfig[task.type].label}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {tasks.length === 0 && (
              <p className="text-sm text-text-muted text-center py-8">No tasks for this project.</p>
            )}
          </div>
        </div>
      )}

      {/* Notes Tab */}
      {tab === "notes" && (
        <div>
          <form onSubmit={handleAddNote} className="mb-4 flex gap-2">
            <textarea
              placeholder="Write a note..."
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              className="flex-1 px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 resize-none"
              rows={3}
            />
            <button
              type="submit"
              disabled={!noteInput.trim()}
              className="px-4 py-2 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark self-end disabled:opacity-50"
            >
              Add Note
            </button>
          </form>
          <div className="space-y-3">
            {notes.map((note) => (
              <div key={note.id} className="bg-white rounded-xl border border-border p-4">
                <p className="text-sm text-text whitespace-pre-wrap">{note.content}</p>
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-border">
                  <span className="text-xs text-text-muted">
                    {new Date(note.createdAt).toLocaleString()}
                  </span>
                  <button
                    onClick={() => handleDeleteNote(note.id)}
                    className="text-xs text-danger hover:text-danger/80"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {notes.length === 0 && (
              <p className="text-sm text-text-muted text-center py-8">No notes yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Files Tab */}
      {tab === "files" && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-text">Files &amp; Documents</h2>
            <label className="px-3 py-1.5 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark cursor-pointer">
              Upload
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
              />
            </label>
          </div>

          {/* Images */}
          {images.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-text-muted mb-3">Images</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {images.map((file) => (
                  <div key={file.id} className="bg-white rounded-xl border border-border overflow-hidden group">
                    <div className="aspect-square relative bg-surface-alt">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/uploads/${file.filename}`}
                        alt={file.originalName}
                        className="w-full h-full object-cover"
                      />
                      {file.annotations && (
                        <div className="absolute top-2 right-2 bg-brand text-white text-[10px] px-1.5 py-0.5 rounded">
                          Annotated
                        </div>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="text-xs text-text truncate">{file.originalName}</p>
                      <div className="flex gap-1 mt-1">
                        <button
                          onClick={() => setAnnotatingFile(file)}
                          className="text-[10px] text-brand hover:text-brand-dark font-medium"
                        >
                          Draw
                        </button>
                        <span className="text-text-muted text-[10px]">|</span>
                        <button
                          onClick={() => handleDeleteFile(file.id)}
                          className="text-[10px] text-danger hover:text-danger/80"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Documents */}
          {documents.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-text-muted mb-3">Documents</h3>
              <div className="space-y-2">
                {documents.map((file) => (
                  <div key={file.id} className="bg-white rounded-lg border border-border p-3 flex items-center gap-3">
                    <div className="w-10 h-10 bg-surface-alt rounded-lg flex items-center justify-center shrink-0">
                      <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text truncate">{file.originalName}</p>
                      <p className="text-xs text-text-muted">
                        {new Date(file.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <a
                      href={`/uploads/${file.filename}`}
                      download={file.originalName}
                      className="text-xs text-brand hover:text-brand-dark font-medium"
                    >
                      Download
                    </a>
                    <button
                      onClick={() => handleDeleteFile(file.id)}
                      className="text-xs text-danger hover:text-danger/80"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {files.length === 0 && (
            <p className="text-sm text-text-muted text-center py-8">
              No files uploaded. Use the Upload button to add images or documents.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
