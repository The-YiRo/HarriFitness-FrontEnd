import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Platform,
  Alert,
  RefreshControl,
  ActivityIndicator
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import BackButton from "../../components/buttons/BackButton";
import { useTheme } from "../../context/ThemeContext";
import { useFocusEffect } from "@react-navigation/native";

// --- IMPORTAMOS EL BACKEND ---
import { BACKEND_URL } from "../../utils/api";

export default function TrainerRoutines({ navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const [searchQuery, setSearchQuery] = useState("");
  const [rutinas, setRutinas] = useState([]); // Inicia vacío
  const [cargando, setCargando] = useState(true);

  // --- 1. FUNCIÓN PARA TRAER DATOS DE MONGODB ---
  const cargarRutinas = async () => {
    try {
      setCargando(true);
      // Aseguramos que la URL esté perfectamente construida
      const url = `${BACKEND_URL}/rutinas?verTodas=true`;
      console.log(`Solicitando rutinas a: ${url}`);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        }
      });

      // 1. Verificamos si la respuesta es exitosa (código 200-299)
      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status} - ${response.statusText}`);
      }

      // 2. Leemos la respuesta como texto primero para evitar el choque JSON directo
      const textoCrudo = await response.text();

      // 3. Validamos si el texto es HTML (el causante del error)
      if (textoCrudo.trim().startsWith('<')) {
        console.error("❌ El servidor devolvió HTML en lugar de JSON. Contenido:", textoCrudo.substring(0, 150) + "...");
        Alert.alert("Error de Conexión", "El servidor no respondió en el formato esperado.");
        return; // Salimos de la función sin intentar parsear
      }

      // 4. Si todo está bien, parseamos y guardamos
      try {
        const data = JSON.parse(textoCrudo);
        console.log(`✅ Rutinas cargadas: ${data.length}`);
        setRutinas(data);
      } catch (parseError) {
        console.error("❌ Error al convertir JSON:", parseError);
      }

    } catch (error) {
      console.error("❌ Error general al cargar rutinas:", error.message);
      Alert.alert("Error", "No se pudo conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  // --- 2. EL SUPERPODER: RECARGAR AL VER LA PANTALLA ---
  useFocusEffect(
    useCallback(() => {
      cargarRutinas();
    }, [])
  );

  const rutinasFiltradas = rutinas.filter((rutina) =>
    rutina.titulo.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // --- 3. ELIMINAR DE LA BASE DE DATOS REAL ---
  const handleEliminarRutina = (id) => {
    Alert.alert(
      "Eliminar Rutina",
      "¿Estás seguro de que deseas eliminar esta rutina? Esta acción no se puede deshacer.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(`${BACKEND_URL}/rutinas/${id}`, {
                method: "DELETE",
              });
              if (response.ok) {
                // Si se borró en el backend, recargamos la lista
                cargarRutinas();
                Alert.alert("Éxito", "Rutina eliminada correctamente");
              } else {
                Alert.alert("Error", "No se pudo eliminar la rutina.");
              }
            } catch (error) {
              console.error("Error al eliminar:", error);
              Alert.alert("Error", "Revisa tu conexión al servidor.");
            }
          },
        },
      ],
    );
  };

  const handleEditarRutina = (rutina) => {
    navigation.navigate("CreateRoutine", { rutinaEditar: rutina });
  };

  const renderRutina = ({ item }) => (
    <TouchableOpacity
      // Si estaActiva es false, la tarjeta se pone un poco transparente para notar que está oculta
      style={[styles.rutinaCard, item.estaActiva === false && { opacity: 0.5 }]}
      onPress={() => navigation.navigate("RoutineDetail", { rutina: item })}
    >
      <View style={styles.cardTopRow}>
        <View style={styles.infoIzquierda}>
          <View style={styles.playIconContainer}>
            <Ionicons name="play" size={24} color="#FFF" />
          </View>
          <View style={styles.titleContainer}>
            <Text style={styles.rutinaTitulo} numberOfLines={1}>
              {item.titulo}
            </Text>
            <View style={styles.clientesBadge}>
              <Ionicons name="people" size={14} color={theme.textSecondary} />
              <Text style={styles.clientesText}>
                {/* Si no tienes clientesAsignados en la BD, mostramos un 0 por defecto */}
                {item.clientesAsignados || 0} Clientes asignados
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.accionesContainer}>
          <TouchableOpacity
            style={styles.btnAccion}
            onPress={() => handleEditarRutina(item)}
          >
            <Ionicons name="pencil" size={20} color={theme.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnAccion}
            onPress={() => handleEliminarRutina(item._id)} // <-- Usamos _id de MongoDB
          >
            <Ionicons
              name="trash"
              size={20}
              color={theme.danger || "#FF3B30"}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.rutinaStatsRow}>
        <View style={styles.statItem}>
          <Ionicons name="bar-chart-outline" size={16} color={theme.primary} />
          <Text style={styles.statText}>{item.nivel}</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="time-outline" size={16} color={theme.primary} />
          <Text style={styles.statText}>{item.tiempo} min</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="flame-outline" size={16} color={theme.primary} />
          <Text style={styles.statText}>{item.calorias} kcal</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Mis Rutinas Creadas</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
          color={theme.textSecondary}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar mis rutinas..."
          placeholderTextColor={theme.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons
              name="close-circle"
              size={20}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      {cargando ? (
        <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={rutinasFiltradas}
          keyExtractor={(item) => item._id} // <-- Identificador único de MongoDB
          renderItem={renderRutina}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          // --- ESTO PERMITE RECARGAR DESLIZANDO HACIA ABAJO ---
          refreshControl={
            <RefreshControl
              refreshing={cargando}
              onRefresh={cargarRutinas}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="videocam-outline" size={60} color={theme.border} />
              <Text style={styles.emptyText}>
                No has creado ninguna rutina aún.
              </Text>
            </View>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("CreateRoutine")}
      >
        <Ionicons name="add" size={28} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: Platform.OS === "ios" ? 60 : 40,
      paddingBottom: 20,
      paddingHorizontal: 15,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    headerTitle: { fontSize: 20, fontWeight: "bold", color: theme.textPrimary },
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.card,
      margin: 20,
      borderRadius: 12,
      paddingHorizontal: 15,
      height: 50,
      borderWidth: 1,
      borderColor: theme.border,
    },
    searchIcon: { marginRight: 10 },
    searchInput: { flex: 1, color: theme.textPrimary, fontSize: 16 },
    listContent: { paddingHorizontal: 20, paddingBottom: 80 },
    rutinaCard: {
      backgroundColor: theme.card,
      padding: 15,
      marginBottom: 15,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: theme.border,
      elevation: 2,
      shadowColor: "#000",
      shadowOpacity: 0.05,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
    },
    cardTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 15,
    },
    infoIzquierda: { flexDirection: "row", alignItems: "center", flex: 1 },
    playIconContainer: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: theme.primary,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 15,
      paddingLeft: 4,
    },
    titleContainer: { flex: 1, paddingRight: 10 },
    rutinaTitulo: {
      color: theme.textPrimary,
      fontSize: 18,
      fontWeight: "bold",
      marginBottom: 4,
    },
    clientesBadge: { flexDirection: "row", alignItems: "center" },
    clientesText: { color: theme.textSecondary, fontSize: 13, marginLeft: 5 },
    accionesContainer: { flexDirection: "row", gap: 10, paddingTop: 5 },
    btnAccion: { padding: 5 },
    rutinaStatsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: 15,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    statItem: { flexDirection: "row", alignItems: "center" },
    statText: {
      color: theme.textPrimary,
      fontSize: 14,
      marginLeft: 6,
      fontWeight: "500",
    },
    emptyContainer: {
      alignItems: "center",
      justifyContent: "center",
      marginTop: 80,
    },
    emptyText: { color: theme.textSecondary, marginTop: 15, fontSize: 16 },
    fab: {
      position: "absolute",
      width: 60,
      height: 60,
      alignItems: "center",
      justifyContent: "center",
      right: 20,
      bottom: 20,
      backgroundColor: theme.primary,
      borderRadius: 30,
      elevation: 5,
      shadowColor: "#000",
      shadowOpacity: 0.3,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },
  });