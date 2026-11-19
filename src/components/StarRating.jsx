// src/components/StarRating.jsx
import React, { useState } from 'react';
import { Star } from 'lucide-react';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent'
};

export const StarRating = ({
  value = 0,
  onChange,
  readOnly = false,
  size = 28,
  showLabel = true,
  className = ''
}) => {
  const [hoverValue, setHoverValue] = useState(0);

  const displayValue = hoverValue || value;

  const handleClick = (rating) => {
    if (readOnly) return;
    if (onChange) {
      onChange(rating);
    }
  };

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = star <= displayValue;
          return (
            <button
              key={star}
              type="button"
              disabled={readOnly}
              onClick={() => handleClick(star)}
              onMouseEnter={() => !readOnly && setHoverValue(star)}
              onMouseLeave={() => !readOnly && setHoverValue(0)}
              className={`transition-all duration-150 transform ${
                readOnly
                  ? 'cursor-default'
                  : 'cursor-pointer hover:scale-125 focus:outline-none active:scale-95'
              }`}
              aria-label={`${star} Star${star > 1 ? 's' : ''}`}
            >
              <Star
                size={size}
                className={`transition-colors duration-150 ${
                  isFilled
                    ? 'fill-amber-400 text-amber-400 drop-shadow-[0_2px_6px_rgba(251,191,36,0.5)]'
                    : 'text-gray-300 dark:text-gray-600 hover:text-amber-300'
                }`}
              />
            </button>
          );
        })}

        {readOnly && typeof value === 'number' && (
          <span className="ml-2 text-sm font-bold text-gray-700 dark:text-gray-300">
            {value.toFixed(1)} / 5
          </span>
        )}
      </div>

      {showLabel && !readOnly && (
        <div className="h-5">
          {displayValue > 0 ? (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 transition-all duration-200">
              {displayValue} Star{displayValue > 1 ? 's' : ''} — {RATING_LABELS[displayValue]}
            </span>
          ) : (
            <span className="text-xs text-gray-400 italic">
              Tap a star to rate
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default StarRating;
