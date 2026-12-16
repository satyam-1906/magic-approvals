import * as LocalAuthentication from 'expo-local-authentication';
import { verifyDeviceIdentity } from '../src/utils/biometricAuth';

describe('verifyDeviceIdentity', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('prompts native biometric/PIN/pattern authentication with device fallback enabled', async () => {
    const res = await verifyDeviceIdentity('Verify to Approve REQ-001');
    expect(res).toEqual({ verified: true, method: 'biometric_or_passcode' });
    expect(LocalAuthentication.authenticateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        promptMessage: 'Verify to Approve REQ-001',
        disableDeviceFallback: false,
      })
    );
  });

  it('returns verified: false when user cancels biometric/passcode prompt', async () => {
    (LocalAuthentication.authenticateAsync as jest.Mock).mockResolvedValueOnce({
      success: false,
      error: 'user_cancel',
    });

    const res = await verifyDeviceIdentity('Verify to Reject REQ-001');
    expect(res.verified).toBe(false);
    expect(res.error).toBe('Verification cancelled.');
  });
});
