import React, { useState } from "react";
import { Play, StepForward, FastForward, Pause } from "lucide-react";

interface ControlPanelProps {
  stage: string;
  onStep: () => void;
  onStart: (addr: number) => void;
  isPlaying: boolean;
  setIsPlaying: (val: boolean) => void;
  referenceString: number[];
  setReferenceString: (refs: number[]) => void;
  currentRefIndex: number;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  stage,
  onStep,
  onStart,
  isPlaying,
  setIsPlaying,
  referenceString,
  setReferenceString,
  currentRefIndex,
}) => {
  const [addressInput, setAddressInput] = useState<string>("");
  const [refStringInput, setRefStringInput] = useState<string>("");

  const handleStartSingle = () => {
    const addr = parseInt(addressInput, 16);
    if (!isNaN(addr)) {
      onStart(addr);
      setAddressInput("");
    }
  };

  const handleSetRefString = () => {
    const refs = refStringInput
      .split(/[, ]+/)
      .map((s) => s.trim().replace(/^0x/i, ""))
      .filter((s) => s.length > 0)
      .map((s) => parseInt(s, 16))
      .filter((n) => !isNaN(n));
      
    setReferenceString(refs);
  };

  const popNextFromRefString = () => {
    if (currentRefIndex < referenceString.length) {
      onStart(referenceString[currentRefIndex]);
    }
  };

  const isIdleOrDone = stage === "IDLE" || stage === "DONE";

  return (
    <div className="panel control-panel">
      <div className="panel-header">
        <Play size={20} className="icon" />
        <h2>Controls</h2>
      </div>

      <div className="control-section">
        <h3>Manual Input</h3>
        <div className="input-group">
          <input
            type="text"
            placeholder="Hex Address (e.g. 1A4)"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            disabled={!isIdleOrDone}
          />
          <button className="btn-secondary" onClick={handleStartSingle} disabled={!isIdleOrDone || !addressInput}>
            Start
          </button>
        </div>
      </div>

      <div className="control-section">
        <h3>Reference String</h3>
        <div className="input-group">
          <input
            type="text"
            placeholder="e.g. 1A4, 2B, 3FC"
            value={refStringInput}
            onChange={(e) => setRefStringInput(e.target.value)}
            disabled={!isIdleOrDone}
          />
          <button className="btn-secondary" onClick={handleSetRefString} disabled={!isIdleOrDone}>
            Load
          </button>
        </div>
        
        {referenceString.length > 0 && (
          <div className="ref-string-display">
            {referenceString.map((ref, idx) => (
              <span key={idx} className={idx === currentRefIndex ? "active" : idx < currentRefIndex ? "done" : ""}>
                {ref.toString(16).toUpperCase()}
              </span>
            ))}
            <button className="btn-secondary sm" onClick={popNextFromRefString} disabled={!isIdleOrDone || currentRefIndex >= referenceString.length}>
              Next from String
            </button>
          </div>
        )}
      </div>

      <div className="simulation-actions">
        <button className="btn-action" onClick={onStep} disabled={isIdleOrDone}>
          <StepForward size={16} /> Step
        </button>
        <button 
          className="btn-action" 
          onClick={() => setIsPlaying(!isPlaying)}
          disabled={isIdleOrDone}
        >
          {isPlaying ? <><Pause size={16} /> Pause</> : <><FastForward size={16} /> Play Auto</>}
        </button>
      </div>
    </div>
  );
};
