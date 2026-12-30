
import "./ApiRadar.css";

interface ApiRadarProps {
  active: boolean;
  completed: boolean;
  changesDetected: number;
}

export default function ApiRadar({
  active,
  completed,
  changesDetected,
}: ApiRadarProps) {
  if (!active && !completed) return null;

  return (
    <div className={`api-radar ${active ? "scanning" : "finished"}`}>
      <div className="radar-visual">
        <div className="radar-ring ring-one" />
        <div className="radar-ring ring-two" />
        <div className="radar-ring ring-three" />
        <div className="radar-sweep" />

        <div className="radar-center">API</div>

        <span className="radar-dot dot-one" />
        <span className="radar-dot dot-two" />
        <span className="radar-dot dot-three" />
      </div>

      <div className="radar-info">
        <span className="radar-label">
          {active ? "LIVE ANALYSIS" : "ANALYSIS COMPLETE"}
        </span>

        <h3>
          {active
            ? "Scanning API Specifications..."
            : "API Scan Complete"}
        </h3>

        <p>
          {active
            ? "Analyzing endpoints, schemas and dependencies."
            : `${changesDetected} changes detected between API versions.`}
        </p>
      </div>

      <div className="radar-status">
        <span className="radar-status-dot" />
        {active ? "Processing" : "Completed"}
      </div>
    </div>
  );
}
