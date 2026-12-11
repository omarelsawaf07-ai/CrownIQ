"use client";
import React, { useState, useEffect } from "react";
import { X, Sparkles, Video, ExternalLink, Loader2, CheckCircle2 } from "lucide-react";
import { CRBattle, CRCard } from "@/lib/clash";

interface CoachDrawerProps {
  battle: CRBattle | null;
  playerTag: string;
  onClose: () => void;
  quotaLeft: number;
  onConsumeQuota: () => boolean;
}

function formatDeckList(cards: CRCard[]) {
  return cards
    .map((c, idx) => {
      const tag =
        idx < 3 && c.evolutionLevel === 1
          ? " [EVO]"
          : idx < 3 && c.evolutionLevel === 2
          ? " [HERO]"
          : "";
      return `${c.name}${tag} (Lv ${c.level || "?"})`;
    })
    .join(", ");
}

async function extractVideoFrames(file: File, maxFrames = 10): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    const url = URL.createObjectURL(file);
    video.src = url;

    video.onloadedmetadata = async () => {
      const duration = video.duration || 10;
      const canvas = document.createElement("canvas");
      const targetWidth = 480;
      const scale = targetWidth / (video.videoWidth || 480);
      canvas.width = targetWidth;
      canvas.height = Math.round((video.videoHeight || 854) * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas not supported"));
        return;
      }

      const frames: string[] = [];
      const count = Math.min(maxFrames, Math.max(4, Math.floor(duration / 12)));
      for (let i = 0; i < count; i++) {
        const time = (duration / (count + 1)) * (i + 1);
        await new Promise<void>((res) => {
          video.onseeked = () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            frames.push(canvas.toDataURL("image/jpeg", 0.65));
            res();
          };
          video.currentTime = time;
        });
      }
      URL.revokeObjectURL(url);
      resolve(frames);
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read video file. Try an MP4 or WebM screen recording."));
    };
  });
}

export default function CoachDrawer({
  battle,
  playerTag,
  onClose,
  quotaLeft,
  onConsumeQuota
}: CoachDrawerProps) {
  const [tab, setTab] = useState<"quick" | "video">("quick");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [sources, setSources] = useState<Array<{ title?: string; uri?: string }>>([]);
  const [cached, setCached] = useState(false);
  const [videoStatus, setVideoStatus] = useState<string>("");

  const cacheKey = battle ? `crowniq_report_${playerTag}_${battle.battleTime}_${tab}` : "";

  useEffect(() => {
    if (!battle) return;
    setError(null);
    const saved = localStorage.getItem(cacheKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setReport(parsed.analysis);
        setSources(parsed.sources || []);
        setCached(true);
        return;
      } catch {
        // ignore bad cache
      }
    }
    setReport(null);
    setSources([]);
    setCached(false);
  }, [battle, tab, cacheKey]);

  if (!battle) return null;

  const me = battle.team[0];
  const opp = battle.opponent[0];

  const runQuickAnalysis = async () => {
    if (!cached && quotaLeft <= 0) {
      setError("You used all weekly free analyses. Upgrade your plan in the Coaching Plans tab.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "quick",
          playerDeck: formatDeckList(me.cards),
          opponentDeck: formatDeckList(opp.cards),
          matchStats: {
            result: me.crowns > opp.crowns ? "WIN" : me.crowns < opp.crowns ? "LOSS" : "DRAW",
            crowns: `${me.crowns}-${opp.crowns}`,
            myElixirLeaked: me.elixirLeaked,
            oppElixirLeaked: opp.elixirLeaked,
            gameMode: battle.gameMode?.name || battle.type
          }
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      if (!cached) onConsumeQuota();
      setReport(data.analysis);
      setSources(data.sources || []);
      setCached(true);
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to analyze match");
    } finally {
      setLoading(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!cached && quotaLeft <= 0) {
      setError("You used all weekly analyses. Upgrade your plan in the Coaching Plans tab.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setVideoStatus("Extracting 480p key frames on your device...");
      const frames = await extractVideoFrames(file, 10);
      setVideoStatus(`Sending ${frames.length} replay frames to Pro Vision Coach...`);
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "video",
          playerDeck: formatDeckList(me.cards),
          opponentDeck: formatDeckList(opp.cards),
          matchStats: {
            crowns: `${me.crowns}-${opp.crowns}`,
            myElixirLeaked: me.elixirLeaked
          },
          frames
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Video analysis failed");
      if (!cached) onConsumeQuota();
      setReport(data.analysis);
      setSources([]);
      setCached(true);
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Video replay analysis failed");
    } finally {
      setVideoStatus("");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#232d42] bg-[#0f141e]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#232d42] px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-white">Pro AI Match Coach</h2>
            <p className="text-xs text-slate-400">
              {me.name} ({me.crowns}) vs {opp.name} ({opp.crowns}) • {battle.gameMode?.name || battle.type}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 border-b border-[#232d42] p-3">
          <button
            onClick={() => setTab("quick")}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
              tab === "quick"
                ? "bg-blue-600 text-white"
                : "bg-[#182030] text-slate-300 hover:bg-[#1f293d]"
            }`}
          >
            <Sparkles className="h-4 w-4" /> Quick Pro Matchup
          </button>
          <button
            onClick={() => setTab("video")}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
              tab === "video"
                ? "bg-purple-600 text-white"
                : "bg-[#182030] text-slate-300 hover:bg-[#1f293d]"
            }`}
          >
            <Video className="h-4 w-4" /> Video Replay Coach
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {cached && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Cached Report (0 credits spent)
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {!report && !loading && tab === "quick" && (
            <div className="rounded-xl border border-[#232d42] bg-[#121721] p-6 text-center">
              <Sparkles className="mx-auto mb-3 h-8 w-8 text-blue-400" />
              <h3 className="text-base font-bold text-white">Live Pro Matchup Breakdown</h3>
              <p className="mt-1 text-sm text-slate-400">
                Searches RoyaleAPI, r/ClashRoyale, X, and YouTube for exact tile placements,
                win-condition shifts, and throw conditions for this exact matchup.
              </p>
              <button
                onClick={runQuickAnalysis}
                className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Generate Pro Coaching Report
              </button>
            </div>
          )}

          {!report && !loading && tab === "video" && (
            <div className="rounded-xl border border-dashed border-purple-500/50 bg-[#121721] p-6 text-center">
              <Video className="mx-auto mb-3 h-8 w-8 text-purple-400" />
              <h3 className="text-base font-bold text-white">Upload Your Match Screen Recording</h3>
              <p className="mt-1 text-sm text-slate-400">
                Select your Clash Royale replay video (.mp4 / .webm) from your tablet. Frames are
                compressed on-device to 480p and inspected by Gemini Vision for exact misplays.
              </p>
              <label className="mt-4 inline-block cursor-pointer rounded-lg bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-500">
                Choose Replay Video
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
              <p className="mt-3 text-sm font-medium text-slate-300">
                {videoStatus || "Checking live pro matchup notes & interactions..."}
              </p>
            </div>
          )}

          {report && (
            <div className="space-y-4">
              <div className="whitespace-pre-wrap rounded-xl border border-[#232d42] bg-[#121721] p-4 text-sm leading-relaxed text-slate-200">
                {report}
              </div>

              {sources.length > 0 && (
                <div className="rounded-xl border border-[#232d42] bg-[#121721] p-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Live Pro Sources Consulted
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sources.map((s, idx) => (
                      <a
                        key={idx}
                        href={s.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-[#182030] px-2.5 py-1 text-xs text-blue-400 hover:underline"
                      >
                        {s.title || "Source"} <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
