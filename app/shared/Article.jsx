import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  Image,
  Dimensions,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Alert,
} from "react-native";
import React, { useState, useEffect } from "react";
import BackButton from "../../components/buttons/BackButton";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api"

const { width } = Dimensions.get("window");

export default function Article({ route, navigation }) {
  const article = route.params?.article || {
    id: "1",
    titulo: "5 Beneficios de entrenar fuerza",
    contenido: "El entrenamiento de fuerza no solo sirve para ganar músculo...",
    autor: "Redacción Harri",
    fecha: "Hoy",
    imagen:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1000&auto=format&fit=crop",
  };

  const { theme } = useTheme();
  const styles = getStyles(theme);

  const [nombreUsuarioLogueado, setNombreUsuarioLogueado] = useState("");
  const esAutorDelArticulo = article.autor === nombreUsuarioLogueado;

  // Detecta si tiene permisos de moderación
  const [puedeModerar, setPuedeModerar] = useState(false);

  const [comentarios, setComentarios] = useState(article.comentarios || []);
  const [nuevoComentario, setNuevoComentario] = useState("");

  useEffect(() => {
    const verificarRol = async () => {
      try {
        const role = await AsyncStorage.getItem("userRole");
        // Habilitamos los controles si el rol es moderator o admin
        if (role && ["moderator", "admin"].includes(role.toLowerCase())) {
          setPuedeModerar(true);
        }
      } catch (error) {
        console.error("Error al obtener rol:", error);
      }
    };
    verificarRol();
  }, []);

  useEffect(() => {
    const cargarDatosLocales = async () => {
      try {
        // 1. Verificamos el Rol
        const role = await AsyncStorage.getItem("userRole");
        if (role && ["moderator", "admin"].includes(role.toLowerCase())) {
          setPuedeModerar(true);
        }

        // 2. Traemos el nombre real del usuario logueado
        const userName = await AsyncStorage.getItem("userName"); 
        if (userName) {
          setNombreUsuarioLogueado(userName);
        }
      } catch (error) {
        console.error("Error al obtener datos locales:", error);
      }
    };
    cargarDatosLocales();
  }, []);

  const handleEnviarComentario = async () => {
    // Validamos que no envíen espacios en blanco
    if (!nuevoComentario.trim()) return;

    try {
      const token = await AsyncStorage.getItem("userToken");
      const idArticulo = article._id || article.id;

      const response = await fetch(`${BACKEND_URL}/blog/${idArticulo}/comentarios`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token,
        },
        body: JSON.stringify({ texto: nuevoComentario }),
      });

      if (response.ok) {
        const data = await response.json();
        
        setComentarios((prevComentarios) => [...prevComentarios, data.comentario]);
        
        // Limpiamos la caja de texto
        setNuevoComentario(""); 
      } else {
        Alert.alert("Error", "No se pudo publicar el comentario.");
      }
    } catch (error) {
      console.error("Error al enviar comentario:", error);
      Alert.alert("Error", "Problema de conexión con el servidor.");
    }
  };

  //  LÓGICAS EXCLUSIVAS DEL STAFF (Moderador / Admin) 
  const handleOcultarNoticia = () => {
    Alert.alert(
      "Ocultar Artículo",
      "¿Estás seguro de que deseas ocultar este artículo de la vista del público?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Ocultar",
          style: "destructive",
          onPress: async () => {
            try {
              // 1. Obtenemos el token del admin/moderador
              const token = await AsyncStorage.getItem("userToken");
              // Usamos _id porque MongoDB devuelve los IDs con guión bajo
              const articuloId = article._id || article.id; 

              // 2. Disparamos la petición al backend
              const response = await fetch(`${BACKEND_URL}/blog/${articuloId}/toggle-ocultar`, {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  "x-auth-token": token,
                },
              });

              if (response.ok) {
                Alert.alert("Éxito", "El artículo ha sido ocultado de la comunidad.");
                navigation.goBack(); // Volvemos al Home
              } else {
                const errorData = await response.json();
                Alert.alert("Error", errorData.msg || "No tienes permisos para esto.");
              }
            } catch (error) {
              console.error("Error al ocultar:", error);
              Alert.alert("Error", "Problema de conexión con el servidor.");
            }
          },
        },
      ],
    );
  };

  const handleBanearUsuario = (autor, idComentario, autorId) => {
    Alert.alert(
      "Banear Usuario",
      `¿Deseas suspender a ${autor} por violar las normas de la comunidad?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Banear",
          style: "destructive",
          onPress: async () => {
            if (autorId) {
              try {
                const token = await AsyncStorage.getItem("userToken");
                const response = await fetch(`${BACKEND_URL}/auth/toggle-ban/${autorId}`, {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/json",
                    "x-auth-token": token,
                  },
                });

                if (response.ok) {
                  // 🔥 FIX: Filtramos usando el autorId exacto en lugar del nombre
                  setComentarios((prev) => prev.filter((c) => c.usuarioId !== autorId));
                  Alert.alert("Usuario Baneado", "El usuario y sus comentarios han sido eliminados.");
                } else {
                  const errorData = await response.json();
                  Alert.alert("Error", errorData.mensaje || "No se pudo banear al usuario.");
                }
              } catch (error) {
                console.error("Error al banear:", error);
                Alert.alert("Error", "Problema de conexión con el servidor.");
              }
            } else {
              // Modo fallback si falta el ID
              setComentarios((prev) => prev.filter((c) => c.autor !== autor));
              Alert.alert(
                "Usuario Baneado (Modo Prueba)",
                "Para banearlo de verdad en MongoDB, necesitamos conectar los comentarios al backend."
              );
            }
          },
        },
      ],
    );
  };

  //  LÓGICA GENERAL PARA COMENTARIOS 
  const handleAccionComentario = async (comentario) => {
    const esMiComentario = comentario.autor === nombreUsuarioLogueado;

    if (esMiComentario || puedeModerar) {
      Alert.alert(
        "Eliminar comentario",
        "¿Estás seguro de que deseas borrar este comentario permanentemente?",
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Eliminar",
            style: "destructive",
            onPress: async () => {
              try {
                const token = await AsyncStorage.getItem("userToken");
                const articuloId = article._id || article.id;
                const comentarioId = comentario._id || comentario.id;

                const response = await fetch(`${BACKEND_URL}/blog/${articuloId}/comentarios/${comentarioId}`, {
                  method: "DELETE",
                  headers: {
                    "x-auth-token": token,
                  },
                });

                if (response.ok) {
                  // Lo borramos de la pantalla inmediatamente
                  setComentarios((prev) => prev.filter((c) => (c._id || c.id) !== comentarioId));
                } else {
                  const errorData = await response.json();
                  Alert.alert("Error", errorData.mensaje || "No se pudo eliminar el comentario.");
                }
              } catch (error) {
                console.error("Error al borrar:", error);
                Alert.alert("Error", "Fallo de conexión con el servidor.");
              }
            },
          },
        ],
      );
    } else {
      // Alerta de denuncia para usuarios normales CONECTADA AL BACKEND
      Alert.alert(
        "Reportar comentario",
        "¿Deseas denunciar este comentario por contenido inapropiado o spam?",
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Reportar",
            style: "destructive",
            onPress: async () => {
              try {
                const token = await AsyncStorage.getItem("userToken");
                const response = await fetch(`${BACKEND_URL}/reportes`, {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "x-auth-token": token,
                  },
                  body: JSON.stringify({
                    usuarioReportado: comentario.autor,
                    contenidoId: comentario._id || comentario.id,
                    tipoContenido: "comentario",
                    motivo: "Reporte de la comunidad",
                    comentario: comentario.texto
                  })
                });

                if (response.ok) {
                  Alert.alert("Reporte enviado", "El Staff revisará este comentario lo antes posible.");
                } else {
                  Alert.alert("Error", "No se pudo enviar el reporte en este momento.");
                }
              } catch (error) {
                Alert.alert("Error", "Fallo de conexión con el servidor.");
              }
            },
          },
        ],
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "padding"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
      <View style={styles.innerContainer}>
        <BackButton />

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <Image source={{ uri: article.imagen }} style={styles.mainImage} />

          <View style={styles.contentContainer}>
            <View style={styles.header}>
              <Text style={styles.title}>{article.titulo}</Text>

              <View style={styles.metaContainer}>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="person-outline"
                    size={16}
                    color={theme.textSecondary}
                  />
                  <Text style={styles.metaText}>{article.autor}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="calendar-outline"
                    size={16}
                    color={theme.textSecondary}
                  />
                  <Text style={styles.metaText}>{article.fecha}</Text>
                </View>
              </View>
            </View>

            {/* BOTÓN EXCLUSIVO PARA STAFF (Admin y Moderadores) */}
            {puedeModerar && (
              <TouchableOpacity
                style={styles.btnOcultarNoticia}
                onPress={handleOcultarNoticia}
              >
                <Ionicons name="eye-off" size={20} color="#FFF" />
                <Text style={styles.btnOcultarNoticiaText}>
                  Ocultar Noticia
                </Text>
              </TouchableOpacity>
            )}

            <View style={styles.body}>
              <Text style={styles.bodyText}>{article.contenido}</Text>
            </View>

            <View style={styles.comentariosSection}>
              <Text style={styles.comentariosTitulo}>
                Comentarios ({comentarios.length})
              </Text>

              {comentarios.map((comentario, index) => {
                // 🛡️ Escudo: Si por algún error de red llega un comentario vacío, lo ignoramos
                if (!comentario) return null; 

                const esMiComentario = comentario.autor === nombreUsuarioLogueado;
                
                // 🔥 LA LLAVE DEFINITIVA: Le ponemos un prefijo para asegurar que NUNCA choquen
                const claveUnica = comentario._id 
                  ? `mongo-${comentario._id}` 
                  : (comentario.id ? `local-${comentario.id}` : `fallback-${index}-${Date.now()}`);
                
                const fechaMostrada = comentario.fecha 
                  ? new Date(comentario.fecha).toLocaleDateString("es-ES", { day: '2-digit', month: 'short' }) 
                  : (comentario.tiempo || "Recientemente");

                return (
                  <View key={claveUnica} style={styles.comentarioCard}>
                    <View style={styles.comentarioAvatar}>
                      <Ionicons
                        name="person"
                        size={18}
                        color={theme.textSecondary}
                      />
                    </View>

                    <View style={styles.comentarioContenido}>
                      <View style={styles.comentarioHeader}>
                        <View style={styles.autorInfoRow}>
                          <Text style={styles.comentarioAutor}>
                            {comentario.autor}
                          </Text>
                          <Text style={styles.comentarioTiempo}>
                            {fechaMostrada}
                          </Text>
                        </View>

                        <View
                          style={{ flexDirection: "row", alignItems: "center" }}
                        >
                          {puedeModerar && !esMiComentario && (
                            <TouchableOpacity
                              onPress={() =>
                                handleBanearUsuario(
                                  comentario.autor,
                                  comentario._id || comentario.id,
                                  comentario.usuarioId
                                )
                              }
                              style={[styles.actionButton, { marginRight: 10 }]}
                            >
                              <Ionicons
                                name="ban"
                                size={16}
                                color={theme.danger || "#E74C3C"}
                              />
                            </TouchableOpacity>
                          )}

                          <TouchableOpacity
                            onPress={() => handleAccionComentario(comentario)}
                            style={styles.actionButton}
                          >
                            <Ionicons
                              name={
                                esMiComentario || puedeModerar
                                  ? "trash-outline"
                                  : "flag-outline"
                              }
                              size={16}
                              color={
                                esMiComentario || puedeModerar
                                  ? theme.danger || "#FF3B30"
                                  : theme.textSecondary
                              }
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <Text style={styles.comentarioTexto}>
                        {comentario.texto}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* INPUT DE COMENTARIOS */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Escribe un comentario..."
            placeholderTextColor={theme.textSecondary}
            value={nuevoComentario}
            onChangeText={setNuevoComentario}
            multiline
            maxLength={200}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              !nuevoComentario.trim() && styles.sendButtonDisabled,
            ]}
            onPress={handleEnviarComentario}
            disabled={!nuevoComentario.trim()}
          >
            <Ionicons name="send" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/*  BOTÓN FLOTANTE PARA EDITAR (Visible SIEMPRE que seas el autor)  */}
      {esAutorDelArticulo && (
        <TouchableOpacity
          style={styles.fabEdit}
          onPress={() =>
            navigation.navigate("EditArticle", { article: article })
          }
        >
          <Ionicons name="pencil" size={24} color="#FFF" />
        </TouchableOpacity>
      )}
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    innerContainer: { flex: 1 },
    scrollContent: { paddingBottom: 20 },
    mainImage: { width: width, height: 250 },
    contentContainer: {
      padding: 20,
      backgroundColor: theme.card,
      borderTopLeftRadius: 25,
      borderTopRightRadius: 25,
      marginTop: -25,
    },
    header: {
      marginBottom: 20,
      paddingBottom: 15,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    title: {
      fontSize: 24,
      fontWeight: "bold",
      color: theme.textPrimary,
      lineHeight: 32,
      marginBottom: 10,
    },
    metaContainer: { flexDirection: "row" },
    metaItem: { flexDirection: "row", alignItems: "center", marginRight: 15 },
    metaText: { fontSize: 14, color: theme.textSecondary, marginLeft: 5 },

    // ESTILOS NUEVOS DE MODERADOR/ADMIN
    btnOcultarNoticia: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "#E67E22",
      padding: 12,
      borderRadius: 10,
      marginBottom: 20,
    },
    btnOcultarNoticiaText: {
      color: "#FFF",
      fontSize: 16,
      fontWeight: "bold",
      marginLeft: 10,
    },

    body: { marginBottom: 30 },
    bodyText: {
      fontSize: 16,
      color: theme.textPrimary,
      lineHeight: 26,
      textAlign: "justify",
    },
    comentariosSection: {
      borderTopWidth: 1,
      borderTopColor: theme.border,
      paddingTop: 20,
    },
    comentariosTitulo: {
      fontSize: 18,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 15,
    },
    comentarioCard: { flexDirection: "row", marginBottom: 15 },
    comentarioAvatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.border,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 10,
    },
    comentarioContenido: {
      flex: 1,
      backgroundColor: theme.background,
      padding: 12,
      borderRadius: 12,
      borderTopLeftRadius: 0,
    },
    comentarioHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 4,
    },
    autorInfoRow: { flexDirection: "row", alignItems: "center" },
    actionButton: { padding: 4 },
    comentarioAutor: {
      fontSize: 14,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginRight: 8,
    },
    comentarioTiempo: { fontSize: 12, color: theme.textSecondary },
    comentarioTexto: {
      fontSize: 14,
      color: theme.textSecondary,
      lineHeight: 20,
    },
    inputContainer: {
      flexDirection: "row",
      alignItems: "flex-end",
      padding: 15,
      backgroundColor: theme.card,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      elevation: 10,
      shadowColor: "#000",
      shadowOpacity: 0.1,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: -3 },
    },
    textInput: {
      flex: 1,
      backgroundColor: theme.background,
      borderRadius: 20,
      paddingHorizontal: 15,
      paddingTop: 12,
      paddingBottom: 12,
      minHeight: 45,
      maxHeight: 100,
      fontSize: 15,
      color: theme.textPrimary,
    },
    sendButton: {
      backgroundColor: theme.primary,
      width: 45,
      height: 45,
      borderRadius: 25,
      justifyContent: "center",
      alignItems: "center",
      marginLeft: 10,
    },
    sendButtonDisabled: { backgroundColor: theme.border },
    fabEdit: {
      position: "absolute",
      width: 56,
      height: 56,
      alignItems: "center",
      justifyContent: "center",
      right: 20,
      bottom: 90,
      backgroundColor: theme.primary,
      borderRadius: 28,
      elevation: 5,
      shadowColor: "#000",
      shadowOpacity: 0.3,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },
  });
