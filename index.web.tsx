/**
 * Web girişi (react-native-web + Vite). Geliştirme ve önizleme içindir.
 */
import { AppRegistry } from 'react-native';

import './src/app/bootstrap';
import App from './src/App';
import { store } from './src/store/store';

// Geliştirme kolaylığı: tarayıcı konsolundan depoya erişim.
if (__DEV__) {
  (globalThis as any).__notiva = store;
}

AppRegistry.registerComponent('Notiva', () => App);
AppRegistry.runApplication('Notiva', {
  initialProps: {},
  rootTag: (globalThis as any).document.getElementById('root'),
});
