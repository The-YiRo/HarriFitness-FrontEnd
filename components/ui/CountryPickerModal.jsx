import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Platform,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

// Lista de códigos de países (puedes expandirla cuando quieras)
const COUNTRY_CODES = [
  { code: "+58", country: "Venezuela" },
  { code: "+57", country: "Colombia" },
  { code: "+52", country: "México" },
  { code: "+54", country: "Argentina" },
  { code: "+56", country: "Chile" },
  { code: "+51", country: "Perú" },
  { code: "+34", country: "España" },
  { code: "+1", country: "Estados Unidos" },
];

export default function CountryPickerModal({ visible, onClose, onSelectCode }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Código de País</Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.countryList}
          >
            {COUNTRY_CODES.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.countryItem}
                onPress={() => {
                  onSelectCode(item.code);
                  onClose(); // Cerramos el modal automáticamente al seleccionar
                }}
              >
                <Text style={styles.countryName}>{item.country}</Text>
                <Text style={styles.countryCodeText}>{item.code}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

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
      maxHeight: "70%",
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 20,
      textAlign: "center",
    },
    countryList: {
      marginBottom: 10,
    },
    countryItem: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    countryName: {
      fontSize: 16,
      color: theme.textPrimary,
    },
    countryCodeText: {
      fontSize: 16,
      fontWeight: "bold",
      color: theme.textSecondary,
    },
    cancelModalButton: {
      padding: 15,
      alignItems: "center",
      marginTop: 10,
    },
    cancelModalText: {
      fontSize: 16,
      color: theme.danger, // Usando tu rojo de alerta
      fontWeight: "bold",
    },
  });
