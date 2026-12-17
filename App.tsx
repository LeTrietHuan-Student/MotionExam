
import React, { useEffect, useState } from 'react';
import {
  NativeEventEmitter,
  NativeModules,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const { MotionModule } = NativeModules;

const motionEmitter = MotionModule
  ? new NativeEventEmitter(MotionModule)
  : null;

const TOP_INSET =
  Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 44;

type MotionData = {
  x: number;
  y: number;
  z: number;
};

export default function App() {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [motionData, setMotionData] = useState<MotionData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!MotionModule || !motionEmitter) {
      setError('MotionModule is not linked or available on this platform.');
      return;
    }

    MotionModule.isAvailable()
      .then((result: boolean) => setAvailable(result))
      .catch((e: any) =>
        setError(e?.message ?? 'Failed to check sensor availability.'),
      );

    const subscription = motionEmitter.addListener(
      'MotionChanged',
      (data: MotionData) => {
        setMotionData(data);
      },
    );

    return () => {
      subscription.remove();
      MotionModule.stopTracking?.().catch(() => {});
    };
  }, []);

  const handleStart = async () => {
    setError(null);
    try {
      await MotionModule.startTracking();
      setIsTracking(true);
    } catch (e: any) {
      setError(`${e?.code ?? 'ERROR'}: ${e?.message ?? 'Failed to start.'}`);
    }
  };

  const handleStop = async () => {
    setError(null);
    try {
      await MotionModule.stopTracking();
      setIsTracking(false);
    } catch (e: any) {
      setError(`${e?.code ?? 'ERROR'}: ${e?.message ?? 'Failed to stop.'}`);
    }
  };

  const handleGetCurrent = async () => {
    setError(null);
    try {
      const sample: MotionData = await MotionModule.getCurrentMotion();
      setMotionData(sample);
    } catch (e: any) {
      setError(`${e?.code ?? 'ERROR'}: ${e?.message ?? 'No sample available.'}`);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <Text style={styles.title}>CSW 434 Final Exams</Text>
      <Text style={styles.subtitle}>
        Accelerometer:{' '}
        {available === null ? 'Checking...' : available ? 'Available' : 'Unavailable'}
        {'  •  '}
        Status: {isTracking ? 'Tracking' : 'Stopped'}
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.buttonRow}>
        <Pressable
          style={[
            styles.button,
            (isTracking || available === false) && styles.buttonDisabled,
          ]}
          onPress={handleStart}
          disabled={isTracking || available === false}>
          <Text style={styles.buttonText}>Start Tracking</Text>
        </Pressable>

        <Pressable
          style={[
            styles.button,
            styles.stopButton,
            !isTracking && styles.buttonDisabled,
          ]}
          onPress={handleStop}
          disabled={!isTracking}>
          <Text style={styles.buttonText}>Stop Tracking</Text>
        </Pressable>
      </View>

      <Pressable
        style={[styles.button, styles.secondaryButton]}
        onPress={handleGetCurrent}>
        <Text style={styles.buttonText}>Get Current Motion</Text>
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Live Motion Data (m/s²)</Text>
        {motionData ? (
          <>
            <Text style={styles.value}>X: {motionData.x.toFixed(3)}</Text>
            <Text style={styles.value}>Y: {motionData.y.toFixed(3)}</Text>
            <Text style={styles.value}>Z: {motionData.z.toFixed(3)}</Text>
          </>
        ) : (
          <Text style={styles.placeholder}>
            No sample yet. Press Start Tracking to receive updates.
          </Text>
        )}
      </View>
    </View>
  );
}
//
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: TOP_INSET + 24,
    paddingHorizontal: 24,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111111',
  },
  subtitle: {
    fontSize: 15,
    color: '#444444',
  },
  error: {
    fontSize: 14,
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    padding: 10,
    borderRadius: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  button: {
    flex: 1,
    backgroundColor: '#111111',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  stopButton: {
    backgroundColor: '#b91c1c',
  },
  secondaryButton: {
    flex: 0,
    backgroundColor: '#2563eb',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    marginTop: 8,
    padding: 16,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    gap: 6,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111111',
    marginBottom: 4,
  },
  value: {
    fontSize: 15,
    fontFamily: Platform.OS === 'android' ? 'monospace' : 'Menlo',
    color: '#222222',
  },
  placeholder: {
    fontSize: 14,
    color: '#666666',
  },
});