import "./ReleaseVerdict.css";

interface ReleaseVerdictProps {
  recommendation: string;
  riskLevel: string;
}

export default function ReleaseVerdict({
  recommendation,
  riskLevel,
}: ReleaseVerdictProps) {
  const level = riskLevel.toLowerCase();

  const status =
    level === "low"
      ? "safe"
      : level === "medium"
      ? "caution"
      : "danger";

  return (
    <div className={`release-verdict ${status}`}>
      <div className="verdict-content">
        <span className="verdict-label">RELEASE VERDICT</span>

        <h2>{recommendation}</h2>

        <p>
          Based on the detected API changes and risk assessment.
        </p>
      </div>

      <div className="verdict-risk">
        <span>RISK LEVEL</span>
        <strong>{riskLevel.toUpperCase()}</strong>
      </div>
    </div>
  );
}