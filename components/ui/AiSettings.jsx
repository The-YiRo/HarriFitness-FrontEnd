import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import BackButton from "../buttons/BackButton";
import { useTheme } from "../../context/ThemeContext"; // 1. Importamos el contexto

export default function AISettings({ navigation }) {
  const [isAiEnabled, setIsAiEnabled] = useState(true);
  const [level, setLevel] = useState("Intermedio");

  // 2. Extraemos el tema actual
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const levels = ["Básico", "Intermedio", "Experto"];

  return (
    <View style={styles.container}>
      <BackButton />
      <Text style={styles.headerTitle}>Ajustes de IA</Text>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Sección Principal */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Configuración General</Text>

          <View style={styles.row}>
            <View>
              <Text style={styles.optionTitle}>Activar HarriBot</Text>
              <Text style={styles.optionDesc}>
                Habilitar asistente inteligente
              </Text>
            </View>
            <Switch
              onValueChange={setIsAiEnabled}
              value={isAiEnabled}
              trackColor={{ false: theme.border, true: theme.primary }} // Colores dinámicos para el switch
              thumbColor={"#FFFFFF"} // El círculo (thumb) usualmente se mantiene blanco por contraste
            />
          </View>
        </View>

        {/* Sección de Nivel de Información */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Nivel de Información</Text>
          <Text style={styles.optionDesc}>
            Define qué tan detallada es la guía del bot.
          </Text>
          <View style={styles.levelContainer}>
            {levels.map((lvl) => (
              <TouchableOpacity
                key={lvl}
                style={[
                  styles.levelButton,
                  level === lvl && styles.levelButtonActive,
                ]}
                onPress={() => setLevel(lvl)}
              >
                <Text
                  style={[
                    styles.levelText,
                    level === lvl && styles.levelTextActive,
                  ]}
                >
                  {lvl}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Aviso de IA */}
        <View style={styles.infoBox}>
          <Ionicons name="alert-circle-outline" size={20} color="#E67E22" />
          <Text style={styles.infoText}>
            Nota: HarriBot, como toda inteligencia artificial, puede cometer
            errores. Por favor, verifica siempre la información importante.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// 3. Convertimos los estilos a dinámicos
const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background, // Fondo dinámico
      paddingTop: 50,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: "bold",
      color: theme.textPrimary, // Texto principal
      marginHorizontal: 20,
      marginBottom: 20,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingBottom: 30,
    },
    section: {
      backgroundColor: theme.card, // Tarjeta dinámica
      padding: 20,
      borderRadius: 15,
      marginBottom: 15,
    },
    sectionHeader: {
      fontSize: 12,
      fontWeight: "bold",
      color: theme.textSecondary, // Texto secundario
      marginBottom: 15,
      textTransform: "uppercase",
    },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    optionTitle: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.textPrimary,
    },
    optionDesc: {
      fontSize: 13,
      color: theme.textSecondary,
      marginTop: 2,
    },
    levelContainer: {
      flexDirection: "row",
      marginTop: 15,
      justifyContent: "space-between",
    },
    levelButton: {
      flex: 1,
      paddingVertical: 10,
      alignItems: "center",
      backgroundColor: theme.background, // Contraste sutil con la tarjeta
      borderRadius: 8,
      marginHorizontal: 5,
    },
    levelButtonActive: {
      backgroundColor: theme.primary, // Resaltado con color de marca
    },
    levelText: {
      fontSize: 13,
      color: theme.textSecondary,
      fontWeight: "600",
    },
    levelTextActive: {
      color: "#FFFFFF", // Texto en blanco para legibilidad sobre el primario
    },
    infoBox: {
      flexDirection: "row",
      backgroundColor: "rgba(230, 126, 34, 0.15)", // Naranja advertencia con 15% de opacidad para adaptarse
      padding: 15,
      borderRadius: 10,
      marginTop: 10,
      borderColor: "rgba(230, 126, 34, 0.3)", // Borde naranja sutil
      borderWidth: 1,
    },
    infoText: {
      fontSize: 13,
      color: theme.textPrimary, // Se usa el primario dinámico para que resalte en oscuro también
      marginLeft: 10,
      flex: 1,
    },
  });
