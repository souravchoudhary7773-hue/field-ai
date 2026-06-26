/**
 * useVoice.ts — Cross-platform Speech-to-Text hook
 * Uses expo-speech-recognition for native, Web Speech API for web.
 */
import { useState, useCallback, useRef, useEffect } from 'react';
import { Platform } from 'react-native';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';

export function useVoice(onResult?: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  
  // Register the event listener for native speech recognition
  useSpeechRecognitionEvent('start', () => setIsListening(true));
  useSpeechRecognitionEvent('end', () => setIsListening(false));
  useSpeechRecognitionEvent('error', (event) => {
    console.error('[Voice] Error:', event.error, event.message);
    setIsListening(false);
  });
  useSpeechRecognitionEvent('result', (event) => {
    // Combine all results
    let text = '';
    for (const result of event.results) {
      text += result.transcript;
    }
    if (onResult) onResult(text);
  });

  const startListening = useCallback(async () => {
    if (Platform.OS !== 'web') {
      try {
        const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!granted) {
          console.warn('[Voice] Microphone permission denied');
          return;
        }
        
        if (onResult) onResult('');
        await ExpoSpeechRecognitionModule.start({
          lang: 'en-US',
          interimResults: true,
          requiresOnDeviceRecognition: false,
        });
      } catch (e) {
        console.error('[Voice] Start error:', e);
        setIsListening(false);
      }
    } else {
      setIsListening(true);
      if (onResult) onResult('');

      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          if (onResult) onResult(currentTranscript);
        };

        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);

        recognition.start();
        recognitionRef.current = recognition;
      } else {
        // Fallback for browsers without Speech API
        setTimeout(() => {
          if (onResult) onResult('Mock dictation successful.');
          setIsListening(false);
        }, 2000);
      }
    }
  }, [onResult]);

  const stopListening = useCallback(() => {
    if (Platform.OS !== 'web') {
      ExpoSpeechRecognitionModule.stop();
    } else {
      setIsListening(false);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    }
  }, []);

  return {
    isListening,
    startListening,
    stopListening,
  };
}
