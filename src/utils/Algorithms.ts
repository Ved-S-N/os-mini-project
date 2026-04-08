import type { TLBEntry, PhysicalFrame } from "./types";

export const findVictimFrame = (
  frames: PhysicalFrame[],
  algo: "FIFO" | "LRU" | "Optimal",
  futureReferences: number[],
  currentIndex: number
): number => {
  let victimIndex = -1;

  if (algo === "FIFO") {
    let oldestTime = Infinity;
    for (let i = 0; i < frames.length; i++) {
      if (frames[i].loadedAt < oldestTime) {
        oldestTime = frames[i].loadedAt;
        victimIndex = i;
      }
    }
  } else if (algo === "LRU") {
    let oldestTime = Infinity;
    for (let i = 0; i < frames.length; i++) {
      if (frames[i].lastUsed < oldestTime) {
        oldestTime = frames[i].lastUsed;
        victimIndex = i;
      }
    }
  } else if (algo === "Optimal") {
    let farthest = -1;
    for (let i = 0; i < frames.length; i++) {
      const vpn = frames[i].vpn;
      let nextUse = -1;
      // Search in future references
      for (let j = currentIndex; j < futureReferences.length; j++) {
        if (futureReferences[j] === vpn) {
          nextUse = j;
          break;
        }
      }

      // If never used again, this is the best victim
      if (nextUse === -1) {
        return i;
      }

      if (nextUse > farthest) {
        farthest = nextUse;
        victimIndex = i;
      }
    }
  }

  return victimIndex !== -1 ? victimIndex : 0;
};

// For TLB we usually just use LRU or FIFO. We'll use LRU for simplicity.
export const findVictimTLB = (tlb: TLBEntry[], algo: "FIFO" | "LRU"): number => {
  let victimIndex = -1;
  let oldestTime = Infinity;
  for (let i = 0; i < tlb.length; i++) {
    const time = algo === "FIFO" ? tlb[i].loadedAt : tlb[i].lastUsed;
    if (time < oldestTime) {
      oldestTime = time;
      victimIndex = i;
    }
  }
  return victimIndex !== -1 ? victimIndex : 0;
};
