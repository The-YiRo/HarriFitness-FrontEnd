import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // 1. Importamos el contexto

// 1. Añadimos 'duracion' y 'entrenador' a los parámetros
export default function RoutineCard({
  titulo,
  nivel,
  duracion,
  entrenador,
  color,
  onPress,
}) {
  // 2. Extraemos el tema actual
  const { theme } = useTheme();
  const styles = getStyles(theme);

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.tarjeta, { borderLeftColor: color, borderLeftWidth: 5 }]}
      activeOpacity={0.7}
    >
      <View style={styles.contenido_tarjeta}>
        <Text style={styles.tarjeta_titulo}>{titulo}</Text>

        {/* Fila principal de información */}
        <View style={styles.tarjeta_info}>
          <View style={styles.info_row}>
            {/* Íconos con color dinámico secundario */}
            <Ionicons
              name="speedometer-outline"
              size={16}
              color={theme.textSecondary}
            />
            <Text style={styles.info_texto}>{nivel}</Text>
          </View>
          <View style={styles.info_row}>
            <Ionicons
              name="time-outline"
              size={16}
              color={theme.textSecondary}
            />
            <Text style={styles.info_texto}>{duracion}</Text>
          </View>
        </View>

        {/* 2. Nueva fila para el entrenador */}
        <View style={[styles.info_row, { marginTop: 5 }]}>
          <Ionicons name="person-outline" size={16} color={theme.primary} />
          <Text
            style={[
              styles.info_texto,
              { color: theme.primary, fontWeight: "600" },
            ]}
          >
            {entrenador}
          </Text>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={24} color={theme.textSecondary} />
    </TouchableOpacity>
  );
}

// 3. Convertimos los estilos para que usen la paleta
const getStyles = (theme) =>
  StyleSheet.create({
    tarjeta: {
      backgroundColor: theme.card, // Fondo de tarjeta dinámico
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 15,
      borderRadius: 12,
      marginBottom: 12,
      elevation: 2,
      shadowColor: "#000",
      shadowOpacity: 0.05,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },
    contenido_tarjeta: {
      flex: 1,
    },
    tarjeta_titulo: {
      fontSize: 16,
      fontWeight: "bold",
      color: theme.textPrimary, // Título principal dinámico
      marginBottom: 8,
    },
    tarjeta_info: {
      flexDirection: "row",
    },
    info_row: {
      flexDirection: "row",
      alignItems: "center",
      marginRight: 15,
    },
    info_texto: {
      fontSize: 12,
      color: theme.textSecondary, // Texto de soporte dinámico
      marginLeft: 5,
    },
  });
