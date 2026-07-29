import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import BackButton from "../../components/buttons/BackButton";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Notifications({ navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const fetchNotificaciones = async () => {
      try {
        const token = await AsyncStorage.getItem("userToken");
        const response = await fetch(`${BACKEND_URL}/notificaciones`, {
          headers: { "x-auth-token": token },
        });

        if (response.ok) {
          const data = await response.json();
          // Ordenamos para que las más nuevas salgan primero
          const dataOrdenada = data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          setNotificaciones(dataOrdenada);
        }
      } catch (error) {
        console.error("Error al cargar notificaciones:", error);
      } finally {
        setCargando(false);
      }
    };

    fetchNotificaciones();
  }, []);

  const handleAbrirNotificacion = async (notificacion) => {
    // 1. Marcar como leída localmente para que la UI se actualice rápido
    setNotificaciones((prev) =>
      prev.map((n) =>
        n._id === notificacion._id ? { ...n, leida: true } : n
      )
    );

    // 2. Notificar al backend que ya se leyó
    try {
      const token = await AsyncStorage.getItem("userToken");
      await fetch(`${BACKEND_URL}/notificaciones/${notificacion._id}/leer`, {
        method: "PUT",
        headers: { "x-auth-token": token },
      });
    } catch (error) {
      console.log("No se pudo actualizar el estado de lectura en el servidor.");
    }

    // 3. Redirigir según el tipo de notificación
    if (notificacion.tipo === "blog") {
      navigation.navigate("News");
    } else if (notificacion.tipo === "rutina") {
      navigation.navigate("AllRoutines");
    }
  };

  const formatearFecha = (fechaString) => {
    if (!fechaString) return "Hace un momento";
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString("es-ES", { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Notificaciones</Text>
        <View style={{ width: 40 }} /> 
      </View>

      {cargando ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {notificaciones.length === 0 ? (
            <View style={styles.centerContent}>
              <Ionicons name="notifications-off-outline" size={60} color={theme.border} />
              <Text style={styles.emptyText}>No tienes notificaciones nuevas</Text>
            </View>
          ) : (
            notificaciones.map((notif) => (
              <TouchableOpacity
                key={notif._id}
                style={[
                  styles.notificationCard,
                  !notif.leida && styles.notificationUnread,
                ]}
                onPress={() => handleAbrirNotificacion(notif)}
              >
                <View style={[styles.iconContainer, !notif.leida && { backgroundColor: theme.primary }]}>
                  <Ionicons
                    name={notif.tipo === "blog" ? "document-text" : "notifications"}
                    size={24}
                    color={!notif.leida ? "#FFF" : theme.textSecondary}
                  />
                </View>

                <View style={styles.textContainer}>
                  <Text style={[styles.titulo, !notif.leida && { color: theme.primary }]}>
                    {notif.titulo}
                  </Text>
                  <Text style={styles.mensaje}>{notif.mensaje}</Text>
                  <Text style={styles.fecha}>{formatearFecha(notif.createdAt)}</Text>
                </View>

                {!notif.leida && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: 50,
      paddingHorizontal: 20,
      paddingBottom: 20,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    headerTitle: { fontSize: 20, fontWeight: "bold", color: theme.textPrimary },
    scrollContent: { padding: 20, paddingBottom: 40 },
    centerContent: { alignItems: "center", justifyContent: "center", marginTop: 100 },
    emptyText: { color: theme.textSecondary, fontSize: 16, marginTop: 15 },
    notificationCard: {
      flexDirection: "row",
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 15,
      marginBottom: 15,
      alignItems: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },
    notificationUnread: {
      borderColor: theme.primary,
      backgroundColor: theme.background, // Da un contraste sutil si no está leída
    },
    iconContainer: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: theme.border,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 15,
    },
    textContainer: { flex: 1 },
    titulo: { fontSize: 16, fontWeight: "bold", color: theme.textPrimary, marginBottom: 4 },
    mensaje: { fontSize: 14, color: theme.textSecondary, lineHeight: 20 },
    fecha: { fontSize: 12, color: theme.textSecondary, marginTop: 8, fontStyle: "italic" },
    unreadDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: theme.primary,
      marginLeft: 10,
    },
  });