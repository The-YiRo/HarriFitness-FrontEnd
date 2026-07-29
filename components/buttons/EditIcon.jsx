import React from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // 1. Importamos el contexto

export default function EditIcon({ onPress }) {
  // 2. Extraemos el tema actual
  const { theme } = useTheme();
  const styles = getStyles(theme);

  return (
    <TouchableOpacity style={styles.editButton} onPress={onPress}>
      {/* Aplicamos el color primario dinámico al ícono */}
      <Ionicons name="pencil" size={16} color={theme.primary} />
    </TouchableOpacity>
  );
}

// 3. Convertimos los estilos para que usen la paleta global
const getStyles = (theme) =>
  StyleSheet.create({
    editButton: {
      padding: 8,
      backgroundColor: `${theme.primary}15`, // Fondo translúcido sutil basado en tu color principal
      borderRadius: 8,
    },
  });
