export { BadgeComponent } from './badge/badge.component';
export type { BadgeVariant, BadgePosition } from './badge/badge.component';

export { ProgressBarComponent } from './progress-bar/progress-bar.component';
export type { ProgressVariant } from './progress-bar/progress-bar.component';

export { SkeletonComponent } from './skeleton/skeleton.component';
export type { SkeletonShape } from './skeleton/skeleton.component';

export { NotificationService, NotificationContainerComponent } from './notification/notification.service';
export type {
  NotificationOptions,
  NotificationItem,
  NotificationType,
  NotificationPosition,
} from './notification/notification.service';

export { AlertComponent } from './alert/alert.component';
export type { AlertVariant } from './alert/alert.component';

export { StatCardComponent } from './stat-card/stat-card.component';
export type { StatCardVariant } from './stat-card/stat-card.component';

// Avatar — single avatar and avatar group with auto-initials and status indicators
export { AvatarComponent, AvatarGroupComponent } from './avatar/avatar.component';
export type { AvatarSize, AvatarShape, AvatarStatus, AvatarItem } from './avatar/avatar.component';

// Countdown — animated countdown card and circular timer component
export { CountdownComponent } from './countdown/countdown.component';
export type { CountdownVariant } from './countdown/countdown.component';

// Empty State Placeholder
export { EmptyStateComponent } from './empty-state/empty-state.component';

// Interactive Feature Tour / Spotlight
export { TourService } from './tour/tour.service';
export type { TourStep, TourPlacement } from './tour/tour.service';
export { TourOverlayComponent } from './tour/tour-overlay.component';
export type { TourSpotlightRect } from './tour/tour-overlay.component';

// Utilities
export { CopyButtonComponent } from './copy-button/copy-button.component';
export { LoadingOverlayDirective } from './loading-overlay/loading-overlay.directive';
