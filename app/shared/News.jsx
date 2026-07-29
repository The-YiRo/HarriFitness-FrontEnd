import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import React, { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import BackButton from "../../components/buttons/BackButton";
import NewsCard from "../../components/cards/NewsCard";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api"; // Importamos la URL de tu backend

// Recibimos la ruta para leer parámetros opcionales
export default function News({ navigation, route }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Leemos parámetros si venimos de "Mis Artículos"
  const filterByAuthor = route.params?.filterByAuthor;
  const customTitle = route.params?.title || "Blog y Noticias";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [sortOrder, setSortOrder] = useState("recientes");

  // Estados dinámicos para MongoDB
  const [noticias, setNoticias] = useState([]);
  const [loading, setLoading] = useState(true);

  const categorias = ["Todas", "Entrenamiento", "Nutrición", "Salud"];

  // Efecto para traer los artículos de MongoDB al montar la pantalla
  useEffect(() => {
    const fetchNoticias = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/blog`);
        if (response.ok) {
          const data = await response.json();
          setNoticias(data);
        } else {
          console.error("Error al obtener los blogs del servidor");
        }
      } catch (error) {
        console.error("Fallo de conexión:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNoticias();
  }, []);

  // Lógica de filtrado y ordenamiento encadenada
  const noticiasProcesadas = noticias
    .filter((noticia) => {
      // 1. Filtro por autor (si venimos de "Mis Artículos")
      if (filterByAuthor && noticia.autor !== filterByAuthor) return false;

      // 2. Filtro por búsqueda de texto (Validamos que existan antes de leerlos)
      const titulo = noticia.titulo || "";
      const extracto = noticia.extracto || "";
      const coincideTexto =
        titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        extracto.toLowerCase().includes(searchQuery.toLowerCase());

      // 3. Filtro por categoría
      const coincideCategoria =
        selectedCategory === "Todas" || noticia.categoria === selectedCategory;

      return coincideTexto && coincideCategoria;
    })
    .sort((a, b) => {
      // 4. Ordenamiento por fecha (Usando createdAt de MongoDB)
      const timeA = new Date(a.createdAt || Date.now()).getTime();
      const timeB = new Date(b.createdAt || Date.now()).getTime();

      if (sortOrder === "recientes") {
        return timeB - timeA;
      } else {
        return timeA - timeB;
      }
    });

  const handleLeerNoticia = (noticiaSeleccionada) => {
    // Marcamos como leído localmente en la pantalla
    setNoticias((noticiasActuales) =>
      noticiasActuales.map((noticia) =>
        (noticia._id || noticia.id) === (noticiaSeleccionada._id || noticiaSeleccionada.id)
          ? { ...noticia, leido: true }
          : noticia,
      ),
    );
    // Pasamos todo el objeto a la pantalla de Artículo
    navigation.navigate("Article", { article: noticiaSeleccionada });
  };

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "recientes" ? "antiguos" : "recientes"));
  };

  // Helper para darle formato a la fecha que llega de Mongo
  const formatearFecha = (fechaString) => {
    if (!fechaString) return "Recientemente";
    const opciones = { day: "2-digit", month: "short", year: "numeric" };
    return new Date(fechaString).toLocaleDateString("es-ES", opciones);
  };

  return (
    <View style={styles.container}>
      <BackButton />

      <View style={styles.header}>
        <Text style={styles.title}>{customTitle}</Text>
      </View>

      <View style={styles.filterSection}>
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color={theme.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar artículos..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons
                name="close-circle"
                size={20}
                color={theme.textSecondary}
              />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.controlsRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoriesContainer}
          >
            {categorias.map((categoria, index) => {
              const isSelected = selectedCategory === categoria;
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.categoryChip,
                    isSelected && {
                      backgroundColor: theme.primary,
                      borderColor: theme.primary,
                    },
                  ]}
                  onPress={() => setSelectedCategory(categoria)}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      isSelected && { color: "#FFFFFF", fontWeight: "bold" },
                    ]}
                  >
                    {categoria}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity style={styles.sortButton} onPress={toggleSortOrder}>
            <Ionicons
              name={sortOrder === "recientes" ? "arrow-down" : "arrow-up"}
              size={16}
              color={theme.textPrimary}
            />
            <Text style={styles.sortText}>Fecha</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Aquí evaluamos si está cargando la data */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {noticiasProcesadas.length > 0 ? (
            noticiasProcesadas.map((item) => (
              <NewsCard
                key={item._id || item.id}
                titulo={item.titulo}
                extracto={item.extracto}
                autor={item.autor}
                fecha={formatearFecha(item.createdAt)}
                leido={item.leido}
                imagen={item.imagen}
                onPress={() => handleLeerNoticia(item)}
              />
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="document-text-outline"
                size={48}
                color={theme.border}
              />
              <Text style={styles.emptyText}>No se encontraron artículos</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: {
      alignItems: "center",
      paddingTop: Platform.OS === "ios" ? 60 : 40,
      paddingBottom: 20,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    title: { fontSize: 20, fontWeight: "bold", color: theme.textPrimary },
    filterSection: {
      backgroundColor: theme.card,
      paddingHorizontal: 20,
      paddingBottom: 15,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.background,
      borderRadius: 12,
      paddingHorizontal: 15,
      marginTop: 10,
      height: 45,
      borderWidth: 1,
      borderColor: theme.border,
    },
    searchIcon: { marginRight: 10 },
    searchInput: { flex: 1, color: theme.textPrimary, fontSize: 15 },
    controlsRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 15,
      justifyContent: "space-between",
    },
    categoriesContainer: { flex: 1, marginRight: 10 },
    categoryChip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      marginRight: 10,
      backgroundColor: theme.background,
    },
    categoryText: { color: theme.textSecondary, fontSize: 14 },
    sortButton: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.background,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
    },
    sortText: {
      color: theme.textPrimary,
      fontSize: 12,
      fontWeight: "bold",
      marginLeft: 4,
    },
    scrollContent: { padding: 20 },
    loadingContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },
    emptyContainer: {
      alignItems: "center",
      justifyContent: "center",
      marginTop: 50,
    },
    emptyText: { color: theme.textSecondary, marginTop: 10, fontSize: 16 },
  });