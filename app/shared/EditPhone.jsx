import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BackButton from "../../components/buttons/BackButton";
import VerificationModal from "../../components/ui/VerificationModal";
import CountryPickerModal from "../../components/ui/CountryPickerModal";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";

const PhoneInput = ({
  label,
  value,
  onChange,
  styles,
  theme,
  countryCode,
  onPressCode,
}) => (
  <View>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.inputContainer}>
      <TouchableOpacity style={styles.codeSelector} onPress={onPressCode}>
        <Text style={styles.codeText}>{countryCode}</Text>
        <Ionicons name="chevron-down" size={16} color={theme.textSecondary} />
      </TouchableOpacity>

      <View style={styles.divider} />

      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
        placeholder="414 0000000"
        placeholderTextColor={theme.textSecondary}
      />
    </View>
  </View>
);

export default function EditPhone({ navigation }) {
  const [newPhone, setNewPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+58");
  const [isSelectorVisible, setIsSelectorVisible] = useState(false);
  const [isVerifyVisible, setIsVerifyVisible] = useState(false);

  const { theme } = useTheme();
  const styles = getStyles(theme);

  const handleVerify = async (code) => {
    if (code.length !== 6) {
      Alert.alert("Error", "El código debe tener 6 dígitos.");
      return;
    }

    setIsVerifyVisible(false);
    const telefonoCompleto = `${countryCode} ${newPhone}`;

    try {
      const token = await AsyncStorage.getItem("userToken");

      const response = await fetch(`${BACKEND_URL}/perfil/datos`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token,
        },
        body: JSON.stringify({
          telefono: telefonoCompleto,
          codigoOtp: code
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setTimeout(() => {
          Alert.alert("Error", data.mensaje || "No se pudo actualizar el teléfono.");
        }, 500);
        return;
      }

      await AsyncStorage.setItem("telefono", telefonoCompleto.trim());

      setTimeout(() => {
        Alert.alert("Éxito", `Teléfono ${telefonoCompleto} actualizado correctamente.`);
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
      <Text style={styles.headerTitle}>Cambiar Teléfono</Text>

      <View style={styles.content}>
        <PhoneInput
          label="Nuevo número de teléfono"
          value={newPhone}
          onChange={(text) => setNewPhone(text.replace(/[^0-9]/g, ""))}
          styles={styles}
          theme={theme}
          countryCode={countryCode}
          onPressCode={() => setIsSelectorVisible(true)}
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={async () => {
            if (newPhone.length >= 7) {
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
              Alert.alert("Error", "Por favor ingresa un número válido");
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

      <CountryPickerModal
        visible={isSelectorVisible}
        onClose={() => setIsSelectorVisible(false)}
        onSelectCode={(code) => setCountryCode(code)}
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
      paddingVertical: 5,
    },
    codeSelector: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      paddingRight: 10,
    },
    codeText: {
      fontSize: 16,
      color: theme.textPrimary,
      marginRight: 5,
      fontWeight: "600",
    },
    divider: {
      width: 1,
      height: 24,
      backgroundColor: theme.border,
      marginHorizontal: 10,
    },
    input: {
      flex: 1,
      paddingVertical: 10,
      fontSize: 16,
      color: theme.textPrimary,
      letterSpacing: 1,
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