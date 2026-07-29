import React, { useState, useEffect } from "react";
import { View, Text, ImageBackground, StyleSheet } from "react-native";
import StartButton from "../components/buttons/StartButton";
import { useTheme } from "../context/ThemeContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Index({ navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Estado para guardar el nombre del usuario
  const [nombreUsuario, setNombreUsuario] = useState("");

  useEffect(() => {
    const cargarNombre = async () => {
      try {
        const nombreGuardado = await AsyncStorage.getItem("userName");
        if (nombreGuardado) {
          // Si encontramos un nombre en la mochila, lo guardamos en el estado
          setNombreUsuario(nombreGuardado);
        } else {
          // Si no hay sesión, vaciamos el nombre
          setNombreUsuario("");
        }
      } catch (error) {
        console.error("Error al cargar el nombre:", error);
      }
    };

    const unsubscribe = navigation.addListener('focus', () => {
      cargarNombre();
    });

    return unsubscribe;
  }, [navigation]);

  const handleStart = () => {
    console.log("Starting the app");
    navigation.navigate("Login");
  };

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require("../assets/FrontPage.png")}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Si hay un nombre de usuario guardado, mostramos el saludo */}
        {nombreUsuario ? (
          <View style={styles.saludoContainer}>
            <Text style={styles.saludoTexto}>¡Hola, {nombreUsuario}!</Text>
            <Text style={styles.subtituloTexto}>¿Listo para entrenar?</Text>
          </View>
        ) : null}

        <StartButton onPress={handleStart} />
      </ImageBackground>
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    backgroundImage: {
      flex: 1,
      justifyContent: "flex-end",
      alignItems: "center",
      paddingBottom: 80,
    },
    // Estilos nuevos para el cuadro del saludo
    saludoContainer: {
      backgroundColor: "rgba(0, 0, 0, 0.6)",
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 15,
      marginBottom: 30, // Separación entre el texto y el botón de Iniciar
      alignItems: "center",
    },
    saludoTexto: {
      color: "#FFFFFF",
      fontSize: 26,
      fontWeight: "bold",
    },
    subtituloTexto: {
      color: theme.primary || "#4CAF50", 
      fontSize: 16,
      marginTop: 5,
      fontWeight: "600",
    },
  });