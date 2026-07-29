import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import BackButton from "../../components/buttons/BackButton";
import { useTheme } from "../../context/ThemeContext";

export default function Settings({ navigation }) {
  const [notifications, setNotifications] = useState(true);

  // Extraemos el tema actual, si es modo oscuro y la función para cambiarlo
  const { theme, isDarkMode, toggleTheme } = useTheme();

  // Generamos los estilos dinámicos pasándole el tema actual
  const styles = getStyles(theme);

  // Función genérica para manejar edición
  const handleEdit = (campo) => {
    Alert.alert("Editar", `Aquí abrirías un formulario para cambiar: ${campo}`);
  };

  return (
    <View style={styles.container}>
      <BackButton />
      <Text style={styles.headerTitle}>Configuración</Text>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Nueva Sección Cuenta */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Cuenta</Text>

          <TouchableOpacity
            style={styles.row}
            onPress={() => navigation.navigate("EditName")}
          >
            <Text style={styles.optionTitle}>Cambiar nombre</Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={theme.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.row, { marginTop: 20 }]}
            onPress={() => navigation.navigate("EditEmail")}
          >
            <Text style={styles.optionTitle}>Cambiar correo</Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.row, { marginTop: 20 }]}
            onPress={() => navigation.navigate("EditPhone")} // Nueva ruta
          >
            <Text style={styles.optionTitle}>Cambiar número de teléfono</Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={theme.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.row, { marginTop: 20 }]}
            onPress={() => navigation.navigate("EditPassword")}
          >
            <Text style={styles.optionTitle}>Cambiar contraseña</Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Sección General */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>General</Text>
          <View style={styles.row}>
            <Text style={styles.optionTitle}>Notificaciones</Text>
            <Switch
              onValueChange={setNotifications}
              value={notifications}
              trackColor={{ true: theme.primary, false: theme.border }}
            />
          </View>
          <View style={[styles.row, { marginTop: 20 }]}>
            <Text style={styles.optionTitle}>Modo Oscuro</Text>
            <Switch
              onValueChange={toggleTheme} // Ejecuta la función global
              value={isDarkMode} // Lee el estado global
              trackColor={{ true: theme.primary, false: theme.border }}
            />
          </View>
        </View>

        {/* Sección Soporte */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Soporte</Text>
          <TouchableOpacity
            style={styles.row}
            onPress={() => navigation.navigate("Help")}
          >
            <Text style={styles.optionTitle}>Ayuda y FAQ</Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

// Convertimos los estilos en una función que recibe el 'theme'
const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background, // Color dinámico
      paddingTop: 50,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: "bold",
      color: theme.textPrimary, // Color dinámico
      marginHorizontal: 20,
      marginBottom: 20,
    },
    scrollContent: { paddingHorizontal: 20 },
    section: {
      backgroundColor: theme.card, // Color dinámico (blanco o azul oscuro)
      padding: 20,
      borderRadius: 15,
      marginBottom: 15,
    },
    sectionHeader: {
      fontSize: 12,
      fontWeight: "bold",
      color: theme.textSecondary, // Color dinámico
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
      color: theme.textPrimary, // Color dinámico
    },
  });
