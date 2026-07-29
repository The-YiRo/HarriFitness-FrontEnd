import React from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useTheme } from "../../context/ThemeContext";

// 1. Importamos los paneles desde la nueva carpeta (Asegúrate de crearlos)
import AdminDashboard from "../../components/dashboard/AdminDashboard";
import EditorDashboard from "../../components/dashboard/EditorDashboard";
import ModeratorDashboard from "../../components/dashboard/ModeratorDashboard";
import TrainerDashboard from "../../components/dashboard/TrainerDashboard";
import UserDashboard from "../../components/dashboard/UserDashboard";

export default function Progress({ userRole, navigation }) {
  const { theme } = useTheme();

  // Mientras carga el rol de AsyncStorage, mostramos el circulito
  if (!userRole) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const rolActual = userRole.toLowerCase();

  // 2. CONTROLADOR DE TRÁFICO: Redirige al panel exacto
  switch (rolActual) {
    case "admin":
      return <AdminDashboard navigation={navigation} />;
      
    case "moderator":
      return <ModeratorDashboard navigation={navigation} />;
      
    case "trainer":
      return <TrainerDashboard navigation={navigation} />;
      
    case "editor":
      return <EditorDashboard navigation={navigation} />;
      
    case "user":
    default:
      return <UserDashboard navigation={navigation} />;
  }
}

const styles = StyleSheet.create({
  center: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center" 
  },
});