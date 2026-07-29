import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import RoutineCard from "../../components/cards/RoutineCard";
import BackButton from "../../components/buttons/BackButton";
import { Ionicons } from "@expo/vector-icons";
import RoutineChatBot from "../../components/ui/RoutineChatBot";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api"; // Asegúrate de importar la URL

export default function AllRoutines({ navigation }) {
  const [completadas, setCompletadas] = useState([]);
  
  // Estados dinámicos para la BD
  const [rutinas, setRutinas] = useState([]);
  const [loading, setLoading] = useState(true);

  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Llamada al backend para traer las rutinas
  useEffect(() => {
    const fetchRutinas = async () => {
      try {
        // Ajusta el endpoint "/rutinas" según como lo tengas en tu backend (ej. "/api/rutinas")
        const response = await fetch(`${BACKEND_URL}/rutinas`);
        if (response.ok) {
          const data = await response.json();
          setRutinas(data);
        } else {
          console.error("Error al obtener las rutinas del servidor");
        }
      } catch (error) {
        console.error("Fallo de conexión:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRutinas();
  }, []);

  const ordenDias = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ];

  // Ordenar días empezando desde el día actual
  const hoyIndex = new Date().getDay();
  const diasOrdenados = [
    ...ordenDias.slice(hoyIndex),
    ...ordenDias.slice(0, hoyIndex),
  ];

  const toggleCompletado = (id) => {
    setCompletadas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <View style={styles.container}>
      <BackButton />

      {/* HEADER CON BOTÓN A LA DERECHA */}
      <View style={styles.headerRow}>
        <Text style={styles.titulo}>Tu Calendario</Text>
        <TouchableOpacity
          style={styles.editHeaderButton}
          onPress={() => navigation.navigate("EditRoutineDay")}
        >
          <Ionicons name="settings-outline" size={24} color={theme.primary} />
        </TouchableOpacity>
      </View>

      {/* Cargando data desde MongoDB */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.lista} showsVerticalScrollIndicator={false}>
          {diasOrdenados.map((dia) => {
            // 1. Filtro flexible: ignora mayúsculas y espacios extra
            const rutinasDelDia = rutinas.filter(
              (r) => r.dia && r.dia.trim().toLowerCase() === dia.toLowerCase()
            );

            if (rutinasDelDia.length === 0) return null;

            return (
              <View key={dia} style={styles.diaContainer}>
                <Text style={styles.diaTitulo}>{dia}</Text>
                {rutinasDelDia.map((item) => {
                  const itemId = item._id || item.id;
                  const esCompletada = completadas.includes(itemId);
                  
                  return (
                    <View
                      key={itemId}
                      style={[
                        styles.cardWrapper,
                        esCompletada && { opacity: 0.6 },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <RoutineCard
                          {...item}
                          tiempo={item.duracion}
                          onPress={() =>
                            navigation.navigate("RoutineDetail", { rutina: item })
                          }
                        />
                      </View>
                      <TouchableOpacity
                        style={styles.checkButton}
                        onPress={() => toggleCompletado(itemId)}
                      >
                        <Ionicons
                          name={esCompletada ? "checkbox" : "square-outline"}
                          size={28}
                          color={esCompletada ? theme.success : theme.textSecondary}
                        />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            );
          })}

          {/* 2. Rutinas sin asignar o con días raros */}
          {(() => {
            const diasValidos = ordenDias.map(d => d.toLowerCase());
            const rutinasSinAsignar = rutinas.filter(
              (r) => !r.dia || !diasValidos.includes(r.dia.trim().toLowerCase())
            );

            if (rutinasSinAsignar.length === 0) return null;

            return (
              <View style={styles.diaContainer}>
                <Text style={styles.diaTitulo}>Explorar Más Rutinas</Text>
                {rutinasSinAsignar.map((item) => {
                  const itemId = item._id || item.id;
                  const esCompletada = completadas.includes(itemId);
                  
                  return (
                    <View key={itemId} style={[styles.cardWrapper, esCompletada && { opacity: 0.6 }]}>
                      <View style={{ flex: 1 }}>
                        <RoutineCard
                          {...item}
                          tiempo={item.duracion}
                          onPress={() => navigation.navigate("RoutineDetail", { rutina: item })}
                        />
                      </View>
                      <TouchableOpacity style={styles.checkButton} onPress={() => toggleCompletado(itemId)}>
                        <Ionicons
                          name={esCompletada ? "checkbox" : "square-outline"}
                          size={28}
                          color={esCompletada ? theme.success : theme.textSecondary}
                        />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            );
          })()}

          {rutinas.length === 0 && (
            <View style={styles.emptyContainer}>
              <Ionicons name="barbell-outline" size={48} color={theme.border} />
              <Text style={styles.emptyText}>No hay rutinas en la base de datos</Text>
            </View>
          )}

          {/* CHATBOT INTEGRADO AQUÍ */}
          <View style={styles.chatBotContainer}>
            <RoutineChatBot onPress={() => navigation.navigate("ChatScreen", { origen: "general" })} />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

// Estilos dinámicos
const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
      paddingTop: 50,
    },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginHorizontal: 20,
      marginBottom: 10,
    },
    titulo: {
      fontSize: 24,
      fontWeight: "bold",
      color: theme.textPrimary,
    },
    editHeaderButton: {
      padding: 5,
    },
    lista: {
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
    diaContainer: {
      marginBottom: 20,
    },
    diaTitulo: {
      fontSize: 18,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 10,
      textTransform: "uppercase",
    },
    cardWrapper: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 10,
    },
    checkButton: {
      marginLeft: 10,
      padding: 5,
    },
    chatBotContainer: {
      marginTop: 10,
      marginBottom: 20,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },
    emptyContainer: {
      alignItems: "center",
      justifyContent: "center",
      marginTop: 60,
      marginBottom: 40,
    },
    emptyText: {
      color: theme.textSecondary,
      marginTop: 10,
      fontSize: 16,
    },
  });