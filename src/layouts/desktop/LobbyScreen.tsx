"use client";

import { useRef, useState, type PointerEventHandler } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { ChevronsDownUp, ChevronsUpDown, Dices, RotateCcw } from "lucide-react";
import { FitText } from "@/components/common/FitText";
import { RippleButton } from "@/components/common/RippleButton";
import { DragHandle } from "@/components/wallet/DragHandle";
import { WalletCard } from "@/components/wallet/WalletCard";
import { useClickGuard } from "@/hooks/useClickGuard";
import { useLobbyCards } from "@/hooks/useLobbyCards";
import { useCompactLandscape } from "@/hooks/useCompactLandscape";
import { useStackMetrics, type StackMetrics } from "@/hooks/useStackMetrics";
import { useT } from "@/hooks/useT";
import { DEFAULT_ORDER, type CategoryDef } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";

/** Phone in landscape: the whole page scrolls, so the card stack is sized for this nominal area instead. */
const LANDSCAPE_FLOW_AREA_HEIGHT = 440;
const EXPANDED_GAP = 10;
/** Expanded cards also show the tagline, so they never get shorter than this. */
const EXPANDED_MIN_HEIGHT = 108;

interface StackItemProps {
  category: CategoryDef;
  index: number;
  expanded: boolean;
  metrics: StackMetrics;
  onStart: (category: CategoryDef, element: Element | null) => void;
  wasDragging: () => boolean;
}

function StackItem({ category, index, expanded, metrics, onStart, wasDragging }: StackItemProps) {
  const { t } = useT();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: category.id,
  });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: [transition, "margin-top 0.3s ease"].filter(Boolean).join(", "),
        zIndex: isDragging ? 30 : undefined,
        marginTop: index === 0 ? 0 : expanded ? EXPANDED_GAP : metrics.overlap,
      }}
      className="relative list-none"
      data-testid={`card-item-${category.id}`}
    >
      {/* dnd-kit owns the sortable transform on the li; framer owns the hover lift and the drag scale */}
      <motion.div whileHover={isDragging ? undefined : { y: -6 }} animate={{ scale: isDragging ? 1.03 : 1 }} transition={springs.soft}>
        <div
          role="button"
          tabIndex={0}
          data-testid={`card-${category.id}`}
          aria-label={`${category.number} ${t(`categories.${category.id}.name`)}`}
          onClick={(event) => {
            if (!wasDragging()) onStart(category, event.currentTarget);
          }}
          // The whole card is a mouse drag surface; keyboard dragging stays on the handle (Space / arrows).
          onPointerDown={listeners?.onPointerDown as PointerEventHandler<HTMLDivElement> | undefined}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onStart(category, event.currentTarget);
            }
          }}
          className={cn(
            "block cursor-grab rounded-t-[28px] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet",
            isDragging && "cursor-grabbing!",
          )}
        >
          <WalletCard
            category={category}
            height={expanded ? Math.max(metrics.cardHeight, EXPANDED_MIN_HEIGHT) : metrics.cardHeight}
            showDetails={expanded}
            flatBottom
            stripHeight={expanded ? undefined : metrics.strip}
          />
        </div>
        <DragHandle
          ref={setActivatorNodeRef}
          data-testid={`handle-${category.id}`}
          className="absolute top-1.5 right-1.5 z-10 size-9!"
          {...attributes}
          {...listeners}
        />
      </motion.div>
    </li>
  );
}

/** Desktop lobby: the same wallet-style card stack as the phone, sorted with dnd-kit (mouse + keyboard). */
export function LobbyScreen() {
  const { t } = useT();
  const { order, cards, setOrder, commit, reset, begin } = useLobbyCards();
  const guard = useClickGuard();
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const compactLandscape = useCompactLandscape();
  const metrics = useStackMetrics(scrollRef, compactLandscape ? LANDSCAPE_FLOW_AREA_HEIGHT : undefined);
  const storedOrder = useAppStore((state) => state.cardOrder);
  const isDefault = storedOrder.join() === DEFAULT_ORDER.join();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    guard.markDragEnd();
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = order.indexOf(active.id as (typeof order)[number]);
    const to = order.indexOf(over.id as (typeof order)[number]);
    if (from < 0 || to < 0) return;
    const next = arrayMove(order, from, to);
    setOrder(next);
    commit(next);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 px-5 pt-0 pb-1">
        <FitText as="h1" max={20} min={11} className="min-w-0 flex-1 leading-tight font-extrabold tracking-tight">
          {t("lobby.title")}
        </FitText>
        <motion.button
          type="button"
          data-testid="expand-toggle"
          aria-pressed={expanded}
          whileTap={{ scale: 0.92 }}
          onClick={() => setExpanded((value) => !value)}
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full paper px-3.5 text-xs font-extrabold shadow-soft"
        >
          {expanded ? <ChevronsDownUp size={16} aria-hidden /> : <ChevronsUpDown size={16} aria-hidden />}
          {expanded ? t("lobby.stack") : t("lobby.expand")}
        </motion.button>
      </div>

      <div
        ref={scrollRef}
        className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-4"
        data-testid="card-scroll"
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragStart={guard.markDragStart}
          onDragCancel={guard.markDragEnd}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={order} strategy={verticalListSortingStrategy}>
            <ul aria-label={t("lobby.cardsLabel")} className="m-0 mx-auto flex w-[90%] flex-col p-0" data-testid="card-list">
              {cards.map((category, index) => (
                <StackItem
                  key={category.id}
                  category={category}
                  index={index}
                  expanded={expanded}
                  metrics={metrics}
                  onStart={(item, element) => begin(item.id, element)}
                  wasDragging={guard.wasDragging}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </div>

      <div className="flex gap-3 px-5 pt-1.5 pb-4">
        <div className="relative min-w-0 flex-[1.15]">
          <span aria-hidden className="animate-halo pointer-events-none absolute inset-0 rounded-full bg-sunset/40" />
          <RippleButton
            data-testid="lobby-gacha"
            data-spotlight="gacha"
            variant="plain"
            className="gloss animate-breathing relative min-h-14 w-full px-3 bg-linear-to-r from-sunset to-coral text-base font-extrabold text-white shadow-lift"
            onClick={() => begin("aiChoice")}
          >
            <Dices size={20} className="shrink-0" aria-hidden />
            <FitText as="span" max={16} min={10} maxLines={2} className="min-w-0 text-center leading-tight font-extrabold">
              {t("lobby.spin")}
            </FitText>
          </RippleButton>
        </div>
        <RippleButton
          data-testid="reset-order"
          variant="soft"
          className="min-h-14 min-w-0 flex-1 px-3 font-extrabold"
          disabled={isDefault}
          onClick={reset}
        >
          <RotateCcw size={18} className="shrink-0" aria-hidden />
          <FitText as="span" max={14} min={10} maxLines={2} className="min-w-0 text-center leading-tight font-extrabold">
            {t("lobby.reset")}
          </FitText>
        </RippleButton>
      </div>
    </div>
  );
}
