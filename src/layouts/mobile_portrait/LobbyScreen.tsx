"use client";

import { useState } from "react";
import { Reorder, motion, useDragControls } from "framer-motion";
import { ChevronsDownUp, ChevronsUpDown, Dices, RotateCcw } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { DragHandle } from "@/components/wallet/DragHandle";
import { WalletCard } from "@/components/wallet/WalletCard";
import { useClickGuard } from "@/hooks/useClickGuard";
import { useLobbyCards } from "@/hooks/useLobbyCards";
import { useT } from "@/hooks/useT";
import { DEFAULT_ORDER, type CategoryDef } from "@/lib/categories";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";

const CARD_HEIGHT = 184;
const STACK_OVERLAP = -52;
const EXPANDED_GAP = 12;

interface StackItemProps {
  category: CategoryDef;
  index: number;
  expanded: boolean;
  onStart: (category: CategoryDef, element: Element | null) => void;
  onDragEnd: () => void;
}

function StackItem({ category, index, expanded, onStart, onDragEnd }: StackItemProps) {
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
      className="relative list-none"
      initial={false}
      animate={{ marginTop: index === 0 ? 0 : expanded ? EXPANDED_GAP : STACK_OVERLAP }}
      transition={springs.soft}
      whileDrag={{ scale: 1.03, zIndex: 30 }}
      data-testid={`card-item-${category.id}`}
    >
      <div
        role="button"
        tabIndex={0}
        data-testid={`card-${category.id}`}
        aria-label={`${category.number} ${t(`categories.${category.id}.name`)}`}
        onClick={(event) => {
          if (!guard.wasDragging()) onStart(category, event.currentTarget);
        }}
        // Mouse users can grab the whole card; touch keeps the dedicated handle so the list still scrolls.
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button === 0) controls.start(event);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onStart(category, event.currentTarget);
          }
        }}
        className="pointer-fine:cursor-grab pointer-fine:active:cursor-grabbing block cursor-pointer rounded-[28px] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet"
      >
        <WalletCard category={category} height={CARD_HEIGHT} showDetails={expanded} />
      </div>
      <DragHandle
        data-testid={`handle-${category.id}`}
        className="absolute top-3 right-12 z-10"
        onPointerDown={(event) => controls.start(event)}
      />
    </Reorder.Item>
  );
}

/** Portrait lobby: a wallet stack of 7 overlapping cards (Stack / Expand) plus Gacha and Reset buttons. */
export function LobbyScreen() {
  const { t } = useT();
  const { order, cards, setOrder, commit, reset, begin } = useLobbyCards();
  const [expanded, setExpanded] = useState(false);
  const storedOrder = useAppStore((state) => state.cardOrder);
  const isDefault = storedOrder.join() === DEFAULT_ORDER.join();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-end justify-between gap-3 px-4 pt-1 pb-3">
        <div className="min-w-0">
          <h1 className="text-[22px] leading-tight font-extrabold tracking-tight">{t("lobby.title")}</h1>
          <p className="mt-0.5 text-sm text-muted">{t("lobby.subtitle")}</p>
        </div>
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

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-4" data-testid="card-scroll">
        <Reorder.Group
          as="ul"
          axis="y"
          values={order}
          onReorder={setOrder}
          aria-label={t("lobby.cardsLabel")}
          className="m-0 flex flex-col p-0"
          data-testid="card-list"
        >
          {cards.map((category, index) => (
            <StackItem
              key={category.id}
              category={category}
              index={index}
              expanded={expanded}
              onStart={(category, element) => begin(category.id, element)}
              onDragEnd={() => commit()}
            />
          ))}
        </Reorder.Group>
      </div>

      <div className="flex gap-3 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="relative flex-1">
          <span aria-hidden className="animate-halo pointer-events-none absolute inset-0 rounded-full bg-sunset/50" />
          <RippleButton
            data-testid="lobby-gacha"
            data-spotlight="gacha"
            variant="plain"
            className="gloss animate-breathing relative min-h-14 w-full bg-linear-to-r from-sunset to-coral text-base font-extrabold text-white shadow-lift"
            onClick={() => begin("aiChoice")}
          >
            <Dices size={20} aria-hidden /> {t("lobby.spin")}
          </RippleButton>
        </div>
        <RippleButton
          data-testid="reset-order"
          variant="soft"
          className="min-h-14 px-5 font-extrabold"
          disabled={isDefault}
          onClick={reset}
        >
          <RotateCcw size={18} aria-hidden /> {t("lobby.reset")}
        </RippleButton>
      </div>
    </div>
  );
}
