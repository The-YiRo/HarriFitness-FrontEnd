import React, { createContext, useContext, useState, useEffect } from "react";
import { useColorScheme } from "react-native";

// 1. Definimos las paletas de colores (Ajusta estos colores a los tuyos)
const lightTheme = {
  background: "#F5F5F5",
  card: "#FFFFFF",
  textPrimary: "#2C3E50",
  textSecondary: "#7F8C8D",
  primary: "#E74C3C", // O tu azul vibrante #3498DB
  border: "#E0E0E0",
  danger: "#E74C3C",
  success: "#27AE60",
};

const darkTheme = {
  background: "#121212",
  card: "#1E1E1E",
  textPrimary: "#FFFFFF",
  textSecondary: "#AAAAAA",
  primary: "#E74C3C",
  border: "#333333",
  danger: "#FF6B6B",
  success: "#2ECC71",
};

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // 2. Obtenemos el tema del sistema ('light' o 'dark')
  const systemColorScheme = useColorScheme();

  // 3. Estado para saber si el usuario forzó el tema manualmente
  // Inicia en null para que la app sepa que debe obedecer al sistema al principio
  const [isManualThemeDark, setIsManualThemeDark] = useState(null);

  // 4. Lógica de decisión:
  // Si el usuario no ha tocado el switch (null), usamos el del sistema.
  // Si el usuario tocó el switch, usamos su preferencia manual.
  const isDarkMode =
    isManualThemeDark !== null
      ? isManualThemeDark
      : systemColorScheme === "dark";

  // Asignamos la paleta correspondiente
  const theme = isDarkMode ? darkTheme : lightTheme;

  // Función para el switch en Settings.jsx
  const toggleTheme = () => {
    setIsManualThemeDark(!isDarkMode);
  };

  return (
    <ThemeContext.Provider value={{ theme, isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
