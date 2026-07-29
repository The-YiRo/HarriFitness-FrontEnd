import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import React, { useState, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";

import RoutineCard from "../../components/cards/RoutineCard";
import NewsCard from "../../components/cards/NewsCard";
import NotificationBell from "../../components/ui/NotificationBell";
import { useTheme } from "../../context/ThemeContext";

import { BACKEND_URL } from "../../utils/api";

export default function Home({ navigation, userRole }) {
  const [nombreUsuario, setNombreUsuario] = useState("Atleta");
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Estados unificados
  const [rutinasDB, setRutinasDB] = useState([]);
  const [articulos, setArticulos] = useState([]);
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(true);

  // ==============================================================
  // 🛡️ MATRIZ DE PERMISOS DINÁMICOS SEGÚN EL ROL ASIGNADO
  // ==============================================================
  const rolActual = userRole?.toLowerCase() || "user";

  // 1. Gestión de Eventos / Agenda (Solo Admin y Entrenadores)
  const puedeVerAgenda = ["admin", "trainer"].includes(rolActual);

  // 2. Sección de Rutinas (Admin/Trainer ven sus creaciones; otros exploran)
  const veRutinasPropias = ["admin", "trainer"].includes(rolActual);

  // 3. Sección de Artículos Propios (Solo Admin y Editores)
  const puedeVerMisArticulos = ["admin", "editor"].includes(rolActual);

  // 4. Botones Flotantes de Creación (FAB)
  const puedeCrearRutinas = ["admin", "trainer"].includes(rolActual);
  const puedeCrearArticulos = ["admin", "editor"].includes(rolActual);
  const tieneCualquierBotonFab = puedeCrearRutinas || puedeCrearArticulos;
  // ==============================================================

  const cargarDatosPantalla = async () => {
    try {
      setCargando(true);
      const nombreGuardado = await AsyncStorage.getItem("userName");
      const token = await AsyncStorage.getItem("userToken"); // 🔥 LA DECLARAS AQUÍ UNA SOLA VEZ
      
      if (nombreGuardado) setNombreUsuario(nombreGuardado);

      // EL FIX: Quitamos el segundo "const" para no romper el código
      console.log("Token obtenido en Home:", token);

      if (!token) {
        console.log("No hay token, intentando cargar solo eventos públicos (si los hay)...");
      }

      try {
        // Consultamos el perfil actual del usuario a la base de datos
        if (token) {
          const resPerfil = await fetch(`${BACKEND_URL}/auth/perfil`, { 
            headers: { "x-auth-token": token }
          });
        
          if (resPerfil.ok) {
            const perfil = await resPerfil.json();
            const pesoUsuario = perfil.estadisticas?.peso;
            const alturaUsuario = perfil.estadisticas?.altura;

            if (pesoUsuario === "0" || alturaUsuario === "0.00") {
              // Si el peso es "0" o la altura "0.00", lo mandamos directo al formulario
              navigation.replace("BodyMeasurements"); 
              return; 
            }
          }
        }

      // 1. Conectamos el servidor con internet (Agregamos eventos)
        const [resRutinas, resBlog, resEventos] = await Promise.all([
          fetch(`${BACKEND_URL}/rutinas`),
          fetch(`${BACKEND_URL}/blog`, { headers: { "x-auth-token": token } }),
          fetch(`${BACKEND_URL}/agenda`, { headers: { "x-auth-token": token } })
        ]);

        if (resRutinas.ok) {
          const dataRutinas = await resRutinas.json();
          setRutinasDB(dataRutinas);
          await AsyncStorage.setItem("rutinasOffline", JSON.stringify(dataRutinas));
        }

        if (resBlog.ok) {
          const dataBlog = await resBlog.json();
          setArticulos(dataBlog); 
          await AsyncStorage.setItem("blogOffline", JSON.stringify(dataBlog));
        }

        if (resEventos.ok) {
          const dataEventos = await resEventos.json();
          // ignorando si el backend mandó los ocultos por ser Admin.
          const eventosActivos = dataEventos.filter(e => e.estaActivo !== false);
          
          setEventos(eventosActivos);
          await AsyncStorage.setItem("eventosOffline", JSON.stringify(eventosActivos));
        }

      } catch (networkError) {
        // 2. Si se cae el Internet, entramos al rescate local de todo
        console.log("Sin conexión a internet. Cargando base de datos local...");
        
        const rutinasGuardadas = await AsyncStorage.getItem("rutinasOffline");
        const blogGuardado = await AsyncStorage.getItem("blogOffline");
        const eventosGuardados = await AsyncStorage.getItem("eventosOffline");

        if (rutinasGuardadas) setRutinasDB(JSON.parse(rutinasGuardadas));
        if (blogGuardado) setArticulos(JSON.parse(blogGuardado));
        if (eventosGuardados) setEventos(JSON.parse(eventosGuardados));
      }

    } catch (error) {
      console.error("Error crítico en Home:", error);
    } finally {
      setCargando(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      cargarDatosPantalla();
    }, [userRole]) 
  );

  const obtenerFechaActual = () => {
    const fecha = new Date();
    const opciones = { weekday: "long", day: "numeric", month: "long" };
    return fecha.toLocaleDateString("es-ES", opciones);
  };

  const getRolFormateado = () => {
    const nombresRoles = {
      admin: "Administrador",
      trainer: "Entrenador",
      editor: "Editor",
      moderator: "Moderador",
      user: "Usuario",
    };
    return nombresRoles[rolActual] || "Usuario";
  };

  return (
    <View style={styles.mainContainer}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        {/* --- HEADER --- */}
        <View style={styles.header}>
          <View style={styles.perfil_info}>
            <TouchableOpacity onPress={() => navigation.navigate("Profile")}>
              <Ionicons name="person-circle" size={55} color={theme.textPrimary} />
            </TouchableOpacity>
            <View style={styles.textos_header}>
              <Text style={styles.saludo}>
                Hola, {nombreUsuario.split(" ")[0]}
                <Text style={styles.tipo_tag}> | {getRolFormateado()}</Text>
              </Text>
              <Text style={styles.fecha}>{obtenerFechaActual()}</Text>
            </View>
          </View>
          <NotificationBell hasUnread={true} onPress={() => navigation.navigate("Notifications")} />
        </View>

        {/* --- 1. PANEL DE CONTROL RÁPIDO (Condicional: Admin / Trainer) --- */}
        {puedeVerAgenda && (
          <View style={styles.panelContainer}>
            <Text style={styles.seccion_titulo}>Gestión de Actividades</Text>
            <View style={styles.botonesRow}>
              <TouchableOpacity
                style={[styles.botonAccion, { width: "100%", flexDirection: "row", gap: 15 }]}
                onPress={() => navigation.navigate("Agenda")}
              >
                <Ionicons name="calendar" size={28} color={theme.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.botonAccionTexto, { marginTop: 0, fontSize: 16 }]}>
                    Agenda de Eventos
                  </Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                    Planificación de clases grupales y eventos de HarriFitness
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* --- 2. SECCIÓN DE RUTINAS --- */}
        <View style={styles.seccion_contenedor}>
          <View style={styles.seccion_header}>
            <Text style={styles.seccion_titulo}>
              {veRutinasPropias ? "Mis Rutinas Creadas" : "Explorar Rutinas"}
            </Text>
            <TouchableOpacity 
              onPress={() => navigation.navigate(veRutinasPropias ? "TrainerRoutines" : "AllRoutines")}
            >
              <Text style={styles.seccion_ver_mas}>Ver todas</Text>
            </TouchableOpacity>
          </View>

          {cargando ? (
            <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 10 }} />
          ) : (
            <View style={styles.listaTarjetas}>
              {rutinasDB.slice(0, 3).map((item, index) => (
                <RoutineCard
                  key={item._id || index.toString()}
                  titulo={item.titulo}
                  nivel={item.nivel}
                  duracion={item.tiempo ? `${item.tiempo} min` : "30 min"}
                  entrenador={item.entrenador || "Coach Harri"}
                  color="#3498DB"
                  onPress={() => navigation.navigate("RoutineDetail", { rutina: item })}
                />
              ))}
              {rutinasDB.length === 0 && (
                <Text style={{ color: theme.textSecondary, textAlign: 'center', marginVertical: 10 }}>
                  No hay rutinas públicas cargadas en el sistema.
                </Text>
              )}
            </View>
          )}
        </View>

        {/* --- 3. SECCIÓN: MIS ARTÍCULOS (Condicional: Admin / Editor) --- */}
        {puedeVerMisArticulos && (
          <View style={styles.seccion_contenedor}>
            <View style={styles.seccion_header}>
              <Text style={styles.seccion_titulo}>Mis Artículos Publicados</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate("News", { filterByAuthor: nombreUsuario, title: "Mis Artículos" })}
              >
                <Text style={styles.seccion_ver_mas}>Gestionar</Text>
              </TouchableOpacity>
            </View>

            {cargando ? (
               <ActivityIndicator size="small" color={theme.primary} style={{ marginTop: 10 }} />
            ) : (
              <View style={styles.listaTarjetas}>
                {/* 1. Filtramos los artículos buscando los tuyos y mostramos solo el más reciente */}
                {articulos
                  .filter((articulo) => articulo.autor === nombreUsuario) 
                  .slice(0, 1) 
                  .map((articulo) => (
                    <View key={articulo._id} style={styles.articleCardWrapper}>
                      <NewsCard 
                        titulo={articulo.titulo}
                        extracto={articulo.extracto}
                        imagen={articulo.imagen} 
                        fecha={articulo.createdAt}
                        autor={articulo.autor}
                        onPress={() => navigation.navigate("Article", { article: articulo })} 
                      />
                      {/* 2. Botón de edición rápida */}
                      <TouchableOpacity
                        style={styles.quickEditBtn}
                        onPress={() => navigation.navigate("EditArticle", { article: articulo })}
                      >
                        <Ionicons name="pencil" size={18} color="#FFF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                  
                {/* 3. Mensaje por si el usuario es editor pero aún no ha escrito nada */}
                {articulos.filter((articulo) => articulo.autor === nombreUsuario).length === 0 && (
                  <Text style={{ color: theme.textSecondary, fontStyle: 'italic', paddingVertical: 10, textAlign: 'center' }}>
                    Aún no has publicado ningún artículo.
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        {/* --- 4. BLOG GENERAL (Visible para todos) --- */}
        <View style={styles.seccion_contenedor}>
          <View style={styles.seccion_header}>
            <Text style={styles.seccion_titulo}>Blog de la Comunidad</Text>
            <TouchableOpacity onPress={() => navigation.navigate("News")}>
              <Text style={styles.seccion_ver_mas}>Ver más</Text>
            </TouchableOpacity>
          </View>
          
          {cargando ? (
             <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 10 }} />
          ) : (
            <View style={styles.listaTarjetas}>
              {articulos.slice(0, 2).map((articulo) => (
                <NewsCard 
                  key={articulo._id}
                  titulo={articulo.titulo}
                  extracto={articulo.extracto}
                  // 👇 AHORA SÍ: Pasamos solo el texto de la URL directa (con un fallback de internet si falla)
                  imagen={articulo.imagen || "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80"} 
                  fecha={articulo.createdAt}
                  onPress={() => navigation.navigate("Article", { article: articulo })} 
                />
              ))}
            </View>
          )}
        </View>

        {/* --- 5. PRÓXIMOS EVENTOS (Común) --- */}
        <View style={styles.seccion_contenedor}>
          <View style={styles.seccion_header}>
            <Text style={styles.seccion_titulo}>Próximos Eventos comunitarios</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Agenda")}>
              <Text style={styles.seccion_ver_mas}>Ver agenda</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.eventosScroll}>
            {cargando ? (
              <ActivityIndicator size="small" color={theme.primary} style={{ marginLeft: 20 }} />
            ) : (
              eventos.slice(0, 5).map((evento, index) => (
                <TouchableOpacity 
                  key={evento._id || index.toString()} 
                  style={styles.eventoMiniCard}
                  onPress={() => navigation.navigate("Agenda")}
                >
                  <View style={styles.eventoHeaderRow}>
                    <Ionicons name="calendar-outline" size={14} color={theme.primary} />
                    <Text style={styles.eventoFechaText}>
                      {evento.fechaFormateada || evento.fecha || "Próximamente"}
                    </Text>
                  </View>
                  <Text style={styles.eventoTituloText} numberOfLines={1}>
                    {evento.titulo}
                  </Text>
                  <View style={styles.eventoUbicacionRow}>
                    <Ionicons name="location-outline" size={14} color={theme.textSecondary} />
                    <Text style={styles.eventoUbicacionText} numberOfLines={1}>
                      {evento.ubicacion || "Área Funcional"}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}

            {/* Mensaje amigable si la base de datos de eventos está vacía */}
            {!cargando && eventos.length === 0 && (
              <Text style={{ color: theme.textSecondary, fontStyle: 'italic', paddingLeft: 20, paddingVertical: 10 }}>
                No hay eventos especiales programados por ahora.
              </Text>
            )}
          </ScrollView>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* --- 6. BOTONES ACCIÓN FLOTANTES (FAB) CONFIGURADOS POR ROL --- */}
      {tieneCualquierBotonFab && (
        <View style={styles.fabContainer}>
          {puedeCrearArticulos && (
            <TouchableOpacity
              style={[styles.fab, { marginBottom: 15, backgroundColor: theme.secondary }]}
              onPress={() => navigation.navigate("CreateArticle")}
            >
              <Ionicons name="document-text" size={24} color="#FFF" />
            </TouchableOpacity>
          )}

          {puedeCrearRutinas && (
            <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate("CreateRoutine")}>
              <Ionicons name="barbell" size={26} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>
      )}
      
      {/* --- BOTÓN DE IA DESHABILITADO --- */}
      {/* 
      <TouchableOpacity
        style={styles.fabChat}
        onPress={() => navigation.navigate("ChatScreen", { origen: "home" })}
      >
        <Ionicons name="chatbubbles" size={28} color="#FFF" />
      </TouchableOpacity> 
      */}
      
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: theme.background },
    container: { flex: 1 },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
    perfil_info: { flexDirection: "row", alignItems: "center", flex: 1 },
    textos_header: { flex: 1, marginLeft: 10 },
    saludo: { fontSize: 20, fontWeight: "bold", color: theme.textPrimary },
    fecha: { fontSize: 13, color: theme.textSecondary, marginTop: 2 },
    tipo_tag: { fontSize: 14, color: theme.primary, fontWeight: "bold" },
    panelContainer: { paddingHorizontal: 20, marginTop: 20 },
    botonesRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
    botonAccion: { backgroundColor: theme.card, paddingVertical: 15, paddingHorizontal: 15, borderRadius: 15, alignItems: "center", elevation: 2, borderWidth: 1, borderColor: theme.border },
    botonAccionTexto: { fontSize: 15, fontWeight: "bold", color: theme.textPrimary },
    seccion_contenedor: { marginTop: 25 },
    seccion_header: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 12 },
    seccion_titulo: { fontSize: 18, fontWeight: "bold", color: theme.textPrimary },
    seccion_ver_mas: { color: theme.primary, fontWeight: "bold" },
    listaTarjetas: { paddingHorizontal: 20 },
    articleCardWrapper: { position: "relative" },
    quickEditBtn: { position: "absolute", top: 15, right: 15, backgroundColor: theme.primary, width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center", elevation: 4, zIndex: 10 },
    eventosScroll: { paddingLeft: 20, paddingRight: 5 },
    eventoMiniCard: { backgroundColor: theme.card, width: 200, padding: 15, marginRight: 15, borderRadius: 15, borderWidth: 1, borderColor: theme.border, elevation: 2 },
    eventoHeaderRow: { flexDirection: "row", alignItems: "center", marginBottom: 8, gap: 5 },
    eventoFechaText: { color: theme.primary, fontSize: 12, fontWeight: "bold" },
    eventoTituloText: { color: theme.textPrimary, fontSize: 15, fontWeight: "bold", marginBottom: 6 },
    eventoUbicacionRow: { flexDirection: "row", alignItems: "center", gap: 4 },
    eventoUbicacionText: { color: theme.textSecondary, fontSize: 13, flex: 1 },
    fabContainer: { position: "absolute", right: 20, bottom: 20, alignItems: "center" },
    fab: { width: 60, height: 60, alignItems: "center", justifyContent: "center", backgroundColor: theme.primary, borderRadius: 30, elevation: 5 },
    fabChat: {position: "absolute",left: 20, bottom: 20, width: 60, height: 60, alignItems: "center", justifyContent: "center", backgroundColor: theme.secondary || "#8E44AD", borderRadius: 30, elevation: 6, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 5, shadowOffset: { width: 0, height: 3 },
    },
  });