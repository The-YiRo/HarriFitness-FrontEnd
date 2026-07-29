import React, { useState, useEffect, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import RoleSelectorModal from "../../components/ui/RoleSelectorModal";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";

export default function Profile({ navigation, onLogoutPress, onRoleChange }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // --- ESTADOS ---
  const [isRoleModalVisible, setIsRoleModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [isRealAdmin, setIsRealAdmin] = useState(false);

  // Controla la etiqueta visual del rol
  const [rolActivoVista, setRolActivoVista] = useState("...");

  const [userData, setUserData] = useState({
    _id: "",
    nombre: "Cargando...",
    email: "...",
    roles: ["user"], 
    peso: "0",
    altura: "0.00",
    racha: "0",
  });

  // 🔥 Formulario limpio: Solo Peso y Altura
  const [editForm, setEditForm] = useState({ peso: "", altura: "" });

  const cargarPerfil = async () => {
    try {
      const userId = await AsyncStorage.getItem("userId");
      if (!userId) return;

      const response = await fetch(`${BACKEND_URL}/perfil/${userId}`);
      
      if (response.ok) {
        const data = await response.json();
        const rolesDesdeBD = data.roles || ["user"];

        if (rolesDesdeBD.includes("admin")) {
          setIsRealAdmin(true);
        }
        
        await AsyncStorage.setItem("userName", data.name || data.nombre);

        setUserData({
          _id: data._id,
          nombre: data.name || data.nombre,
          email: data.email,
          roles: rolesDesdeBD,
          peso: data.estadisticas?.peso || "0",
          altura: data.estadisticas?.altura || "0.00",
          racha: data.estadisticas?.racha || "0",
        });

        const rolActualMemoria = await AsyncStorage.getItem("userRole");
        setRolActivoVista(rolActualMemoria || rolesDesdeBD[0]);
      }
    } catch (error) {
      console.error("Error al cargar el perfil:", error);
    } finally {
      setCargando(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      cargarPerfil();
    }, [])
  );

  const maskEmail = (email) => {
    if (!email || !email.includes("@")) return email;
    const [name, domain] = email.split("@");
    if (name.length <= 3) return `${name[0]}***@${domain}`;
    return `${name.substring(0, 2)}***${name.substring(name.length - 1)}@${domain}`;
  };

  // --- GUARDADO RÁPIDO PARA MEDIDAS (SIN CÓDIGO) ---
  const guardarCambios = async () => {
    if (!editForm.peso.trim() || !editForm.altura.trim()) {
      Alert.alert("Error", "El peso y la estatura no pueden estar vacíos");
      return;
    }

    setGuardando(true);
    try {
      const token = await AsyncStorage.getItem("userToken");
      const response = await fetch(`${BACKEND_URL}/perfil/${userData._id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "x-auth-token": token 
        },
        body: JSON.stringify({
          peso: editForm.peso,
          altura: editForm.altura,
        }),
      });

      if (response.ok) {
        setUserData({ ...userData, peso: editForm.peso, altura: editForm.altura });
        setIsEditModalVisible(false);
        setTimeout(() => Alert.alert("¡Éxito!", "Medidas corporales actualizadas"), 500);
      } else {
        Alert.alert("Error", "No se pudieron actualizar las medidas");
      }
    } catch (error) {
      Alert.alert("Error", "Problema de conexión con el servidor");
    } finally {
      setGuardando(false);
    }
  };

  const abrirModalEdicion = () => {
    setEditForm({
      peso: userData.peso.toString(),
      altura: userData.altura.toString(),
    });
    setIsEditModalVisible(true);
  };

  // AQUÍ ESTÁ EL CAMBIO CLAVE PARA PROTEGER LA HUELLA 
  const Logout = () => {
    Alert.alert("Cerrar Sesión", "¿Estás seguro de que deseas salir?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Salir",
        style: "destructive",
        onPress: async () => {
          // Eliminamos solo la sesión actual, pero respetamos la config de huella
          await AsyncStorage.removeItem("userToken");
          await AsyncStorage.removeItem("userRole");
          await AsyncStorage.removeItem("userId");
          await AsyncStorage.removeItem("userName");
          
          if (onLogoutPress) onLogoutPress();
        },
      },
    ]);
  };

  const handleRoleSelection = async (selectedRole) => {
    setIsRoleModalVisible(false); 

    try {
      await AsyncStorage.setItem("userRole", selectedRole);
      setRolActivoVista(selectedRole);
      Alert.alert("Vista Actualizada", `Ahora navegas con la interfaz de ${selectedRole.toUpperCase()}`);
      if (onRoleChange) {
        onRoleChange(selectedRole);
      }
    } catch (error) {
      console.error("Error cambiando de vista:", error);
      Alert.alert("Error", "Problema al cambiar la vista local.");
    }
  };

  if (cargando) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.contenedor_avatar}>
          <Ionicons name="person-circle-outline" size={100} color={theme.textPrimary} />
        </View>
        <Text style={styles.Texto_nombre}>{userData.nombre}</Text>
        <Text style={styles.Texto_correo}>{maskEmail(userData.email)}</Text>
        
        <View style={styles.rolBadge}>
          <Text style={styles.rolTexto}>{rolActivoVista.toUpperCase()}</Text>
        </View>

        <TouchableOpacity style={styles.btnEditar} onPress={abrirModalEdicion}>
          <Ionicons name="pencil" size={16} color="#FFF" />
          <Text style={styles.textoBtnEditar}>Actualizar Medidas</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contenedor_estatus}>
        <View style={styles.estado_box}>
          <Text style={styles.validar}>{userData.peso} Kg</Text>
          <Text style={styles.label_estatus}>Peso</Text>
        </View>
        <View style={styles.estado_dividir} />
        <View style={styles.estado_box}>
          <Text style={styles.validar}>{userData.altura} m</Text>
          <Text style={styles.label_estatus}>Estatura</Text>
        </View>
        <View style={styles.estado_dividir} />
        <View style={styles.estado_box}>
          <Text style={styles.validar}>{userData.racha}</Text>
          <Text style={styles.label_estatus}>Racha (Días)</Text>
        </View>
      </View>

      <View style={styles.menu_contenedor}>
        {rolActivoVista === "admin" && (
          <TouchableOpacity 
            style={styles.menu_items_admin} 
            onPress={() => navigation.getParent()?.navigate("AdminPanel")}
          >
            <Ionicons name="shield-checkmark-outline" size={24} color={theme.primary} />
            <Text style={[styles.menu_texto, { color: theme.primary, fontWeight: 'bold' }]}>
              Panel de Administración
            </Text>
            <Ionicons name="chevron-forward" size={24} color={theme.primary} style={styles.menuArrow} />
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.menu_items} onPress={() => navigation.getParent()?.navigate("Settings")}>
          <Ionicons name="settings-outline" size={24} color={theme.textPrimary} />
          <Text style={styles.menu_texto}>Configuración</Text>
          <Ionicons name="chevron-forward" size={24} color={theme.textSecondary} style={styles.menuArrow} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menu_items} onPress={() => navigation.getParent()?.navigate("AiSettings")}>
          <Ionicons name="hardware-chip-outline" size={24} color={theme.textPrimary} />
          <Text style={styles.menu_texto}>HarriBot Settings</Text>
          <Ionicons name="chevron-forward" size={24} color={theme.textSecondary} style={styles.menuArrow} />
        </TouchableOpacity>

        {((userData.roles && userData.roles.length > 1) || isRealAdmin) && (
          <TouchableOpacity style={styles.menu_items} onPress={() => setIsRoleModalVisible(true)}>
            <Ionicons name="swap-horizontal-outline" size={24} color={theme.textPrimary} />
            <Text style={styles.menu_texto}>Cambiar de Perfil (Vista)</Text>
            <Ionicons name="chevron-forward" size={24} color={theme.textSecondary} style={styles.menuArrow} />
          </TouchableOpacity>
        )}

        <TouchableOpacity style={[styles.menu_items, styles.logoutItem]} onPress={Logout}>
          <Ionicons name="log-out-outline" size={24} color={theme.danger} />
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={isEditModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalFondo}>
          <View style={styles.modalContenedor}>
            <Text style={styles.modalTitulo}>Actualizar Medidas</Text>

            <View style={styles.modalFila}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={styles.modalLabel}>Peso (Kg)</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editForm.peso}
                  onChangeText={(text) => setEditForm({ ...editForm, peso: text.replace(/[^0-9.]/g, "") })}
                  keyboardType="numeric"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Estatura (m)</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editForm.altura}
                  onChangeText={(text) => setEditForm({ ...editForm, altura: text.replace(/[^0-9.]/g, "") })}
                  keyboardType="numeric"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
            </View>

            <View style={styles.modalBotones}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.border }]}
                onPress={() => setIsEditModalVisible(false)}
                disabled={guardando}
              >
                <Text style={{ color: theme.textPrimary, fontWeight: "bold" }}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.primary }]}
                onPress={guardarCambios}
                disabled={guardando}
              >
                {guardando ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={{ color: "#FFF", fontWeight: "bold" }}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <RoleSelectorModal
        visible={isRoleModalVisible}
        onClose={() => setIsRoleModalVisible(false)}
        availableRoles={
          isRealAdmin 
            ? ["user", "editor", "trainer", "moderator", "admin"] 
            : userData.roles
        } 
        onSelectRole={handleRoleSelection}
      />

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// Estilos
function getStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: {
      alignItems: "center",
      paddingVertical: 30,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    contenedor_avatar: { marginBottom: 10 },
    Texto_nombre: {
      fontSize: 24,
      fontWeight: "bold",
      color: theme.textPrimary,
    },
    Texto_correo: { fontSize: 14, color: theme.textSecondary, marginBottom: 10 },
    rolBadge: {
      backgroundColor: theme.primary + "30",
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 15,
      marginBottom: 15,
    },
    rolTexto: {
      color: theme.primary,
      fontWeight: "bold",
      fontSize: 12,
    },
    btnEditar: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.primary,
      paddingHorizontal: 20,
      paddingVertical: 8,
      borderRadius: 20,
    },
    textoBtnEditar: {
      color: "#FFF",
      fontWeight: "bold",
      marginLeft: 5,
    },
    contenedor_estatus: {
      flexDirection: "row",
      backgroundColor: theme.card,
      margin: 15,
      borderRadius: 12,
      paddingVertical: 15,
      elevation: 2,
      shadowColor: "#000",
      shadowOpacity: 0.1,
      shadowRadius: 5,
      justifyContent: "space-evenly",
    },
    estado_box: { alignItems: "center", flex: 1 },
    validar: { fontSize: 18, fontWeight: "bold", color: theme.textPrimary },
    label_estatus: { fontSize: 12, color: theme.textSecondary, marginTop: 4 },
    estado_dividir: {
      width: 1,
      backgroundColor: theme.border,
      height: "80%",
      alignSelf: "center",
    },
    menu_contenedor: {
      marginTop: 10,
      backgroundColor: theme.card,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: theme.border,
    },
    menu_items: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 15,
      paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    menu_items_admin: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 15,
      paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      backgroundColor: theme.primary + "10",
    },
    menu_texto: {
      flex: 1,
      fontSize: 16,
      color: theme.textPrimary,
      marginLeft: 15,
    },
    menuArrow: { marginLeft: "auto" },
    logoutItem: { borderBottomWidth: 0, marginTop: 10 },
    logoutText: {
      flex: 1,
      fontSize: 16,
      color: theme.danger,
      marginLeft: 15,
      fontWeight: "bold",
    },
    modalFondo: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "center",
      alignItems: "center",
    },
    modalContenedor: {
      width: "85%",
      backgroundColor: theme.card,
      borderRadius: 20,
      padding: 20,
      elevation: 5,
    },
    modalTitulo: {
      fontSize: 20,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 20,
      textAlign: "center",
    },
    modalLabel: {
      fontSize: 14,
      color: theme.textSecondary,
      marginBottom: 5,
      marginTop: 10,
    },
    modalInput: {
      backgroundColor: theme.background,
      color: theme.textPrimary,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 10,
      paddingHorizontal: 15,
      paddingVertical: 10,
      fontSize: 16,
    },
    modalFila: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    modalBotones: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 25,
    },
    modalBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      alignItems: "center",
      marginHorizontal: 5,
    },
  });
}