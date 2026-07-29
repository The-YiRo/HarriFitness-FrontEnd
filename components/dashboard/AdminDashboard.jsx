import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Alert,
  TextInput,
  Platform,
  Modal,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { LineChart, BarChart } from "react-native-chart-kit";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useTheme } from "../../context/ThemeContext";
import ReportCard from "../../components/cards/ReportCard";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { BACKEND_URL } from "../../utils/api";

const screenWidth = Dimensions.get("window").width;

const MAPA_ROLES_A_BD = {
  "Usuario": "user",
  "Editor": "editor",
  "Moderador": "moderator",
  "Entrenador": "trainer",
  "Admin": "admin"
};

const MAPA_ROLES_A_FRONTEND = {
  "user": "Usuario",
  "editor": "Editor",
  "moderator": "Moderador",
  "trainer": "Entrenador",
  "admin": "Admin"
};

export default function Progress() {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const [pendientes, setPendientes] = useState([]);
  const [resueltos, setResueltos] = useState([]);
  const [baneados, setBaneados] = useState([]);
  const [contenidoOculto, setContenidoOculto] = useState([]);
  const [usuarios, setUsuarios] = useState([]);

  const usuariosActivosCount = usuarios.filter((u) => u.activo).length;

  const [seccionAbierta, setSeccionAbierta] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [ordenAscendente, setOrdenAscendente] = useState(false);
  const [fechaFiltro, setFechaFiltro] = useState(null);
  const [mostrarDatePicker, setMostrarDatePicker] = useState(false);

  const [modalRoleVisible, setModalRoleVisible] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  const [tempRoles, setTempRoles] = useState([]);
  
  const rolesDisponibles = ["Usuario", "Editor", "Moderador", "Entrenador"];
  
  const [datosGraficaUsuarios, setDatosGraficaUsuarios] = useState([0, 0, 0, 0, 0, 0]);
  const [datosGraficaContenido, setDatosGraficaContenido] = useState([0, 0, 0]);

  const cargarDatosDashboard = async () => {
    try {
      const token = await AsyncStorage.getItem("userToken");

      let totalArticulos = 0;
      let totalEventos = 0;
      let totalUsuarios = 0;
      let totalRutinas = 0;

      const resPendientes = await fetch(`${BACKEND_URL}/reportes/pendientes`, {
        headers: { "x-auth-token": token }
      });
      if (resPendientes.ok) {
        const dataPendientes = await resPendientes.json();
        setPendientes(dataPendientes.pendientes || []);
      }

      const resHistorial = await fetch(`${BACKEND_URL}/reportes/historial`, {
        headers: { "x-auth-token": token }
      });
      if (resHistorial.ok) {
        const dataHistorial = await resHistorial.json();
        setResueltos(dataHistorial.resueltos || []);
        setBaneados(dataHistorial.baneados || []); 
      }

      const resBlog = await fetch(`${BACKEND_URL}/blog/gestion`, {
        headers: { "x-auth-token": token },
      });

      let articulosOcultosFormateados = [];
      if (resBlog.ok) {
        const dataBlog = await resBlog.json();
        totalArticulos = dataBlog.length; 

        const filtradosOcultos = dataBlog.filter((art) => art.oculto === true);
        articulosOcultosFormateados = filtradosOcultos.map((art) => ({
          id: art._id,
          titulo: art.titulo,
          autor: art.autor,
          tipo: "Artículo", 
          motivo: "Artículo oculto de la comunidad",
          icono: "document-text",
          fecha: new Date(art.createdAt).toLocaleDateString("es-ES"),
          ocultadoPorRol: art.ocultadoPorRol
        }));
      }

      const resAgenda = await fetch(`${BACKEND_URL}/agenda`, {
        headers: { "x-auth-token": token },
      });

      let eventosOcultosFormateados = [];
      if (resAgenda.ok) {
        const dataAgenda = await resAgenda.json();
        totalEventos = dataAgenda.length; 

        const eventosOcultos = dataAgenda.filter((evento) => evento.estaActivo === false);
        eventosOcultosFormateados = eventosOcultos.map((evento) => ({
          id: evento._id,
          titulo: evento.titulo,
          autor: evento.ubicacion || "HarriFitness",
          tipo: "Evento", 
          motivo: "Evento dado de baja de la agenda",
          icono: "calendar",
          fecha: new Date(evento.fecha).toLocaleDateString("es-ES"),
          ocultadoPorRol: evento.ocultadoPorRol
        }));
      }

      setContenidoOculto([...articulosOcultosFormateados, ...eventosOcultosFormateados]);

      const resUsuarios = await fetch(`${BACKEND_URL}/admin/usuarios`, {
        headers: { "x-auth-token": token },
      });

      if (resUsuarios.ok) {
        const dataUsuarios = await resUsuarios.json();
        totalUsuarios = dataUsuarios.length; 

        const CORREOS_MAESTROS = [
          "leandrogalavis2021@gmail.com",
          "kinggtx777@gmail.com"
        ];

        const usuariosFormateados = dataUsuarios
        .filter((u) => !CORREOS_MAESTROS.includes(u.email?.toLowerCase().trim()))
        .map((u) => ({
          id: u._id,
          usuario: u.name || u.email,
          rol: u.roles && u.roles.length > 0 ? u.roles.map(r => MAPA_ROLES_A_FRONTEND[r] || r) : ["Usuario"],
          activo: !u.baneado,
          fecha: `Registrado: ${new Date(u.createdAt || Date.now()).toLocaleDateString("es-ES")}`,
          baneado: u.baneado
        }));
        
        setUsuarios(usuariosFormateados);
      }

      try {
        const resRutinas = await fetch(`${BACKEND_URL}/rutinas`);
        if (resRutinas.ok) {
          const dataRutinas = await resRutinas.json();
          totalRutinas = dataRutinas.length;
        }
      } catch (err) {
        console.log("Error contando rutinas:", err);
      }

      setDatosGraficaContenido([totalRutinas, totalArticulos, totalEventos]);
      setDatosGraficaUsuarios([
        Math.max(0, totalUsuarios - 15),
        Math.max(0, totalUsuarios - 10),
        Math.max(0, totalUsuarios - 6),
        Math.max(0, totalUsuarios - 3),
        Math.max(0, totalUsuarios - 1),
        totalUsuarios
      ]);

    } catch (error) {
      console.error("🚨 Error al sincronizar con MongoDB:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      cargarDatosDashboard();
    }, [])
  );

  const handleIgnorar = async (item) => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      const response = await fetch(`${BACKEND_URL}/reportes/ignorar/${item._id}`, {
        method: "PUT",
        headers: { "x-auth-token": token } 
      });
      if (response.ok) {
        Alert.alert("Éxito", "El reporte ha sido archivado.");
        cargarDatosDashboard();
      }
    } catch (error) {
      Alert.alert("Error", "No se pudo actualizar el estado del reporte.");
    }
  };

  const handleEliminarReporte = async (item) => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      const response = await fetch(`${BACKEND_URL}/reportes/eliminar-contenido/${item._id}`, {
        method: "PUT",
        headers: { "x-auth-token": token } 
      });
      if (response.ok) {
        Alert.alert("Éxito", "Contenido eliminado y reporte resuelto.");
        cargarDatosDashboard();
      }
    } catch (error) {
      Alert.alert("Error", "Error al eliminar contenido en el servidor.");
    }
  };

  const handleBanear = (item) => {
    const userId = item.usuarioReportadoId || item.usuarioId || item.idUsuario;

    Alert.alert(
      "Suspender Usuario",
      `¿Estás seguro de que deseas banear permanentemente a este usuario?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Banear",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("userToken");
              const response = await fetch(`${BACKEND_URL}/reportes/banear`, {
                method: "POST",
                headers: { 
                  "Content-Type": "application/json",
                  "x-auth-token": token 
                },
                body: JSON.stringify({
                  idReporte: item._id,
                  usuario: userId,
                  motivo: item.motivo || "Violación de términos",
                }),
              });

              if (response.ok) {
                Alert.alert("Éxito", "Usuario suspendido.");
                cargarDatosDashboard();
              } else {
                const errData = await response.json();
                Alert.alert("Error", errData.mensaje || "No se pudo banear.");
              }
            } catch (error) {
              Alert.alert("Error", "Problema de conexión.");
            }
          },
        },
      ],
    );
  };

  const handleEliminarUsuario = (item) => {
    Alert.alert(
      "Eliminar Atleta",
      `¿Estás seguro de borrar a ${item.usuario} permanentemente?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("userToken");
              const response = await fetch(`${BACKEND_URL}/admin/usuarios/${item.id}`, {
                method: "DELETE",
                headers: { "x-auth-token": token },
              });
              if (response.ok) {
                Alert.alert("Éxito", "Usuario eliminado.");
                cargarDatosDashboard(); 
              }
            } catch (error) {
              Alert.alert("Error", "Fallo de conexión.");
            }
          },
        },
      ],
    );
  };

  const handleRestablecerUsuario = (item) => {
    const idParaBackend = item._id || item.id; 
    if (!idParaBackend) return;

    Alert.alert(
      "Restablecer Atleta",
      `¿Quitar suspensión a este usuario?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Restablecer",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("userToken");
              const response = await fetch(`${BACKEND_URL}/reportes/desbanear/${idParaBackend}`, {
                method: "DELETE",
                headers: { "x-auth-token": token },
              });

              if (response.ok) {
                Alert.alert("Éxito", "Usuario desbloqueado.");
                cargarDatosDashboard(); 
              } else {
                const errData = await response.json();
                Alert.alert("Error", errData.mensaje || "No se pudo restablecer.");
              }
            } catch (error) {
              Alert.alert("Error", "Problema de conexión.");
            }
          },
        },
      ]
    );
  };

  const handleRestaurarContenido = async (item) => {
    Alert.alert(
      "Restaurar Contenido",
      `¿Deseas volver a hacer público este ${item.tipo}?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Restaurar",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("userToken");
              const endpoint = item.tipo === "Artículo" 
                ? `${BACKEND_URL}/blog/${item.id}/toggle-ocultar`
                : `${BACKEND_URL}/agenda/reactivar/${item.id}`; 

              const response = await fetch(endpoint, {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  "x-auth-token": token,
                },
              });

              if (response.ok) {
                Alert.alert("Éxito", `El ${item.tipo} ha sido restaurado.`);
                cargarDatosDashboard(); 
              } else {
                const errorData = await response.json();
                Alert.alert("Error", errorData.msg || errorData.mensaje || "Error al restaurar.");
              }
            } catch (error) {
              Alert.alert("Error", "Problema de conexión.");
            }
          }
        }
      ]
    );
  };

  const abrirModalRoles = (usuario) => {
    setUsuarioSeleccionado(usuario);
    setTempRoles([...usuario.rol]);
    setModalRoleVisible(true);
  };

  const toggleTempRole = (rol) => {
    if (tempRoles.includes(rol)) {
      setTempRoles(tempRoles.filter((r) => r !== rol));
    } else {
      setTempRoles([...tempRoles, rol]);
    }
  };

  const guardarRoles = async () => {
    if (tempRoles.length === 0) {
      Alert.alert("Error", "El usuario debe tener al menos un rol activo.");
      return;
    }

    try {
      const token = await AsyncStorage.getItem("userToken");
      const rolesParaBackend = tempRoles.map(rol => MAPA_ROLES_A_BD[rol] || rol);

      const response = await fetch(`${BACKEND_URL}/admin/usuarios/${usuarioSeleccionado.id}/rol`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token,
        },
        body: JSON.stringify({ roles: rolesParaBackend }), 
      });

      if (response.ok) {
        setModalRoleVisible(false);
        Alert.alert("Roles Actualizados", "Permisos guardados.");
        cargarDatosDashboard();
      } else {
        const errorData = await response.json();
        Alert.alert("Error", errorData.mensaje || "Error en el servidor");
      }
    } catch (error) {
      Alert.alert("Error", "Fallo de conexión.");
    }
  };

  const procesarLista = (lista) => {
    let resultado = [...lista];
    if (busqueda) {
      const q = busqueda.toLowerCase();
      resultado = resultado.filter(
        (item) =>
          (item.usuario && item.usuario.toLowerCase().includes(q)) ||
          (item.usuarioReportado && item.usuarioReportado.toLowerCase().includes(q)) ||
          (item.titulo && item.titulo.toLowerCase().includes(q)) ||
          (item.motivo && item.motivo.toLowerCase().includes(q))
      );
    }
    return resultado;
  };

  const toggleSeccion = (seccion) => {
    setSeccionAbierta(seccionAbierta === seccion ? null : seccion);
    setBusqueda("");
  };

  const renderListaAbierta = () => {
    let datos = [];

    if (seccionAbierta === "usuarios") {
      datos = procesarLista(usuarios);
      return datos.length === 0 ? (
        <Text style={styles.emptyText}>No se encontraron usuarios.</Text>
      ) : (
        datos.map((item) => (
          <ReportCard
            key={item.id}
            titulo={item.usuario}
            subtitulo={item.baneado ? "Cuenta Suspendida" : item.fecha}
            motivo={`Roles: ${item.rol.join(", ")}`}
            contenido={item.activo ? "Estado: Activo" : "Estado: Inactivo"}
            icono={item.baneado ? "ban-outline" : "person-circle-outline"}
            acciones={[
              { label: "Roles", icono: "options", color: theme.primary, onPress: () => abrirModalRoles(item) },
              item.baneado 
                ? { label: "Desbanear", icono: "shield-checkmark-outline", color: theme.success || "#2ECC71", onPress: () => handleRestablecerUsuario(item) } 
                : { label: "Eliminar", icono: "trash-outline", color: theme.danger || "#E74C3C", onPress: () => handleEliminarUsuario(item) },
            ]}
          />
        ))
      );
    }

    if (seccionAbierta === "pendientes") {
      datos = procesarLista(pendientes);
      return datos.length === 0 ? (
        <Text style={styles.emptyText}>Bandeja de reportes limpia.</Text>
      ) : (
        datos.map((item) => (
          <ReportCard
            key={item._id}
            titulo={item.usuarioReportado || "Contenido Reportado"}
            subtitulo={new Date(item.fechaRaw || Date.now()).toLocaleDateString("es-ES")}
            motivo={item.motivo}
            contenido={item.comentario}
            acciones={[
              { label: "Ignorar", icono: "close", color: theme.secondary, onPress: () => handleIgnorar(item) },
              { label: "Borrar Msg", icono: "trash", color: "#E67E22", onPress: () => handleEliminarReporte(item) },
              { label: "Banear", icono: "ban", color: theme.danger || "#E74C3C", onPress: () => handleBanear(item) },
            ]}
          />
        ))
      );
    }

    if (seccionAbierta === "resueltos") {
      datos = procesarLista(resueltos);
      return datos.length === 0 ? (
        <Text style={styles.emptyText}>Sin historial reciente.</Text>
      ) : (
        datos.map((item) => (
          <ReportCard
            key={item._id}
            titulo={item.usuarioReportado || "Contenido"}
            subtitulo={new Date(item.fechaRaw || Date.now()).toLocaleDateString("es-ES")}
            motivo={item.motivo}
            contenido={item.comentario}
            etiquetaEstado={item.accionTomada || "Resuelto"}
            acciones={[]}
          />
        ))
      );
    }

    if (seccionAbierta === "baneados") {
      datos = procesarLista(baneados);
      return datos.length === 0 ? (
        <Text style={styles.emptyText}>No hay usuarios suspendidos.</Text>
      ) : (
        datos.map((item) => (
          <ReportCard
            key={item._id || item.id}
            titulo={item.usuario}
            subtitulo="Suspensión Activa"
            motivo={item.motivo || "Violación de Normas"}
            contenido="La cuenta no puede acceder."
            icono="person-remove"
            acciones={[
              { label: "Desbanear", icono: "refresh", color: theme.success || "#2ECC71", onPress: () => handleRestablecerUsuario({ ...item, _id: item._id || item.id })},
            ]}
          />
        ))
      );
    }

    if (seccionAbierta === "ocultos") {
      datos = procesarLista(contenidoOculto);
      return datos.length === 0 ? (
        <Text style={styles.emptyText}>No hay contenido ocultado.</Text>
      ) : (
        datos.map((item) => (
          <ReportCard
            key={item.id}
            titulo={item.titulo}
            subtitulo={item.fecha}
            motivo={item.motivo}
            contenido={`Autor: ${item.autor}`}
            icono={item.icono}
            acciones={[
              { label: "Restaurar", icono: "eye", color: theme.primary, onPress: () => handleRestaurarContenido(item) },
            ]}
          />
        ))
      );
    }
  };

  const hexToRgba = (hex, opacity = 1) => {
    if(!hex) return `rgba(0,0,0,${opacity})`;
    const cleanHex = hex.replace("#", "");
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(cleanHex.length === 3 ? 1 : 2, cleanHex.length === 3 ? 2 : 4), 16);
    const b = parseInt(cleanHex.substring(cleanHex.length === 3 ? 2 : 4, cleanHex.length === 3 ? 3 : 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  const chartConfigBase = {
    backgroundGradientFrom: theme.card,
    backgroundGradientTo: theme.card,
    color: (opacity = 1) => hexToRgba(theme.textSecondary, opacity),
    labelColor: (opacity = 1) => hexToRgba(theme.textPrimary, opacity),
    strokeWidth: 2,
    barPercentage: 0.6,
    useShadowColorFromDataset: false,
    propsForDots: { r: "4", strokeWidth: "2", stroke: theme.primary },
  };

  return (
    <View style={styles.mainContainer}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.titulo}>Panel de Administración</Text>
          <Text style={styles.subtitulo}>Control global y analíticas</Text>
        </View>

        <View style={styles.kpiContainer}>
          <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "usuarios" && styles.kpiActivo]} onPress={() => toggleSeccion("usuarios")}>
            <Ionicons name="people" size={26} color="#3498DB" />
            <Text style={styles.kpiValue}>{usuarios.length}</Text>
            <Text style={styles.kpiLabel}>Usuarios Totales</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "usuarios" && styles.kpiActivo]} onPress={() => toggleSeccion("usuarios")}>
            <Ionicons name="pulse" size={26} color={theme.success || "#2ECC71"} />
            <Text style={styles.kpiValue}>{usuariosActivosCount}</Text>
            <Text style={styles.kpiLabel}>Usuarios Activos</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "pendientes" && styles.kpiActivo]} onPress={() => toggleSeccion("pendientes")}>
            <Ionicons name="alert-circle" size={26} color="#F39C12" />
            <Text style={styles.kpiValue}>{pendientes.length}</Text>
            <Text style={styles.kpiLabel}>Pendientes</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "resueltos" && styles.kpiActivo]} onPress={() => toggleSeccion("resueltos")}>
            <Ionicons name="checkmark-done" size={26} color={theme.primary} />
            <Text style={styles.kpiValue}>{resueltos.length}</Text>
            <Text style={styles.kpiLabel}>Historial</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "baneados" && styles.kpiActivo]} onPress={() => toggleSeccion("baneados")}>
            <Ionicons name="ban" size={26} color={theme.danger || "#E74C3C"} />
            <Text style={styles.kpiValue}>{baneados.length}</Text>
            <Text style={styles.kpiLabel}>Suspendidos</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "ocultos" && styles.kpiActivo]} onPress={() => toggleSeccion("ocultos")}>
            <Ionicons name="eye-off" size={26} color="#E67E22" />
            <Text style={styles.kpiValue}>{contenidoOculto.length}</Text>
            <Text style={styles.kpiLabel}>Baja Pública</Text>
          </TouchableOpacity>
        </View>

        {seccionAbierta ? (
          <View style={styles.listaDesplegada}>
            <View style={styles.listaHeaderRow}>
              <Text style={styles.tarjetaTitulo}>
                {seccionAbierta === "usuarios" && "Gestión de Roles"}
                {seccionAbierta === "pendientes" && "Reportes Pendientes"}
                {seccionAbierta === "resueltos" && "Resoluciones Previas"}
                {seccionAbierta === "baneados" && "Cuentas Suspendidas"}
                {seccionAbierta === "ocultos" && "Contenido Removido"}
              </Text>
              <TouchableOpacity onPress={() => setSeccionAbierta(null)}>
                <Ionicons name="close-circle" size={26} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={theme.textSecondary} style={styles.searchIcon} />
              <TextInput style={styles.searchInput} placeholder="Buscar..." placeholderTextColor={theme.textSecondary} value={busqueda} onChangeText={setBusqueda} />
            </View>

            {renderListaAbierta()}
          </View>
        ) : (
          <>
           <View style={styles.tarjeta}>
              <Text style={styles.tarjetaTitulo}>Evolución de Usuarios</Text>
              <LineChart
                data={{
                  labels: ["Ene", "Feb", "Mar", "Abr", "May", "Actual"],
                  datasets: [{ data: datosGraficaUsuarios }],
                }}
                width={screenWidth - 60}
                height={220}
                chartConfig={{ ...chartConfigBase, color: () => `rgba(46, 204, 113, 1)` }}
                bezier
                style={styles.grafico}
              />
            </View>

            <View style={styles.tarjeta}>
              <Text style={styles.tarjetaTitulo}>Creación de Contenido</Text>
              <BarChart
                data={{
                  labels: ["Rutinas", "Artículos", "Eventos"],
                  datasets: [{ data: datosGraficaContenido }],
                }}
                width={screenWidth - 60}
                height={220}
                chartConfig={chartConfigBase}
                style={styles.grafico}
                fromZero
              />
            </View>
          </>
        )}
      </ScrollView>

      <Modal visible={modalRoleVisible} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Asignar Roles</Text>
            {rolesDisponibles.map((rol, index) => (
              <TouchableOpacity key={index} style={[styles.roleOptionBtn, tempRoles.includes(rol) && { borderColor: theme.primary, backgroundColor: `${theme.primary}10` }]} onPress={() => toggleTempRole(rol)}>
                <Ionicons name={tempRoles.includes(rol) ? "checkbox" : "square-outline"} size={22} color={tempRoles.includes(rol) ? theme.primary : theme.textSecondary} />
                <Text style={styles.roleOptionText}>{rol}</Text>
              </TouchableOpacity>
            ))}
            <View style={styles.modalActionsRow}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setModalRoleVisible(false)}>
                <Text style={styles.modalCancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={guardarRoles}>
                <Text style={styles.modalSaveBtnText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: theme.background },
    container: { flex: 1 },
    header: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15 },
    titulo: { fontSize: 28, fontWeight: "bold", color: theme.textPrimary },
    subtitulo: { fontSize: 15, color: theme.textSecondary, marginTop: 5 },
    kpiContainer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 20, gap: 10 },
    kpiBox: { width: "31%", backgroundColor: theme.card, padding: 12, borderRadius: 15, alignItems: "center", borderWidth: 2, borderColor: "transparent", elevation: 2 },
    kpiActivo: { borderColor: theme.primary, backgroundColor: theme.background },
    kpiValue: { fontSize: 18, fontWeight: "bold", color: theme.textPrimary, marginTop: 8 },
    kpiLabel: { fontSize: 10, color: theme.textSecondary, marginTop: 2, textAlign: "center" },
    listaDesplegada: { backgroundColor: theme.card, marginHorizontal: 20, marginBottom: 40, padding: 15, borderRadius: 15, elevation: 3 },
    listaHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15, borderBottomWidth: 1, borderBottomColor: theme.border, paddingBottom: 10 },
    tarjetaTitulo: { fontSize: 16, fontWeight: "bold", color: theme.textPrimary, marginBottom: 10 },
    searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: theme.background, borderRadius: 10, paddingHorizontal: 12, marginBottom: 10, borderWidth: 1, borderColor: theme.border, height: 40 },
    searchIcon: { marginRight: 8 },
    searchInput: { flex: 1, color: theme.textPrimary, fontSize: 14 },
    emptyText: { color: theme.textSecondary, textAlign: "center", marginVertical: 20, fontStyle: "italic" },
    tarjeta: { backgroundColor: theme.card, marginHorizontal: 20, marginBottom: 20, padding: 15, borderRadius: 15, elevation: 3 },
    grafico: { marginVertical: 8, borderRadius: 10, alignSelf: "center" },
    modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 20 },
    modalContent: { width: "100%", backgroundColor: theme.card, borderRadius: 20, padding: 20, elevation: 10 },
    modalTitle: { fontSize: 20, fontWeight: "bold", color: theme.textPrimary, marginBottom: 20, textAlign: "center" },
    roleOptionBtn: { flexDirection: "row", alignItems: "center", padding: 15, borderWidth: 1, borderColor: theme.border, borderRadius: 10, marginBottom: 10 },
    roleOptionText: { fontSize: 16, color: theme.textPrimary, marginLeft: 10 },
    modalActionsRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 15, gap: 10 },
    modalCancelBtn: { flex: 1, padding: 15, alignItems: "center", backgroundColor: theme.background, borderRadius: 10, borderWidth: 1, borderColor: theme.border },
    modalCancelBtnText: { fontSize: 16, fontWeight: "bold", color: theme.textSecondary },
    modalSaveBtn: { flex: 1, padding: 15, alignItems: "center", backgroundColor: theme.primary, borderRadius: 10 },
    modalSaveBtnText: { fontSize: 16, fontWeight: "bold", color: "#FFF" },
  });