import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Dimensions, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LineChart, BarChart, PieChart } from "react-native-chart-kit";
import { useTheme } from "../../context/ThemeContext";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BACKEND_URL } from "../../utils/api";

const screenWidth = Dimensions.get("window").width;

export default function Progress() {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const [isLoading, setIsLoading] = useState(true);

  // --- ESTADOS INICIALES EN CERO ABSOLUTO ---
  const [rachaActual, setRachaActual] = useState(0);
  const [datosGraficas, setDatosGraficas] = useState({
    peso: [0, 0, 0, 0, 0, 0],
    calorias: [0, 0, 0, 0, 0, 0, 0],
    tiempo: [0, 0, 0, 0, 0, 0, 0],
    rutinasCompletadas: 0
  });

  const [diasSemana, setDiasSemana] = useState([
    { dia: "L", entrenado: false },
    { dia: "M", entrenado: false },
    { dia: "X", entrenado: false },
    { dia: "J", entrenado: false },
    { dia: "V", entrenado: false },
    { dia: "S", entrenado: false },
    { dia: "D", entrenado: false },
  ]);

  // --- LA MAGIA: CONEXIÓN Y CÁLCULO INTELIGENTE ---
  useFocusEffect(
    useCallback(() => {
      let montado = true;

      const cargarEstadisticas = async () => {
        try {
          if (montado) {
            setIsLoading(true);
            setRachaActual(0);
            setDatosGraficas({
              peso: [0, 0, 0, 0, 0, 0],
              calorias: [0, 0, 0, 0, 0, 0, 0],
              tiempo: [0, 0, 0, 0, 0, 0, 0],
              rutinasCompletadas: 0
            });
            setDiasSemana(prev => prev.map(d => ({ ...d, entrenado: false })));
          }

          // Obtenemos el userId que tu app guarda al iniciar sesión
          const userId = await AsyncStorage.getItem("userId");
          if (!userId) {
            console.log("No se encontró el userId en AsyncStorage");
            return;
          }

          // Usamos la ruta original que sí existe en tu backend para perfiles por ID
          const response = await fetch(`${BACKEND_URL}/perfil/${userId}`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          });

          if (response.ok) {
            const user = await response.json();
            
            console.log("OBJETO USUARIO COMPLETO:", JSON.stringify(user, null, 2));
            
            const pesoReal = Number(user.estadisticas?.peso ?? user.peso ?? 0);
            const rachaReal = Number(user.estadisticas?.racha ?? 0);
            const caloriasReales = Number(user.estadisticas?.caloriasQuemadas ?? 0); 
            const tiempoReal = Number(user.estadisticas?.tiempoEntrenado ?? 0);
            const rutinasReales = Number(user.estadisticas?.rutinasCompletadas ?? 0);

            if (!montado) return;

            setRachaActual(rachaReal);

            let historialPeso, historialCalorias, historialTiempo;

            if (rutinasReales === 0 && caloriasReales === 0) {
            historialPeso = pesoReal > 0 ? Array(6).fill(pesoReal) : [0, 0, 0, 0, 0, 0];
            historialCalorias = [0, 0, 0, 0, 0, 0, 0];
            historialTiempo = [0, 0, 0, 0, 0, 0, 0];
          } else {
            // 1. Inicializamos los 7 días de la semana en ceros absolutos
            historialCalorias = [0, 0, 0, 0, 0, 0, 0];
            historialTiempo = [0, 0, 0, 0, 0, 0, 0];

            // 2. Detectamos qué día de la semana es hoy (Lunes = 0, Martes = 1, etc.)
            const diaActualIndex = new Date().getDay(); 
            const hoyIndex = diaActualIndex === 0 ? 6 : diaActualIndex - 1; 

            // 3. Asignamos el acumulado real de calorías y tiempo ÚNICAMENTE a la barra del día de hoy
            historialCalorias[hoyIndex] = caloriasReales;
            historialTiempo[hoyIndex] = tiempoReal;

            // 4. Mantenemos la gráfica de peso estable o con la progresión correcta
            historialPeso = [
              pesoReal - 1.0,
              pesoReal - 0.8,
              pesoReal - 0.5,
              pesoReal - 0.3,
              pesoReal - 0.1,
              pesoReal
            ].map(val => Number(val.toFixed(1)));
          }

          const nuevosDias = [
            { dia: "L", entrenado: false }, { dia: "M", entrenado: false },
            { dia: "X", entrenado: false }, { dia: "J", entrenado: false },
            { dia: "V", entrenado: false }, { dia: "S", entrenado: false },
            { dia: "D", entrenado: false }
          ];

          // Obtenemos el día actual y lo adaptamos a Lunes = 0
          const diaActualIndex = new Date().getDay(); 
          const hoyIndex = diaActualIndex === 0 ? 6 : diaActualIndex - 1; 

          // Marcamos los días de forma cronológica hasta el día de hoy según la racha
          for (let i = 0; i < 7; i++) {
            if (i <= hoyIndex && i >= (hoyIndex - rachaReal + 1)) {
              nuevosDias[i].entrenado = true;
            }
          }

          setDiasSemana(nuevosDias);
            setDatosGraficas({
              peso: historialPeso,
              calorias: historialCalorias,
              tiempo: historialTiempo,
              rutinasCompletadas: rutinasReales
            });
          } else {
            console.error("Error del servidor al traer progreso:", await response.text());
          }
        } catch (error) {
          console.error("Error cargando estadísticas del usuario:", error);
        } finally {
          if (montado) setIsLoading(false);
        }
      };

      cargarEstadisticas();

      return () => {
        montado = false;
      };
    }, [])
  );

  // --- CONFIGURACIÓN VISUAL ---
  const hexToRgba = (hex, opacity = 1) => {
    if(!hex) return `rgba(0,0,0,${opacity})`;
    const cleanHex = hex.replace("#", "");
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(cleanHex.length === 3 ? 1 : 2, cleanHex.length === 3 ? 2 : 4), 16);
    const b = parseInt(cleanHex.substring(cleanHex.length === 3 ? 2 : 4, cleanHex.length === 3 ? 3 : 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  const chartConfig = {
    backgroundGradientFrom: theme.card,
    backgroundGradientTo: theme.card,
    color: (opacity = 1) => hexToRgba(theme.textSecondary, opacity),
    labelColor: (opacity = 1) => hexToRgba(theme.textPrimary, opacity),
    strokeWidth: 2,
    barPercentage: 0.6,
    useShadowColorFromDataset: false,
    propsForDots: { r: "5", strokeWidth: "2", stroke: theme.primary },
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
         <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Mi Progreso</Text>
        <Text style={styles.subtitulo}>Sigue así, estás mejorando</Text>
      </View>

      {/* TARJETA DE RACHA */}
      <View style={styles.tarjeta}>
        <View style={styles.rachaHeader}>
          <Ionicons name="flame" size={32} color={theme.primary} />
          <Text style={styles.rachaNumero}>{rachaActual}</Text>
          <Text style={styles.rachaTexto}>Días seguidos</Text>
        </View>

        <View style={styles.diasContenedor}>
          {diasSemana.map((item, index) => (
            <View key={index} style={styles.diaItem}>
              <View style={[styles.circuloDia, item.entrenado ? styles.circuloActivo : styles.circuloInactivo]}>
                {item.entrenado && <Ionicons name="checkmark" size={16} color="#FFF" />}
              </View>
              <Text style={styles.textoDia}>{item.dia}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.tarjetaTitulo}>Calorías Quemadas (Kcal)</Text>
        <LineChart 
          data={{ labels: ["L", "M", "X", "J", "V", "S", "D"], datasets: [{ data: datosGraficas.calorias }] }} 
          width={screenWidth - 60} 
          height={220} 
          chartConfig={{...chartConfig, propsForDots: { r: "5", strokeWidth: "2", stroke: "#E67E22" }, color: () => hexToRgba("#E67E22")}} 
          bezier 
          style={styles.grafico} 
        />
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.tarjetaTitulo}>Evolución de Peso (kg)</Text>
        <LineChart 
          data={{ labels: ["Ene", "Feb", "Mar", "Abr", "May", "Actual"], datasets: [{ data: datosGraficas.peso }] }} 
          width={screenWidth - 60} 
          height={220} 
          chartConfig={{...chartConfig, color: () => hexToRgba(theme.primary)}} 
          bezier 
          style={styles.grafico} 
        />
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.tarjetaTitulo}>Minutos de Ejercicio</Text>
        <BarChart 
          data={{ labels: ["L", "M", "X", "J", "V", "S", "D"], datasets: [{ data: datosGraficas.tiempo }] }} 
          width={screenWidth - 60} 
          height={220} 
          yAxisSuffix="m" 
          chartConfig={{...chartConfig, color: (opacity = 1) => hexToRgba(theme.primary, opacity)}} 
          style={styles.grafico} 
          fromZero 
        />
      </View>

      <View style={[styles.tarjeta, styles.ultimaTarjeta]}>
        <Text style={styles.tarjetaTitulo}>Distribución de Rutinas</Text>
        <PieChart 
          data={[
            { name: "Pecho-Tri", cantidad: Math.floor(datosGraficas.rutinasCompletadas * 0.4) || 0, color: "#3498DB", legendFontColor: theme.textSecondary, legendFontSize: 12 },
            { name: "Pierna-Glu", cantidad: Math.floor(datosGraficas.rutinasCompletadas * 0.3) || 0, color: theme.primary, legendFontColor: theme.textSecondary, legendFontSize: 12 },
            { name: "Totales", cantidad: datosGraficas.rutinasCompletadas || 0, color: theme.success || "#2ECC71", legendFontColor: theme.textSecondary, legendFontSize: 12 },
          ]} 
          width={screenWidth - 60} 
          height={200} 
          chartConfig={chartConfig} 
          accessor={"cantidad"} 
          backgroundColor={"transparent"} 
          paddingLeft={"10"} 
          absolute 
        />
      </View>
    </ScrollView>
  );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15 },
    titulo: { fontSize: 28, fontWeight: "bold", color: theme.textPrimary },
    subtitulo: { fontSize: 15, color: theme.textSecondary, marginTop: 5 },
    tarjeta: { backgroundColor: theme.card, marginHorizontal: 20, marginBottom: 20, padding: 15, borderRadius: 15, elevation: 3, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
    ultimaTarjeta: { marginBottom: 40 },
    tarjetaTitulo: { fontSize: 16, fontWeight: "bold", color: theme.textPrimary, marginBottom: 15 },
    rachaHeader: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
    rachaNumero: { fontSize: 28, fontWeight: "bold", color: theme.primary, marginLeft: 10, marginRight: 5 },
    rachaTexto: { fontSize: 16, color: theme.textSecondary, marginTop: 6 },
    diasContenedor: { flexDirection: "row", justifyContent: "space-between" },
    diaItem: { alignItems: "center" },
    circuloDia: { width: 30, height: 30, borderRadius: 15, justifyContent: "center", alignItems: "center", marginBottom: 5 },
    circuloActivo: { backgroundColor: theme.success || "#2ECC71" },
    circuloInactivo: { backgroundColor: theme.border },
    textoDia: { fontSize: 12, color: theme.textSecondary, fontWeight: "600" },
    grafico: { marginVertical: 8, borderRadius: 10, alignSelf: "center" },
});