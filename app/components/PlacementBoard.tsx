"use client";
import React from "react";

interface PlacementBoardProps {
  cardName: string;
  tileLabel: string;
  colTile: number;
  rowTile: number;
  note: string;
}

export default function PlacementBoard({
  cardName,
  tileLabel,
  colTile,
  rowTile,
  note
}: PlacementBoardProps) {
  const cols = 18;
  const rows = 16;
  const startRow = 12;

  return (
    <div className="rounded-xl border border-[#232d42] bg-[#0b0e14] p-3">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-bold text-white">{cardName}</span>
        <span className="rounded bg-blue-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-300">
          {tileLabel}
        </span>
      </div>

      <div className="relative mx-auto aspect-[18/16] w-full max-w-[320px] overflow-hidden rounded-lg border border-[#2a3752] bg-[#16281c]">
        <div className="pointer-events-none absolute inset-x-0 top-[18.75%] h-[12.5%] border-y border-sky-400/40 bg-sky-500/25" />
        <div className="pointer-events-none absolute top-[18.75%] left-[16.66%] h-[12.5%] w-[11.11%] rounded-sm border border-amber-400/50 bg-amber-700/70" />
        <div className="pointer-events-none absolute top-[18.75%] left-[72.22%] h-[12.5%] w-[11.11%] rounded-sm border border-amber-400/50 bg-amber-700/70" />

        <div
          className="grid h-full w-full"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`
          }}
        >
          {Array.from({ length: rows }).map((_, rIdx) => {
            const actualRow = startRow + rIdx;
            return Array.from({ length: cols }).map((__, cIdx) => {
              const isTarget = cIdx === colTile && actualRow === rowTile;
              const isPrincessTower = actualRow === 24 && (cIdx === 3 || cIdx === 14);
              const isKingTower = actualRow === 27 && (cIdx === 8 || cIdx === 9);

              return (
                <div
                  key={`${rIdx}-${cIdx}`}
                  className="relative flex items-center justify-center border-[0.5px] border-white/[0.04]"
                >
                  {isPrincessTower && (
                    <span className="h-2.5 w-2.5 rounded-sm bg-blue-400/80 ring-1 ring-white/50" />
                  )}
                  {isKingTower && (
                    <span className="h-3 w-3 rounded-sm bg-blue-600 ring-1 ring-amber-300/70" />
                  )}
                  {isTarget && (
                    <span
                      className="z-10 flex h-4 w-4 items-center justify-center rounded-full bg-fuchsia-500 text-[9px] font-black text-white shadow-[0_0_10px_rgba(217,70,239,0.9)] ring-2 ring-white"
                      title={tileLabel}
                    >
                      ★
                    </span>
                  )}
                </div>
              );
            });
          })}
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-snug text-slate-300">{note}</p>
    </div>
  );
}
