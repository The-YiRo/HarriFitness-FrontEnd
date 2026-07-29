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

export default function EditModal({
  visible,
  onClose,
  onSave,
  title,
  placeholder,
}) {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  const [value, setValue] = React.useState("");

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          <Text style={styles.title}>{title}</Text>

          <TextInput
            style={styles.input}
            placeholder={placeholder}
            placeholderTextColor={theme.textSecondary}
            value={value}
            onChangeText={(text) => {
              const filteredText = text.replace(/[\s-]/g, "");
              setValue(filteredText);
            }}
            keyboardType="decimal-pad"
            autoFocus
          />

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={() => {
                onSave(value);
                setValue("");
              }}
            >
              <Text style={styles.saveText}>Guardar</Text>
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
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "center",
      alignItems: "center",
    },
    modalContent: {
      width: "80%",
      backgroundColor: theme.card, // Fondo dinámico de tarjeta
      padding: 25,
      borderRadius: 20,
      elevation: 5,
    },
    title: {
      fontSize: 18,
      fontWeight: "bold",
      marginBottom: 15,
      color: theme.textPrimary, // Texto principal dinámico
    },
    input: {
      borderBottomWidth: 1,
      borderColor: theme.border, // Borde dinámico
      marginBottom: 20,
      padding: 5,
      fontSize: 16,
      color: theme.textPrimary, // Color del texto de entrada
    },
    buttonRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    cancelButton: {
      padding: 10,
    },
    cancelText: {
      color: theme.danger, // Color de error/peligro dinámico
      fontWeight: "bold",
    },
    saveButton: {
      padding: 10,
      backgroundColor: theme.primary, // Color primario dinámico
      borderRadius: 8,
      paddingHorizontal: 20,
    },
    saveText: {
      color: "#FFFFFF",
      fontWeight: "bold",
    },
  });
