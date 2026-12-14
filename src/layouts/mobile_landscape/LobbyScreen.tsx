"use client";

import { useRef, useState } from "react";
import { AnimatePresence, Reorder, motion, useDragControls } from "framer-motion";
import { Dices, Play, RotateCcw } from "lucide-react";
import { FitText } from "@/components/common/FitText";
import { RippleButton } from "@/components/common/RippleButton";
import { DragHandle } from "@/components/wallet/DragHandle";
import { WalletCard } from "@/components/wallet/WalletCard";
import { useClickGuard } from "@/hooks/useClickGuard";
import { useLobbyCards } from "@/hooks/useLobbyCards";
import { useT } from "@/hooks/useT";
import { CATEGORY_BY_ID, DEFAULT_ORDER, type CategoryDef } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import type { CategoryId } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";

interface RowProps {
  category: CategoryDef;
  selected: boolean;
  onSelect: (id: CategoryId) => void;
  onDragEnd: () => void;
}

function Row({ category, selected, onSelect, onDragEnd }: RowProps) {
  const controls = useDragControls();
  const guard = useClickGuard();
  const { t } = useT();
  return (
    <Reorder.Item
      as="li"
      value={category.id}
      dragListener={false}
      dragControls={controls}
      onDragStart={guard.markDragStart}
      onDragEnd={() => {
        guard.markDragEnd();
        onDragEnd();
      }}
      whileDrag={{ scale: 1.03, zIndex: 20 }}
      className="relative list-none"
      data-testid={`card-item-${category.id}`}
    >
      <div
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        data-testid={`card-${category.id}`}
        aria-label={`${category.number} ${t(`categories.${category.id}.name`)}`}
        onClick={() => {
          if (!guard.wasDragging()) onSelect(category.id);
        }}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button === 0) controls.start(event);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect(category.id);
          }
        }}
        className={cn(
          "pointer-fine:cursor-grab pointer-fine:active:cursor-grabbing cursor-pointer rounded-3xl transition-shadow",
          selected && "ring-3 ring-ink ring-offset-2 ring-offset-canvas",
        )}
      >
        <WalletCard category={category} variant="row" height={56} showGrip />
      </div>
      <DragHandle
        look="bare"
        data-testid={`handle-${category.id}`}
        className="absolute top-0 right-0 z-10"
        onPointerDown={(event) => controls.start(event)}
      />
    </Reorder.Item>
  );
}

/** Landscape lobby: big card preview on the left, a compact reorderable list on the right. */
export function LobbyScreen() {
  const { t } = useT();
  const { order, cards, setOrder, commit, reset, begin } = useLobbyCards();
  const [selectedId, setSelectedId] = useState<CategoryId>(order[0] ?? "aiChoice");
  const storedOrder = useAppStore((state) => state.cardOrder);
  const previewRef = useRef<HTMLDivElement>(null);
  const selected = CATEGORY_BY_ID[selectedId];
  const isDefault = storedOrder.join() === DEFAULT_ORDER.join();

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 px-4 pb-3">
      <div className="flex min-h-0 flex-col gap-2.5">
        <FitText as="h1" max={18} min={11} className="leading-tight font-extrabold">
          {t("lobby.title")}
        </FitText>
        <div ref={previewRef} className="relative" style={{ perspective: 900 }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, rotateY: -35, scale: 0.92 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, rotateY: 35, scale: 0.92 }}
              transition={springs.soft}
              data-testid="card-preview"
              data-preview-id={selected.id}
            >
              <WalletCard category={selected} height={164} />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-auto flex gap-2">
          <RippleButton
            data-testid="start-quest"
            className="min-h-12 flex-1 font-extrabold"
            onClick={() => begin(selected.id, previewRef.current)}
          >
            <Play size={16} aria-hidden /> {t("lobby.start")}
          </RippleButton>
          <RippleButton
            data-testid="lobby-gacha"
            data-spotlight="gacha"
            variant="plain"
            className="gloss animate-breathing min-h-12 flex-1 bg-linear-to-r from-sunset to-coral font-extrabold text-white shadow-lift"
            onClick={() => begin("aiChoice")}
          >
            <Dices size={18} aria-hidden /> {t("lobby.spin")}
          </RippleButton>
          <RippleButton
            data-testid="reset-order"
            variant="soft"
            aria-label={t("lobby.reset")}
            className="min-h-12 px-3.5"
            disabled={isDefault}
            onClick={reset}
          >
            <RotateCcw size={18} aria-hidden />
          </RippleButton>
        </div>
      </div>

      <div className="scrollbar-none min-h-0 overflow-y-auto overscroll-contain py-1 pr-1" data-testid="card-scroll">
        <Reorder.Group
          as="ul"
          axis="y"
          values={order}
          onReorder={setOrder}
          aria-label={t("lobby.cardsLabel")}
          className="m-0 flex flex-col gap-2 p-0"
          data-testid="card-list"
        >
          {cards.map((category) => (
            <Row
              key={category.id}
              category={category}
              selected={category.id === selectedId}
              onSelect={setSelectedId}
              onDragEnd={() => commit()}
            />
          ))}
        </Reorder.Group>
      </div>
    </div>
  );
}
