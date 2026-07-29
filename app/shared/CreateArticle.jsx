import React, { useState, useEffect } from "react";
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
import BackButton from "../../components/buttons/BackButton";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../../utils/supabase";
import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';

export default function CreateArticle({ navigation }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const [titulo, setTitulo] = useState("");
  const [extracto, setExtracto] = useState("");
  const [contenido, setContenido] = useState("");
  const [categoria, setCategoria] = useState("Entrenamiento");
  const [imagen, setImagen] = useState(null);

  const categorias = ["Entrenamiento", "Nutrición", "Salud"];

  // --- INTERCEPTAR EL BOTÓN DE ATRÁS ---
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      // Si todos los campos están vacíos, dejamos que el usuario salga sin preguntar
      if (!titulo && !extracto && !contenido && !imagen) {
        return;
      }

      // Prevenimos que salga automáticamente
      e.preventDefault();

      // Mostramos la alerta de confirmación
      Alert.alert(
        "Descartar cambios",
        "¿Estás seguro de que quieres salir? Estos cambios no se guardarán.",
        [
          { text: "Cancelar", style: "cancel", onPress: () => {} },
          {
            text: "Salir sin guardar",
            style: "destructive",
            onPress: () => navigation.dispatch(e.data.action),
          },
        ],
      );
    });

    return unsubscribe;
  }, [navigation, titulo, extracto, contenido, imagen]);
  // -------------------------------------

  const seleccionarImagen = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert(
        "Permiso denegado",
        "Necesitamos acceso a tus fotos para subir la portada.",
      );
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

  const uploadImageToSupabase = async (uri) => {
    try {
      // 1. Leemos el archivo usando la nueva API
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) throw new Error("Archivo no encontrado");

      // 2. Leemos el contenido en formato base64
      const base64 = await FileSystem.readAsStringAsync(uri, { 
        encoding: FileSystem.EncodingType.Base64 
      });

      const fileExt = uri.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      
      // Cambiamos 'blog/' por 'portadas/' o simplemente dejamos el nombre del archivo
      // para que se guarde directo en la raíz del bucket 'articulos'
      const filePath = `${fileName}`; 

      // 3. Subimos usando el buffer decodificado al bucket 'articulos'
      const { data, error } = await supabase.storage
        .from('articulos') // <-- CORREGIDO AQUÍ
        .upload(filePath, decode(base64), { 
          contentType: `image/${fileExt}`,
          upsert: true 
        });

      if (error) throw error;

      // 4. Obtenemos la URL del bucket 'articulos'
      const { data: urlData } = supabase.storage.from('articulos').getPublicUrl(filePath); // <-- CORREGIDO AQUÍ
      return urlData.publicUrl;
      
    } catch (error) {
      console.error("❌ Error subiendo a Supabase:", error);
      return null;
    }
  };

  const handlePublicar = async () => {
  if (!titulo.trim() || !extracto.trim() || !contenido.trim() || !imagen) {
    Alert.alert("Campos incompletos", "Llena todo y añade una imagen.");
    return;
  }

  try {
    // PASO A: Subir imagen y esperar la URL pública
    const imageUrl = await uploadImageToSupabase(imagen);
    if (!imageUrl) {
      Alert.alert("Error", "No se pudo subir la imagen.");
      return;
    }

    // PASO B: Guardar todo en MongoDB con la URL recibida
    const token = await AsyncStorage.getItem("userToken");
    const response = await fetch(`${BACKEND_URL}/blog`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-auth-token": token,
      },
      body: JSON.stringify({
        titulo,
        extracto,
        contenido,
        categoria,
        imagen: imageUrl,
      }),
    });

    if (response.ok) {
      // 1. Limpiamos los estados para que el listener de navegación no detecte cambios pendientes
      setTitulo("");
      setExtracto("");
      setContenido("");
      setImagen(null);

      // 2. Mostramos el mensaje y volvemos atrás limpiamente
      Alert.alert("¡Éxito!", "Artículo publicado correctamente.", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    }
  } catch (error) {
    console.error("Error al publicar:", error);
  }
};

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <BackButton />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Nuevo Artículo</Text>
        <TouchableOpacity style={styles.publishButton} onPress={handlePublicar}>
          <Text style={styles.publishText}>Publicar</Text>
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

        <Text style={styles.sectionLabel}>Extracto (Resumen corto)</Text>
        <TextInput
          style={styles.extractInput}
          placeholder="Escribe un breve resumen para la tarjeta..."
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

        {/* --- PREVISUALIZACIÓN DE LA IMAGEN --- */}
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
            <Text style={styles.imageButtonText}>Añadir Imagen de Portada</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
      paddingTop: 50,
    },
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
      backgroundColor: theme.primary,
      paddingHorizontal: 15,
      paddingVertical: 8,
      borderRadius: 20,
    },
    publishText: {
      color: "#FFF",
      fontWeight: "bold",
      fontSize: 14,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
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
    categoriesContainer: {
      flexDirection: "row",
      marginBottom: 10,
    },
    categoryChip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      marginRight: 10,
      backgroundColor: theme.card,
    },
    categoryText: {
      color: theme.textPrimary,
      fontSize: 14,
    },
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
    // Estilos ajustados para asegurar que la imagen se vea
    imagePreviewContainer: {
      marginTop: 20,
      borderRadius: 12,
      overflow: "hidden",
      height: 200,
      width: "100%", // Obligamos a que tome el ancho completo
      position: "relative",
      backgroundColor: theme.card, // Fondo de apoyo
    },
    imagePreview: {
      width: "100%",
      height: 200, // Obligamos a que tenga una altura fija
      resizeMode: "cover",
    },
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
    imageEditText: {
      color: "#FFF",
      marginLeft: 8,
      fontWeight: "bold",
    },
  });
