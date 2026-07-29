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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LineChart, PieChart, BarChart } from "react-native-chart-kit";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useTheme } from "../../context/ThemeContext";
import ReportCard from "../../components/cards/ReportCard";
import { useFocusEffect } from "@react-navigation/native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { BACKEND_URL } from "../../utils/api";

const screenWidth = Dimensions.get("window").width;

export default function ModeratorDashboard() {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const [pendientes, setPendientes] = useState([]);
  const [resueltos, setResueltos] = useState([]);
  const [baneados, setBaneados] = useState([]);
  const [contenidoOculto, setContenidoOculto] = useState([]);

  const [seccionAbierta, setSeccionAbierta] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [ordenAscendente, setOrdenAscendente] = useState(false);
  const [fechaFiltro, setFechaFiltro] = useState(null);
  const [mostrarDatePicker, setMostrarDatePicker] = useState(false);
  const [userRole, setUserRole] = useState("");

  const [graficaReportes, setGraficaReportes] = useState([0, 0, 0, 0, 0, 0, 0]); 
  const [graficaBaneos, setGraficaBaneos] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [graficaOcultos, setGraficaOcultos] = useState([0, 0, 0]);
  const [graficaMotivos, setGraficaMotivos] = useState([
    { name: "Spam", cantidad: 0, color: "#F39C12", legendFontColor: theme.textSecondary, legendFontSize: 12 },
    { name: "Insultos", cantidad: 0, color: theme.danger || "#E74C3C", legendFontColor: theme.textSecondary, legendFontSize: 12 },
    { name: "Inapropiado", cantidad: 0, color: theme.primary, legendFontColor: theme.textSecondary, legendFontSize: 12 },
  ]);

  const cargarDatosDashboard = async () => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      const rol = await AsyncStorage.getItem("userRole"); 
      setUserRole(rol?.toLowerCase() || "user");

      let countRutinasOcultas = 0;
      let countArticulosOcultos = 0;
      let countEventosOcultos = 0;

      let todosLosReportes = [];
      let listaBaneadosLocal = [];
      let acumuladorContenidoOculto = [];

      try {
        const resPendientes = await fetch(`${BACKEND_URL}/reportes/pendientes`, {
          headers: { "x-auth-token": token }
        });
        if (resPendientes.ok) {
          const dataPend = await resPendientes.json();
          const listaPend = dataPend.pendientes || [];
          setPendientes(listaPend);
          todosLosReportes = [...todosLosReportes, ...listaPend];
        }
      } catch (e) {}

      try {
        const resHistorial = await fetch(`${BACKEND_URL}/reportes/historial`, {
          headers: { "x-auth-token": token }
        });
        if (resHistorial.ok) {
          const dataHist = await resHistorial.json();
          const listaResueltos = dataHist.resueltos || [];
          listaBaneadosLocal = dataHist.baneados || [];

          setResueltos(listaResueltos);
          setBaneados(listaBaneadosLocal);
          todosLosReportes = [...todosLosReportes, ...listaResueltos];
        }
      } catch (e) {}

      try {
        const resRutinas = await fetch(`${BACKEND_URL}/rutinas?verTodas=true`);
        if (resRutinas.ok) {
          const todas = await resRutinas.json();
          const ocultas = todas.filter(r => r.estaActiva === false);
          
          if(ocultas.length > 0) {
            acumuladorContenidoOculto = [...acumuladorContenidoOculto, ...ocultas.map(item => ({...item, tipoContenido: 'rutina'}))];
          }
          countRutinasOcultas = ocultas.length;
        }
      } catch (err) {}

      try {
        const resBlog = await fetch(`${BACKEND_URL}/blog/gestion`, { headers: { "x-auth-token": token } });
        if (resBlog.ok) {
          const todosBlog = await resBlog.json();
          const blogOcultos = todosBlog.filter(a => a.oculto === true);
          
          if(blogOcultos.length > 0) {
            acumuladorContenidoOculto = [...acumuladorContenidoOculto, ...blogOcultos.map(item => ({...item, tipoContenido: 'articulo'}))];
          }
          countArticulosOcultos = blogOcultos.length;
        }
      } catch (err) {}

      try {
        const resEventos = await fetch(`${BACKEND_URL}/agenda`, { headers: { "x-auth-token": token } });
        if (resEventos.ok) {
          const todosEventos = await resEventos.json();
          const eventosOcultos = todosEventos.filter(e => e.estaActivo === false);
          
          if(eventosOcultos.length > 0) {
            acumuladorContenidoOculto = [...acumuladorContenidoOculto, ...eventosOcultos.map(item => ({...item, tipoContenido: 'evento'}))];
          }
          countEventosOcultos = eventosOcultos.length;
        }
      } catch (err) {}

      setContenidoOculto(acumuladorContenidoOculto);

      let historialReportesDias = [0, 0, 0, 0, 0, 0, 0];
      todosLosReportes.forEach(rep => {
        const fechaReporte = new Date(rep.fechaRaw || rep.createdAt || Date.now());
        const diaSemana = fechaReporte.getDay(); 
        const indexGrafica = diaSemana === 0 ? 6 : diaSemana - 1; 
        historialReportesDias[indexGrafica] += 1;
      });
      setGraficaReportes(historialReportesDias);

      let historialBaneosDias = [0, 0, 0, 0, 0, 0, 0];
      listaBaneadosLocal.forEach(item => {
        const fechaBaneo = new Date(item.fechaRaw || item.createdAt || Date.now());
        const diaSemana = fechaBaneo.getDay();
        const indexGrafica = diaSemana === 0 ? 6 : diaSemana - 1;
        historialBaneosDias[indexGrafica] += 1;
      });
      setGraficaBaneos(historialBaneosDias);

      setGraficaOcultos([countRutinasOcultas, countArticulosOcultos, countEventosOcultos]);

      let spamCount = 0;
      let insultosCount = 0;
      let inapropiadoCount = 0;

      todosLosReportes.forEach(rep => {
        const textoAnalizar = `${rep.motivo || ""} ${rep.comentario || ""}`.toLowerCase();
        
        if (textoAnalizar.includes("spam") || textoAnalizar.includes("publicidad") || textoAnalizar.includes("bot") || textoAnalizar.includes("http") || textoAnalizar.includes("promoción") || textoAnalizar.includes("compra") || textoAnalizar.includes("vende")) {
          spamCount++;
        } 
        else if (textoAnalizar.includes("insulto") || textoAnalizar.includes("ofensivo") || textoAnalizar.includes("acoso") || textoAnalizar.includes("grosería") || textoAnalizar.includes("odio") || textoAnalizar.includes("tóxico") || textoAnalizar.includes("falta de respeto")) {
          insultosCount++;
        } else {
          inapropiadoCount++;
        }
      });

      if (spamCount === 0 && insultosCount === 0 && inapropiadoCount === 0) {
        inapropiadoCount = 1; 
      }

      setGraficaMotivos([
        { name: "Spam", cantidad: spamCount, color: "#F39C12", legendFontColor: theme.textSecondary, legendFontSize: 12 },
        { name: "Insultos", cantidad: insultosCount, color: theme.danger || "#E74C3C", legendFontColor: theme.textSecondary, legendFontSize: 12 },
        { name: "Inapropiado", cantidad: inapropiadoCount, color: theme.primary, legendFontColor: theme.textSecondary, legendFontSize: 12 },
      ]);

    } catch (error) {
      console.error("Error cargando dashboard:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      cargarDatosDashboard();
    }, [])
  );

  const handleIgnorar = async (item) => {
    const token = await AsyncStorage.getItem("userToken");
    const response = await fetch(`${BACKEND_URL}/reportes/ignorar/${item._id}`, { 
      method: 'PUT',
      headers: { "x-auth-token": token } 
    });
    if (response.ok) {
      Alert.alert("Éxito", "Reporte archivado correctamente.");
      cargarDatosDashboard();
    }
  };

  const handleEliminar = async (item) => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      const idReal = item._id || item.id;
      const response = await fetch(`${BACKEND_URL}/reportes/eliminar-contenido/${idReal}`, { 
        method: 'PUT',
        headers: { "x-auth-token": token } 
      });
      if (response.ok) {
        Alert.alert("Éxito", "Ticket resuelto. Se auditará el contenido.");
        cargarDatosDashboard();
      }
    } catch (error) {}
  };

  const handleBanear = (item) => {
    const userId = item.usuarioId || item.usuario?._id || item.usuarioReportadoId || item.idUsuario || item._id;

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
                method: 'POST',
                headers: { 
                  'Content-Type': 'application/json',
                  'x-auth-token': token 
                },
                body: JSON.stringify({
                  idReporte: item._id,
                  usuario: userId, 
                  motivo: `Moderación: ${item.motivo || 'Violación de normas'}`
                })
              });

              if (response.ok) {
                Alert.alert("Éxito", "El usuario ha sido suspendido.");
                cargarDatosDashboard();
              } else {
                const dataRes = await response.json();
                Alert.alert("Error", dataRes.mensaje || "No se pudo completar el baneo.");
              }
            } catch (error) {}
          },
        },
      ],
    );
  };

  const handleRectificarResuelto = async (item) => {
    const token = await AsyncStorage.getItem("userToken");
    const response = await fetch(`${BACKEND_URL}/reportes/rectificar/${item._id}`, { 
      method: 'PUT',
      headers: { "x-auth-token": token } 
    });
    if (response.ok) {
      Alert.alert("Rectificado", "El reporte vuelve a la bandeja de pendientes.");
      cargarDatosDashboard();
    }
  };

  const handleDesbanear = async (item) => {
    const token = await AsyncStorage.getItem("userToken");
    const idParaBackend = item._id || item.id;
    
    const response = await fetch(`${BACKEND_URL}/reportes/desbanear/${idParaBackend}`, { 
      method: 'DELETE',
      headers: { "x-auth-token": token } 
    });
    
    if (response.ok) {
      Alert.alert("Usuario Desbaneado", `El usuario recuperó el acceso.`);
      cargarDatosDashboard();
    } else {
      const errData = await response.json();
      Alert.alert("Error", errData.mensaje || "No se pudo desbanear.");
    }
  };

  const handleRestaurarContenido = async (item) => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      let url = "";

      if (item.tipoContenido === "articulo") {
        url = `${BACKEND_URL}/blog/${item._id}/toggle-ocultar`;
      } else if (item.tipoContenido === "evento") {
        url = `${BACKEND_URL}/agenda/reactivar/${item._id}`;
      } else {
        url = `${BACKEND_URL}/rutinas/restaurar/${item._id}`;
      }

      const response = await fetch(url, {
        method: 'PUT',
        headers: { "x-auth-token": token, "Content-Type": "application/json" }
      });

      if (response.ok) {
        Alert.alert("Restaurado", `El contenido "${item.titulo}" vuelve a ser público.`);
        cargarDatosDashboard(); 
      } else {
        const errData = await response.json();
        Alert.alert("Error", errData.msg || errData.mensaje || "Error al restaurar.");
      }
    } catch (error) {}
  };

  const onChangeDate = (event, selectedDate) => {
    setMostrarDatePicker(Platform.OS === "ios");
    if (selectedDate) setFechaFiltro(selectedDate);
  };

  const procesarLista = (lista) => {
    let resultado = [...lista];
    if (busqueda) {
      const q = busqueda.toLowerCase();
      resultado = resultado.filter(
        (item) =>
          (item.usuario && item.usuario.toLowerCase().includes(q)) ||
          (item.titulo && item.titulo.toLowerCase().includes(q)) ||
          (item.motivo && item.motivo.toLowerCase().includes(q)) ||
          (item.entrenador && item.entrenador.toLowerCase().includes(q)) ||
          (item.usuarioReportado && item.usuarioReportado.toLowerCase().includes(q))
      );
    }
    if (fechaFiltro) {
      resultado = resultado.filter((item) => {
        const itemDate = new Date(item.fechaRaw || item.createdAt);
        return (
          itemDate.getFullYear() === fechaFiltro.getFullYear() &&
          itemDate.getMonth() === fechaFiltro.getMonth() &&
          itemDate.getDate() === fechaFiltro.getDate()
        );
      });
    }
    resultado.sort((a, b) => {
      const dateA = new Date(a.fechaRaw || a.createdAt || 0).getTime();
      const dateB = new Date(b.fechaRaw || b.createdAt || 0).getTime();
      return ordenAscendente ? dateA - dateB : dateB - dateA;
    });
    return resultado;
  };

  const renderListaAbierta = () => {
    let datos = [];

    if (seccionAbierta === "pendientes") {
      datos = procesarLista(pendientes);
      return datos.length === 0 ? (
        <Text style={styles.emptyText}>No hay reportes pendientes.</Text>
      ) : (
        datos.map((item, index) => (
          <ReportCard
            key={item._id || index}
            titulo={item.usuarioReportado || item.usuario || "Contenido Reportado"}
            subtitulo={new Date(item.fechaRaw || Date.now()).toLocaleDateString("es-ES")}
            motivo={item.motivo}
            contenido={item.comentario || item.titulo}
            acciones={[
              { label: "Ignorar", icono: "close", color: theme.secondary, onPress: () => handleIgnorar(item) },
              { label: "Borrar", icono: "trash", color: "#E67E22", onPress: () => handleEliminar(item) },
              { label: "Banear", icono: "ban", color: theme.danger || "#E74C3C", onPress: () => handleBanear(item) },
            ]}
          />
        ))
      );
    }

    if (seccionAbierta === "resueltos") {
      datos = procesarLista(resueltos);
      return datos.length === 0 ? (
        <Text style={styles.emptyText}>No hay resoluciones registradas.</Text>
      ) : (
        datos.map((item, index) => (
          <ReportCard
            key={item._id || index}
            titulo={item.usuarioReportado || item.usuario || "Usuario/Contenido"}
            subtitulo={new Date(item.fechaRaw || Date.now()).toLocaleDateString("es-ES")}
            motivo={item.motivo}
            contenido={item.comentario || item.titulo}
            etiquetaEstado={item.accionTomada}
            acciones={[
              { label: "Rectificar", icono: "arrow-undo", color: theme.primary, onPress: () => handleRectificarResuelto(item) },
            ]}
          />
        ))
      );
    }

    if (seccionAbierta === "baneados") {
      datos = procesarLista(baneados);
      const esModerador = userRole === "moderador" || userRole === "moderator";

      return datos.length === 0 ? (
        <Text style={styles.emptyText}>No hay usuarios suspendidos.</Text>
      ) : (
        datos.map((item, index) => {
          let puedeDesbanear = true;
          
          if (esModerador) {
            const rolQueBaneo = (item.baneadoPorRol || item.rolAutor || "").toLowerCase();
            if (rolQueBaneo === "admin" || rolQueBaneo === "") {
              puedeDesbanear = false;
            }
          }

          const accionesBaneo = puedeDesbanear
            ? [{ label: "Desbanear", icono: "refresh", color: theme.success || "#2ECC71", onPress: () => handleDesbanear(item) }]
            : [{ 
                label: "Req. Admin", 
                icono: "lock-closed", 
                color: theme.textSecondary, 
                onPress: () => Alert.alert("Permiso Denegado", "Este usuario fue suspendido por la Administración.") 
              }];

          return (
            <ReportCard
              key={item._id || item.id || index}
              titulo={item.usuario?.name || item.usuario?.email || item.usuario || "Usuario Suspendido"}
              subtitulo={item.fechaRaw ? new Date(item.fechaRaw).toLocaleDateString("es-ES") : "Suspensión activa"}
              motivo={item.motivo || "Violación de normas"}
              icono="person-remove"
              acciones={accionesBaneo}
            />
          );
        })
      );
    }

    if (seccionAbierta === "rutinas") {
      datos = procesarLista(contenidoOculto);
      const esModerador = userRole === "moderador" || userRole === "moderator";

      return datos.length === 0 ? (
        <Text style={styles.emptyText}>No hay contenido oculto.</Text>
      ) : (
        datos.map((item, index) => {
          let puedeRestaurar = true;

          // 🔥 MAGIA: Comprobamos quién lo ocultó de forma dinámica
          if (esModerador) {
             const rolQueOculto = (item.ocultadoPorRol || "").toLowerCase();
             if (rolQueOculto === "admin") {
                puedeRestaurar = false;
             }
          }

          const accionesPermitidas = puedeRestaurar
            ? [{ label: "Restaurar", icono: "eye", color: theme.primary, onPress: () => handleRestaurarContenido(item) }]
            : [{ 
                label: "Req. Admin", 
                icono: "lock-closed", 
                color: theme.textSecondary, 
                onPress: () => Alert.alert("Permiso Denegado", "Este contenido fue bloqueado por la Administración. Solo un Admin puede restaurarlo.") 
              }];

          return (
            <ReportCard
              key={item._id || index}
              titulo={item.titulo || item.nombre}
              subtitulo={new Date(item.fechaRaw || item.createdAt || Date.now()).toLocaleDateString("es-ES")}
              motivo={item.motivo || "Oculto por el Staff"}
              contenido={item.entrenador || item.autor || ""}
              icono={item.tipoContenido === "articulo" ? "document-text" : item.tipoContenido === "evento" ? "calendar" : "videocam-off"}
              acciones={accionesPermitidas}
            />
          );
        })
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
    propsForDots: { r: "4", strokeWidth: "2", stroke: theme.danger || "#E74C3C" },
  };

  const toggleSeccion = (seccion) => {
    setSeccionAbierta(seccionAbierta === seccion ? null : seccion);
    setBusqueda("");
    setFechaFiltro(null);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Dashboard de Reportes</Text>
        <Text style={styles.subtitulo}>Toca una tarjeta para ver los detalles</Text>
      </View>

      <View style={styles.kpiContainer}>
        <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "pendientes" && styles.kpiActivo]} onPress={() => toggleSeccion("pendientes")}>
          <Ionicons name="alert-circle" size={28} color="#F39C12" />
          <Text style={styles.kpiValue}>{pendientes.length}</Text>
          <Text style={styles.kpiLabel}>Pendientes</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "resueltos" && styles.kpiActivo]} onPress={() => toggleSeccion("resueltos")}>
          <Ionicons name="checkmark-circle" size={28} color={theme.success || "#2ECC71"} />
          <Text style={styles.kpiValue}>{resueltos.length}</Text>
          <Text style={styles.kpiLabel}>Resueltos</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "baneados" && styles.kpiActivo]} onPress={() => toggleSeccion("baneados")}>
          <Ionicons name="ban" size={28} color={theme.danger || "#E74C3C"} />
          <Text style={styles.kpiValue}>{baneados.length}</Text>
          <Text style={styles.kpiLabel}>Baneos</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.kpiBox, seccionAbierta === "rutinas" && styles.kpiActivo]} onPress={() => toggleSeccion("rutinas")}>
          <Ionicons name="eye-off" size={28} color={theme.primary} />
          <Text style={styles.kpiValue}>{contenidoOculto.length}</Text>
          <Text style={styles.kpiLabel}>Contenido Oculto</Text>
        </TouchableOpacity>
      </View>

      {seccionAbierta ? (
        <View style={styles.listaDesplegada}>
          <View style={styles.listaHeaderRow}>
            <Text style={styles.tarjetaTitulo}>
              {seccionAbierta === "pendientes" && "Reportes Pendientes"}
              {seccionAbierta === "resueltos" && "Historial de Resoluciones"}
              {seccionAbierta === "baneados" && "Usuarios Suspendidos"}
              {seccionAbierta === "rutinas" && "Contenido Dado de Baja"}
            </Text>
            <TouchableOpacity onPress={() => setSeccionAbierta(null)}>
              <Ionicons name="close-circle" size={26} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={theme.textSecondary} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar..."
              placeholderTextColor={theme.textSecondary}
              value={busqueda}
              onChangeText={setBusqueda}
            />
            {busqueda.length > 0 && (
              <TouchableOpacity onPress={() => setBusqueda("")}>
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.filtrosRow}>
            <TouchableOpacity style={styles.filtroBoton} onPress={() => setOrdenAscendente(!ordenAscendente)}>
              <Ionicons name={ordenAscendente ? "arrow-up" : "arrow-down"} size={16} color={theme.textPrimary} />
              <Text style={styles.filtroBotonTexto}>{ordenAscendente ? "Más antiguos" : "Más recientes"}</Text>
            </TouchableOpacity>

            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <TouchableOpacity style={styles.filtroBoton} onPress={() => setMostrarDatePicker(true)}>
                <Ionicons name="calendar-outline" size={16} color={theme.textPrimary} />
                <Text style={styles.filtroBotonTexto}>
                  {fechaFiltro ? fechaFiltro.toLocaleDateString("es-ES") : "Fechas"}
                </Text>
              </TouchableOpacity>
              {fechaFiltro && (
                <TouchableOpacity onPress={() => setFechaFiltro(null)} style={{ marginLeft: 8 }}>
                  <Ionicons name="close-circle" size={20} color={theme.danger || "#E74C3C"} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {mostrarDatePicker && (
            <DateTimePicker
              value={fechaFiltro || new Date()}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={onChangeDate}
            />
          )}

          {renderListaAbierta()}
        </View>
      ) : (
        <>
          <View style={styles.tarjeta}>
            <Text style={styles.tarjetaTitulo}>Evolución de Reportes</Text>
            <LineChart
              data={{
                labels: ["L", "M", "X", "J", "V", "S", "D"],
                datasets: [{ data: graficaReportes, color: () => hexToRgba(theme.primary) }],
              }}
              width={screenWidth - 60}
              height={220}
              chartConfig={chartConfigBase}
              bezier
              style={styles.grafico}
            />
          </View>

          <View style={styles.tarjeta}>
            <Text style={styles.tarjetaTitulo}>Baneos (Últimos 7 días)</Text>
            <LineChart
              data={{
                labels: ["L", "M", "X", "J", "V", "S", "D"],
                datasets: [{ data: graficaBaneos, color: () => hexToRgba(theme.danger || "#E74C3C") }],
              }}
              width={screenWidth - 60}
              height={220}
              chartConfig={{ ...chartConfigBase, propsForDots: { r: "4", stroke: theme.danger || "#E74C3C" } }}
              bezier
              style={styles.grafico}
            />
          </View>

          <View style={styles.tarjeta}>
            <Text style={styles.tarjetaTitulo}>Contenido Ocultado</Text>
            <BarChart
              data={{
                labels: ["Rutinas", "Artículos", "Eventos"],
                datasets: [{ data: graficaOcultos }],
              }}
              width={screenWidth - 60}
              height={220}
              yAxisLabel=""
              chartConfig={{ ...chartConfigBase, color: () => hexToRgba("#E67E22") }}
              style={styles.grafico}
              fromZero
            />
          </View>

          <View style={[styles.tarjeta, styles.ultimaTarjeta]}>
            <Text style={styles.tarjetaTitulo}>Motivos de Reporte</Text>
            <PieChart
              data={graficaMotivos}
              width={screenWidth - 60}
              height={200}
              chartConfig={chartConfigBase}
              accessor={"cantidad"}
              backgroundColor={"transparent"}
              paddingLeft={"10"}
              absolute
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15 },
    titulo: { fontSize: 28, fontWeight: "bold", color: theme.textPrimary },
    subtitulo: { fontSize: 15, color: theme.textSecondary, marginTop: 5 },
    kpiContainer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 20, gap: 10 },
    kpiBox: { width: "48%", backgroundColor: theme.card, padding: 15, borderRadius: 15, alignItems: "center", borderWidth: 2, borderColor: "transparent", elevation: 2, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
    kpiActivo: { borderColor: theme.primary, backgroundColor: theme.background },
    kpiValue: { fontSize: 22, fontWeight: "bold", color: theme.textPrimary, marginTop: 8 },
    kpiLabel: { fontSize: 12, color: theme.textSecondary, marginTop: 2, textAlign: "center" },
    listaDesplegada: { backgroundColor: theme.card, marginHorizontal: 20, marginBottom: 40, padding: 15, borderRadius: 15, elevation: 3, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
    listaHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15, borderBottomWidth: 1, borderBottomColor: theme.border, paddingBottom: 10 },
    searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: theme.background, borderRadius: 10, paddingHorizontal: 12, marginBottom: 10, borderWidth: 1, borderColor: theme.border, height: 40 },
    searchIcon: { marginRight: 8 },
    searchInput: { flex: 1, color: theme.textPrimary, fontSize: 14 },
    filtrosRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15 },
    filtroBoton: { flexDirection: "row", alignItems: "center", backgroundColor: theme.background, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: theme.border },
    filtroBotonTexto: { color: theme.textPrimary, fontSize: 12, marginLeft: 6, fontWeight: "500" },
    emptyText: { color: theme.textSecondary, textAlign: "center", marginVertical: 20, fontStyle: "italic" },
    tarjeta: { backgroundColor: theme.card, marginHorizontal: 20, marginBottom: 20, padding: 15, borderRadius: 15, elevation: 3, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
    ultimaTarjeta: { marginBottom: 40 },
    tarjetaTitulo: { fontSize: 16, fontWeight: "bold", color: theme.textPrimary },
    grafico: { marginVertical: 8, borderRadius: 10, alignSelf: "center" },
  });