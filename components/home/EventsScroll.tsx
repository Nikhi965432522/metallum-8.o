"use client";

import { useEffect, useRef, useState } from "react";
import { EventCard } from "@/components/EventCard";
import { eventsContent, type EventItem } from "@/content/events";

const CARD = 300;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Pinned showcase: scrolling turns the cards in 3D, then lays them out as a grid.
export function EventsScroll({ events = eventsContent.items }: { events?: EventItem[] }) {
  const [category, setCategory] = useState<string>("All");
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLSpanElement | null>(null);
  const list = category === "All" ? events : events.filter((e) => e.category === category);
  const n = list.length;

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let shown = 0;
    function tick() {
      const rect = section!.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const goal = Math.max(0, Math.min(1, -rect.top / travel));
      shown = reduced ? 1 : shown + (goal - shown) * 0.12;

      const { clientWidth: w, clientHeight: h } = stage!;
      const cards = Array.from(stage!.children) as HTMLElement[];
      // Shrink any tall card content so that it stays inside its square
      cards.forEach((card) => {
        const inner = card.firstElementChild as HTMLElement;
        inner.style.transform = `scale(${Math.min(1, (CARD - 20) / inner.offsetHeight)})`;
      });
      const cols = w >= 800 ? 3 : 2;
      const rows = Math.ceil(cards.length / cols);
      const cell = Math.min(w / cols, 370);
      const small = (cell - 10) / CARD;
      const big = Math.min(1.5, (w * 0.82) / CARD, (h * 0.9) / CARD);

      const spin = Math.min(1, shown / 0.5);
      const t = Math.max(0, Math.min(1, (shown - 0.5) / 0.22));
      const m = t * t * (3 - 2 * t);
      // If the grid is taller than the screen, keep scrolling to see the rest
      const extra = Math.max(0, rows * cell - h);
      const pan = Math.max(0, Math.min(1, (shown - 0.76) / 0.22));
      const top = extra > 0 ? extra / 2 - pan * extra : 0;
      stage!.style.clipPath = m > 0.99 ? "inset(0)" : "none";

      cards.forEach((card, i) => {
        const a = (i / cards.length - spin * (1 - 1 / cards.length)) * Math.PI * 2;
        const c = Math.cos(a);
        const row = Math.floor(i / cols);
        const inRow = Math.min(cols, cards.length - row * cols);
        const x = mix(Math.sin(a) * w * 0.42, ((i % cols) - (inRow - 1) / 2) * cell, m);
        const y = mix((c - 1) * 70, (row - (rows - 1) / 2) * cell + top, m);
        const z = mix((c - 1) * 800, 0, m);
        const turn = mix(-Math.sin(a) * 38, 0, m);
        card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) rotateY(${turn}deg) scale(${mix(big, small, m)})`;
        card.style.opacity = String(mix(0.4 + 0.3 * (c + 1), 1, m));
        card.style.zIndex = String(Math.round((c + 1) * 100));
        card.inert = m < 0.9 && c < 0.8;
      });
      if (barRef.current) barRef.current.style.transform = `scaleX(${shown})`;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [n, category]);

  function showAll() {
    const section = sectionRef.current!;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + section.offsetHeight - window.innerHeight, behavior: "smooth" });
  }

  return (
    <section ref={sectionRef} id="events" className="relative h-[380svh] motion-reduce:h-auto">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center gap-3 overflow-hidden px-3 py-6 motion-reduce:static">
        <header className="text-center">
          <p className="text-[13px] font-semibold uppercase tracking-[0.3em] text-[var(--color-accent)]">Featured events</p>
          <h2 className="text-[clamp(2.4rem,8vw,4.5rem)] font-black uppercase leading-none tracking-tight">Events.</h2>
          <span aria-hidden="true" className="mx-auto mt-3 block h-1.5 w-28 rounded-full bg-[var(--color-accent)]" />
        </header>

        <div role="group" aria-label={eventsContent.filterLabel} className="flex max-w-full gap-2 overflow-x-auto">
          {["All", ...eventsContent.categories].map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-[13px] font-semibold backdrop-blur-md ${category === c ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-text)]" : "border-[var(--color-border)] bg-[var(--color-surface-glass)]"}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div key={category} ref={stageRef} className="relative min-h-0 w-full max-w-6xl flex-1 [perspective:1400px] [transform-style:preserve-3d]">
          {list.map((event) => (
            <div
              key={event.slug}
              className="absolute left-1/2 top-1/2 flex items-start justify-center overflow-hidden rounded-[22px] border-2 border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-[var(--color-text)] shadow-[0_24px_40px_-16px_rgba(65,105,225,0.6)]"
              style={{ width: CARD, height: CARD }}
            >
              <div className="grid w-full origin-top [&_img]:max-h-40 [&_img]:object-cover">
                <EventCard event={event} questCode={event.questCode} linkLabel={eventsContent.cardLinkLabel} />
              </div>
            </div>
          ))}
        </div>

        {n === 0 ? (
          <p className="text-[var(--color-muted)]">
            {events.length === 0 ? eventsContent.emptyMessage : eventsContent.noCategoryMatches}
          </p>
        ) : (
          <button type="button" onClick={showAll} className="min-h-12 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-glass)] px-8 font-bold backdrop-blur-xl hover:border-[var(--color-accent)]">
            View all events ↗
          </button>
        )}
        <div aria-hidden="true" className="h-[3px] w-[min(70%,360px)] bg-[var(--color-border)]">
          <span ref={barRef} className="block h-full origin-left scale-x-0 bg-[var(--color-accent)]" />
        </div>
      </div>
    </section>
  );
}
