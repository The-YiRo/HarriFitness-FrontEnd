import { View, Text, StyleSheet } from "react-native";
import React from "react";
import { useTheme } from "../../context/ThemeContext"; // 1. Importamos el contexto

export default function ErrorMessage({ message }) {
  // 2. Extraemos el tema actual y generamos los estilos
  const { theme } = useTheme();
  const styles = getStyles(theme);

  if (!message) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

// 3. Convertimos los estilos para usar la paleta global
const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      backgroundColor: `${theme.danger}15`, // Fondo rojo con 15% de opacidad
      padding: 10,
      borderRadius: 8,
      marginBottom: 15,
      borderWidth: 1,
      borderColor: theme.danger, // Borde dinámico
    },
    text: {
      color: theme.danger, // Texto de error dinámico
      fontSize: 14,
      textAlign: "center",
      fontWeight: "500",
    },
  });
