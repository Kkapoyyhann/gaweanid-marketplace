/**
 * @gaweanid/ui — shared component library (Shadcn-style + GaweanID theme).
 */
export * from './lib/utils';

// Primitives
export { Button, buttonVariants, type ButtonProps } from './components/button';
export { Input, type InputProps } from './components/input';
export { Textarea, type TextareaProps } from './components/textarea';
export { Switch, type SwitchProps } from './components/switch';
export { AlertDialog, type AlertDialogProps } from './components/dialog';
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from './components/card';
export { Badge, badgeVariants, type BadgeProps } from './components/badge';
export { Avatar, type AvatarProps } from './components/avatar';

// GaweanID-specific
export { RatingStars, type RatingStarsProps } from './components/rating-stars';
export { RatingSummary, type RatingSummaryProps } from './components/rating-summary';
export { StarRating, type StarRatingProps } from './components/star-rating';
export { ReviewBadge, type ReviewBadgeProps } from './components/review-badge';
export { CategoryBadge, type CategoryBadgeProps } from './components/category-badge';
export {
  StatusBadge,
  type StatusBadgeProps,
  type JobStatusValue,
} from './components/status-badge';
export { PriceDisplay, type PriceDisplayProps } from './components/price-display';
export { DistanceBadge, type DistanceBadgeProps } from './components/distance-badge';
export { LocationPicker, type LocationPickerProps } from './components/location-picker';
export {
  UrgencyBadge,
  type UrgencyBadgeProps,
  type UrgencyValue,
} from './components/urgency-badge';
export { JobCard, type JobCardProps, type JobCardJob } from './components/job-card';

// Chat
export { ChatBubble, type ChatBubbleProps } from './chat/ChatBubble';
export { ConversationCard, type ConversationCardProps } from './chat/ConversationCard';
export { TypingIndicator, type TypingIndicatorProps } from './chat/TypingIndicator';
export { ChatInput, type ChatInputProps } from './chat/ChatInput';
