import { TouchableOpacity, Text, StyleSheet } from "react-native";
import React from "react";
import { useTheme } from "../../context/ThemeContext"; // 1. Importamos el contexto

export default function CustomButton({
  title,
  onPress,
  variant = "primary",
  disabled = false,
}) {
  // 2. Extraemos el tema actual y generamos los estilos
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const isLink = variant === "link";

  return (
    <TouchableOpacity
      style={[
        !isLink && styles.buttonPrimary,
        isLink && styles.buttonLink,
        disabled && !isLink && styles.buttonDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[!isLink && styles.textPrimary, isLink && styles.textLink]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

// 3. Convertimos los estilos para que usen las variables globales
const getStyles = (theme) =>
  StyleSheet.create({
    buttonPrimary: {
      backgroundColor: theme.primary, // Color principal dinámico
      padding: 15,
      borderRadius: 10,
      alignItems: "center",
      marginTop: 10,
    },
    buttonDisabled: {
      backgroundColor: theme.border, // Tono neutro dinámico para botones apagados
    },
    buttonLink: {
      marginTop: 20,
      alignItems: "center",
      padding: 5,
    },
    textPrimary: {
      color: "#FFFFFF", // Se mantiene blanco puro para asegurar el contraste sobre el color primario
      fontSize: 18,
      fontWeight: "bold",
    },
    textLink: {
      color: theme.primary, // El texto de los enlaces toma el color primario de la app
      fontSize: 14,
    },
  });
