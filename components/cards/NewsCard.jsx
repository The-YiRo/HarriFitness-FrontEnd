import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; 

export default function NewsCard({
  titulo,
  extracto,
  fecha,
  autor,
  onPress,
  leido,
  imagen, // Recibe el string de la URL
}) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const imagenSegura = imagen || "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80";

  return (
    <TouchableOpacity
      style={[styles.card, leido && styles.cardLeido]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Usamos nuestra imagenSegura */}
      <Image source={{ uri: imagenSegura }} style={styles.image} resizeMode="cover" />

      <View style={styles.cardContent}>
        <Text style={[styles.title, leido && styles.textLeido]}>{titulo}</Text>
        <Text style={styles.extract} numberOfLines={2}>
          {extracto}
        </Text>

        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <Ionicons name="person-outline" size={14} color={theme.textSecondary} />
            <Text style={styles.footerText}>{autor || "Equipo HarriFitness"}</Text>
          </View>
          <View style={styles.footerRow}>
            <Ionicons name="calendar-outline" size={14} color={theme.textSecondary} />
            <Text style={styles.footerText}>{fecha || "Reciente"}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// 3. Convertimos los estilos para que apliquen los colores del tema
const getStyles = (theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.card, // Fondo dinámico de la tarjeta
      borderRadius: 15,
      marginBottom: 18,
      elevation: 3,
      shadowColor: "#000",
      shadowOpacity: 0.1,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      overflow: "hidden", // Importante para que la imagen respete los bordes redondeados
    },
    cardLeido: {
      opacity: 0.7,
    },
    image: {
      width: "100%",
      height: 150,
    },
    cardContent: {
      padding: 15,
    },
    title: {
      fontSize: 17,
      fontWeight: "bold",
      color: theme.textPrimary, // Título principal dinámico
      marginBottom: 6,
    },
    textLeido: {
      color: theme.textSecondary, // Título atenuado si ya fue leído
    },
    extract: {
      fontSize: 13,
      color: theme.textSecondary, // Texto de extracto dinámico
      marginBottom: 12,
      lineHeight: 18,
    },
    footer: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderTopWidth: 1,
      borderTopColor: theme.border, // Borde divisor dinámico
      paddingTop: 10,
    },
    footerRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    footerText: {
      fontSize: 12,
      color: theme.textSecondary, // Texto del pie dinámico
      marginLeft: 5,
    },
  });
