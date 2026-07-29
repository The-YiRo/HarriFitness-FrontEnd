import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ImageBackground,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
  ActivityIndicator
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BackButton from "../../components/buttons/BackButton";
import { useTheme } from "../../context/ThemeContext";

import { BACKEND_URL } from "../../utils/api"; 
import { generarReporteAsistencia } from "../../utils/pdfGenerator";

export default function Agenda({ navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const [puedeEditar, setPuedeEditar] = useState(false);
  const [esModerador, setEsModerador] = useState(false);
  
  const [eventos, setEventos] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const inicializarAgenda = async () => {
      try {
        const role = await AsyncStorage.getItem("userRole");
        const token = await AsyncStorage.getItem("userToken");
        const roleClean = role ? role.toLowerCase() : "";

        if (["admin", "trainer", "editor"].includes(roleClean)) {
          setPuedeEditar(true);
          setEsModerador(false);
        } else if (roleClean === "moderator") {
          setPuedeEditar(false);
          setEsModerador(true);
        } else {
          setPuedeEditar(false);
          setEsModerador(false);
        }

        const idGuardado = await AsyncStorage.getItem("userId");
        if (idGuardado) setUserId(idGuardado);

        await obtenerEventosAPI(token);
      } catch (error) {
        console.error("Error obteniendo datos en Agenda:", error);
      } finally {
        setLoading(false);
      }
    };
    inicializarAgenda();
  }, []);

  const obtenerEventosAPI = async (tokenPasado) => {
    try {
      const token = tokenPasado || await AsyncStorage.getItem("userToken");
      const response = await fetch(`${BACKEND_URL}/agenda`, {
        method: "GET",
        headers: { "x-auth-token": token }
      });
      const data = await response.json();
      if (response.ok) {
        setEventos(data);
      }
    } catch (error) {
      console.error("Error de conexión GET:", error);
    }
  };

  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [titulo, setTitulo] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [imagen, setImagen] = useState(null);

  const [fechaObjeto, setFechaObjeto] = useState(new Date());
  const [mode, setMode] = useState("date");
  const [showPicker, setShowPicker] = useState(false);

  const [clientesSimulados] = useState([
    { id: "u1", nombre: "Carlos Mendoza", correo: "carlos.m@ejemplo.com", telefono: "0414-1234567", estado: "Confirmado" },
    { id: "u2", nombre: "Ana Gómez", correo: "ana.gomez@ejemplo.com", telefono: "0424-7654321", estado: "Confirmado" },
    { id: "u3", nombre: "Luis Peralta", correo: "luis.pe@ejemplo.com", telefono: "0412-5558899", estado: "Confirmado" },
    { id: "u4", nombre: "María Alejandra", correo: "mariale@ejemplo.com", telefono: "0414-9990011", estado: "Confirmado" },
  ]);

  const formatFechaHora = (date) => {
    const opcionesFecha = { day: "numeric", month: "short", year: "numeric" };
    const opcionesHora = { hour: "2-digit", minute: "2-digit", hour12: true };
    const fechaFormateada = date.toLocaleDateString("es-ES", opcionesFecha);
    const horaFormateada = date.toLocaleTimeString("es-ES", opcionesHora);
    return `${fechaFormateada} - ${horaFormateada}`;
  };

  const onChangePicker = (event, selectedDate) => {
    const currentDate = selectedDate || fechaObjeto;
    setShowPicker(Platform.OS === "ios");
    setFechaObjeto(currentDate);
  };

  const mostrarPicker = (currentMode) => {
    setMode(currentMode);
    setShowPicker(true);
  };

  const seleccionarImagen = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permiso denegado", "Necesitamos acceso a tus fotos.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImagen(result.assets[0].uri);
    }
  };

  const abrirlModalCrear = () => {
    setIsEditing(false);
    setEditingId(null);
    setTitulo("");
    setUbicacion("");
    setDescripcion("");
    setImagen(null);
    setFechaObjeto(new Date());
    setModalVisible(true);
  };

  const abrirModalEditar = (evento) => {
    setIsEditing(true);
    setEditingId(evento._id);
    setTitulo(evento.titulo);
    setUbicacion(evento.ubicacion);
    setDescripcion(evento.descripcion);
    setImagen(evento.imagen);
    setFechaObjeto(new Date(evento.fecha));
    setModalVisible(true);
  };

  const handleEliminarEvento = async (id) => {
    Alert.alert("Eliminar evento", "¿Estás seguro de borrar este evento permanentemente?", [
      { text: "Cancelar", style: "cancel" },
      { 
        text: "Eliminar", 
        style: "destructive", 
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem("userToken");
            const response = await fetch(`${BACKEND_URL}/agenda/${id}`, {
              method: "DELETE",
              headers: { "x-auth-token": token }
            });

            if (response.ok) {
              setEventos((prev) => prev.filter((e) => e._id !== id));
              Alert.alert("Éxito", "Evento eliminado correctamente.");
            } else {
              const data = await response.json();
              Alert.alert("Error", data.mensaje || "No se pudo eliminar.");
            }
          } catch (error) {
            console.error("Error al eliminar:", error);
            Alert.alert("Error", "Problemas de conexión.");
          }
        }
      },
    ]);
  };

  const handleOcultarEvento = async (id) => {
    Alert.alert("Ocultar Evento", "¿Deseas enviar este evento a Bajas Públicas?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Ocultar",
        style: "destructive",
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem("userToken");
            const response = await fetch(`${BACKEND_URL}/agenda/ocultar/${id}`, {
              method: "PUT",
              headers: { "x-auth-token": token }
            });

            if (response.ok) {
              await obtenerEventosAPI(token);
              Alert.alert("Éxito", "El evento ha sido enviado a Bajas Públicas.");
            } else {
              Alert.alert("Error", "No se pudo ocultar el evento.");
            }
          } catch (error) {
            console.error("Error al ocultar:", error);
            Alert.alert("Error", "Problema de conexión.");
          }
        },
      },
    ]);
  };

  const handleGuardarEvento = async () => {
    if (!titulo.trim() || !ubicacion.trim()) {
      Alert.alert("Campos incompletos", "El título y la ubicación son obligatorios.");
      return;
    }

    setLoading(true);
    setModalVisible(false);

    try {
      const token = await AsyncStorage.getItem("userToken");
      const url = isEditing 
        ? `${BACKEND_URL}/agenda/${editingId}` 
        : `${BACKEND_URL}/agenda`;              
      
      const metodo = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method: metodo,
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token
        },
        body: JSON.stringify({
          titulo,
          fecha: fechaObjeto,
          ubicacion,
          descripcion,
          imagen: imagen || "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1000&auto=format&fit=crop",
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setTimeout(() => Alert.alert("Error", data.mensaje || "No se pudo procesar la solicitud."), 500);
        return;
      }

      await obtenerEventosAPI(token);
      setTimeout(() => Alert.alert("¡Éxito!", isEditing ? "Evento actualizado con éxito." : "El evento ha sido programado en la nube."), 500);

      setTitulo("");
      setUbicacion("");
      setDescripcion("");
      setImagen(null);
      setFechaObjeto(new Date());
      setIsEditing(false);
      setEditingId(null);
    } catch (error) {
      console.error(error);
      setTimeout(() => Alert.alert("Error", "Problema de conexión con el servidor."), 500);
    } finally {
      setLoading(false);
    }
  };

  const toggleAsistencia = async (id) => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      const response = await fetch(`${BACKEND_URL}/agenda/asistir/${id}`, {
        method: "PUT",
        headers: { "x-auth-token": token }
      });
      const data = await response.json();

      if (response.ok) {
        setEventos((prev) =>
          prev.map((e) => (e._id === id ? { ...e, asistentes: data.asistentes } : e))
        );
      } else {
        Alert.alert("Error", data.mensaje);
      }
    } catch (error) {
      console.error("Error Asistencia:", error);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.background }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  // Filtramos la lista para que solo queden los activos
  const eventosVisibles = eventos.filter(evento => evento.estaActivo === true);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Agenda de Eventos</Text>
        
        {/* Aquí va el botón hacia la nueva pantalla (lo agregaremos después) */}
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {eventosVisibles.length === 0 ? (
          <Text style={{ color: theme.textSecondary, textAlign: "center", marginTop: 40 }}>
            No hay eventos programados.
          </Text>
        ) : (
          eventosVisibles.map((evento) => {
            const isAttending = evento.asistentes?.includes(userId);

            return (
              <View key={evento._id} style={styles.eventoCard}>
                <ImageBackground
                  source={{ uri: evento.imagen }}
                  style={styles.eventoImagen}
                  imageStyle={{ borderTopLeftRadius: 15, borderTopRightRadius: 15 }}
                >
                  <View style={styles.topCardRow}>
                    <View style={styles.fechaBadge}>
                      <Ionicons name="calendar" size={14} color="#FFF" />
                      <Text style={styles.fechaBadgeText}>
                        {formatFechaHora(new Date(evento.fecha))}
                      </Text>
                    </View>

                    {/* --- BOTONES DE STAFF DENTRO DE LA TARJETA --- */}
                    {(puedeEditar || esModerador) ? (
                      <View style={styles.actionsContainer}>
                        
                        {/* Botón de PDF */}
                        <TouchableOpacity 
                          style={[styles.actionButtonCard, { backgroundColor: theme.primary }]} 
                          onPress={async () => {
                            try {
                              // 1. Consultamos la BD al instante para tener la lista de asistencia fresca
                              const token = await AsyncStorage.getItem("userToken");
                              const response = await fetch(`${BACKEND_URL}/agenda`, {
                                headers: { "x-auth-token": token }
                              });
                              const eventosActualizados = await response.json();
                              
                              const eventoFresco = eventosActualizados.find(e => e._id === evento._id);

                              if (!eventoFresco) {
                                Alert.alert("Error", "No se encontró el evento.");
                                return;
                              }

                              const eventoParaPDF = {
                                ...eventoFresco,
                                fechaText: formatFechaHora(new Date(eventoFresco.fecha))
                              };

                              // 2. Armamos la lista con los usuarios reales de la base de datos
                              let listaFinal = [];
                              if (eventoFresco.asistentes && eventoFresco.asistentes.length > 0) {
                                if (typeof eventoFresco.asistentes[0] === 'object') {
                                  listaFinal = eventoFresco.asistentes.map(a => ({
                                    nombre: a.name || a.nombre || "Atleta Harri",
                                    correo: a.email || "Sin correo",
                                    telefono: a.telefono || "N/A", 
                                    estado: "Confirmado"
                                  }));
                                } else {
                                  Alert.alert("Aviso Backend", "Dile a Ángel que agregue .populate('asistentes') en la ruta GET /agenda.");
                                  return;
                                }
                              } else {
                                Alert.alert("Aviso", "Aún no hay usuarios registrados en este evento.");
                                return; 
                              }

                              const datosContacto = { correo: "contacto@harrifitness.com", telefono: "+58 412-0000000" };
                              
                              // 3. Llamamos a la función mágica que ahora descarga directo al teléfono
                              generarReporteAsistencia(eventoParaPDF, listaFinal, datosContacto);

                            } catch (error) {
                              console.error("Error al generar PDF:", error);
                              Alert.alert("Error", "Problema al cargar la lista de asistentes.");
                            }
                          }}
                        >
                          <Ionicons name="document-text" size={16} color="#FFF" />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionButtonCard} onPress={() => abrirModalEditar(evento)}>
                          <Ionicons name="pencil" size={16} color="#FFF" />
                        </TouchableOpacity>

                        {/* Botón de Ocultar (Ahora manda a bajas públicas) */}
                        <TouchableOpacity 
                          style={[styles.actionButtonCard, { backgroundColor: "#E67E22" }]} 
                          onPress={() => handleOcultarEvento(evento._id)}
                        >
                          <Ionicons name="eye-off" size={16} color="#FFF" />
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.actionButtonCard, { backgroundColor: theme.danger }]} onPress={() => handleEliminarEvento(evento._id)}>
                          <Ionicons name="trash" size={16} color="#FFF" />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      /* --- BOTÓN DE USUARIO NORMAL --- */
                      <TouchableOpacity
                        style={[styles.btnAsistir, isAttending && styles.btnAsistirActivo]}
                        onPress={() => toggleAsistencia(evento._id)}
                      >
                        <Ionicons
                          name={isAttending ? "checkmark-circle" : "calendar-outline"}
                          size={16}
                          color="#FFF"
                        />
                        <Text style={styles.btnAsistirText}>
                          {isAttending ? "Asistiré" : "Asistir"}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </ImageBackground>

                <View style={styles.eventoInfo}>
                  <Text style={styles.eventoTitulo}>{evento.titulo}</Text>
                  <View style={styles.infoRow}>
                    <Ionicons name="location" size={16} color={theme.primary} />
                    <Text style={styles.infoText}>{evento.ubicacion}</Text>
                  </View>
                  <Text style={styles.eventoDescripcion}>{evento.descripcion}</Text>
                  <Text style={{ fontSize: 12, color: theme.textSecondary, marginTop: 10, fontWeight: "bold" }}>
                    👥 {evento.asistentes?.length || 0} personas confirmadas
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {puedeEditar && (
        <TouchableOpacity style={styles.fab} onPress={abrirlModalCrear}>
          <Ionicons name="add" size={28} color="#FFF" />
        </TouchableOpacity>
      )}

      {puedeEditar && (
        <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
          <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {isEditing ? "Editar Evento" : "Nuevo Evento"}
                </Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close-circle" size={28} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.inputLabel}>Título del Evento</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ej. Bailoterapia Neón..."
                  placeholderTextColor={theme.textSecondary}
                  value={titulo}
                  onChangeText={setTitulo}
                />

                <Text style={styles.inputLabel}>Fecha y Hora Programada</Text>
                <View style={styles.dateDisplayBox}>
                  <Ionicons name="time-outline" size={20} color={theme.primary} />
                  <Text style={styles.dateDisplayText}>
                    {formatFechaHora(fechaObjeto)}
                  </Text>
                </View>

                <View style={styles.pickerButtonsRow}>
                  <TouchableOpacity style={styles.pickerSelectorButton} onPress={() => mostrarPicker("date")}>
                    <Ionicons name="calendar-outline" size={18} color="#FFF" />
                    <Text style={styles.pickerSelectorButtonText}>Ajustar Fecha</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.pickerSelectorButton} onPress={() => mostrarPicker("time")}>
                    <Ionicons name="alarm-outline" size={18} color="#FFF" />
                    <Text style={styles.pickerSelectorButtonText}>Ajustar Hora</Text>
                  </TouchableOpacity>
                </View>

                {showPicker && (
                  <DateTimePicker
                    value={fechaObjeto}
                    mode={mode}
                    is24Hour={false}
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    onChange={onChangePicker}
                    textColor={theme.textPrimary}
                  />
                )}

                <Text style={styles.inputLabel}>Ubicación</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ej. Parque Metropolitano, Canchas..."
                  placeholderTextColor={theme.textSecondary}
                  value={ubicacion}
                  onChangeText={setUbicacion}
                />

                <Text style={styles.inputLabel}>Descripción</Text>
                <TextInput
                  style={[styles.textInput, { minHeight: 80, textAlignVertical: "top" }]}
                  placeholder="Detalles sobre qué llevar, intensidad, etc."
                  placeholderTextColor={theme.textSecondary}
                  value={descripcion}
                  onChangeText={setDescripcion}
                  multiline
                />

                <Text style={styles.inputLabel}>Foto Promocional (Opcional)</Text>
                {imagen ? (
                  <TouchableOpacity onPress={seleccionarImagen}>
                    <Image source={{ uri: imagen }} style={styles.imagenPreview} />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.imageButton} onPress={seleccionarImagen}>
                    <Ionicons name="camera-outline" size={24} color={theme.primary} />
                    <Text style={styles.imageButtonText}>Subir Foto</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.saveButton} onPress={handleGuardarEvento}>
                  <Text style={styles.saveButtonText}>
                    {isEditing ? "Guardar Cambios" : "Programar Evento"}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: 50,
      paddingBottom: 20,
      paddingHorizontal: 15,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    headerTitle: { fontSize: 20, fontWeight: "bold", color: theme.textPrimary },
    scrollContent: { padding: 20, paddingBottom: 100 },
    eventoCard: {
      backgroundColor: theme.card,
      borderRadius: 15,
      marginBottom: 20,
      elevation: 4,
      shadowColor: "#000",
      shadowOpacity: 0.1,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
    },
    eventoImagen: { height: 150, justifyContent: "space-between", padding: 10 },
    topCardRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      width: "100%",
      alignItems: "center",
    },
    fechaBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(0,0,0,0.7)",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    fechaBadgeText: {
      color: "#FFF",
      fontSize: 12,
      fontWeight: "bold",
      marginLeft: 5,
    },
    actionsContainer: { flexDirection: "row", gap: 8 },
    actionButtonCard: {
      backgroundColor: "rgba(21, 30, 50, 0.8)",
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: "center",
      alignItems: "center",
    },
    btnAsistir: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(255, 255, 255, 0.25)",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: "#FFF",
    },
    btnAsistirActivo: {
      backgroundColor: theme.success || "#28a745",
      borderColor: theme.success || "#28a745",
    },
    btnAsistirText: {
      color: "#FFF",
      fontSize: 13,
      fontWeight: "bold",
      marginLeft: 6,
    },
    eventoInfo: { padding: 15 },
    eventoTitulo: {
      fontSize: 18,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 8,
    },
    infoRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
    infoText: { fontSize: 14, color: theme.textSecondary, marginLeft: 6 },
    eventoDescripcion: {
      fontSize: 14,
      color: theme.textPrimary,
      lineHeight: 20,
      marginTop: 5,
    },
    fab: {
      position: "absolute",
      width: 60,
      height: 60,
      alignItems: "center",
      justifyContent: "center",
      right: 20,
      bottom: 20,
      backgroundColor: theme.primary,
      borderRadius: 30,
      elevation: 5,
      shadowColor: "#000",
      shadowOpacity: 0.3,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
    },
    modalContent: {
      backgroundColor: theme.background,
      borderTopLeftRadius: 25,
      borderTopRightRadius: 25,
      padding: 20,
      maxHeight: "90%",
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    modalTitle: { fontSize: 22, fontWeight: "bold", color: theme.textPrimary },
    inputLabel: {
      fontSize: 14,
      fontWeight: "bold",
      color: theme.textSecondary,
      marginBottom: 8,
      marginTop: 15,
    },
    textInput: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      padding: 15,
      fontSize: 15,
      color: theme.textPrimary,
    },
    dateDisplayBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 10,
    },
    dateDisplayText: {
      fontSize: 16,
      color: theme.textPrimary,
      marginLeft: 10,
      fontWeight: "600",
    },
    pickerButtonsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 10,
    },
    pickerSelectorButton: {
      flex: 1,
      flexDirection: "row",
      backgroundColor: theme.secondary,
      padding: 12,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    pickerSelectorButtonText: {
      color: "#FFF",
      fontSize: 13,
      fontWeight: "bold",
    },
    imageButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.primary,
      borderStyle: "dashed",
    },
    imageButtonText: {
      marginLeft: 10,
      fontSize: 16,
      color: theme.primary,
      fontWeight: "bold",
    },
    imagenPreview: {
      width: "100%",
      height: 150,
      borderRadius: 12,
      resizeMode: "cover",
    },
    saveButton: {
      backgroundColor: theme.primary,
      padding: 15,
      borderRadius: 12,
      alignItems: "center",
      marginTop: 30,
      marginBottom: 20,
    },
    saveButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  });