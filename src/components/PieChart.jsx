// src/components/PieChart.jsx
import React, { useState } from 'react';

/**
 * Reusable SVG Pie / Donut Chart component with zero external dependencies.
 * 100% React 19 and Tailwind v4 compatible.
 * 
 * @param {Array} data - Array of { label: string, value: number, color: string }
 * @param {number} size - Diameter in pixels (default: 220)
 * @param {number} strokeWidth - For donut hole effect (0 = full pie, >0 = donut)
 * @param {boolean} showLegend - Whether to display side/bottom legend
 * @param {string} centerText - Text in center of donut (optional)
 * @param {string} centerSubtext - Subtitle text in center of donut (optional)
 */
export const PieChart = ({
  data = [],
  size = 200,
  strokeWidth = 36,
  showLegend = true,
  legendLayout = 'horizontal', // 'horizontal' | 'vertical'
  centerText,
  centerSubtext,
  emptyMessage = "No responses yet"
}) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-gray-400">
        <div 
          className="rounded-full border-4 border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center mb-3"
          style={{ width: size * 0.75, height: size * 0.75 }}
        >
          <span className="text-xs text-gray-400 font-medium">{emptyMessage}</span>
        </div>
      </div>
    );
  }

  const radius = size / 2;
  const innerRadius = Math.max(0, radius - strokeWidth);
  const center = radius;

  // Polar to Cartesian coordinate converter
  const polarToCartesian = (cx, cy, r, angleInDegrees) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: cx + r * Math.cos(angleInRadians),
      y: cy + r * Math.sin(angleInRadians)
    };
  };

  // Build SVG path for an annular sector (pie slice or donut ring)
  const describeArc = (cx, cy, r, ir, startAngle, endAngle) => {
    // Clamp full circles to avoid 360-degree SVG arc collapse
    const delta = endAngle - startAngle;
    const effectiveEnd = delta >= 359.99 ? startAngle + 359.99 : endAngle;

    const outerStart = polarToCartesian(cx, cy, r, effectiveEnd);
    const outerEnd = polarToCartesian(cx, cy, r, startAngle);
    const largeArcFlag = effectiveEnd - startAngle <= 180 ? '0' : '1';

    if (ir <= 0) {
      // Full pie slice
      return [
        `M ${outerStart.x} ${outerStart.y}`,
        `A ${r} ${r} 0 ${largeArcFlag} 0 ${outerEnd.x} ${outerEnd.y}`,
        `L ${cx} ${cy}`,
        'Z'
      ].join(' ');
    }

    // Donut slice
    const innerStart = polarToCartesian(cx, cy, ir, startAngle);
    const innerEnd = polarToCartesian(cx, cy, ir, effectiveEnd);

    return [
      `M ${outerStart.x} ${outerStart.y}`,
      `A ${r} ${r} 0 ${largeArcFlag} 0 ${outerEnd.x} ${outerEnd.y}`,
      `L ${innerStart.x} ${innerStart.y}`,
      `A ${ir} ${ir} 0 ${largeArcFlag} 1 ${innerEnd.x} ${innerEnd.y}`,
      'Z'
    ].join(' ');
  };

  let cumulativeAngle = 0;
  const slices = data.map((item, index) => {
    const value = Number(item.value) || 0;
    const percentage = total > 0 ? (value / total) * 100 : 0;
    const angle = total > 0 ? (value / total) * 360 : 0;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + angle;
    cumulativeAngle = endAngle;

    const path = value > 0 ? describeArc(center, center, radius - 4, innerRadius, startAngle, endAngle) : '';

    return {
      ...item,
      percentage: percentage.toFixed(1),
      startAngle,
      endAngle,
      path,
      index
    };
  });

  const activeSlice = hoveredIndex !== null ? slices[hoveredIndex] : null;

  return (
    <div className="flex flex-col items-center">
      {/* Chart container */}
      <div className="relative inline-block" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="transition-transform duration-300"
        >
          {slices.map((slice) => {
            if (!slice.path) return null;
            const isHovered = hoveredIndex === slice.index;
            return (
              <path
                key={slice.index}
                d={slice.path}
                fill={slice.color}
                className="cursor-pointer transition-all duration-200"
                style={{
                  filter: isHovered ? 'brightness(1.15) drop-shadow(0 4px 6px rgba(0,0,0,0.15))' : 'none',
                  transform: isHovered ? 'scale(1.03)' : 'scale(1)',
                  transformOrigin: `${center}px ${center}px`
                }}
                onMouseEnter={() => setHoveredIndex(slice.index)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            );
          })}
        </svg>

        {/* Center label for donut mode */}
        {strokeWidth > 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
            {activeSlice ? (
              <div className="animate-fadeIn">
                <span className="text-xl font-bold text-gray-800 dark:text-white block">
                  {activeSlice.percentage}%
                </span>
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 block truncate max-w-[80px]">
                  {activeSlice.value} votes
                </span>
              </div>
            ) : centerText ? (
              <div>
                <span className="text-xl font-bold text-gray-800 dark:text-white block">
                  {centerText}
                </span>
                {centerSubtext && (
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 block">
                    {centerSubtext}
                  </span>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Legend */}
      {showLegend && (
        <div className={`mt-4 w-full ${legendLayout === 'vertical' ? 'flex flex-col space-y-1.5' : 'flex flex-wrap items-center justify-center gap-3'}`}>
          {slices.map((slice) => (
            <div
              key={slice.index}
              onMouseEnter={() => setHoveredIndex(slice.index)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`flex items-center gap-2 cursor-pointer px-2 py-1 rounded-lg transition-colors ${
                hoveredIndex === slice.index ? 'bg-blue-50 dark:bg-blue-900/20' : ''
              }`}
            >
              <span
                className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                style={{ backgroundColor: slice.color }}
              />
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                {slice.label}
              </span>
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 ml-auto">
                {slice.percentage}% ({slice.value})
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PieChart;
