import React, { useMemo } from 'react';
import katex from 'katex';

export interface MathLabelProps {
  math?: string;
  fallback?: string;
  displayMode?: boolean;
  className?: string;
}

export const MathLabel: React.FC<MathLabelProps> = ({
  math,
  fallback,
  displayMode = false,
  className = '',
}) => {
  const html = useMemo(() => {
    if (!math) return fallback ?? '';
    try {
      return katex.renderToString(math, {
        throwOnError: false,
        displayMode: !!displayMode,
      });
    } catch {
      return fallback ?? math;
    }
  }, [math, fallback, displayMode]);

  return (
    <span
      className={`inline-block ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
