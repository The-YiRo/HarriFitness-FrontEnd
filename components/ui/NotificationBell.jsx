import { View, TouchableOpacity, StyleSheet } from "react-native";
import React, { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function NotificationBell({ onPress }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  const [hasUnread, setHasUnread] = useState(false);

  // Consulta silenciosa al montar el botón
  useEffect(() => {
    const checkNotificaciones = async () => {
      try {
        const token = await AsyncStorage.getItem("userToken");
        if (!token) return;

        const response = await fetch(`${BACKEND_URL}/notificaciones`, {
          headers: { "x-auth-token": token },
        });

        if (response.ok) {
          const data = await response.json();
          // Verificamos si al menos una notificación está marcada como no leída
          const hayNuevas = data.some((notif) => notif.leida === false);
          setHasUnread(hayNuevas);
        }
      } catch (error) {
        console.log("Error chequeando estado de notificaciones:", error);
      }
    };

    checkNotificaciones();
  }, []);

  return (
    <TouchableOpacity style={styles.boton_notificacion} onPress={onPress}>
      <Ionicons
        name="notifications-outline"
        size={24}
        color={theme.textPrimary}
      />
      {/* El puntito rojo cobra vida aquí */}
      {hasUnread && <View style={styles.badge} />}
    </TouchableOpacity>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    boton_notificacion: {
      backgroundColor: theme.card,
      padding: 10,
      borderRadius: 50,
      marginLeft: 10,
      position: "relative",
    },
    badge: {
      position: "absolute",
      top: 8,
      right: 10,
      width: 10,
      height: 10,
      backgroundColor: theme.danger || "#E74C3C", 
      borderRadius: 5,
      borderWidth: 2,
      borderColor: theme.card, 
    },
  });