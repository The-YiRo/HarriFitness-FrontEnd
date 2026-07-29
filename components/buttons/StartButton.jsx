import { Text, TouchableOpacity, StyleSheet } from "react-native";
import React from "react";
import { useTheme } from "../../context/ThemeContext"; // 1. Importamos el contexto

export default function StartButton({ onPress }) {
  // Renombrado a StartButton
  // 2. Extraemos el tema actual
  const { theme } = useTheme();
  const styles = getStyles(theme);

  return (
    <TouchableOpacity style={styles.boton} onPress={onPress}>
      <Text style={styles.texto}>Comenzar</Text>
    </TouchableOpacity>
  );
}

// 3. Convertimos los estilos para que usen la paleta
const getStyles = (theme) =>
  StyleSheet.create({
    boton: {
      backgroundColor: theme.primary, // Ahora usa tu rojo/azul vibrante principal
      paddingVertical: 15,
      paddingHorizontal: 40,
      borderRadius: 30, // Bordes bien redondeados
      marginTop: 30, // Separación por la parte superior

      // Mejoras en la sombra para que destaque más sobre la imagen de fondo
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 5,
      elevation: 5, // Elevación necesaria para que la sombra funcione en Android
    },
    texto: {
      color: "#FFFFFF", // Blanco puro para garantizar legibilidad
      fontSize: 18,
      fontWeight: "bold",
      textAlign: "center",
    },
  });
