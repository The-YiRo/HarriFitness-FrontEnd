import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BackButton from "../../components/buttons/BackButton";
import EditIcon from "../../components/buttons/EditIcon";
import EditModal from "../../components/ui/EditModal";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";

export default function BodyMeasurements({ navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const unidades = {
    Altura: "m",
    Peso: "kg",
  };

  const [medidas, setMedidas] = useState([
    { id: "1", nombre: "Altura", valor: "0.00", fecha: "---" },
    { id: "2", nombre: "Peso", valor: "0", fecha: "---" },
  ]);

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [idToEdit, setIdToEdit] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState(null);

  // Formatear fecha actual (Ej: "06 Jul")
  const obtenerFechaHoy = () => {
    return new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }).replace('.', '');
  };

  // 1. CARGAR DATOS DESDE EL BACKEND
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const uid = await AsyncStorage.getItem("userId");
        const token = await AsyncStorage.getItem("userToken"); // Por si tu backend luego lo exige
        
        if (uid) setUserId(uid);

        const res = await fetch(`${BACKEND_URL}/perfil/${uid}`, {
          headers: { "x-auth-token": token } 
        });
        
        if (res.ok) {
          const data = await res.json();
          setMedidas([
            { id: "1", nombre: "Altura", valor: data.estadisticas?.altura || "0.00", fecha: "Hoy" },
            { id: "2", nombre: "Peso", valor: data.estadisticas?.peso || "0", fecha: "Hoy" },
          ]);
        }
      } catch (error) {
        console.error("Error cargando medidas:", error);
      } finally {
        setIsLoading(false);
      }
    };

    cargarDatos();
  }, []);

  const handleOpenEdit = (id) => {
    setIdToEdit(id);
    setIsModalVisible(true);
  };

  // 2. GUARDAR CAMBIOS EN EL BACKEND
  const handleSave = async (nuevoValor) => {
    let valorLimpio = nuevoValor.replace(",", ".");
    valorLimpio = valorLimpio.replace(/[^0-9.]/g, "");

    if (valorLimpio === "" || valorLimpio === ".") return;

    // Preparamos qué dato enviar a Node
    const esAltura = idToEdit === "1";
    const payload = esAltura ? { altura: valorLimpio } : { peso: valorLimpio };

    try {
      // Petición PUT a tu ruta dinámica
      const res = await fetch(`${BACKEND_URL}/perfil/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        Alert.alert("Error", "No se pudo actualizar la medida.");
        return;
      }

      // Si el backend responde bien, actualizamos la pantalla
      setMedidas((prev) =>
        prev.map((item) =>
          item.id === idToEdit
            ? { ...item, valor: valorLimpio, fecha: obtenerFechaHoy() }
            : item,
        ),
      );
    } catch (error) {
      Alert.alert("Error", "Revisa tu conexión a internet.");
    } finally {
      setIsModalVisible(false);
    }
  };

  return (
    <View style={styles.container}>
      <BackButton />
      <Text style={styles.headerTitle}>Medidas Corporales</Text>

      {isLoading ? (
        <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 50 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {medidas.map((item) => (
            <View key={item.id} style={styles.card}>
              <View>
                <Text style={styles.nombre}>{item.nombre}</Text>
                <Text style={styles.fecha}>
                  Última actualización: {item.fecha}
                </Text>
              </View>
              <View style={styles.valorContainer}>
                <Text style={styles.valor}>
                  {item.valor.replace(".", ",")} {unidades[item.nombre]}
                </Text>
                <EditIcon onPress={() => handleOpenEdit(item.id)} />
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <EditModal
        visible={isModalVisible}
        title={idToEdit === "1" ? "Editar Altura" : "Editar Peso"}
        placeholder={idToEdit === "1" ? "Ej: 1,75" : "Ej: 85,5"}
        onClose={() => setIsModalVisible(false)}
        onSave={handleSave}
      />
    </View>
  );
}

// ... tus estilos getStyles se mantienen exactamente igual ...
const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, paddingTop: 50 },
    headerTitle: { fontSize: 24, fontWeight: "bold", color: theme.textPrimary, marginHorizontal: 20, marginBottom: 20 },
    scrollContent: { paddingHorizontal: 20 },
    card: { backgroundColor: theme.card, padding: 20, borderRadius: 15, marginBottom: 15, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    nombre: { fontSize: 18, fontWeight: "bold", color: theme.textPrimary },
    fecha: { fontSize: 12, color: theme.textSecondary, marginTop: 4 },
    valorContainer: { flexDirection: "row", alignItems: "center" },
    valor: { fontSize: 18, fontWeight: "bold", color: theme.primary, marginRight: 15 },
  });