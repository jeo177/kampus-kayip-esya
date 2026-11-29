import { Platform } from 'react-native';

// Uygulama genelinde kullanılan renkler (Figma wireframe'deki lacivert / kehribar / yeşil kimliği).
export const colors = {
  navy: '#1E3A8A',
  navyDark: '#172C6B',
  navySoft: '#E8EDFA',
  amber: '#F59E0B',
  amberDark: '#B45309',
  amberLight: '#FFF6DB',
  green: '#16A34A',
  greenDark: '#166534',
  greenLight: '#DCFCE7',
  red: '#DC2626',
  redLight: '#FEE2E2',
  bg: '#F4F6FB',
  white: '#FFFFFF',
  text: '#0F172A',
  gray: '#64748B',
  grayLight: '#94A3B8',
  line: '#E2E8F0',
  light: '#EEF2F9',
  subtitle: '#C7D2F0',
};

// Kayıp ve bulundu ilanları her ekranda aynı renk ve ikonla tanınsın.
export const TUR = {
  kayip: { ad: 'Kayıp', fiil: 'Kaybettim', ikon: 'search', renk: colors.amberDark, zemin: colors.amberLight },
  bulundu: { ad: 'Bulundu', fiil: 'Buldum', ikon: 'bag-check', renk: colors.greenDark, zemin: colors.greenLight },
};

// Hafif kart gölgesi (Android'de elevation).
export const golge = Platform.select({
  ios: { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  android: { elevation: 2 },
  default: { boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)' },
});

export const kart = {
  backgroundColor: colors.white,
  borderRadius: 18,
  padding: 14,
  ...golge,
};
