import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MESSAGES, type Locale, type Messages } from "./translations";

const LOCALE_KEY = "homeshelf:locale";

interface LocaleContextValue {
  locale: Locale;
  toggleLocale: () => void;
  t: Messages;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function detectDeviceLocale(): Locale {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().locale;
    if (resolved && resolved.toLowerCase().startsWith("vi")) {
      return "vi";
    }
  } catch {
    // Fallback to English.
  }
  return "en";
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LOCALE_KEY)
      .then((saved) => {
        if (!active) return;
        if (saved === "en" || saved === "vi") {
          setLocale(saved);
        } else {
          setLocale(detectDeviceLocale());
        }
      })
      .catch(() => {
        if (active) setLocale(detectDeviceLocale());
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next: Locale = prev === "en" ? "vi" : "en";
      AsyncStorage.setItem(LOCALE_KEY, next).catch(() => undefined);
      return next;
    });
  }, []);

  return (
    <LocaleContext.Provider
      value={{
        locale,
        toggleLocale,
        t: MESSAGES[locale],
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}
