import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Keyboard,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";

export default function Search() {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  const navigation = useNavigation();

  // --- ESTADOS BASE ---
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todo");
  
  // --- ESTADOS DE DATOS (🔥 FIX: Separamos los locales de las búsquedas profundas) ---
  const [datosLocales, setDatosLocales] = useState([]); // Todas las rutinas al cargar
  const [resultadosBusqueda, setResultadosBusqueda] = useState([]); // Lo que devuelve el servidor al buscar
  const [cargandoDatos, setCargandoDatos] = useState(true);

  // --- ESTADOS PARA LA IA ---
  const [aiRecommendation, setAiRecommendation] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Categorías y sugerencias
  const categorias = ["Todo", "Rutinas", "Nutrición", "Blog"];
  const busquedasRecientes = ["Pecho y tríceps", "Desayunos", "HIIT"];
  const tendencias = ["Abdomen de acero", "Proteína whey", "Estiramiento"];

  // 1. CONEXIÓN A MONGODB: Traer rutinas reales al abrir la pantalla
  useEffect(() => {
    const cargarDatosReales = async () => {
      try {
        const resRutinas = await fetch(`${BACKEND_URL}/rutinas`);
        
        let rutinasFormateadas = [];
        if (resRutinas.ok) {
          const dataRutinas = await resRutinas.json();
          rutinasFormateadas = dataRutinas.map(rutina => ({
            ...rutina, 
            id: rutina._id,
            tipo: "Rutina",
            titulo: rutina.titulo,
            extra: `${rutina.nivel || 'General'} • ${rutina.tiempo || '30'} min`,
            icono: "barbell-outline",
            entrenador: rutina.entrenador || "Staff HarriFitness",
          }));
        }

        // Guardamos todo en datosLocales para la búsqueda rápida
        setDatosLocales(rutinasFormateadas);

      } catch (error) {
        console.error("Error cargando base de datos real:", error);
      } finally {
        setCargandoDatos(false);
      }
    };

    cargarDatosReales();
  }, []);

  // 2. FUNCIÓN MÁGICA: LLAMADA A LA IA Y BÚSQUEDA REAL EN EL BACKEND
  const handleSearchSubmit = async (textoBuscado) => {
    const queryToSearch = typeof textoBuscado === 'string' ? textoBuscado : searchQuery;
    if (!queryToSearch.trim()) return;

    setSearchQuery(queryToSearch);
    setHasSubmitted(true);
    setIsAiLoading(true);
    setAiRecommendation("");
    Keyboard.dismiss();

    try {
      // 🔥 FIX API ROUTE: Ahora apunta correctamente a /chat/ (donde está configurada la IA)
      const peticionIA = fetch(`${BACKEND_URL}/chat/recomendacion-busqueda`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ busqueda: queryToSearch }),
      });

      const peticionRutinas = fetch(`${BACKEND_URL}/rutinas?buscar=${encodeURIComponent(queryToSearch)}`);
      const peticionBlogs = fetch(`${BACKEND_URL}/blog?buscar=${encodeURIComponent(queryToSearch)}`);
      const peticionEventos = fetch(`${BACKEND_URL}/agenda?buscar=${encodeURIComponent(queryToSearch)}`);

      const [resIA, resRutinas, resBlogs, resEventos] = await Promise.all([
        peticionIA.catch(() => null),
        peticionRutinas.catch(() => null),
        peticionBlogs.catch(() => null),
        peticionEventos.catch(() => null)
      ]);

      if (resIA && resIA.ok) {
        const dataIA = await resIA.json();
        setAiRecommendation(dataIA.recomendacion);
      } else {
        setAiRecommendation("Sigue navegando por HarriFitness para encontrar lo que buscas.");
      }

      let resultadosCompletos = [];

      if (resRutinas && resRutinas.ok) {
        const dataRutinas = await resRutinas.json();
        const formatedRutinas = dataRutinas.map(r => ({
          ...r, id: r._id, tipo: "Rutina", titulo: r.titulo, 
          extra: `${r.nivel || 'General'} • ${r.tiempo || '30'} min`, 
          icono: "barbell-outline", entrenador: r.entrenador || "Staff"
        }));
        resultadosCompletos = [...resultadosCompletos, ...formatedRutinas];
      }

      if (resBlogs && resBlogs.ok) {
        const dataBlogs = await resBlogs.json();
        const formatedBlogs = dataBlogs.map(b => ({
          ...b, id: b._id, tipo: "Blog", titulo: b.titulo, 
          extra: b.categoria || "Lectura", icono: "book-outline", autor: b.autor || "Staff"
        }));
        resultadosCompletos = [...resultadosCompletos, ...formatedBlogs];
      }

      if (resEventos && resEventos.ok) {
        const dataEventos = await resEventos.json();
        const formatedEventos = dataEventos.map(e => ({
          ...e, id: e._id, tipo: "Evento", titulo: e.titulo, 
          extra: e.fechaFormateada || "Próximamente", icono: "calendar-outline", entrenador: "Admin"
        }));
        resultadosCompletos = [...resultadosCompletos, ...formatedEventos];
      }

      // Guardamos la respuesta del backend SOLO en resultadosBusqueda
      setResultadosBusqueda(resultadosCompletos);

    } catch (error) {
      console.error("Error buscando en la BD:", error);
      setAiRecommendation("HarriBot está tomando agua en este momento. ¡Sigue explorando abajo!");
    } finally {
      setIsAiLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setHasSubmitted(false);
    setAiRecommendation("");
    setResultadosBusqueda([]); // Limpiamos la búsqueda profunda
    Keyboard.dismiss();
  };

  // 3. FILTRADO INTELIGENTE Y SEGURO
  // Si ya se hizo la búsqueda profunda (hasSubmitted), mostramos lo del backend. 
  // Si no, filtramos sobre la marcha los datos locales precargados.
  const baseDeDatosAUsar = hasSubmitted ? resultadosBusqueda : datosLocales;

  const resultadosFiltrados = baseDeDatosAUsar.filter((item) => {
    if (searchQuery.length === 0) return false; 

    let coincideCategoria = activeCategory === "Todo" || activeCategory === item.tipo;
    if (activeCategory === "Nutrición") coincideCategoria = item.tipo === "Blog";

    if (!hasSubmitted) {
      const coincidenciaLocal = item.titulo?.toLowerCase().includes(searchQuery.toLowerCase());
      if (!coincidenciaLocal) return false;
    }

    return coincideCategoria;
  });

  useEffect(() => {
    if (searchQuery.length === 0) {
      setHasSubmitted(false);
      setAiRecommendation("");
      return;
    }

    const delayDebounceFn = setTimeout(() => {
      // Solo lanzamos la búsqueda profunda si no estamos ya mostrándola
      if (!hasSubmitted) {
         handleSearchSubmit(searchQuery);
      }
    }, 800);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]); 

  if (cargandoDatos) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Explorar</Text>

      {/* BARRA DE BÚSQUEDA */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color={theme.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Busca videos reales, rutinas..."
          placeholderTextColor={theme.textSecondary}
          value={searchQuery}
          onChangeText={(text) => {
            setSearchQuery(text);
            if (text.length === 0) setHasSubmitted(false);
          }}
          onSubmitEditing={() => handleSearchSubmit(searchQuery)} 
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={clearSearch}>
            <Ionicons name="close-circle" size={20} color={theme.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* CATEGORÍAS HORIZONTALES */}
      <View style={styles.categoriesWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categorias.map((cat, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.categoryChip, activeCategory === cat && styles.categoryChipActive]}
              onPress={() => setActiveCategory(cat)}
            >
              <Text style={[styles.categoryText, activeCategory === cat && styles.categoryTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.contentContainer}>
        
        {/* CAJA DE RECOMENDACIÓN IA */}
        {hasSubmitted && searchQuery.length > 0 && (
          <View style={styles.aiBox}>
            <View style={styles.aiHeader}>
              <Ionicons name="hardware-chip" size={20} color="#F1C40F" />
              <Text style={styles.aiTitle}>HarriBot Recomienda</Text>
            </View>
            {isAiLoading ? (
              <ActivityIndicator size="small" color="#F1C40F" style={{ marginTop: 10 }} />
            ) : (
              <Text style={styles.aiText}>{aiRecommendation}</Text>
            )}
          </View>
        )}

        {searchQuery.length === 0 ? (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Búsquedas Recientes</Text>
              {busquedasRecientes.map((item, index) => (
                <TouchableOpacity key={index} style={styles.recentItem} onPress={() => handleSearchSubmit(item)}>
                  <Ionicons name="time-outline" size={20} color={theme.textSecondary} />
                  <Text style={styles.recentText}>{item}</Text>
                  <Ionicons name="arrow-forward" size={16} color={theme.border} />
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Tendencias 🔥</Text>
              <View style={styles.trendingContainer}>
                {tendencias.map((item, index) => (
                  <TouchableOpacity key={index} style={styles.trendingCard} onPress={() => handleSearchSubmit(item)}>
                    <Ionicons name="trending-up-outline" size={24} color={theme.primary} />
                    <Text style={styles.trendingCardText} numberOfLines={2}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resultados para "{searchQuery}"</Text>
            {resultadosFiltrados.length > 0 ? (
              resultadosFiltrados.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.resultCard}
                  onPress={() => {
                    if (item.tipo === "Rutina") {
                      navigation.navigate("RoutineDetail", { rutina: item });
                    } else {
                      navigation.navigate("Article", { article: item });
                    }
                  }}
                >
                  <View style={styles.resultIconWrapper}>
                    <Ionicons name={item.icono} size={24} color={theme.primary} />
                  </View>
                  <View style={styles.resultInfo}>
                    <Text style={styles.resultTitle}>{item.titulo}</Text>
                    <Text style={styles.resultSubtitle}>
                      {item.tipo} • Por {item.entrenador || item.autor} • {item.extra}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={theme.border} />
                </TouchableOpacity>
              ))
            ) : (
              <View style={styles.noResultsContainer}>
                <Ionicons name="search-outline" size={50} color={theme.border} />
                <Text style={styles.noResultsText}>
                  No encontramos resultados exactos. ¡Pero guíate por el consejo de arriba!
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, paddingTop: 50 },
    headerTitle: { fontSize: 28, fontWeight: "bold", color: theme.textPrimary, marginHorizontal: 20, marginBottom: 15 },
    searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: theme.card, marginHorizontal: 20, paddingHorizontal: 15, borderRadius: 12, height: 50, borderWidth: 1, borderColor: theme.border },
    searchInput: { flex: 1, marginLeft: 10, fontSize: 16, color: theme.textPrimary },
    categoriesWrapper: { marginTop: 15, paddingLeft: 20, marginBottom: 10 },
    categoryChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, marginRight: 10 },
    categoryChipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
    categoryText: { fontSize: 14, color: theme.textSecondary, fontWeight: "600" },
    categoryTextActive: { color: "#FFFFFF" },
    contentContainer: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },
    aiBox: { backgroundColor: theme.card, borderRadius: 15, padding: 15, marginBottom: 20, borderWidth: 1, borderColor: "#F1C40F", elevation: 3, shadowColor: "#F1C40F", shadowOpacity: 0.2, shadowRadius: 5 },
    aiHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
    aiTitle: { color: "#F1C40F", fontWeight: "bold", fontSize: 16, marginLeft: 8 },
    aiText: { color: theme.textSecondary, fontSize: 14, lineHeight: 20 },
    section: { marginBottom: 25 },
    sectionTitle: { fontSize: 18, fontWeight: "bold", color: theme.textPrimary, marginBottom: 15 },
    recentItem: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
    recentText: { flex: 1, fontSize: 16, color: theme.textPrimary, marginLeft: 15 },
    trendingContainer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
    trendingCard: { width: "48%", backgroundColor: theme.card, padding: 15, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: theme.border, alignItems: "center", justifyContent: "center" },
    trendingCardText: { marginTop: 10, fontSize: 14, fontWeight: "600", color: theme.textPrimary, textAlign: "center" },
    resultCard: { flexDirection: "row", alignItems: "center", backgroundColor: theme.card, padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
    resultIconWrapper: { width: 45, height: 45, borderRadius: 10, backgroundColor: theme.background, justifyContent: "center", alignItems: "center", marginRight: 15 },
    resultInfo: { flex: 1 },
    resultTitle: { fontSize: 16, fontWeight: "bold", color: theme.textPrimary, marginBottom: 4 },
    resultSubtitle: { fontSize: 13, color: theme.textSecondary },
    noResultsContainer: { alignItems: "center", justifyContent: "center", marginTop: 40 },
    noResultsText: { fontSize: 16, color: theme.textSecondary, textAlign: "center", marginTop: 10, paddingHorizontal: 20 },
  });