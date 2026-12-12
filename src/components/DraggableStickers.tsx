"use client";

import { useEffect, useRef, useState } from "react";
import { fallbackContent, type StickerItem } from "@/data/content";

type PlacedSticker = StickerItem & {
  rotate: string;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  delay: number;
};

const spots = [
  { rotate: "rotate-6", x: 80, y: 16, fromX: -38, fromY: -85 },
  { rotate: "-rotate-6", x: 66, y: 32, fromX: 157, fromY: -210 },
  { rotate: "rotate-3", x: 79, y: 50, fromX: -23, fromY: -355 },
  { rotate: "-rotate-3", x: 63, y: 68, fromX: 197, fromY: -500 },
  { rotate: "rotate-6", x: 84, y: 70, fromX: -88, fromY: -515 },
  { rotate: "-rotate-3", x: 70, y: 84, fromX: 102, fromY: -625 },
  { rotate: "rotate-3", x: 86, y: 36, fromX: -118, fromY: -245 },
  { rotate: "-rotate-6", x: 60, y: 14, fromX: 242, fromY: -70 },
];

function place(items: StickerItem[]): PlacedSticker[] {
  return items.map((item, i) => ({
    ...item,
    ...spots[i % spots.length],
    delay: 0.55 + i * 0.2,
  }));
}

export default function DraggableStickers({ stickers }: { stickers?: StickerItem[] }) {
  const source = stickers ?? fallbackContent.stickers; // kosong = memang tidak ada sticker
  const areaRef = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<PlacedSticker[]>(() => place(source));
  const [dragging, setDragging] = useState<number | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const sourceKey = source.map((s) => `${s.label}|${s.color}`).join(",");

  useEffect(() => {
    setPlaced(place(source));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey]);

  const onPointerDown = (index: number) => (event: React.PointerEvent<HTMLButtonElement>) => {
    const area = areaRef.current;
    if (!area) return;
    const rect = area.getBoundingClientRect();
    const sticker = placed[index];
    dragOffset.current = {
      x: event.clientX - rect.left - (sticker.x / 100) * rect.width,
      y: event.clientY - rect.top - (sticker.y / 100) * rect.height,
    };
    setDragging(index);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (index: number) => (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragging !== index) return;
    const area = areaRef.current;
    if (!area) return;
    const rect = area.getBoundingClientRect();
    const button = event.currentTarget.getBoundingClientRect();

    let px = event.clientX - rect.left - dragOffset.current.x;
    let py = event.clientY - rect.top - dragOffset.current.y;

    // Batas: hanya area kanan hero, tidak menyentuh teks di kiri.
    const minX = rect.width * 0.55;
    const maxX = rect.width - button.width - 16;
    const minY = 76;
    const maxY = rect.height - button.height - 96;
    px = Math.min(Math.max(px, minX), Math.max(minX, maxX));
    py = Math.min(Math.max(py, minY), Math.max(minY, maxY));

    setPlaced((current) =>
      current.map((sticker, i) =>
        i === index
          ? { ...sticker, x: (px / rect.width) * 100, y: (py / rect.height) * 100 }
          : sticker,
      ),
    );
  };

  const endDrag = () => setDragging(null);

  return (
    <div ref={areaRef} className="pointer-events-none absolute inset-0 z-20 hidden md:block" aria-hidden="true">
      {placed.map((sticker, index) => {
        const isHex = sticker.color.startsWith("#");
        return (
          <button
            key={`${sticker.label}-${index}`}
            type="button"
            tabIndex={-1}
            onPointerDown={onPointerDown(index)}
            onPointerMove={onPointerMove(index)}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="pointer-events-auto absolute touch-none select-none"
            style={{
              left: `${sticker.x}%`,
              top: `${sticker.y}%`,
              zIndex: dragging === index ? 30 : 20,
              cursor: dragging === index ? "grabbing" : "grab",
            }}
          >
            <span
              className="sticker-pop block"
              style={
                {
                  "--from-x": `${sticker.fromX}px`,
                  "--from-y": `${sticker.fromY}px`,
                  animationDelay: `${sticker.delay}s`,
                } as React.CSSProperties
              }
            >
              <span
                className={`block rounded-full border-2 border-[var(--line)] px-3.5 py-2.5 font-mono text-xs font-bold text-[#171a17] shadow-[3px_3px_0_var(--line)] ${isHex ? "" : sticker.color} ${sticker.rotate} ${
                  dragging === index ? "scale-110" : "sticker-float"
                }`}
                style={{
                  animationDelay: `${index * 0.6}s`,
                  ...(isHex ? { backgroundColor: sticker.color } : {}),
                }}
              >
                {sticker.label}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
