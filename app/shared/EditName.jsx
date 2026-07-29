import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BackButton from "../../components/buttons/BackButton";
import VerificationModal from "../../components/ui/VerificationModal";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";

export default function EditName({ navigation }) {
  const [newName, setNewName] = useState("");
  const [isVerifyVisible, setIsVerifyVisible] = useState(false);

  const { theme } = useTheme();
  const styles = getStyles(theme);

  const handleVerify = async (code) => {
    if (code.length !== 6) {
      Alert.alert("Error", "El código debe tener 6 dígitos.");
      return;
    }

    setIsVerifyVisible(false); // Cerramos el modal rápido
    
    try {
      const token = await AsyncStorage.getItem("userToken");

      const response = await fetch(`${BACKEND_URL}/perfil/datos`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token,
        },
        body: JSON.stringify({
          name: newName.trim(),
          codigoOtp: code
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setTimeout(() => {
          Alert.alert("Error", data.mensaje || "No se pudo actualizar el nombre.");
        }, 500);
        return;
      }

      await AsyncStorage.setItem("userName", newName.trim());

      setTimeout(() => {
        Alert.alert("Éxito", "Nombre actualizado correctamente.");
        navigation.goBack();
      }, 500);

    } catch (error) {
      console.error("Error de servidor:", error);
      setTimeout(() => {
        Alert.alert("Error", "Problema de conexión con el servidor.");
      }, 500);
    }
  };

  return (
    <View style={styles.container}>
      <BackButton />
      <Text style={styles.headerTitle}>Cambiar Nombre</Text>

      <View style={styles.content}>
        <Text style={styles.label}>Nuevo nombre</Text>
        <TextInput
          style={styles.input}
          placeholder="Ej: Ángel"
          placeholderTextColor={theme.textSecondary}
          value={newName}
          onChangeText={setNewName}
          autoFocus
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={async () => {
            if (newName.trim().length > 0) {
              try {
                const token = await AsyncStorage.getItem("userToken");
                const response = await fetch(`${BACKEND_URL}/perfil/solicitar-codigo`, {
                  method: "POST",
                  headers: { "x-auth-token": token }
                });

                if (response.ok) {
                  Alert.alert("Código Enviado", "Revisa tu correo electrónico.");
                  setIsVerifyVisible(true); // Abrimos el modal
                } else {
                  Alert.alert("Error", "No se pudo solicitar el código.");
                }
              } catch (error) {
                Alert.alert("Error", "Problemas de red.");
              }

            } else {
              Alert.alert("Error", "Por favor ingresa un nombre válido");
            }
          }}
        >
          <Text style={styles.saveButtonText}>Guardar cambios</Text>
        </TouchableOpacity>
      </View>

      <VerificationModal
        visible={isVerifyVisible}
        onClose={() => setIsVerifyVisible(false)}
        onVerify={handleVerify}
      />
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
      paddingTop: 50,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginHorizontal: 20,
      marginBottom: 20,
    },
    content: {
      padding: 20,
      backgroundColor: theme.card,
      margin: 20,
      borderRadius: 15,
      elevation: 2,
      shadowColor: "#000",
      shadowOpacity: 0.05,
      shadowRadius: 10,
    },
    label: {
      fontSize: 14,
      color: theme.textSecondary,
      marginBottom: 10,
    },
    input: {
      borderBottomWidth: 1,
      borderColor: theme.border,
      padding: 10,
      fontSize: 18,
      color: theme.textPrimary,
    },
    saveButton: {
      marginTop: 30,
      backgroundColor: theme.primary,
      padding: 15,
      borderRadius: 10,
      alignItems: "center",
    },
    saveButtonText: {
      color: "#FFFFFF",
      fontWeight: "bold",
      fontSize: 16,
    },
  });