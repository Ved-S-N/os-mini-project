import { useEffect } from "react";
import { ConfigPanel } from "./components/ConfigPanel";
import { ControlPanel } from "./components/ControlPanel";
import { StatisticsPanel } from "./components/StatisticsPanel";
import { SimulationView } from "./components/SimulationView";
import { useVirtualMemorySimulator } from "./hooks/useVirtualMemorySimulator";
import type { Configuration } from "./utils/types";
import "./App.css";

const DEFAULT_CONFIG: Configuration = {
  virtualPages: 16,
  physicalFrames: 8,
  tlbSize: 4,
  pageSize: 1024,
  replacementAlgo: "LRU",
};

function App() {
  const simulator = useVirtualMemorySimulator(DEFAULT_CONFIG);

  // Initialize on first mount
  useEffect(() => {
    simulator.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-play effect
  useEffect(() => {
    let timer: number;
    if (simulator.isPlaying) {
      timer = window.setTimeout(() => {
        if (simulator.stage === "IDLE" || simulator.stage === "DONE") {
          // If we have a reference string and are not done with it, pop next
          // Otherwise stop auto-playing
          if (simulator.currentRefIndex < simulator.referenceString.length) {
            simulator.startTranslation(simulator.referenceString[simulator.currentRefIndex]);
          } else {
            simulator.setIsPlaying(false);
          }
        } else {
          simulator.step();
        }
      }, 800); // 800ms delay between steps for animation feel
    }
    return () => clearTimeout(timer);
  }, [simulator]);

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Virtual Memory & TLB Simulator</h1>
        <p>Interactive OS Educational Tool</p>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <ConfigPanel 
            config={simulator.config} 
            setConfig={simulator.setConfig} 
            onReset={simulator.reset} 
          />
          <ControlPanel 
            stage={simulator.stage}
            onStep={simulator.step}
            onStart={simulator.startTranslation}
            isPlaying={simulator.isPlaying}
            setIsPlaying={simulator.setIsPlaying}
            referenceString={simulator.referenceString}
            setReferenceString={simulator.setReferenceString}
            currentRefIndex={simulator.currentRefIndex}
          />
          <StatisticsPanel stats={simulator.state.stats} />
        </aside>

        <main className="main-content">
          <SimulationView
            config={simulator.config}
            state={simulator.state}
            stage={simulator.stage}
            currentVpn={simulator.currentVpn}
            currentPfn={simulator.currentPfn}
            currentOffset={simulator.currentOffset}
            victimPfn={simulator.victimPfn}
            logs={simulator.logs}
          />
        </main>
      </div>
    </div>
  );
}

export default App;
