"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { Message, Project } from "@/lib/types";

export default function MessagesPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadProjects = useCallback(async () => {
    const res = await fetch("/api/projects");
    const data = await res.json();
    setProjects(data);
    if (data.length > 0 && !selectedProject) {
      setSelectedProject(data[0].id);
    }
  }, [selectedProject]);

  const loadMessages = useCallback(async () => {
    if (!selectedProject) return;
    const res = await fetch(`/api/messages?projectId=${selectedProject}`);
    const data = await res.json();
    setMessages(data);
  }, [selectedProject]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !selectedProject) return;
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: selectedProject,
        content: input.trim(),
        sender: "user",
      }),
    });
    setInput("");
    loadMessages();
  }

  const selectedProjectData = projects.find((p) => p.id === selectedProject);

  return (
    <div className="flex h-screen">
      {/* Project list sidebar */}
      <div className="w-72 border-r border-border bg-white flex flex-col">
        <div className="p-4 border-b border-border">
          <h2 className="font-semibold text-text">Messages</h2>
          <p className="text-xs text-text-muted mt-1">By project</p>
        </div>
        <div className="flex-1 overflow-auto">
          {projects.map((project) => (
            <button
              key={project.id}
              onClick={() => setSelectedProject(project.id)}
              className={`w-full text-left p-4 border-b border-border transition-colors ${
                selectedProject === project.id
                  ? "bg-brand/5 border-l-2 border-l-brand"
                  : "hover:bg-surface-alt"
              }`}
            >
              <div className="font-medium text-sm text-text truncate">
                {project.name}
              </div>
              <div className="text-xs text-text-muted truncate mt-0.5">
                {project.clientName}
              </div>
            </button>
          ))}
          {projects.length === 0 && (
            <div className="p-4 text-sm text-text-muted text-center">
              No projects yet
            </div>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {selectedProjectData ? (
          <>
            <div className="p-4 border-b border-border bg-white">
              <h3 className="font-semibold text-text">
                {selectedProjectData.name}
              </h3>
              <p className="text-xs text-text-muted">
                {selectedProjectData.clientName} &bull;{" "}
                {selectedProjectData.propertyAddress}
              </p>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-auto p-6 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                      msg.sender === "user"
                        ? "bg-brand text-white rounded-br-md"
                        : "bg-white border border-border text-text rounded-bl-md"
                    }`}
                  >
                    <p>{msg.content}</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        msg.sender === "user" ? "text-white/60" : "text-text-muted"
                      }`}
                    >
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              ))}
              {messages.length === 0 && (
                <div className="text-center text-text-muted text-sm py-16">
                  No messages yet. Start the conversation.
                </div>
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="p-4 border-t border-border bg-white flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-4 py-2.5 border border-border rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="px-5 py-2.5 bg-brand text-white rounded-full text-sm font-medium hover:bg-brand-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-text-muted">
            Select a project to view messages
          </div>
        )}
      </div>
    </div>
  );
}
