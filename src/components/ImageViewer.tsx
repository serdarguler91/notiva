import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAttachmentUri } from '../services/attachments';
import { useAppLayout } from '../theme/layout';
import { NATIVE_DRIVER } from '../theme/theme';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

interface Props {
  /** Gösterilecek görselin göreli yolu; kapalıyken null */
  path: string | null;
  onClose: () => void;
}

/**
 * Tam ekran görsel: kırpılmadan, ekrana sığdırılarak gösterilir.
 * iOS'ta iki parmakla yakınlaştırılabilir; dokununca kapanır.
 */
export function ImageViewer({ path, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useAppLayout();
  const [shown, setShown] = useState<string | null>(path);
  const a = useRef(new Animated.Value(0)).current;
  const uri = useAttachmentUri(shown);

  useEffect(() => {
    if (path) {
      setShown(path);
      Animated.timing(a, {
        toValue: 1,
        duration: 220,
        useNativeDriver: NATIVE_DRIVER,
      }).start();
    } else {
      Animated.timing(a, {
        toValue: 0,
        duration: 180,
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => finished && setShown(null));
    }
  }, [path, a]);

  if (!shown) {
    return null;
  }

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: a }]}
      >
        <ScrollView
          style={StyleSheet.absoluteFill}
          contentContainerStyle={{ width, height }}
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
          bouncesZoom
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={onClose}
            style={{ width, height }}
            accessibilityLabel="Görseli kapat"
          >
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transform: [
                    {
                      scale: a.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.94, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              {uri && (
                <Image
                  source={{ uri }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="contain"
                  accessibilityLabel="Ekli görsel"
                />
              )}
            </Animated.View>
          </Pressable>
        </ScrollView>
      </Animated.View>
      {/* Cam düğme, saydamlığı canlandırılan katmanın dışında durur. */}
      {path && (
        <View style={[styles.close, { top: insets.top + 12 }]}>
          <PressableScale onPress={onClose} accessibilityLabel="Kapat">
            <Glass style={styles.closeButton} interactive>
              <Icon name="close" size={20} color="#FFFFFF" strokeWidth={2.2} />
            </Glass>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.94)' },
  close: { position: 'absolute', right: 16 },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
