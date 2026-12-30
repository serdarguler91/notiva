import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '../components/Glass';
import { Icon } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { useStrings } from '../i18n/useStrings';
import type { RootParams } from '../navigation/types';
import { useAttachmentUri } from '../services/attachments';

/**
 * Tam ekran görsel: kırpılmadan, ekrana sığdırılarak gösterilir.
 * iOS'ta iki parmakla yakınlaştırılabilir; dokununca kapanır.
 */
export function ViewerScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const s = useStrings();
  const { path } = useRoute<RouteProp<RootParams, 'Viewer'>>().params;
  const uri = useAttachmentUri(path);
  const close = () => navigation.goBack();

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={StyleSheet.absoluteFill}
        contentContainerStyle={styles.fill}
        maximumZoomScale={4}
        minimumZoomScale={1}
        centerContent
        bouncesZoom
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={close}
          style={styles.fill}
          accessibilityLabel={s.viewer.closeImage}
        >
          {uri && (
            <Image
              source={{ uri }}
              style={StyleSheet.absoluteFill}
              resizeMode="contain"
              accessibilityLabel={s.viewer.attachedImage}
            />
          )}
        </Pressable>
      </ScrollView>
      <View style={[styles.close, { top: insets.top + 12 }]}>
        <PressableScale onPress={close} accessibilityLabel={s.common.close}>
          <Glass style={styles.closeButton} interactive>
            <Icon name="close" size={20} color="#FFFFFF" strokeWidth={2.2} />
          </Glass>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  fill: { flex: 1 },
  close: { position: 'absolute', right: 16 },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
