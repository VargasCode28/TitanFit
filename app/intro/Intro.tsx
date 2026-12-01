"use client";

import {
  useEffect,
  useState,
  type ReactNode,
  type TransitionEvent,
} from "react";

const INTRO_DURATION_MS = 2000;
const FADE_DURATION_MS = 450;

type IntroProps = {
  children: ReactNode;
};

export default function Intro({ children }: IntroProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(
      () => setIsFading(true),
      INTRO_DURATION_MS - FADE_DURATION_MS,
    );
    const finishTimer = window.setTimeout(
      () => setIsVisible(false),
      INTRO_DURATION_MS + 100,
    );

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(finishTimer);
    };
  }, []);

  function finishFade(event: TransitionEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && event.propertyName === "opacity") {
      setIsVisible(false);
    }
  }

  if (!isVisible) {
    return <div className="tf-intro__content">{children}</div>;
  }

  return (
    <div
      aria-label="TitanFit"
      className={`tf-intro ${isFading ? "tf-intro--fade" : ""}`}
      onTransitionEnd={finishFade}
      role="status"
    >
      <div className="tf-intro__stage">
        <svg
          aria-hidden="true"
          className="tf-intro__art"
          fill="none"
          viewBox="0 0 720 400"
        >
          <defs>
            <radialGradient id="gym-glow">
              <stop offset="0" stopColor="#d9e0e6" stopOpacity=".22" />
              <stop offset="1" stopColor="#d9e0e6" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="gym-steel" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#6b7177" />
              <stop offset=".42" stopColor="#f7f8f8" />
              <stop offset=".68" stopColor="#a4abb1" />
              <stop offset="1" stopColor="#555b60" />
            </linearGradient>
            <linearGradient id="gym-sheen">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset=".5" stopColor="#fff" stopOpacity=".95" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="gym-shaft" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#f5f7f8" />
              <stop offset=".5" stopColor="#757b80" />
              <stop offset="1" stopColor="#e9ecee" />
            </linearGradient>
          </defs>
          <circle className="tf-intro__glow" cx="360" cy="180" r="190" />
          <circle className="tf-intro__orbit" cx="360" cy="180" r="166" />
          <path className="tf-intro__arc" d="M220 271a177 177 0 0 1 280-182" />
          <path className="tf-intro__arc-accent" d="M530 244a177 177 0 0 1-280 93" />
          <ellipse className="tf-intro__impact" cx="360" cy="280" rx="155" ry="14" />

          <g className="tf-intro__barbell">
            <line className="tf-intro__shaft-shadow" x1="92" x2="628" y1="180" y2="180" />
            <line className="tf-intro__shaft" x1="92" x2="628" y1="180" y2="180" />
            <line
              className="tf-intro__sheen"
              pathLength={1}
              x1="268"
              x2="452"
              y1="177"
              y2="177"
            />
            <g className="tf-intro__plates-left">
              <path d="M169 119h27l16 61-16 61h-27l-15-61z" />
              <rect height="150" rx="7" width="38" x="211" y="105" />
              <path className="tf-intro__plate-edge" d="M181 126v108m48-130v152" />
            </g>
            <g className="tf-intro__plates-right">
              <path d="M551 119h-27l-16 61 16 61h27l15-61z" />
              <rect height="150" rx="7" width="38" x="471" y="105" />
              <path className="tf-intro__plate-edge" d="M539 126v108m-48-130v152" />
            </g>
            <rect className="tf-intro__collar" height="76" rx="4" width="13" x="256" y="142" />
            <rect className="tf-intro__collar" height="76" rx="4" width="13" x="451" y="142" />
            <g className="tf-intro__grip">
              <path d="M286 160v40m10-40v40m10-40v40m10-40v40m10-40v40m10-40v40m10-40v40m10-40v40m10-40v40m10-40v40m10-40v40m10-40v40" />
            </g>
          </g>
        </svg>

        <div aria-hidden="true" className="tf-intro__wordmark">
          <span>TITAN</span>
          <strong>FIT</strong>
        </div>
        <p className="tf-intro__tagline">BUILT TO DOMINATE</p>
      </div>
    </div>
  );
}
