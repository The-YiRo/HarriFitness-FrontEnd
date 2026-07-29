import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Modal, // Nueva importación
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import BackButton from "../../components/buttons/BackButton";
import { useTheme } from "../../context/ThemeContext";

const faqData = [
  {
    question: "¿Cómo cambio mi rutina?",
    answer:
      "Ve a la pestaña de Rutinas, selecciona el día y usa el botón de editar.",
  },
  {
    question: "¿Es gratis la aplicación?",
    answer: "Sí, todas las funciones base son gratuitas.",
  },
  {
    question: "¿Dónde veo mi progreso?",
    answer:
      "En tu perfil, verás la sección de estadísticas y medidas corporales.",
  },
];

export default function Help({ navigation }) {
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [isTermsModalVisible, setIsTermsModalVisible] = useState(false); // Estado para el modal

  const { theme } = useTheme();
  const styles = getStyles(theme);

  const toggleExpand = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <View style={styles.container}>
      <BackButton />
      <Text style={styles.headerTitle}>Ayuda y FAQ</Text>

      <ScrollView style={styles.scroll}>
        {faqData.map((item, index) => (
          <View key={index} style={styles.faqItem}>
            <TouchableOpacity
              style={styles.questionRow}
              onPress={() => toggleExpand(index)}
            >
              <Text style={styles.questionText}>{item.question}</Text>
              <Ionicons
                name={expandedIndex === index ? "chevron-up" : "chevron-down"}
                size={20}
                color={theme.primary}
              />
            </TouchableOpacity>
            {expandedIndex === index && (
              <Text style={styles.answerText}>{item.answer}</Text>
            )}
          </View>
        ))}

        {/* BOTÓN PARA VER TÉRMINOS Y CONDICIONES */}
        <TouchableOpacity
          style={styles.termsButton}
          onPress={() => setIsTermsModalVisible(true)}
        >
          <Ionicons
            name="document-text-outline"
            size={24}
            color={theme.primary}
          />
          <Text style={styles.termsButtonText}>Ver Términos y Condiciones</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>¿Necesitas más asistencia?</Text>
          <TouchableOpacity
            onPress={() => Linking.openURL("mailto:soporte@correo.com")}
          >
            <Text style={styles.contactEmail}>
              Contáctanos: soporte@correo.com
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* MODAL DE TÉRMINOS Y CONDICIONES */}
      <Modal
        visible={isTermsModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsTermsModalVisible(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Términos y Condiciones</Text>

            <ScrollView
              style={styles.modalScroll}
              showsVerticalScrollIndicator={true}
            >
              <Text style={styles.modalText}>
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
                eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut
                enim ad minim veniam, quis nostrud exercitation ullamco laboris
                nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor
                in reprehenderit in voluptate velit esse cillum dolore eu fugiat
                nulla pariatur. Excepteur sint occaecat cupidatat non proident,
                sunt in culpa qui officia deserunt mollit anim id est laborum.
                {"\n\n"}
                Sed ut perspiciatis unde omnis iste natus error sit voluptatem
                accusantium doloremque laudantium, totam rem aperiam, eaque ipsa
                quae ab illo inventore veritatis et quasi architecto beatae
                vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia
                voluptas sit aspernatur aut odit aut fugit, sed quia
                consequuntur magni dolores eos qui ratione voluptatem sequi
                nesciunt.
                {"\n\n"}
                Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet,
                consectetur, adipisci velit, sed quia non numquam eius modi
                tempora incidunt ut labore et dolore magnam aliquam quaerat
                voluptatem. Ut enim ad minima veniam, quis nostrum
                exercitationem ullam corporis suscipit laboriosam, nisi ut
                aliquid ex ea commodi consequatur?
              </Text>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={() => setIsTermsModalVisible(false)}
            >
              <Text style={styles.closeModalText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
      margin: 20,
    },
    scroll: {
      paddingHorizontal: 20,
    },
    faqItem: {
      backgroundColor: theme.card,
      padding: 20,
      borderRadius: 12,
      marginBottom: 10,
    },
    questionRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    questionText: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.textPrimary,
    },
    answerText: {
      marginTop: 10,
      fontSize: 14,
      color: theme.textSecondary,
      lineHeight: 20,
    },
    termsButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 12,
      marginTop: 10,
    },
    termsButtonText: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.primary,
      marginLeft: 10,
    },
    footer: {
      marginTop: 30,
      alignItems: "center",
      marginBottom: 50,
    },
    footerText: {
      fontSize: 14,
      color: theme.textSecondary,
    },
    contactEmail: {
      fontSize: 16,
      fontWeight: "bold",
      color: theme.primary,
      marginTop: 5,
    },
    // ESTILOS DEL MODAL
    modalBackground: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.6)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    modalContainer: {
      width: "100%",
      maxHeight: "80%",
      backgroundColor: theme.card,
      borderRadius: 15,
      padding: 20,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 5,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 15,
      textAlign: "center",
    },
    modalScroll: {
      marginBottom: 15,
    },
    modalText: {
      fontSize: 14,
      color: theme.textSecondary,
      lineHeight: 22,
      textAlign: "justify",
    },
    closeModalButton: {
      backgroundColor: theme.primary,
      padding: 15,
      borderRadius: 10,
      alignItems: "center",
      marginTop: 10,
    },
    closeModalText: {
      color: "#fff",
      fontWeight: "bold",
      fontSize: 16,
    },
  });
