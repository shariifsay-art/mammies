import { useEffect, useState } from 'react';
import { detectDevice, DeviceInfo } from '../utils/pwa-utils';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>({
    platform: 'desktop',
    isIOS: false,
    isAndroid: false,
    isMobile: false,
    isStandalone: false,
    browserName: 'Browser',
  });
  const [isSimulatedInstalled, setIsSimulatedInstalled] = useState(false);

  useEffect(() => {
    // Detect device & standalone state
    const info = detectDevice();
    setDeviceInfo(info);
    setIsInstalled(info.isStandalone);

    const checkStandalone = () => {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsInstalled(isStandalone);
    };

    window.addEventListener('resize', checkStandalone);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('resize', checkStandalone);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unsupported'> => {
    if (!deferredPrompt) {
      return 'unsupported';
    }

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unsupported';
    }
  };

  const simulateInstall = () => {
    setIsSimulatedInstalled(true);
  };

  const resetInstallSimulation = () => {
    setIsSimulatedInstalled(false);
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled: isInstalled || isSimulatedInstalled,
    isRealStandalone: isInstalled,
    isSimulatedInstalled,
    deviceInfo,
    install,
    simulateInstall,
    resetInstallSimulation,
  };
}
