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
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import BackButton from "../../components/buttons/BackButton";
import { useTheme } from "../../context/ThemeContext";
import * as FileSystem from 'expo-file-system/legacy';

import { supabase } from '../../utils/supabase'; 
import { BACKEND_URL } from '../../utils/api'; 

export default function CreateRoutine({ navigation, route }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const rutinaAEditar = route.params?.rutinaEditar;
  const isEditing = !!rutinaAEditar;

  const [titulo, setTitulo] = useState(rutinaAEditar?.titulo || "");
  const [descripcion, setDescripcion] = useState(rutinaAEditar?.descripcion || "");
  const [nivel, setNivel] = useState(rutinaAEditar?.nivel || "Principiante");
  const [tiempo, setTiempo] = useState(rutinaAEditar?.tiempo ? String(rutinaAEditar.tiempo) : "");
  const [calorias, setCalorias] = useState(rutinaAEditar?.calorias ? String(rutinaAEditar.calorias) : "");
  const [video, setVideo] = useState(rutinaAEditar?.videoUrl || null); 
  
  const [youtubeLink, setYoutubeLink] = useState(rutinaAEditar?.videoId ? `https://youtu.be/${rutinaAEditar.videoId}` : "");
  const [isUploading, setIsUploading] = useState(false);

  const niveles = ["Principiante", "Intermedio", "Avanzado"];

  const seleccionarVideo = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert("Permiso denegado", "Necesitamos acceso a tu galería para el video.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      const fileSizeInMB = asset.fileSize ? asset.fileSize / (1024 * 1024) : 0;

      if (fileSizeInMB > 50) {
        Alert.alert(
          "Video muy pesado 🏋️‍♂️", 
          `El video pesa ${fileSizeInMB.toFixed(1)}MB. Para mantener la velocidad óptima de HarriFitness, el límite local es de 50MB.\n\n💡 Tip Pro: Te recomendamos subir tus videos a YouTube y pegar el enlace directamente. ¡Es más rápido y ahorra datos!`
        );
        return;
      }

      setVideo(asset.uri);
    }
  };

  const extraerIdYoutube = (url) => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/gi;
    const match = regex.exec(url);
    return match ? match[1] : null;
  };

  const handleGuardarRutina = async () => {
    if (!titulo.trim() || !tiempo.trim() || !calorias.trim()) {
      Alert.alert("Campos incompletos", "El título, tiempo y calorías son obligatorios.");
      return;
    }

    try {
      setIsUploading(true);
      let videoUrlFinal = null; 
      let videoIdFinal = null;

      // Funcion cuando el entrenador sube un video local SupaBase 
      if (video && video.startsWith("file://")) {
        console.log("Subiendo video de forma nativa con Expo FileSystem...");
        const fileName = `rutina_${Date.now()}.mp4`;
        
        // Usamos directamente las credenciales de tu nuevo bucket 
        const supabaseUrl = "https://vtosouhzkxcitcaaxdqu.supabase.co"; 
        const anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0b3NvdWh6a3hjaXRjYWF4ZHF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUxNTg4MTcsImV4cCI6MjEwMDczNDgxN30.IYrTpskv62Oki1E19Jbr0hr1ZMOpORpddfJB5lkPX5k";
        
        const uploadUrl = `${supabaseUrl}/storage/v1/object/Rutinas_Videos/${fileName}`;
        
        console.log("URL de destino verificada:", uploadUrl);

        // Subimos el archivo nativamente saltándonos el puente de JavaScript
        const uploadResult = await FileSystem.uploadAsync(uploadUrl, video, {
          httpMethod: 'POST',
          headers: {
            Authorization: `Bearer ${anonKey}`,
            apikey: anonKey,
            'Content-Type': 'video/mp4',
          },
        });

        if (uploadResult.status !== 200) {
          console.error("Detalle del error de la API:", uploadResult.body);
          throw new Error("Fallo la subida directa a Supabase");
        }

        // Obtenemos la URL pública usando el cliente normal de Supabase
        const { data: { publicUrl } } = supabase.storage
          .from('Rutinas_Videos')
          .getPublicUrl(fileName);

        videoUrlFinal = publicUrl;
        console.log("¡Video subido a Supabase exitosamente! Link:", videoUrlFinal);
      }

      const videoIdExtraido = youtubeLink ? extraerIdYoutube(youtubeLink) : null;

      const rutinaData = {
        titulo,
        descripcion,
        nivel,
        tiempo: Number(tiempo), 
        calorias: Number(calorias)
      };

      if (videoUrlFinal) rutinaData.videoUrl = videoUrlFinal;
      if (videoIdExtraido) rutinaData.videoId = videoIdExtraido;

      const url = isEditing
        ? `${BACKEND_URL}/rutinas/${rutinaAEditar._id}` 
        : `${BACKEND_URL}/rutinas/crear`;
        
      const method = isEditing ? 'PUT' : 'POST';

      console.log(`Guardando en MongoDB Atlas a través de: ${url}`);
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rutinaData)
      });

      const dbData = await response.json();

      if (response.ok) {
        Alert.alert(
          isEditing ? "¡Rutina Actualizada!" : "¡Rutina Creada!",
          isEditing ? "Los cambios se guardaron exitosamente." : "La rutina ya está disponible en la plataforma.",
          [{ text: "OK", onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert("Error de Base de Datos", dbData.mensaje || "Hubo un problema al guardar.");
      }

    } catch (error) {
      console.error("Error en el proceso:", error);
      Alert.alert("Error de Conexión", "Revisa que tu backend esté encendido y la IP sea la correcta.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>
          {isEditing ? "Editar Rutina" : "Crear Rutina"}
        </Text>
        <TouchableOpacity
          style={styles.publishButton}
          onPress={handleGuardarRutina}
          disabled={isUploading}
        >
          {isUploading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.publishText}>
              {isEditing ? "Actualizar" : "Guardar"}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <TextInput
          style={styles.titleInput}
          placeholder="Nombre de la rutina..."
          placeholderTextColor={theme.textSecondary}
          value={titulo}
          onChangeText={setTitulo}
          multiline
        />

        <Text style={styles.sectionLabel}>Nivel de Dificultad</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsContainer}
        >
          {niveles.map((n) => {
            const isSelected = nivel === n;
            return (
              <TouchableOpacity
                key={n}
                style={[
                  styles.chip,
                  isSelected && {
                    backgroundColor: theme.primary,
                    borderColor: theme.primary,
                  },
                ]}
                onPress={() => setNivel(n)}
              >
                <Text
                  style={[
                    styles.chipText,
                    isSelected && { color: "#FFF", fontWeight: "bold" },
                  ]}
                >
                  {n}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.row}>
          <View style={styles.halfInputContainer}>
            <Text style={styles.sectionLabel}>Tiempo (min)</Text>
            <View style={styles.inputWithIcon}>
              <Ionicons
                name="time-outline"
                size={20}
                color={theme.textSecondary}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.flexInput}
                placeholder="Ej. 45"
                placeholderTextColor={theme.textSecondary}
                value={tiempo}
                onChangeText={setTiempo}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.halfInputContainer}>
            <Text style={styles.sectionLabel}>Calorías (kcal)</Text>
            <View style={styles.inputWithIcon}>
              <Ionicons
                name="flame-outline"
                size={20}
                color={theme.textSecondary}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.flexInput}
                placeholder="Ej. 300"
                placeholderTextColor={theme.textSecondary}
                value={calorias}
                onChangeText={setCalorias}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Descripción / Enfoque</Text>
        <TextInput
          style={styles.descInput}
          placeholder="Ej: Rutina enfocada en hipertrofia de tren superior..."
          placeholderTextColor={theme.textSecondary}
          value={descripcion}
          onChangeText={setDescripcion}
          multiline
          textAlignVertical="top"
        />

        {/* --- SECCIÓN PARA SUBIR VIDEO O PEGAR LINK --- */}
        <Text style={styles.sectionLabel}>Video de la Rutina (Sube un archivo)</Text>
        
        <Text style={{ color: theme.textSecondary, fontSize: 13, marginBottom: 12, fontStyle: 'italic' }}>
          * Límite máximo: 50 MB. Si tu video es más largo o pesado, te recomendamos usar un enlace de YouTube para una mejor experiencia.
        </Text>

        {video ? (
          <TouchableOpacity
            style={styles.videoPreviewContainer}
            onPress={seleccionarVideo}
          >
            <Ionicons name="play-circle" size={60} color={theme.primary} />
            <Text style={styles.videoSuccessText}>
              Video cargado correctamente
            </Text>
            <View style={styles.imageEditOverlay}>
              <Ionicons name="pencil" size={20} color="#FFF" />
              <Text style={styles.imageEditText}>Cambiar video</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.imageButton}
            onPress={seleccionarVideo}
          >
            <Ionicons name="videocam-outline" size={24} color={theme.primary} />
            <Text style={styles.imageButtonText}>Añadir Video</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.sectionLabel}>O pega un enlace de YouTube</Text>
        <TextInput
          style={styles.youtubeInput}
          placeholder="Ej: https://youtu.be/..."
          placeholderTextColor={theme.textSecondary}
          value={youtubeLink}
          onChangeText={setYoutubeLink}
        />
        
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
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
      paddingBottom: 15,
      paddingHorizontal: 15,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    headerTitle: { fontSize: 20, fontWeight: "bold", color: theme.textPrimary },
    publishButton: {
      backgroundColor: theme.success || "#2ECC71",
      paddingHorizontal: 15,
      paddingVertical: 8,
      borderRadius: 20,
    },
    publishText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
    scrollContent: { padding: 20, paddingBottom: 40 },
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
    chipsContainer: { flexDirection: "row", marginBottom: 15 },
    chip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      marginRight: 10,
      backgroundColor: theme.card,
    },
    chipText: { color: theme.textPrimary, fontSize: 14 },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 5,
    },
    halfInputContainer: { width: "48%" },
    inputWithIcon: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      paddingHorizontal: 10,
      height: 50,
    },
    inputIcon: { marginRight: 8 },
    flexInput: { flex: 1, color: theme.textPrimary, fontSize: 15 },
    descInput: {
      backgroundColor: theme.card,
      borderRadius: 12,
      padding: 15,
      fontSize: 15,
      color: theme.textPrimary,
      borderWidth: 1,
      borderColor: theme.border,
      minHeight: 100,
    },
    youtubeInput: {
      backgroundColor: theme.card,
      borderRadius: 12,
      padding: 15,
      fontSize: 15,
      color: theme.textPrimary,
      borderWidth: 1,
      borderColor: theme.border,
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
      marginTop: 10,
      height: 120,
    },
    imageButtonText: {
      marginLeft: 10,
      fontSize: 16,
      color: theme.primary,
      fontWeight: "bold",
    },
    videoPreviewContainer: {
      marginTop: 10,
      borderRadius: 12,
      overflow: "hidden",
      height: 150,
      width: "100%",
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      justifyContent: "center",
      alignItems: "center",
    },
    videoSuccessText: {
      color: theme.textPrimary,
      marginTop: 10,
      fontSize: 14,
      fontWeight: "500",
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
    imageEditText: { color: "#FFF", marginLeft: 8, fontWeight: "bold" },
  });