import type { ThemeConfig } from 'antd'

export const NAVY = '#14283f'
export const BLUE = '#1f4e79'
// Тёмное золото для светлых фонов и светлое для тёмных (шапка, подвал, вход)
export const GOLD = '#a8863a'
export const GOLD_LIGHT = '#c9a54e'
const BG = '#f3f5f8'
const LINE = '#d0d7e0'

// Едва заметная сетка для тёмных блоков
export const GRID_BG =
  'repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 32px),' +
  'repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 32px)'

export const theme: ThemeConfig = {
  token: {
    colorPrimary: BLUE,
    colorInfo: BLUE,
    colorLink: BLUE,
    colorTextHeading: NAVY,
    colorText: '#2b3440',
    colorTextSecondary: '#5b6878',
    colorBgLayout: BG,
    colorBorder: LINE,
    colorBorderSecondary: '#e1e6ec',
    borderRadius: 2,
    borderRadiusSM: 2,
    borderRadiusLG: 2,
    controlHeight: 36,
    boxShadowTertiary: 'none',
    fontFamily: "'PT Sans', system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    fontSize: 15,
  },
  components: {
    Menu: {
      darkItemBg: 'transparent',
      darkItemHoverBg: 'rgba(255,255,255,0.06)',
      darkItemSelectedBg: 'rgba(255,255,255,0.10)',
      horizontalLineHeight: '46px',
      itemMarginInline: 0,
    },
    Card: { headerFontSize: 16, headerBg: '#fbfcfd', borderRadiusLG: 2 },
    Button: { primaryShadow: 'none', defaultShadow: 'none', fontWeight: 700 },
    Table: {
      headerBg: '#eef2f6',
      headerColor: NAVY,
      headerSplitColor: LINE,
      rowHoverBg: '#f6f9fc',
      borderColor: '#e1e6ec',
    },
    Tabs: { inkBarColor: GOLD, itemSelectedColor: NAVY, itemHoverColor: BLUE, titleFontSize: 16 },
    Statistic: { contentFontSize: 28 },
    Segmented: { itemSelectedBg: '#fff', itemSelectedColor: NAVY },
  },
}
