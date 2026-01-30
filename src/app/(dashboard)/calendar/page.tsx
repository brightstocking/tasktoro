"use client";

import { useState, useEffect, useCallback } from "react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns";
import type { Task, Project, TaskType } from "@/lib/types";

const typeColors: Record<TaskType, string> = {
  order: "bg-order",
  visit: "bg-visit",
  call: "bg-call",
  do: "bg-do",
};

const typeIcons: Record<TaskType, string> = {
  order: "📦",
  visit: "🏗️",
  call: "📞",
  do: "✅",
};

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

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

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const calStart = startOfWeek(monthStart);
  const calEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const tasksForDay = (date: Date) =>
    tasks.filter((t) => isSameDay(new Date(t.date + "T00:00:00"), date));

  const projectName = (id: string) =>
    projects.find((p) => p.id === id)?.name || "";

  const selectedDayTasks = selectedDate ? tasksForDay(selectedDate) : [];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text">Calendar</h1>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-2 rounded-lg hover:bg-surface-alt transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-lg font-semibold min-w-[180px] text-center">
            {format(currentMonth, "MMMM yyyy")}
          </h2>
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-2 rounded-lg hover:bg-surface-alt transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-border">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div
              key={d}
              className="p-3 text-center text-xs font-semibold text-text-muted uppercase"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const dayTasks = tasksForDay(day);
            const isToday = isSameDay(day, new Date());
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isSelected = selectedDate && isSameDay(day, selectedDate);

            return (
              <div
                key={i}
                onClick={() => setSelectedDate(day)}
                className={`min-h-[100px] p-2 border-b border-r border-border cursor-pointer transition-colors ${
                  !isCurrentMonth ? "bg-surface-alt/50" : "hover:bg-surface-alt/50"
                } ${isSelected ? "bg-brand/5 ring-1 ring-brand/20" : ""}`}
              >
                <div
                  className={`text-sm font-medium mb-1 w-7 h-7 flex items-center justify-center rounded-full ${
                    isToday ? "bg-brand text-white" : isCurrentMonth ? "text-text" : "text-text-muted/40"
                  }`}
                >
                  {format(day, "d")}
                </div>
                <div className="space-y-0.5">
                  {dayTasks.slice(0, 3).map((task) => (
                    <div
                      key={task.id}
                      className={`text-[10px] px-1.5 py-0.5 rounded text-white truncate ${typeColors[task.type]}`}
                    >
                      {typeIcons[task.type]} {task.title}
                    </div>
                  ))}
                  {dayTasks.length > 3 && (
                    <div className="text-[10px] text-text-muted px-1">
                      +{dayTasks.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected day detail */}
      {selectedDate && (
        <div className="mt-6 bg-white rounded-xl border border-border p-6">
          <h3 className="font-semibold text-text mb-4">
            {format(selectedDate, "EEEE, MMMM d, yyyy")}
          </h3>
          {selectedDayTasks.length === 0 ? (
            <p className="text-sm text-text-muted">No tasks scheduled.</p>
          ) : (
            <div className="space-y-2">
              {selectedDayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-surface-alt"
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${typeColors[task.type]}`}
                  />
                  <div className="flex-1 min-w-0">
                    <span className={`text-sm font-medium ${task.completed ? "line-through text-text-muted" : ""}`}>
                      {typeIcons[task.type]} {task.title}
                    </span>
                    {task.projectId && (
                      <span className="text-xs text-text-muted ml-2">
                        — {projectName(task.projectId)}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      task.completed ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
                    }`}
                  >
                    {task.completed ? "Done" : "Pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
