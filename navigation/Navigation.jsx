import React, { useState, useEffect } from "react";
import { StatusBar, Platform, View, ActivityIndicator } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as NavigationBar from "expo-navigation-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";

// --- 1. IMPORTACIONES DE AUTENTICACIÓN ---
import Index from "../app/Index";
import Login from "../app/Login";
import Register from "../app/Register";
import ForgotPassword from "../app/ForgotPassword";

// --- 2. IMPORTACIONES DE TABS (Navegación base por rol) ---
// AQUÍ ESTÁ EL CAMBIO: Solo importamos el MainTabs
import MainTabs from "./MainTabs";

// --- 3. IMPORTACIONES DE PANTALLAS COMPARTIDAS ---
import Settings from "../app/shared/Settings";
import EditName from "../app/shared/EditName";
import EditEmail from "../app/shared/EditEmail";
import EditPassword from "../app/shared/EditPassword";
import EditPhone from "../app/shared/EditPhone";
import Notifications from "../app/shared/Notifications";
import Help from "../app/shared/Help";
import Agenda from "../app/shared/Agenda";

// --- PANTALLAS YA CREADAS ---
import News from "../app/shared/News";
import Article from "../app/shared/Article";
import AllRoutines from "../app/user/AllRoutines";
import RoutineDetail from "../app/user/RoutineDetail";
import AiSettings from "../components/ui/AiSettings"; 
import AdminPanel from "../app/admin/AdminPanel";

// --- PANTALLAS EN CONSTRUCCIÓN ---
import BodyMeasurements from "../app/shared/BodyMeasurements";
import CreateArticle from "../app/shared/CreateArticle";
import EditArticle from "../app/shared/EditArticle";
import CreateRoutine from "../app/shared/CreateRoutine";
import TrainerRoutines from "../app/shared/TrainerRoutines";
import ChatScreen from "../components/ui/ChatScreen";
import EditRoutineDay from "../components/ui/EditRoutineDay";

const Stack = createNativeStackNavigator();

export default function Navigation() {
  const [userRole, setUserRole] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    StatusBar.setHidden(true, "none");
    if (Platform.OS === "android") {
      NavigationBar.setVisibilityAsync("hidden");
    }

    const verificarSesionGuardada = async () => {
      try {
        const token = await AsyncStorage.getItem("userToken");
        const rol = await AsyncStorage.getItem("userRole");

        if (token && rol) {
          setUserRole(rol);
        }
      } catch (error) {
        console.error("Error al buscar la sesión:", error);
      } finally {
        setIsLoading(false);
      }
    };

    verificarSesionGuardada();
  }, []);

  const handleLogin = (role) => {
    setUserRole(role);
  };

  const handleLogout = async () => {
    try {
      // Limpiamos TODO el rastro del usuario anterior
      await AsyncStorage.removeItem("userToken");
      await AsyncStorage.removeItem("userRole");
      await AsyncStorage.removeItem("userId"); 
      await AsyncStorage.removeItem("userName");
      
      setUserRole(null); 
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  const handleRoleChange = (newRole) => {
    setUserRole(newRole);
  };

  // AQUÍ ESTÁ EL CAMBIO PRINCIPAL: Adiós al switch gigante
  const renderRoleTabs = () => {
    return (
      <Stack.Screen name="Main">
        {(props) => (
          <MainTabs
            {...props}
            userRole={userRole}
            onLogoutPress={handleLogout}
            onRoleChange={handleRoleChange}
          />
        )}
      </Stack.Screen>
    );
  };

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#121212",
        }}
      >
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!userRole ? (
        <Stack.Group>
          <Stack.Screen name="Index" component={Index} />
          <Stack.Screen name="Login">
            {(props) => <Login {...props} onLoginPress={handleLogin} />}
          </Stack.Screen>
          <Stack.Screen name="Register" component={Register} />
          <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
        </Stack.Group>
      ) : (
        <Stack.Group>
          {renderRoleTabs()}

          {/* PANTALLAS SEGURAS (Con código funcional) */}
          <Stack.Screen name="Settings" component={Settings} />
          <Stack.Screen name="EditName" component={EditName} />
          <Stack.Screen name="EditEmail" component={EditEmail} />
          <Stack.Screen name="EditPhone" component={EditPhone} />
          <Stack.Screen name="EditPassword" component={EditPassword} />
          <Stack.Screen name="Notifications" component={Notifications} />
          <Stack.Screen name="Help" component={Help} />
          <Stack.Screen name="Agenda" component={Agenda} />

          {/* --- AQUÍ ESTÁ LA MAGIA: PANTALLAS DESCOMENTADAS --- */}
          <Stack.Screen name="News" component={News} />
          <Stack.Screen name="Article" component={Article} />
          <Stack.Screen name="AllRoutines" component={AllRoutines} />
          <Stack.Screen name="RoutineDetail" component={RoutineDetail} />
          
          {/* Añadimos las que acabamos de conectar */}
          <Stack.Screen name="AiSettings" component={AiSettings} />
          <Stack.Screen name="AdminPanel" component={AdminPanel} />

          {/* Las siguientes siguen comentadas hasta que les demos estructura */}
          <Stack.Screen name="BodyMeasurements" component={BodyMeasurements} />
          <Stack.Screen name="CreateArticle" component={CreateArticle} options={{ headerShown: false }} />
          <Stack.Screen name="EditArticle" component={EditArticle} />
          <Stack.Screen name="ChatScreen" component={ChatScreen} options={{ headerShown: false }}/>
          <Stack.Screen name="EditRoutineDay" component={EditRoutineDay} /> 
          <Stack.Screen name="CreateRoutine" component={CreateRoutine} />
          <Stack.Screen name="TrainerRoutines" component={TrainerRoutines} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}