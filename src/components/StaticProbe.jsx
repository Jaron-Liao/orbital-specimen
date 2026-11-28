import { useId } from 'react';

export default function StaticProbe({ compact = false }) {
  const titleId = useId();

  return (
    <svg
      className={`static-probe${compact ? ' static-probe--compact' : ''}`}
      viewBox="0 0 360 250"
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>微型轨道探测器的静态结构示意</title>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="180" cy="133" rx="148" ry="72" stroke="#2E6F7E" strokeWidth="1" strokeDasharray="3 8" />
        <path d="M35 133h42m206 0h42" stroke="#667085" />
        <g stroke="#8c98a8" strokeWidth="2">
          <rect x="72" y="92" width="48" height="82" rx="2" fill="#173C55" />
          <rect x="240" y="92" width="48" height="82" rx="2" fill="#173C55" />
          <path d="M84 92v82m12-82v82m12-82v82m12-82v82M252 92v82m12-82v82m12-82v82m12-82v82M72 133h48m120 0h48" />
        </g>
        <rect x="137" y="88" width="86" height="90" rx="9" fill="#DED9C9" stroke="#F3F0E8" strokeWidth="2" />
        <rect x="148" y="101" width="64" height="59" rx="5" fill="#10182B" />
        <circle cx="193" cy="125" r="12" fill="#2E6F7E" stroke="#9AD4DC" />
        <path d="M159 151h16m7 0h8" stroke="#F06432" strokeWidth="4" />
        <path d="M180 88V67" stroke="#8c98a8" strokeWidth="3" />
        <path d="M157 50c2 20 12 29 23 29s21-9 23-29" fill="#DED9C9" stroke="#F3F0E8" strokeWidth="2" />
        <path d="m180 48 1 24" stroke="#F06432" strokeWidth="2" />
        <path d="M158 178v13m44-13v13" stroke="#F06432" strokeWidth="5" />
        <path d="m153 190 5 11 5-11m34 0 5 11 5-11" stroke="#8c98a8" strokeWidth="2" />
        <circle cx="314" cy="83" r="4" fill="#F06432" stroke="none" />
      </g>
    </svg>
  );
}
