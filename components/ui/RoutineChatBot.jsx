import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

export default function RoutineChatBot({ onPress }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  return (
    <View style={styles.chatSection}>
      <Text style={styles.sectionTitle}>Pregúntale a HarriBot 🤖</Text>
      <Text style={styles.chatSub}>
        ¿Dudas sobre esta rutina? Nuestra IA te ayuda.
      </Text>
      <TouchableOpacity style={styles.chatButton} onPress={onPress}>
        <Text style={styles.chatButtonText}>Iniciar chat</Text>
        <Ionicons name="chatbubbles-outline" size={20} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    chatSection: {
      marginTop: 20,
      padding: 20,
      backgroundColor: theme.card, // Fondo dinámico de tarjeta
      borderRadius: 15,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "bold",
      marginBottom: 10,
      color: theme.textPrimary, // Texto dinámico
    },
    chatSub: {
      fontSize: 14,
      color: theme.textSecondary, // Texto secundario dinámico
      marginBottom: 15,
    },
    chatButton: {
      flexDirection: "row",
      backgroundColor: theme.primary, // Color primario dinámico
      padding: 15,
      borderRadius: 10,
      justifyContent: "center",
      alignItems: "center",
    },
    chatButtonText: {
      color: "#FFFFFF",
      fontWeight: "bold",
      marginRight: 10,
    },
  });
