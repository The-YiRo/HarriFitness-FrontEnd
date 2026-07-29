import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import BackButton from "../../components/buttons/BackButton";
import { useTheme } from "../../context/ThemeContext";
import { supabase } from '../../utils/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Asumo que importas esto desde algún archivo de configuración (ej. api.js o config.js). 
// Si lo tienes en otro archivo, usa el import correspondiente. Lo dejo aquí según me indicaste:
export const BACKEND_URL = "http://10.64.233.199:8080/api";

export default function EditArticle({ navigation, route }) {
  // 1. Recibimos el artículo que vamos a editar por parámetros
  const { article } = route.params;
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // 2. Inicializamos los estados CON la información del artículo
  const [titulo, setTitulo] = useState(article?.titulo || "");
  const [extracto, setExtracto] = useState(article?.extracto || "");
  const [contenido, setContenido] = useState(article?.contenido || "");
  const [categoria, setCategoria] = useState(
    article?.categoria || "Entrenamiento",
  );
  const [imagen, setImagen] = useState(article?.imagen || null);

  const categorias = ["Entrenamiento", "Nutrición", "Salud"];

  const seleccionarImagen = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert(
        "Permiso denegado",
        "Necesitamos acceso a tus fotos para cambiar la portada.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"], // o usar ImagePicker.MediaTypeOptions.Images en versiones nuevas
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImagen(result.assets[0].uri);
    }
  };

  const handleActualizar = async () => {
    if (!titulo.trim() || !extracto.trim() || !contenido.trim() || !imagen) {
      Alert.alert("Campos incompletos", "No puedes dejar campos vacíos.");
      return;
    }

    try {
      let imagenFinalUrl = imagen; 
      
      // 1. Verificar si la imagen es nueva (es decir, viene del teléfono como file://)
      if (imagen.startsWith('file://')) {
        // Truco anti-caché: Le agregamos la fecha al nombre para que la app reconozca que es una foto nueva
        const nombreArchivo = `articulo_${article._id || article.id}_${Date.now()}.jpg`;
        
        // MÉTODO INFALIBLE: Leemos el archivo directamente como Base64 usando FileSystem nativo
        const base64 = await FileSystem.readAsStringAsync(imagen, {
          encoding: 'base64',
        });

        // Subimos a Supabase pasando el Base64 decodificado a ArrayBuffer
        const { data, error } = await supabase.storage
          .from('articulos')
          .upload(nombreArchivo, decode(base64), {
            contentType: 'image/jpeg',
            upsert: true, // Esto permite sobreescribir si fuera necesario
          });

        if (error) {
          console.error("Error subiendo imagen:", error);
          Alert.alert("Error", "No se pudo subir la nueva portada.");
          return;
        }

        // Obtenemos la nueva URL pública
        const { data: publicUrlData } = supabase.storage
          .from('articulos')
          .getPublicUrl(nombreArchivo);
          
        imagenFinalUrl = publicUrlData.publicUrl;
      }

      /// 2. Mandamos la actualización a tu backend de Node (MongoDB)
      const token = await AsyncStorage.getItem('userToken'); 
      const articuloId = article._id || article.id;
      
      const backendResponse = await fetch(`${BACKEND_URL}/blog/${articuloId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token
        },
        body: JSON.stringify({
          titulo,
          extracto,
          contenido,
          categoria,
          imagen: imagenFinalUrl
        })
      });

      // 🔍 ¡EL CAMBIO ESTÁ AQUÍ! Leemos la respuesta del servidor antes de lanzar el error
      const responseData = await backendResponse.json(); 

      if (!backendResponse.ok) {
        // Lanzamos el error con el mensaje exacto del backend (ej: "No tienes permisos")
        throw new Error(responseData.mensaje || "Error desconocido en el servidor");
      }

      Alert.alert("¡Actualizado! ✅", "Los cambios han sido guardados.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);

    } catch (error) {
      console.error("Error al actualizar:", error);
      // Mostramos el error real en la pantalla del teléfono
      Alert.alert("Error del Backend", error.message);
    }
  };

  const handleEliminar = () => {
    Alert.alert(
      "Eliminar Artículo",
      "¿Estás seguro de que deseas eliminar esta publicación? Esta acción no se puede deshacer.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("userToken");
              const articuloId = article._id || article.id;

              console.log(`Enviando DELETE a: ${BACKEND_URL}/blog/${articuloId}`);

              const response = await fetch(`${BACKEND_URL}/blog/${articuloId}`, {
                method: "DELETE",
                headers: {
                  "Content-Type": "application/json",
                  "x-auth-token": token,
                },
              });

              // Capturamos el texto primero para verificar si es HTML o JSON
              const responseText = await response.text();
              let data = {};
              
              try {
                data = JSON.parse(responseText);
              } catch (e) {
                console.error("El servidor devolvió HTML/Texto en vez de JSON:", responseText);
              }

              if (response.ok) {
                Alert.alert("Éxito", data.mensaje || "El artículo ha sido eliminado permanentemente.");
                navigation.popToTop();
              } else {
                Alert.alert("Error", data.mensaje || `Error del servidor (${response.status})`);
              }
            } catch (error) {
              console.error("Error de red al eliminar artículo:", error);
              Alert.alert("Error", "Problema de conexión con el servidor.");
            }
          },
        },
      ],
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <BackButton />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Editar Artículo</Text>
        <TouchableOpacity
          style={styles.publishButton}
          onPress={handleActualizar}
        >
          <Text style={styles.publishText}>Guardar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <TextInput
          style={styles.titleInput}
          placeholder="Título del artículo..."
          placeholderTextColor={theme.textSecondary}
          value={titulo}
          onChangeText={setTitulo}
          multiline
        />

        <Text style={styles.sectionLabel}>Categoría</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesContainer}
        >
          {categorias.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                categoria === cat && {
                  backgroundColor: theme.primary,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => setCategoria(cat)}
            >
              <Text
                style={[
                  styles.categoryText,
                  categoria === cat && { color: "#FFF" },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.sectionLabel}>Extracto</Text>
        <TextInput
          style={styles.extractInput}
          placeholder="Escribe un breve resumen..."
          placeholderTextColor={theme.textSecondary}
          value={extracto}
          onChangeText={setExtracto}
          multiline
          maxLength={120}
        />

        <Text style={styles.sectionLabel}>Contenido</Text>
        <View style={styles.contentEditor}>
          <TextInput
            style={styles.contentInput}
            placeholder="Escribe tu artículo aquí..."
            placeholderTextColor={theme.textSecondary}
            value={contenido}
            onChangeText={setContenido}
            multiline
            textAlignVertical="top"
          />
        </View>

        {imagen ? (
          <TouchableOpacity
            style={styles.imagePreviewContainer}
            onPress={seleccionarImagen}
          >
            <Image source={{ uri: imagen }} style={styles.imagePreview} />
            <View style={styles.imageEditOverlay}>
              <Ionicons name="pencil" size={20} color="#FFF" />
              <Text style={styles.imageEditText}>Cambiar portada</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.imageButton}
            onPress={seleccionarImagen}
          >
            <Ionicons name="image-outline" size={24} color={theme.primary} />
            <Text style={styles.imageButtonText}>Añadir Portada</Text>
          </TouchableOpacity>
        )}

        {/* 3. Botón para eliminar el artículo */}
        <TouchableOpacity style={styles.deleteButton} onPress={handleEliminar}>
          <Ionicons name="trash-outline" size={20} color={theme.danger} />
          <Text style={[styles.deleteText, { color: theme.danger }]}>
            Eliminar Artículo
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, paddingTop: 50 },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      marginBottom: 20,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginLeft: 40,
    },
    publishButton: {
      backgroundColor: theme.success || "#2ECC71",
      paddingHorizontal: 15,
      paddingVertical: 8,
      borderRadius: 20,
    },
    publishText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
    scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },
    titleInput: {
      fontSize: 28,
      fontWeight: "bold",
      color: theme.textPrimary,
      marginBottom: 20,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      paddingBottom: 10,
    },
    sectionLabel: {
      fontSize: 14,
      fontWeight: "bold",
      color: theme.textSecondary,
      marginTop: 15,
      marginBottom: 10,
    },
    categoriesContainer: { flexDirection: "row", marginBottom: 10 },
    categoryChip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      marginRight: 10,
      backgroundColor: theme.card,
    },
    categoryText: { color: theme.textPrimary, fontSize: 14 },
    extractInput: {
      backgroundColor: theme.card,
      borderRadius: 12,
      padding: 15,
      fontSize: 15,
      color: theme.textPrimary,
      borderWidth: 1,
      borderColor: theme.border,
      minHeight: 80,
    },
    contentEditor: {
      backgroundColor: theme.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      minHeight: 250,
      padding: 15,
    },
    contentInput: {
      flex: 1,
      fontSize: 16,
      color: theme.textPrimary,
      lineHeight: 24,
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
      marginTop: 20,
    },
    imageButtonText: {
      marginLeft: 10,
      fontSize: 16,
      color: theme.primary,
      fontWeight: "bold",
    },
    imagePreviewContainer: {
      marginTop: 20,
      borderRadius: 12,
      overflow: "hidden",
      height: 200,
      width: "100%",
      position: "relative",
      backgroundColor: theme.card,
    },
    imagePreview: { width: "100%", height: 200, resizeMode: "cover" },
    imageEditOverlay: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: "rgba(0,0,0,0.6)",
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      paddingVertical: 10,
    },
    imageEditText: { color: "#FFF", marginLeft: 8, fontWeight: "bold" },
    deleteButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 40,
      padding: 15,
      borderRadius: 12,
      backgroundColor: "rgba(200, 16, 46, 0.1)",
    }, 
    deleteText: { marginLeft: 8, fontSize: 16, fontWeight: "bold" },
  });