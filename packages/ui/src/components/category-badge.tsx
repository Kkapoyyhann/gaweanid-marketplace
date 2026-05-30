import * as React from 'react';

import { Badge } from './badge';

export interface CategoryBadgeProps {
  /** Category display name, passed via props (no hard-coded text). */
  category: string;
  className?: string;
}

export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  return (
    <Badge variant="secondary" className={className} data-testid="category-badge">
      {category}
    </Badge>
  );
}
