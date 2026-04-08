export type Configuration = {
  virtualPages: number;
  physicalFrames: number;
  tlbSize: number;
  pageSize: number;
  replacementAlgo: "FIFO" | "LRU" | "Optimal";
};

export type TLBEntry = {
  vpn: number;
  pfn: number;
  lastUsed: number;
  loadedAt: number;
  valid: boolean;
};

export type PageTableEntry = {
  valid: boolean;
  pfn: number;
};

export type PhysicalFrame = {
  valid: boolean;
  vpn: number;
  lastUsed: number;
  loadedAt: number;
};

export type SimulationStage = 
  | "IDLE"
  | "EXTRACT_VPN"
  | "TLB_LOOKUP"
  | "TLB_HIT"
  | "TLB_MISS"
  | "PT_LOOKUP"
  | "PAGE_FAULT"
  | "PAGE_REPLACEMENT"
  | "PHYSICAL_ADDRESS_CALC"
  | "DONE";

export type Stats = {
  accesses: number;
  tlbHits: number;
  tlbMisses: number;
  pageFaults: number;
};

export type SimulationState = {
  tlb: TLBEntry[];
  pageTable: PageTableEntry[];
  physicalFrames: PhysicalFrame[];
  stats: Stats;
  tick: number; // Represents logical time for LRU/FIFO
};
