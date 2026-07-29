import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

export default function ReportCard({
  titulo,
  subtitulo,
  motivo,
  contenido,
  icono = "person-circle",
  acciones = [],
  etiquetaEstado = null,
}) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  return (
    <View style={styles.comentarioItem}>
      <View style={styles.comentarioInfo}>
        <View style={styles.headerCard}>
          <View style={styles.usuarioRow}>
            <Ionicons name={icono} size={20} color={theme.textSecondary} />
            <Text style={styles.comentarioUsuario}>{titulo}</Text>
            {subtitulo && (
              <Text style={styles.comentarioFecha}>• {subtitulo}</Text>
            )}
          </View>
          {etiquetaEstado && (
            <View style={[styles.badge, { backgroundColor: theme.card }]}>
              <Text style={[styles.badgeTexto, { color: theme.textSecondary }]}>
                {etiquetaEstado}
              </Text>
            </View>
          )}
        </View>

        {motivo && (
          <Text style={styles.comentarioMotivo}>Motivo: {motivo}</Text>
        )}
        {contenido && <Text style={styles.comentarioTexto}>"{contenido}"</Text>}
      </View>

      {acciones.length > 0 && (
        <View style={styles.comentarioBotones}>
          {acciones.map((accion, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.btnAccion,
                { backgroundColor: accion.color || theme.secondary },
              ]}
              onPress={accion.onPress}
            >
              <Ionicons name={accion.icono} size={16} color="#FFF" />
              <Text style={styles.btnAccionTexto}>{accion.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    comentarioItem: {
      backgroundColor: theme.background,
      padding: 15,
      borderRadius: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.border,
    },
    comentarioInfo: { marginBottom: 12 },
    headerCard: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 4,
    },
    usuarioRow: { flexDirection: "row", alignItems: "center", flex: 1 },
    comentarioUsuario: {
      fontSize: 14,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginLeft: 6,
    },
    comentarioFecha: {
      fontSize: 12,
      color: theme.textSecondary,
      marginLeft: 6,
    },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    badgeTexto: { fontSize: 10, fontWeight: "bold" },
    comentarioMotivo: {
      fontSize: 13,
      fontWeight: "bold",
      color: "#F39C12",
      marginBottom: 6,
      marginTop: 4,
    },
    comentarioTexto: {
      fontSize: 14,
      color: theme.textSecondary,
      fontStyle: "italic",
    },
    comentarioBotones: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 10,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      paddingTop: 12,
    },
    btnAccion: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
    },
    btnAccionTexto: {
      color: "#FFF",
      fontSize: 13,
      fontWeight: "bold",
      marginLeft: 4,
    },
  });
