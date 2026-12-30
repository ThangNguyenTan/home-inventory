import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LocaleProvider } from "./src/i18n/LocaleContext";
import { HomeShelfApp } from "./src/screens/HomeShelfApp";

export default function App() {
  return (
    <SafeAreaProvider>
      <LocaleProvider>
        <StatusBar style="dark" />
        <HomeShelfApp />
      </LocaleProvider>
    </SafeAreaProvider>
  );
}
