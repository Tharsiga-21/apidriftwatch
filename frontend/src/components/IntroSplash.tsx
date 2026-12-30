import { useEffect, useRef, useState } from "react";
import { Activity } from "lucide-react";

type IntroSplashProps = {
  onFinish: () => void;
  duration?: number;
};

export default function IntroSplash({ onFinish, duration = 3000 }: IntroSplashProps) {
  const [leaving, setLeaving] = useState(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const fadeOut = window.setTimeout(() => setLeaving(true), duration - 500);
    const finish = window.setTimeout(() => onFinishRef.current(), duration);
    return () => {
      window.clearTimeout(fadeOut);
      window.clearTimeout(finish);
    };
  }, [duration]);

  const skip = () => {
    setLeaving(true);
    onFinishRef.current();
  };

  return (
    <div className={`intro-splash ${leaving ? "intro-leaving" : ""}`}>
      <div className="intro-logo">
        <Activity size={44} />
      </div>

      <h1 className="intro-title">API DriftWatch</h1>
      <p className="intro-subtitle">Know what your API changes could break</p>

      <button className="intro-skip" onClick={skip}>
        Skip intro
      </button>
    </div>
  );
}