import React from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

export default function VerificationModal({ visible, onClose, onVerify }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  const [code, setCode] = React.useState("");

  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          <Text style={styles.title}>Verificación de Seguridad</Text>
          <Text style={styles.subtitle}>
            Hemos enviado un código a tu correo. Ingrésalo para continuar:
          </Text>

          <TextInput
            style={styles.input}
            placeholder="000000"
            placeholderTextColor={theme.border}
            keyboardType="numeric"
            maxLength={6}
            value={code}
            onChangeText={(text) => setCode(text.replace(/[^0-9]/g, ""))}
            textAlign="center"
          />

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.verifyButton}
              onPress={() => {
                onVerify(code);
                setCode("");
              }}
            >
              <Text style={styles.verifyText}>Verificar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      alignItems: "center",
    },
    modalContent: {
      width: "85%",
      backgroundColor: theme.card, // Fondo dinámico
      padding: 25,
      borderRadius: 20,
      elevation: 10,
    },
    title: {
      fontSize: 20,
      fontWeight: "bold",
      color: theme.textPrimary, // Texto principal
      marginBottom: 10,
    },
    subtitle: {
      fontSize: 14,
      color: theme.textSecondary, // Texto secundario
      marginBottom: 20,
    },
    input: {
      borderBottomWidth: 2,
      borderColor: theme.primary, // Borde dinámico con el color principal
      fontSize: 24,
      letterSpacing: 10,
      marginBottom: 30,
      paddingVertical: 5,
      color: theme.textPrimary,
    },
    buttonRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    cancelButton: { padding: 10 },
    cancelText: {
      color: theme.danger, // Color de peligro/cancelación
      fontWeight: "bold",
    },
    verifyButton: {
      padding: 10,
      backgroundColor: theme.success, // Color de éxito para verificar
      borderRadius: 8,
      paddingHorizontal: 30,
    },
    verifyText: {
      color: "#FFFFFF",
      fontWeight: "bold",
    },
  });
