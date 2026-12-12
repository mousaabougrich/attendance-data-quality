import { useEffect, useRef, useState } from 'react';
import { CameraView } from 'expo-camera';
import { Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Messages } from './localization';
import { color } from './theme';
import { Action } from './welcome';

export function DocumentCamera({ messages: t, rtl, onClose, onUsePhoto }: {
  messages: Messages;
  rtl: boolean;
  onClose: () => void;
  onUsePhoto: (uri: string) => void;
}) {
  const camera = useRef<CameraView>(null);
  const mounted = useRef(false);
  const takingPhoto = useRef(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState('');
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function capture() {
    if (!ready || !camera.current || takingPhoto.current) return;
    takingPhoto.current = true;
    setCaptureFailed(false);
    setBusy(true);
    try {
      const result = await camera.current.takePictureAsync({ quality: 0.92, exif: false });
      if (!mounted.current) return;
      if (result?.uri) setPhoto(result.uri);
      else setCaptureFailed(true);
    } catch {
      if (mounted.current) setCaptureFailed(true);
    } finally {
      takingPhoto.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function reset() {
    setReady(false);
    setFailed(false);
    setCaptureFailed(false);
    setPhoto('');
  }

  const width = Math.min(viewport.width * 0.86, viewport.height * 0.78 / 1.32);
  const height = width * 1.32;
  const side = (viewport.width - width) / 2;
  const edge = (viewport.height - height) / 2;

  return (
    <SafeAreaView style={s.page}>
      <StatusBar barStyle="light-content" />
      <View style={s.heading}>
        <Text accessibilityRole="header" style={[s.title, rtl && s.rtl]}>{photo ? t.reviewPhoto : t.takePhoto}</Text>
        <Text style={[s.hint, rtl && s.rtl]}>{photo ? t.reviewPhotoHint : t.cameraGuide}</Text>
      </View>
      <View style={s.viewport} onLayout={event => {
        const { width, height } = event.nativeEvent.layout;
        setViewport({ width, height });
      }}>
        {photo ? (
          <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="contain" accessibilityLabel={t.selectedPhoto} />
        ) : failed ? (
          <Text style={s.hint}>{t.cameraFailed}</Text>
        ) : (
          <>
            <CameraView ref={camera} facing="back" mode="picture" style={StyleSheet.absoluteFill}
              onCameraReady={() => setReady(true)}
              onMountError={() => { setReady(false); setFailed(true); }} />
            {ready && width > 0 && (
              <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <View style={[s.shade, { top: 0, left: 0, right: 0, height: edge }]} />
                <View style={[s.shade, { bottom: 0, left: 0, right: 0, height: edge }]} />
                <View style={[s.shade, { top: edge, left: 0, width: side, height }]} />
                <View style={[s.shade, { top: edge, right: 0, width: side, height }]} />
                <View style={[s.frame, { top: edge, left: side, width, height }]} />
              </View>
            )}
            {!ready && <Text style={s.hint}>{t.cameraLoading}</Text>}
          </>
        )}
      </View>
      <View style={s.controls}>
        {captureFailed && <Text accessibilityLiveRegion="polite" style={s.hint}>{t.captureFailed}</Text>}
        {photo ? (
          <>
            <Action title={t.usePhoto} run={() => onUsePhoto(photo)} primary />
            <Action title={t.retakePhoto} run={reset} />
          </>
        ) : failed ? (
          <Action title={t.tryCameraAgain} run={reset} primary />
        ) : (
          <Action title={busy ? t.capturing : t.capture} run={capture} disabled={!ready || busy} primary />
        )}
        <Action title={t.cancel} run={onClose} />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#171311' },
  heading: { gap: 5, paddingHorizontal: 22, paddingVertical: 12 },
  title: { fontSize: 22, fontWeight: '700', color: color.white },
  hint: { fontSize: 15, color: '#F5E2D5', textAlign: 'center' },
  rtl: { writingDirection: 'rtl' },
  viewport: { flex: 1, backgroundColor: '#100D0C', alignItems: 'center', justifyContent: 'center' },
  shade: { position: 'absolute', backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  frame: { position: 'absolute', borderColor: '#FFD9C1', borderWidth: 2 },
  controls: { gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
});
