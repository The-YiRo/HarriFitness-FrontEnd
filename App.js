import React from "react";
import { NavigationContainer } from "@react-navigation/native"; // <-- 1. Agrega esta importación
import Navigation from "./navigation/Navigation";
import { ThemeProvider } from "./context/ThemeContext";

export default function App() {
  return (
    <ThemeProvider>
      {/* 2. Envuelve Navigation con el NavigationContainer */}
      <NavigationContainer>
        <Navigation />
      </NavigationContainer>
    </ThemeProvider>
  );
}
