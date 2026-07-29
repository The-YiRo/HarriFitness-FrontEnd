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

export default function EditEmail({ navigation }) {
  const [oldEmail, setOldEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [isVerifyVisible, setIsVerifyVisible] = useState(false);
  const [verifyingStep, setVerifyingStep] = useState("old");

  const { theme } = useTheme();
  const styles = getStyles(theme);

  const handleVerify = async (code) => {
    if (code.length !== 6) {
      Alert.alert("Error", "El código debe tener 6 dígitos.");
      return;
    }

    if (verifyingStep === "old") {
      setVerifyingStep("new");
      Alert.alert("Correcto", "Ahora verifica el nuevo correo.");
    } else {
      setIsVerifyVisible(false);

      try {
        const token = await AsyncStorage.getItem("userToken");

        const response = await fetch(`${BACKEND_URL}/perfil/datos`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "x-auth-token": token,
          },
          body: JSON.stringify({
            email: newEmail.toLowerCase().trim(),
            codigoOtp: code 
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setTimeout(() => {
            Alert.alert("Error", data.mensaje || "No se pudo actualizar el correo.");
          }, 500);
          return;
        }
        
        await AsyncStorage.setItem("oldEmail", newEmail.trim());

        setTimeout(() => {
          Alert.alert("Éxito", "Correo actualizado correctamente.");
          navigation.goBack();
        }, 500);

      } catch (error) {
        console.error("Error conectando al servidor:", error);
        setTimeout(() => {
          Alert.alert("Error", "Problema de conexión con el servidor.");
        }, 500);
      }
    }
  };

  return (
    <View style={styles.container}>
      <BackButton />
      <Text style={styles.headerTitle}>Cambiar Correo</Text>

      <View style={styles.content}>
        <Text style={styles.label}>Correo actual</Text>
        <TextInput
          style={styles.input}
          value={oldEmail}
          onChangeText={setOldEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholderTextColor={theme.textSecondary}
        />

        <Text style={[styles.label, { marginTop: 20 }]}>
          Nuevo correo electrónico
        </Text>
        <TextInput
          style={styles.input}
          value={newEmail}
          onChangeText={setNewEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholderTextColor={theme.textSecondary}
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={async () => {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailRegex.test(oldEmail) || !emailRegex.test(newEmail)) {
              Alert.alert("Formato Inválido", "Ingresa correos válidos.");
              return;
            }

            if (oldEmail.toLowerCase() === newEmail.toLowerCase()) {
              Alert.alert("Correo idéntico", "El nuevo correo no puede ser igual al actual.");
              return;
            }

            // 🔥 PEDIMOS EL CÓDIGO AL BACKEND
            try {
              const token = await AsyncStorage.getItem("userToken");
              const response = await fetch(`${BACKEND_URL}/perfil/solicitar-codigo`, {
                method: "POST",
                headers: { "x-auth-token": token }
              });

              if (response.ok) {
                Alert.alert("Código Enviado", "Revisa la bandeja de tu correo para continuar.");
                setVerifyingStep("old");
                setIsVerifyVisible(true); // Abrimos el modal solo si el correo se envió
              } else {
                Alert.alert("Error", "No se pudo solicitar el código de verificación.");
              }
            } catch (error) {
              Alert.alert("Error", "Problemas de red al solicitar el código.");
            }
          }}
        >
          <Text style={styles.saveButtonText}>
            Enviar códigos de verificación
          </Text>
        </TouchableOpacity>
      </View>

      <VerificationModal
        visible={isVerifyVisible}
        title={
          verifyingStep === "old"
            ? "Verifica tu correo actual"
            : "Verifica tu nuevo correo"
        }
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
    input: {
      borderBottomWidth: 1,
      borderColor: theme.border,
      padding: 10,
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