/**
 * iOS girişi.
 * @format
 */

import { Alert, AppRegistry } from 'react-native';

// Yayın derlemesinde yakalanmayan bir JS hatası uygulamayı sessizce kapatır.
// Bunun yerine hatayı göster: sorun bildirilebilsin, yazılanlar kaybolmasın.
const reportError = global.ErrorUtils.getGlobalHandler();
global.ErrorUtils.setGlobalHandler((error, isFatal) => {
  if (isFatal && !__DEV__) {
    Alert.alert(
      'Beklenmeyen hata',
      String((error && error.message) || error).slice(0, 600),
    );
  } else {
    reportError(error, isFatal);
  }
});

// Bildirim olay işleyicileri AppRegistry'den ÖNCE kaydedilmelidir.
import './src/app/bootstrap';
import App from './src/App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
