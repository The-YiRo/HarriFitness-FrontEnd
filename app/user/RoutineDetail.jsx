import React, { useState, useCallback, useEffect, useRef } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import YoutubeIframe from "react-native-youtube-iframe";
import BackButton from "../../components/buttons/BackButton";
import { Ionicons } from "@expo/vector-icons";
import RoutineChatBot from "../../components/ui/RoutineChatBot";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme } from "../../context/ThemeContext";
import { Video, ResizeMode } from "expo-av";
import { BACKEND_URL } from "../../utils/api";

export default function RoutineDetail({ route, navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const params = route.params || {};
  const { rutina } = params;

  if (!rutina) {
    return (
      <View style={styles.container}>
        <BackButton />
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={50} color={theme.danger || "#E74C3C"} />
          <Text style={styles.errorText}>No se pudo cargar la información de la rutina.</Text>
        </View>
      </View>
    );
  }

  const [playing, setPlaying] = useState(false);
  const [videoFinalizado, setVideoFinalizado] = useState(false);
  const [segundosEntrenados, setSegundosEntrenados] = useState(0);
  const [esModerador, setEsModerador] = useState(false);
  const [vistaRegistrada, setVistaRegistrada] = useState(false);

  const segundosRef = useRef(0);
  const videoRef = useRef(null);

  useEffect(() => {
    const verificarRol = async () => {
      try {
        const role = await AsyncStorage.getItem("userRole");
        if (role && role.toLowerCase() === "moderator") {
          setEsModerador(true);
        }
      } catch (error) {
        console.error("Error al obtener rol:", error);
      }
    };
    verificarRol();
  }, []);

  useEffect(() => {
    let interval = null;
    if (playing) {
      interval = setInterval(() => {
        setSegundosEntrenados((prev) => {
          segundosRef.current = prev + 1;
          return prev + 1;
        });
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [playing]);

  const guardarProgresoBackend = async () => {
    try {
      const userId = await AsyncStorage.getItem("userId");
      const token = await AsyncStorage.getItem("userToken"); 
      if (!userId || !token) return;

      const caloriasNumericas = parseInt(rutina.calorias) || 0;
      // Para pruebas rápidas aseguramos al menos 1 minuto, o dejamos los segundos reales convertidos
      const minutosEntrenados = Math.max(1, Math.floor(segundosRef.current / 60)); 

      const response = await fetch(`${BACKEND_URL}/perfil/${userId}/progreso`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-auth-token": token // <-- Enviamos el token que el backend exige
        },
        body: JSON.stringify({ 
          calorias: caloriasNumericas, 
          tiempo: minutosEntrenados,
          categoria: rutina.categoria || rutina.grupoMuscular 
        }),
      });

      if (response.ok) {
        Alert.alert(
          "¡Entrenamiento Completado! 🔥", 
          `Gran trabajo. Sumaste ${minutosEntrenados} minutos y quemaste ${caloriasNumericas} kcal.`,
        );
      } else {
        const errorData = await response.json();
        console.error("Error del servidor al guardar progreso:", errorData.mensaje);
      }

    } catch (error) {
      console.error("Error progreso:", error);
    }
  };

  const registrarVistaEnBD = async () => {
    if (vistaRegistrada) return;
    try {
      const response = await fetch(`${BACKEND_URL}/rutinas/${rutina._id}/vista`, { method: "PUT" });
      if (response.ok) setVistaRegistrada(true);
    } catch (error) {
      console.error("Error vista:", error);
    }
  };

  const onStateChange = useCallback(
    (state) => {
      if (state === "ended") {
        setPlaying(false);
        setVideoFinalizado(true);
        guardarProgresoBackend();
        registrarVistaEnBD();
      } else if (state === "playing") {
        setPlaying(true);
      } else {
        setPlaying(false);
      }
    },
    [rutina, vistaRegistrada]
  );

  const monitorearVideoNativo = (status) => {
    if (status.didJustFinish && !vistaRegistrada) {
      setPlaying(false);
      setVideoFinalizado(true);
      guardarProgresoBackend();
      registrarVistaEnBD();
    } else if (status.isPlaying !== playing) {
      setPlaying(status.isPlaying);
    }
  };

  const formatearTiempo = (segundos) => {
    const mins = Math.floor(segundos / 60);
    const secs = segundos % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const handleToggleEstadoRutina = () => {
    const estaOculta = rutina.estaActiva === false;
    const tituloAlerta = estaOculta ? "Restaurar Rutina" : "Ocultar Rutina";
    const mensajeAlerta = estaOculta
      ? "¿Deseas restaurar este video?"
      : "¿Deseas dar de baja este video?";

    Alert.alert(tituloAlerta, mensajeAlerta, [
      { text: "Cancelar", style: "cancel" },
      {
        text: estaOculta ? "Restaurar" : "Ocultar",
        style: estaOculta ? "default" : "destructive",
        onPress: async () => {
          try {
            const url = estaOculta
              ? `${BACKEND_URL}/rutinas/restaurar/${rutina._id}`
              : `${BACKEND_URL}/rutinas/${rutina._id}`;
            const method = estaOculta ? "PUT" : "DELETE";
            const response = await fetch(url, { method });

            if (response.ok) {
              Alert.alert("Éxito", "Operación exitosa.");
              navigation.goBack();
            } else {
              Alert.alert("Error", "Fallo en el servidor.");
            }
          } catch (error) {
            Alert.alert("Error", "Revisa tu conexión.");
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <BackButton />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>{rutina.titulo}</Text>

        <View style={styles.videoContainer}>
          {rutina.videoUrl && rutina.videoUrl.trim() !== "" ? (
            <Video
              ref={videoRef}
              style={styles.videoPlayer}
              source={{ uri: rutina.videoUrl }}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={false}
              onPlaybackStatusUpdate={monitorearVideoNativo}
            />
          ) : rutina.videoId && rutina.videoId.trim() !== "" ? (
            <YoutubeIframe
              height={220}
              play={playing}
              videoId={rutina.videoId}
              onChangeState={onStateChange}
            />
          ) : (
            <View style={styles.emptyVideo}>
              <Text style={styles.emptyVideoText}>No se encontró un video válido.</Text>
            </View>
          )}
        </View>

        {videoFinalizado && (
          <View style={styles.mensajeCard}>
            <Ionicons name="trophy" size={35} color={theme.accent || "#F1C40F"} />
            <Text style={styles.mensajeTexto}>¡Rutina completada!</Text>
            <Text style={styles.tiempoTexto}>Tiempo activo: {formatearTiempo(segundosEntrenados)}</Text>
          </View>
        )}

        <View style={styles.metaContainer}>
          <Text style={styles.metaText}>⏱️ {rutina.tiempo || 30} min</Text>
          <Text style={styles.metaText}>🔥 {rutina.calorias || 0} kcal</Text>
          <Text style={styles.metaText}>👀 {rutina.vistas || 0} vistas</Text>
        </View>

        {esModerador && (
          <TouchableOpacity
            style={[styles.btnOcultarRutina, rutina.estaActiva === false && styles.btnRestaurar]}
            onPress={handleToggleEstadoRutina}
          >
            <Ionicons name={rutina.estaActiva === false ? "eye" : "eye-off"} size={20} color="#FFF" />
            <Text style={styles.btnOcultarRutinaText}>
              {rutina.estaActiva === false ? "Restaurar Rutina" : "Ocultar Rutina"}
            </Text>
          </TouchableOpacity>
        )}

        <Text style={styles.sectionTitle}>Descripción</Text>
        <Text style={styles.description}>{rutina.descripcion}</Text>

        {!esModerador && (
          <RoutineChatBot
            onPress={() =>
              navigation.navigate("ChatScreen", {
                rutinaActual: rutina.titulo,
                descripcionRutina: rutina.descripcion,
              })
            }
          />
        )}
        <View style={styles.espaciadorBottom} />
      </ScrollView>
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, paddingTop: 50 },
    scrollContent: { padding: 20 },
    errorContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
    errorText: { fontSize: 16, color: theme.danger || "#E74C3C", marginTop: 10, textAlign: "center" },
    title: { fontSize: 28, fontWeight: "bold", color: theme.textPrimary, marginBottom: 10 },
    videoContainer: { borderRadius: 15, overflow: "hidden", backgroundColor: "#000", marginBottom: 20 },
    videoPlayer: { width: "100%", height: 220 },
    emptyVideo: { height: 220, justifyContent: "center", alignItems: "center" },
    emptyVideoText: { color: "#FFF" },
    mensajeCard: { backgroundColor: `${theme.success || "#2ECC71"}15`, padding: 20, borderRadius: 15, alignItems: "center", marginBottom: 20, borderWidth: 1, borderColor: theme.success || "#2ECC71" },
    mensajeTexto: { fontSize: 18, fontWeight: "bold", color: theme.success || "#2ECC71" },
    tiempoTexto: { fontSize: 16, color: theme.textPrimary, marginTop: 5 },
    metaContainer: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
    metaText: { fontSize: 13, color: theme.textSecondary },
    btnOcultarRutina: { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#E67E22", padding: 12, borderRadius: 10, marginBottom: 20 },
    btnRestaurar: { backgroundColor: theme.success || "#2ECC71" },
    btnOcultarRutinaText: { color: "#FFF", fontSize: 16, fontWeight: "bold", marginLeft: 10 },
    sectionTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10, color: theme.textPrimary },
    description: { fontSize: 15, color: theme.textSecondary, lineHeight: 22, marginBottom: 20 },
    espaciadorBottom: { height: 40 },
  });