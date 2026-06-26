/**
 * useOCR.ts — Cross-platform Optical Character Recognition hook
 * Uses expo-image-picker to snap a photo and @react-native-ml-kit/text-recognition to extract text offline.
 */
import { useState, useCallback } from 'react';
import { Platform, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';

export function useOCR() {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedText, setScannedText] = useState<string | null>(null);

  const startScan = useCallback(async () => {
    setIsScanning(true);
    setScannedText(null);

    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission needed', 'Camera permission is required to scan text.');
          setIsScanning(false);
          return;
        }

        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: 'images',
          quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
          const imageUri = result.assets[0].uri;
          console.log('[OCR] Image captured, running MLKit OCR...');
          
          const recognitionResult = await TextRecognition.recognize(imageUri);
          const text = recognitionResult.text;
          
          if (text && text.trim().length > 0) {
            setScannedText(text.trim());
          } else {
            Alert.alert('No text found', 'Could not read any text from that image.');
          }
        }
      } else {
        // Web fallback
        console.log('[OCR] Web stub started');
        setTimeout(() => {
          setScannedText('MOCK-SERIAL-WEB-1234');
        }, 1500);
      }
    } catch (e) {
      console.error('[OCR] Error during scan:', e);
      Alert.alert('Scan Failed', 'An error occurred while scanning the image.');
    } finally {
      setIsScanning(false);
    }
  }, []);

  const stopScan = useCallback(() => {
    setIsScanning(false);
  }, []);

  return {
    isScanning,
    scannedText,
    startScan,
    stopScan,
    clearScan: () => setScannedText(null),
  };
}
