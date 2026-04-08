import React from "react";
import type { Stats } from "../utils/types";
import { BarChart2 } from "lucide-react";

interface StatisticsPanelProps {
  stats: Stats;
}

export const StatisticsPanel: React.FC<StatisticsPanelProps> = ({ stats }) => {
  const hitRatio = stats.accesses > 0 ? (stats.tlbHits / stats.accesses * 100).toFixed(1) : "0.0";
  
  return (
    <div className="panel statistics-panel">
      <div className="panel-header">
        <BarChart2 size={20} className="icon" />
        <h2>Statistics</h2>
      </div>
      
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Accesses</span>
          <span className="stat-value">{stats.accesses}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">TLB Hits</span>
          <span className="stat-value text-green">{stats.tlbHits}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">TLB Misses</span>
          <span className="stat-value text-red">{stats.tlbMisses}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Page Faults</span>
          <span className="stat-value text-yellow">{stats.pageFaults}</span>
        </div>
        <div className="stat-card highlight">
          <span className="stat-label">TLB Hit Ratio</span>
          <span className="stat-value">{hitRatio}%</span>
        </div>
      </div>
    </div>
  );
};
