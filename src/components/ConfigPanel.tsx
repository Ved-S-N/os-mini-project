import React from "react";
import type { Configuration } from "../utils/types";
import { Settings } from "lucide-react";

interface ConfigPanelProps {
  config: Configuration;
  setConfig: React.Dispatch<React.SetStateAction<Configuration>>;
  onReset: () => void;
}

export const ConfigPanel: React.FC<ConfigPanelProps> = ({ config, setConfig, onReset }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setConfig((prev) => ({
      ...prev,
      [name]: name === "replacementAlgo" ? value : Number(value),
    }));
  };

  return (
    <div className="panel config-panel">
      <div className="panel-header">
        <Settings size={20} className="icon" />
        <h2>Configuration</h2>
      </div>
      
      <div className="config-grid">
        <label>
          <span>Virtual Pages</span>
          <input type="number" name="virtualPages" value={config.virtualPages} onChange={handleChange} min={4} max={128} />
        </label>
        
        <label>
          <span>Physical Frames</span>
          <input type="number" name="physicalFrames" value={config.physicalFrames} onChange={handleChange} min={2} max={64} />
        </label>
        
        <label>
          <span>TLB Size</span>
          <input type="number" name="tlbSize" value={config.tlbSize} onChange={handleChange} min={1} max={16} />
        </label>
        
        <label>
          <span>Page Size (bytes)</span>
          <select name="pageSize" value={config.pageSize} onChange={handleChange}>
            <option value={256}>256</option>
            <option value={512}>512</option>
            <option value={1024}>1024</option>
            <option value={2048}>2048</option>
            <option value={4096}>4096</option>
          </select>
        </label>
        
        <label>
          <span>Replacement Algorithm</span>
          <select name="replacementAlgo" value={config.replacementAlgo} onChange={handleChange}>
            <option value="FIFO">FIFO</option>
            <option value="LRU">LRU</option>
            <option value="Optimal">Optimal</option>
          </select>
        </label>
      </div>

      <button className="btn-primary" onClick={onReset} style={{marginTop: '1rem', width: '100%'}}>Apply & Reset Simulation</button>
    </div>
  );
};
