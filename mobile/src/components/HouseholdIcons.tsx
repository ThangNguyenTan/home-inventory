import React from "react";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import type { IconId } from "../domain/types";

interface IconSizeProps {
  size?: number;
  color?: string;
}

export function HouseholdIcon({
  icon,
  size = 38,
}: {
  icon: IconId;
  size?: number;
}) {
  switch (icon) {
    case "toothpaste":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={13} y={5} width={14} height={5} rx={2} fill="#D4C9BC" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M12 10h16l-2.5 21.5a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8L12 10Z" fill="#EBF5EE" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M15.2 21.5c2.2-1.8 7.4-1.8 9.6 0" stroke="#2B8A52" strokeWidth={2.2} strokeLinecap="round" />
          <Rect x={14} y={33.3} width={12} height={2.4} rx={1.2} fill="#2B8A52" />
        </Svg>
      );
    case "tissues":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Path d="M14 17c1-6 4.5-10 6.5-10 1.8 0 2.2 3.2 4 3.2 1.5 0 2-2.2 3.2-2.2 1.5 0 1.5 4.2 1.3 9" fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Rect x={6} y={17} width={28} height={16} rx={4} fill="#F9EBE4" stroke="#231F1C" strokeWidth={1.8} />
          <Ellipse cx={20} cy={21} rx={7} ry={2.2} fill="#E9E2D8" stroke="#231F1C" strokeWidth={1.4} />
          <Path d="M10 28h20" stroke="#C85A32" strokeWidth={1.8} strokeLinecap="round" opacity={0.6} />
        </Svg>
      );
    case "napkins":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={8} y={12} width={22} height={19} rx={2.5} fill="#F9EBE4" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M11 9h20a2 2 0 0 1 2 2v17" stroke="#231F1C" strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M12 22h14M12 26h10" stroke="#C85A32" strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      );
    case "toothbrush":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Path d="M9 32 25 14" stroke="#C85A32" strokeWidth={4.5} strokeLinecap="round" />
          <Path d="M9 32 25 14" stroke="#231F1C" strokeWidth={1.6} strokeLinecap="round" opacity={0.25} />
          <Path d="M23.5 11.5 28 7l5 5-4.5 4.5-5-5Z" fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M26 9.5l3.5 3.5" stroke="#2B8A52" strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "toilet-paper":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Path d="M12 12v19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V12" fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.8} />
          <Ellipse cx={20} cy={12} rx={8} ry={4.5} fill="#FBF8F3" stroke="#231F1C" strokeWidth={1.8} />
          <Ellipse cx={20} cy={12} rx={3} ry={1.6} fill="#D4C9BC" stroke="#231F1C" strokeWidth={1.4} />
          <Path d="M28 21h4a2 2 0 0 1 2 2v10H24" fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M15 24h10" stroke="#D4C9BC" strokeWidth={1.5} strokeLinecap="round" strokeDasharray="2 2.5" />
        </Svg>
      );
    case "hand-soap":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Path d="M20 7v6M15 7h8.5a2 2 0 0 1 2 2v1" stroke="#231F1C" strokeWidth={2} strokeLinecap="round" />
          <Rect x={16} y={12} width={8} height={4} rx={1.5} fill="#D4C9BC" stroke="#231F1C" strokeWidth={1.8} />
          <Rect x={11} y={16} width={18} height={17} rx={6} fill="#EBF5EE" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M15 25c2.5-2 7.5-2 10 0" stroke="#2B8A52" strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "dish-soap":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={16.5} y={6} width={7} height={4.5} rx={1.5} fill="#C85A32" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M15 10.5h10l3 6.5V31a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V17l3-6.5Z" fill="#FFF5E0" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Circle cx={17.5} cy={23} r={2.2} fill="#FFFFFF" stroke="#D98212" strokeWidth={1.5} />
          <Circle cx={22.5} cy={26.5} r={1.6} fill="#FFFFFF" stroke="#D98212" strokeWidth={1.4} />
        </Svg>
      );
    case "shampoo":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={15.5} y={6} width={9} height={5} rx={2} fill="#D4C9BC" stroke="#231F1C" strokeWidth={1.8} />
          <Rect x={12} y={11} width={16} height={23} rx={6} fill="#F9EBE4" stroke="#231F1C" strokeWidth={1.8} />
          <Rect x={15} y={18} width={10} height={8} rx={2} fill="#FFFFFF" stroke="#C85A32" strokeWidth={1.6} />
        </Svg>
      );
    case "laundry":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={14} y={6} width={8} height={4.5} rx={1.5} fill="#C85A32" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M10 14a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V14Z" fill="#EBF5EE" stroke="#231F1C" strokeWidth={1.8} />
          <Rect x={23} y={14} width={4} height={7} rx={2} fill="#FBF8F3" stroke="#231F1C" strokeWidth={1.5} />
          <Circle cx={17.5} cy={24} r={4} fill="#FFFFFF" stroke="#2B8A52" strokeWidth={1.8} />
        </Svg>
      );
    case "trash-bags":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Path d="M15 9h10l-2 4h-6l-2-4Z" fill="#D4C9BC" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M17 13c-5 2-8 7-8 14 0 4 2.5 6 6 6h10c3.5 0 6-2 6-6 0-7-3-12-8-14h-6Z" fill="#E9E2D8" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M15 19c1.5 2 8.5 2 10 0" stroke="#6B6259" strokeWidth={1.6} strokeLinecap="round" />
        </Svg>
      );
    case "paper-towels":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Path d="M11 10v22a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V10" fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.8} />
          <Ellipse cx={18.5} cy={10} rx={7.5} ry={3.5} fill="#FBF8F3" stroke="#231F1C" strokeWidth={1.8} />
          <Ellipse cx={18.5} cy={10} rx={2.6} ry={1.3} fill="#D4C9BC" stroke="#231F1C" strokeWidth={1.4} />
          <Path d="M26 16h6v15h-6" fill="#F9EBE4" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M15 21h7M15 26h7" stroke="#D4C9BC" strokeWidth={1.5} strokeLinecap="round" strokeDasharray="2 2.5" />
        </Svg>
      );
    case "sponge":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={7} y={13} width={26} height={16} rx={5} fill="#FFF5E0" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M7 22h26v2a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5v-2Z" fill="#D98212" stroke="#231F1C" strokeWidth={1.8} />
          <Circle cx={14} cy={17.5} r={1.4} fill="#D98212" />
          <Circle cx={21} cy={18.2} r={1.2} fill="#D98212" />
          <Circle cx={26.5} cy={16.8} r={1.5} fill="#D98212" />
        </Svg>
      );
    case "mouthwash":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={15.5} y={5.5} width={9} height={5} rx={2} fill="#2B8A52" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M16 10.5h8l4 6v14.5a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V16.5l4-6Z" fill="#EBF5EE" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M13 24h14" stroke="#2B8A52" strokeWidth={2} opacity={0.7} />
        </Svg>
      );
    case "cotton-swabs":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={10} y={16} width={20} height={17} rx={3.5} fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M16 16V9M20 16V8M24 16V10" stroke="#D4C9BC" strokeWidth={2} strokeLinecap="round" />
          <Circle cx={16} cy={8.5} r={2.2} fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.6} />
          <Circle cx={20} cy={7.5} r={2.2} fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.6} />
          <Circle cx={24} cy={9.5} r={2.2} fill="#FFFFFF" stroke="#231F1C" strokeWidth={1.6} />
          <Path d="M14 25h12" stroke="#F0CF85" strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      );
    case "batteries":
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Rect x={16} y={6} width={8} height={3.5} rx={1} fill="#D4C9BC" stroke="#231F1C" strokeWidth={1.8} />
          <Rect x={12} y={9.5} width={16} height={24} rx={3.5} fill="#FFF5E0" stroke="#231F1C" strokeWidth={1.8} />
          <Path d="M12 19h16v11a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 12 30V19Z" fill="#231F1C" />
          <Path d="M20 12.5v3.5M18.2 14.25h3.6" stroke="#C85A32" strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case "box":
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
          <Path d="M9 14.5 20 9l11 5.5v13L20 33 9 27.5v-13Z" fill="#F9EBE4" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M9 14.5 20 20l11-5.5M20 20v13" stroke="#231F1C" strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M14.5 11.75 25.5 17.25" stroke="#C85A32" strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );
  }
}

export function HomeNavIcon({ size = 21, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3.5 10.5 12 3.5l8.5 7v9a1.5 1.5 0 0 1-1.5 1.5h-14a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M9.5 21v-6h5v6" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

export function BasketNavIcon({ size = 21, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4.5 10h15l-1.4 8.6a2 2 0 0 1-2 1.7H7.9a2 2 0 0 1-2-1.7L4.5 10Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M8.5 10 11 4.5M15.5 10 13 4.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M9.5 14v3M14.5 14v3" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function ShareIcon({ size = 18, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={4} y={4} width={6} height={6} rx={1.2} stroke={color} strokeWidth={2} />
      <Rect x={14} y={4} width={6} height={6} rx={1.2} stroke={color} strokeWidth={2} />
      <Rect x={4} y={14} width={6} height={6} rx={1.2} stroke={color} strokeWidth={2} />
      <Path d="M14 14h2.5v2.5M17.5 17.5H20V20M14 19.5h1.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SlidersIcon({ size = 18, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 7h10M18 7h2M4 17h3M11 17h9" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={16} cy={7} r={2.2} stroke={color} strokeWidth={2} />
      <Circle cx={9} cy={17} r={2.2} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export function PlusIcon({ size = 20, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

export function MinusIcon({ size = 20, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M5 12h14" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

export function CheckIcon({ size = 18, color = "#FFFFFF" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="m5 12.5 4.5 4.5L19 7.5" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function CloseIcon({ size = 20, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M6 6l12 12M18 6 6 18" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function CameraIcon({ size = 18, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 8.5a2 2 0 0 1 2-2h2.2l1.4-2h4.8l1.4 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={12} cy={13} r={3.2} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export function TrashIcon({ size = 18, color = "#9B251B" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M5 7h14M9.5 7V5h5v2M7.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function CopyIcon({ size = 18, color = "#FFFFFF" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={9} y={9} width={11} height={11} rx={2} stroke={color} strokeWidth={2} />
      <Path d="M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function EditIcon({ size = 16, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="m14.5 5.5 4 4L9 19H5v-4l9.5-9.5Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

export function SunIcon({ size = 17, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={4.2} stroke={color} strokeWidth={1.8} />
      <Path
        d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function MoonIcon({ size = 17, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20.2 14.5A8.5 8.5 0 1 1 9.5 3.8a6.8 6.8 0 0 0 10.7 10.7Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SearchIcon({ size = 17, color = "#231F1C" }: IconSizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={6.5} stroke={color} strokeWidth={2} />
      <Path d="m16 16 4.2 4.2" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}
