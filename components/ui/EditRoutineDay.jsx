import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import BackButton from "../buttons/BackButton";
import CustomButton from "../buttons/CustomButton";
import { useTheme } from "../../context/ThemeContext";

export default function EditRoutineDay({ route, navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Estado para el día seleccionado (0 = Domingo, 1 = Lunes, etc.)
  const [diaSeleccionado, setDiaSeleccionado] = useState(0);

  // Lista de todas las rutinas (en producción, esto vendría de un contexto o estado global)
  const [todasLasRutinas, setTodasLasRutinas] = useState([
    { id: "1", dia: "Domingo", titulo: "Pecho - Triceps" },
    { id: "2", dia: "Lunes", titulo: "Pierna - Gluteo" },
    { id: "3", dia: "Miércoles", titulo: "Espalda - Biceps" },
  ]);

  const dias = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ];

  // Función para mover la rutina al día seleccionado
  const moverRutina = (id) => {
    const diaNuevo = dias[diaSeleccionado];
    setTodasLasRutinas((prev) =>
      prev.map((r) => (r.id === id ? { ...r, dia: diaNuevo } : r)),
    );
  };

  return (
    <View style={styles.container}>
      <BackButton />
      <Text style={styles.titulo}>Mover Rutinas</Text>

      {/* 1. SELECCIÓN DE DÍA DESTINO */}
      <Text style={styles.subtitulo}>1. Selecciona el día destino:</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.diasScroll}
      >
        {dias.map((dia, index) => (
          <TouchableOpacity
            key={dia}
            style={[
              styles.diaChip,
              diaSeleccionado === index && styles.diaChipActive,
            ]}
            onPress={() => setDiaSeleccionado(index)}
          >
            <Text
              style={
                diaSeleccionado === index
                  ? styles.textActive
                  : styles.textInactive
              }
            >
              {dia}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* 2. LISTA DE RUTINAS PARA MOVER */}
      <Text style={styles.subtitulo}>
        2. Toca una rutina para moverla al {dias[diaSeleccionado]}:
      </Text>
      <ScrollView style={styles.listaContainer}>
        {todasLasRutinas.map((r) => (
          <TouchableOpacity
            key={r.id}
            style={styles.rutinaItem}
            onPress={() => moverRutina(r.id)}
          >
            <Text style={styles.rutinaTitulo}>{r.titulo}</Text>
            <Text style={styles.rutinaDia}>{r.dia}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <CustomButton
        title="Guardar Cambios"
        onPress={() => navigation.goBack()}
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
      padding: 20,
    },
    titulo: {
      fontSize: 22,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 20,
    },
    subtitulo: {
      fontSize: 14,
      color: theme.textSecondary,
      marginBottom: 10,
      marginTop: 10,
    },
    diasScroll: {
      flexGrow: 0,
      marginBottom: 20,
    },
    diaChip: {
      paddingVertical: 10,
      paddingHorizontal: 20,
      backgroundColor: theme.card,
      borderRadius: 20,
      marginRight: 10,
      borderWidth: 1,
      borderColor: theme.border,
    },
    diaChipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    textActive: {
      color: "#FFFFFF",
      fontWeight: "bold",
    },
    textInactive: {
      color: theme.textSecondary,
    },
    listaContainer: { flex: 1 },
    rutinaItem: {
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 10,
      marginBottom: 10,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    rutinaTitulo: {
      fontWeight: "bold",
      color: theme.textPrimary,
    },
    rutinaDia: {
      color: theme.primary,
      fontWeight: "bold",
    },
  });
