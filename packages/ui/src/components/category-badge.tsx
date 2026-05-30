import * as React from 'react';
import { Badge } from './badge';

export interface CategoryBadgeProps {
  category: string;
  icon?: React.ReactNode;
}

export function CategoryBadge({ category, icon }: CategoryBadgeProps): React.ReactElement {
  return (
    <Badge variant="primary" className="text-xs">
      {icon ? <span className="shrink-0">{icon}</span> : null}
      {category}
    </Badge>
  );
}
