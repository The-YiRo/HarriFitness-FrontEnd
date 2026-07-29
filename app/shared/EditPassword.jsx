import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BackButton from "../../components/buttons/BackButton";
import VerificationModal from "../../components/ui/VerificationModal";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";

const PasswordInput = ({
  label,
  value,
  onChange,
  show,
  setShow,
  styles,
  theme,
}) => (
  <View>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.inputContainer}>
      <TextInput
        style={styles.input}
        secureTextEntry={!show}
        value={value}
        onChangeText={onChange}
      />
      <TouchableOpacity onPress={() => setShow(!show)}>
        <Ionicons
          name={show ? "eye-off-outline" : "eye-outline"}
          size={22}
          color={theme.textSecondary}
        />
      </TouchableOpacity>
    </View>
  </View>
);

export default function EditPassword({ navigation }) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isVerifyVisible, setIsVerifyVisible] = useState(false);

  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { theme } = useTheme();
  const styles = getStyles(theme);

  const handleVerify = async (code) => {
    if (code.length !== 6) {
      Alert.alert("Error", "El código debe tener 6 dígitos.");
      return;
    }

    setIsVerifyVisible(false);
    
    try {
      const token = await AsyncStorage.getItem("userToken");

      const response = await fetch(`${BACKEND_URL}/perfil/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token,
        },
        body: JSON.stringify({
          passwordActual: oldPassword,
          passwordNueva: newPassword,
          codigoOtp: code
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setTimeout(() => {
          Alert.alert("Error de Seguridad", data.mensaje || "No se pudo actualizar la contraseña.");
        }, 500);
        return;
      }

      setTimeout(() => {
        Alert.alert("Éxito", "Contraseña actualizada correctamente.");
        navigation.goBack();
      }, 500);

    } catch (error) {
      console.error("Error conectando al servidor:", error);
      setTimeout(() => {
        Alert.alert("Error", "Problema de conexión con el servidor.");
      }, 500);
    }
  };

  return (
    <View style={styles.container}>
      <BackButton />
      <Text style={styles.headerTitle}>Cambiar Contraseña</Text>

      <View style={styles.content}>
        <PasswordInput
          label="Contraseña actual"
          value={oldPassword}
          onChange={setOldPassword}
          show={showOld}
          setShow={setShowOld}
          styles={styles}
          theme={theme}
        />
        <View style={{ marginTop: 20 }} />
        <PasswordInput
          label="Nueva contraseña"
          value={newPassword}
          onChange={setNewPassword}
          show={showNew}
          setShow={setShowNew}
          styles={styles}
          theme={theme}
        />
        <View style={{ marginTop: 20 }} />
        <PasswordInput
          label="Confirmar nueva contraseña"
          value={confirmPassword}
          onChange={setConfirmPassword}
          show={showConfirm}
          setShow={setShowConfirm}
          styles={styles}
          theme={theme}
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={async () => {
            if (!oldPassword || !newPassword || !confirmPassword) {
              Alert.alert("Error", "Por favor completa todos los campos.");
              return;
            }
            if (newPassword.length < 6) {
              Alert.alert("Error", "Mínimo 6 caracteres para la nueva contraseña.");
              return;
            }
            if (newPassword !== confirmPassword) {
              Alert.alert("Error", "Las nuevas contraseñas no coinciden.");
              return;
            }

            // Si todo está bien, pedimos el código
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
    container: { flex: 1, backgroundColor: theme.background, paddingTop: 50 },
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
    },
    label: { fontSize: 14, color: theme.textSecondary, marginBottom: 5 },
    inputContainer: {
      flexDirection: "row",
      alignItems: "center",
      borderBottomWidth: 1,
      borderColor: theme.border,
    },
    input: {
      flex: 1,
      paddingVertical: 10,
      fontSize: 16,
      color: theme.textPrimary,
    },
    saveButton: {
      marginTop: 30,
      backgroundColor: theme.primary,
      padding: 15,
      borderRadius: 10,
      alignItems: "center",
    },
    saveButtonText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 16 },
  });