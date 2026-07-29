import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { BACKEND_URL } from "../utils/api";

export default function ForgotPassword({ navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Fases: 1 = Correo, 2 = Código, 3 = Nueva Contraseña
  const [fase, setFase] = useState(1); 
  const [cargando, setCargando] = useState(false);

  // Estados de los inputs
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [nuevaPassword, setNuevaPassword] = useState("");

  // FASE 1: Solicitar envío del código al correo
  const solicitarCodigo = async () => {
    if (!email.includes("@")) {
      Alert.alert("Error", "Ingresa un correo válido.");
      return;
    }
    setCargando(true);
    try {
      const response = await fetch(`${BACKEND_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (response.ok) {
        Alert.alert("¡Código enviado!", "Revisa tu bandeja de entrada.");
        setFase(2); // Pasamos a pedir el código
      } else {
        Alert.alert("Error", "No encontramos una cuenta con ese correo.");
      }
    } catch (error) {
      Alert.alert("Error", "Problema de conexión con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  // FASE 2: Validar que el código de 6 dígitos sea correcto
  const verificarCodigo = async () => {
    if (codigo.length !== 6) {
      Alert.alert("Error", "El código debe tener 6 dígitos.");
      return;
    }
    setCargando(true);
    try {
      const response = await fetch(`${BACKEND_URL}/auth/verify-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, codigo }),
      });

      if (response.ok) {
        setFase(3); // Código válido, pasamos a la nueva contraseña
      } else {
        Alert.alert("Error", "El código es incorrecto o ya expiró.");
      }
    } catch (error) {
      Alert.alert("Error", "Problema de conexión con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  // FASE 3: Guardar la nueva contraseña en MongoDB
  const cambiarContrasena = async () => {
    if (nuevaPassword.length < 6) {
      Alert.alert("Error", "La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setCargando(true);
    try {
      const response = await fetch(`${BACKEND_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, nuevaPassword }),
      });

      if (response.ok) {
        Alert.alert("¡Éxito!", "Tu contraseña ha sido actualizada.");
        navigation.navigate("Login"); // Lo mandamos de vuelta al Login
      } else {
        Alert.alert("Error", "No se pudo actualizar la contraseña.");
      }
    } catch (error) {
      Alert.alert("Error", "Problema de conexión con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={28} color={theme.textPrimary} />
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={styles.titulo}>Recuperar Contraseña</Text>
        
        {/* --- RENDERIZADO CONDICIONAL POR FASE --- */}
        {fase === 1 && (
          <View style={styles.faseContainer}>
            <Text style={styles.subtitulo}>Ingresa tu correo para enviarte un código de 6 dígitos.</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color={theme.textSecondary} style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="correo@ejemplo.com"
                placeholderTextColor={theme.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>
            <TouchableOpacity style={styles.button} onPress={solicitarCodigo} disabled={cargando}>
              {cargando ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Enviar Código</Text>}
            </TouchableOpacity>
          </View>
        )}

        {fase === 2 && (
          <View style={styles.faseContainer}>
            <Text style={styles.subtitulo}>Ingresa el código que enviamos a {email}</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="keypad-outline" size={20} color={theme.textSecondary} style={styles.icon} />
              <TextInput
                style={[styles.input, { letterSpacing: 8, fontSize: 18 }]}
                placeholder="123456"
                placeholderTextColor={theme.textSecondary}
                keyboardType="numeric"
                maxLength={6}
                value={codigo}
                onChangeText={setCodigo}
              />
            </View>
            <TouchableOpacity style={styles.button} onPress={verificarCodigo} disabled={cargando}>
              {cargando ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Verificar</Text>}
            </TouchableOpacity>
          </View>
        )}

        {fase === 3 && (
          <View style={styles.faseContainer}>
            <Text style={styles.subtitulo}>Ingresa tu nueva contraseña para acceder.</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color={theme.textSecondary} style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Nueva contraseña"
                placeholderTextColor={theme.textSecondary}
                secureTextEntry
                value={nuevaPassword}
                onChangeText={setNuevaPassword}
              />
            </View>
            <TouchableOpacity style={styles.button} onPress={cambiarContrasena} disabled={cargando}>
              {cargando ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Guardar y Entrar</Text>}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    backButton: { position: "absolute", top: 50, left: 20, zIndex: 10 },
    content: { flex: 1, justifyContent: "center", paddingHorizontal: 25 },
    titulo: { fontSize: 28, fontWeight: "bold", color: theme.textPrimary, marginBottom: 10, textAlign: "center" },
    subtitulo: { fontSize: 14, color: theme.textSecondary, marginBottom: 30, textAlign: "center", paddingHorizontal: 10 },
    faseContainer: { width: "100%" },
    inputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: theme.card, borderRadius: 12, paddingHorizontal: 15, marginBottom: 20, height: 55, borderWidth: 1, borderColor: theme.border },
    icon: { marginRight: 10 },
    input: { flex: 1, color: theme.textPrimary, fontSize: 16 },
    button: { backgroundColor: theme.primary, borderRadius: 12, height: 55, justifyContent: "center", alignItems: "center", elevation: 2 },
    buttonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  });