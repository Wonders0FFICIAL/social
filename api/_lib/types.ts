// Shared shape of a profile. The client mirrors these in src/social/types.ts.

export type LinkVariant = 'button' | 'card' | 'featured';
export type Align = 'left' | 'center';
export type Place = 'left' | 'center' | 'right';
export type Size = 'sm' | 'md' | 'lg';
export type Radius = 'none' | 'sm' | 'md' | 'lg';
export type TextSize = 'sm' | 'md' | 'lg' | 'xl';

/** One social icon's own look; anything missing follows the row. */
export interface SocialStyle {
  look?: 'filled' | 'outline' | 'plain';
  shape?: 'circle' | 'rounded' | 'square';
  /** background / border colour */
  color?: string;
  iconColor?: string;
  size?: Size;
}
/** Colours of a contact form (missing = automatic). */
export interface ContactColors {
  bg?: string;
  text?: string;
  btn?: string;
  btnText?: string;
  border?: string;
}

import type { Theme } from './theme.js';

/** Per-link look. Every field is optional: missing means "inherit from the page". */
export interface LinkStyle {
  btnStyle?: 'fill' | 'outline' | 'soft';
  btnShape?: 'square' | 'rounded' | 'pill';
  btnColor?: string;
  btnTextColor?: string;
  btnBorder?: string;
  btnShadow?: 'none' | 'soft' | 'hard';
  anim?: 'none' | 'lift' | 'pop';
  size?: 'sm' | 'md' | 'lg';
  textAlign?: 'left' | 'center';
  /** button width in % of the column (30-100, missing = 100) */
  width?: number;
  place?: Place;
  /** colour of the small description under the title */
  descColor?: string;
  iconColor?: string;
}
/** Per-page overrides of the global theme (colours, background, buttons, font). */
export type PageTheme = Partial<Pick<Theme,
  'bgType' | 'bg1' | 'bg2' | 'bgAngle' | 'bgImage' | 'bgDim' | 'bgPattern' | 'textColor' |
  'btnStyle' | 'btnShape' | 'btnColor' | 'btnTextColor' | 'btnBorder' | 'btnShadow' | 'font' | 'spacing' | 'anim' | 'bioColor'>>;

interface Base {
  id: string;
  hidden?: boolean;
  /** sits in the same row as the block above it */
  beside?: boolean;
}
/** Blocks that can be made narrower than the column. */
interface Sizable extends Base {
  /** width in % of the column (20-100, missing = 100) */
  width?: number;
  place?: Place;
  /** corner radius (missing = the page's card radius) */
  radius?: Radius;
  /** border colour (missing = no border) */
  border?: string;
}

export interface LinkBlock extends Base {
  type: 'link';
  title: string;
  subtitle: string;
  url: string; // https:, mailto: or tel:
  icon: string; // '' auto | 'none' | 'ic:<name>' | image
  variant: LinkVariant;
  image: string; // used by card / featured
  style?: LinkStyle;
}
export interface HeadingBlock extends Base {
  type: 'heading';
  text: string;
  subtitle: string;
  align: Align;
  color?: string; // '' / missing = page text colour
  size?: TextSize;
  font?: Theme['font'];
}
export interface TextBlock extends Base {
  type: 'text';
  text: string;
  align: Align;
  color?: string;
  size?: TextSize;
  font?: Theme['font'];
}
export interface SocialItem {
  id: string;
  icon: string; // 'ic:<name>'
  url: string;
  style?: SocialStyle;
}
export interface SocialsBlock extends Base {
  type: 'socials';
  size?: Size;
  items: SocialItem[];
  style: 'plain' | 'filled' | 'outline';
}
export interface GalleryImage {
  id: string;
  src: string;
  caption: string;
}
export interface GalleryBlock extends Sizable {
  type: 'gallery';
  images: GalleryImage[];
  layout: 'grid2' | 'grid3' | 'carousel' | 'masonry';
}
export interface ImageBlock extends Sizable {
  type: 'image';
  src: string;
  caption: string;
  url: string;
}
export interface EmbedBlock extends Sizable {
  type: 'embed';
  url: string;
  /** Spotify player height: sm 80, md 152, lg 352 */
  size?: Size;
}
export interface DividerBlock extends Base {
  type: 'divider';
  style: 'line' | 'dots' | 'space';
  color?: string;
}
export interface ContactBlock extends Sizable {
  type: 'contact';
  mode: 'subscribe' | 'message';
  title: string;
  subtitle: string;
  button: string;
  success: string;
  size?: Size;
  colors?: ContactColors;
}

export type Block =
  | LinkBlock
  | HeadingBlock
  | TextBlock
  | SocialsBlock
  | GalleryBlock
  | ImageBlock
  | EmbedBlock
  | DividerBlock
  | ContactBlock;

export interface PageDoc {
  id: string;
  title: string;
  icon: string; // '' or 'ic:<name>'
  hidden?: boolean;
  theme?: PageTheme;
  blocks: Block[];
}
