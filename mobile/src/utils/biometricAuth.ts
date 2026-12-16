import * as LocalAuthentication from 'expo-local-authentication';

export interface DeviceVerificationResult {
  verified: boolean;
  method?: string;
  error?: string;
}

/**
 * Prompts the user to verify using native biometrics (fingerprint/FaceID),
 * pattern, PIN, or device passcode before completing an approval decision.
 */
export async function verifyDeviceIdentity(
  promptMessage: string
): Promise<DeviceVerificationResult> {
  try {
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware && !enrolled) {
      return {
        verified: false,
        error:
          'No device lock screen, PIN, pattern, or biometric authentication is configured on this device.',
      };
    }

    const res = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use PIN / Passcode',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });

    if (res.success) {
      return { verified: true, method: 'biometric_or_passcode' };
    }

    return {
      verified: false,
      error: res.error === 'user_cancel' ? 'Verification cancelled.' : 'Verification failed.',
    };
  } catch {
    return {
      verified: false,
      error: 'Unable to launch device biometric or passcode verification.',
    };
  }
}
