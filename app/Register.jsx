import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// NUEVAS IMPORTACIONES PARA HUELLA Y MEMORIA
import * as LocalAuthentication from "expo-local-authentication";
import AsyncStorage from "@react-native-async-storage/async-storage";

import ErrorMessage from "../components/alerts/ErrorMessage";
import CustomButton from "../components/buttons/CustomButton";
import CustomInput from "../components/ui/CustomInput";
import BackButton from "../components/buttons/BackButton";
import VerificationModal from "../components/ui/VerificationModal";
import CountryPickerModal from "../components/ui/CountryPickerModal";
import { useTheme } from "../context/ThemeContext";

import { BACKEND_URL } from "../utils/api";

export default function Register({ navigation }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  // Estados para términos y condiciones
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [isTermsModalVisible, setIsTermsModalVisible] = useState(false);

  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+58");
  const [isCountryModalVisible, setIsCountryModalVisible] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isVerifyVisible, setIsVerifyVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { theme } = useTheme();
  const styles = getStyles(theme);

  // PASO 1: Enviar datos y solicitar el correo con el código
  const handleRegister = async () => {
    if (
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      setErrorMessage("Por favor, completa todos los campos.");
      return;
    }

    if (!aceptaTerminos) {
      setErrorMessage(
        "Debes aceptar los términos y condiciones para usar la asistencia virtual de HarriFitness.",
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMessage("Por favor, ingresa un correo electrónico válido.");
      return;
    }

    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      setErrorMessage("La contraseña debe tener al menos 8 caracteres, incluir una letra y un número.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Las contraseñas no coinciden.");
      return;
    }

    setErrorMessage("");
    setIsLoading(true);

    const telefonoCompleto = `${countryCode} ${phone}`;

    try {
      const response = await fetch(`${BACKEND_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.toLowerCase().trim(),
          telefono: telefonoCompleto,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.mensaje || "Error al registrar");
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
      setIsVerifyVisible(true);
    } catch (error) {
      console.error("Error conectando al servidor:", error);
      setErrorMessage(
        "Problema de conexión. Verifica que el servidor de Node esté encendido.",
      );
      setIsLoading(false);
    }
  };

  // PASO 2: Validar el código de 6 dígitos que ingresó en el modal
  const handleVerify = async (code) => {
    try {
      const response = await fetch(`${BACKEND_URL}/auth/verify-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          code: code,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert("Error", data.mensaje || "Código incorrecto.");
        return;
      }

      // ¡Verificación exitosa! Cerramos modal
      setIsVerifyVisible(false);

      // HUELLA DIGITAL
      const tieneHardware = await LocalAuthentication.hasHardwareAsync();
      const tieneHuellaGuardada = await LocalAuthentication.isEnrolledAsync();

      setTimeout(() => {
        if (tieneHardware && tieneHuellaGuardada) {
          Alert.alert(
            "¡Cuenta Verificada!",
            "¿Deseas habilitar el inicio de sesión con huella digital para entrar más rápido a HarriFitness?",
            [
              {
                text: "Quizás luego",
                style: "cancel",
                onPress: () => navigation.navigate("Login"),
              },
              {
                text: "Sí, habilitar",
                onPress: async () => {
                  await AsyncStorage.setItem("usarHuella", "true");
                  Alert.alert(
                    "Listo",
                    "Huella digital habilitada correctamente.",
                    [
                      {
                        text: "OK",
                        onPress: () => navigation.navigate("Login"),
                      },
                    ],
                  );
                },
              },
            ],
          );
        } else {
          // Si su teléfono no tiene huella, le damos la bienvenida normal
          Alert.alert(
            "¡Éxito!",
            "Cuenta verificada correctamente. Bienvenido a HarriFitness.",
            [{ text: "OK", onPress: () => navigation.navigate("Login") }],
          );
        }
      }, 500);
    } catch (error) {
      Alert.alert("Error", "Problema de conexión al verificar el código.");
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <BackButton />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Únete a HarriFitness</Text>
          <Text style={styles.subtitle}>Crea tu cuenta ahora</Text>
        </View>

        <View style={styles.form}>
          <ErrorMessage message={errorMessage} />

          <CustomInput
            placeholder="Nombre Completo"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
          <CustomInput
            placeholder="Correo Electrónico"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <View style={styles.phoneInputContainer}>
            <TouchableOpacity
              style={styles.codeSelector}
              onPress={() => setIsCountryModalVisible(true)}
            >
              <Text style={styles.codeText}>{countryCode}</Text>
              <Ionicons
                name="chevron-down"
                size={16}
                color={theme.textSecondary}
              />
            </TouchableOpacity>
            <View style={styles.divider} />
            <TextInput
              style={styles.phoneInput}
              placeholder="Número de Teléfono"
              placeholderTextColor={theme.textSecondary}
              value={phone}
              onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, ""))}
              keyboardType="number-pad"
            />
          </View>

          <CustomInput
            placeholder="Contraseña"
            value={password}
            onChangeText={setPassword}
            isPassword={true}
          />
          <CustomInput
            placeholder="Confirmar Contraseña"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            isPassword={true}
          />

          {/* CHECKBOX OBLIGATORIO */}
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => {
              if (aceptaTerminos) {
                // Si ya lo había aceptado, lo desmarcamos
                setAceptaTerminos(false);
              } else {
                // Si no ha aceptado, le abrimos la ventana a juro
                setIsTermsModalVisible(true);
              }
            }}
          >
            <Ionicons
              name={aceptaTerminos ? "checkbox" : "square-outline"}
              size={24}
              color={theme.primary}
            />
            <Text style={styles.terminosTexto}>
              He leído y acepto los{" "}
              <Text style={styles.linkText}>Términos y Condiciones</Text>
            </Text>
          </TouchableOpacity>

          <View style={{ marginTop: 10 }}>
            {isLoading ? (
              <ActivityIndicator size="large" color={theme.primary} />
            ) : (
              <CustomButton
                title="Registrarse"
                onPress={handleRegister}
                variant="primary"
              />
            )}
          </View>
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
                ACUERDO DE LICENCIA DE USUARIO Y TÉRMINOS DE SERVICIO
                {"\n\n"}
                1. ACEPTACIÓN DE LOS TÉRMINOS
                {"\n"}
                Al descargar, instalar, acceder o utilizar la aplicación móvil "HarriFitness", sus componentes de backend y su panel de administración, usted (el "Usuario") acepta estar legalmente vinculado por este Acuerdo de Licencia de Usuario Final ("Términos"). Este documento constituye un contrato legalmente vinculante entre usted y los desarrolladores y titulares de los derechos de la aplicación, Leandro José Galavís Martínez y Ángel David Vivas Pérez (en adelante, la "Empresa" o "Nosotros"). Si no acepta todos los términos aquí expuestos, debe desinstalar la aplicación inmediatamente.
                {"\n\n"}
                2. LICENCIA DE USO DE LA APLICACIÓN
                {"\n"}
                Sujeto al cumplimiento de estos Términos, la Empresa le otorga una licencia limitada, no exclusiva, intransferible y revocable para descargar y utilizar HarriFitness en un dispositivo móvil de su propiedad o bajo su control, únicamente para fines personales y no comerciales. Esta licencia no transfiere ningún derecho de propiedad sobre el software.
                {"\n\n"}
                3. DESCARGO DE RESPONSABILIDAD MÉDICA Y FÍSICA
                {"\n"}
                HarriFitness es una herramienta digital de apoyo al entrenamiento físico. Usted reconoce y acepta expresamente que la Empresa no proporciona diagnósticos médicos, tratamientos ni consejos de salud profesionales. El uso de rutinas, planes de ejercicio y cualquier información publicada en el blog o eventos es bajo su propio riesgo. La Empresa, sus creadores y entrenadores afiliados quedan eximidos de toda responsabilidad civil, penal o administrativa por lesiones, traumas, complicaciones de salud o muerte resultantes del uso de la aplicación.
                {"\n\n"}
                4. USO DE INTELIGENCIA ARTIFICIAL
                {"\n"}
                La aplicación integra un "Sistema móvil con visión artificial para la gestión de entrenamiento y asistencia en la HarriFitness". Este módulo utiliza algoritmos y modelos de Inteligencia Artificial (IA) para procesar información, predecir comportamientos y optimizar la asistencia del usuario en su entrenamiento. Usted reconoce que el rendimiento de la IA tiene fines estrictamente analíticos y de soporte. La Empresa garantiza que el procesamiento de datos por parte de estos modelos algorítmicos se ejecuta respetando la privacidad del usuario, sin comercializar sus métricas personales y cumpliendo con las normativas de protección de datos de las tiendas de aplicaciones.
                {"\n\n"}
                5. CONTENIDO GENERADO POR EL USUARIO Y MODERACIÓN
                {"\n"}
                La aplicación permite a los usuarios interactuar, comentar y compartir contenido ("Contenido del Usuario"). Usted es el único responsable legal de lo que publique. La Empresa opera como un mero proveedor de servicios interactivos y no aprueba ni se hace responsable del Contenido del Usuario. Nos reservamos el derecho absoluto e inapelable de suspender, bloquear (banear) o eliminar permanentemente cualquier cuenta que comparta spam, material ofensivo, difamatorio, o que viole las normativas comunitarias, a través de nuestro equipo de moderación.
                {"\n\n"}
                6. PROPIEDAD INTELECTUAL Y RESTRICCIONES
                {"\n"}
                Todo el código fuente original, diseño de UI/UX, bases de datos (MongoDB), algoritmos de Inteligencia Artificial y la marca HarriFitness son propiedad exclusiva de sus autores. Queda estrictamente prohibido: (a) Descompilar, realizar ingeniería inversa o desensamblar el software o sus modelos de IA; (b) Copiar, modificar o crear obras derivadas; (c) Utilizar la plataforma para distribuir malware; (d) Intentar vulnerar los servidores de backend. La Empresa ejercerá acciones legales severas, incluyendo demandas por daños y perjuicios comerciales, contra cualquier individuo que infrinja estas restricciones.
                {"\n\n"}
                7. INDEMNIZACIÓN
                {"\n"}
                Usted acepta indemnizar, defender y mantener indemne a la Empresa, sus desarrolladores, directores y afiliados, de cualquier reclamación, demanda, daño, obligación, pérdida, responsabilidad, costo o deuda, y gastos (incluyendo los honorarios de abogados) que surjan de: (i) su uso y acceso a la aplicación; (ii) su violación de cualquier término de este acuerdo; o (iii) su violación de cualquier derecho de terceros, incluyendo derechos de autor o privacidad.
                {"\n\n"}
                8. MODIFICACIONES DEL SERVICIO
                {"\n"}
                Nos reservamos el derecho de modificar, suspender o interrumpir el servicio (o cualquier parte o contenido del mismo) en cualquier momento y sin previo aviso. No seremos responsables ante usted ni ante terceros por ninguna modificación, cambio de precio, suspensión o interrupción del servicio.
              </Text>

              <TouchableOpacity
                style={styles.acceptTermsButton}
                onPress={() => {
                  setAceptaTerminos(true);
                  setIsTermsModalVisible(false);
                }}
              >
                <Text style={styles.acceptTermsText}>Aceptar y Cerrar</Text>
              </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={() => setIsTermsModalVisible(false)}
            >
              <Text style={styles.closeModalText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <VerificationModal
        visible={isVerifyVisible}
        onClose={() => setIsVerifyVisible(false)}
        onVerify={handleVerify}
      />

      <CountryPickerModal
        visible={isCountryModalVisible}
        onClose={() => setIsCountryModalVisible(false)}
        onSelectCode={(code) => setCountryCode(code)}
      />
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContainer: {
      flexGrow: 1,
      justifyContent: "center",
      padding: 20,
      paddingTop: 80,
    },
    header: {
      alignItems: "center",
      marginBottom: 40,
    },
    title: {
      fontSize: 32,
      fontWeight: "bold",
      color: theme.textPrimary,
      textAlign: "center",
    },
    subtitle: {
      fontSize: 16,
      color: theme.textSecondary,
      marginTop: 5,
    },
    form: {
      width: "100%",
    },
    phoneInputContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      paddingHorizontal: 15,
      marginBottom: 15,
      height: 55,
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
    phoneInput: {
      flex: 1,
      fontSize: 16,
      color: theme.textPrimary,
      height: "100%",
    },
    checkboxContainer: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 15,
      marginBottom: 20,
      paddingRight: 20,
    },
    terminosTexto: {
      fontSize: 13,
      color: theme.textSecondary,
      marginLeft: 10,
      flexShrink: 1,
    },
    linkText: {
      color: theme.primary,
      fontWeight: "bold",
      textDecorationLine: "underline",
    },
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
      marginBottom: 20,
    },
    acceptTermsButton: {
      backgroundColor: theme.primary,
      padding: 15,
      borderRadius: 10,
      alignItems: "center",
      marginTop: 10,
      marginBottom: 10,
    },
    acceptTermsText: {
      color: "#fff",
      fontWeight: "bold",
      fontSize: 16,
    },
    closeModalButton: {
      padding: 10,
      alignItems: "center",
    },
    closeModalText: {
      color: theme.textSecondary,
      fontSize: 14,
      fontWeight: "bold",
    },
  });
