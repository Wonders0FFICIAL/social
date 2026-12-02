export interface Theme {
  bgType: 'solid' | 'gradient' | 'image';
  bg1: string;
  bg2: string;
  bgAngle: number;
  bgImage: string;
  bgDim: number;
  bgPattern: 'none' | 'dots' | 'grid' | 'lines' | 'noise';
  textColor: string;
  /** colour of the bio and @handle; '' = automatic */
  bioColor: string;
  /** page navigation colours; '' = automatic */
  navBg: string;
  navColor: string;
  navActiveBg: string;
  navActiveColor: string;
  btnStyle: 'fill' | 'outline' | 'soft';
  btnShape: 'square' | 'rounded' | 'pill';
  btnColor: string;
  btnTextColor: string;
  /** '' = same as btnColor */
  btnBorder: string;
  btnShadow: 'none' | 'soft' | 'hard';
  font: 'sans' | 'serif' | 'mono' | 'rounded' | 'grotesk' | 'poppins' | 'display' | 'script';
  avatarShape: 'circle' | 'rounded' | 'square';
  headerAlign: 'center' | 'left';
  spacing: 'compact' | 'normal' | 'airy';
  nav: 'bottom' | 'dock' | 'top';
  navLabels: 'text' | 'icons' | 'both';
  anim: 'none' | 'lift' | 'pop';
}

/** Per-link look. Missing keys inherit from the page. */
export interface LinkStyle {
  btnStyle?: Theme['btnStyle'];
  btnShape?: Theme['btnShape'];
  btnColor?: string;
  btnTextColor?: string;
  btnBorder?: string;
  btnShadow?: Theme['btnShadow'];
  anim?: Theme['anim'];
  size?: 'sm' | 'md' | 'lg';
  textAlign?: 'left' | 'center';
  /** button width in % of the column (30-100, missing = 100) */
  width?: number;
  place?: Place;
  /** colour of the small description under the title */
  descColor?: string;
  iconColor?: string;
}
/** Per-page overrides of the global theme. */
export type PageTheme = Partial<Pick<Theme,
  'bgType' | 'bg1' | 'bg2' | 'bgAngle' | 'bgImage' | 'bgDim' | 'bgPattern' | 'textColor' |
  'btnStyle' | 'btnShape' | 'btnColor' | 'btnTextColor' | 'btnBorder' | 'btnShadow' | 'font' | 'spacing' | 'anim' | 'bioColor'>>;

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
  url: string;
  /** '' auto | 'none' | 'ic:<name>' | image url */
  icon: string;
  variant: LinkVariant;
  image: string;
  style?: LinkStyle;
}
export interface HeadingBlock extends Base {
  type: 'heading';
  text: string;
  subtitle: string;
  align: Align;
  color?: string;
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
  icon: string;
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
export type BlockType = Block['type'];

export interface SocialPage {
  id: string;
  title: string;
  /** '' or 'ic:<name>' */
  icon: string;
  hidden?: boolean;
  theme?: PageTheme;
  blocks: Block[];
}

export interface SocialProfile {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  /** custom link-preview image (own upload or https url); '' / missing = auto-generated card */
  ogImage?: string;
  theme: Theme;
  /** pages[0] is the home page (shows your picture, name and bio) */
  pages: SocialPage[];
}

export interface Me {
  signedIn: boolean;
  name?: string;
  picture?: string;
  admin?: boolean;
  /** may use a two-letter username */
  shortName?: boolean;
  disabled?: boolean;
  profile?: SocialProfile | null;
}

/** The last 30 days of visits and clicks (see api/social/stats.ts). */
export interface Stats {
  views: number;
  clicks: number;
  days: { day: string; views: number; clicks: number }[];
  /** clicks per link id (or social icon id) */
  byBlock: Record<string, number>;
}

export interface InboxMessage {
  id: string;
  blockTitle: string;
  email: string;
  name: string;
  message: string;
  createdAt: string;
}

export interface AdminReport {
  username: string;
  count: number;
  latest: string;
  reasons: string[];
  details: string[];
  displayName: string | null;
  exists: boolean;
  disabled: boolean;
}

export interface AccountInfo {
  id: string;
  name: string;
  email: string;
  picture: string;
  username: string | null;
  active: boolean;
}
