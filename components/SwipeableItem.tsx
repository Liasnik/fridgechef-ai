"use client";

import React, { useState, useRef } from "react";
import { Trash2 } from "lucide-react";

interface SwipeableItemProps {
  children: React.ReactNode;
  onDelete: () => void;
  className?: string;
  deleteColor?: string;
}

export const SwipeableItem: React.FC<SwipeableItemProps> = ({
  children,
  onDelete,
  className = "",
  deleteColor = "bg-slate-100",
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const startX = useRef<number>(0);
  const startY = useRef<number>(0);
  const initialOffset = useRef<number>(0);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const roundedClasses = className
    .split(" ")
    .filter((c) => c.startsWith("rounded"))
    .join(" ");

  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    initialOffset.current = offsetX;
    isDragging.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (typeof window === "undefined") return;
    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const diffX = currentX - startX.current;
    const diffY = currentY - startY.current;

    if (!isDragging.current) {
      if (Math.abs(diffY) > Math.abs(diffX)) {
        return;
      }
      if (Math.abs(diffX) < 15) {
        return;
      }
      isDragging.current = true;
    }

    if (isDragging.current) {
      if (e.cancelable) e.preventDefault();
      const newOffset = Math.min(0, initialOffset.current + diffX);
      setOffsetX(newOffset);
    }
  };

  const handleTouchEnd = () => {
    if (!isDragging.current) return;

    isDragging.current = false;
    const containerWidth = containerRef.current?.offsetWidth || 350;
    const deleteThreshold = -(containerWidth * 0.4);

    if (offsetX < deleteThreshold) {
      setOffsetX(-containerWidth * 1.5);
      setTimeout(() => {
        onDelete();
        setOffsetX(0);
      }, 300);
    } else {
      setOffsetX((prev) => {
        if (prev < -60) return -80;
        return 0;
      });
    }
  };

  const handleBackgroundClick = () => {
    if (offsetX === -80) {
      setOffsetX(-1000);
      setTimeout(() => {
        onDelete();
        setOffsetX(0);
      }, 300);
    }
  };

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <div
        className={`absolute inset-0 ${deleteColor} flex items-center justify-end pr-6 z-0 ${roundedClasses} cursor-pointer`}
        onClick={handleBackgroundClick}
      >
        <Trash2
          size={24}
          className={`transition-all duration-300 ${offsetX < -120 ? "scale-125 text-red-500" : "scale-100 text-slate-400"}`}
        />
      </div>

      <div
        className="relative z-10"
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: isDragging.current ? "none" : "transform 200ms ease-out",
          touchAction: "pan-y",
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {children}
      </div>
    </div>
  );
};
