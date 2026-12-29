"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { EventCard } from "@/components/EventCard";
import { eventsContent, type EventItem } from "@/content/events";

const SPEED = 9; // degrees per second
const PERFORATIONS: CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(90deg, transparent 0 10px, var(--color-accent) 10px 22px, transparent 22px 32px)",
};

// Events on a 3D film strip that turns by itself. Hover, drag or use the buttons.
export function EventsRing({ events = eventsContent.items }: { events?: EventItem[] }) {
  const [category, setCategory] = useState<string>("All");
  const [playing, setPlaying] = useState(true);
  const [width, setWidth] = useState(900);
  const [fast, setFast] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const target = useRef(0);
  const angle = useRef(0);
  const hovering = useRef(false);
  const drag = useRef({ x: 0, moved: 0 });
  const boost = useRef(0);
  const direction = useRef(-1);

  const list = category === "All" ? events : events.filter((e) => e.category === category);
  const n = list.length;
  // Repeat events so the strip always closes into a full circle
  const slots = n ? n * Math.ceil(8 / n) : 0;
  const step = 360 / Math.max(slots, 1);
  const card = Math.round(Math.min(200, Math.max(160, width * 0.46)));
  const panel = card + 16;
  const radius = slots ? Math.round(panel / 2 / Math.tan(Math.PI / slots)) : 0;

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();
    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const focused = strip!.contains(document.activeElement);
      if (playing && !reduced && !hovering.current && !focused) {
        target.current += direction.current * dt * SPEED * (fast ? 2.5 : 1);
      }
      // Momentum from swipes and page scrolling, fading out smoothly
      if (!reduced) target.current += boost.current * dt;
      boost.current *= Math.pow(0.08, dt);
      angle.current += (target.current - angle.current) * Math.min(1, dt * 8);
      strip!.style.transform = `translateZ(${-radius}px) rotateY(${angle.current}deg)`;
      Array.from(strip!.children).forEach((child, i) => {
        const el = child as HTMLElement;
        const facing = Math.cos(((i * step + angle.current) * Math.PI) / 180);
        el.style.opacity = String(0.35 + 0.65 * Math.max(0, facing));
        el.inert = facing < 0.7;
        const front = facing > Math.cos((step * Math.PI) / 360);
        el.style.filter = front ? "drop-shadow(0 0 18px rgba(65,105,225,0.85))" : "saturate(0.6)";
      });
      frame = requestAnimationFrame(tick);
    }
    let lastY = window.scrollY;
    function onScroll() {
      const moved = window.scrollY - lastY;
      lastY = window.scrollY;
      boost.current = Math.max(-90, Math.min(90, boost.current - moved * 0.35));
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [playing, fast, radius, step]);

  const turn = useCallback(
    (by: number) => {
      target.current = (Math.round(target.current / step) - by) * step;
    },
    [step]
  );

  const control =
    "min-h-12 min-w-12 rounded-full border border-[var(--color-accent)] bg-[var(--color-surface-glass)] px-4 font-semibold text-[var(--color-text)] backdrop-blur-md hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-text)]";

  return (
    <div ref={boxRef} className="space-y-6">
      <div role="group" aria-label={eventsContent.filterLabel} className="flex flex-wrap justify-center gap-2">
        {["All", ...eventsContent.categories].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => {
              setCategory(c);
              target.current = angle.current = 0;
            }}
            className={`min-h-11 rounded-full border px-5 text-[13px] font-semibold ${category === c ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-text)]" : "border-[var(--color-border)] text-[var(--color-muted)]"}`}
          >
            {c}
          </button>
        ))}
      </div>

      {n === 0 ? (
        <p className="text-center text-[var(--color-muted)]">
          {events.length === 0 ? eventsContent.emptyMessage : eventsContent.noCategoryMatches}
        </p>
      ) : null}

      <div
        role="region"
        aria-label="Events"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") hovering.current = true;
        }}
        onPointerLeave={() => (hovering.current = false)}
        onPointerDown={(e) => (drag.current = { x: e.clientX, moved: 0 })}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          const dx = e.clientX - drag.current.x;
          drag.current = { x: e.clientX, moved: drag.current.moved + Math.abs(dx) };
          target.current += dx * 0.25;
          boost.current = Math.max(-120, Math.min(120, dx * 6));
          if (dx) direction.current = Math.sign(dx);
        }}
        onClickCapture={(e) => {
          if (drag.current.moved > 8) e.preventDefault();
          drag.current.moved = 0;
        }}
        onDragStart={(e) => e.preventDefault()}
        className="relative touch-pan-y select-none overflow-hidden py-8 [perspective:1500px] [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
      >
        <div ref={stripRef} className="grid justify-center [transform-style:preserve-3d]">
          {Array.from({ length: slots }, (_, i) => {
            const event = list[i % n];
            return (
              <div
                key={`${event.slug}-${i}`}
                aria-hidden={i >= n}
                className="flex flex-col border-y border-[var(--color-accent)] bg-[var(--color-surface-glass)] [grid-area:1/1] [transform-style:preserve-3d]"
                style={{ width: panel, transform: `rotateY(${i * step}deg) translateZ(${radius}px)` }}
              >
                <span aria-hidden="true" className="h-3 opacity-70" style={PERFORATIONS} />
                <div className="grid flex-1 p-2 text-[13px] [backface-visibility:hidden] [&_img]:max-h-28 [&_img]:object-cover">
                  <EventCard event={event} questCode={event.questCode} linkLabel={eventsContent.cardLinkLabel} />
                </div>
                <span aria-hidden="true" className="h-3 opacity-70" style={PERFORATIONS} />
              </div>
            );
          })}
        </div>
      </div>

      {n > 0 ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" aria-label="Previous event" onClick={() => turn(-1)} className={control}>←</button>
          <button type="button" onClick={() => setPlaying(!playing)} className={control}>
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" aria-pressed={fast} onClick={() => setFast(!fast)} className={control}>
            {fast ? "Fast" : "Normal"}
          </button>
          <button type="button" aria-label="Next event" onClick={() => turn(1)} className={control}>→</button>
        </div>
      ) : null}
    </div>
  );
}
