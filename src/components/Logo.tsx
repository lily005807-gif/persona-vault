"use client";

/**
 * Persona Vault — 双层叠影 Logo
 * 两个半透明面具轮廓叠放，前层蓝色，后层灰色，暗示「分身」概念
 * 每个实例使用唯一 uid 避免 SVG gradient ID 冲突
 */

export function Logo({ size = 36, className = "" }: { size?: number; className?: string }) {
  const uid = "lg1";
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#0066FF" />
        </linearGradient>
        <filter id={`${uid}-sh`}>
          <feDropShadow dx="0" dy="2" stdDeviation="1.5" floodColor="#0066FF" floodOpacity="0.3" />
        </filter>
      </defs>

      {/* 后层面具 — 灰色偏移 */}
      <g transform="translate(4,3)" opacity="0.38">
        <path d="M12 2C7.03 2 3 6.03 3 11v3.5c0 .83.67 1.5 1.5 1.5H5c.55 0 1-.45 1-1V11c0-3.31 2.69-6 6-6s6 2.69 6 6v4c0 .55.45 1 1 1h.5c.83 0 1.5-.67 1.5-1.5V11C21 6.03 16.97 2 12 2z" fill="#94A3B8"/>
        <rect x="4" y="14" width="4" height="2.5" rx="1.25" fill="#94A3B8"/>
        <rect x="16" y="14" width="4" height="2.5" rx="1.25" fill="#94A3B8"/>
        <path d="M8 20c0 1.66 1.79 3 4 3s4-1.34 4-3" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round"/>
      </g>

      {/* 前层面具 — 蓝色渐变 */}
      <g filter={`url(#${uid}-sh)`}>
        <path d="M12 2C7.03 2 3 6.03 3 11v3.5c0 .83.67 1.5 1.5 1.5H5c.55 0 1-.45 1-1V11c0-3.31 2.69-6 6-6s6 2.69 6 6v4c0 .55.45 1 1 1h.5c.83 0 1.5-.67 1.5-1.5V11C21 6.03 16.97 2 12 2z" fill={`url(#${uid}-g)`}/>
        <rect x="4" y="14" width="4" height="2.5" rx="1.25" fill={`url(#${uid}-g)`}/>
        <rect x="16" y="14" width="4" height="2.5" rx="1.25" fill={`url(#${uid}-g)`}/>
        <path d="M8 20c0 1.66 1.79 3 4 3s4-1.34 4-3" stroke="#60A5FA" strokeWidth="1.2" strokeLinecap="round"/>
      </g>
    </svg>
  );
}

/** App Icon 版本：带圆角背景，用于登录页 / Splash */
export function LogoIcon({ size = 64 }: { size?: number }) {
  const uid = "lgi";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#0066FF" />
        </linearGradient>
        <filter id={`${uid}-sh`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0066FF" floodOpacity="0.28" />
        </filter>
      </defs>

      {/* 背景圆角方块 */}
      <rect width="64" height="64" rx="16" fill="#EFF6FF"/>

      {/* 后层面具 — 灰色，居中偏右偏下 */}
      <g transform="translate(15,13) scale(1.8)" opacity="0.35">
        <path d="M12 2C7.03 2 3 6.03 3 11v3.5c0 .83.67 1.5 1.5 1.5H5c.55 0 1-.45 1-1V11c0-3.31 2.69-6 6-6s6 2.69 6 6v4c0 .55.45 1 1 1h.5c.83 0 1.5-.67 1.5-1.5V11C21 6.03 16.97 2 12 2z" fill="#94A3B8"/>
        <rect x="4" y="14" width="4" height="2.5" rx="1.25" fill="#94A3B8"/>
        <rect x="16" y="14" width="4" height="2.5" rx="1.25" fill="#94A3B8"/>
        <path d="M8 20c0 1.66 1.79 3 4 3s4-1.34 4-3" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round"/>
      </g>

      {/* 前层面具 — 蓝色，居中偏左偏上 */}
      <g transform="translate(8,8) scale(1.8)" filter={`url(#${uid}-sh)`}>
        <path d="M12 2C7.03 2 3 6.03 3 11v3.5c0 .83.67 1.5 1.5 1.5H5c.55 0 1-.45 1-1V11c0-3.31 2.69-6 6-6s6 2.69 6 6v4c0 .55.45 1 1 1h.5c.83 0 1.5-.67 1.5-1.5V11C21 6.03 16.97 2 12 2z" fill={`url(#${uid}-g)`}/>
        <rect x="4" y="14" width="4" height="2.5" rx="1.25" fill={`url(#${uid}-g)`}/>
        <rect x="16" y="14" width="4" height="2.5" rx="1.25" fill={`url(#${uid}-g)`}/>
        <path d="M8 20c0 1.66 1.79 3 4 3s4-1.34 4-3" stroke="#60A5FA" strokeWidth="1.2" strokeLinecap="round"/>
      </g>
    </svg>
  );
}
