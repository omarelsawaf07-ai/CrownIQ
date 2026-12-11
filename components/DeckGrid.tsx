"use client";
import React from "react";
import { CRCard, getCardArtUrl } from "@/lib/clash";

interface DeckGridProps {
  cards: CRCard[];
  compact?: boolean;
  onCardClick?: (index: number, card: CRCard) => void;
}

export default function DeckGrid({ cards, compact = false, onCardClick }: DeckGridProps) {
  return (
    <div className={`grid grid-cols-4 ${compact ? "gap-1.5" : "gap-2.5"}`}>
      {cards.slice(0, 8).map((card, idx) => {
        const { url, form } = getCardArtUrl(card, idx);
        const isSpecial = idx < 3;

        let borderClass = "border-[#232d42]";
        let badge: React.ReactNode = null;

        if (form === "evo") {
          borderClass = "border-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.35)]";
          badge = (
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded bg-purple-600 px-1.5 py-[1px] text-[9px] font-bold tracking-wider text-white">
              EVO
            </span>
          );
        } else if (form === "hero") {
          borderClass = "border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.35)]";
          badge = (
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded bg-amber-500 px-1.5 py-[1px] text-[9px] font-bold tracking-wider text-black">
              HERO
            </span>
          );
        } else if (form === "champ") {
          borderClass = "border-amber-300";
          badge = (
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded bg-amber-400 px-1.5 py-[1px] text-[9px] font-bold tracking-wider text-black">
              CHAMP
            </span>
          );
        } else if (isSpecial) {
          borderClass = "border-slate-600/80 border-dashed";
        }

        return (
          <button
            key={`${card.id}-${idx}`}
            type="button"
            onClick={() => onCardClick?.(idx, card)}
            className={`group relative flex flex-col items-center rounded-lg border bg-[#121721] p-1 transition ${borderClass} ${
              onCardClick ? "cursor-pointer hover:border-blue-400" : "cursor-default"
            }`}
            title={`${card.name}${card.level ? ` (Lv ${card.level})` : ""}`}
          >
            {badge}
            {typeof card.elixirCost === "number" && (
              <span className="absolute top-1 left-1 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-fuchsia-600 text-[10px] font-bold text-white shadow">
                {card.elixirCost}
              </span>
            )}
            <div className={`relative w-full overflow-hidden rounded ${compact ? "h-12" : "h-16 sm:h-20"}`}>
              {url ? (
                <img
                  src={url}
                  alt={card.name}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-slate-800 text-[10px] text-slate-400">
                  {card.name.slice(0, 6)}
                </div>
              )}
            </div>
            {!compact && (
              <div className="mt-1 w-full truncate text-center text-[11px] font-medium text-slate-200">
                {card.name}
              </div>
            )}
            {card.level && (
              <div className="text-[10px] font-semibold text-slate-400">Lv {card.level}</div>
            )}
          </button>
        );
      })}
    </div>
  );
}
