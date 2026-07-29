import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

// Mapa de configuración visual para cada rol posible en tu base de datos
const ROLE_CONFIG = {
  user: { name: "Usuario", icon: "person" },
  editor: { name: "Editor", icon: "create" },
  entrenador: { name: "Entrenador", icon: "barbell" },
  moderador: { name: "Moderador", icon: "shield-half" },
  admin: { name: "Administrador", icon: "settings" },
};

export default function RoleSelectorModal({
  visible,
  onClose,
  onSelectRole,
  availableRoles = [], // Recibe un array de strings con los roles del usuario, ej: ["user", "editor"]
}) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Si no se pasan roles, por defecto muestra "user" (esto evita errores de pantalla vacía)
  const rolesToDisplay = availableRoles.length > 0 ? availableRoles : ["user"];

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Selecciona tu Perfil</Text>
          <Text style={styles.modalSubtitle}>
            ¿Cómo deseas ingresar en esta sesión?
          </Text>

          <View style={styles.roleOptionsContainer}>
            {rolesToDisplay.map((roleKey) => {
              // Buscamos la configuración visual del rol, si no existe usamos datos genéricos
              const roleInfo = ROLE_CONFIG[roleKey] || {
                name: roleKey,
                icon: "person-circle-outline",
              };

              return (
                <TouchableOpacity
                  key={roleKey}
                  style={styles.roleButton}
                  onPress={() => onSelectRole(roleKey)}
                >
                  <Ionicons
                    name={roleInfo.icon}
                    size={24}
                    color={theme.primary}
                  />
                  <Text style={styles.roleButtonText}>{roleInfo.name}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.cancelModalButton} onPress={onClose}>
            <Text style={styles.cancelModalText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    modalOverlay: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "rgba(0,0,0,0.5)",
    },
    modalContent: {
      backgroundColor: theme.card,
      borderTopLeftRadius: 25,
      borderTopRightRadius: 25,
      padding: 25,
      paddingBottom: Platform.OS === "ios" ? 40 : 25,
      elevation: 5,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.1,
      shadowRadius: 10,
    },
    modalTitle: {
      fontSize: 22,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 8,
      textAlign: "center",
    },
    modalSubtitle: {
      fontSize: 14,
      color: theme.textSecondary,
      textAlign: "center",
      marginBottom: 20,
    },
    roleOptionsContainer: {
      marginBottom: 10,
      maxHeight: 300, // Evita que el modal sea demasiado grande si hay muchos roles
    },
    roleButton: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.background,
      padding: 15,
      borderRadius: 12,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: theme.border,
    },
    roleButtonText: {
      flex: 1,
      marginLeft: 15,
      fontSize: 16,
      fontWeight: "600",
      color: theme.textPrimary,
      textTransform: "capitalize",
    },
    cancelModalButton: {
      padding: 15,
      alignItems: "center",
      marginTop: 10,
    },
    cancelModalText: {
      fontSize: 16,
      color: theme.textSecondary,
      fontWeight: "bold",
    },
  });
