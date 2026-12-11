"use client";
import React, { useState, useEffect } from "react";
import { CRCard, getCardArtCandidates } from "@/lib/clash";

interface DeckGridProps {
  cards: CRCard[];
  cardCatalog?: Record<number, CRCard>;
  compact?: boolean;
  onCardClick?: (index: number, card: CRCard) => void;
}

function CardTile({
  card,
  catalogCard,
  idx,
  compact,
  onCardClick
}: {
  card: CRCard;
  catalogCard?: CRCard;
  idx: number;
  compact: boolean;
  onCardClick?: (index: number, card: CRCard) => void;
}) {
  const { urls, form } = getCardArtCandidates(card, idx, catalogCard);
  const [urlIndex, setUrlIndex] = useState(0);

  useEffect(() => {
    setUrlIndex(0);
  }, [card.id, card.evolutionLevel, idx]);

  const currentUrl = urls[urlIndex] || "";
  const isSpecial = idx < 3;

  let borderClass = "border-[#232d42]";
  let badge: React.ReactNode = null;

  if (form === "evo") {
    borderClass = "border-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.4)]";
    badge = (
      <span className="absolute -top-2 left-1/2 z-20 -translate-x-1/2 rounded bg-purple-600 px-1.5 py-[1px] text-[9px] font-extrabold tracking-wider text-white shadow">
        EVO
      </span>
    );
  } else if (form === "hero") {
    borderClass = "border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.4)]";
    badge = (
      <span className="absolute -top-2 left-1/2 z-20 -translate-x-1/2 rounded bg-amber-500 px-1.5 py-[1px] text-[9px] font-extrabold tracking-wider text-black shadow">
        HERO
      </span>
    );
  } else if (form === "champ") {
    borderClass = "border-amber-300";
    badge = (
      <span className="absolute -top-2 left-1/2 z-20 -translate-x-1/2 rounded bg-amber-400 px-1.5 py-[1px] text-[9px] font-extrabold tracking-wider text-black shadow">
        CHAMP
      </span>
    );
  } else if (isSpecial) {
    borderClass = "border-slate-600/80 border-dashed";
  }

  return (
    <button
      type="button"
      onClick={() => onCardClick?.(idx, card)}
      className={`group relative flex flex-col items-center rounded-xl border bg-[#121721] p-1 transition ${borderClass} ${
        onCardClick ? "cursor-pointer hover:border-blue-400" : "cursor-default"
      }`}
      title={card.name}
    >
      {badge}
      {typeof card.elixirCost === "number" && (
        <span className="absolute top-1 left-1 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-fuchsia-600 text-[11px] font-extrabold text-white shadow">
          {card.elixirCost}
        </span>
      )}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#0b0e14]/60">
        {currentUrl ? (
          <img
            src={currentUrl}
            alt={card.name}
            loading="lazy"
            onError={() => {
              if (urlIndex + 1 < urls.length) {
                setUrlIndex((i) => i + 1);
              }
            }}
            className="h-full w-full object-contain scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-1 text-center text-[10px] font-semibold text-slate-300">
            {card.name}
          </div>
        )}
      </div>
      {!compact && (
        <div className="mt-1 w-full truncate text-center text-[11px] font-semibold text-slate-200">
          {card.name}
        </div>
      )}
    </button>
  );
}

export default function DeckGrid({
  cards,
  cardCatalog,
  compact = false,
  onCardClick
}: DeckGridProps) {
  return (
    <div className={`grid grid-cols-4 ${compact ? "gap-2" : "gap-3"}`}>
      {cards.slice(0, 8).map((card, idx) => (
        <CardTile
          key={`${card.id}-${idx}-${card.evolutionLevel || 0}`}
          card={card}
          catalogCard={cardCatalog?.[card.id]}
          idx={idx}
          compact={compact}
          onCardClick={onCardClick}
        />
      ))}
    </div>
  );
}
