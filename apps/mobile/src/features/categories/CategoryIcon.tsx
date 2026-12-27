import {
  Banknote,
  Bus,
  CarFront,
  Coins,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  KeyRound,
  Laptop,
  Layers,
  Pill,
  ShoppingBag,
  ShoppingCart,
  Ticket,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { colors } from '../../theme/colors';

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
  switch (icon) {
    case 'utensils':
      return <Utensils size={size} color={color} strokeWidth={strokeWidth} />;
    case 'bus':
      return <Bus size={size} color={color} strokeWidth={strokeWidth} />;
    case 'car':
      return <CarFront size={size} color={color} strokeWidth={strokeWidth} />;
    case 'pill':
      return <Pill size={size} color={color} strokeWidth={strokeWidth} />;
    case 'heart-pulse':
      return <HeartPulse size={size} color={color} strokeWidth={strokeWidth} />;
    case 'shopping-bag':
      return <ShoppingBag size={size} color={color} strokeWidth={strokeWidth} />;
    case 'shopping-cart':
      return <ShoppingCart size={size} color={color} strokeWidth={strokeWidth} />;
    case 'home':
      return <House size={size} color={color} strokeWidth={strokeWidth} />;
    case 'key-round':
      return <KeyRound size={size} color={color} strokeWidth={strokeWidth} />;
    case 'gift':
      return <Gift size={size} color={color} strokeWidth={strokeWidth} />;
    case 'coins':
      return <Coins size={size} color={color} strokeWidth={strokeWidth} />;
    case 'banknote':
      return <Banknote size={size} color={color} strokeWidth={strokeWidth} />;
    case 'ticket':
      return <Ticket size={size} color={color} strokeWidth={strokeWidth} />;
    case 'film':
      return <Film size={size} color={color} strokeWidth={strokeWidth} />;
    case 'zap':
      return <Zap size={size} color={color} strokeWidth={strokeWidth} />;
    case 'graduation-cap':
      return <GraduationCap size={size} color={color} strokeWidth={strokeWidth} />;
    case 'laptop':
      return <Laptop size={size} color={color} strokeWidth={strokeWidth} />;
    case 'trending-up':
      return <TrendingUp size={size} color={color} strokeWidth={strokeWidth} />;
    case 'wallet':
      return <Wallet size={size} color={color} strokeWidth={strokeWidth} />;
    case 'layers':
    default:
      return <Layers size={size} color={color} strokeWidth={strokeWidth} />;
  }
}
