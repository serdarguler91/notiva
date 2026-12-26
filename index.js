/**
 * iOS girişi.
 * @format
 */

import { AppRegistry } from 'react-native';

// Bildirim olay işleyicileri AppRegistry'den ÖNCE kaydedilmelidir.
import './src/app/bootstrap';
import App from './src/App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
