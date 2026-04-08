import { useState, useCallback } from "react";
import type { Configuration, SimulationStage, SimulationState, PhysicalFrame, TLBEntry, PageTableEntry } from "../utils/types";
import { findVictimFrame, findVictimTLB } from "../utils/Algorithms";

export const useVirtualMemorySimulator = (initialConfig: Configuration) => {
  const [config, setConfig] = useState<Configuration>(initialConfig);
  
  // Entire memory state
  const [state, setState] = useState<SimulationState>({
    tlb: [],
    pageTable: [],
    physicalFrames: [],
    stats: { accesses: 0, tlbHits: 0, tlbMisses: 0, pageFaults: 0 },
    tick: 0,
  });

  // Current simulation context
  const [stage, setStage] = useState<SimulationStage>("IDLE");
  const [currentAddress, setCurrentAddress] = useState<number | null>(null);
  const [currentVpn, setCurrentVpn] = useState<number | null>(null);
  const [currentPfn, setCurrentPfn] = useState<number | null>(null);
  const [currentOffset, setCurrentOffset] = useState<number | null>(null);
  const [victimPfn, setVictimPfn] = useState<number | null>(null);
  
  // Future sequence for optimal algorithm
  const [referenceString, setReferenceString] = useState<number[]>([]);
  const [currentRefIndex, setCurrentRefIndex] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  
  // Logs for user interface
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev, msg]);
  };

  const reset = useCallback(() => {
    // Initialize structures based on config
    const emptyPageTable: PageTableEntry[] = Array.from({ length: config.virtualPages }, () => ({
      valid: false,
      pfn: -1,
    }));
    const emptyPhysicalFrames: PhysicalFrame[] = Array.from({ length: config.physicalFrames }, () => ({
      valid: false,
      vpn: -1,
      lastUsed: 0,
      loadedAt: 0,
    }));
    const emptyTLB: TLBEntry[] = Array.from({ length: config.tlbSize }, () => ({
      valid: false,
      vpn: -1,
      pfn: -1,
      lastUsed: 0,
      loadedAt: 0,
    }));

    setState({
      tlb: emptyTLB,
      pageTable: emptyPageTable,
      physicalFrames: emptyPhysicalFrames,
      stats: { accesses: 0, tlbHits: 0, tlbMisses: 0, pageFaults: 0 },
      tick: 0,
    });
    setStage("IDLE");
    setCurrentAddress(null);
    setCurrentVpn(null);
    setCurrentPfn(null);
    setCurrentOffset(null);
    setVictimPfn(null);
    setLogs([]);
    setCurrentRefIndex(0);
    setIsPlaying(false);
  }, [config]);

  const startTranslation = useCallback((address: number) => {
    if (stage !== "IDLE" && stage !== "DONE") return;
    setCurrentAddress(address);
    setStage("EXTRACT_VPN");
    addLog(`Started translation for address 0x${address.toString(16).toUpperCase()}`);
    setState(s => ({ ...s, tick: s.tick + 1, stats: { ...s.stats, accesses: s.stats.accesses + 1 } }));
  }, [stage]);

  const step = useCallback(() => {
    if (currentAddress === null) return;
    const { tick } = state;
    const offsetBits = Math.log2(config.pageSize);
    
    if (stage === "EXTRACT_VPN") {
      const vpn = currentAddress >> offsetBits;
      const offsetMask = (1 << offsetBits) - 1;
      const offset = currentAddress & offsetMask;
      setCurrentVpn(vpn);
      setCurrentOffset(offset);
      
      if (vpn >= config.virtualPages) {
        addLog(`Error: VPN ${vpn} is out of bounds!`);
        setStage("DONE");
        return;
      }
      
      addLog(`Extracted VPN: ${vpn}, Offset: 0x${offset.toString(16).toUpperCase()}`);
      setStage("TLB_LOOKUP");
    } 
    else if (stage === "TLB_LOOKUP") {
      addLog(`Checking TLB for VPN ${currentVpn}...`);
      const tlbHitIndex = state.tlb.findIndex(entry => entry.valid && entry.vpn === currentVpn);
      
      if (tlbHitIndex !== -1) {
        setStage("TLB_HIT");
        const entry = state.tlb[tlbHitIndex];
        setCurrentPfn(entry.pfn);
        
        // Update LRU
        const newTlb = [...state.tlb];
        newTlb[tlbHitIndex] = { ...entry, lastUsed: tick };
        
        setState(s => ({
          ...s,
          tlb: newTlb,
          stats: { ...s.stats, tlbHits: s.stats.tlbHits + 1 }
        }));
        addLog(`TLB Hit! Found PFN: ${entry.pfn}`);
      } else {
        setStage("TLB_MISS");
        setState(s => ({ ...s, stats: { ...s.stats, tlbMisses: s.stats.tlbMisses + 1 } }));
        addLog(`TLB Miss! Need to check Page Table.`);
      }
    }
    else if (stage === "TLB_HIT") {
      setStage("PHYSICAL_ADDRESS_CALC");
    }
    else if (stage === "TLB_MISS") {
      setStage("PT_LOOKUP");
    }
    else if (stage === "PT_LOOKUP") {
      addLog(`Checking Page Table for VPN ${currentVpn}...`);
      const ptEntry = state.pageTable[currentVpn!];
      if (ptEntry && ptEntry.valid) {
        addLog(`Page Table Hit! PFN is ${ptEntry.pfn}`);
        setCurrentPfn(ptEntry.pfn);
        setStage("PHYSICAL_ADDRESS_CALC");
        
        // Update physical frame LRU
        const newFrames = [...state.physicalFrames];
        newFrames[ptEntry.pfn] = { ...newFrames[ptEntry.pfn], lastUsed: tick };
        
        // Add to TLB
        insertIntoTLB(currentVpn!, ptEntry.pfn, tick);
        setState(s => ({ ...s, physicalFrames: newFrames }));
      } else {
        addLog(`Page Fault! VPN ${currentVpn} not in memory.`);
        setStage("PAGE_FAULT");
        setState(s => ({ ...s, stats: { ...s.stats, pageFaults: s.stats.pageFaults + 1 } }));
      }
    }
    else if (stage === "PAGE_FAULT") {
      addLog(`Handling Page Fault. Looking for free frame...`);
      // Find free frame
      const freeFrameIndex = state.physicalFrames.findIndex(f => !f.valid);
      if (freeFrameIndex !== -1) {
        setVictimPfn(freeFrameIndex);
        addLog(`Found free frame: ${freeFrameIndex}`);
        setStage("PAGE_REPLACEMENT");
      } else {
        // Run Replacement Algorithm
        const futureRefs = referenceString.map(addr => addr >> offsetBits);
        const replaceIndex = findVictimFrame(state.physicalFrames, config.replacementAlgo, futureRefs, currentRefIndex + 1);
        setVictimPfn(replaceIndex);
        addLog(`Memory is full. Selecting frame ${replaceIndex} for replacement using ${config.replacementAlgo} algorithm.`);
        setStage("PAGE_REPLACEMENT");
      }
    }
    else if (stage === "PAGE_REPLACEMENT") {
      const vPfn = victimPfn!;
      const oldVpn = state.physicalFrames[vPfn].vpn;
      
      const newFrames = [...state.physicalFrames];
      newFrames[vPfn] = { valid: true, vpn: currentVpn!, lastUsed: tick, loadedAt: tick };
      
      const newPt = [...state.pageTable];
      if (oldVpn !== -1 && newPt[oldVpn]) {
        newPt[oldVpn] = { valid: false, pfn: -1 }; // Invalidate victim in old page table
      }
      newPt[currentVpn!] = { valid: true, pfn: vPfn }; // Update new entry
      
      setCurrentPfn(vPfn);
      
      // Update TLB - invalidate old VPN if present
      let newTlb = [...state.tlb];
      const oldTlbIndex = newTlb.findIndex(t => t.valid && t.vpn === oldVpn);
      if (oldTlbIndex !== -1) {
        newTlb[oldTlbIndex] = { valid: false, vpn: -1, pfn: -1, lastUsed: 0, loadedAt: 0 };
      }
      
      setState(s => ({ ...s, physicalFrames: newFrames, pageTable: newPt, tlb: newTlb }));
      addLog(`Loaded VPN ${currentVpn} into Frame ${vPfn}.`);
      
      // Also add new one to TLB
      insertIntoTLB(currentVpn!, vPfn, tick);
      
      setStage("PHYSICAL_ADDRESS_CALC");
    }
    else if (stage === "PHYSICAL_ADDRESS_CALC") {
      const physAddr = (currentPfn! << offsetBits) | currentOffset!;
      addLog(`Calculated Physical Address: 0x${physAddr.toString(16).toUpperCase()}`);
      setStage("DONE");
      setCurrentRefIndex(idx => idx + 1);
    }
  }, [stage, currentAddress, currentVpn, state, config, victimPfn, currentPfn, currentOffset, referenceString, currentRefIndex]);

  const insertIntoTLB = (vpn: number, pfn: number, tick: number) => {
    setState(s => {
      let tlb = [...s.tlb];
      const emptyIndex = tlb.findIndex(t => !t.valid);
      if (emptyIndex !== -1) {
        tlb[emptyIndex] = { valid: true, vpn, pfn, lastUsed: tick, loadedAt: tick };
      } else {
        const replaceIndex = findVictimTLB(tlb, "LRU");
        tlb[replaceIndex] = { valid: true, vpn, pfn, lastUsed: tick, loadedAt: tick };
      }
      return { ...s, tlb };
    });
  };

  return {
    config,
    setConfig,
    state,
    stage,
    currentAddress,
    currentVpn,
    currentPfn,
    currentOffset,
    victimPfn,
    logs,
    reset,
    startTranslation,
    step,
    isPlaying,
    setIsPlaying,
    referenceString,
    setReferenceString,
    currentRefIndex,
    setStage,
  };
};
