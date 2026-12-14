/**
 * HAKI Brand Mark — 3D-Lite Machined Chamfer H Monogram (C1)
 *
 * Vector SVG component matching `mobile/assets/icon.png` for crisp rendering
 * across cold-boot reveal, home header, onboarding, and exported training posters.
 */

import React, { useId } from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
  Ellipse,
} from 'react-native-svg';

export interface HakiBrandMarkProps {
  /** Rendered width and height in dp (default 24). */
  readonly size?: number;
  /** Whether to include the dark machined squircle housing (default true). */
  readonly framed?: boolean;
}

export function HakiBrandMark({
  size = 24,
  framed = true,
}: HakiBrandMarkProps): React.ReactElement {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bgId = `hakiBg_${uid}`;
  const rimId = `hakiRim_${uid}`;
  const tiSideId = `hakiTiSide_${uid}`;
  const tiFaceId = `hakiTiFace_${uid}`;
  const cuId = `hakiCu_${uid}`;
  const sageId = `hakiSage_${uid}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" accessibilityLabel="HAKI mark">
      <Defs>
        <RadialGradient id={bgId} cx="50%" cy="42%" r="68%">
          <Stop offset="0%" stopColor="#222631" />
          <Stop offset="55%" stopColor="#14171E" />
          <Stop offset="100%" stopColor="#0B0C0F" />
        </RadialGradient>
        <LinearGradient id={rimId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#4A5164" stopOpacity={0.7} />
          <Stop offset="40%" stopColor="#2A2E39" stopOpacity={0.5} />
          <Stop offset="100%" stopColor="#171920" stopOpacity={0.8} />
        </LinearGradient>
        <LinearGradient id={tiSideId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#A8A194" />
          <Stop offset="100%" stopColor="#6B665D" />
        </LinearGradient>
        <LinearGradient id={tiFaceId} x1="0%" y1="0%" x2="25%" y2="100%">
          <Stop offset="0%" stopColor="#FDFCF9" />
          <Stop offset="52%" stopColor="#EAE4D8" />
          <Stop offset="100%" stopColor="#C8C1B4" />
        </LinearGradient>
        <LinearGradient id={cuId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#F7CCA8" />
          <Stop offset="22%" stopColor="#E39B68" />
          <Stop offset="58%" stopColor="#D48754" />
          <Stop offset="88%" stopColor="#8C4B23" />
          <Stop offset="100%" stopColor="#613214" />
        </LinearGradient>
        <LinearGradient id={sageId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#8AC9A4" />
          <Stop offset="28%" stopColor="#68A380" />
          <Stop offset="68%" stopColor="#4E8063" />
          <Stop offset="100%" stopColor="#31523E" />
        </LinearGradient>
      </Defs>

      {framed ? (
        <>
          <Rect x={12} y={12} width={232} height={232} rx={54} fill={`url(#${bgId})`} />
          <Rect
            x={13}
            y={13}
            width={230}
            height={230}
            rx={53}
            fill="none"
            stroke={`url(#${rimId})`}
            strokeWidth={2}
          />
        </>
      ) : null}

      {/* Soft Ambient Occlusion Shadows */}
      <Ellipse cx={75} cy={210} rx={26} ry={7} fill="#030406" opacity={0.8} />
      <Ellipse cx={181} cy={210} rx={26} ry={7} fill="#030406" opacity={0.8} />
      <Rect x={55} y={57} width={44} height={154} rx={13} fill="#040507" opacity={0.55} />
      <Rect x={159} y={57} width={44} height={154} rx={13} fill="#040507" opacity={0.55} />

      {/* Left Machined Titanium Pillar */}
      <Rect x={52} y={50} width={44} height={156} rx={12} fill={`url(#${tiSideId})`} />
      <Rect x={52} y={48} width={42} height={152} rx={11} fill={`url(#${tiFaceId})`} />
      <Rect
        x={54}
        y={50}
        width={38}
        height={148}
        rx={9}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.72}
        strokeWidth={1.5}
      />
      <Rect x={69} y={66} width={8} height={116} rx={4} fill="#B8B1A4" opacity={0.45} />
      <Rect x={70} y={67} width={6} height={114} rx={3} fill="#DDD7CA" opacity={0.7} />

      {/* Right Machined Titanium Pillar */}
      <Rect x={160} y={50} width={44} height={156} rx={12} fill={`url(#${tiSideId})`} />
      <Rect x={160} y={48} width={42} height={152} rx={11} fill={`url(#${tiFaceId})`} />
      <Rect
        x={162}
        y={50}
        width={38}
        height={148}
        rx={9}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.72}
        strokeWidth={1.5}
      />
      <Rect x={177} y={66} width={8} height={116} rx={4} fill="#B8B1A4" opacity={0.45} />
      <Rect x={178} y={67} width={6} height={114} rx={3} fill="#DDD7CA" opacity={0.7} />

      {/* Crossbar cast shadow onto pillars */}
      <Rect x={92} y={106} width={8} height={48} rx={2} fill="#0B0C0F" opacity={0.28} />
      <Rect x={156} y={106} width={8} height={48} rx={2} fill="#0B0C0F" opacity={0.28} />

      {/* Cylindrical Anodized Copper Sleeve */}
      <Rect x={94} y={112} width={68} height={32} rx={3} fill={`url(#${cuId})`} />
      <Rect x={96} y={115} width={64} height={4} rx={2} fill="#FBE0C9" opacity={0.65} />
      <Rect x={126} y={112} width={4} height={32} fill="#7D411D" opacity={0.45} />
      <Rect x={127} y={112} width={2} height={32} fill="#F7CCA8" opacity={0.35} />

      {/* Chamfered Mineral Sage Lock Collars */}
      <Rect x={88} y={103} width={16} height={50} rx={5} fill="#2A4736" />
      <Rect x={88} y={102} width={15} height={48} rx={5} fill={`url(#${sageId})`} />
      <Rect
        x={90}
        y={104}
        width={11}
        height={44}
        rx={3.5}
        fill="none"
        stroke="#B7E4C9"
        strokeOpacity={0.45}
        strokeWidth={1}
      />

      <Rect x={152} y={103} width={16} height={50} rx={5} fill="#2A4736" />
      <Rect x={152} y={102} width={15} height={48} rx={5} fill={`url(#${sageId})`} />
      <Rect
        x={154}
        y={104}
        width={11}
        height={44}
        rx={3.5}
        fill="none"
        stroke="#B7E4C9"
        strokeOpacity={0.45}
        strokeWidth={1}
      />
    </Svg>
  );
}
