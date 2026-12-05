const DEVICE_KEY = 'community-device-id';
const IP_KEY = 'community-network-ip';

export async function browserIdentity() {
  let deviceId = localStorage.getItem(DEVICE_KEY);
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, deviceId);
  }
  let ipAddress = localStorage.getItem(IP_KEY) || '';
  if (!ipAddress) {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      if (response.ok) {
        const data = await response.json() as { ip?: string };
        if (data.ip && /^[\da-fA-F:.]{3,64}$/.test(data.ip)) {
          ipAddress = data.ip;
          localStorage.setItem(IP_KEY, ipAddress);
        }
      }
    } catch { /* device ID still provides a repeat-device signal */ }
  }
  return { deviceId, ipAddress };
}
