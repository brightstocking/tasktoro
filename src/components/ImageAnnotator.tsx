"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import type { UploadedFile } from "@/lib/types";

interface Point {
  x: number;
  y: number;
}

interface DrawAction {
  type: "pen" | "line" | "rect" | "circle" | "text";
  points: Point[];
  color: string;
  lineWidth: number;
  text?: string;
}

const COLORS = ["#e53e3e", "#d94f00", "#dd6b20", "#38a169", "#3182ce", "#805ad5", "#000000", "#ffffff"];
const LINE_WIDTHS = [2, 4, 6, 10];

export default function ImageAnnotator({
  file,
  onSave,
  onClose,
}: {
  file: UploadedFile;
  onSave: (annotations: string) => void;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<"pen" | "line" | "rect" | "circle" | "text">("pen");
  const [color, setColor] = useState("#e53e3e");
  const [lineWidth, setLineWidth] = useState(4);
  const [drawing, setDrawing] = useState(false);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [textInput, setTextInput] = useState("");
  const [textPos, setTextPos] = useState<Point | null>(null);

  const drawAll = useCallback(
    (ctx: CanvasRenderingContext2D, img: HTMLImageElement, actionList: DrawAction[], current?: { points: Point[]; tool: string; color: string; lineWidth: number }) => {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.drawImage(img, 0, 0, ctx.canvas.width, ctx.canvas.height);

      const drawAction = (action: DrawAction) => {
        ctx.strokeStyle = action.color;
        ctx.fillStyle = action.color;
        ctx.lineWidth = action.lineWidth;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (action.type === "pen" && action.points.length > 0) {
          ctx.beginPath();
          ctx.moveTo(action.points[0].x, action.points[0].y);
          for (let i = 1; i < action.points.length; i++) {
            ctx.lineTo(action.points[i].x, action.points[i].y);
          }
          ctx.stroke();
        } else if (action.type === "line" && action.points.length === 2) {
          ctx.beginPath();
          ctx.moveTo(action.points[0].x, action.points[0].y);
          ctx.lineTo(action.points[1].x, action.points[1].y);
          ctx.stroke();
        } else if (action.type === "rect" && action.points.length === 2) {
          const [p1, p2] = action.points;
          ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
        } else if (action.type === "circle" && action.points.length === 2) {
          const [center, edge] = action.points;
          const radius = Math.sqrt((edge.x - center.x) ** 2 + (edge.y - center.y) ** 2);
          ctx.beginPath();
          ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        } else if (action.type === "text" && action.text && action.points.length > 0) {
          ctx.font = `${action.lineWidth * 4}px sans-serif`;
          ctx.fillText(action.text, action.points[0].x, action.points[0].y);
        }
      };

      actionList.forEach(drawAction);

      if (current && current.points.length > 0) {
        drawAction({
          type: current.tool as DrawAction["type"],
          points: current.points,
          color: current.color,
          lineWidth: current.lineWidth,
        });
      }
    },
    []
  );

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      const canvas = canvasRef.current;
      if (!canvas) return;
      // Scale to fit within 900x600
      const maxW = 900;
      const maxH = 600;
      const scale = Math.min(maxW / img.width, maxH / img.height, 1);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Load existing annotations
      let existing: DrawAction[] = [];
      if (file.annotations) {
        try {
          existing = JSON.parse(file.annotations);
          setActions(existing);
        } catch {
          // ignore
        }
      }

      drawAll(ctx, img, existing);
      setImgLoaded(true);
    };
    img.src = `/uploads/${file.filename}`;
  }, [file, drawAll]);

  function getCanvasPoint(e: React.MouseEvent<HTMLCanvasElement>): Point {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function handleMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    if (tool === "text") {
      setTextPos(getCanvasPoint(e));
      return;
    }
    setDrawing(true);
    const point = getCanvasPoint(e);
    setCurrentPoints([point]);
  }

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const point = getCanvasPoint(e);
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let newPoints: Point[];
    if (tool === "pen") {
      newPoints = [...currentPoints, point];
    } else {
      newPoints = [currentPoints[0], point];
    }
    setCurrentPoints(newPoints);
    drawAll(ctx, img, actions, { points: newPoints, tool, color, lineWidth });
  }

  function handleMouseUp() {
    if (!drawing) return;
    setDrawing(false);
    if (currentPoints.length === 0) return;
    const newAction: DrawAction = {
      type: tool,
      points: currentPoints,
      color,
      lineWidth,
    };
    const newActions = [...actions, newAction];
    setActions(newActions);
    setCurrentPoints([]);

    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (canvas && img) {
      const ctx = canvas.getContext("2d");
      if (ctx) drawAll(ctx, img, newActions);
    }
  }

  function handleTextSubmit() {
    if (!textPos || !textInput.trim()) {
      setTextPos(null);
      setTextInput("");
      return;
    }
    const newAction: DrawAction = {
      type: "text",
      points: [textPos],
      color,
      lineWidth,
      text: textInput.trim(),
    };
    const newActions = [...actions, newAction];
    setActions(newActions);
    setTextPos(null);
    setTextInput("");

    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (canvas && img) {
      const ctx = canvas.getContext("2d");
      if (ctx) drawAll(ctx, img, newActions);
    }
  }

  function handleUndo() {
    const newActions = actions.slice(0, -1);
    setActions(newActions);
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (canvas && img) {
      const ctx = canvas.getContext("2d");
      if (ctx) drawAll(ctx, img, newActions);
    }
  }

  function handleClear() {
    setActions([]);
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (canvas && img) {
      const ctx = canvas.getContext("2d");
      if (ctx) drawAll(ctx, img, []);
    }
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-alt transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-lg font-semibold text-text">
            Annotate: {file.originalName}
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleUndo}
            disabled={actions.length === 0}
            className="px-3 py-1.5 border border-border rounded-lg text-sm text-text-muted hover:bg-surface-alt disabled:opacity-30"
          >
            Undo
          </button>
          <button
            onClick={handleClear}
            disabled={actions.length === 0}
            className="px-3 py-1.5 border border-border rounded-lg text-sm text-text-muted hover:bg-surface-alt disabled:opacity-30"
          >
            Clear
          </button>
          <button
            onClick={() => onSave(JSON.stringify(actions))}
            className="px-4 py-1.5 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark"
          >
            Save
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-4 mb-4 p-3 bg-white rounded-xl border border-border">
        {/* Tools */}
        <div className="flex gap-1">
          {(
            [
              { key: "pen", label: "Pen", icon: "✏️" },
              { key: "line", label: "Line", icon: "📏" },
              { key: "rect", label: "Rect", icon: "⬜" },
              { key: "circle", label: "Circle", icon: "⭕" },
              { key: "text", label: "Text", icon: "T" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setTool(t.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                tool === t.key
                  ? "bg-brand text-white"
                  : "bg-surface-alt text-text-muted hover:bg-border"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="w-px h-6 bg-border" />

        {/* Colors */}
        <div className="flex gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-6 h-6 rounded-full border-2 transition-transform ${
                color === c ? "border-text scale-125" : "border-border"
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <div className="w-px h-6 bg-border" />

        {/* Line width */}
        <div className="flex gap-1 items-center">
          {LINE_WIDTHS.map((w) => (
            <button
              key={w}
              onClick={() => setLineWidth(w)}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                lineWidth === w ? "bg-brand/10" : "hover:bg-surface-alt"
              }`}
            >
              <div
                className="rounded-full bg-text"
                style={{ width: w + 2, height: w + 2 }}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Text input popup */}
      {textPos && (
        <div className="mb-4 flex gap-2 items-center p-3 bg-white rounded-xl border border-border">
          <input
            type="text"
            autoFocus
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleTextSubmit()}
            placeholder="Type text and press Enter..."
            className="flex-1 px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          <button
            onClick={handleTextSubmit}
            className="px-3 py-2 bg-brand text-white rounded-lg text-sm font-medium"
          >
            Place
          </button>
          <button
            onClick={() => { setTextPos(null); setTextInput(""); }}
            className="px-3 py-2 border border-border rounded-lg text-sm text-text-muted"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Canvas */}
      <div className="bg-white rounded-xl border border-border p-4 flex justify-center">
        {!imgLoaded && (
          <div className="w-[900px] h-[600px] flex items-center justify-center text-text-muted">
            Loading image...
          </div>
        )}
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className={`max-w-full ${tool === "text" ? "cursor-text" : "cursor-crosshair"} ${!imgLoaded ? "hidden" : ""}`}
        />
      </div>
    </div>
  );
}
