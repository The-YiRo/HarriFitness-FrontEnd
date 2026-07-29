import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
} from "react-native";
import React, { useState, useEffect } from "react";

import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons"; // <-- Agregamos los iconos

import ErrorMessage from "../components/alerts/ErrorMessage";
import CustomButton from "../components/buttons/CustomButton";
import CustomInput from "../components/ui/CustomInput";
import RoleSelectorModal from "../components/ui/RoleSelectorModal";
import { useTheme } from "../context/ThemeContext";

import { BACKEND_URL } from "../utils/api";

export default function Login({ navigation, onLoginPress }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isLoading, setIsLoading] = useState(false); 
  const [mostrarBotonHuella, setMostrarBotonHuella] = useState(false); // <-- Nuevo estado

  const [isRoleModalVisible, setIsRoleModalVisible] = useState(false);
  const [userRoles, setUserRoles] = useState([]);

  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Verificamos silenciosamente si el usuario tiene la huella activada
  useEffect(() => {
    prepararHuella();
  }, []);

  const prepararHuella = async () => {
    try {
      const quiereUsarHuella = await AsyncStorage.getItem('usarHuella');
      const savedEmail = await AsyncStorage.getItem('savedEmail');
      const savedPassword = await AsyncStorage.getItem('savedPassword');

      // Si tiene todo configurado, mostramos el botón en lugar de lanzar la alerta de golpe
      if (quiereUsarHuella === 'true' && savedEmail && savedPassword) {
        setMostrarBotonHuella(true);
      }
    } catch (error) {
      console.error("Error al verificar huella guardada:", error);
    }
  };

  // Función que se ejecuta al presionar el nuevo botón de huella
  const iniciarConHuella = async () => {
    try {
      const savedEmail = await AsyncStorage.getItem('savedEmail');
      const savedPassword = await AsyncStorage.getItem('savedPassword');

      const resultado = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Desbloquea HarriFitness con huella o patrón',
        fallbackLabel: 'Usar contraseña', 
        cancelLabel: 'Cancelar'
      });

      if (resultado.success) {
        ejecutarLoginAPI(savedEmail, savedPassword);
      }
    } catch (error) {
      console.error("Error al leer huella en login:", error);
    }
  };

  useEffect(() => {
    let timer;
    if (isLocked && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (isLocked && countdown === 0) {
      setIsLocked(false);
      setFailedAttempts(0);
      setErrorMessage("");
    }
    return () => clearInterval(timer);
  }, [isLocked, countdown]);

  const procesarEntrada = async (roles, correoIngresado) => {
    const correoLimpio = String(correoIngresado).toLowerCase().trim();
    const esLeandro = correoLimpio === "leandrogalavis2021@gmail.com" || correoLimpio === "kinggtx777@gmail.com";

    if (esLeandro) {
      setUserRoles(["admin", "user"]); 
      setIsRoleModalVisible(true);
    } else {
      await AsyncStorage.setItem("userRole", roles[0]);
      onLoginPress(roles[0]);
    }
  };

  const ejecutarLoginAPI = async (correoEntrada, claveEntrada) => {
    setIsLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: correoEntrada,
          password: claveEntrada,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const newAttempts = failedAttempts + 1;
        setFailedAttempts(newAttempts);

        if (newAttempts >= 3) {
          setIsLocked(true);
          setCountdown(5);
          setErrorMessage("Demasiados intentos. Por favor, espera 5 segundos.");
        } else {
          setErrorMessage(`${data.mensaje || "Error en credenciales"}. Intentos restantes: ${3 - newAttempts}`);
        }
        setIsLoading(false);
        return;
      }

      setErrorMessage("");
      setFailedAttempts(0);

      await AsyncStorage.setItem("userToken", data.token);
      const realUserId = data.user?.id || data.user?._id; 
      if (realUserId) await AsyncStorage.setItem("userId", String(realUserId));
      await AsyncStorage.setItem("userName", data.user?.name || "Atleta");

      let fetchedRoles = data.user?.roles || ["user"];
      if (typeof fetchedRoles === "string") fetchedRoles = [fetchedRoles];
      
      setIsLoading(false);

      const decisionHuella = await AsyncStorage.getItem('usarHuella');

      if (decisionHuella === null) {
        const tieneHardware = await LocalAuthentication.hasHardwareAsync();
        const tieneHuellaGuardada = await LocalAuthentication.isEnrolledAsync();

        if (tieneHardware && tieneHuellaGuardada) {
          Alert.alert(
            "Seguridad",
            "¿Deseas habilitar el inicio de sesión con huella digital o patrón para entrar más rápido la próxima vez?",
            [
              {
                text: "No por ahora",
                style: "cancel",
                onPress: async () => {
                  await AsyncStorage.setItem('usarHuella', 'false');
                  procesarEntrada(fetchedRoles, correoEntrada);
                }
              },
              {
                text: "Sí, habilitar",
                onPress: async () => {
                  await AsyncStorage.setItem('usarHuella', 'true');
                  await AsyncStorage.setItem('savedEmail', correoEntrada);
                  await AsyncStorage.setItem('savedPassword', claveEntrada);
                  procesarEntrada(fetchedRoles, correoEntrada);
                }
              }
            ]
          );
          return; 
        }
      }

      procesarEntrada(fetchedRoles, correoEntrada);

    } catch (error) {
      console.error("Error conectando al servidor:", error);
      setErrorMessage("Error de conexión. Revisa que el servidor Node esté encendido.");
      setIsLoading(false);
    }
  };

  const handleLogin = () => {
    if (isLocked) return;

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Por favor, ingresa tu correo y contraseña.");
      return;
    }
    
    ejecutarLoginAPI(email.toLowerCase().trim(), password);
  };

  const handleRoleSelection = async (selectedRole) => {
    setIsRoleModalVisible(false);
    await AsyncStorage.setItem("userRole", selectedRole);
    onLoginPress(selectedRole);
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={styles.header}>
        <Text style={styles.title}>HarriFitness</Text>
        <Text style={styles.subtitle}>Tu Aplicación de Ejercicios</Text>
      </View>

      <View style={styles.form}>
        <ErrorMessage message={errorMessage} />

        <CustomInput
          placeholder="Correo Electrónico"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!isLocked && !isLoading}
        />

        <CustomInput
          placeholder="Contraseña"
          value={password}
          onChangeText={setPassword}
          isPassword={true}
          editable={!isLocked && !isLoading}
        />

        <CustomButton
          title={isLoading ? "Iniciando..." : isLocked ? `Bloqueado (${countdown}s)` : "Iniciar Sesión"}
          onPress={handleLogin}
          disabled={isLocked || isLoading}
          variant="primary"
        />

        {/* --- NUEVO BOTÓN DE HUELLA DIGITAL / PATRÓN --- */}
        {mostrarBotonHuella && !isLocked && !isLoading && (
          <TouchableOpacity style={styles.biometricBtn} onPress={iniciarConHuella}>
            <Ionicons name="finger-print" size={40} color={theme.primary} />
            <Text style={styles.biometricText}>Ingresar con Huella o Patrón</Text>
          </TouchableOpacity>
        )}

        <View style={styles.enlacesContainer}>
          <CustomButton
            title="¿No tienes cuenta? Regístrate aquí"
            onPress={() => navigation.navigate("Register")}
            variant="link"
          />
          <CustomButton
            title="¿Olvidaste tu contraseña?"
            onPress={() => navigation.navigate("ForgotPassword")}
            variant="link"
          />
        </View>
      </View>

      <RoleSelectorModal
        visible={isRoleModalVisible}
        onClose={() => setIsRoleModalVisible(false)}
        availableRoles={userRoles}
        onSelectRole={handleRoleSelection}
      />
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, justifyContent: "center", padding: 20 },
    header: { alignItems: "center", marginBottom: 40 },
    title: { fontSize: 32, fontWeight: "bold", color: theme.textPrimary },
    subtitle: { fontSize: 16, color: theme.textSecondary, marginTop: 5 },
    form: { width: "100%" },
    biometricBtn: {
      alignItems: "center",
      justifyContent: "center",
      marginTop: 20,
      padding: 10,
    },
    biometricText: {
      color: theme.textSecondary,
      marginTop: 8,
      fontSize: 14,
      fontWeight: "500",
    },
    enlacesContainer: {
      marginTop: 15,
    }
  });