import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lrnai.education',
  appName: 'LrnAi',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    // Configuration for permissions if you add specific plugins later
  }
};

export default config;