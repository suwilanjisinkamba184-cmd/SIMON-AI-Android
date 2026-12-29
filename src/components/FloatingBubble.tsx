import { useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { AssistantPhase } from '../lib/types';

interface FloatingBubbleProps {
  visible: boolean;
  phase: AssistantPhase;
  initialLeft: boolean;
  initialY: number;
  onTap: () => void;
  onPositionChange: (left: boolean, y: number) => void;
}

export function FloatingBubble({
  visible,
  phase,
  initialLeft,
  initialY,
  onTap,
  onPositionChange,
}: FloatingBubbleProps) {
  const [left, setLeft] = useState(initialLeft);
  const [yRatio, setYRatio] = useState(Math.max(0.15, Math.min(0.85, initialY)));
  const dragRef = useRef<{ startX: number; startY: number; moved: boolean } | null>(null);

  if (!visible) return null;

  const isListening = phase === 'LISTENING';

  return (
    <button
      type="button"
      aria-label="Talk to SIMON"
      onPointerDown={(e) => {
        dragRef.current = { startX: e.clientX, startY: e.clientY, moved: false };
        (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current) return;
        const dx = Math.abs(e.clientX - dragRef.current.startX);
        const dy = Math.abs(e.clientY - dragRef.current.startY);
        if (dx > 6 || dy > 6) {
          dragRef.current.moved = true;
          const nextY = Math.max(0.14, Math.min(0.84, e.clientY / window.innerHeight));
          setYRatio(nextY);
        }
      }}
      onPointerUp={(e) => {
        if (!dragRef.current) return;
        const moved = dragRef.current.moved;
        dragRef.current = null;
        if (moved) {
          const nextLeft = e.clientX < window.innerWidth / 2;
          const nextY = Math.max(0.14, Math.min(0.84, e.clientY / window.innerHeight));
          setLeft(nextLeft);
          setYRatio(nextY);
          onPositionChange(nextLeft, nextY);
        } else {
          onTap();
        }
      }}
      style={{ top: `${yRatio * 100}vh` }}
      className={`fixed z-40 hidden md:flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border transition-colors cursor-grab active:cursor-grabbing shadow-xl shadow-black/60 ${
        left ? 'left-4' : 'right-4'
      } ${
        isListening
          ? 'bg-gold border-gold text-gold-on'
          : 'bg-surface border-stroke text-ivory hover:border-gold/70'
      }`}
    >
      <Mic className="h-5 w-5" />
    </button>
  );
}
