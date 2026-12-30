import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LocaleProvider } from "./src/i18n/LocaleContext";
import { HomeShelfApp } from "./src/screens/HomeShelfApp";
import { ThemeProvider, useTheme } from "./src/theme/ThemeContext";

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? "light" : "dark"} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LocaleProvider>
        <ThemeProvider>
          <ThemedStatusBar />
          <HomeShelfApp />
        </ThemeProvider>
      </LocaleProvider>
    </SafeAreaProvider>
  );
}
