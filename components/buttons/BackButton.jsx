import { TouchableOpacity, StyleSheet, Platform } from "react-native";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../../context/ThemeContext"; // 1. Importamos el contexto

export default function BackButton() {
  // Usamos el hook de navegación para no tener que pasar props manualmente
  const navigation = useNavigation();

  // 2. Extraemos el tema
  const { theme } = useTheme();
  const styles = getStyles(theme);

  return (
    <TouchableOpacity style={styles.button} onPress={() => navigation.goBack()}>
      {/* 3. Asignamos el color dinámico al icono */}
      <Ionicons name="arrow-back" size={28} color={theme.textPrimary} />
    </TouchableOpacity>
  );
}

// 4. Convertimos el StyleSheet en una función
const getStyles = (theme) =>
  StyleSheet.create({
    button: {
      position: "absolute",
      top: Platform.OS === "ios" ? 50 : 20, // Ajuste seguro para la barra de estado
      left: 20,
      zIndex: 10, // Asegura que el botón esté siempre por encima de otros elementos
      padding: 5,
    },
  });
