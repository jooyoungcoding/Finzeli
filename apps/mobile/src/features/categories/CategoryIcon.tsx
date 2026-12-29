import { colors } from '../../theme/colors';
import { resolveLucideIcon } from './utils/lucide-icons';

interface CategoryIconProps {
  readonly icon: string;
  readonly size?: number;
  readonly color?: string;
  readonly strokeWidth?: number;
}

export function CategoryIcon({
  icon,
  size = 34,
  color = colors.white,
  strokeWidth = 1.8,
}: CategoryIconProps) {
  const IconComponent = resolveLucideIcon(icon);
  return <IconComponent size={size} color={color} strokeWidth={strokeWidth} />;
}
