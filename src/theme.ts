import type { ThemeConfig } from 'antd'

export const NAVY = '#14283f'
export const BLUE = '#1f4e79'
const BG = '#f3f5f8'


export const theme: ThemeConfig = {
  token: {
    colorPrimary: BLUE,
    colorInfo: BLUE,
    colorLink: BLUE,
    colorTextHeading: NAVY,
    colorText: '#2b3440',
    colorBgLayout: BG,
    colorBorder: '#d0d7e0',
    colorBorderSecondary: '#e1e6ec',
    borderRadius: 4,
    boxShadowTertiary: 'none',
    fontFamily: "system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  components: {
    Layout: { headerBg: NAVY, headerHeight: 56, headerPadding: '0 24px', bodyBg: BG },
    Menu: {
      darkItemBg: NAVY,
      darkItemHoverBg: '#1b3a5c',
      darkItemSelectedBg: BLUE,
    },
    Card: { headerFontSize: 16 },
    Button: { primaryShadow: 'none', defaultShadow: 'none', fontWeight: 500 },
  },
}