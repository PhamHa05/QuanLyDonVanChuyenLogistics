import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type Theme = 'light' | 'dark' | 'dim' | 'system';
type Density = 'comfortable' | 'compact';

interface SettingsState {
  theme: Theme;
  density: Density;
  reducedMotion: boolean;
  soundEnabled: boolean;
}

interface ThemeContextType extends SettingsState {
  setTheme: (theme: Theme) => void;
  setDensity: (density: Density) => void;
  setReducedMotion: (reduced: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  playUISound: (type: 'click' | 'success' | 'notification') => void;
}

const defaultState: SettingsState = {
  theme: 'light',
  density: 'comfortable',
  reducedMotion: false,
  soundEnabled: true,
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<SettingsState>(() => {
    try {
      const saved = localStorage.getItem('logitrack_settings');
      if (saved) return { ...defaultState, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Lỗi khi tải cài đặt:', e);
    }
    return defaultState;
  });

  useEffect(() => {
    localStorage.setItem('logitrack_settings', JSON.stringify(settings));

    // Apply Theme
    let activeTheme = settings.theme;
    if (activeTheme === 'system') {
      activeTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', activeTheme);

    // Apply Density
    document.documentElement.setAttribute('data-density', settings.density);

    // Apply Reduced Motion
    if (settings.reducedMotion) {
      document.documentElement.setAttribute('data-motion', 'reduced');
    } else {
      document.documentElement.removeAttribute('data-motion');
    }
  }, [settings]);

  // Lắng nghe thay đổi theme từ hệ thống nếu dùng 'system'
  useEffect(() => {
    if (settings.theme !== 'system') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      document.documentElement.setAttribute('data-theme', mediaQuery.matches ? 'dark' : 'light');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [settings.theme]);

  const updateSetting = (key: keyof SettingsState, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const playUISound = (type: 'click' | 'success' | 'notification') => {
    if (!settings.soundEnabled) return;
    
    // Gỉa lập âm thanh bằng AudioContext (tránh cần file mp3)
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.05);
      } else if (type === 'success') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.setValueAtTime(600, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.3);
      }
    } catch (e) {
      // Ignored
    }
  };

  return (
    <ThemeContext.Provider value={{ 
      ...settings, 
      setTheme: (v) => updateSetting('theme', v),
      setDensity: (v) => updateSetting('density', v),
      setReducedMotion: (v) => updateSetting('reducedMotion', v),
      setSoundEnabled: (v) => updateSetting('soundEnabled', v),
      playUISound
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
