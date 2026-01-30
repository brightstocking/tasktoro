"use client";

import { useState, useEffect, useCallback } from "react";
import type { Task, Project, TaskType } from "@/lib/types";

const taskTypeConfig: Record<TaskType, { label: string; color: string; icon: string }> = {
  order: { label: "Order", color: "bg-order/10 text-order border-order/20", icon: "📦" },
  visit: { label: "Visit", color: "bg-visit/10 text-visit border-visit/20", icon: "🏗️" },
  call: { label: "Call", color: "bg-call/10 text-call border-call/20", icon: "📞" },
  do: { label: "Do", color: "bg-do/10 text-do border-do/20", icon: "✅" },
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [filterType, setFilterType] = useState<string>("all");
  const [filterProject, setFilterProject] = useState<string>("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "do" as TaskType,
    projectId: "",
    date: new Date().toISOString().split("T")[0],
  });

  const loadData = useCallback(async () => {
    const [tasksRes, projectsRes] = await Promise.all([
      fetch("/api/tasks"),
      fetch("/api/projects"),
    ]);
    setTasks(await tasksRes.json());
    setProjects(await projectsRes.json());
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({
      title: "",
      description: "",
      type: "do",
      projectId: "",
      date: new Date().toISOString().split("T")[0],
    });
    setShowForm(false);
    loadData();
  }

  async function toggleComplete(task: Task) {
    await fetch("/api/tasks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, completed: !task.completed }),
    });
    loadData();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/tasks?id=${id}`, { method: "DELETE" });
    loadData();
  }

  const filtered = tasks.filter((t) => {
    if (filterType !== "all" && t.type !== filterType) return false;
    if (filterProject !== "all" && t.projectId !== filterProject) return false;
    return true;
  });

  const projectName = (id: string) =>
    projects.find((p) => p.id === id)?.name || "Unassigned";

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text">Tasks</h1>
          <p className="text-text-muted text-sm mt-1">
            {filtered.length} task{filtered.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark transition-colors"
        >
          + New Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-text-muted uppercase">Type:</span>
          <div className="flex gap-1">
            <button
              onClick={() => setFilterType("all")}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                filterType === "all"
                  ? "bg-text text-white"
                  : "bg-surface-alt text-text-muted hover:bg-border"
              }`}
            >
              All
            </button>
            {(Object.keys(taskTypeConfig) as TaskType[]).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  filterType === type
                    ? taskTypeConfig[type].color + " border"
                    : "bg-surface-alt text-text-muted hover:bg-border"
                }`}
              >
                {taskTypeConfig[type].icon} {taskTypeConfig[type].label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-text-muted uppercase">Project:</span>
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="px-3 py-1 rounded-lg border border-border text-xs focus:outline-none focus:ring-2 focus:ring-brand/20"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-border p-6 mb-6"
        >
          <h2 className="text-lg font-semibold mb-4">New Task</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Task Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            />
            <select
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="">No Project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              {(Object.keys(taskTypeConfig) as TaskType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm({ ...form, type })}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    form.type === type
                      ? taskTypeConfig[type].color + " border-current"
                      : "border-border text-text-muted hover:bg-surface-alt"
                  }`}
                >
                  {taskTypeConfig[type].icon} {taskTypeConfig[type].label}
                </button>
              ))}
            </div>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            />
            <textarea
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="md:col-span-2 px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
              rows={2}
            />
          </div>
          <div className="flex gap-2 mt-4">
            <button
              type="submit"
              className="px-4 py-2 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark"
            >
              Create Task
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 border border-border rounded-lg text-sm text-text-muted hover:bg-surface-alt"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Task list */}
      <div className="space-y-2">
        {filtered.map((task) => {
          const cfg = taskTypeConfig[task.type];
          return (
            <div
              key={task.id}
              className={`bg-white rounded-lg border border-border p-4 flex items-center gap-4 transition-opacity ${
                task.completed ? "opacity-60" : ""
              }`}
            >
              <button
                onClick={() => toggleComplete(task)}
                className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                  task.completed
                    ? "bg-success border-success text-white"
                    : "border-border hover:border-brand"
                }`}
              >
                {task.completed && (
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-medium ${task.completed ? "line-through text-text-muted" : "text-text"}`}>
                    {task.title}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.color}`}>
                    {cfg.icon} {cfg.label}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                  <span>{task.date}</span>
                  {task.projectId && <span>• {projectName(task.projectId)}</span>}
                  {task.description && <span>• {task.description}</span>}
                </div>
              </div>
              <button
                onClick={() => handleDelete(task.id)}
                className="text-xs text-danger hover:text-danger/80 shrink-0"
              >
                Delete
              </button>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="text-center py-16 text-text-muted">
            <p>No tasks found. Create one to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
