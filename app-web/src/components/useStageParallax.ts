"use client";

import { useEffect, useState, type PointerEvent, type RefObject } from "react";
import { useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";

/** Desplazamiento máximo en píxeles por capa. Texto, botones y logo no participan. */
const BACKGROUND_SHIFT = 11;
const PRODUCT_SHIFT = 5;
const SPRING = { stiffness: 140, damping: 22, mass: 0.6 };
const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

type Layer = { x: MotionValue<number>; y: MotionValue<number> };

export type StageParallax = {
  enabled: boolean;
  background: Layer;
  product: Layer;
  handlers: {
    onPointerMove: (event: PointerEvent<HTMLElement>) => void;
    onPointerLeave: () => void;
  };
};

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

/**
 * Parallax sutil dentro del escenario. Los valores viven en `MotionValue`, así que
 * mover el puntero no provoca renders de React. Se desactiva con movimiento
 * reducido, en pantallas táctiles, cuando el escenario sale de la vista y cuando
 * `layered` es falso (una fotografía opaca no tiene capas que separar).
 */
export function useStageParallax(
  stageRef: RefObject<HTMLElement | null>,
  reducedMotion: boolean,
  layered: boolean,
): StageParallax {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, SPRING);
  const smoothY = useSpring(pointerY, SPRING);

  const background = {
    x: useTransform(smoothX, (value) => value * BACKGROUND_SHIFT),
    y: useTransform(smoothY, (value) => value * BACKGROUND_SHIFT),
  };
  const product = {
    x: useTransform(smoothX, (value) => value * PRODUCT_SHIFT),
    y: useTransform(smoothY, (value) => value * PRODUCT_SHIFT),
  };

  const [finePointer, setFinePointer] = useState(false);
  const [visible, setVisible] = useState(true);
  const enabled = finePointer && visible && layered && !reducedMotion;

  useEffect(() => {
    const query = window.matchMedia(FINE_POINTER_QUERY);
    const update = () => setFinePointer(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const element = stageRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true));
    observer.observe(element);
    return () => observer.disconnect();
  }, [stageRef]);

  useEffect(() => {
    if (!enabled) {
      pointerX.jump(0);
      pointerY.jump(0);
      smoothX.jump(0);
      smoothY.jump(0);
    }
  }, [enabled, pointerX, pointerY, smoothX, smoothY]);

  return {
    enabled,
    background,
    product,
    handlers: {
      onPointerMove(event) {
        if (!enabled || event.pointerType !== "mouse") {
          return;
        }
        const box = event.currentTarget.getBoundingClientRect();
        pointerX.set(clamp(((event.clientX - box.left) / box.width - 0.5) * 2));
        pointerY.set(clamp(((event.clientY - box.top) / box.height - 0.5) * 2));
      },
      onPointerLeave() {
        pointerX.set(0);
        pointerY.set(0);
      },
    },
  };
}
