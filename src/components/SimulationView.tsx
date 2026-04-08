import React from "react";
import type { Configuration, SimulationState, SimulationStage } from "../utils/types";

interface SimulationViewProps {
  config: Configuration;
  state: SimulationState;
  stage: SimulationStage;
  currentVpn: number | null;
  currentPfn: number | null;
  currentOffset: number | null;
  victimPfn: number | null;
  logs: string[];
}

export const SimulationView: React.FC<SimulationViewProps> = ({
  config,
  state,
  stage,
  currentVpn,
  currentPfn,
  currentOffset,
  victimPfn,
  logs,
}) => {
  const renderVirtualMemory = () => {
    return (
      <div className="component-box virtual-memory">
        <h3>Virtual Memory</h3>
        <div className="memory-grid">
          {Array.from({ length: config.virtualPages }).map((_, i) => (
            <div key={i} className={`memory-cell ${currentVpn === i ? "active-vpn" : ""}`}>
              <span>Page {i}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTLB = () => {
    const isTlbStage = stage === "TLB_LOOKUP" || stage === "TLB_HIT" || stage === "TLB_MISS";
    return (
      <div className={`component-box tlb ${isTlbStage ? "highlight-box" : ""}`}>
        <h3>TLB</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>VPN</th>
              <th>PFN</th>
              <th>Valid</th>
            </tr>
          </thead>
          <tbody>
            {state.tlb.map((entry, i) => (
              <tr 
                key={i} 
                className={
                  isTlbStage && entry.valid && entry.vpn === currentVpn 
                    ? "active-row hit" 
                    : ""
                }
              >
                <td>{entry.valid ? entry.vpn : "-"}</td>
                <td>{entry.valid ? entry.pfn : "-"}</td>
                <td>{entry.valid ? "1" : "0"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderPageTable = () => {
    const isPtStage = stage === "PT_LOOKUP" || stage === "PAGE_FAULT";
    return (
      <div className={`component-box page-table ${isPtStage ? "highlight-box" : ""}`}>
        <h3>Page Table</h3>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>VPN</th>
                <th>Valid</th>
                <th>PFN</th>
              </tr>
            </thead>
            <tbody>
              {state.pageTable.map((entry, i) => (
                <tr 
                  key={i} 
                  className={
                    currentVpn === i 
                      ? (isPtStage ? (entry.valid ? "active-row hit" : "active-row miss") : "active-row")
                      : ""
                  }
                >
                  <td>{i}</td>
                  <td>{entry.valid ? "1" : "0"}</td>
                  <td>{entry.valid ? entry.pfn : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderPhysicalMemory = () => {
    const isMemStage = stage === "PAGE_REPLACEMENT" || stage === "PHYSICAL_ADDRESS_CALC";
    return (
      <div className={`component-box physical-memory ${isMemStage ? "highlight-box" : ""}`}>
        <h3>Physical Memory</h3>
        <div className="memory-grid physical">
          {state.physicalFrames.map((frame, i) => (
            <div 
              key={i} 
              className={`memory-cell ${frame.valid ? "filled" : "empty"} 
                ${currentPfn === i ? "active-pfn" : ""} 
                ${victimPfn === i && stage === "PAGE_REPLACEMENT" ? "victim-pfn" : ""}`}
            >
              <div className="frame-header">Frame {i}</div>
              <div className="frame-content">
                {frame.valid ? `VPN ${frame.vpn}` : "Empty"}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderAddressTranslator = () => {
    return (
      <div className="address-translator">
        <div className="addr-box virtual">
          <h4>Virtual Address</h4>
          <div className="addr-split">
            <div className={`addr-part ${currentVpn !== null ? "highlight-vpn" : ""}`}>
              <span>VPN</span>
              <strong>{currentVpn !== null ? currentVpn : "?"}</strong>
            </div>
            <div className="addr-part">
              <span>Offset</span>
              <strong>{currentOffset !== null ? `0x${currentOffset.toString(16).toUpperCase()}` : "?"}</strong>
            </div>
          </div>
        </div>

        <div className="arrow">➔</div>

        <div className="addr-box physical">
          <h4>Physical Address</h4>
          <div className="addr-split">
            <div className={`addr-part ${currentPfn !== null ? "highlight-pfn" : ""}`}>
              <span>PFN</span>
              <strong>{currentPfn !== null ? currentPfn : "?"}</strong>
            </div>
            <div className="addr-part">
              <span>Offset</span>
              <strong>{currentOffset !== null ? `0x${currentOffset.toString(16).toUpperCase()}` : "?"}</strong>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="simulation-wrapper">
      <div className="simulation-header">
        <div className="stage-indicator">
          <strong>Current Stage:</strong> <span className={`badge ${stage.toLowerCase()}`}>{stage.replace(/_/g, ' ')}</span>
        </div>
        {renderAddressTranslator()}
      </div>

      <div className="architecture-diagram">
        <div className="column">
          {renderVirtualMemory()}
        </div>
        <div className="column diff-height">
          {renderTLB()}
          {renderPageTable()}
        </div>
        <div className="column">
          {renderPhysicalMemory()}
        </div>
      </div>

      <div className="system-logs">
        <h3>System Logs</h3>
        <div className="log-container">
          {logs.map((log, idx) => (
            <div key={idx} className="log-entry">{log}</div>
          ))}
          {logs.length === 0 && <div className="log-entry empty">No logs yet. Start translation to see events.</div>}
        </div>
      </div>
    </div>
  );
};
