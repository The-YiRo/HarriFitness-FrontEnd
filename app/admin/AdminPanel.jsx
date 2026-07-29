import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage"; // Importante para el token
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";

// Importamos el modal que ya tienes creado
import RoleSelectorModal from "../../components/ui/RoleSelectorModal";

export default function AdminPanel({ navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Estados para controlar el modal de cambio de rol
  const [modalVisible, setModalVisible] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  
  const rolesDisponibles = ["user", "editor", "trainer", "moderator", "admin"];

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const cargarUsuarios = async () => {
    try {
      // Necesitamos enviar el token para autenticar que somos Admin
      const token = await AsyncStorage.getItem("userToken"); 
      const response = await fetch(`${BACKEND_URL}/admin/usuarios`, {
        headers: { "x-auth-token": token }
      });

      if (response.ok) {
        const data = await response.json();
        setUsuarios(data);
      } else {
        const errorText = await response.text();
        console.error(`🚨 Error del servidor | Status: ${response.status} | Detalle: ${errorText}`);
      }
    } catch (error) {
      console.error("Error de red:", error);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalRol = (idUsuario) => {
    setUsuarioSeleccionado(idUsuario);
    setModalVisible(true);
  };

  const cambiarRolUsuario = async (nuevoRol) => {
    setModalVisible(false);
    if (!usuarioSeleccionado) return;

    try {
      const token = await AsyncStorage.getItem("userToken");
      const response = await fetch(`${BACKEND_URL}/admin/usuarios/${usuarioSeleccionado}/rol`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "x-auth-token": token 
        },
        body: JSON.stringify({ role: nuevoRol }),
      });

      if (response.ok) {
        // Todo salió perfecto
        setUsuarios((prevUsuarios) =>
          prevUsuarios.map((user) =>
            user._id === usuarioSeleccionado ? { ...user, roles: [nuevoRol] } : user
          )
        );
        Alert.alert("¡Éxito!", `Rol cambiado a ${nuevoRol.toUpperCase()} correctamente.`);
      } else {
        // Capturamos el error real del backend 
        const errorData = await response.json().catch(() => null);
        const mensajeError = errorData?.mensaje || `Error del servidor: Status ${response.status}`;
        console.log("Fallo al cambiar rol:", mensajeError);
        Alert.alert("Error", mensajeError);
      }
    } catch (error) {
      console.error("Error cambiando rol:", error);
      Alert.alert("Error", "Problema de conexión con el servidor. Verifica que Node esté encendido.");
    } finally {
      setUsuarioSeleccionado(null);
    }
  };

  const handleDarDeBaja = (idUsuario, nombre, estaBaneado) => {
    const accion = estaBaneado ? "Desbloquear" : "Suspender";
    const mensajeAlerta = estaBaneado 
      ? `¿Quieres restablecer el acceso a ${nombre || "este usuario"}?`
      : `¿Estás seguro de suspender a ${nombre || "este usuario"}? No podrá iniciar sesión.`;

    Alert.alert(
      `${accion} Usuario`, 
      mensajeAlerta,
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: accion, 
          style: estaBaneado ? "default" : "destructive", 
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("userToken");
              // 🔥 CORRECCIÓN: Usamos tu ruta exacta de toggle-ban
              const response = await fetch(`${BACKEND_URL}/admin/usuarios/${idUsuario}/toggle-ban`, {
                method: "PUT",
                headers: { "x-auth-token": token }
              });

              if (response.ok) {
                const data = await response.json();
                // Actualizamos visualmente el estado en la lista
                setUsuarios((prev) =>
                  prev.map((user) =>
                    user._id === idUsuario ? { ...user, baneado: data.baneado } : user
                  )
                );
                Alert.alert("Éxito", data.mensaje);
              } else {
                const errorData = await response.json();
                Alert.alert("Error", errorData.mensaje || "No se pudo realizar la acción.");
              }
            } catch (error) {
              console.error("Error al cambiar estado:", error);
              Alert.alert("Error", "Fallo de conexión.");
            }
          } 
        }
      ]
    );
  };

  if (cargando) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.titulo}>Panel de Usuarios</Text>
      </View>

      <FlatList
        data={usuarios}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 15 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardInfo}>
              <Text style={styles.nombre}>{item.name || "Sin nombre"}</Text>
              <Text style={styles.correo}>{item.email}</Text>
            </View>
            
            <View style={styles.actionsContainer}>
              
              <TouchableOpacity 
                style={styles.rolBadge} 
                onPress={() => abrirModalRol(item._id)}
              >
                <Text style={styles.rolTexto}>{(item.roles[0] || "user").toUpperCase()}</Text>
                <Ionicons name="pencil" size={14} color={theme.primary} style={styles.iconoEdicion} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.btnBaja, item.baneado && { backgroundColor: theme.success || "#28a745" }]} 
                onPress={() => handleDarDeBaja(item._id, item.name, item.baneado)}
              >
                <Ionicons name={item.baneado ? "person-add" : "person-remove"} size={16} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={{ color: theme.textSecondary, textAlign: 'center', marginTop: 20 }}>
            No se encontraron usuarios.
          </Text>
        }
      />

      <RoleSelectorModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        availableRoles={rolesDisponibles}
        onSelectRole={cambiarRolUsuario}
      />
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    center: { justifyContent: "center", alignItems: "center" },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: 50,
      paddingBottom: 20,
      paddingHorizontal: 20,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    backButton: { marginRight: 15 },
    titulo: { fontSize: 22, fontWeight: "bold", color: theme.textPrimary },
    card: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 12,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: theme.border,
    },
    cardInfo: { flex: 1 },
    nombre: { fontSize: 16, fontWeight: "bold", color: theme.textPrimary },
    correo: { fontSize: 14, color: theme.textSecondary, marginTop: 2 },
    actionsContainer: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    rolBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.primary + "30",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
    },
    rolTexto: { color: theme.primary, fontWeight: "bold", fontSize: 12 },
    iconoEdicion: { marginLeft: 6 },
    btnBaja: {
      backgroundColor: theme.danger || "#E74C3C", // Usa un color de alerta
      width: 34,
      height: 34,
      borderRadius: 17,
      justifyContent: "center",
      alignItems: "center",
    }
  });